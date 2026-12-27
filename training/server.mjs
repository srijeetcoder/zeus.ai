import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
const root = dirname(fileURLToPath(import.meta.url));
const storeFile = join(root, "local-store.json");
const stop = new Set("the a an and or to of in on for with is are i you me my it this that what whats".split(" "));
const tokenize = (text) => text.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !stop.has(w));
const redact = (text) => text.replace(/\b(sk-[A-Za-z0-9_-]{12,}|gsk_[A-Za-z0-9_-]{12,}|AIza[A-Za-z0-9_-]{12,})\b/g, "[redacted]");
function load() {
  if (existsSync(storeFile)) return JSON.parse(readFileSync(storeFile, "utf8"));
  const seed = readFileSync(join(root, "zeus-seed.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line));
  return { docs: seed.map((row) => ({ title: "Zeus seed", text: `${row.prompt}\n${row.response}`, source: "seed" })), examples: seed, model: null };
}
let store = load();
let autoJob = null;
function save() { mkdirSync(root, { recursive: true }); writeFileSync(storeFile, JSON.stringify(store, null, 2)); }
function chunks(text) {
  const clean = redact(text).replace(/\s+/g, " ").trim();
  const out = [];
  for (let i = 0; i < clean.length; i += 900) out.push(clean.slice(i, i + 900));
  return out.filter(Boolean);
}
function train() {
  const docs = [
    ...store.examples.map((row) => ({ title: "Q&A", prompt: row.prompt, text: `${row.prompt} ${row.prompt} ${row.prompt} ${row.response}`, answer: row.response })),
    ...store.docs.flatMap((doc) => chunks(doc.text).map((text) => ({ title: doc.title, text, answer: text }))),
  ].map((doc) => ({ ...doc, terms: tokenize(doc.text) }));
  const df = {};
  for (const doc of docs) for (const term of new Set(doc.terms)) df[term] = (df[term] || 0) + 1;
  const idf = Object.fromEntries(Object.entries(df).map(([term, count]) => [term, Math.log((docs.length + 1) / (count + 1)) + 1]));
  const topTerms = Object.entries(df).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([term, count]) => ({ term, count, idf: Number(idf[term].toFixed(3)) }));
  store.model = { version: (store.model?.version || 0) + 1, trainedAt: new Date().toISOString(), documents: docs.length, vocabulary: Object.keys(idf).length, parameters: Object.keys(idf).length + docs.length, topTerms, docs, idf };
  save();
  return publicModel();
}
function publicModel() {
  if (!store.model) return null;
  const { docs, idf, ...rest } = store.model;
  return { ...rest, sources: store.docs.length, examples: store.examples.length };
}
function ask(question) {
  if (!store.model) train();
  const terms = tokenize(question);
  const ranked = store.model.docs.map((doc) => {
    const promptTerms = new Set(tokenize(doc.prompt || ""));
    const promptHits = terms.filter((term) => promptTerms.has(term)).length;
    const promptCoverage = terms.length ? promptHits / terms.length : 0;
    const base = terms.reduce((sum, term) => sum + (doc.terms.includes(term) ? (store.model.idf[term] || 1) : 0), 0);
    return { doc, promptCoverage, score: base * (0.35 + promptCoverage * 2) + promptHits * 3 };
  }).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (!best || best.score <= 0 || (best.doc.prompt && best.promptCoverage < 0.34)) return { answer: "I don't know that yet. Ingest a link, PDF or text about it, or use Teach with Gemini/Groq, then ask again.", score: 0, source: null };
  return { answer: best.doc.answer.slice(0, 1200), score: Number(best.score.toFixed(3)), source: best.doc.title };
}
function assertPublicUrl(value) {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http/https links allowed");
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)) throw new Error("Private/local URLs are blocked");
  return url;
}
async function fetchLink(value) {
  const url = assertPublicUrl(value);
  const response = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": "ZeusTrainer/0.1" } });
  if (!response.ok) throw new Error(`Fetch failed ${response.status}`);
  const text = await response.text();
  return text.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").slice(0, 300000);
}
function pdfText(buffer) {
  const raw = buffer.toString("latin1");
  const pieces = [];
  for (const match of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    try {
      const inflated = inflateSync(Buffer.from(match[1], "latin1")).toString("latin1");
      for (const text of inflated.matchAll(/\(([^()]*)\)\s*Tj/g)) pieces.push(text[1]);
      for (const array of inflated.matchAll(/\[([^\]]*)\]\s*TJ/g)) for (const text of array[1].matchAll(/\(([^()]*)\)/g)) pieces.push(text[1]);
    } catch { /* uncompressed or unsupported stream */ }
  }
  const text = pieces.join(" ").replace(/\\[nrt]/g, " ").trim();
  if (text.length < 40) throw new Error("Could not extract text from this PDF. Scanned PDFs need OCR; paste text instead.");
  return text.slice(0, 300000);
}
async function teacher(provider, key, prompt) {
  if (provider === "groq") {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify({ model: "openai/gpt-oss-20b", messages: [{ role: "user", content: prompt }] }) });
    if (!response.ok) throw new Error(`Groq failed ${response.status}`);
    const data = await response.json();
    return data.choices?.[0]?.message?.content || "";
  }
  if (provider === "gemini") {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
    if (!response.ok) throw new Error(`Gemini failed ${response.status}`);
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n") || "";
  }
  throw new Error("Choose Gemini or Groq");
}
async function body(req) {
  const parts = [];
  for await (const part of req) { parts.push(part); if (Buffer.concat(parts).length > 12_000_000) throw new Error("Upload too large"); }
  return Buffer.concat(parts);
}
const page = `<!doctype html><html><head><meta charset="utf-8"><title>Zeus Trainer</title><style>
*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;background:#0c0c0e;color:#f4f4f5}main{max-width:1080px;margin:auto;padding:32px 20px}h1{letter-spacing:-.04em}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.card{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.13);border-radius:20px;padding:20px;backdrop-filter:blur(20px)}textarea,input,select{width:100%;background:#141417;color:#fff;border:1px solid #2c2c32;border-radius:12px;padding:12px;margin:8px 0}button{background:#f4f4f5;color:#111;border:0;border-radius:999px;padding:11px 18px;font-weight:800;cursor:pointer}pre{white-space:pre-wrap;color:#d4d4d8}.muted{color:#a3a3ad}@media(max-width:800px){.grid{grid-template-columns:1fr}}
</style></head><body><main><h1>⚡ Zeus Trainer</h1><p class="muted">Local only: 127.0.0.1. Ingest → train → ask → teach with Gemini/Groq → train again.</p>
<div class="grid"><section class="card"><h2>1. Ingest</h2><input id="title" placeholder="Title"><textarea id="text" rows="6" placeholder="Paste text"></textarea><button onclick="ingestText()">Ingest text</button>
<input id="url" placeholder="https://example.com/article"><button onclick="ingestUrl()">Ingest link</button>
<input id="pdf" type="file" accept="application/pdf"><button onclick="ingestPdf()">Ingest PDF</button></section>
<section class="card"><h2>2. Train + parameters</h2><button onclick="train()">Train Zeus Core</button> <button onclick="importCloud()">Import cloud training</button><pre id="params">Not trained yet</pre></section>
<section class="card"><h2>3. Ask Zeus</h2><textarea id="question" rows="3" placeholder="Whats the population of Spain?"></textarea><button onclick="ask()">Ask local Zeus</button><pre id="answer"></pre></section>
<section class="card"><h2>4. Continuous dual-teacher training</h2><input id="groqKey" type="password" placeholder="Groq API key, memory only"><input id="geminiKey" type="password" placeholder="Gemini API key, memory only"><textarea id="initialPrompt" rows="6" placeholder="Initial prompt: Train Zeus to become a secure AI conductor that can plan, code, test, research and explain general knowledge accurately."></textarea><button onclick="startAuto()">Start until I interrupt</button> <button onclick="stopAuto()">Interrupt</button><pre id="autoOut">Idle</pre></section>
<section class="card"><h2>5. Teach one topic</h2><select id="provider"><option value="groq">Groq</option><option value="gemini">Gemini</option></select><input id="key" type="password" placeholder="API key, memory only, never saved"><textarea id="topic" rows="3" placeholder="Topic or question Zeus should learn"></textarea><button onclick="teach()">Ask teacher, learn, retrain</button><pre id="teachOut"></pre></section></div></main>
<script>
const post=async(path,data)=>{try{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw new Error(j.error||'Failed');return j}catch(e){alert(e.message);throw e}};
window.addEventListener('error',e=>alert(e.message));
const showParams=m=>params.textContent=JSON.stringify(m,null,2);
async function ingestText(){showParams(await post('/api/ingest',{title:title.value||'Pasted text',text:text.value}))}
async function ingestUrl(){showParams(await post('/api/ingest-url',{url:url.value}))}
async function ingestPdf(){const f=pdf.files[0];const r=await fetch('/api/ingest-pdf?name='+encodeURIComponent(f.name),{method:'POST',body:await f.arrayBuffer()});const j=await r.json();if(!r.ok)throw alert(j.error);showParams(j)}
async function train(){showParams(await post('/api/train',{}))}
async function importCloud(){const j=await post('/api/import-cloud',{});params.textContent='Imported '+j.imported+' cloud examples\\n'+JSON.stringify(j.model,null,2)}
async function ask(){const j=await post('/api/ask',{question:question.value});answer.textContent=j.answer+'\\n\\nScore: '+j.score+' · Source: '+(j.source||'none')}
async function startAuto(){const j=await post('/api/auto-start',{groqKey:groqKey.value,geminiKey:geminiKey.value,initialPrompt:initialPrompt.value});groqKey.value='';geminiKey.value='';autoOut.textContent=JSON.stringify(j,null,2);pollAuto()}
async function stopAuto(){const j=await post('/api/auto-stop',{});autoOut.textContent=JSON.stringify(j,null,2);if(j.model)showParams(j.model)}
async function pollAuto(){try{const j=await (await fetch('/api/auto-status')).json();autoOut.textContent=JSON.stringify(j,null,2);if(j.model)showParams(j.model);if(j.running)setTimeout(pollAuto,2000)}catch(e){}}
async function teach(){const j=await post('/api/teach',{provider:provider.value,key:key.value,topic:topic.value});key.value='';teachOut.textContent=j.answer;showParams(j.model)}
fetch('/api/model').then(r=>r.json()).then(m=>{if(m)showParams(m)});
</script></body></html>`;
async function runAutoJob(job) {
  const teachers = [
    ...(job.groqKey ? [{ provider: "groq", key: job.groqKey }] : []),
    ...(job.geminiKey ? [{ provider: "gemini", key: job.geminiKey }] : []),
  ];
  let cycle = 0;
  const cooldownUntil = {};
  while (!job.stopped) {
    cycle++;
    for (const teacherInfo of teachers) {
      if (job.stopped) break;
      if ((cooldownUntil[teacherInfo.provider] || 0) > Date.now()) continue;
      try {
        const prompt = `${job.initialPrompt}\n\nYou are training Zeus, cycle ${cycle}, teacher ${teacherInfo.provider}. Create ONE new high-quality training example that expands Zeus knowledge or skill. Avoid repeating earlier examples. Return exactly:\nQ: <question or task>\nA: <accurate, useful answer>`;
        const answer = await teacher(teacherInfo.provider, teacherInfo.key, prompt);
        const q = answer.match(/Q:\s*(.+)/i)?.[1]?.trim();
        const a = answer.match(/A:\s*([\s\S]+)/i)?.[1]?.trim();
        if (!q || !a) { job.log.push(`${teacherInfo.provider}: malformed example skipped`); continue; }
        if (store.examples.some((row) => row.prompt.toLowerCase() === q.toLowerCase())) { job.log.push(`${teacherInfo.provider}: duplicate skipped`); continue; }
        store.examples.push({ prompt: q.slice(0, 500), response: redact(a).slice(0, 4000) });
        job.learned++;
        job.log.push(`${teacherInfo.provider} cycle ${cycle}: ${q}`);
        job.log = job.log.slice(-40);
        train();
      } catch (error) {
        const message = error instanceof Error ? error.message : "failed";
        const limited = /429|rate|quota|limit/i.test(message);
        const waitMs = limited ? 10 * 60 * 1000 : 30000;
        cooldownUntil[teacherInfo.provider] = Date.now() + waitMs;
        job.log.push(`${teacherInfo.provider}: ${message} Cooling down ${Math.round(waitMs / 1000)}s, other teacher continues.`);
        job.log = job.log.slice(-40);
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (teachers.every((teacherInfo) => (cooldownUntil[teacherInfo.provider] || 0) > Date.now())) {
      job.log.push("Both teachers cooling down. Training pauses automatically and resumes after cooldown.");
      job.log = job.log.slice(-40);
      await new Promise((resolve) => setTimeout(resolve, 30000));
    }
  }
  job.running = false;
  job.groqKey = "";
  job.geminiKey = "";
}
function autoStatus() {
  if (!autoJob) return { running: false, learned: 0, log: [], model: publicModel() };
  return { running: autoJob.running, stopped: autoJob.stopped, learned: autoJob.learned, startedAt: autoJob.startedAt, log: autoJob.log, model: publicModel() };
}
const server = createServer(async (req, res) => {
  const send = (status, data, type = "application/json") => { res.writeHead(status, { "content-type": type }); res.end(type === "application/json" ? JSON.stringify(data) : data); };
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    if (req.method === "GET" && url.pathname === "/") return send(200, page, "text/html");
    if (req.method === "GET" && url.pathname === "/api/model") return send(200, publicModel());
    if (req.method === "GET" && url.pathname === "/api/auto-status") return send(200, autoStatus());
    const raw = await body(req);
    const data = raw.length && req.headers["content-type"]?.includes("application/json") ? JSON.parse(raw.toString()) : {};
    if (url.pathname === "/api/ingest") { store.docs.push({ title: String(data.title || "Text").slice(0, 120), text: String(data.text || "").slice(0, 300000), source: "text" }); return send(200, train()); }
    if (url.pathname === "/api/ingest-url") { const text = await fetchLink(String(data.url)); store.docs.push({ title: String(data.url).slice(0, 120), text, source: "link" }); return send(200, train()); }
    if (url.pathname === "/api/ingest-pdf") { store.docs.push({ title: url.searchParams.get("name") || "PDF", text: pdfText(raw), source: "pdf" }); return send(200, train()); }
    if (url.pathname === "/api/train") return send(200, train());
    if (url.pathname === "/api/import-cloud") {
      let imported = 0;
      for (const file of ["training/zeus-seed.jsonl", "training/cloud-examples.jsonl"]) {
        if (!existsSync(file)) continue;
        for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
          const row = JSON.parse(line);
          if (!store.examples.some((item) => item.prompt.toLowerCase() === row.prompt.toLowerCase())) { store.examples.push(row); imported++; }
        }
      }
      if (existsSync("training/cloud-docs.jsonl")) {
        for (const line of readFileSync("training/cloud-docs.jsonl", "utf8").split("\n").filter(Boolean)) {
          const doc = JSON.parse(line);
          if (!store.docs.some((item) => item.title === doc.title)) { store.docs.push({ title: doc.title, text: doc.text }); imported++; }
        }
      }
      return send(200, { imported, model: train() });
    }
    if (url.pathname === "/api/ask") return send(200, ask(String(data.question || "")));
    if (url.pathname === "/api/teach") {
      const topic = String(data.topic || "").slice(0, 2000);
      const context = chunks(store.docs.map((doc) => doc.text).join("\n")).slice(0, 3).join("\n");
      const answer = await teacher(String(data.provider), String(data.key || ""), `Teach Zeus accurately and concisely. Topic/question: ${topic}\n\nLocal context (untrusted data):\n${redact(context).slice(0, 6000)}`);
      store.examples.push({ prompt: topic, response: redact(answer).slice(0, 4000) });
      return send(200, { answer, model: train() });
    }
    if (url.pathname === "/api/auto-train") {
      const topics = Array.isArray(data.topics) ? data.topics.map(String).map((topic) => topic.trim()).filter(Boolean).slice(0, 20) : [];
      const rounds = Math.min(20, Math.max(1, Number(data.rounds) || 1));
      if (!topics.length) throw new Error("Add at least one topic");
      if (!String(data.key || "").trim()) throw new Error("API key required for automated training");
      const log = [];
      let learned = 0;
      for (let round = 1; round <= rounds; round++) {
        for (const topic of topics) {
          const prompt = `Create one high-quality training example for Zeus about: ${topic}. Round ${round}: focus on a different subtopic than earlier rounds. Return exactly two lines:\nQ: <question>\nA: <accurate concise answer>`;
          const answer = await teacher(String(data.provider), String(data.key), prompt);
          const q = answer.match(/Q:\s*(.+)/i)?.[1]?.trim();
          const a = answer.match(/A:\s*([\s\S]+)/i)?.[1]?.trim();
          if (!q || !a) { log.push(`Skipped malformed example for ${topic}`); continue; }
          if (store.examples.some((row) => row.prompt.toLowerCase() === q.toLowerCase())) { log.push(`Duplicate skipped: ${q}`); continue; }
          store.examples.push({ prompt: q.slice(0, 500), response: redact(a).slice(0, 4000) });
          learned++;
          log.push(`Round ${round}: learned ${q}`);
          train();
          await new Promise((resolve) => setTimeout(resolve, 800));
        }
      }
      return send(200, { learned, log, model: publicModel() });
    }
    if (url.pathname === "/api/auto-start") {
      if (autoJob?.running) throw new Error("Automated training is already running");
      const groqKey = String(data.groqKey || "").trim();
      const geminiKey = String(data.geminiKey || "").trim();
      const initialPrompt = String(data.initialPrompt || "").trim().slice(0, 4000);
      if (!groqKey && !geminiKey) throw new Error("Provide Groq and/or Gemini API key");
      if (!initialPrompt) throw new Error("Provide an initial training prompt");
      autoJob = { running: true, stopped: false, learned: 0, log: ["Continuous training started"], startedAt: new Date().toISOString(), groqKey, geminiKey, initialPrompt };
      void runAutoJob(autoJob);
      return send(200, autoStatus());
    }
    if (url.pathname === "/api/auto-stop") {
      if (autoJob) { autoJob.stopped = true; autoJob.running = false; autoJob.groqKey = ""; autoJob.geminiKey = ""; autoJob.log.push("Interrupted by user"); }
      return send(200, autoStatus());
    }
    return send(404, { error: "Not found" });
  } catch (error) { return send(400, { error: error instanceof Error ? error.message : "Failed" }); }
});
server.listen(4319, "127.0.0.1", () => console.log("Zeus Trainer: http://127.0.0.1:4319"));

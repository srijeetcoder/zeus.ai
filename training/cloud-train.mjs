import { existsSync, readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const minutes = Math.min(330, Math.max(1, Number(process.env.ZEUS_CLOUD_MINUTES || 300)));
const deadline = Date.now() + minutes * 60 * 1000;
const prompt = process.env.ZEUS_INITIAL_PROMPT || "Train Zeus like a real general AI assistant and secure AI conductor. Generate diverse, high-quality examples covering everything: science, maths, geography, history, literature, languages, ethics, philosophy, psychology, law, business, finance, health, environment, arts, sports, programming, AI, cybersecurity, privacy, research, planning, testing, debugging and clear explanations. Teach ethical reasoning, safety, honesty, uncertainty, refusing harmful requests, protecting secrets, and respecting privacy. Increase difficulty, cover new subtopics, avoid duplicates, never invent facts.";
const teachers = [
  ...(process.env.GROQ_API_KEY ? [{ provider: "groq", key: process.env.GROQ_API_KEY }] : []),
  ...(process.env.GEMINI_API_KEY ? [{ provider: "gemini", key: process.env.GEMINI_API_KEY }] : []),
];
if (!teachers.length) throw new Error("Set GROQ_API_KEY and/or GEMINI_API_KEY as GitHub Actions secrets");
const existing = new Set();
for (const file of ["training/zeus-seed.jsonl", "training/cloud-examples.jsonl"]) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
    try { existing.add(JSON.parse(line).prompt.toLowerCase()); } catch {}
  }
}
async function callTeacher(provider, key, cycle) {
  const text = `${prompt}\n\nCycle ${cycle}, teacher ${provider}. Create ONE new training example. Return exactly:\nQ: <question or task>\nA: <accurate useful answer>`;
  if (provider === "groq") {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify({ model: "openai/gpt-oss-20b", messages: [{ role: "user", content: text }], temperature: 0.7 }) });
    const data = await response.json();
    if (!response.ok) throw new Error(`Groq ${response.status}`);
    return data.choices?.[0]?.message?.content || "";
  }
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ parts: [{ text }] }] }) });
  const data = await response.json();
  if (!response.ok) throw new Error(`Gemini ${response.status}`);
  return data.candidates?.[0]?.content?.parts?.map((part) => part.text).join("") || "";
}
try { execFileSync("node", ["training/auto-ingest.mjs"], { stdio: "inherit" }); } catch {}
let learned = 0;
let cycle = 0;
const cooldown = {};
while (Date.now() < deadline) {
  cycle++;
  for (const teacher of teachers) {
    if (Date.now() >= deadline) break;
    if ((cooldown[teacher.provider] || 0) > Date.now()) continue;
    try {
      const answer = await callTeacher(teacher.provider, teacher.key, cycle);
      const q = answer.match(/Q:\s*(.+)/i)?.[1]?.trim();
      const a = answer.match(/A:\s*([\s\S]+)/i)?.[1]?.trim();
      if (!q || !a || existing.has(q.toLowerCase())) continue;
      existing.add(q.toLowerCase());
      appendFileSync("training/cloud-examples.jsonl", JSON.stringify({ prompt: q.slice(0, 500), response: a.slice(0, 4000) }) + "\n");
      learned++;
      console.log(`${teacher.provider} learned ${learned}: ${q}`);
      if (learned % 100 === 0) {
        try {
          const expansion = await callTeacher(teacher.provider, teacher.key, cycle + 100000);
          const topics = JSON.parse(readFileSync("training/topics.json", "utf8"));
          const candidates = expansion.split("\n").map((line) => line.replace(/^[-*0-9.\s]+/, "").trim()).filter((line) => line.length > 2 && line.length < 80);
          for (const candidate of candidates.slice(0, 20)) if (!topics.includes(candidate)) topics.push(candidate);
          writeFileSync("training/topics.json", JSON.stringify(topics, null, 2) + "\n");
          console.log(`Curriculum expanded to ${topics.length} topics`);
        } catch {}
      }
      if (process.env.GITHUB_ACTIONS && learned % 50 === 0) {
        try {
          execFileSync("git", ["config", "user.name", "zeus-training"]);
          execFileSync("git", ["config", "user.email", "zeus-training@users.noreply.github.com"]);
          execFileSync("git", ["add", "training/cloud-examples.jsonl", "training/cloud-docs.jsonl", "training/topics.json"]);
          execFileSync("git", ["commit", "-m", "Cloud training examples"]);
          execFileSync("git", ["push"]);
          console.log("Checkpoint committed to GitHub");
        } catch (error) { console.log(`Checkpoint commit failed: ${error.message}`); }
      }
    } catch (error) {
      console.log(`${teacher.provider} cooldown: ${error.message}`);
      cooldown[teacher.provider] = Date.now() + 10 * 60 * 1000;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (teachers.every((teacher) => (cooldown[teacher.provider] || 0) > Date.now())) await new Promise((resolve) => setTimeout(resolve, 30000));
}
console.log(`Cloud training learned ${learned} examples`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Zeus training\n\nLearned this run: ${learned}\nTotal known examples: ${existing.size}\n`);

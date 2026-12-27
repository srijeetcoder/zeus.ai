import { appendFileSync, existsSync, readFileSync } from "node:fs";
const sources = JSON.parse(readFileSync("training/sources.json", "utf8"));
const existing = new Set(existsSync("training/cloud-docs.jsonl") ? readFileSync("training/cloud-docs.jsonl", "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line).url) : []);
let added = 0;
for (const source of sources) {
  if (existing.has(source.url)) continue;
  try {
    const response = await fetch(source.url, { headers: { "user-agent": "ZeusTrainer/0.1" }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(String(response.status));
    const html = await response.text();
    const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120000);
    if (text.length < 200) continue;
    appendFileSync("training/cloud-docs.jsonl", JSON.stringify({ title: source.title, url: source.url, text }) + "\n");
    added++;
    console.log(`Ingested ${source.title}`);
  } catch (error) { console.log(`Skip ${source.title}: ${error.message}`); }
}
console.log(`Auto-ingest added ${added} documents`);

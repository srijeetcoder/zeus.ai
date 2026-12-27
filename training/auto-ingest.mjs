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

const topics = JSON.parse(readFileSync("training/topics.json", "utf8"));
let studied = 0;
for (const topic of topics) {
  if (studied >= 50) break;
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`;
  if (existing.has(url)) continue;
  try {
    const response = await fetch(url, { headers: { "user-agent": "ZeusTrainer/0.1" }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) continue;
    const data = await response.json();
    if (!data.extract) continue;
    appendFileSync("training/cloud-docs.jsonl", JSON.stringify({ title: `Wikipedia: ${topic}`, url, text: data.extract }) + "\n");
    studied++;
    console.log(`Studied ${topic}`);
  } catch {}
  await new Promise((resolve) => setTimeout(resolve, 100));
}
const books = JSON.parse(readFileSync("training/books.json", "utf8"));
for (const book of books) {
  if (existing.has(book.url)) continue;
  try {
    const response = await fetch(book.url, { headers: { "user-agent": "ZeusTrainer/0.1" }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) continue;
    const text = (await response.text()).slice(0, 200000);
    appendFileSync("training/cloud-docs.jsonl", JSON.stringify({ title: `Book: ${book.title}`, url: book.url, text }) + "\n");
    console.log(`Ingested book ${book.title}`);
  } catch {}
}
console.log(`Auto-study added ${studied} topics`);

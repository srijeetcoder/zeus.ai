import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const store = existsSync("training/local-store.json") ? JSON.parse(readFileSync("training/local-store.json", "utf8")) : { examples: [] };
const seed = readFileSync("training/zeus-seed.jsonl", "utf8").trim().split("\n").map((line) => JSON.parse(line));
const cloud = existsSync("training/cloud-examples.jsonl") ? readFileSync("training/cloud-examples.jsonl", "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
const rows = [...seed, ...cloud, ...(store.examples || [])];
const unique = [...new Map(rows.map((row) => [row.prompt.toLowerCase(), row])).values()];
mkdirSync("training/kaggle/data", { recursive: true });
writeFileSync("training/kaggle/data/zeus-training.jsonl", unique.map((row) => JSON.stringify({ messages: [{ role: "user", content: row.prompt }, { role: "assistant", content: row.response }] })).join("\n") + "\n");
console.log(`Exported ${unique.length} examples to training/kaggle/data/zeus-training.jsonl`);

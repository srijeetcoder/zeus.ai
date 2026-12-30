import { existsSync, readFileSync } from "node:fs";
function count(file) { return existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).length : 0; }
const local = existsSync("training/local-store.json") ? JSON.parse(readFileSync("training/local-store.json", "utf8")) : {};
console.log(`Seed examples: ${count("training/zeus-seed.jsonl")}`);
console.log(`Cloud examples: ${count("training/cloud-examples.jsonl")}`);
const cloudText=existsSync("training/cloud-examples.jsonl")?readFileSync("training/cloud-examples.jsonl","utf8"):"";
console.log(`Approx cloud tokens: ${Math.round(cloudText.length/4).toLocaleString()} / 25,000,000 target`);
console.log(`Local examples: ${local.examples?.length || 0}`);
console.log(`Local documents: ${local.model?.documents || 0}`);
console.log(`Vocabulary: ${local.model?.vocabulary || 0}`);
console.log(`Parameters: ${local.model?.parameters || 0}`);
console.log("Cloud run: https://github.com/srijeetcoder/zeus.ai/actions/workflows/zeus-cloud-training.yml");
console.log("Kaggle run: https://www.kaggle.com/code/zeusaiwithmuse/zeus-training-run");

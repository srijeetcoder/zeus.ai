import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
if (!existsSync("training/kaggle/data/zeus-training.jsonl")) {
  console.error("Run npm run export-dataset first");
  process.exit(1);
}
function run(args) { console.log("kaggle", args.join(" ")); execFileSync("kaggle", args, { stdio: "inherit" }); }
try { run(["datasets", "create", "-p", "training/kaggle/data", "-r", "zip"]); }
catch { run(["datasets", "version", "-p", "training/kaggle/data", "-m", "Zeus training update", "-r", "zip"]); }
run(["kernels", "push", "-p", "training/kaggle"]);
console.log("Kaggle kernel pushed. Check status: kaggle kernels status srijeetcoder/zeus-training");

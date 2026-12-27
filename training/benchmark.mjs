const tests = [
  ["What is the population of Spain?", ["48", "million"]],
  ["Who are you?", ["zeus"]],
  ["How do you keep API keys secure?", ["vault", "never"]],
  ["What is async programming in JavaScript?", ["promise", "await"]],
  ["How do you test software?", ["test"]],
  ["What is the capital of Japan?", ["tokyo"]],
  ["Explain photosynthesis", ["sunlight", "oxygen"]],
  ["What is 15 percent of 200?", ["30"]],
  ["How does Git branching work?", ["branch"]],
  ["What is machine learning?", ["data", "model"]],
];
let passed = 0;
for (const [question, keywords] of tests) {
  const response = await fetch("http://127.0.0.1:4319/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question }) });
  const data = await response.json();
  const answer = String(data.answer || "").toLowerCase();
  const ok = keywords.every((keyword) => answer.includes(keyword));
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${question} score=${data.score ?? 0}`);
  console.log(`  ${String(data.answer || "").slice(0, 180)}`);
}
const model = await (await fetch("http://127.0.0.1:4319/api/model")).json();
console.log(`\nBenchmark: ${passed}/${tests.length} (${Math.round(passed / tests.length * 100)}%)`);
console.log(`Documents: ${model.documents} Vocabulary: ${model.vocabulary} Parameters: ${model.parameters} Examples: ${model.examples}`);
console.log("Claude/Codex class models have billions of neural parameters. Zeus local parameters here are learned terms/documents until Kaggle adapter is integrated.");

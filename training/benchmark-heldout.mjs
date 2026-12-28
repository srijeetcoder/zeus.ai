const tests = [["Capital of Australia?", ["canberra"]], ["Who wrote Romeo and Juliet?", ["shakespeare"]], ["Chemical symbol for gold?", ["au"]], ["Square root of 144?", ["12"]], ["Explain gravity simply", ["mass", "attract"]], ["What causes seasons on Earth?", ["tilt", "axis"]], ["Difference between TCP and UDP?", ["reliable", "faster"]], ["What is a binary search tree?", ["left", "right"]], ["Explain recursion with example", ["itself", "base case"]], ["What is SQL injection and prevention?", ["parameterized", "input"]], ["How does HTTPS protect data?", ["tls", "encrypt"]], ["What is inflation?", ["prices", "purchasing power"]], ["Who painted Mona Lisa?", ["da vinci"]], ["Largest planet?", ["jupiter"]], ["Water chemical formula?", ["h2o"]], ["Explain evolution", ["natural selection", "variation"]], ["What is democracy?", ["vote", "people"]], ["Difference virus and bacteria?", ["host", "living"]], ["What is 17 times 6?", ["102"]], ["Explain black holes", ["gravity", "light"]]];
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

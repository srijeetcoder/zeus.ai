const provider = process.env.ZEUS_TEACHER_PROVIDER || (process.env.GROQ_API_KEY ? "groq" : "gemini");
const key = provider === "groq" ? process.env.GROQ_API_KEY : process.env.GEMINI_API_KEY;
const topics = (process.env.ZEUS_TOPICS || "Zeus secure AI conductor,JavaScript and Electron,Research and citations").split(",").map((topic) => topic.trim()).filter(Boolean);
const rounds = Number(process.env.ZEUS_ROUNDS || 3);
if (!key) { console.error("Set GROQ_API_KEY or GEMINI_API_KEY in your shell. Never commit it."); process.exit(1); }
const response = await fetch("http://127.0.0.1:4319/api/auto-train", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ provider, key, topics, rounds }),
});
const data = await response.json();
if (!response.ok) { console.error(data.error || "Automated training failed"); process.exit(1); }
console.log(`Learned ${data.learned} examples`);
console.log(data.log.join("\n"));
console.log(JSON.stringify(data.model, null, 2));

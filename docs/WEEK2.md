# Week 2 checkpoint

Provider adapters and routing are live:

- Zeus Core local fallback, always available with no key or network
- Groq, OpenRouter and OpenAI through allowlisted HTTPS endpoints
- Router picks by task type and configured vault keys
- Keys are saved from the app into the OS vault; renderer never reads them back
- Task text is redacted before any external provider call
- Claude, Codex, Kiro, Antigravity, Gemini and Grok are registered for their adapters next

Next: CLI bridges for Claude/Codex/Kiro/Antigravity and native Gemini/Grok adapters.

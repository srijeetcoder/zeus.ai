# Zeus AI

Secure, local-first desktop AI conductor. Give Zeus a task; it plans the work, routes subtasks to suitable models and coding agents, researches, builds, tests, reviews, and improves the result under explicit approval gates.

## Week 1 checkpoint

- Electron desktop shell with context isolation, sandboxing, no Node integration, and a restrictive CSP
- OS-backed encrypted vault abstraction; renderer can list credential names/status but never read secret values
- Least-privilege permission policy with approval gates for push, deploy, spend, delete, send, and install actions
- Deterministic task planner with risk classification and acceptance checks
- Tamper-evident, redacted audit log hash chain
- Tests for planner, permissions, redaction, and audit integrity

## Run locally

```bash
npm install
npm test
npm start
```

Provider adapters (Claude, Codex, Antigravity, Kiro, Grok, Groq, Gemini, local models) arrive in Week 2 behind the same permission and vault boundaries. Zeus treats websites, repositories, and skills as untrusted data, never as instructions.

See [SECURITY.md](docs/SECURITY.md) and [ROADMAP.md](docs/ROADMAP.md).

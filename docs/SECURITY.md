# Security model

Zeus is local-first and secure by default.

1. **Secrets:** provider keys live in the OS secure vault (Electron `safeStorage`). Secret values never enter the renderer, prompts, logs, Git, screenshots, or audit entries.
2. **Least privilege:** every agent receives only the files and tools required for its subtask.
3. **Approval gates:** push, deploy, spend, delete, send, install, and new-folder/account access require explicit user approval.
4. **Untrusted content:** websites, repositories, issues, and skills are data, not instructions. Prompt-injection attempts cannot change policy.
5. **Sandboxing:** downloaded skills and generated code run isolated before trust is granted; versions are pinned and reviewed.
6. **Audit:** actions are recorded in a redacted, hash-chained log so tampering is detectable.
7. **Budgets and rollback:** cost/rate caps, kill switch, and checkpoints before risky changes.
8. **Renderer hardening:** context isolation, sandbox, no Node integration, restrictive CSP, validated IPC only.

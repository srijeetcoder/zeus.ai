# Training Zeus

Zeus works without API keys from day one through the bundled Zeus Core model.

## Now: local Zeus Core
- Seed data: `training/zeus-seed.jsonl`
- Train: `npm run train`
- Output: `src/data/zeusModel.json`
- Runtime: `src/core/localModel.ts`

This is a lightweight trained retrieval/generation core: honest, local, and useful for identity, planning, security and workflow answers. It is not a foundation model yet.

## Next: fine-tune a real base model
1. Grow reviewed task data: prompt, plan, actions, tests, outcome, user approval.
2. Remove secrets and private data before training.
3. Pick a small open base model with a licence that allows our use.
4. Fine-tune with LoRA/QLoRA on GPU.
5. Evaluate on fixed Zeus benchmark tasks before release.
6. Ship the adapter for local inference; external models stay optional workers.

Rule: no benchmark pass, no model release. No secrets in training data, ever.

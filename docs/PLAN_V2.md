# Zeus AI Development Plan v2

Priority: P0 dataset quality/evaluation, P1 next QLoRA, P2 local inference, P3 agent execution/verification, P4 security, P5 performance, P6 SaaS. Agent development proceeds alongside training; do not wait for 25M tokens.

## Dataset and training
Quality over token count. Exact + near-duplicate removal. More tool/function calling, coding, debugging, reasoning, multi-step execution, error recovery/self-correction. Separate train/validation/test. Validate token count with actual Qwen tokenizer (`training/kaggle/count-tokens.py`), chars/4 is only an estimate.

## Evaluation
Expand benchmark 20 -> 200-500 held-out questions, never in training. Measure coding correctness (run tests), instruction following, tool selection, hallucination/abstention, JSON validity. Compare every adapter against V7 (17/20) on identical tests.

## Agent architecture
Planner independent of LLM. Dedicated tool execution engine, automatic verification, error detection/recovery, checkpoints/history, better memory ranking, context management/summarisation.

## Security
Prompt-injection defence, file scanning, approval for sensitive commands, granular filesystem permissions, secrets never in model context, tamper-evident audit trail.

## Desktop performance
4B inference on 4GB VRAM, 4-bit quantisation, CPU offload, measure tok/s + RAM/VRAM, load/unload controls.

## Final product
Adapter in Electron app, reliable file edit, terminal workflows, browser automation, automated testing, project task history/resumable execution.

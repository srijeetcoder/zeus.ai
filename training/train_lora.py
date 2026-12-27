"""Zeus LoRA fine-tuning entry point.

Install training deps on a GPU machine first, then run:
  python training/train_lora.py --base <open-base-model> --data training/zeus-seed.jsonl --out training/zeus-adapter

This script intentionally fails clearly when deps/base are missing instead of
pretending training happened.
"""
import argparse, json, pathlib, sys
parser = argparse.ArgumentParser()
parser.add_argument("--base", required=True, help="Open base model id/path with a suitable licence")
parser.add_argument("--data", default="training/zeus-seed.jsonl")
parser.add_argument("--out", default="training/zeus-adapter")
args = parser.parse_args()
rows = [json.loads(line) for line in pathlib.Path(args.data).read_text().splitlines() if line.strip()]
print(f"Loaded {len(rows)} Zeus training examples")
try:
    import torch  # noqa: F401
    from datasets import Dataset  # noqa: F401
    from peft import LoraConfig  # noqa: F401
    from transformers import AutoModelForCausalLM, AutoTokenizer  # noqa: F401
    from trl import SFTConfig, SFTTrainer  # noqa: F401
except ImportError as error:
    sys.exit(f"Missing training dependency: {error}. Install torch, transformers, datasets, peft and trl on a GPU machine.")
print("Dependencies found. Wire the chosen base model here after licence and benchmark checks.")

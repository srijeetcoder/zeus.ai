import subprocess, sys
subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "trl", "peft", "bitsandbytes", "accelerate"])
"""Kaggle QLoRA training for Zeus. Run on a Kaggle GPU notebook."""
import json, os
from datasets import Dataset
from peft import LoraConfig
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from trl import SFTConfig, SFTTrainer
import torch
BASE = os.environ.get("ZEUS_BASE_MODEL", "Qwen/Qwen3-4B-Instruct-2507")
import glob
_candidates = glob.glob("/kaggle/input/**/*.jsonl", recursive=True)
print("Input files:", _candidates)
DATA = _candidates[0]
OUT = "/kaggle/working/zeus-adapter"
rows = [json.loads(line) for line in open(DATA)]
tokenizer = AutoTokenizer.from_pretrained(BASE)
def format_row(row):
    return {"text": tokenizer.apply_chat_template(row["messages"], tokenize=False)}
dataset = Dataset.from_list([format_row(row) for row in rows])
model = AutoModelForCausalLM.from_pretrained(BASE, quantization_config=BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype=torch.float16), device_map="auto")
trainer = SFTTrainer(
    model=model,
    train_dataset=dataset,
    peft_config=LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"], task_type="CAUSAL_LM"),
    args=SFTConfig(output_dir=OUT, per_device_train_batch_size=2, gradient_accumulation_steps=8, num_train_epochs=3, learning_rate=2e-4, logging_steps=10, save_strategy="epoch", fp16=True, report_to=[]),
)
trainer.train()
trainer.save_model(OUT)
tokenizer.save_pretrained(OUT)
print(f"Saved Zeus adapter to {OUT}")

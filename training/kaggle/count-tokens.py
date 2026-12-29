"""Count tokens with the actual training tokenizer. Run on Kaggle/local with transformers."""
import json,glob
from transformers import AutoTokenizer
tok=AutoTokenizer.from_pretrained("Qwen/Qwen3-4B-Instruct-2507")
total=0;rows=0
for f in glob.glob("/kaggle/input/**/*.jsonl",recursive=True)+glob.glob("training/kaggle/data/*.jsonl"):
    for line in open(f):
        if not line.strip():continue
        r=json.loads(line);rows+=1
        text=tok.apply_chat_template(r["messages"],tokenize=False) if "messages" in r else r.get("prompt","")+" "+r.get("response","")
        total+=len(tok(text)["input_ids"])
print(f"rows={rows} actual_tokens={total} target=25000000 pct={total/250000:.1f}%")

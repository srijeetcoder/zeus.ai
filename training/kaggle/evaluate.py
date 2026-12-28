import subprocess, sys
subprocess.check_call([sys.executable,"-m","pip","install","-q","peft","bitsandbytes","accelerate"])
import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
BASE="Qwen/Qwen3-4B-Instruct-2507"; ADAPTER="/kaggle/working/zeus-adapter"
tok=AutoTokenizer.from_pretrained(ADAPTER)
model=AutoModelForCausalLM.from_pretrained(BASE,quantization_config=BitsAndBytesConfig(load_in_4bit=True,bnb_4bit_quant_type="nf4",bnb_4bit_compute_dtype=torch.float16),device_map="auto")
model=PeftModel.from_pretrained(model,ADAPTER)
tests=[("What is the population of Spain?",["48","49","million"]),("Who are you?",["zeus"]),("How do you keep API keys secure?",["vault","secret","never"]),("What is async in JavaScript?",["promise","await","non-blocking"]),("How do you test software?",["test","verify","check"]),("What is the capital of Japan?",["tokyo"]),("What is photosynthesis?",["sunlight","carbon","oxygen"]),("What is 15 percent of 200?",["30"]),("What is Git branching?",["branch","merge","commit"]),("What is machine learning?",["data","pattern","model"])]
score=0
for q,keys in tests:
    ids=tok.apply_chat_template([{"role":"user","content":q}],tokenize=True,add_generation_prompt=True,return_tensors="pt").to(model.device)
    out=model.generate(ids,max_new_tokens=160,do_sample=False)
    ans=tok.decode(out[0][ids.shape[1]:],skip_special_tokens=True)
    ok=any(k in ans.lower() for k in keys);score+=ok
    print(("PASS" if ok else "FAIL"),q,"\n",ans[:500],"\n")
print(f"Zeus benchmark: {score}/{len(tests)} ({score*10}%)")

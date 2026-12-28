# Generate Zeus training examples on Kaggle GPU with Qwen itself. No API rate limits.
import subprocess,sys,json,random
subprocess.check_call([sys.executable,"-m","pip","install","-q","bitsandbytes","accelerate"])
import torch
from transformers import AutoModelForCausalLM,AutoTokenizer,BitsAndBytesConfig,pipeline
BASE="Qwen/Qwen3-4B-Instruct-2507"
topics=json.load(open('/kaggle/input/zeus-training/topics.json')) if False else ["science","maths","history","geography","programming","AI","security","ethics","literature","economics","biology","physics","chemistry","psychology","philosophy","business","health","environment","law","arts"]
tok=AutoTokenizer.from_pretrained(BASE)
model=AutoModelForCausalLM.from_pretrained(BASE,quantization_config=BitsAndBytesConfig(load_in_4bit=True,bnb_4bit_quant_type="nf4",bnb_4bit_compute_dtype=torch.float16),device_map="auto")
gen=pipeline("text-generation",model=model,tokenizer=tok)
out=open('/kaggle/working/zeus-synthetic.jsonl','w')
count=0
for cycle in range(2000):
    topic=random.choice(topics)
    prompt=f"Create 5 diverse training examples about {topic} for a general AI assistant. Return exactly five blocks:\nQ: question\nA: accurate useful answer\n---"
    text=gen([{"role":"user","content":prompt}],max_new_tokens=1200,do_sample=True,temperature=0.8)[0]['generated_text'][-1]['content']
    for block in text.split('\n---'):
        q=block.split('Q:')[-1].split('A:')[0].strip() if 'Q:' in block and 'A:' in block else ''
        a=block.split('A:')[-1].strip() if 'A:' in block else ''
        if q and a:
            out.write(json.dumps({"messages":[{"role":"user","content":q},{"role":"assistant","content":a}]})+'\n');out.flush();count+=1
    print(cycle,topic,count)
print('Generated',count)

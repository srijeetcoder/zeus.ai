import {appendFileSync,existsSync,readFileSync} from 'node:fs';
// Imports openly licensed instruction datasets via Hugging Face datasets-server. No API key/rate-limit teacher calls.
const sources=[
 {name:'databricks/databricks-dolly-15k',config:'default',split:'train',map:r=>({prompt:r.instruction+(r.context?'\n'+r.context:''),response:r.response})},
 {name:'yahma/alpaca-cleaned',config:'default',split:'train',map:r=>({prompt:r.instruction+(r.input?'\n'+r.input:''),response:r.output})},
 {name:'sahil2801/CodeAlpaca-20k',config:'default',split:'train',map:r=>({prompt:r.instruction+(r.input?'\n'+r.input:''),response:r.output})},
 {name:'openai/gsm8k',config:'main',split:'train',map:r=>({prompt:r.question,response:r.answer})},
 {name:'Open-Orca/OpenOrca',config:'default',split:'train',map:r=>({prompt:r.question,response:r.response})},
];
const existing=new Set(existsSync('training/cloud-examples.jsonl')?readFileSync('training/cloud-examples.jsonl','utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l).prompt.toLowerCase()}catch{return ''}}):[]);
let added=0;
for(const s of sources){
 for(let offset=0;offset<60000;offset+=100){
  const url=`https://datasets-server.huggingface.co/rows?dataset=${encodeURIComponent(s.name)}&config=${s.config}&split=${s.split}&offset=${offset}&length=100`;
  const res=await fetch(url); if(!res.ok){console.log(s.name,res.status);break;}
  const data=await res.json(); if(!data.rows?.length)break;
  for(const {row} of data.rows){const ex=s.map(row); if(!ex.prompt||!ex.response||existing.has(ex.prompt.toLowerCase()))continue; existing.add(ex.prompt.toLowerCase()); appendFileSync('training/cloud-examples.jsonl',JSON.stringify({prompt:String(ex.prompt).slice(0,1000),response:String(ex.response).slice(0,4000)})+'\n'); added++;}
  console.log(s.name,offset,added);
 }
}
console.log(`Imported ${added} public examples`);

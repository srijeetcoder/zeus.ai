import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
// Quality gate: exact + near-duplicate removal, category counts, train/val/test split.
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const shingles=s=>{const w=norm(s).split(' ');const out=new Set();for(let i=0;i<w.length-2;i++)out.add(w.slice(i,i+3).join(' '));return out};
const jaccard=(a,b)=>{let n=0;for(const x of a)if(b.has(x))n++;return n/Math.max(1,a.size+b.size-n)};
export function cleanRows(rows){
 const seen=new Set(),kept=[],sigs=[];let exact=0,near=0;
 for(const r of rows){if(!r.prompt||!r.response)continue;const key=norm(r.prompt);if(seen.has(key)){exact++;continue}
  const sig=shingles(r.prompt);let dup=false;for(const s of sigs){if(jaccard(sig,s)>0.85){dup=true;break}}
  if(dup){near++;continue}seen.add(key);sigs.push(sig);kept.push(r)}
 return{kept,exact,near};
}
export function category(r){const t=(r.prompt+' '+r.response).toLowerCase();
 if(/tool|function call|json|api call/.test(t))return'tool-calling';
 if(/debug|error|bug|fix|exception|stack trace/.test(t))return'debugging';
 if(/code|function|class|javascript|python|typescript|sql/.test(t))return'coding';
 if(/step|plan|task|execute|workflow/.test(t))return'multi-step';
 if(/recover|retry|self-correct|fallback/.test(t))return'error-recovery';
 return'general'}
if(import.meta.url===`file://${process.argv[1]}`){
 const files=['training/zeus-seed.jsonl','training/cloud-examples.jsonl'];
 const rows=files.flatMap(f=>existsSync(f)?readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)):[]);
 const{kept,exact,near}=cleanRows(rows);
 const cats={};for(const r of kept)cats[category(r)]=(cats[category(r)]||0)+1;
 // deterministic split 90/5/5 by hash of prompt
 const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h%100};
 const split={train:[],validation:[],test:[]};
 for(const r of kept){const h=hash(norm(r.prompt));split[h<90?'train':h<95?'validation':'test'].push(r)}
 mkdirSync('training/kaggle/data',{recursive:true});
 for(const[k,v]of Object.entries(split))writeFileSync(`training/kaggle/data/zeus-${k}.jsonl`,v.map(r=>JSON.stringify({messages:[{role:'user',content:r.prompt},{role:'assistant',content:r.response}]})).join('\n')+'\n');
 console.log(JSON.stringify({input:rows.length,kept:kept.length,exactDuplicates:exact,nearDuplicates:near,categories:cats,split:Object.fromEntries(Object.entries(split).map(([k,v])=>[k,v.length])),approxTokens:Math.round(kept.reduce((n,r)=>n+r.prompt.length+r.response.length,0)/4)},null,2));
}

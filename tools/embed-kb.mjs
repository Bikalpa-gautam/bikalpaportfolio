import {pipeline,env} from '@huggingface/transformers';
import {KB} from '../js/kb.js';
import fs from 'fs';
env.allowRemoteModels=false;env.localModelPath=new URL('../models/',import.meta.url).pathname;
const e=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{dtype:'q8'});
const strip=h=>h.replace(/<[^>]+>/g,'');
const texts=[],owner=[];KB.forEach((k,i)=>{k.q.forEach(q=>{texts.push(q);owner.push(i);});texts.push(k.t+'. '+strip(k.a));owner.push(i);});
const out=await e(texts,{pooling:'mean',normalize:true});
const v=[];for(let i=0;i<texts.length;i++){const a=out.data.slice(i*384,(i+1)*384);v.push(Buffer.from(Int8Array.from(a,x=>Math.max(-127,Math.min(127,Math.round(x*127)))).buffer).toString('base64'));}
fs.writeFileSync(new URL('../models/kb-emb.json',import.meta.url),JSON.stringify({model:'Xenova/all-MiniLM-L6-v2',n:texts.length,owner,v}));

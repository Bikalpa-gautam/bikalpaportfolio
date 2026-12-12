// SPDX-License-Identifier: MIT
// node model/train.mjs   (Node 22.12+, no dependencies or network)
import {width,hidden,encode} from './net.js';
import {examples} from './questions.js';
import {writeFileSync} from 'node:fs';
let seed=971;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const keys=Object.keys(examples), outputs=keys.length;
const samples=keys.flatMap((k,y)=>examples[k].split('|').map(q=>({x:encode(q),y})));
const A=Float32Array.from({length:width*hidden},()=>.09*(rand()-.5));
const B=Float32Array.from({length:outputs*hidden},()=>.4*(rand()-.5));
const h=new Float32Array(hidden),dh=h.slice(),scores=new Float32Array(outputs);
for(let epoch=0;epoch<46;epoch++){
  let loss=0;
  for(let i=samples.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [samples[j],samples[i]]=[samples[i],samples[j]];
  }
  const lr=.12/(1+epoch/28);
  for(const {x,y} of samples){
    h.fill(0);dh.fill(0);
    for(const [k,v] of x)for(let j=0;j<hidden;j++)h[j]+=v*A[k*hidden+j];
    for(let j=0;j<hidden;j++)h[j]=Math.tanh(h[j]);
    let sum=0;
    for(let k=0;k<outputs;k++){
      let z=0;
      for(let j=0;j<hidden;j++)z+=B[k*hidden+j]*h[j];
      sum+=scores[k]=Math.exp(z);
    }
    loss-=Math.log(scores[y]/sum);
    for(let k=0;k<outputs;k++){
      const d=lr*(scores[k]/sum-(k===y));
      for(let j=0;j<hidden;j++){
        dh[j]+=B[k*hidden+j]*d;
        B[k*hidden+j]-=d*h[j];
      }
    }
    for(const [k,v] of x)for(let j=0;j<hidden;j++)A[k*hidden+j]-=dh[j]*(1-h[j]*h[j])*v;
  }
  if(epoch%15===0)console.log({epoch,loss:loss/samples.length});
}
const out=Buffer.alloc(8+A.length+B.length);
let offset=8;
for(const [i,layer] of [A,B].entries()){
  let max=0;
  for(const w of layer)max=Math.max(max,Math.abs(w));
  out.writeFloatLE(max/127,4*i);
  for(const w of layer)out.writeInt8(Math.round(w*127/max),offset++);
}
writeFileSync(new URL('pico.bin',import.meta.url),out);
console.log({bytes:out.length,examples:samples.length,intents:outputs});

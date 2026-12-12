// SPDX-License-Identifier: MIT
// Same sparse features for training and browser inference.
export const width=3072, hidden=48;
export function clean(s){
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+]+/g,' ').trim();
}
const common=new Set('a an and are at by can could did do does for give has have he her him his how i in is it its me more of on please s show tell the to was what which with you your bikalpa gautam about'.split(' '));
export function encode(s){
  const tokens=clean(s).split(' '), vector=new Map();
  function add(f,v){
    let h=2166136261;
    for(const c of f)h=Math.imul(h^c.charCodeAt(0),16777619);
    const j=(h>>>0)%width;
    vector.set(j, (vector.get(j)||0)+((h&65536)?v:-v));
  }
  tokens.forEach((word,i)=>{
    const stop=common.has(word);
    add('w:'+word,stop?.24:2.25);
    if(i)add(tokens[i-1]+' '+word,.55);
    if(stop||word.length<3)return;
    const w='^'+word+'$';
    for(let j=0;j<w.length-2;j++)add(w.slice(j,j+3),1);
  });
  const norm=Math.hypot(...vector.values())||1;
  return [...vector].map(([k,v])=>[k,v/norm]);
}
export function decode(buffer,labels){
  if(buffer.byteLength!==8+(width+labels.length)*hidden)throw Error('Incompatible Pico model');
  const scales=new DataView(buffer),weights=new Int8Array(buffer,8);
  const a=scales.getFloat32(0,true),b=scales.getFloat32(4,true);
  return s=>{
    const h=new Float32Array(hidden);
    for(const [k,v] of encode(s)){
      for(let j=0;j<hidden;j++)h[j]+=weights[k*hidden+j]*v*a;
    }
    for(let j=0;j<hidden;j++)h[j]=Math.tanh(h[j]);
    const scores=labels.map((label,i)=>{
      let sum=0;
      for(let j=0;j<hidden;j++)sum+=weights[(width+i)*hidden+j]*h[j]*b;
      return {label,sum};
    }).sort((x,y)=>y.sum-x.sum);
    const {label,sum}=scores[0];
    return {label,probability:1/scores.reduce((p,v)=>p+Math.exp(v.sum-sum),0)};
  };
}

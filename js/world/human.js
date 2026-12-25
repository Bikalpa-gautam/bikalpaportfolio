import * as THREE from 'three';
import {GFX,SEASON} from './common.js?v=13';
// Everybody in this world: one body, moved by a small skeleton, drawn for all people in two calls (near ones finer).
// The movements are mixed here on the processor and handed to the graphics card as a small picture of bones.
// Body and walk are based on a CC0 model by Quaternius, refined and extended with clothes, hair and more movements.
let D=null,wait=null;
export function loadPeople(){return wait??=fetch('models/people.bin?v=13').then(r=>{if(!r.ok)throw Error('people');return r.arrayBuffer();}).then(b=>{const n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,NB=H.bones.length*12,fr=new Int16Array(b,o+H.frames,H.nf*NB),F=new Float32Array(fr.length);for(let i=0;i<fr.length;i++)F[i]=fr[i]/10900;
  const geo=q=>{const g=new THREE.InstancedBufferGeometry(),at=(k,T,off,s,nm)=>g.setAttribute(k,new THREE.BufferAttribute(new T(b,o+off,q.n*s),s,nm));const p=new Int16Array(b,o+q.pos,q.n*3),f=new Float32Array(p.length);for(let i=0;i<f.length;i++)f[i]=p[i]/16000;g.setAttribute('position',new THREE.BufferAttribute(f,3));at('normal',Int8Array,q.nor,3,true);at('aFem',Int8Array,q.fem,3,true);at('aSi',Uint8Array,q.si,3,false);at('aSw',Uint8Array,q.sw,3,true);at('aSlot',Uint8Array,q.slot,1,false);at('aBit',Uint16Array,q.bit,1,false);g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o+q.idx,q.t),1));return g;};
  return D={H,F,NB,W:H.bones.length*3,hi:geo(H.hi),lo:geo(H.lo),P:H.parts};});}
export const ready=()=>!!D;
export const SKIN=['#e2b592','#c99a74','#b07a55','#a06a45','#8a5a3c','#6b432c','#e8c3a2'],HAIR=['#1d1713','#2a1f1b','#6b4a2f','#b98c4a','#8d8780','#1d1d1f','#7a3b25'];
const VERT=`
uniform highp sampler2D uB;attribute vec3 aFem,aSi,aSw;attribute float aSlot,aBit;attribute vec4 iC0,iC1,iM,iN;varying vec3 vPC,vRP;varying float vSl;
vec3 unp(float c){return vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;}
mat4 bn(float b,int r){int x=int(b+.5)*3;vec4 a=texelFetch(uB,ivec2(x,r),0),c=texelFetch(uB,ivec2(x+1,r),0),d=texelFetch(uB,ivec2(x+2,r),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
bool worn(){return aBit<.5||mod(floor(iM.z/aBit),2.)>.5;}
`,SKINV=`int row=int(iM.x+.5);mat4 sk=bn(aSi.x,row)*aSw.x+bn(aSi.y,row)*aSw.y+bn(aSi.z,row)*aSw.z;float sl=floor(aSlot+.5);vSl=sl;vRP=position;
vec3 rp=position+aFem*(127./1500.)*iM.y;float puff=sl==6.?iN.x:sl==7.?iN.y:sl==2.?iN.x*.6:sl==0.?iN.y*.7:0.;rp+=normal*puff*.014;`;
const COL=`vPC=sl==0.?unp(iC0.x):sl==1.?unp(iC0.y):sl==2.?unp(iC0.z):sl==3.?(position.y<.028?vec3(.93,.92,.89):unp(iC0.w)):sl==4.?unp(iC1.x):sl==5.?vec3(.07,.07,.08):sl==6.?(iN.x>.5?unp(iC0.z):unp(iC0.y)):sl==7.?(iN.y>.5?unp(iC0.x):unp(iC0.y)):sl==8.?unp(iC1.y):sl==9.?vec3(.86,.85,.82):vec3(.95,.93,.88);`;
function mats(tex){const U={uB:{value:tex}};
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.78,metalness:0,side:THREE.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uWet:SEASON.wet});s.vertexShader=VERT+s.vertexShader.replace('#include <beginnormal_vertex>',SKINV+COL+'vec3 objectNormal=mat3(sk)*normal;').replace('#include <begin_vertex>','vec3 transformed=worn()?(sk*vec4(rp,1.)).xyz:vec3(0.);');
    s.fragmentShader='varying vec3 vPC,vRP;varying float vSl;uniform float uWet;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 c=vPC;if(vSl<.5){float st=floor(gl_FragCoord.x*0.);c*=1.+st;c*=.94+.06*smoothstep(-.004,.004,abs(vRP.y-1.0)-.006);}if(vSl>1.5&&vSl<2.5)c*=.9+.1*smoothstep(.0,.012,abs(vRP.y-.93));c=c*c*(c*.305306011+.682171111)+c*.012522878;diffuseColor.rgb*=c*(1.-.15*uWet);}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vSl>4.5&&vSl<5.5?.12:vSl>.5&&vSl<1.5?.55:vSl>2.5&&vSl<3.5?.45:roughnessFactor-.25*uWet;');};m.customProgramCacheKey=()=>'people';
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=VERT+s.vertexShader.replace('#include <begin_vertex>',SKINV+'vec3 transformed=worn()?(sk*vec4(rp,1.)).xyz:vec3(0.);vPC=vec3(0.);').replace('#include <beginnormal_vertex>','');};d.customProgramCacheKey=()=>'peopleD';return [m,d];}
const hex=h=>typeof h==='number'?h:parseInt(String(h||'#888888').slice(1),16);
/* a person: where, which way, what movement. look: {skin,hair,shirt,pants,shoe,extra,fem,wear:[…],long,sleeve} */
export class Person{
  constructor(look={}){this.x=0;this.y=0;this.z=0;this.ry=0;this.s=1;this.on=true;this.hero=false;this.M=null;this.a='idle';this.ta=Math.random()*4;this.b=null;this.tb=0;this.mix=1;this.rate=1;this.mv=0;this.turn=0;this.dress(look);}
  dress(l){this.look=l;const P=D.P;let m=0;for(const w of l.wear||['hair'])m|=P[w]||0;this.mask=m;this.c=[hex(l.shirt),hex(l.skin),hex(l.pants),hex(l.shoe||'#2b2f38'),hex(l.hair||'#1d1713'),hex(l.extra||'#d9633b')];this.fem=l.fem?1:0;this.long=l.long===false?0:1;this.sleeve=l.sleeve?1:0;}
  wear(part,v){const b=D.P[part]||0;this.mask=v?this.mask|b:this.mask&~b;}
  // change to another movement, blending over f seconds
  play(n,f=.22,rate=1){if(!D.H.clips[n])n='idle';this.rate=rate;if(this.a===n)return this;this.b=this.a;this.tb=this.ta;this.a=n;const c=D.H.clips[n];this.ta=c[3]?(n==='walk'||n==='run')&&(this.b==='walk'||this.b==='run')?this.tb/D.H.clips[this.b][2]*c[2]:0:0;this.mix=0;this.f=f;return this;}
}
const smp=(n,t,O,o,k,first)=>{const c=D.H.clips[n],F=D.F,NB=D.NB;let u=c[1]>1?t/c[2]*(c[3]?c[1]:c[1]-1):0;if(c[3])u-=Math.floor(u/c[1])*c[1];else u=Math.min(c[1]-1.001,Math.max(0,u));const i=u|0,f=u-i,a=(c[0]+i)*NB,b=(c[0]+(c[3]?(i+1)%c[1]:Math.min(c[1]-1,i+1)))*NB,p=k*(1-f),q=k*f;if(first)for(let j=0;j<NB;j++)O[o+j]=F[a+j]*p+F[b+j]*q;else for(let j=0;j<NB;j++)O[o+j]+=F[a+j]*p+F[b+j]*q;};
export class Crew{
  constructor(){this.list=[];this.max=GFX.lite?64:160;this.near=GFX.lite?6:26;this.tick=0;const W=D.W;this.data=new Float32Array(W*4*this.max);this.tex=new THREE.DataTexture(this.data,W,this.max,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;const [m,d]=mats(this.tex);this.mat=m;
    const mk=(g0,n)=>{const g=g0.clone(),I=(k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a;},at=['iC0','iC1','iM','iN'].map(I);const q=new THREE.InstancedMesh(g,m,n);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.customDepthMaterial=d;q.castShadow=true;q.receiveShadow=true;q.frustumCulled=false;q.count=0;q.at=at;return q;};
    this.hi=mk(D.hi,this.near+2);this.lo=mk(D.lo,this.max);}
  attach(scene){scene.add(this.hi,this.lo);this.list=this.list.filter(p=>p.hero);}
  add(look,o={}){const p=new Person(look);Object.assign(p,o);this.list.push(p);return p;}
  remove(p){const i=this.list.indexOf(p);if(i>=0)this.list.splice(i,1);}
  update(dt,cam){this.tick++;const C=cam.position,e=cam.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10],far=GFX.lite?95:GFX.ultra?260:170,V=[];for(const p of this.list){if(!p.on)continue;const px=p.M?p.M.elements[12]:p.x,py=p.M?p.M.elements[13]:p.y,pz=p.M?p.M.elements[14]:p.z,dx=px-C.x,dy=py-C.y,dz=pz-C.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);p.ta+=dt*p.rate;if(p.mix<1){p.mix=Math.min(1,p.mix+dt/p.f);p.tb+=dt;}if(!p.hero&&(d>far||d>9&&(dx*fx+dy*fy+dz*fz)/d<.25))continue;p.d=p.hero?d*.2:d;V.push(p);}
    V.sort((a,b)=>a.d-b.d);if(V.length>this.max)V.length=this.max;const O=this.data,ST=D.W*4,hiR=GFX.lite?7:20;let nh=0,nl=0;
    V.forEach((p,i)=>{const o=i*ST;// far away people are moved every second or third frame only
      if(p.d<30||p.row!==i||(this.tick+i)%3===0||p.mix<1){const k=p.mix*p.mix*(3-2*p.mix);smp(p.a,p.ta,O,o,k,true);if(k<1&&p.b)smp(p.b,p.tb,O,o,1-k,false);p.row=i;}
      const h=(p.hero||p.d<hiR)&&nh<this.hi.instanceMatrix.count,q=h?this.hi:this.lo,j=h?nh++:nl++,E=q.instanceMatrix.array,b=j*16,s=p.s;if(p.M)E.set(p.M.elements,b);else{const cs=Math.cos(p.ry)*s,sn=Math.sin(p.ry)*s;E[b]=cs;E[b+1]=0;E[b+2]=-sn;E[b+3]=0;E[b+4]=0;E[b+5]=s;E[b+6]=0;E[b+7]=0;E[b+8]=sn;E[b+9]=0;E[b+10]=cs;E[b+11]=0;E[b+12]=p.x;E[b+13]=p.y;E[b+14]=p.z;E[b+15]=1;}
      const [a0,a1,a2,a3]=q.at,c=p.c;a0.setXYZW(j,c[0],c[1],c[2],c[3]);a1.setXYZW(j,c[4],c[5],0,0);a2.setXYZW(j,i,p.fem,p.mask,0);a3.setXYZW(j,p.long,p.sleeve,0,0);});
    for(const [q,n] of [[this.hi,nh],[this.lo,nl]]){q.count=n;q.visible=n>0;if(n){q.instanceMatrix.needsUpdate=true;for(const a of q.at)a.needsUpdate=true;}}
    if(V.length)this.tex.needsUpdate=true;this.shown=V.length;}
}
// one crew for the whole world; it moves along when the map changes
export let crew=null;
export function staff(scene){if(!D)return null;crew??=new Crew();crew.attach(scene);return crew;}
// people who follow the streets (see traffic in common.js) get a body each
export function embody(list,upd,o){if(!crew)return false;const L=list.map((v,i)=>{const p=crew.add(stranger(i+(o.seed||1),o),{s:.94+((i*37)%17)/130});v.body=p;v.lazy=(i*13)%11===0;return p;});
  upd.push(()=>{list.forEach((v,i)=>{const p=L[i];p.on=!v.off&&v.x!==undefined;if(!p.on)return;p.x=v.x;p.z=v.z;p.y=v.y+(v.hop>0?Math.sin(v.hop/.45*Math.PI)*.3:0);p.ry=v.ry;if(v.hop>0)p.play('jump',.1);else if(v.hold>0)p.play(v.jt>0?'talk':'wave',.2);else p.play(o.beach&&v.lazy?'dance':'walk',.3,v.sp/1.42);});});return true;}
// somebody made up from a number, always the same for the same number
export function stranger(i,o={}){const r=k=>{const s=Math.sin(i*127.1+k*311.7+7.7)*43758.5453;return s-Math.floor(s);},P=(a,k)=>a[r(k)*a.length|0],fem=r(1)<.5,cold=o.cold,W=[];const hat=cold?r(2)<.4&&'beanie':o.nepal?r(2)<.2&&!fem&&'topi':r(2)<.16&&'cap';W.push(hat&&hat!=='cap'&&!fem?hat:fem?(r(3)<.62?'long':'bun'):'hair');if(hat==='cap'){if(!fem)W[0]='cap';}else if(hat&&fem)W.push(hat);if(!cold&&r(4)<.22)W.push('glasses');if(r(5)<.24)W.push('pack');if(cold&&r(6)<.55)W.push('scarf');const skirt=fem&&(o.nepal?r(7)<.5:!cold&&r(7)<.3);if(skirt)W.push('skirt');
  return {fem,skin:P(o.skin||SKIN,8),hair:P(o.hairs||HAIR,9),shirt:P(o.shirts||['#d9633b','#2f6fb3','#f4efe6','#3a9a6a','#e2b13c','#e98b8b','#5b4a7a','#26303f','#8fb3d9'],10),pants:P(skirt?['#c2342b','#d96a9b','#2f8a6a','#e0a43a','#7a3b8a','#f4efe6']:['#2b3340','#3b3330','#4a5160','#8a7a5f','#26303f','#5f7f9f'],11),shoe:P(['#f4efe6','#2b2f38','#d9433a','#5a3b28'],12),extra:P(['#6b4a35','#2f6fb3','#1d2230','#d9633b','#3a9a6a','#b8352c'],13),wear:W,long:cold||o.nepal||r(14)<.68,sleeve:cold||r(15)<.35};}

import * as THREE from 'three';
import {GFX,noise,ss,mix,SEASON} from './common.js?v=20';
import {lamplit} from './lamp.js?v=20';
// Animals: one skin each on a skeleton of its own (models/beasts.bin, made by tools/beasts). Legs are placed, not swung:
// a foot stays where it stands while the body moves on, so cats can duck, pigs can trot and nobody slides.
const D={};let all=false,wait=null,dogs=null;
export const loadBeasts=()=>wait??=pack('models/beasts.bin?v=20').then(()=>{all=true;return D;});
export const loadDog=()=>dogs??=pack('models/dog.bin?v=20');
const pack=u=>fetch(u).then(r=>{if(!r.ok)throw Error('beasts');return r.arrayBuffer();}).then(b=>{const n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
  for(const h of H){const g=new THREE.BufferGeometry(),P=new Int16Array(b,o+h.p,h.n*3),F=new Float32Array(h.n*3),c=new Uint8Array(b,o+h.c,h.n*4),C=new Float32Array(h.n*3),lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);for(let i=0;i<F.length;i++)F[i]=P[i]*h.k;for(let i=0;i<h.n;i++)for(let j=0;j<3;j++)C[i*3+j]=lin(c[i*4+j]/255);
    const N=new Int8Array(b,o+h.nr,h.n*4);g.setAttribute('position',new THREE.BufferAttribute(F,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(b,o+h.s,h.n*4),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(b,o+h.w,h.n*4),4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o+h.i,h.t),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),4);
    D[h.id]={...h,g,ix:Object.fromEntries(h.J.map((q,i)=>[q[0],i]))};}return D;});
export const tame=()=>all;
/* ---------- coats ---------- */
const CELLS=`vec3 h33(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
  vec2 cel(vec3 p){vec3 i=floor(p),f=p-i;float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),r=g+.18+.64*h33(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}`;
const COAT=[,
  // jaguar: rings with a dark middle on the flanks, full spots on legs, head and belly, bands on the tail
  `{float side=smoothstep(.38,.47,vR.y)*smoothstep(.50,.40,vR.z)*smoothstep(-.70,-.60,vR.z);vec3 wp=vec3(tn(vR.zy*13.),tn(vR.yz*13.+9.),tn(vR.zy*11.+17.))-.5;vec2 c=cel(vR*vec3(8.5,10.5,9.2)+wp*.50);float bl=tn(vR.zy*31.+vR.x*17.),b2=tn(vR.yz*vec2(38.,34.)+5.);
    float ring=smoothstep(.17,.23,c.x)*smoothstep(.47,.40,c.x)*smoothstep(.03,.10,c.y-c.x)*smoothstep(.36,.50,bl*.62+b2*.38+.05),mid=smoothstep(.10,.05,c.x+.05*b2)*step(.5,b2);
    vec2 e=cel(vR*vec3(19.,19.,18.)+wp*.7);float spot=smoothstep(.36,.27,e.x)*smoothstep(.2,.4,bl+.12);float m=mix(spot*.95,max(ring,mid*.8),side);if(vR.z<-.98)m=max(m*.4,smoothstep(.1,.35,sin(vR.z*62.)));if(vR.z>.74){vec2 h=cel(vR*vec3(44.,44.,42.));m=smoothstep(.34,.22,h.x)*.85*smoothstep(.86,.78,vR.z);}float inner=side*smoothstep(.36,.22,c.x)*smoothstep(.02,.1,c.y-c.x)*.30;
    float fr=tn(vec2(vR.z*12.+vR.x*6.,vR.y*70.+vR.x*40.)),fl=tn(vec2(vR.z*5.,vR.y*17.));diffuseColor.rgb*=(.80+.24*fr+.16*fl);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-inner),vec3(.016,.012,.009)*(1.+fr),m*(.86+.14*fr));}`,
  // scales in rows, plates on the back
  `{vec2 q=vec2(vR.z*26.,atan(vR.x,vR.y-.24)*9.);q.x+=step(1.,mod(q.y,2.))*.5;vec2 f=fract(q)-.5;float s=smoothstep(.5,.30,max(abs(f.x),abs(f.y))+.10*tn(q*.3));diffuseColor.rgb*=.55+.6*s;roughnessFactor0=mix(.78,.42,s);gB=s;}`,
  // bristles
  `{float fr=tn(vec2(vR.z*7.+vR.y*2.,vR.y*34.+vR.x*30.)),g=tn(vR.zy*3.);diffuseColor.rgb*=.68+.46*fr+.18*g;}`,
  // wet skin
  `{float g=tn(vR.zy*1.7),s=tn(vec2(vR.z*3.,vR.x*22.));diffuseColor.rgb*=.86+.24*g+.06*s;roughnessFactor0=.28;}`,
  // feathers
  `{float f=tn(vec2(vR.x*34.,vR.z*13.));diffuseColor.rgb*=.80+.36*f;}`,
  // hairy
  `{float f=tn(vec2(vR.x*60.+vR.z*44.,vR.y*70.));diffuseColor.rgb*=.6+.75*f;}`,
  // frog
  `{vec2 c=cel(vR*vec3(6.5,6.,6.5)+uSeed);float b=smoothstep(.42,.36,c.x);vec3 k=diffuseColor.rgb;if(k.r>.05){diffuseColor.rgb=mix(uC1,uC2,b)*k*1.25;}roughnessFactor0=.16;}`,
  // small bright scales
  `{float f=tn(vR.zy*48.);diffuseColor.rgb*=.75+.55*f;roughnessFactor0=.25;}`];
const MT={};
export function coat(pat,o={}){const key=pat+(o.c1||'');return MT[key]??=(()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,side:pat===6||pat===7?THREE.FrontSide:THREE.DoubleSide,shadowSide:THREE.FrontSide});m.userData.keep=true;
  m.onBeforeCompile=s=>{lamplit(s);Object.assign(s.uniforms,{uNz:{value:noise()},uWet:SEASON.wet,uC1:{value:new THREE.Color(o.c1||'#fff')},uC2:{value:new THREE.Color(o.c2||'#000')},uSeed:{value:o.seed||0}});
    s.vertexShader='varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;');
    s.fragmentShader='varying vec3 vR;uniform sampler2D uNz;uniform vec3 uC1,uC2;uniform float uSeed,uWet;float gB=0.;float tn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}\n'+CELLS+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat roughnessFactor0=.86;\n'+(COAT[pat]||'')+(pat<4?'if(!gl_FrontFacing){diffuseColor.rgb=vec3(.10,.018,.016)*(.5+vR.z*.0);roughnessFactor0=.35;}':'')).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughnessFactor0,.34,uWet*.6);')
      // light along the edge of the coat
      .replace('#include <aomap_fragment>',`{float e=1.-abs(dot(normal,geometryViewDir));reflectedLight.indirectDiffuse*=1.+${pat===4||pat===7||pat===8?'.2':'.75'}*e*e*e;}`);};
  m.customProgramCacheKey=()=>'beast'+pat;return m;})();}
/* ---------- skeleton ---------- */
const M=()=>new THREE.Matrix4(),V=()=>new THREE.Vector3(),T1=V(),T2=V(),R1=M(),I1=M(),E=new THREE.Euler(),TAU=Math.PI*2,fr=v=>v-Math.floor(v);
// how a kind moves: stride, gait, how far it ducks
const KIND={jaguar:{sz:1.12,st:1.25,run:7,duck:.17,tail:4},peccary:{sz:1.12,st:.62,run:3.2,duck:.04,tail:0},capybara:{sz:1.05,st:.66,run:4,duck:.05,tail:0},tapir:{sz:1.1,st:1.1,run:4.5,duck:.08,tail:0},monkey:{sz:1.35,st:.5,run:2.6,duck:.05,tail:4},caiman:{sz:1.25,st:.9,run:3,duck:0,tail:5},boto:{sz:1.15},macaw:{sz:1.25},spider:{sz:1.9,st:.55},frog:{sz:.2},piranha:{sz:1.2},dog:{sz:1.08,st:.62,run:4.4,duck:.05,tail:4}};
export class Beast{
  constructor(id,o={}){const d=D[id];this.id=id;this.d=d;this.K=KIND[id];const n=d.J.length;this.n=n;this.rot=Array.from({length:n},()=>new THREE.Euler());this.M=Array.from({length:n},()=>({matrixWorld:M()}));this.par=d.J.map(q=>q[1]);this.off=d.J.map(q=>{const p=q[1]>=0?d.J[q[1]]:[0,0,0,0,0];return [q[2]-p[2],q[3]-p[3],q[4]-p[4]];});
    const sk=new THREE.Skeleton(this.M,d.J.map(q=>M().makeTranslation(-q[2],-q[3],-q[4])));this.m=new THREE.SkinnedMesh(d.g,coat(d.pat,o));this.m.bindMode=THREE.DetachedBindMode;this.m.bind(sk,M());this.m.castShadow=!GFX.lite||id!=='frog';this.m.receiveShadow=true;this.m.frustumCulled=true;this.m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5,0),id==='caiman'?4:2.2);this.g=new THREE.Group();this.g.add(this.m);this.m.scale.setScalar(this.K.sz*(o.s||1));this.sz=this.K.sz*(o.s||1);
    this.ph=Math.random();this.t=Math.random()*50;this.sp=0;this.duck=0;this.sleep=0;this.bite=0;this.jaw=0;this.look=0;this.lookY=0;this.turn=0;this.air=0;this.sw=0;this.y0=0;this.pitch=0;this.leg={};
    if(this.i('fuL')>=0&&id!=='caiman'){for(const s of 'LR')for(const [u,l,f,w] of [['fu','fl','ff',0],['hu','hl','hf',1]]){const A=d.J[this.i(u+s)],B=d.J[this.i(l+s)],C=d.J[this.i(f+s)],a=[B[4]-A[4],B[3]-A[3]],b=[C[4]-B[4],C[3]-B[3]],c=[C[4]-A[4],C[3]-A[3]];const toe=[C[2],w?.02:.02,C[4]+(w?.07:.06)];this.leg[u+s]={u:this.i(u+s),l:this.i(l+s),f:this.i(f+s),hind:w,s:s==='L'?0:1,l1:Math.hypot(...a),l2:Math.hypot(...b),a0:Math.atan2(a[1],a[0]),b0:Math.atan2(b[1],b[0]),sg:Math.sign(a[1]*c[0]-a[0]*c[1])||1,toe,fv:[toe[1]-C[3],toe[2]-C[4]],par:d.J[this.i(u+s)][1]};}}
    this.pose(0);}
  i(n){return this.d.ix[n]??-1;}
  r(n,x=0,y=0,z=0){const i=this.i(n);if(i>=0)this.rot[i].set(x,y,z);}
  fk(i){const p=this.par[i],o=this.off[i],m=this.M[i].matrixWorld;m.makeRotationFromEuler(this.rot[i]);if(p<0)m.setPosition(o[0]+(this.rx||0),o[1]+(this.ry||0),o[2]+(this.rz||0));else{m.setPosition(o[0],o[1],o[2]);m.premultiply(this.M[p].matrixWorld);}}
  // one frame; sp: metres per second along its nose
  pose(dt){this.t+=dt;const id=this.id;if(id==='caiman')this.crawl(dt);else if(id==='spider')this.scuttle(dt);else if(id==='boto')this.swim(dt);else if(id==='macaw')this.flap(dt);else if(id==='piranha'){this.r('tl',0,Math.sin(this.t*22+this.ph*9)*.5,0);for(let i=0;i<this.n;i++)this.fk(i);}else if(id==='frog'){for(let i=0;i<this.n;i++)this.fk(i);}else this.four(dt);
    this.m.skeleton.update();}
  four(dt){const K=this.K,s=this.sz,v=Math.abs(this.sp)/s,t=this.t,run=ss(K.run*.45,K.run*.8,v),S=K.st*mix(.8,run>0?2.4:1,ss(.4,K.run*1.3,v)),k=ss(.05,.5,v)*(1-this.sleep)*(1-this.air),cat=this.id==='jaguar';this.ph=fr(this.ph+dt*v/S);const ph=this.ph,b=ph*TAU,z=this.sleep,br=Math.sin(t*1.9)*.004;
    const flex=run*k*Math.sin(b+.6),bob=k*(run*.045*Math.sin(b+1.9)+(1-run)*.012*Math.sin(b*2));this.ry=-this.duck*K.duck+bob*(cat?1:.7)+br*(1-k)+this.y0-(cat?.12:.05)*z;this.rz=0;
    const at=this.bite,rear=Math.sin(Math.min(1,at)*Math.PI);
    this.r('root',flex*(cat?.20:.12)-this.pitch-rear*.10,-this.turn*.12,k*(1-run)*.03*Math.sin(b));this.r('spine',-flex*(cat?.24:.14)+this.duck*.02,this.turn*.18+k*(1-run)*.05*Math.sin(b),0);this.r('chest',-flex*(cat?.12:.08)-rear*.08+this.duck*.03,this.turn*.18,-k*(1-run)*.03*Math.sin(b));
    const lk=Math.max(-1.1,Math.min(1.1,this.look)),nd=k*.05*Math.sin(b*2+1)*(1-run*.5),low=this.duck*(cat?.32:.1)+(this.graze||0);this.r('neck',low+nd+this.lookY*.4-rear*.25+.25*z,lk*.45,0);this.r('head',-low*.8-nd*.6+this.lookY*.6+flex*.1-rear*.1+.1*z,lk*.55,0);this.r('jaw',Math.min(.75,this.jaw*.75+rear*.6)+(this.chew?Math.max(0,Math.sin(t*9))*.10:0),0,0);this.r('nose',.12*Math.sin(t*1.3),.1*Math.sin(t*.9),0);
    if(K.tail){const wg=this.wag||0,w=t*(1.4+v*.35+wg*13),A=wg*.42+(cat?.10+.10*(1-run)+(this.duck>.5?.12:0):.08);const up=cat?run*.42+k*.10:0;this.r('t1',up*1.1-(cat?0:.1),A*Math.sin(w)+this.turn*.3,0);this.r('t2',up*.5,A*1.3*Math.sin(w-.8)+this.turn*.2,0);this.r('t3',-up*.3+(cat?.05:0),A*1.7*Math.sin(w-1.6),0);this.r('t4',-up*.3+.18*Math.sin(t*2.1)*(cat?1:.4),A*2*Math.sin(w-2.5),0);}
    for(let i=0;i<this.n;i++)if(!this.isLeg(i))this.fk(i);
    for(const n in this.leg){const L=this.leg[n];// when each foot touches down: walk, trot, gallop
      const of=run>.5?(L.hind?.0+.10*L.s:.46+.12*L.s):v>K.run*.28&&!cat||v>2.6?((L.hind?0:.5)+.5*L.s)%1:((L.hind?0:.25)+.5*L.s)%1,duty=mix(.64,.36,ss(K.run*.2,K.run*.8,v)),u=fr(ph+1-of),R=S*duty*.5;let dz,dy=0,pt=0;
      if(u<duty){const q=u/duty;dz=R*(1-2*q);pt=ss(.62,1,q)*.55;}else{const q=(u-duty)/(1-duty);dz=-R+2*R*(q*q*(3-2*q));dy=Math.sin(q*Math.PI)*(.09+.13*run)*(L.hind?1:1.1);pt=Math.sin(Math.min(1,q*1.5)*Math.PI)*.9;}
      dz*=k*Math.sign(this.sp||1);dy*=k;pt*=k;
      // in the air the front legs reach out, the hind legs trail behind; asleep all of them lie loose
      const a=this.air;if(a>0){dz=mix(dz,L.hind?-.42:.40,a);dy=mix(dy,.16,a);pt=mix(pt,L.hind?.9:.2,a);}if(rear>0&&!L.hind){dz+=rear*.22*(L.s?1:.5);dy+=rear*.20*(L.s?1:.35);pt+=rear*.4;}if(z>0){dz=mix(dz,L.hind?.10:.14,z);dy=mix(dy,.10,z);}
      if(this.sit&&L.hind){dz+=.16*this.sit;}
      this.ik(L,L.toe[2]+dz-(L.hind?1:0)*this.duck*-.05,L.toe[1]+dy,pt);}}
  isLeg(i){if(!this.legs){this.legs=new Set();for(const n in this.leg){const L=this.leg[n];this.legs.add(L.u).add(L.l).add(L.f);}}return this.legs.has(i);}
  ik(L,z,y,pt){const P=this.M[L.par].matrixWorld;I1.copy(P).invert();T1.set(L.toe[0],y,z).applyMatrix4(I1);const o=this.off[L.u],c=Math.cos(pt),s=Math.sin(pt),fy=L.fv[0]*c-L.fv[1]*s,fz=L.fv[0]*s+L.fv[1]*c;let dy=T1.y-fy-o[1],dz=T1.z-fz-o[2];const mx=(L.l1+L.l2)*.995;let q=Math.hypot(dy,dz);if(q>mx){dy*=mx/q;dz*=mx/q;q=mx;}q=Math.max(q,Math.abs(L.l1-L.l2)+.01);const de=Math.atan2(dy,dz),co=Math.max(-1,Math.min(1,(L.l1*L.l1+q*q-L.l2*L.l2)/(2*L.l1*q))),al=de+L.sg*Math.acos(co),by=L.l1*Math.sin(al),bz=L.l1*Math.cos(al),be=Math.atan2(dy-by,dz-bz),r1=-(al-L.a0),r2=-(be-L.b0);
    this.rot[L.u].set(r1,0,Math.max(-.3,Math.min(.3,(T1.x-o[0]-(this.off[L.l][0]+this.off[L.f][0]))*.9)));this.rot[L.l].set(r2-r1,0,0);this.rot[L.f].set(pt-r2,0,0);this.fk(L.u);this.fk(L.l);this.fk(L.f);}
  // caiman: legs to the side on land, tail in the water
  crawl(dt){const v=Math.abs(this.sp)/this.sz,w=this.sw,S=this.K.st;this.ph=fr(this.ph+dt*(w>.5?.35+v*.42:v/S));const b=this.ph*TAU,k=ss(.03,.4,v)*(1-w),t=this.t,z=this.sleep,up=ss(.2,1.4,v)*(1-w)*.10;this.ry=up+Math.sin(t*1.3)*.006*(1-k)-(1-w)*(1-ss(.02,.5,v))*.10;this.r('root',-this.pitch,k*.12*Math.sin(b)-this.turn*.1,0);this.r('spine',0,-k*.13*Math.sin(b)+this.turn*.15+w*.05*Math.sin(b),0);this.r('chest',0,-k*.12*Math.sin(b)+this.turn*.15,0);
    const at=Math.sin(Math.min(1,this.bite)*Math.PI),lk=Math.max(-.6,Math.min(.6,this.look));this.r('neck',-at*.22+this.lookY*.4,lk*.5+this.shake_(at),0);this.r('head',-at*.32-this.jaw*.18+this.lookY*.4,lk*.5+this.shake_(at),0);this.r('jaw',this.jaw*.62+at*.72,0,0);
    const A=.05+k*.10+w*(.10+.12*ss(0,2.5,v));for(let i=1;i<=5;i++)this.r('t'+i,0,A*(1+i*.28)*Math.sin(b-i*.75)+this.turn*.12,0);
    for(const s of ['L','R'])for(const [u,l,f,o] of [['fu','fl','ff',0],['hu','hl','hf',.5]]){const sg=s==='L'?1:-1,q=b+(o+(s==='L'?0:.5))*TAU,sw=Math.sin(q),li=Math.max(0,Math.cos(q)),bk=w*(o?1.15:1.25);this.r(u+s,0,-sg*(k*.42*sw)+sg*bk,sg*(k*.42*li-up*1.6+.12*w));this.r(l+s,0,-sg*k*.25*sw,sg*(k*.2*li-up*1.2+.2*w));this.r(f+s,k*.3*li,sg*k*.2*sw,sg*(up*2.4-k*.4*li));}
    for(let i=0;i<this.n;i++)this.fk(i);void z;}
  shake_(a){return a>.1&&this.grip?Math.sin(this.t*19)*.35*a:0;}
  scuttle(dt){const v=Math.abs(this.sp)/this.sz;this.ph=fr(this.ph+dt*Math.max(v/this.K.st,this.turn?.8:0));const b=this.ph*TAU,k=ss(.02,.3,v),z=this.sleep,at=Math.sin(Math.min(1,this.bite)*Math.PI),t=this.t;this.ry=Math.sin(t*2)*.006+k*.008*Math.sin(b*2)-z*.10+at*.03;this.r('root',-at*.42-this.pitch-(this.rear||0)*.4,0,0);this.r('ab',at*.2,0,0);
    'abcd'.split('').forEach((n,i)=>{for(const s of ['L','R']){const sg=s==='L'?1:-1,q=b+((i+(s==='L'?0:1))%2)*Math.PI+i*.35,sw=Math.sin(q),li=Math.max(0,Math.cos(q)),f=(i===0?1:0)*(at+(this.rear||0)*.8);this.r(n+'1'+s,-f*.5,sg*-sw*k*.32,sg*(li*k*.30+f*.75-z*.55+.02*Math.sin(t*2+i)));this.r(n+'2'+s,0,0,sg*(-li*k*.12-f*.1-z*.35));this.r(n+'3'+s,0,0,sg*(-li*k*.10+f*.35-z*.9));}});
    for(let i=0;i<this.n;i++)this.fk(i);}
  swim(dt){const v=Math.abs(this.sp);this.ph=fr(this.ph+dt*(.5+v*.16));const b=this.ph*TAU,A=.10+.02*v;this.r('root',-this.pitch+A*.2*Math.sin(b),0,this.roll||0);this.r('chest',A*.3*Math.sin(b+.5)+(this.arc||0)*.18,0,0);this.r('head',-(this.arc||0)*.1,0,0);this.r('t1',A*Math.sin(b-.6)-(this.arc||0)*.25,0,0);this.r('t2',A*1.5*Math.sin(b-1.3)-(this.arc||0)*.25,0,0);this.r('fl',A*2.2*Math.sin(b-2.1),0,0);this.r('fnL',0,.2,-.15+.1*Math.sin(b));this.r('fnR',0,-.2,.15-.1*Math.sin(b));for(let i=0;i<this.n;i++)this.fk(i);}
  flap(dt){const g=this.glide||0;this.ph=fr(this.ph+dt*mix(4.1,1,g));const b=this.ph*TAU,f=this.fold||0,A=mix(.85,.08,g)*(1-f);for(const s of ['L','R']){const k=s==='L'?1:-1;this.r('w1'+s,0,k*f*1.35,k*(A*Math.sin(b)+.12*(1-f)-f*.35));this.r('w2'+s,0,k*f*1.2,k*(A*.7*Math.sin(b-.9)));}this.ry=-(1-f)*.05*Math.sin(b)*(1-g);this.r('root',-this.pitch-f*.9,0,this.roll||0);this.r('head',f*.8+this.lookY,this.look,0);this.r('tl',-.1*(1-f),0,0);for(let i=0;i<this.n;i++)this.fk(i);}
  // where something on a bone is in the world
  at(bone,x,y,z,out){const i=this.i(bone);return out.set(x,y,z).applyMatrix4(this.M[i].matrixWorld).multiplyScalar(this.sz).applyMatrix4(this.g.matrix);}
}
/* ---------- snakes: a skin over the way the head has gone ---------- */
const SKIN={anaconda:{L:6.4,r:.135,c:['#5c5f33','#1a1a12','#b59b4a'],p:0},bushmaster:{L:2.9,r:.052,c:['#b98a55','#241812','#e0c79a'],p:1},coral:{L:1.3,r:.022,c:['#c2241c','#0e0c0c','#efe2b0'],p:2},boa:{L:2.6,r:.05,c:['#3f8a34','#e9ecd2','#c9cf62'],p:3}};
const SM={};function scales(k){return SM[k]??=(()=>{const o=SKIN[k],m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42});m.userData.keep=true;m.onBeforeCompile=s=>{lamplit(s);Object.assign(s.uniforms,{uNz:{value:noise()},uA:{value:new THREE.Color(o.c[0])},uB:{value:new THREE.Color(o.c[1])},uC:{value:new THREE.Color(o.c[2])},uL:{value:o.L/o.r}});s.vertexShader='varying vec2 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv;');s.vertexShader='#define USE_UV\n'+s.vertexShader;
    const P=[`float cx=s*uL/5.2,row=abs(a)-.55;vec2 q=vec2(fract(cx)-.5,row*1.5);float o=length(q*vec2(1.,1.2));float side=abs(a)-1.75;vec2 q2=vec2(fract(cx+.5)-.5,side*1.1);c=mix(uA,uB,smoothstep(.40,.34,o));float o2=length(q2);c=mix(c,uB,smoothstep(.34,.30,o2));c=mix(c,uC,smoothstep(.20,.16,o2));c=mix(c,uC*.9,smoothstep(2.1,2.7,abs(a)));`,
      `float cx=s*uL/9.;float d=abs(fract(cx)-.5)*2.+abs(a)*.62;c=mix(uA,uB,smoothstep(1.02,.94,d));c=mix(c,uA*.8,smoothstep(.55,.45,d));c=mix(c,uC,smoothstep(1.9,2.6,abs(a)));`,
      `float f=fract(s*uL/16.);c=f<.34?uA:f<.42?uC:f<.70?uB:f<.78?uC:uA;`,
      `float f=fract(s*uL/11.);c=mix(uA,uB,smoothstep(.10,.04,abs(f-.5)+abs(a)*.12-.02));c=mix(c,uC,smoothstep(1.6,2.4,abs(a)));`][o.p];
    s.fragmentShader='varying vec2 vS;uniform vec3 uA,uB,uC;uniform float uL;uniform sampler2D uNz;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float s=vS.x,a=(vS.y-.5)*6.2832,sc;{vec3 c;{${P}} vec2 k=vec2(s*uL*3.,a*7.);k.x+=step(1.,mod(k.y,2.))*.5;k=fract(k)-.5;sc=smoothstep(.52,.2,abs(k.x)+abs(k.y)*.8);diffuseColor.rgb=c*(.62+.5*sc);
      float hd=s*uL;if(hd<3.4&&hd>1.4&&abs(abs(a)-1.05)<.2-.2*abs(hd-2.4))diffuseColor.rgb=vec3(.02,.015,.01);}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.62,.34,sc);');};m.customProgramCacheKey=()=>'snake'+o.p;return m;})();}
export class Snake{
  constructor(kind,o={}){this.id=kind;const k=this.K=SKIN[kind];this.s=o.s||1;this.L=k.L*this.s;this.r=k.r*this.s;const n=this.n=GFX.lite?44:72,m=this.m_=GFX.lite?8:12,g=new THREE.BufferGeometry(),uv=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){uv.push(i/n,j/m);if(i<n&&j<m){const a=i*(m+1)+j;ix.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);}}this.P=new Float32Array((n+1)*(m+1)*3);this.N=new Float32Array(this.P.length);g.setAttribute('position',new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(this.N,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
    this.m=new THREE.Mesh(g,scales(kind));this.m.castShadow=this.m.receiveShadow=true;this.m.frustumCulled=false;this.g=new THREE.Group();this.g.add(this.m);this.x=this.y=this.z=0;this.yaw=0;this.tr=[];this.rise=0;this.jaw=0;this.t=Math.random()*9;this.dirty=true;}
  // lie in a loose coil, or stretched out
  lay(x,z,yaw,H,coil=true){this.x=x;this.z=z;this.yaw=yaw;this.tr=[];const st=.06*this.s*(this.K.L>4?2:1);let a=yaw+Math.PI,px=x,pz=z,q=0;for(let i=0;i*st<this.L*1.1;i++){this.tr.push([px,H(px,pz),pz]);const c=coil?Math.min(1.1/Math.max(.2,this.L*.10+q*.06),6):Math.sin(q*2.2/this.L*3)*2.2/this.L;a+=c*st;px+=Math.sin(a)*st;pz+=Math.cos(a)*st;q+=st;}this.y=H(x,z);this.dirty=true;}
  // the head goes on, winding a little to both sides; H: ground height
  go(dt,v,H){this.t+=dt;const w=Math.sin(this.t*(2.2+v*.9))*(.55-.2*Math.min(1,v/4)),a=this.yaw+w;this.x+=Math.sin(a)*v*dt;this.z+=Math.cos(a)*v*dt;this.y=H(this.x,this.z);const h=this.tr[0],st=.06*this.s*(this.K.L>4?2:1);if(!h||Math.hypot(this.x-h[0],this.z-h[2])>st){this.tr.unshift([this.x,this.y,this.z]);const m=Math.ceil(this.L/st*1.3)+6;if(this.tr.length>m)this.tr.length=m;this.dirty=true;}}
  // go where a friend's browser says that the head is
  follow(x,z,yaw,H){this.x=x;this.z=z;this.yaw=yaw;this.y=H(x,z);const h=this.tr[0],st=.06*this.s*(this.K.L>4?2:1);if(!h||Math.hypot(x-h[0],z-h[2])>st){this.tr.unshift([x,this.y,z]);const m=Math.ceil(this.L/st*1.3)+6;if(this.tr.length>m)this.tr.length=m;this.dirty=true;}}
  pose(){const n=this.n,m=this.m_,T=this.tr;if(T.length<3)return;const P=this.P,N=this.N,r0=this.r,big=this.K.L>4,up=this.rise,ox=T[0][0],oy=T[0][1],oz=T[0][2];this.g.position.set(ox,oy,oz);let k=0,ac=0;const C=[];const hx=this.x-ox,hz=this.z-oz;
    for(let i=0;i<=n;i++){const s=i/n*this.L;while(k<T.length-2){const d=Math.hypot(T[k+1][0]-T[k][0],T[k+1][2]-T[k][2]);if(ac+d>=s)break;ac+=d;k++;}const d=Math.hypot(T[k+1][0]-T[k][0],T[k+1][2]-T[k][2])||1e-4,f=Math.min(1,(s-ac)/d),q=1-Math.min(1,s/(this.L*.3)),l=up*q*q*(3-2*q);C.push([T[k][0]+(T[k+1][0]-T[k][0])*f-ox+hx*q*q,T[k][1]+(T[k+1][1]-T[k][1])*f-oy+l+(this.lunge||0)*0,T[k][2]+(T[k+1][2]-T[k][2])*f-oz+hz*q*q]);}
    if(up>.02){// raised, the neck draws back into an S and the head looks forward
      const fx=Math.sin(this.yaw),fz=Math.cos(this.yaw),lg=this.lunge||0;for(let i=0;i<=n;i++){const q=1-Math.min(1,i/n/.3);if(q<=0)break;const b=Math.sin(q*Math.PI)*-.35*up+q*q*(lg*this.L*.32+.12*up);C[i][0]+=fx*b;C[i][2]+=fz*b;C[i][1]-=lg*up*q*.5;}}
    for(let i=0;i<=n;i++){const a=C[Math.max(0,i-1)],b=C[Math.min(n,i+1)],c=C[i];let tx=a[0]-b[0],ty=a[1]-b[1],tz=a[2]-b[2];const l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;let sx=tz,sz=-tx;const q=Math.hypot(sx,sz)||1;sx/=q;sz/=q;const ux=ty*sz,uy=tz*sx-tx*sz,uz=-ty*sx;
      const u=i/n,hd=u*this.L/r0;let r=r0*(hd<1?.55+.45*Math.sqrt(Math.max(0,hd)):1)*(hd<2.6?.86+.24*Math.sin(Math.min(1,hd/2.6)*Math.PI):.80+.20*ss(2.6,12,hd))*(1-.94*Math.pow(ss(.55,1,u),1.4)*1);if(i===0)r*=.25;const fl=hd<3?.68:.90;
      for(let j=0;j<=m;j++){const g=(j/m-.5)*TAU,cs=Math.cos(g),sn=Math.sin(g),o=(i*(m+1)+j)*3,w=hd<3?1.12:1;P[o]=c[0]+(ux*cs*fl+sx*sn*w)*r;P[o+1]=c[1]+(uy*cs*fl)*r+r*fl*.92;P[o+2]=c[2]+(uz*cs*fl+sz*sn*w)*r;N[o]=ux*cs+sx*sn;N[o+1]=uy*cs;N[o+2]=uz*cs+sz*sn;}}
    this.m.geometry.attributes.position.needsUpdate=this.m.geometry.attributes.normal.needsUpdate=true;this.dirty=false;void big;}
}

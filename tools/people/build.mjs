// Makes models/people.bin: the body (refined from a CC0 model), clothes, hair and all movements.
//   npm i three@0.170.0 && node tools/people/build.mjs
import {glb,THREE} from './load.mjs';import {writeFileSync} from 'node:fs';import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
const V3=THREE.Vector3,Qn=THREE.Quaternion,M4=THREE.Matrix4;
const g=await glb(new URL('./worker.glb',import.meta.url).pathname);g.scene.updateMatrixWorld(true);
let sk=null;const meshes=[];g.scene.traverse(o=>{if(o.isSkinnedMesh){meshes.push(o);sk=sk||o;}});const bones=sk.skeleton.bones,inv=sk.skeleton.boneInverses,BN=bones.map(b=>b.name),bone=n=>bones[BN.indexOf(n)];
const keep=BN.filter(n=>!/^(Bone|PoleTarget|Thumb2|Fingers)/.test(n)),remap=BN.map(n=>{const i=keep.indexOf(n);return i>=0?i:keep.indexOf(/Thumb2/.test(n)?n.replace('Thumb2','Thumb1'):/Fingers/.test(n)?n.replace('Fingers','MiddleHand'):'Hips');});const J=n=>keep.indexOf(n);
const K=.957,LIFT=.945,W=.392;const toRest=v=>new V3(v.x*K,(v.z+LIFT)*K,-v.y*K),fix=new M4().makeBasis(new V3(1,0,0),new V3(0,0,-1),new V3(0,1,0)).multiply(new M4().makeScale(1/K,1/K,1/K));fix.multiplyMatrices(new M4().makeTranslation(0,0,-LIFT),new M4().set(1/K,0,0,0, 0,0,-1/K,0, 0,1/K,0,0, 0,0,0,1));
const S={shirt:0,skin:1,pants:2,shoe:3,hair:4,eye:5,shin:6,arm:7,extra:8,sock:9,white:10};
/* ---------- body ---------- */
const P=[],Wt=[],SI=[],F=[],key=new Map(),grp={Shirt:'shirt',Skin:'skin',Pants:'pants',Eyes:'eye',Socks:'sock',Hair:'hair'};
for(const m of meshes){const p=m.geometry.attributes.position,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,ix=m.geometry.index,q=new V3();const id=[];
  for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const sl=grp[m.material.name],eye=sl==='eye'&&q.z>-.7,k=(eye?'e'+m.name:'b')+[q.x,q.y,q.z].map(v=>Math.round(v*2500)).join();let j=key.get(k);if(j===undefined){j=P.length;key.set(k,j);P.push(toRest(q));const w=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)].map((b,n)=>[remap[b],sw.getComponent(i,n)]).filter(a=>a[1]>.001);Wt.push(w);}id.push(j);}
  for(let i=0;i<ix.count;i+=3){const t=[id[ix.getX(i)],id[ix.getX(i+1)],id[ix.getX(i+2)]];if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;const c=new V3().add(P[t[0]]).add(P[t[1]]).add(P[t[2]]).divideScalar(3);let s=grp[m.material.name];if(s==='eye'&&c.y<.4)s='shoe';if(s==='skin'&&c.y<.62)s='shin';if(s==='skin'&&Math.abs(c.x)>.3&&Math.abs(c.x)<.745&&c.y>1.2&&c.y<1.7)s='arm';F.push([...t,S[s]]);}}
console.log('verts',P.length,'tris',F.length,'height',Math.max(...P.map(p=>p.y)).toFixed(3),Math.min(...P.map(p=>p.y)).toFixed(3));
const norm=w=>{const m=new Map();for(const [b,x] of w)m.set(b,(m.get(b)||0)+x);let a=[...m].sort((x,y)=>y[1]-x[1]).slice(0,4);const s=a.reduce((q,x)=>q+x[1],0);return a.map(x=>[x[0],x[1]/s]);};
function loop(P,Wt,F){const E=new Map(),ek=(a,b)=>a<b?a*1e6+b:b*1e6+a,ring=P.map(()=>new Set()),bnd=P.map(()=>[]);
  F.forEach(([a,b,c],f)=>{for(const [x,y,z] of [[a,b,c],[b,c,a],[c,a,b]]){const k=ek(x,y);let e=E.get(k);if(!e)E.set(k,e={a:x,b:y,o:[],i:-1});e.o.push(z);ring[x].add(y);ring[y].add(x);}});
  for(const e of E.values())if(e.o.length!==2){bnd[e.a].push(e.b);bnd[e.b].push(e.a);}
  const nP=[],nW=[],mix=L=>{const p=new V3(),w=[];for(const [i,k] of L){p.addScaledVector(P[i],k);for(const [b,x] of Wt[i])w.push([b,x*k]);}return [p,norm(w)];};
  P.forEach((p,i)=>{let L;if(bnd[i].length){L=bnd[i].length===2?[[i,.75],[bnd[i][0],.125],[bnd[i][1],.125]]:[[i,1]];}else{const n=ring[i].size,be=n===3?3/16:3/(8*n);L=[[i,1-n*be],...[...ring[i]].map(j=>[j,be])];}const [a,w]=mix(L);nP.push(a);nW.push(w);});
  for(const e of E.values()){const L=e.o.length===2?[[e.a,.375],[e.b,.375],[e.o[0],.125],[e.o[1],.125]]:[[e.a,.5],[e.b,.5]],[a,w]=mix(L);e.i=nP.length;nP.push(a);nW.push(w);}
  const nF=[];for(const [a,b,c,s] of F){const x=E.get(ek(a,b)).i,y=E.get(ek(b,c)).i,z=E.get(ek(c,a)).i;nF.push([a,x,z,s],[x,b,y,s],[z,y,c,s],[x,y,z,s]);}return [nP,nW,nF];}
const split=f=>{const m=new Map(),p=[],w=[],o=[];for(const t of f){const q=t.slice(0,3).map(i=>{let j=m.get(i);if(j===undefined){j=p.length;m.set(i,j);p.push(P[i].clone());w.push(norm(Wt[i]));}return j;});o.push([...q,t[3]]);}return [p,w,o];};
const hiF=split(F.filter(f=>f[3]!==S.eye&&f[3]!==S.hair)),eyF=split(F.filter(f=>f[3]===S.eye)),haF=split(F.filter(f=>f[3]===S.hair));
// eyes: smaller pupils on white
{const [p,w,f]=eyF,c=new Map();const L=[-1,1].map(s=>{const v=p.filter(q=>Math.sign(q.x)===s&&q.y>1.55),ys=v.map(q=>q.y).sort((a,b)=>a-b);return {s,v,ys};});for(const {s,v} of L){const lo=Math.min(...v.map(q=>q.y)),eye=v.filter(q=>q.y<lo+.03),m=eye.reduce((a,q)=>a.add(q),new V3()).divideScalar(eye.length);console.log('eye',s,m.toArray().map(x=>x.toFixed(4)).join(' '),'of',eye.length,'top',Math.max(...eye.map(q=>q.y)).toFixed(4),'zmax',Math.max(...eye.map(q=>q.z)).toFixed(4));for(const q of eye){q.sub(m).multiplyScalar(.74).add(m);q.z+=.0052;}c.set(s,m);}
  globalThis.EYE=c;}
/* ---------- things to wear: small shapes on one bone, each with a bit so it can be left out ---------- */
const PART={hair:1,long:2,cap:4,beanie:8,topi:16,helmet:32,glasses:64,pack:128,skirt:256,scarf:512,phone:1024,bun:2048};
const hd=new V3(0,1.68,-.045);// middle of the head in rest space
const G=(geo,x,y,z,rx=0,ry=0,rz=0)=>geo.applyMatrix4(new M4().compose(new V3(x,y,z),new Qn().setFromEuler(new THREE.Euler(rx,ry,rz)),new V3(1,1,1)));
const cap=(r,h,sx=1,sy=1,sz=1,n=18,m=8)=>new THREE.SphereGeometry(r,n,m,0,Math.PI*2,0,h).scale(sx,sy,sz);
function parts(q){const L=[],a=(k,geo,slot,b)=>L.push([PART[k],geo,S[slot],b]);const n=q?18:9,m=q?9:5,H=hd;
  // hair laid in rings from the crown down, open in front, with a little wave
  const mane=(R,seg)=>{const p=[],ix=[];R.forEach(([y,rx,rz,z,op])=>{for(let i=0;i<=seg;i++){const t=op+(Math.PI*2-2*op)*i/seg,w=1+.02*Math.cos(t*11+y*22);p.push(Math.sin(t)*rx*w,H.y+y,H.z+z+Math.cos(t)*rz*w);}});for(let r=0;r<R.length-1;r++)for(let i=0;i<seg;i++){const a=r*(seg+1)+i,b=a+seg+1;ix.push(a,b,a+1,a+1,b,b+1);}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(p,3));o.setIndex(ix);o.computeVertexNormals();return o;},top=[[.147,.004,.004,-.02,0],[.143,.035,.04,-.02,0],[.127,.066,.078,-.018,0],[.1,.09,.11,-.012,.02],[.068,.099,.124,-.012,.34],[.03,.101,.127,-.016,.74]],sg=q?26:12;
  a('long',mane([...top,[-.02,.1,.124,-.02,1.02],[-.08,.097,.112,-.022,1.2],[-.14,.1,.106,-.022,1.32],[-.2,.108,.104,-.026,1.42],[-.255,.104,.094,-.034,1.55],[-.29,.082,.07,-.045,1.7]],sg),'hair','Head');
  a('bun',mane([...top,[-.02,.094,.118,-.02,1.25],[-.07,.074,.1,-.026,1.6]],sg),'hair','Head');a('bun',G(new THREE.SphereGeometry(.046,n,m).scale(1,.92,.9),0,H.y+.085,H.z-.145),'hair','Head');
  a('cap',G(cap(.119,Math.PI*.5,1,1.02,1.16,n,m),0,H.y+.03,H.z-.01,-.05),'extra','Head');{const b=new THREE.CylinderGeometry(.1,.1,.012,n,1,false,-Math.PI/2,Math.PI);b.scale(.92,1,.95);a('cap',G(b,0,H.y+.035,H.z+.1,.16),'extra','Head');}a('cap',G(new THREE.SphereGeometry(.012,6,4),0,H.y+.152,H.z-.015),'extra','Head');
  a('beanie',G(cap(.122,Math.PI*.52,1,1.16,1.12,n,m),0,H.y+.03,H.z-.012,-.12),'extra','Head');a('beanie',G(new THREE.TorusGeometry(.115,.017,q?7:5,n).rotateX(Math.PI/2).scale(1,1.3,1.1),0,H.y+.035,H.z-.012,-.12),'white','Head');a('beanie',G(new THREE.SphereGeometry(.036,8,6),0,H.y+.175,H.z-.03),'white','Head');
  a('topi',G(new THREE.CylinderGeometry(.092,.116,.1,n,1),0,H.y+.105,H.z-.01,-.12),'extra','Head');a('topi',G(new THREE.CylinderGeometry(.1175,.118,.03,n,1,true),0,H.y+.068,H.z-.007,-.12),'white','Head');
  a('helmet',G(cap(.138,Math.PI*.62,1,1.06,1.12,n,m),0,H.y+.02,H.z-.004,-.12),'extra','Head');a('helmet',G(new THREE.CylinderGeometry(.139,.139,.062,n,1,true,-1.05,2.1).scale(1,1,1.08),0,H.y+.012,H.z+.012),'eye','Head');
  for(const x of [-1,1])a('glasses',G(new THREE.SphereGeometry(.03,q?10:6,q?8:4).scale(1.05,.78,.34),x*.036,H.y+.006,H.z+.112,0,x*.16),'eye','Head');a('glasses',G(new THREE.BoxGeometry(.018,.007,.008),0,H.y+.01,H.z+.118),'eye','Head');for(const x of [-1,1])a('glasses',G(new THREE.BoxGeometry(.006,.008,.12),x*.083,H.y+.012,H.z+.05,0,x*.12),'eye','Head');
  const rb=(w,h,d,r)=>{const k=q?4:2,o=new THREE.BoxGeometry(w,h,d,k,k,k),p=o.attributes.position,v=new V3(),c=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));v.sub(c);if(v.lengthSq()>1e-9)v.setLength(r).add(c);else v.copy(c);p.setXYZ(i,v.x,v.y,v.z);}const w2=mergeVertices((()=>{o.deleteAttribute('uv');o.deleteAttribute('normal');return o;})(),1e-4);w2.computeVertexNormals();return w2;};
  a('pack',G(rb(.27,.38,.15,.06),0,1.28,-.225),'extra','Torso');a('pack',G(rb(.19,.16,.06,.025),0,1.19,-.315),'white','Torso');for(const x of [-1,1]){a('pack',G(rb(.028,.3,.022,.009),x*.1,1.33,.082,-.1),'extra','Torso');a('pack',G(rb(.028,.022,.2,.009),x*.1,1.472,-.02),'extra','Torso');}
  a('scarf',G(new THREE.TorusGeometry(.078,.03,q?8:5,q?18:10).rotateX(Math.PI/2).scale(1.05,1.25,1),0,1.51,-.045,.12),'white','Neck');a('scarf',G(rb(.06,.24,.022,.01),.045,1.385,.088,-.12),'white','Torso');
  a('phone',G(rb(.017,.13,.066,.006),-.835,1.44,0,Math.PI/2),'eye','PalmR');
  // a skirt follows both legs
  {const c=new THREE.CylinderGeometry(.155,.27,.62,q?22:12,q?6:3,true);c.scale(1,1,.8);G(c,0,.655,-.02);L.push([PART.skirt,c,S.pants,(x,y)=>{const t=Math.max(0,Math.min(1,(.86-y)/.3)),r=Math.max(0,Math.min(1,.5+x*4));return [[J('Hips'),1-t*.85],[J('UpperLegL'),t*.85*r],[J('UpperLegR'),t*.85*(1-r)]].filter(a=>a[1]>.01);}]);}
  return L;}
const smooth=(p,f)=>{const n=p.map(()=>new V3()),a=new V3(),b=new V3();for(const [i,j,k] of f){a.subVectors(p[j],p[i]);b.subVectors(p[k],p[i]);a.cross(b);n[i].add(a);n[j].add(a);n[k].add(a);}return n.map(v=>v.normalize());};
// the same person, narrower at the shoulders and waist, wider at the hips
const fem=(p,s)=>{const x=p.x,y=p.y,ax=Math.abs(x),t=THREE.MathUtils.smoothstep,d=new V3();if(s===S.eye||y>1.52&&ax<.2){const k=t(y,1.52,1.6);d.x-=x*.05*k;if(p.z>.03&&y<1.64)d.z-=.006*k;return d;}
  if(ax>.17&&y>1.3){d.x-=Math.sign(x)*.034;const r=1-t(ax,.17,.3)*.18;d.y+=(1.46-y)*(1-r);d.z+=(-.05-p.z)*(1-r);return d;}
  if(y>.78){const sh=t(y,1.25,1.42)*.12,wa=Math.exp(-(((y-1.1)/.11)**2))*.14,hi=Math.exp(-(((y-.9)/.12)**2))*.13;d.x+=x*(hi-wa-sh);d.z+=(p.z+.03)*(hi*.7-wa*.6);const ch=Math.exp(-(((y-1.3)/.075)**2))*Math.exp(-(((ax-.075)/.06)**2));if(p.z>0)d.z+=ch*.04;return d;}
  d.x-=Math.sign(x)*.004+(x-Math.sign(x)*.12)*.08*t(y,.7,.2);return d;};
function make(hi){const VX=[],IX=[];const put=(p,w,f,bit,nrm)=>{// one vertex per position and slot, so colours stay crisp
    const N=nrm||smooth(p,f),m=new Map();for(const t of f)for(let q=0;q<3;q++){const k=t[q]*16+t[3];let j=m.get(k);if(j===undefined){j=VX.length;m.set(k,j);VX.push({p:p[t[q]],n:N[t[q]],w:w[t[q]],s:t[3],b:bit});}IX.push(j);}};
  const [bp,bw,bf]=hi?loop(...hiF):hiF;put(bp,bw,bf,0);put(...eyF,0);{const [a,b,c]=hi?loop(...haF):haF;put(a,b,c,PART.hair);}
  if(hi)for(const [sd,m] of EYE){const e=new THREE.SphereGeometry(1,12,8).scale(.0165,.0098,.0085).rotateY(sd*.3).translate(m.x+sd*.001,m.y-.0005,m.z+.0052),n0=e.attributes.position.count,p=[],n=[],w=[],f=[];for(let i=0;i<n0;i++){p.push(new V3().fromBufferAttribute(e.attributes.position,i));n.push(new V3().fromBufferAttribute(e.attributes.normal,i));w.push([[J('Head'),1]]);}const ix=e.index.array;for(let i=0;i<ix.length;i+=3)f.push([ix[i],ix[i+1],ix[i+2],S.white]);put(p,w,f,0,n);}
  for(const [bit,geo0,slot,b] of parts(hi)){let geo=geo0;geo.deleteAttribute('uv');if(!geo.index)geo=mergeVertices(geo);const p=[],n=[],w=[],f=[];for(let i=0;i<geo.attributes.position.count;i++){const v=new V3().fromBufferAttribute(geo.attributes.position,i);p.push(v);n.push(new V3().fromBufferAttribute(geo.attributes.normal,i));w.push(typeof b==='string'?[[J(b),1]]:norm(b(v.x,v.y)));}const ix=geo.index.array;for(let i=0;i<ix.length;i+=3)f.push([ix[i],ix[i+1],ix[i+2],slot]);put(p,w,f,bit,n);}
  return {VX,IX};}
const hi=make(true),lo=make(false);console.log('hi',hi.VX.length,hi.IX.length/3,'lo',lo.VX.length,lo.IX.length/3);
/* ---------- movement ---------- */
const clip=n=>g.animations.find(a=>a.name.endsWith('Man_'+n)),frames=[],clips={};
const grab=()=>{g.scene.updateMatrixWorld(true);const o=[];for(const n of keep){const i=BN.indexOf(n),m=new M4().makeScale(W,W,W).multiply(new M4().multiplyMatrices(bones[i].matrixWorld,inv[i])).multiply(fix);const e=m.elements;o.push(e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]);}frames.push(o);};
const T0=bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]);const setClip=(n,t)=>{bones.forEach((b,i)=>{b.position.copy(T0[i][0]);b.quaternion.copy(T0[i][1]);b.scale.copy(T0[i][2]);});const m=new THREE.AnimationMixer(g.scene);m.clipAction(clip(n)).play();m.update(t);m.stopAllAction&&0;};
const take=(name,src,t0,t1,n,loop=1)=>{const s=frames.length;for(let i=0;i<n;i++){setClip(src,t0+(t1-t0)*i/(loop?n:Math.max(1,n-1)));post&&post(i/n);grab();}clips[name]=[s,n,+((t1-t0)||1).toFixed(3),loop];};let post=null;
// hand-made poses: point the limbs where they should go, seen from the person (x left, y up, z forward)
const wp=o=>o.getWorldPosition(new V3()),up=()=>g.scene.updateMatrixWorld(true);
function turn(b,q){const pq=b.parent.getWorldQuaternion(new Qn()),w=b.getWorldQuaternion(new Qn());b.quaternion.copy(pq.invert().multiply(q.multiply(w)));up();}
function aim(b,c,d){up();const a=wp(c).sub(wp(b)).normalize();turn(b,new Qn().setFromUnitVectors(a,new V3(...d).normalize()));}
const rot=(b,x,y=0,z=0)=>{up();turn(bone(b),new Qn().setFromEuler(new THREE.Euler(x,y,z)));};
const footOff={};{setClip('Standing',.8);}
setClip('Idle',0);up();for(const s of 'LR'){const l=bone('LowerLeg'+s),f=bone('Foot'+s);footOff[s]=new M4().copy(l.matrixWorld).invert().multiply(f.matrixWorld);}
const footTo=(s,pitch=null)=>{up();const l=bone('LowerLeg'+s),f=bone('Foot'+s),m=new M4().multiplyMatrices(l.matrixWorld,footOff[s]);if(pitch!==null){const p=new V3(),q=new Qn(),k=new V3();m.decompose(p,q,k);const fw=new V3(0,0,1).applyQuaternion(new Qn().setFromEuler(new THREE.Euler(pitch,0,0)));const cur=new V3(0,0,1).applyQuaternion(q.clone().multiply(footQ[s].clone().invert()));q.premultiply(new Qn().setFromUnitVectors(cur,fw));m.compose(p,q,k);}
  m.premultiply(f.parent.matrixWorld.clone().invert()).decompose(f.position,f.quaternion,f.scale);up();};
const footQ={};for(const s of 'LR'){footQ[s]=bone('Foot'+s).getWorldQuaternion(new Qn());}
function pose(o,base='Idle',t=0){setClip(base,t);const B=bone('Body');up();if(o.y!==undefined||o.z){const p=wp(B);p.y+=(o.y||0)/W;p.z+=(o.z||0)/W;p.x+=(o.x||0)/W;B.position.copy(B.parent.worldToLocal(p));up();}
  if(o.body)rot('Body',...o.body);if(o.torso)rot('Abdomen',...o.torso);if(o.chest)rot('Torso',...o.chest);if(o.head)rot('Head',...o.head);
  for(const s of 'LR'){const k=s==='L'?1:-1,m=d=>d&&[d[0]*k,d[1],d[2]],a=o['arm'+s]||o.arm,l=o['leg'+s]||o.leg;if(a){aim(bone('UpperArm'+s),bone('LowerArm'+s),m(a[0]));aim(bone('LowerArm'+s),bone('Palm'+s),m(a[1]));if(a[2])aim(bone('Palm'+s),bone('MiddleHand'+s),m(a[2]));}if(l){aim(bone('UpperLeg'+s),bone('LowerLeg'+s),m(l[0]));const L_=bone('LowerLeg'+s),f=bone('Foot'+s);up();const m1=new M4().multiplyMatrices(L_.matrixWorld,footOff[s]),fp=new V3().setFromMatrixPosition(m1),a0=fp.sub(wp(L_)).normalize();turn(L_,new Qn().setFromUnitVectors(a0,new V3(...m(l[1])).normalize()));void f;footTo(s,l[2]===undefined?0:l[2]);}else if(o.y!==undefined||o.body)footTo(s,o.foot===undefined?null:o.foot);}
  // stand on the ground: the lower foot touches it
  if(o.ground){up();const y=Math.min(wp(bone('FootL')).y,wp(bone('FootR')).y)-.05;const p=wp(B);p.y-=y;B.position.copy(B.parent.worldToLocal(p));for(const s of 'LR')bone('Foot'+s).position.y+=0;up();for(const s of 'LR'){const f=bone('Foot'+s),q=wp(f);q.y-=y;f.position.copy(f.parent.worldToLocal(q));}up();}}
const still=(n,o,b,t)=>{const s=frames.length;pose(o,b,t);grab();clips[n]=[s,1,1,1];};
const moving=(n,N,d,f)=>{const s=frames.length;for(let i=0;i<N;i++){const [o,b,t]=[].concat(f(i/N,i/N*Math.PI*2));pose(o,b||'Idle',t||0);grab();}clips[n]=[s,N,d,1];};
take('idle','Idle',0,4.1667,34);take('walk','Walk',0,1.0417,24);take('run','Run',0,.875,20);take('jump','Jump',.12,.8,10,0);take('clap','Clapping',.2,1.5,20);
{const hip=1.92*W;// height of the hips when standing
still('sit',{y:.16,body:[-.16,0,0],head:[.12,0,0],leg:[[.12,.12,1],[.06,-.75,.62],-.25],arm:[[.16,-.72,.5],[-.12,.12,.95]]});
still('astride',{y:.16,body:[.22,0,0],head:[-.16,0,0],leg:[[.34,-.42,.8],[.05,-.92,-.32],.1],arm:[[.2,-.62,.72],[.02,-.12,.98]]});
still('stand',{leg:[[.1,-1,.06],[.06,-1,-.06],0],ground:1,arm:[[.22,-.86,.34],[-.05,.1,.95]]});
still('ski',{body:[.5,0,0],head:[-.4,0,0],leg:[[.1,-.8,.62],[.04,-.86,-.46],0],ground:1,arm:[[.35,-.72,.42],[.12,-.3,.9]]});
still('hang',{y:.14,body:[-.06,0,0],leg:[[.08,-.16,1],[.05,-.8,.42],.3],arm:[[.42,.7,.2],[.02,1,.12]]});
moving('swim',20,1.1,(u,a)=>[{y:-.0,body:[1.36,0,Math.sin(a)*.18],head:[-.75,0,0],armL:[[.35*Math.max(0,Math.cos(a))+.1,Math.sin(a)*-.75,Math.cos(a)],[.1,Math.sin(a-.5)*-.9,Math.cos(a-.5)]],armR:[[.35*Math.max(0,-Math.cos(a))+.1,Math.sin(a)*.75,-Math.cos(a)],[.1,Math.sin(a-.5)*.9,-Math.cos(a-.5)]],legL:[[.06,-.12+.24*Math.sin(a*3),-1],[.04,-.2+.24*Math.sin(a*3-.7),-1],1.2],legR:[[.06,-.12-.24*Math.sin(a*3),-1],[.04,-.2-.24*Math.sin(a*3-.7),-1],1.2]}]);
moving('float',16,1.6,(u,a)=>[{y:.03*Math.sin(a),body:[.12,0,0],arm:[[.8,-.35,.45+.3*Math.sin(a)],[.35,-.12,.9+.2*Math.sin(a)]],legL:[[.15,-.95,.35+.3*Math.sin(a)],[.05,-1,-.35],.8],legR:[[.15,-.95,.35-.3*Math.sin(a)],[.05,-1,-.35],.8]}]);
moving('wave',14,.75,(u,a)=>[{torso:[0,0,.05],armR:[[.72,.42,.2],[.12+.42*Math.sin(a),1,.1],[.12+.55*Math.sin(a),1,.1]],head:[0,0,.08]},'Idle',.2]);
const cyc=(a,b,t)=>a+(b-a)*(.5-.5*Math.cos(t));
moving('dance',32,1.9,(u,a)=>{const b=a*2,s=Math.sin(a),h=Math.abs(Math.sin(b));return [{x:.07*s,body:[.05,.25*s,.06*s],torso:[0,-.2*s,-.1*s],head:[.12*Math.sin(b*2),.2*s,0],legL:[[.16-.1*s,-1,.12+.24*h],[.05,-1,-.12-.2*h],0],legR:[[.16+.1*s,-1,.12+.24*h],[.05,-1,-.12-.2*h],0],ground:1,armL:[[.55,-.25+.35*s,.5],[-.35+.3*s,.75,.6]],armR:[[.55,-.25-.35*s,.5],[-.35-.3*s,.75,.6]]}];});
moving('dance2',32,1.9,(u,a)=>{const s=Math.sin(a),c=Math.cos(a),b=Math.sin(a*2);return [{x:.05*s,body:[0,.35*b,.05*s],torso:[.05,-.3*b,0],head:[0,.3*c,.1*s],legL:[[.14,-1,.18+.18*Math.max(0,s)],[.03,-1,-.2-.35*Math.max(0,s)],.2*Math.max(0,s)],legR:[[.14,-1,.18+.18*Math.max(0,-s)],[.03,-1,-.2-.35*Math.max(0,-s)],.2*Math.max(0,-s)],ground:1,armL:[[.45,cyc(.2,.95,a*2),.35],[.05+.2*c,1,.2]],armR:[[.45,cyc(.95,.2,a*2),.35],[.05-.2*c,1,.2]]}];});
moving('cheer',18,.8,(u,a)=>{const h=Math.max(0,Math.sin(a));return [{y:0,leg:[[.12,-1,.1+.2*(1-h)],[.04,-1,-.1-.2*(1-h)],h*.6],ground:1,arm:[[.45,.9,.15],[.05+.12*Math.sin(a*2),1,.05]],head:[-.2,0,0]}];});
still('point',{armR:[[.18,.02,1],[.06,.05,1]],armL:[[.35,-.9,-.1],[-.25,-.65,.5]],torso:[0,.12,0]});
moving('phone',8,2.4,(u,a)=>[{armR:[[.2,-.93,.22],[-.28,.52,.78],[-.2,.62,.75]],head:[.32+.04*Math.sin(a),-.08,0]},'Idle',u*4]);
moving('talk',24,3,(u,a)=>[{armL:[[.2,-.9,.2+.1*Math.sin(a)],[-.05+.2*Math.sin(a*2),.1+.35*Math.sin(a),.9]],armR:[[.22,-.9,.15],[-.2+.15*Math.sin(a*3),-.1+.3*Math.sin(a*2),.85]],head:[.06*Math.sin(a*2),.12*Math.sin(a),0]},'Idle',u*4.1]);
still('bench',{y:-.26,body:[-.1,0,0],leg:[[.12,-.02,1],[.05,-1,.12],0],arm:[[.2,-.85,.3],[-.12,-.2,.9]]});
still('ground',{y:-(hip-.1),body:[-.1,0,0],leg:[[.55,.22,.9],[-.9,-.22,.35],-.3],arm:[[.25,-.75,.45],[-.1,-.35,.9]]});
still('lean',{y:-.02,body:[-.12,0,0],head:[.12,0,0],leg:[[.08,-1,.22],[.03,-1,.1],0],arm:[[.3,-.85,.12],[-.75,.1,.55]]});
moving('fall',10,.8,(u,a)=>[{body:[.2,0,0],arm:[[.9,.35+.2*Math.sin(a),.1],[.7,.7+.2*Math.sin(a+1),.2]],legL:[[.2,-.9,.4+.2*Math.sin(a)],[.05,-.9,-.4],.7],legR:[[.2,-.9,.4-.2*Math.sin(a)],[.05,-.9,-.4],.7]}]);
moving('surf',8,2,(u,a)=>[{body:[.12,1.1,.06*Math.sin(a)],head:[0,-.7,0],leg:[[.5,-.8,.18],[.18,-1,-.12],0],ground:1,armL:[[.95,.1+.1*Math.sin(a),.1],[.9,.15,.35]],armR:[[.95,.05-.1*Math.sin(a),.1],[.9,.1,.3]]}]);}
console.log('frames',frames.length,Object.entries(clips).map(([k,v])=>k+':'+v[1]).join(' '));
/* ---------- file ---------- */
const bin=[],push=b=>{const pad=(4-bin.reduce((s,x)=>s+x.length,0)%4)%4;if(pad)bin.push(Buffer.alloc(pad));const o=bin.reduce((s,x)=>s+x.length,0);bin.push(Buffer.from(b.buffer,b.byteOffset,b.byteLength));return o;};const cl=(v,a,b)=>Math.max(a,Math.min(b,Math.round(v)));
const pack=({VX,IX})=>{const n=VX.length,p=new Int16Array(n*3),m=new Int8Array(n*3),nr=new Int8Array(n*3),si=new Uint8Array(n*3),sw=new Uint8Array(n*3),s=new Uint8Array(n),b=new Uint16Array(n);VX.forEach((v,i)=>{const d=fem(v.p,v.s);for(let k=0;k<3;k++){const c='xyz'[k];p[i*3+k]=cl(v.p[c]*16000,-32767,32767);nr[i*3+k]=cl(v.n[c]*127,-127,127);m[i*3+k]=cl(d[c]*1500,-127,127);}
    const w=v.w.slice(0,3),t=w.reduce((a,x)=>a+x[1],0);let left=255;w.forEach((x,k)=>{si[i*3+k]=x[0];const q=k===w.length-1?left:cl(x[1]/t*255,0,left);sw[i*3+k]=q;left-=q;});s[i]=v.s;b[i]=v.b;});return {n,t:IX.length,pos:push(p),fem:push(m),nor:push(nr),si:push(si),sw:push(sw),slot:push(s),bit:push(b),idx:push(new Uint16Array(IX))};};
const H={bones:keep,clips,parts:PART,slots:S,hi:pack(hi),lo:pack(lo),nf:frames.length};const fr=new Int16Array(frames.length*keep.length*12);let q=0,mx=0;for(const f of frames)for(const v of f){mx=Math.max(mx,Math.abs(v));fr[q++]=cl(v*10900,-32767,32767);}H.frames=push(fr);console.log('largest',mx.toFixed(2),'bones',keep.length);
const js=Buffer.from(JSON.stringify(H)),padj=Buffer.alloc((4-(js.length+4)%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(js.length+padj.length);const out=Buffer.concat([len,js,padj,...bin]);writeFileSync(new URL('../../models/people.bin',import.meta.url),out);console.log('file',(out.length/1024|0)+' kB');

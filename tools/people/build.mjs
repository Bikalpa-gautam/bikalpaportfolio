// First step for models/people.bin: all movements, on the skeleton of a CC0 model by Quaternius (worker.glb), into moves.bin.
//   npm i three@0.170.0 && node tools/people/build.mjs
// The second step, build.py, moves them over to the man and the woman and makes the bodies.
import {glb,THREE} from './load.mjs';import {writeFileSync} from 'node:fs';
const V3=THREE.Vector3,Qn=THREE.Quaternion,M4=THREE.Matrix4;
const g=await glb(new URL('./worker.glb',import.meta.url).pathname);g.scene.updateMatrixWorld(true);
let sk=null;const meshes=[];g.scene.traverse(o=>{if(o.isSkinnedMesh){meshes.push(o);sk=sk||o;}});const bones=sk.skeleton.bones,inv=sk.skeleton.boneInverses,BN=bones.map(b=>b.name),bone=n=>bones[BN.indexOf(n)];
const keep=BN.filter(n=>!/^(Bone|PoleTarget|Thumb2|Fingers)/.test(n)),remap=BN.map(n=>{const i=keep.indexOf(n);return i>=0?i:keep.indexOf(/Thumb2/.test(n)?n.replace('Thumb2','Thumb1'):/Fingers/.test(n)?n.replace('Fingers','MiddleHand'):'Hips');});const J=n=>keep.indexOf(n);
const K=.957,LIFT=.945,W=.392;const toRest=v=>new V3(v.x*K,(v.z+LIFT)*K,-v.y*K),fix=new M4().makeBasis(new V3(1,0,0),new V3(0,0,-1),new V3(0,1,0)).multiply(new M4().makeScale(1/K,1/K,1/K));fix.multiplyMatrices(new M4().makeTranslation(0,0,-LIFT),new M4().set(1/K,0,0,0, 0,0,-1/K,0, 0,1/K,0,0, 0,0,0,1));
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
moving('surf',8,2,(u,a)=>[{body:[.12,1.1,.06*Math.sin(a)],head:[0,-.7,0],leg:[[.5,-.8,.18],[.18,-1,-.12],0],ground:1,armL:[[.95,.1+.1*Math.sin(a),.1],[.9,.15,.35]],armR:[[.95,.05-.1*Math.sin(a),.1],[.9,.1,.3]]}]);
// in the rainforest: crouch, sneak, climb, carry, aim, draw a bow, swing, hold a torch
moving('crouch',8,3,(u,a)=>[{body:[.42+.02*Math.sin(a),0,0],head:[-.36,.1*Math.sin(a),0],legL:[[.16,-.16,1],[.04,-1,-.12],0],legR:[[.16,-.95,.34],[.06,-.3,-1],1.15],ground:1,armL:[[.2,-.62,.62],[-.22,-.3,.92]],armR:[[.24,-.86,.3],[-.16,-.45,.86]]}]);
moving('sneak',20,1.1,(u,a)=>{const L=q=>{const s=Math.sin(q),c=Math.max(0,Math.cos(q)),t=.78+.44*s,k=t-1.32-.62*c;return [[.12,-Math.cos(t),Math.sin(t)],[.04,-Math.cos(k),Math.sin(k)],.45*c];};return [{body:[.62,.07*Math.sin(a),0],head:[-.52,0,0],legL:L(a),legR:L(a+Math.PI),ground:1,armL:[[.24,-.7,.45-.3*Math.sin(a)],[-.12,-.35,.9]],armR:[[.24,-.7,.45+.3*Math.sin(a)],[-.12,-.35,.9]]}];});
moving('climb',16,1.15,(u,a)=>{const s=Math.sin(a);return [{body:[-.04,0,.05*s],head:[-.34,0,0],legL:[[.62,-.42+.36*s,.72],[-.34,-.88,.18],.2],legR:[[.62,-.42-.36*s,.72],[-.34,-.88,.18],.2],armL:[[.42,.42-.42*s,.75],[-.32,.86-.2*s,.5]],armR:[[.42,.42+.42*s,.75],[-.32,.86+.2*s,.5]]}];});
still('carry',{armR:[[.2,-.95,.16],[-.02,-.42,.9]],leg:[[.1,-1,.06],[.06,-1,-.06],0],ground:1});
still('ready',{chest:[.05,-.22,0],head:[0,.2,0],leg:[[.12,-1,.1],[.06,-1,-.1],0],ground:1,armL:[[.16,-.74,.62],[-.74,-.12,.66]],armR:[[.4,-.9,-.08],[-.42,-.3,.84]]});
still('aim',{body:[.04,-.32,0],chest:[.05,-.3,0],head:[.05,.55,-.1],legL:[[.12,-1,.26],[.05,-1,-.06],0],legR:[[.18,-1,-.02],[.06,-1,-.3],0],ground:1,armL:[[.02,-.36,.93],[-.34,.36,.87]],armR:[[.72,-.5,.42],[-.78,.42,.46]]});
still('bow',{body:[0,-.5,0],chest:[0,-.42,0],head:[0,.88,0],legL:[[.14,-1,.24],[.06,-1,-.06],0],legR:[[.2,-1,-.06],[.06,-1,-.2],0],ground:1,armL:[[.1,.02,1],[.02,.05,1]],armR:[[.9,.05,.02],[-.8,.12,.58]]});
moving('slash',12,.46,(u,a)=>{const q=Math.min(1,Math.max(0,(u-.22)/.5)),k=q*q*(3-2*q),w=Math.min(1,u/.22);return [{body:[.05+.16*k,-.5*w+1.0*k,0],chest:[0,-.2*w+.45*k,0],head:[0,.5*w-1.05*k,0],legL:[[.14,-1,.3],[.05,-1,-.05],0],legR:[[.16,-1,-.1],[.06,-1,-.3],0],ground:1,armR:[[.62-1.15*k,.62-1.05*k,.1+.85*Math.sin(k*3.14)+.45*k],[.35-1.1*k,.9-1.35*k,.12+.75*k]],armL:[[.4,-.8,.2+.2*k],[-.2,-.2,.9]]}];});clips.slash[3]=0;
still('torch',{armR:[[.34,-.46,.72],[.04,.84,.5]],leg:[[.1,-1,.06],[.06,-1,-.06],0],ground:1});}
console.log('frames',frames.length,Object.entries(clips).map(([k,v])=>k+':'+v[1]).join(' '));
/* ---------- file: header, then 3 x 4 matrices per bone and frame ---------- */
const rest={};bones.forEach((b,i)=>{const p=new V3().setFromMatrixPosition(inv[i].clone().invert());rest[b.name]=[p.x*K,(p.z+LIFT)*K,-p.y*K].map(v=>+v.toFixed(4));});
const fr=new Int16Array(frames.length*keep.length*12);let q=0;for(const f of frames)for(const v of f)fr[q++]=Math.max(-32767,Math.min(32767,Math.round(v*10900)));
const js=Buffer.from(JSON.stringify({bones:keep,clips,nf:frames.length,rest,frames:0})),pad=Buffer.alloc((4-(js.length+4)%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(js.length+pad.length);writeFileSync(new URL('./moves.bin',import.meta.url),Buffer.concat([len,js,pad,Buffer.from(fr.buffer)]));

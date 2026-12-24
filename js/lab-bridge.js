// A light footbridge under a walker: steady-state single-mode response, D = 1/√((1−r²)² + (2ζr)²), r = f_step / f₁.
import * as THREE from 'three';
import {stage,mesh,mat,INK,ACC,bindRange} from './lab/stage.js';
import {block} from './lab/block.js';
import {Player} from './world/player.js?v=10';
export function mount(reduced){
  const $=s=>document.querySelector(s);
  const st=stage($('#bridge-canvas'),{target:[0,2.3,0],dist:44,az:.42,el:.25,fov:30,shadow:15,sun:[-10,22,16],floorY:-1.4,shiftX:.235,narrowFov:1.7});if(!st)return false;
  const pace=$('#pace'),z=$('#zeta'),f1=2.0,L=12.2,SEG=24,deckY=3.35;
  const daf=(r,zeta)=>1/Math.sqrt((1-r*r)**2+(2*zeta*r)**2);
  /* ---------- the bank, the stream and the bridge ---------- */
  const bank=x=>{const a=Math.abs(x);return a>7?3.2:a<3.4?.55:.55+(3.2-.55)*(1-Math.cos(Math.PI*(a-3.4)/3.6))/2;};
  const h=(x,zz)=>bank(x)+Math.sin(zz*.9+x*.4)*.08;
  st.scene.add(block({w:22,d:12,nx:66,nz:24,h,colorAt:(x,zz,y,sl)=>y<.9?'#c9b48f':sl>.55?'#a7905f':Math.abs(x)>7.5&&Math.sin(x*1.3+zz*.8)>.6?'#93b45c':'#86ad55'}));
  const water=mesh(new THREE.BoxGeometry(7.1,.62,11.96),new THREE.MeshStandardMaterial({color:'#5f9fb0',roughness:.15,metalness:.05,transparent:true,opacity:.82}),0,.48+.31,0,st.scene);water.castShadow=false;
  for(const s of [-1,1]){mesh(new THREE.BoxGeometry(1.4,1.1,3),mat('#d3cab9'),s*6.75,2.75,0,st.scene);}
  const seg=new THREE.InstancedMesh(new THREE.BoxGeometry(L/SEG+.02,.24,1.9),mat('#ffffff'),SEG);seg.castShadow=seg.receiveShadow=true;st.scene.add(seg);
  const post=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,1.05,.07),mat(INK),(SEG/2+1)*2);post.castShadow=true;st.scene.add(post);
  const rail=new THREE.InstancedMesh(new THREE.BoxGeometry(L/SEG+.02,.07,.07),mat(INK),SEG*2);rail.castShadow=true;st.scene.add(rail);
  for(const [x,zz,s] of [[-9,-3.4,1.2],[-8.2,3.6,.9],[8.6,-3,1.1],[9.3,2.6,.8],[-9.6,.4,.7]]){const y=h(x,zz);mesh(new THREE.CylinderGeometry(.13,.18,1.2,5),mat('#6e5240'),x,y+.6*s,zz,st.scene).scale.setScalar(s);
    mesh(new THREE.IcosahedronGeometry(1.25,0),mat(['#6f9c4c','#5f8f45','#7da557'][Math.abs(x*3|0)%3]),x,y+1.9*s,zz,st.scene).scale.setScalar(s);}
  for(const [x,zz,s] of [[-1.6,-3,.45],[2.1,2.4,.6],[.4,4.4,.35]])mesh(new THREE.DodecahedronGeometry(1,0),mat('#9b958c'),x,.6,zz,st.scene).scale.set(s,s*.7,s);
  const walker=new Player();walker.group.scale.setScalar(.95);walker.group.remove(walker.light);st.scene.add(walker.group);
  /* ---------- response ---------- */
  let t=0,s=.05,dir=1;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),Sc=new THREE.Vector3(1,1,1),E=new THREE.Euler(),cI=new THREE.Color(INK),cA=new THREE.Color(ACC),cc=new THREE.Color();
  const readD=$('#bridge-d'),dot=$('#daf-dot'),curve=$('#daf-curve'),band=$('#daf-band');
  const FX=f=>(f-1.2)/1.6*300,FY=(d,dm)=>100-Math.min(1,d/dm)*94;
  function drawCurve(){const zeta=z.value/100,dm=Math.min(60,daf(1,zeta)*1.08);let p='';for(let i=0;i<=160;i++){const f=1.2+1.6*i/160;p+=(i?'L':'M')+FX(f).toFixed(1)+' '+FY(daf(f/f1,zeta),dm).toFixed(1);}curve.setAttribute('d',p);
    band.setAttribute('x',FX(1.6));band.setAttribute('width',FX(2.4)-FX(1.6));return dm;}
  let dm=drawCurve();
  function frame(dt){
    const fp=+pace.value,zeta=z.value/100,r=fp/f1,D=daf(r,zeta),phi=Math.atan2(2*zeta*r,1-r*r);t+=dt;
    if(!reduced){s+=dir*dt*.75*fp/L;if(s>.97||s<.03){dir*=-1;s=Math.max(.03,Math.min(.97,s));}}
    const A=Math.min(.75,.032*D),amp=A*Math.sin(2*Math.PI*fp*t-phi),y=q=>deckY-amp*Math.sin(Math.PI*q),k=Math.min(1,Math.abs(amp)/.6);
    for(let i=0;i<SEG;i++){const q0=i/SEG,q1=(i+1)/SEG,qm=(q0+q1)/2,x=-L/2+L*qm,ya=y(q0),yb=y(q1);
      E.set(0,0,Math.atan2(yb-ya,L/SEG));Q.setFromEuler(E);P.set(x,(ya+yb)/2,0);M.compose(P,Q,Sc);seg.setMatrixAt(i,M);
      seg.setColorAt(i,cc.copy(cI).lerp(cA,k*Math.sin(Math.PI*qm)));
      for(const sd of [-1,1]){P.set(x,(ya+yb)/2+1.02,sd*.88);M.compose(P,Q,Sc);rail.setMatrixAt(i*2+(sd>0?1:0),M);}}
    for(let i=0;i<=SEG/2;i++){const q=i/(SEG/2);for(const sd of [-1,1]){P.set(-L/2+L*q,y(q)+.55,sd*.88);M.compose(P,Q.identity(),Sc);post.setMatrixAt(i*2+(sd>0?1:0),M);}}
    seg.instanceMatrix.needsUpdate=rail.instanceMatrix.needsUpdate=post.instanceMatrix.needsUpdate=true;seg.instanceColor.needsUpdate=true;
    const wx=-L/2+L*s;walker.group.position.set(wx,y(s)+.12,-.15);walker.group.rotation.y=dir>0?Math.PI/2:-Math.PI/2;
    const ph=Math.PI*fp*t,sw=reduced?0:Math.sin(ph)*.7;walker.legL.rotation.x=sw;walker.legR.rotation.x=-sw;walker.armL.rotation.x=-sw*.8;walker.armR.rotation.x=sw*.8;walker.body.position.y=Math.abs(Math.cos(ph))*.06;
    readD.textContent='×'+D.toFixed(1);readD.classList.toggle('hot',D>6);
    dot.setAttribute('cx',FX(fp).toFixed(1));dot.setAttribute('cy',FY(D,dm).toFixed(1));
    return !reduced;
  }
  st.onFrame(frame);
  /* ---------- controls: two sliders, or drag along the curve ---------- */
  bindRange(pace,$('#pace-out'),x=>x.toFixed(2)+' Hz',()=>{if(reduced)frame(0),st.render();st.wake();});
  bindRange(z,$('#zeta-out'),x=>x.toFixed(1)+'%',()=>{dm=drawCurve();if(reduced)frame(0),st.render();st.wake();});
  const svg=$('#daf');let drag=false;const fromX=e=>{const r=svg.getBoundingClientRect(),f=1.2+Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*1.6;pace.value=f;pace.dispatchEvent(new Event('input'));};
  svg.addEventListener('pointerdown',e=>{drag=true;svg.setPointerCapture(e.pointerId);fromX(e);});svg.addEventListener('pointermove',e=>{if(drag)fromX(e);});svg.addEventListener('pointerup',()=>{drag=false;});
  frame(0);st.render();
  return true;
}

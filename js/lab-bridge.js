// A light footbridge under a walker: steady-state single-mode response, D = 1/√((1−r²)² + (2ζr)²), r = f_step / f₁.
import * as THREE from 'three';
import {stage,mesh,smooth,concrete,boards,ACC,CREAM,bindRange} from './lab/stage.js?v=15';
export function mount(reduced){
  const $=s=>document.querySelector(s);
  const st=stage('bridge',$('#bridge-lab .scene'),{target:[0,3.4,0],dist:29,az:.4,el:.15,shiftX:.18,narrow:1.55,shiftN:.2});if(!st)return false;
  const pace=$('#pace'),z=$('#zeta'),f1=2.0,L=12.2,SEG=24,deckY=3.35;
  const daf=(r,zeta)=>1/Math.sqrt((1-r*r)**2+(2*zeta*r)**2);
  /* ---------- the bank, the stream and the bridge ---------- */
  // the island, its two banks and the channel between them belong to the ground of the lagoon (stage.js)
  for(const s of [-1,1]){mesh(new THREE.BoxGeometry(1.4,1.1,3),concrete('#c9c0af'),s*6.75,2.75,0,st.scene);}
  const seg=new THREE.InstancedMesh(new THREE.BoxGeometry(L/SEG+.02,.24,1.9),boards('#ffffff',{span:1.2,grain:.7}),SEG);seg.castShadow=seg.receiveShadow=true;st.scene.add(seg);
  const post=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,1.05,.07),smooth(CREAM),(SEG/2+1)*2);post.castShadow=true;st.scene.add(post);
  const rail=new THREE.InstancedMesh(new THREE.BoxGeometry(L/SEG+.02,.07,.07),smooth(CREAM),SEG*2);rail.castShadow=true;st.scene.add(rail);
  let walker=null;st.people(()=>{walker=st.crew.add({skin:'#c08a62',hair:'#1d1713',shirt:ACC,pants:'#2b3346',shoe:CREAM,extra:'#3f6a8a',wear:['hair','pack']},{s:.98});walker.play('walk',.1);});
  /* ---------- response ---------- */
  let t=0,s=.05,dir=1;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),Sc=new THREE.Vector3(1,1,1),E=new THREE.Euler(),cI=new THREE.Color('#2f4a6b'),cA=new THREE.Color(ACC),cc=new THREE.Color();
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
    if(walker){walker.x=st.isle.x-L/2+L*s;walker.y=st.isle.y+y(s)+.12;walker.z=st.isle.z-.15;walker.ry=dir>0?Math.PI/2:-Math.PI/2;walker.rate=reduced?0:fp/1.92;}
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

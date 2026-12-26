// Three-storey shear frame: M ü + C u̇ + K u = −M·1·a_g. Unit floor masses, equal storey stiffness, 2% Rayleigh damping.
import * as THREE from 'three';
import {stage,mesh,mat,smooth,concrete,LAYER,ACC,bindRange} from './lab/stage.js?v=21';
function jacobi3(A){ // eigen-decomposition of a symmetric 3×3 matrix
  const a=A.map(r=>r.slice()),V=[[1,0,0],[0,1,0],[0,0,1]];
  for(let sweep=0;sweep<30;sweep++){
    const off=Math.abs(a[0][1])+Math.abs(a[0][2])+Math.abs(a[1][2]);if(off<1e-10)break;
    for(const [p,q] of [[0,1],[0,2],[1,2]]){
      if(Math.abs(a[p][q])<1e-12)continue;
      const th=(a[q][q]-a[p][p])/(2*a[p][q]),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<3;k++){const akp=a[k][p],akq=a[k][q];a[k][p]=c*akp-s*akq;a[k][q]=s*akp+c*akq;}
      for(let k=0;k<3;k++){const apk=a[p][k],aqk=a[q][k];a[p][k]=c*apk-s*aqk;a[q][k]=s*apk+c*aqk;}
      for(let k=0;k<3;k++){const vkp=V[k][p],vkq=V[k][q];V[k][p]=c*vkp-s*vkq;V[k][q]=s*vkp+c*vkq;}
    }
  }
  const out=[0,1,2].map(i=>({l:a[i][i],v:[V[0][i],V[1][i],V[2][i]]})).sort((x,y)=>x.l-y.l);
  out.forEach(m=>{if(m.v[2]<0)m.v=m.v.map(x=>-x);});
  return out;
}
export function mount(reduced){
  const $=s=>document.querySelector(s);
  const st=stage('frame',$('#frame-lab .scene'),{target:[0,5,0],dist:29,az:.62,el:.13,shiftX:.17,narrow:1.62,shiftN:.2});if(!st)return false;
  const gf=$('#gf'),dmg=$('#dmg');
  const k=287,zeta=.02,w1=Math.sqrt(k*0.198062),w3=Math.sqrt(k*3.24698),alpha=2*zeta*w1*w3/(w1+w3),beta=2*zeta/(w1+w3);
  let K,C,modes,u=[0,0,0],v=[0,0,0],t=0,drag=-1,dragX=0;
  const S=.011,HS=3.1,cols=[],slabs=[];
  /* ---------- the model ---------- */
  const g=new THREE.Group();st.scene.add(g);
  mesh(new THREE.CylinderGeometry(6.4,6.9,.9,56),mat('#c2b69e',{surf:LAYER.stone,span:2,grain:1,flatShading:false}),0,-.25,0,st.scene);
  const base=mesh(new THREE.BoxGeometry(7,.5,5.6),concrete('#b9b1a2'),0,.25,0,g);
  const BLUE='#2f4a6b',colMat=[0,1,2].map(()=>smooth(BLUE,{metalness:.2}));
  for(let s=0;s<3;s++)for(const [cx,cz] of [[-2.6,-1.9],[2.6,-1.9],[-2.6,1.9],[2.6,1.9]]){
    const geo=new THREE.BoxGeometry(.26,HS,.26,1,10,1),m=mesh(geo,colMat[s],cx,.5+s*HS+HS/2,cz,g);cols.push({m,s,cx,base:Float32Array.from(geo.attributes.position.array)});}
  for(let i=0;i<3;i++)slabs.push(mesh(new THREE.BoxGeometry(6.4,.36,5),mat(i===2?'#b9583a':'#c9c1b1',{emissive:0xd9633b,emissiveIntensity:0,surf:LAYER.concrete,span:2.6,grain:1}),0,.5+(i+1)*HS,0,g));
  let hover=-1;const glow=()=>slabs.forEach((m,i)=>{m.material.emissiveIntensity=i===drag||i===hover?(i===2?.25:.55):0;});
  slabs.forEach((m,i)=>m.userData.i=i);
  mesh(new THREE.BoxGeometry(.5,.3,.5),mat('#f4efe6'),0,.5+3*HS+.33,0,slabs[2]).position.set(0,.33,0);
  /* ---------- dynamics ---------- */
  function setK(){const k1=k*dmg.value/100;K=[[k1+k,-k,0],[-k,2*k,-k],[0,-k,k]];C=K.map(r=>r.map(x=>beta*x));for(let i=0;i<3;i++)C[i][i]+=alpha;
    modes=jacobi3(K).map(m=>({w:Math.sqrt(m.l),f:Math.sqrt(m.l)/(2*Math.PI),v:m.v}));
    modes.forEach((m,i)=>{$(`#fq${i} b`).textContent=m.f.toFixed(2);const mx=Math.max(...m.v.map(Math.abs));$(`#fq${i} polyline`).setAttribute('points',[[15,58],...m.v.map((x,j)=>[15+x/mx*11,58-(j+1)*17])].map(p=>p.join(',')).join(' '));});
    const w=(100-dmg.value)/60;colMat[0].color.set(BLUE).lerp(new THREE.Color(ACC),w);}
  const ground=()=>{const f=+gf.value;if(!f)return{ug:0,ag:0};const U=2.2,w=2*Math.PI*f;return{ug:U*Math.sin(w*t),ag:-U*w*w*Math.sin(w*t)};};
  function step(dt){const n=8,h=dt/n;
    for(let s=0;s<n;s++){t+=h;const {ag}=ground(),a=[0,0,0];
      for(let i=0;i<3;i++){let f=-ag;for(let j=0;j<3;j++)f-=K[i][j]*u[j]+C[i][j]*v[j];a[i]=f;}
      for(let i=0;i<3;i++){if(i===drag){v[i]=0;u[i]+=(dragX-u[i])*.5;continue;}v[i]+=a[i]*h;u[i]+=v[i]*h;u[i]=Math.max(-170,Math.min(170,u[i]));}}}
  const bars=[0,1,2].map(i=>$(`#fq${i} s`)),rows=[0,1,2].map(i=>$(`#fq${i}`));
  function pose(){
    const {ug}=ground(),ux=ug*S*5,X=i=>i<0?ux:ux+u[i]*S;base.position.x=ux;
    slabs.forEach((m,i)=>{m.position.x=X(i);});
    for(const c of cols){const lo=X(c.s-1),hi=X(c.s),a=c.m.geometry.attributes.position.array;
      for(let i=0;i<a.length;i+=3){const s=(c.base[i+1]+HS/2)/HS,sh=3*s*s-2*s*s*s;a[i]=c.base[i]+lo+(hi-lo)*sh;}
      c.m.geometry.attributes.position.needsUpdate=true;c.m.geometry.computeVertexNormals();c.m.position.x=c.cx;}
    // energy in each mode, shown as a bar under its frequency
    const Es=modes.map(m=>{let q=0,qd=0;for(let i=0;i<3;i++){q+=m.v[i]*u[i];qd+=m.v[i]*v[i];}return .5*(m.w*m.w*q*q+qd*qd);}),Em=Math.max(4000,...Es);
    Es.forEach((e,i)=>{bars[i].style.transform=`scaleX(${Math.sqrt(e/Em).toFixed(3)})`;rows[i].classList.toggle('hot',e>Em*.25&&e>=Math.max(...Es));});
  }
  st.onFrame(dt=>{step(dt||1/60);pose();return true;});
  /* ---------- hands on: pull a floor, or turn the view ---------- */
  const ray=new THREE.Raycaster(),nd=new THREE.Vector2();let startX=0,startU=0,ppm=1,orbit=null;
  const hit=e=>{ray.setFromCamera(st.ndc(e,nd),st.camera);const h=ray.intersectObjects(slabs,false)[0];return h?h.object.userData.i:-1;};
  const cv=st.dom;
  cv.addEventListener('pointerdown',e=>{const i=hit(e);cv.setPointerCapture(e.pointerId);
    if(i>=0){drag=i;startX=e.clientX;startU=u[i];dragX=u[i];ppm=st.perPixel(slabs[i].getWorldPosition(new THREE.Vector3()))/S;cv.style.cursor='grabbing';glow();}
    else orbit={x:e.clientX,az:st.view.az};st.wake();});
  cv.addEventListener('pointermove',e=>{
    if(drag>=0){const right=Math.cos(st.view.az);dragX=Math.max(-150,Math.min(150,startU+(e.clientX-startX)*ppm/Math.max(.45,Math.abs(right))*(right>=0?1:-1)));return;}
    if(orbit){st.view.az=Math.max(-.4,Math.min(1.6,orbit.az-(e.clientX-orbit.x)*.006));st.wake();return;}
    const hh=hit(e);if(hh!==hover){hover=hh;glow();st.wake();}cv.style.cursor=hh>=0?'grab':'';});
  const up=()=>{drag=-1;orbit=null;cv.style.cursor='';glow();};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  rows.forEach((r,i)=>r.addEventListener('click',()=>{const m=modes[i],mx=Math.max(...m.v.map(Math.abs));u=m.v.map(x=>x/mx*72);v=[0,0,0];st.wake();}));
  $('#frame-still').addEventListener('click',()=>{u=[0,0,0];v=[0,0,0];gf.value=0;gf.dispatchEvent(new Event('input'));});
  bindRange(gf,$('#gf-out'),x=>x?x.toFixed(2)+' Hz':'off',()=>st.wake());
  bindRange(dmg,$('#dmg-out'),x=>x+'%',()=>{setK();st.wake();});
  if(/[?&]debug/.test(location.search))window.__frame={st,slabs,get u(){return u;}};
  setK();if(!reduced)u=modes[0].v.map(x=>x*60);pose();st.render();
  return true;
}

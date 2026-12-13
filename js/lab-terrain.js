// El Uvito, Medellín: the 2024 terrain (160 × 89, 8-bit between 1883.69 and 2810.54 m) as a model, with a bathtub water level
// and the building detections for 2010, 2019 and 2021.
import * as THREE from 'three';
import {stage,mesh,mat,ACC,bindRange} from './lab/stage.js';
import {block} from './lab/block.js';
const COLS=160,ROWS=89,ZMIN=1883.69,ZMAX=2810.54,SC=.125,HS=.17*SC*1.15;
export async function mount(reduced){
  const $=s=>document.querySelector(s);
  const st=stage($('#terrain-canvas'),{target:[0,1.3,0],dist:39,az:-.5,el:.6,fov:30,shadow:13,sun:[-12,20,8],floorY:-.7,shiftX:.2,narrowFov:1.5});if(!st)return false;
  const [bytes,ov]=await Promise.all([fetch('assets/terrain.bin').then(r=>r.arrayBuffer()),fetch('assets/uvito.json').then(r=>r.json()).catch(()=>null)]);
  const g=new Uint8Array(bytes);if(g.length!==COLS*ROWS)throw Error('terrain size');
  const z=(x,y)=>g[Math.min(ROWS-1,Math.max(0,y|0))*COLS+Math.min(COLS-1,Math.max(0,x|0))];
  const zb=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;return z(x0,y0)*(1-fx)*(1-fy)+z(x0+1,y0)*fx*(1-fy)+z(x0,y0+1)*(1-fx)*fy+z(x0+1,y0+1)*fx*fy;};
  const GX=x=>x/SC+79.5,GY=zz=>zz/SC+44,WX=gx=>(gx-79.5)*SC,WZ=gy=>(gy-44)*SC;
  const h=(x,zz)=>zb(GX(x),GY(zz))*HS;
  const toV=m=>(m-ZMIN)/(ZMAX-ZMIN)*255;
    const model=block({w:159*SC,d:88*SC,nx:159,nz:88,h,bottom:-.7,colorAt:(x,zz,y,sl)=>{const e=y/(255*HS),gx=GX(x),gy=GY(zz),n=.5+.22*Math.sin(gx*.31+gy*.17)+.18*Math.sin(gx*.13-gy*.29+1)+.1*Math.sin(gx*.71+gy*.53);
      if(sl>.9)return '#a7905f';if(e<.08)return '#7fa750';if(e<.3)return n>.7?'#5f8f45':'#8db35a';if(e<.55)return n>.6?'#4f7d42':'#a3b766';if(e<.78)return n>.55?'#4c7a42':'#b9b070';return '#a49a86';}});
  st.scene.add(model);
  // streams
  if(ov)for(const line of ov.rivers){const pts=line.map(([x,y])=>new THREE.Vector3(WX(x),zb(x,y)*HS+.05,WZ(y)));if(pts.length<2)continue;
    const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*2,.06,4,false);mesh(tube,mat('#4f93a8',{roughness:.3}),0,0,0,st.scene).castShadow=false;}
  // the water: a tank that fills the model
  const W0=159*SC,D0=88*SC,water=mesh(new THREE.BoxGeometry(W0+.02,1,D0+.02),new THREE.MeshStandardMaterial({color:'#4f93a8',roughness:.12,metalness:.05,transparent:true,opacity:.72}),0,0,0,st.scene);water.castShadow=false;
  // buildings: a body and a terracotta roof, risen in when they first appear
  const MAXB=Math.max(...Object.values(ov?ov.pins:{a:[]}).map(a=>a.length),1);
  const body=new THREE.InstancedMesh(new THREE.BoxGeometry(.2,.2,.2),mat('#f1ebdf'),MAXB),roof=new THREE.InstancedMesh(new THREE.ConeGeometry(.17,.13,4),mat(ACC),MAXB);
  body.castShadow=roof.castShadow=true;body.count=roof.count=0;st.scene.add(body,roof);
  let year='2021',shown=[],grow=new Float32Array(MAXB);const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),E=new THREE.Euler();
  function setYear(y){const prev=new Set(shown.map(p=>p.join(',')));year=y;shown=y==='none'||!ov?[]:ov.pins[y];shown.forEach((p,i)=>{grow[i]=prev.has(p.join(','))||reduced?1:-Math.random()*.6;});body.count=roof.count=shown.length;
    document.querySelectorAll('#terrain-lab [data-year]').forEach(b=>b.classList.toggle('on',b.dataset.year===y));read();st.wake();}
  function place(dt){let moving=false;
    shown.forEach(([gx,gy],i)=>{if(grow[i]<1){grow[i]=Math.min(1,grow[i]+dt*2.2);moving=true;}const k=Math.max(0,grow[i]),e=1-Math.pow(1-k,3),y=zb(gx,gy)*HS;
      Q.setFromEuler(E.set(0,(gx*7.3+gy*3.1)%3,0));P.set(WX(gx),y+.1*e-.02,WZ(gy));S.set(e,e,e);M.compose(P,Q,S);body.setMatrixAt(i,M);
      Q.setFromEuler(E.set(0,(gx*7.3+gy*3.1)%3+Math.PI/4,0));P.y=y+.26*e-.02;M.compose(P,Q,S);roof.setMatrixAt(i,M);});
    body.instanceMatrix.needsUpdate=roof.instanceMatrix.needsUpdate=true;return moving;}
  const wl=$('#wl');
  function read(){const m=+wl.value,lv=toV(m)*HS,bottom=-.7;water.scale.y=Math.max(.001,lv-bottom+.02);water.position.y=bottom+(lv-bottom)/2;water.visible=m>1885;
    const under=shown.filter(([x,y])=>zb(x,y)<toV(m)).length;$('#wl-big').textContent=Math.round(m).toLocaleString('en').replace(',',' ')+' m';
    $('#uv-under').textContent=shown.length?`${under} of ${shown.length} buildings under water`:'No buildings shown';}
  bindRange(wl,$('#wl-out'),x=>Math.round(x).toLocaleString('en').replace(',',' ')+' m',()=>{read();st.wake();});
  document.querySelectorAll('#terrain-lab [data-year]').forEach(b=>b.addEventListener('click',()=>setYear(b.dataset.year)));
  // turn it by hand; it turns slowly by itself until touched
  let auto=!reduced,drag=null;const cv=st.renderer.domElement;
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,az:st.view.az,el:st.view.el};auto=false;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';});
  cv.addEventListener('pointermove',e=>{if(!drag){cv.style.cursor='grab';return;}st.view.az=drag.az-(e.clientX-drag.x)*.008;st.view.el=Math.max(.22,Math.min(1.25,drag.el+(e.clientY-drag.y)*.004));st.wake();});
  const up=()=>{drag=null;cv.style.cursor='grab';};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  st.onFrame(dt=>{if(auto)st.view.az+=dt*.06;const mv=place(dt);return auto||mv||!!drag;});
  setYear('2021');place(1);st.render();
  return true;
}

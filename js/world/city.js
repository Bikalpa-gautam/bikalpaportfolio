import * as THREE from 'three';
import {C,GFX,SEASON,SKY,rbox,mergeSoft,WIND,std} from './common.js?v=13';
// Modern buildings without a single picture: the walls are worked out in the shader from the size of each block. Behind the glass
// there are rooms (a ray is followed into a small box behind every window), and after dark some of them have the lights on.
export const STYLE={plain:0,deco:1,glass:2,condo:3,shop:4,punched:5};
const U={k:{value:0},t:WIND.t};
const FRAG=`
float hh(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
vec3 room(vec2 cell,vec2 f,vec3 rd,vec2 sz,float seed,float lit,out float em){ // f: place in the window 0…1, rd: view ray in wall axes (z inwards)
  float dp=.9*min(sz.x,sz.y);vec3 p=vec3(f*sz,0.),d=vec3(rd.xy,max(.02,rd.z));vec3 t=vec3(((d.x>0.?sz.x:0.)-p.x)/d.x,((d.y>0.?sz.y:0.)-p.y)/d.y,dp/d.z);float m=min(t.x,min(t.y,t.z));vec3 q=p+d*m;
  float r=hh(cell+seed);vec3 wall=mix(vec3(.72,.62,.5),vec3(.5,.6,.66),step(.55,r));wall=mix(wall,vec3(.78,.5,.42),step(.86,r));vec3 c=m==t.y?(d.y>0.?vec3(.82):vec3(.36,.26,.2)):m==t.x?wall*.85:wall;
  if(m==t.z){float a=smoothstep(.0,.02,q.y/sz.y-.02)*step(q.y/sz.y,.34+.1*r)*step(abs(q.x/sz.x-.3-.4*r),.22);c=mix(c,mix(vec3(.25,.2,.22),vec3(.55,.28,.2),r),a);float pic=step(abs(q.x/sz.x-.5),.13)*step(abs(q.y/sz.y-.62),.1);c=mix(c,mix(vec3(.9,.5,.35),vec3(.3,.55,.65),fract(r*7.)),pic);}
  em=lit*(1.-.45*q.z/dp)*(m==t.y&&d.y>0.?1.6:1.);return c*(.34+.3*(1.-q.z/dp));}
`;
export function cityMat(round=0){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:0,envMapIntensity:1.1});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uK:U.k,uT:U.t,uWet:SEASON.wet,uSkT:SKY.top,uSkH:SKY.hor});
    s.vertexShader=`attribute vec4 aS;flat varying vec4 vS;varying vec2 vM;varying vec3 vRd;varying float vTop;flat varying vec2 vSz;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vS=aS;vTop=step(.5,abs(normal.y));vec3 n=normal;vec3 tU;float w;
      ${round?`w=${round===2?'2.*(sc.x+sc.z)*.93':'1.5708*(sc.x+sc.z)'};vM=vec2(uv.x*w,uv.y*sc.y);tU=normalize(vec3(n.z,0.,-n.x));`:`float ax=step(.5,abs(n.x));w=ax>.5?sc.z:sc.x;tU=ax>.5?vec3(0.,0.,-sign(n.x)):vec3(sign(n.z),0.,0.);vM=vec2((dot(position,tU)+.5)*w,(position.y+.5)*sc.y);`}
      vSz=vec2(w,sc.y);mat3 rm=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);vec4 wp0=modelMatrix*instanceMatrix*vec4(position,1.);vec3 v=normalize(wp0.xyz-cameraPosition)*rm;vRd=vec3(dot(v,tU),v.y,-dot(v,n))*distance(wp0.xyz,cameraPosition);}`);
    s.fragmentShader=`flat varying vec4 vS;varying vec2 vM;varying vec3 vRd;varying float vTop;flat varying vec2 vSz;uniform float uK,uT,uWet;uniform vec3 uSkT,uSkH;\n`+FRAG+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float gls=0.,emi=0.;vec3 sky=vec3(0.);vec3 emc=vec3(0.);float sty=floor(vS.x+.5);
      if(vTop<.5&&sty>.5){float fh=vS.y,bw=vS.z,seed=vS.w;float nx=max(1.,floor(vSz.x/bw+.4)),ny=max(1.,floor(vSz.y/fh+.4));bw=vSz.x/nx;fh=vSz.y/ny;vec2 g=vec2(vM.x/bw,vM.y/fh),c=floor(g),f=fract(g);vec3 rd=normalize(vRd);
        float px=fwidth(g.x)+fwidth(g.y),fade=1.-smoothstep(.25,.7,px);vec4 b; // window rectangle in the cell: x0 y0 x1 y1
        if(sty<1.5)b=vec4(-.01,.3,1.01,.8);else if(sty<2.5)b=vec4(.025,.03,.975,.985);else if(sty<3.5)b=vec4(.04,.06,.96,.86);else if(sty<4.5)b=vec4(.05,.08,.95,.72);else b=vec4(.24,.26,.76,.8);
        if(sty<1.5&&(vM.x<1.1||vSz.x-vM.x<1.1))b=vec4(2.);
        float ix=smoothstep(b.x-px*.5,b.x+px*.5,f.x)*(1.-smoothstep(b.z-px*.5,b.z+px*.5,f.x)),iy=smoothstep(b.y-px*.5,b.y+px*.5,f.y)*(1.-smoothstep(b.w-px*.5,b.w+px*.5,f.y));gls=ix*iy;
        vec2 wf=clamp((f-b.xy)/(b.zw-b.xy),0.,1.);
        float mul=sty<1.5?step(.94,fract(g.x*2.)):sty>2.5&&sty<3.5?step(.96,fract(wf.x*3.)):sty>4.5?max(step(abs(wf.x-.5),.03),step(abs(wf.y-.62),.02)):0.;mul*=fade;
        float r=hh(c+seed*3.1),lit=step(sty>3.5&&sty<4.5?.12:sty>1.5&&sty<2.5?.62:.52,r)*uK;float em;
        ${GFX.lite?'vec3 rm=mix(vec3(.2,.24,.3),vec3(.42,.36,.3),r);em=lit;':'vec3 rm=room(c,wf,rd,vec2(bw,fh)*(b.zw-b.xy),seed,lit,em);'}
        vec3 gc=sty>1.5&&sty<2.5?diffuseColor.rgb*.32:vec3(.05,.075,.1);float fr=pow(1.-clamp(rd.z,0.,1.),3.);
        rm=mix(gc,rm,${GFX.lite?'.25':'(sty>1.5&&sty<2.5?.28:.62)*(1.-fr)'});vec3 fc=diffuseColor.rgb;
        if(sty<1.5)fc*=mix(1.,.86,smoothstep(.02,.0,abs(f.y-.28))*fade);if(sty>2.5&&sty<3.5)fc=mix(fc,fc*.55,step(.86,f.y)*fade*.5);if(sty>3.5&&sty<4.5)fc=mix(fc,mix(vec3(.95,.45,.4),mix(vec3(.2,.6,.62),vec3(.95,.8,.5),step(.5,fract(r*5.))),step(.33,fract(r*3.))),step(.76,f.y));
        if(sty>1.5&&sty<2.5)fc*=.5;
        gls*=1.-mul;diffuseColor.rgb=mix(fc,rm,gls);
        {float g2=sty>1.5&&sty<2.5?1.:0.;vec3 sk=mix(uSkH,uSkT,smoothstep(.0,.65,rd.y));sk=mix(sk,vec3(.12,.13,.15)*(1.-uK*.6),smoothstep(.02,-.22,rd.y)*.75);sk*=.9+.2*r;sky=sk*mix(vec3(1.),diffuseColor.rgb*0.+gc*2.6+.25,g2)*gls*(g2>.5?.42+.45*fr:.1+.6*fr)*(1.-lit*.6);}
        vec3 warm=mix(vec3(1.,.72,.42),vec3(1.,.9,.74),fract(r*13.));warm=mix(warm,vec3(.55,.8,1.),step(.9,fract(r*17.)));warm=mix(warm,vec3(1.,.35,.75),step(.965,fract(r*23.)));
        emc=mix(rm*2.2,vec3(.8),.16)*warm*em*gls*(sty>3.5&&sty<4.5?.62:.58);if(sty>3.5&&sty<4.5)emc+=fc*step(.76,f.y)*uK*.34;
      }else if(vTop>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.57),.45);
      diffuseColor.rgb*=1.-.16*uWet;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.05,gls);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,vS.x>1.5&&vS.x<2.5?.62:.25,gls);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emc+sky;');};
  m.customProgramCacheKey=()=>'city'+round+(GFX.lite?'l':'');return m;}
export const cityNight=k=>{U.k.value=k;};
// collects blocks and turns them into a few big draws, sorted into squares so that whatever is out of view costs nothing
export class Kit{constructor(){this.L=new Map();}
  put(kind,o){let a=this.L.get(kind);if(!a)this.L.set(kind,a=[]);a.push(o);return o;}
  // a block of building: centre, size, turn, colour, style, floor height, bay width
  wall(x,y,z,w,h,d,ry,c,st=0,fh=3.4,bw=3,shape='box'){return this.put('wall_'+shape,{x,y:y+h/2,z,sx:w,sy:h,sz:d,ry,c,s:[st,fh,bw,Math.abs(Math.sin(x*3.7+z*1.3))*90]});}
  box(x,y,z,w,h,d,ry,c,kind='box'){return this.put(kind,{x,y:y+h/2,z,sx:w,sy:h,sz:d,ry,c});}
  build(scene,night,size=2600){const unit={box:()=>new THREE.BoxGeometry(1,1,1),soft:()=>rbox(1,1,1,.06,2),cyl:()=>new THREE.CylinderGeometry(.5,.5,1,GFX.lite?18:36),round:()=>roundBox(),hex:()=>new THREE.CylinderGeometry(.5,.5,1,6),tube:()=>new THREE.CylinderGeometry(.5,.5,1,8),ball:()=>new THREE.SphereGeometry(.5,14,10)},mats={};const neon=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:true}),nc=new THREE.Color();
    const out=[];for(const [kind,list] of this.L){const [k,shape]=kind.split('_'),geo=unit[shape||(unit[k]?k:'box')](),W=k==='wall';let mat;if(W)mat=mats[shape]??=cityMat(shape==='box'?0:shape==='round'?2:1);else if(k==='neon')mat=neon;else if(k==='metal')mat=mats.metal??=std('#ffffff',{roughness:.3,metalness:.6,flatShading:false});else mat=mats[k==='box'?'std':'smooth']??=std('#ffffff',{flatShading:k==='box',roughness:.8});
      const T=new Map(),n=W?5:6;for(const o of list){const q=Math.max(0,Math.min(n-1,Math.floor((o.x/900+.5)*n)))*n+Math.max(0,Math.min(n-1,Math.floor((o.z/1300+.5)*n)));let l=T.get(q);if(!l)T.set(q,l=[]);l.push(o);}
      for(const l of T.values()){const g=geo.clone(),m=new THREE.InstancedMesh(g,mat,l.length);if(W){const a=new Float32Array(l.length*4);l.forEach((o,i)=>a.set(o.s,i*4));g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));}
        l.forEach((o,i)=>{E.set(o.rx||0,o.ry||0,o.rz||0,'YXZ');Q.setFromEuler(E);M.compose(P.set(o.x,o.y,o.z),Q,S.set(o.sx,o.sy,o.sz));m.setMatrixAt(i,M);m.setColorAt(i,C(o.c));});m.castShadow=k!=='neon'&&k!=='flat';m.receiveShadow=k!=='neon';m.computeBoundingSphere();scene.add(m);out.push(m);}}
    night.push(k=>{cityNight(k);neon.color.copy(nc.setScalar(.5+k*1.05));});void size;return out;}}
const E=new THREE.Euler(),Q=new THREE.Quaternion(),M=new THREE.Matrix4(),P=new THREE.Vector3(),S=new THREE.Vector3();
// a block with round corners; u runs once round the wall
function roundBox(){const r=.16,n=5,ring=[];const cs=[[.5-r,.5-r,0],[-.5+r,.5-r,1],[-.5+r,-.5+r,2],[.5-r,-.5+r,3]];for(const [x,z,q] of cs)for(let i=0;i<=n;i++){const a=(q+i/n)*Math.PI/2;ring.push([x+Math.cos(a)*r,z+Math.sin(a)*r,Math.cos(a),Math.sin(a)]);}ring.push(ring[0]);let L=0;const len=[0];for(let i=1;i<ring.length;i++){L+=Math.hypot(ring[i][0]-ring[i-1][0],ring[i][1]-ring[i-1][1]);len.push(L);}
  const p=[],nn=[],uv=[],ix=[];ring.forEach(([x,z,a,b],i)=>{for(const y of [-.5,.5]){p.push(x,y,z);nn.push(a,0,b);uv.push(1-len[i]/L,y+.5);}});for(let i=0;i<ring.length-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3);}const b=p.length/3;p.push(0,.5,0);nn.push(0,1,0);uv.push(0,1);ring.forEach(([x,z])=>{p.push(x,.5,z);nn.push(0,1,0);uv.push(0,1);});for(let i=1;i<ring.length;i++)ix.push(b,b+i+1,b+i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;}
/* ---------- palms ---------- */
export function palms(scene,list,upd){const fr=[],N=GFX.lite?11:17,seg=GFX.lite?5:11;const leaf=(a,dr,len)=>{const p=[],ix=[],ca=Math.cos(a),sa=Math.sin(a);for(let i=0;i<=seg;i++){const t=i/seg,x=len*(t-.1*t*t),y=1.15*t*(1-t)*len*.42-dr*t*t*len*.62,w=(.4*Math.pow(Math.sin(Math.min(1,t*1.04+.08)*Math.PI),.6)+.015)*(GFX.lite?.82:i%2?1.08:.5);for(const [s,dy] of [[-1,-.16*w*2],[0,0],[1,-.16*w*2]])p.push(ca*x-sa*w*s,y+dy,sa*x+ca*w*s);}for(let i=0;i<seg;i++)for(const j of [0,1]){const q=i*3+j;ix.push(q,q+3,q+1,q+1,q+3,q+4);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;};
  for(let i=0;i<N;i++)fr.push(leaf(i*2.39996,.35+.85*((i*7)%5)/5,2.5+.6*((i*3)%4)/4));for(let i=0;i<4;i++)fr.push(leaf(i*1.57+.4,-.25,1.9));const crown=mergeSoft(fr),tp=[];{const p=[],ix=[],n=7,m=GFX.lite?6:9;for(let i=0;i<=m;i++){const t=i/m,b=.55*t*t,r=.2*(1-t*.45)*(1+.35*Math.exp(-t*14))*(1+(i%2)*.05);for(let j=0;j<=n;j++){const a=j/n*Math.PI*2;p.push(b+Math.cos(a)*r,t*6.4,Math.sin(a)*r);}}for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;ix.push(a,b,a+1,a+1,b,b+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();tp.push(g);for(let i=0;i<5;i++)tp.push(new THREE.SphereGeometry(.13,7,5).translate(.55+Math.cos(i*1.26)*.2,6.25,Math.sin(i*1.26)*.2));}
  const cm=new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:.7});cm.onBeforeCompile=s=>{s.uniforms.uT=WIND.t;s.uniforms.uW=WIND.w;s.vertexShader='uniform float uT;uniform vec2 uW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 ip=instanceMatrix[3].xyz;float r=length(position.xz),k=r*r*.05,ph=uT*1.5+ip.x*.07+ip.z*.05;transformed.xz+=uW*(k*(.7+.5*sin(ph)))+vec2(sin(ph*2.1+position.x),cos(ph*1.7+position.z))*k*.16;transformed.y+=sin(ph*1.9+position.x*1.3)*k*.2;}`);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=gl_FrontFacing?1.:.8;');};cm.customProgramCacheKey=()=>'palm';
  const tm=std('#ffffff',{flatShading:false}),tg=mergeSoft(tp),B=new Map();list.forEach((o,i)=>{const k=Math.floor(o.x/170)*100+Math.floor(o.z/170);let l=B.get(k);if(!l)B.set(k,l=[]);l.push([o,i]);});
  for(const l of B.values()){const a=new THREE.InstancedMesh(crown,cm,l.length),b=new THREE.InstancedMesh(tg,tm,l.length);l.forEach(([o,i],j)=>{const s=o.s||1,h=s*(.86+((i*37)%11)/28),ry=(i*2.4)%6.28,le=(((i*53)%7)-3)*.02;E.set(le,ry,le*.7,'YXZ');Q.setFromEuler(E);M.compose(P.set(o.x,o.y-.1,o.z),Q,S.set(s,h,s));b.setMatrixAt(j,M);b.setColorAt(j,C(['#a98f73','#9c8468','#b39a7d'][i%3]));P.set(.55,6.3,0).applyMatrix4(M);M.compose(P.clone(),Q,S.set(s*1.02,s*1.02,s*1.02));a.setMatrixAt(j,M);a.setColorAt(j,C(['#5f9e4a','#6fae52','#4f8f45','#7cb65a'][i%4]));});for(const m of [a,b]){m.castShadow=true;m.receiveShadow=m===b;m.computeBoundingSphere();scene.add(m);}}void upd;}

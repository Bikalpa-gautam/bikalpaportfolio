import {lamplit} from './lamp.js?v=21';
import * as THREE from 'three';
import {GFX,SEASON,SKY,WIND} from './common.js?v=21';
// Trees, palms and grass from pictures of real leaves on light cards (assets/surf/leaves.webp). The cards point outwards from the
// middle of the crown and are lit as if the crown were round, so that they read as one body with depth.
const S=8,px=new Uint8Array(S*S*4);for(let i=0;i<S*S;i++)px.set([70,92,42,255],i*4);
const tex=new THREE.DataTexture(px,S,S);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;export const LEAF={map:{value:tex}};let wait=null;
export function loadLeaves(aniso=4){return wait??=new Promise((ok,no)=>new THREE.TextureLoader().load('assets/surf/leaves.webp?v=21',t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;LEAF.map.value=t;ok();},undefined,no));}
// the plants of the rainforest, painted (tools/look/jungle.py); fetched when somebody goes there
export const WILD={map:{value:tex}};let wait2=null;
export function loadWild(aniso=4){return wait2??=new Promise((ok,no)=>new THREE.TextureLoader().load('assets/surf/jungle.webp?v=21',t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;WILD.map.value=t;ok();},undefined,no));}
// where each picture lies: u0, v0, u1, v1
export const CELL={twig:[0,.5,.25,1],twig2:[.25,.5,.5,1],spruce:[.5,.5,.75,1],tuft:[.75,.5,1,1],frond:[0,.0625,.5,.4375],bloom:[.5,0,.75,.5],autumn:[.75,0,1,.5],
  fern:[0,.625,.5,1],banana:[.5,.75,1,1],strap:[.5,.627,1,.748],ear:[0,.125,.25,.625],split:[.25,.125,.5,.625],seed:[.5,.125,.75,.625],hang:[.75,.126,1,.625],dead:[0,0,1,.125]};
// a colour from the maps becomes a light tint of the picture
export function leafTint(h,k=1){const c=new THREE.Color(h),L=.2126*c.r+.7152*c.g+.0722*c.b+.02,m=.42,b=(1.05+.55*Math.min(1,L*2.2))*k;return c.setRGB(b*(1+(c.r/L-1)*m),b*(1+(c.g/L-1)*m*.6),b*(1+(c.b/L-1)*m*.5));}
// whoever is being looked at; leaves between the camera and them give way (w: how wide)
export const HERO={value:new THREE.Vector4(0,-999,0,0)};
export function leafMaterial(amount=.2,o={}){const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:o.wild?.5:.62,side:THREE.DoubleSide});m.userData.std=0;
  m.onBeforeCompile=s=>{lamplit(s);Object.assign(s.uniforms,{uLf:o.wild?WILD.map:LEAF.map,uT:WIND.t,uW:WIND.w,uSnow:SEASON.snow,uSnowY:SEASON.snowY,uSun:SKY.sun,uSC2:SKY.sunCol,uHe:HERO});
    s.vertexShader='attribute vec2 aUv;varying vec2 vU;varying vec3 vWl;uniform float uT;uniform vec2 uW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vU=aUv;{vec3 ip=vec3(0.);
      #ifdef USE_INSTANCING
      ip=instanceMatrix[3].xyz;
      #endif
      float k=clamp(${o.root?'(position.y)*1.6':'position.y*.3+.55'},0.,1.6)*${amount.toFixed(3)},ph=uT*1.5+ip.x*.05+ip.z*.07;transformed.xz+=uW*k*(.55+.45*sin(ph))+vec2(sin(ph*2.3+position.x*2.),cos(ph*1.7+position.z*2.))*k*.13*length(uW);transformed.y+=sin(ph*3.1+position.x*3.+position.z*2.)*k*.05*length(uW);}`)
      .replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vWl=(modelMatrix*q).xyz;}`);
    s.fragmentShader='uniform sampler2D uLf;uniform float uSnow,uSnowY;uniform vec3 uSun,uSC2;uniform vec4 uHe;varying vec2 vU;varying vec3 vWl;\n'+s.fragmentShader.replace('#include <map_fragment>',`${o.root?'':'if(uHe.w>0.){vec3 ab=uHe.xyz-cameraPosition,ap=vWl-cameraPosition;float kk=clamp(dot(ap,ab)/dot(ab,ab),0.,1.);if(kk<.96&&length(ap-ab*kk)<uHe.w*(.35+1.25*kk)*(.6+.7*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))))discard;}'}{vec4 t=texture2D(uLf,vU);float lod=max(length(dFdx(vU*vec2(2048.,1024.))),length(dFdy(vU*vec2(2048.,1024.))));t.a*=1.+clamp(log2(max(lod,1.)),0.,5.)*.33;${o.root===1?'// grass thins out with distance until only the colour of the meadow is left\nfloat far=distance(vWl,cameraPosition);t.a*=smoothstep(27.,11.,far+7.*fract(sin(dot(floor(vWl.xz*3.),vec2(12.99,78.23)))*4375.5));':''}if(t.a<.42)discard;diffuseColor.rgb*=t.rgb;}`)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 wn=(vec4(normal,0.)*viewMatrix).xyz;float nb=.5+.5*sin(vWl.x*2.3+sin(vWl.z*1.9)*2.)*sin(vWl.z*2.1+vWl.y*1.7),lf=fract(sin(dot(floor(vU*vec2(72.,36.)),vec2(12.9898,78.233)))*43758.5453);
      // snow lies on single leaves and twigs, more of it on the upper side of the crown
      float sn=min(1.,uSnow*1.1)*smoothstep(.62,1.12,wn.y*.62+nb*.26+lf*.42)*smoothstep(.004,.03,dot(diffuseColor.rgb,vec3(.33)))*smoothstep(uSnowY-14.,uSnowY+14.,vWl.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.73,.82),sn*.86);
      // light that comes through the leaves when one looks towards the sun
      vec3 ve=normalize(vWl-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.2,.6)*uSC2*(pow(max(dot(ve,uSun),0.),3.)*.75+.10)*(1.-sn);}`);};
  m.customProgramCacheKey=()=>'leaf'+amount+'r'+(o.root|0)+(o.wild?'w':'');return m;}
/* ---------- geometry ---------- */
const V=()=>new THREE.Vector3();
class Cards{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];}
  // from `at` along `dir`, w wide, h long; roll turns it round its own length; bend lets the tip hang; nrm: how it is lit
  card(cell,at,dir,w,h,roll,nrm,k0,k1,bend=0,seg=1){const [u0,v0,u1,v1]=CELL[cell],d=dir.clone().normalize(),r=Math.abs(d.y)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0).cross(d).normalize();r.applyAxisAngle(d,roll);const P=[];
    for(let i=0;i<=seg;i++){const t=i/seg,c=at.clone().addScaledVector(d,h*t);c.y-=bend*t*t*h;P.push([c.clone().addScaledVector(r,-w/2),c.clone().addScaledVector(r,w/2),t]);}
    const put=(q,u,v,k,n)=>{this.p.push(q.x,q.y,q.z);this.n.push(n.x,n.y,n.z);this.c.push(k,k,k);this.u.push(u,v);};
    for(let i=0;i<seg;i++){const [a,b,t]=P[i],[e,f,s]=P[i+1],ka=k0+(k1-k0)*t,kb=k0+(k1-k0)*s,va=v0+(v1-v0)*t,vb=v0+(v1-v0)*s,N=q=>nrm(q);put(a,u0,va,ka,N(a));put(b,u1,va,ka,N(b));put(f,u1,vb,kb,N(f));put(a,u0,va,ka,N(a));put(f,u1,vb,kb,N(f));put(e,u0,vb,kb,N(e));}}
  geo(){const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',this.p,3);A('normal',this.n,3);A('color',this.c,3);A('aUv',this.u,2);return g;}}
const rng=s=>{let q=s;return ()=>(q=(q*16807)%2147483647)/2147483647;};
// a round crown (radius about 1.6), a slender one, and a spruce; n: how many cards
export function crown(kind,n,seed=5,fine=1){const R=rng(seed*7919+13),C=new Cards(),o=V();
  if(kind==='round'||kind==='tall'){const T=kind==='tall',ry=T?2.9:1.3,rx=T?.78:1.55,lit=p=>{const v=p.clone();v.x/=rx;v.z/=rx;v.y/=ry;v.y+=.22;return v.normalize();};
    // a few boughs, each with its own heap of twigs, so that the outline has bays and the sky shows through
    const B=[];const nb=T?9:8;for(let i=0;i<nb;i++){const t=(i+.5)/nb,y=T?-ry*.82+2*ry*.9*t:-.62*ry+1.35*ry*t,q=Math.sqrt(Math.max(.05,1-(y/ry)**2))*(T?.45:.62)*rx,a=i*2.39996+R()*.6;B.push([new THREE.Vector3(Math.cos(a)*q,y,Math.sin(a)*q),(T?.62:.82)*(.8+R()*.45)]);}
    for(let i=0;i<n;i++){const [c,r]=B[i%nb],a=R()*6.283,u=R()*1.8-.75,w=Math.sqrt(Math.max(0,1-u*u)),d=new THREE.Vector3(Math.cos(a)*w,u,Math.sin(a)*w),out=c.clone().setY(c.y*.6).normalize();d.addScaledVector(out,.55).normalize();const at=c.clone().addScaledVector(d,-r*.25+r*(1-fine)*(.3+1.1*R())),h=r*(1.15+R()*.5)*fine,k=.5+.36*Math.min(1,Math.max(0,(c.y+d.y*r*.7+ry)/(2*ry)))+.14*R();
      C.card(R()<.5?'twig':'twig2',at,d,h*(.95+R()*.25),h,R()*3.14,lit,k*.62,k*1.12,.16+R()*.2);}}
  else{const W=Math.max(4,Math.round(n/7)),lit=p=>new THREE.Vector3(p.x*1.1,.55,p.z*1.1).normalize();for(let l=0;l<W;l++){const t=l/(W-1),y=-2.15+t*4.1,L=1.95*Math.pow(1-t,.82)+.28,m=l===W-1?3:7;for(let i=0;i<m;i++){const a=i/m*6.283+l*1.1+R()*.35,q=.28-.55*(1-t)+R()*.12,d=new THREE.Vector3(Math.cos(a),q,Math.sin(a)),k=.62+.38*t+.12*R();C.card('spruce',new THREE.Vector3(0,y,0),d,L*.92,L*(.92+R()*.2),(i%2?.55:-.55)+R()*.3,lit,k*.5,k*1.1,.16,GFX.lite?1:2);}}
    C.card('spruce',new THREE.Vector3(0,1.35,0),new THREE.Vector3(0,1,.02),.75,1.25,0,lit,.8,1.1);C.card('spruce',new THREE.Vector3(0,1.35,0),new THREE.Vector3(0,1,.02),.75,1.25,1.57,lit,.8,1.1);}
  return C.geo();}
// a tuft for lawns
export function tuftGeo(){const C=new Cards(),up=()=>new THREE.Vector3(0,1,0);for(let i=0;i<3;i++)C.card('tuft',V(),new THREE.Vector3(.02*i,1,.01),1.05,.36,i*1.05,up,.8,1.35);return C.geo();}
// the crown of a palm: fronds that rise, arch over and hang
export function palmCrown(n,seg){const R=rng(4711),P=[],N=[],K=[],U=[],[u0,v0,u1,v1]=CELL.frond;
  for(let i=0;i<n;i++){const a=i*2.39996,age=i/n,L=(2.75+.55*R())*(1-.12*age),up=1.05-1.45*age+R()*.16,w=.62+.12*R(),ca=Math.cos(a),sa=Math.sin(a),pt=[];let x=0,y=0,q=up;for(let j=0;j<=seg;j++){pt.push([x,y,q]);x+=Math.cos(q)*L/seg;y+=Math.sin(q)*L/seg;q-=(1.35+.5*age)/seg*(.5+j/seg);}
    const row=j=>{const [r,h,q]=pt[j],t=j/seg,fold=.42+.25*t,nx=-Math.sin(q),ny=Math.cos(q),o=[];for(const s of [-1,0,1])o.push([ca*r-sa*w*s*Math.cos(fold)-0,h-Math.abs(s)*w*Math.sin(fold),sa*r+ca*w*s*Math.cos(fold),t,s,ca*nx*.7-sa*s*.45+ca*.25,ny*.9+.25,sa*nx*.7+ca*s*.45+sa*.25]);return o;};
    for(let j=0;j<seg;j++){const A=row(j),B=row(j+1);for(const s of [0,1])for(const v of [A[s],B[s],B[s+1],A[s],B[s+1],A[s+1]]){P.push(v[0],v[1],v[2]);const l=Math.hypot(v[5],v[6],v[7]);N.push(v[5]/l,v[6]/l,v[7]/l);const k=(.72+.5*v[3])*(1.08-.38*age);K.push(k*(1+.18*age),k,k*(1-.25*age));U.push(u0+(u1-u0)*(.004+v[3]*.94),v0+(v1-v0)*(.5+v[4]*.5));}}}
  const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',P,3);A('normal',N,3);A('color',K,3);A('aUv',U,2);return g;}
// trunk with a few boughs that reach into the crown; 1.9 high, standing on -0.9
export function trunk(seg=9){const pos=[],nor=[],ix=[];const limb=(A,B,r0,r1,m,n)=>{const d=B.clone().sub(A),L=d.length();d.normalize();const s=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0).cross(d).normalize(),t=d.clone().cross(s).normalize();s.copy(t).cross(d).normalize();const b=pos.length/3;for(let i=0;i<=m;i++){const u=i/m,r=r0+(r1-r0)*u;const w=Math.sin(u*3.1)*L*.05;for(let j=0;j<=n;j++){const a=j/n*6.2832,c=Math.cos(a),e=Math.sin(a),q=r*(1+.1*Math.sin(a*3+u*4)+(u<.12&&r0>.2?(1-u/.12)*.55*(.6+.4*Math.sin(a*4)):0));pos.push(A.x+d.x*L*u+s.x*c*q+t.x*e*q+s.x*w,A.y+d.y*L*u+s.y*c*q+t.y*e*q,A.z+d.z*L*u+s.z*c*q+t.z*e*q+s.z*w);nor.push(s.x*c+t.x*e,s.y*c+t.y*e,s.z*c+t.z*e);}}for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=b+i*(n+1)+j;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}};
  const v=(...a)=>new THREE.Vector3(...a);limb(v(0,-.95,0),v(.04,1.5,.02),.235,.11,5,seg);limb(v(.03,1.45,.02),v(-.12,2.5,.1),.11,.045,2,6);for(let i=0;i<5;i++){const a=i*2.4+.5,y=.55+i*.2;limb(v(0,y,0),v(Math.cos(a)*(.75-.05*i),y+.85+.1*i,Math.sin(a)*(.75-.05*i)),.075,.028,2,5);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(ix);return g;}

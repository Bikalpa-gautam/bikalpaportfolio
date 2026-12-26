import * as THREE from 'three';
import {GFX,SEASON} from './common.js?v=17';
import {SURF,SURF_GLSL} from './surface.js?v=17';
import {CELL} from './foliage.js?v=17';
// What grows low in the rainforest, leaf by leaf: ferns, elephant ears, split leaves, heliconias, rosettes and seedlings, each once in full and
// once simple for further away; curtains that hang from the trees; leaves on the ground; and what damp does to bark and stone.
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),rng=s=>{let q=s*7919+17;return ()=>(q=(q*16807)%2147483647)/2147483647;};
class Leaves{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];}
  // a leaf that starts at `at`, rises with angle q and bends by dq along its length; it is folded along the middle
  leaf(cell,{at=[0,0,0],a=0,q=1,dq=-1,L=1,W=.4,seg=4,fold=.3,k0=.5,k1=1.1,along='u',lead=0,twist=0}){const [u0,v0,u1,v1]=CELL[cell],ca=Math.cos(a),sa=Math.sin(a),P=[];let h=0,y=0,e=q;const st=L/seg;h-=Math.cos(e)*lead*L;y-=Math.sin(e)*lead*L;
    for(let j=0;j<=seg;j++){const t=j/seg,c=V(at[0]+ca*h,at[1]+y,at[2]+sa*h),tw=twist*(t-.3),s=V(-sa*Math.cos(tw),Math.sin(tw),ca*Math.cos(tw)),up=V(-Math.sin(e)*ca,Math.cos(e),-Math.sin(e)*sa);P.push({c,s,up,t});h+=Math.cos(e)*st;y+=Math.sin(e)*st;e+=dq/seg*(.5+j/seg);}
    const uv=(t,s)=>along==='u'?[u0+(u1-u0)*t,(v0+v1)/2+(v1-v0)*s]:along==='v'?[(u0+u1)/2+(u1-u0)*s,v1+(v0-v1)*t]:[(u0+u1)/2+(u1-u0)*s,v0+(v1-v0)*t],put=(o,s)=>{const f=fold*Math.abs(s)*W,p=o.c.clone().addScaledVector(o.s,s*W).addScaledVector(o.up,-f),n=o.up.clone().addScaledVector(o.s,s*fold*1.6).multiplyScalar(.75).add(V(0,.45,0)).normalize(),k=k0+(k1-k0)*Math.min(1,o.t*1.2),[u,v]=uv(o.t,s);this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(k,k,k);this.u.push(u,v);},R=fold?[[-.5,0],[0,.5]]:[[-.5,.5]];
    for(let j=0;j<seg;j++)for(const [l,r] of R){const A=P[j],B=P[j+1];put(A,l);put(A,r);put(B,r);put(A,l);put(B,r);put(B,l);}}
  // a stalk: two narrow crossed strips
  stalk(a,b,w,k=.8){const [u0,v0,u1,v1]=CELL.strap,u=u0+(u1-u0)*.3,v=(v0+v1)/2,A=V(...a),B=V(...b),d=B.clone().sub(A).normalize();for(const s0 of [V(1,0,0),V(0,0,1)]){const s=s0.cross(d).normalize();for(const [p,q] of [[A,-1],[A,1],[B,1],[A,-1],[B,1],[B,-1]]){const o=p.clone().addScaledVector(s,q*w);this.p.push(o.x,o.y,o.z);this.n.push(0,.9,.3);this.c.push(k*1.1,k*.95,k*.7);this.u.push(u+q*.01,v+q*.01);}}}
  geo(){const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',this.p,3);A('normal',this.n,3);A('color',this.c,3);A('aUv',this.u,2);return g;}}
const GA=2.39996;
export const KIND=['fern','ear','split','heli','seed','strap'];
export function plantGeo(kind,far=false){const l=GFX.lite,C=new Leaves(),R=rng(KIND.indexOf(kind)+3),fold=far?0:.3;
  if(kind==='fern'){const n=far?7:l?9:12;for(let i=0;i<n;i++){const age=(i+.5)/n,L=(.95+.3*R())*(1-.25*(1-age));C.leaf('fern',{at:[0,.02,0],a:i*GA+R()*.4,q:1.42-.62*age+R()*.1,dq:-(1.15+.95*age),L,W:L*.375,seg:far?2:l?3:5,fold,k0:.28,k1:1.12,twist:(R()-.5)*.5});}}
  else if(kind==='ear'||kind==='split'){const s=kind==='split',n=far?5:s?8:7;for(let i=0;i<n;i++){const age=(i+.5)/n,a=i*GA+R()*.5,h=(s?.62:.78)*(1.15-.55*age)+R()*.14,r=.10+.46*age,L=(s?.86:.80)*(.8+.35*R()),b=[Math.cos(a)*r,h,Math.sin(a)*r];if(!far)C.stalk([0,0,0],b,.011);C.leaf(kind,{at:b,a:a+(R()-.5)*.5,q:.25-.75*age+R()*.2,dq:-.75,L,W:L,seg:far?1:l?2:4,fold:far?0:.22,k0:.75,k1:1.1,along:'v',lead:.256,twist:(R()-.5)*.7});}}
  else if(kind==='heli'){const n=far?5:7;for(let i=0;i<n;i++){const age=(i+.5)/n,a=i*GA+R()*.4,h=.30+.25*R(),L=1.25*(.8+.35*R()),b=[Math.cos(a)*.10,h,Math.sin(a)*.10];if(!far)C.stalk([0,0,0],b,.016);C.leaf('banana',{at:b,a,q:1.38-.35*age,dq:-(.55+1.25*age),L,W:L*.26,seg:far?2:l?3:6,fold:far?0:.26,k0:.55,k1:1.1,twist:(R()-.5)*.8});}}
  else if(kind==='seed'){const n=far?3:l?4:6;for(let i=0;i<n;i++)C.leaf('seed',{at:[(R()-.5)*.16,-.03,(R()-.5)*.16],a:i*GA,q:1.35-.5*(i/n)-R()*.15,dq:-.35,L:.82*(.85+.3*R()),W:.86,seg:far?1:2,fold:0,k0:.45,k1:1.1,along:'v+'});}
  else{const n=far?7:l?11:16;for(let i=0;i<n;i++){const age=(i+.5)/n,L=.72*(.75+.4*R());C.leaf('strap',{at:[0,.02,0],a:i*GA,q:1.4-.75*age,dq:-(.7+1.1*age),L,W:L*.135,seg:far?2:l?3:4,fold:far?0:.5,k0:.35,k1:1.15});}}
  return C.geo();}
// a curtain of roots and small leaves: height 1, hangs down from 0
export function curtainGeo(){const C=new Leaves();for(let i=0;i<2;i++)C.leaf('hang',{at:[0,0,0],a:i*1.57,q:-1.5707,dq:0,L:1,W:1,seg:1,fold:0,k0:.8,k1:1.05,along:'v'});return C.geo();}
// loose leaves lying about, some of them curled
export function looseGeo(seed=1){const C=new Leaves(),R=rng(seed),[u0,v0,u1,v1]=CELL.dead,n=GFX.lite?9:16;for(let i=0;i<n;i++){const k=R()*16|0,L=.11+.09*R();CELL._d=[u0+(u1-u0)*k/16,v0,u0+(u1-u0)*(k+1)/16,v1];const a=R()*6.28,r=Math.sqrt(R())*1.05,b=R()*6.28;C.leaf('_d',{at:[Math.cos(a)*r,.075+.02*R(),Math.sin(a)*r],a:b,q:.05+.45*R(),dq:-(.2+1.1*R()),L,W:L,seg:2,fold:.15+.3*R(),k0:.9,k1:1.15,twist:(R()-.5)*1.4});}return C.geo();}
/* ---------- damp ---------- */
// moss creeps up from the foot and settles in patches, lichen makes pale spots. vMs: place in the world, vHt: metres above the foot
export function mossyBark(m){const prev=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);s.vertexShader='varying float vHt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvHt=transformed.y*length(instanceMatrix[1].xyz)-.4;');
    s.fragmentShader='varying float vHt;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float dM=distance(cameraPosition,vWQ);if(dM<${GFX.lite?'32.':'130.'}){vec3 T,B,wn=normalize((vec4(normal,0.)*viewMatrix).xyz);vec2 q=sfP(vWQ,wn,T,B);float a=texture(uSC,vec3(q*vec2(.31,.17),8.)).g/uSM[8].g,b=texture(uSC,vec3(q*.93+.3,1.)).g/uSM[1].g,f=1.-smoothstep(${GFX.lite?'18.,32.':'70.,130.'},dM);
        float mo=smoothstep(1.02,1.42,a*.62+b*.30+.62*exp(-vHt*.85)+.18*wn.x)*f;vec3 mc=vec3(.034,.056,.012)*(.45+.75*sfC(q*1.1,7).g);
        ${GFX.lite?'':'float li=smoothstep(1.20,1.30,texture(uSC,vec3(q*.55+.7,15.)).g/uSM[15].g*.75+a*.35)*f*(1.-mo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.25,.19)*(.6+.4*b),li*.55);'}
        diffuseColor.rgb=mix(diffuseColor.rgb,mc,mo*.88);roughnessFactor=mix(roughnessFactor,.96,mo);diffuseColor.rgb*=mix(1.,.55+.45*smoothstep(-.1,.9,vHt),f);}}`);};m.customProgramCacheKey=()=>key+'|moss';return m;}
// stone that the forest has taken back: lichen all over, moss on whatever lies flat and along the foot, dark runs below the edges
export function overgrown(m,o={}){const prev=m.onBeforeCompile,key=m.customProgramCacheKey(),y0='('+(o.y||0).toFixed(2)+')',fl=(o.flat??1).toFixed(2);m.userData.skin={id:'grown'+y0+fl,on:q=>overgrown(q,o)};m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);Object.assign(s.uniforms,SURF);if(!/SURF_IN/.test(s.fragmentShader))s.fragmentShader=SURF_GLSL+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 T,B,wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float dM=distance(cameraPosition,vWQ),f=1.-smoothstep(${GFX.lite?'50.,120.':'120.,420.'},dM);vec2 q=sfP(vWQ,wn,T,B);vec3 l1=sfA(q/2.9,15)/uSM[15],l2=sfA(q.yx/8.3+.31,15)/uSM[15];float big=texture(uSC,vec3(q*.037,1.)).g/uSM[1].g,mid=texture(uSC,vec3(q*.21+.4,8.)).g/uSM[8].g;
        float up=smoothstep(.6,.9,wn.y);vec3 l0=vec3(dot(l1,vec3(.3333)));l1=mix(l0,l1,.6);
        // courses of cut blocks, on the ground slabs; every block has its own shade and has worn at the rim
        vec2 bs=up>.5?vec2(1.7,1.25):vec2(1.15,.58),bq=q/bs;float row=floor(bq.y);bq.x+=fract(sin(row*17.31)*437.5)*.8;vec2 bi=floor(bq),bf=(abs(fract(bq)-.5)-.5)*bs;bf+=(vec2(texture(uSC,vec3(q*.41,9.)).g,texture(uSC,vec3(q*.41+.5,9.)).g)/uSM[9].g-1.)*.022;float bh=fract(sin(dot(bi,vec2(12.9898,78.233)))*43758.5453),bw=max(fwidth(q.x),fwidth(q.y)),jo=smoothstep(-.012-bw*1.4,-.004,max(bf.x,bf.y))*(1.-smoothstep(.05,.22,bw)),ri=smoothstep(-.10,-.01,max(bf.x,bf.y))*(1.-smoothstep(.02,.09,bw));
        diffuseColor.rgb*=mix(vec3(1.),clamp(l1,.35,1.7),.62*f)*mix(vec3(1.),clamp(l2,.6,1.5),.55)*(.74+.40*bh)*(1.-.18*ri)*(1.-.62*jo);vec3 dn=sfN(q/2.9,15);vec2 bd=(bf.x>bf.y?vec2(sign(fract(bq.x)-.5),0.):vec2(0.,sign(fract(bq.y)-.5)))*ri*.55;normal=normalize(normal+(viewMatrix*vec4(T*(dn.x*.9*f+bd.x)+B*(dn.y*.9*f+bd.y),0.)).xyz);
        float ru=texture(uSC,vec3(q.x*.33,q.y*.017,8.)).g/uSM[8].g;diffuseColor.rgb*=mix(1.,clamp(.38+.62*ru,.3,1.15),(1.-up)*.8);
        float mo=smoothstep(.92,1.30,big*.42+mid*.36+up*.42*${fl}+.5*exp(-max(vWQ.y-${y0},0.)*.7)*(1.-up)+.34*ri);vec3 mc=mix(vec3(.030,.050,.011),vec3(.062,.074,.018),clamp(mid-.6,0.,1.))*(.4+.8*mix(1.,sfC(q*.9,7).g,f));diffuseColor.rgb=mix(diffuseColor.rgb,mc,mo*.9);roughnessFactor=mix(roughnessFactor,.96,mo);}`);};m.customProgramCacheKey=()=>key+'|grown'+y0+fl;return m;}
void SEASON;

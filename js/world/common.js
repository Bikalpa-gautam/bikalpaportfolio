import {whole} from './slice.js?v=24';
import * as THREE from 'three';
import {embody,crew} from './human.js?v=24';
import {SURF,SURF_GLSL,LAYER,natural} from './surface.js?v=24';
import {crown,trunk,leafMaterial,leafTint} from './foliage.js?v=24';
import {lamplit,lampMap} from './lamp.js?v=24';
export {LAYER};
// Shared building blocks for both places.
export const C=h=>h&&h.isColor?h.clone():natural(new THREE.Color(h));
// Season and weather: snow settles on whatever faces up, rain darkens and shines. std() materials take part unless {dry:true}.
export const SEASON={snow:{value:0},snowY:{value:-100},wet:{value:0}};
// painted steel: welded plates (1) or the ribs of a container (2), with dull patches and a little rust running down
const steel=k=>`{vec3 T,B;vec2 q=sfP(vWQ,wn,T,B);float dS=distance(cameraPosition,vWQ),nf=1.-smoothstep(${GFX.lite?'30.,90.':'70.,260.'},dS),up=step(.62,abs(wn.y));
        float n1=texture(uSC,vec3(q*.045,1.)).g/uSM[1].g,n2=texture(uSC,vec3(q.x*.21,q.y*.018,5.)).g/uSM[5].g,n3=texture(uSC,vec3(q*.37,5.)).r/uSM[5].r;
        diffuseColor.rgb*=.86+.16*n1;
        ${k>1?`{float w=6.2832/.29,a=q.x*w,f=1.-smoothstep(.05,.13,fwidth(q.x)),s=sin(a);s=clamp(s*1.9,-1.,1.);diffuseColor.rgb*=mix(1.,.84+.16*s,f*(1.-up*.6));normal=normalize(normal-(viewMatrix*vec4(T*clamp(cos(a)*1.4,-1.,1.)*step(abs(sin(a)),.74),0.)).xyz*.75*f*(1.-up*.6));}`
        :`{vec2 p=vec2(q.x/5.2,q.y/2.3),g=abs(fract(p)-.5)*vec2(5.2,2.3),w=fwidth(q);float l=max(smoothstep(2.6-.03-w.x*1.5,2.6-.008,g.x),smoothstep(1.15-.03-w.y*1.5,1.15-.008,g.y));diffuseColor.rgb*=(1.-.2*l*nf)*(.95+.07*fract(sin(dot(floor(p+.5),vec2(12.99,78.23)))*4375.8));}`}
        float ru=smoothstep(1.16,1.5,n2*.7+n1*.42)*(1.-up)*.6+smoothstep(1.32,1.5,n3*.6+n1*.55)*.7;ru=clamp(ru,0.,.8)*nf;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.075,.035)*(.7+.5*n3),ru);roughnessFactor=mix(roughnessFactor*(.8+.3*n1),.92,ru);}`;
export function weathered(m,k=1){
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey(),FE=m.userData.steel|0,L=m.userData.surf??2,on=L>=0,J=m.userData.joint||0,sc=m.userData.span||(L===LAYER.brick?1.9:L===LAYER.planks?1.5:L===LAYER.bark?1.4:2.4),am=m.userData.grain??.8;
  m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);Object.assign(sh.uniforms,{uSnow:SEASON.snow,uSnowY:SEASON.snowY,uWet:SEASON.wet,uSP:{value:new THREE.Vector4(sc,am,m.userData.bump??1,k)},uSL:{value:Math.max(0,L)},uSJ:{value:J}},on?SURF:{});lamplit(sh);
    sh.vertexShader='varying vec3 vWQ;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWQ=(modelMatrix*wq).xyz;`);
    sh.fragmentShader='uniform float uSnow,uSnowY,uWet,uSJ;uniform vec4 uSP;uniform int uSL;varying vec3 vWQ;\n'+(on?SURF_GLSL:'')+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);
      ${FE?steel(FE):on?`float dS=distance(cameraPosition,vWQ);if(dS<${GFX.lite?'70.':'240.'}){vec3 T,B;vec2 q=sfP(vWQ,wn,T,B)/uSP.x;float nf=1.-smoothstep(${GFX.lite?'20.,70.':'60.,240.'},dS);vec3 dc=${L===7?`mix(sfH(q,7),sfH(q.yx*.31+.4,7),.5)*(.72+.56*texture(uSC,vec3(q*.047,1.)).g/uSM[1].g)`:'sfC(q,uSL)'},dn=sfN(q,uSL);
        ${m.userData.whole?`diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*dc,nf);`:`dc=mix(vec3(dot(dc,vec3(.3333))),dc,.35);dc*=.82+.36*texture(uSC,vec3(q*.13,1.)).r/uSM[1].r*.5;diffuseColor.rgb*=mix(vec3(1.),clamp(dc,.3,1.7),uSP.y*nf);`}
        ${J?`if(wn.y>.7){vec2 g=vWQ.xz/uSJ,gi=floor(g),gf=abs(fract(g)-.5)*uSJ,gw=fwidth(vWQ.xz);float h=fract(sin(dot(gi,vec2(12.9898,78.233)))*43758.5453),ln=1.-smoothstep(.007,.007+max(gw.x,gw.y)*1.3,uSJ*.5-max(gf.x,gf.y));ln*=1.-smoothstep(${GFX.lite?'14.,34.':'30.,80.'},dS);diffuseColor.rgb*=(.90+.16*h)*(1.-.38*ln);vec2 s=vWQ.xz*2.3,si=floor(s),sf=fract(s)-.5;float q2=fract(sin(dot(si,vec2(41.3,289.1)))*4375.85);diffuseColor.rgb*=1.-.3*step(.965,q2)*(1.-smoothstep(.05,.07,length(sf+vec2(fract(q2*91.)-.5,fract(q2*57.)-.5)*.7)))*nf;normal=normalize(normal-(viewMatrix*vec4(sign(fract(g.x)-.5)*step(gf.y,gf.x),0.,sign(fract(g.y)-.5)*step(gf.x,gf.y),0.)).xyz*ln*.35);}`:''}
        normal=normalize(normal+(viewMatrix*vec4(T*dn.x+B*dn.y,0.)).xyz*uSP.z*nf);roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*(.6+dn.z*.5),.04,1.),nf);}`:''}
      float sk=min(1.,uSnow*1.15)*uSP.w*smoothstep(.42,.72,wn.y)*smoothstep(uSnowY-14.,uSnowY+14.,vWQ.y);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.2*uWet),vec3(.66,.71,.8),sk);roughnessFactor=mix(roughnessFactor,.4,uWet*.65*(1.-sk));}`);};
  m.customProgramCacheKey=()=>key+'|w'+(L===7?7:on?1:0)+'e'+FE+(m.userData.whole?'a':'')+(J?'j':'')+(GFX.lite?'l':'');return m;
}
// surf: which surface to lay on (see LAYER, -1 for none), span: metres per picture, whole: with its own colours, grain and bump: how strong
export const std=(color,o={})=>{const {dry,surf,span,whole,grain,bump,joint,steel,...q}=o,m=new THREE.MeshStandardMaterial({color,roughness:.9,flatShading:true,...q});if(!q.emissive&&!q.keep)natural(m.color);m.userData.std=dry?'d':'w';
  Object.assign(m.userData,{surf:surf??(steel?5:q.metalness>.25||q.roughness<.4||q.transparent?-1:2),span,whole,grain,bump,joint,steel});return dry?m:weathered(m);};
// How much to draw. Chosen in the menu, or left to the device. What stands where must never depend on this: only COARSE (a phone or not) may
// change the course of rnd(), or somebody's own house would suddenly stand in a street.
export const COARSE=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches;
export const GFX={name:'auto',lite:COARSE,ultra:false};
export function setGFX(n){GFX.name=n;GFX.ultra=n==='ultra';GFX.lite=n==='light'||n==='auto'&&COARSE;shapes=null;}
const own=k=>{let q=k;return ()=>(q=(q*16807)%2147483647)/2147483647;};
let seed=11;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;export const reseed=s=>{seed=s;};
export const pick=a=>a[rnd()*a.length|0];
export const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export const mix=(a,b,t)=>a+(b-a)*t;
export function hash(x,z){const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h);}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=hash(xi,zi),b=hash(xi+1,zi),c=hash(xi,zi+1),d=hash(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
export function fbm(x,z,o=4){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){s+=a*vnoise(x*f,z*f);n+=a;a*=.5;f*=2.03;}return s/n;}
export const ridge=(x,z,o=5)=>1-Math.abs(fbm(x,z,o)*2-1);
export function ellipse(x,z,cx,cz,a,b,rot){const c=Math.cos(rot),s=Math.sin(rot),dx=x-cx,dz=z-cz,u=(dx*c+dz*s)/a,v=(-dx*s+dz*c)/b;return Math.sqrt(u*u+v*v);}
export const nearAny=(x,z,list)=>list.some(([px,pz,r])=>Math.hypot(x-px,z-pz)<r);
// distance to a polyline with varying width → normalised distance (1 = edge)
export function polyDist(x,z,pts,w){let best=1e9,bt=0,bi=0;
  for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));
    const d=Math.hypot(x-ax-dx*t,z-az-dz*t)/mix(w[i],w[i+1],t);if(d<best){best=d;bt=t;bi=i;}}
  return {e:best,i:bi,t:bt};}
// distance to a plain polyline
export function lineDist(x,z,pts){let best=1e9;for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));}return best;}

/* colours: maps describe the ground in sRGB hex; vertex colours need linear values */
const hexCache=new Map();
export function rgb(h){let v=hexCache.get(h);if(!v){const c=C(h).convertLinearToSRGB();v=[c.r,c.g,c.b];hexCache.set(h,v);}return v;}
export function paint(o,h,t=1){if(t<=0)return;const c=rgb(h);if(t>=1){o[0]=c[0];o[1]=c[1];o[2]=c[2];return;}o[0]+=(c[0]-o[0])*t;o[1]+=(c[1]-o[1])*t;o[2]+=(c[2]-o[2])*t;}
export function shade(o,k){o[0]*=k;o[1]*=k;o[2]*=k;}
export function paint2(o,h1,h2,t,k=1){if(k<=0)return;const a=rgb(h1),b=rgb(h2);for(let i=0;i<3;i++){const c=a[i]+(b[i]-a[i])*t;o[i]+=(c-o[i])*Math.min(1,k);}}
// field patchwork: a slowly turning, warped grid of plots; writes into a shared object
export const FIELD={c:'',k:0,edge:0,on:0};
export function field(x,z,pal,sx=46,sz=30){
  const rx=Math.floor(x/330+fbm(x*.0042,z*.0042)*.7),rz=Math.floor(z/330+fbm(x*.0042+3,z*.0042+3)*.7),a=hash(rx+.5,rz+.5)*3.1416,c=Math.cos(a),s=Math.sin(a),lx=x-rx*330,lz=z-rz*330;
  const u=(lx*c-lz*s)/sx+fbm(x*.011,z*.011)*.7+rx*131,v=(lx*s+lz*c)/sz+fbm(x*.011+5,z*.011-3)*.7+rz*131;
  const iu=Math.floor(u),iv=Math.floor(v),fu=u-iu,fv=v-iv,h=hash(iu*1.71+.3,iv*3.13+.9);
  FIELD.c=pal[Math.floor(h*pal.length)];FIELD.k=h;FIELD.edge=Math.min(fu,1-fu)*sx>Math.min(fv,1-fv)*sz?Math.min(fv,1-fv)*sz:Math.min(fu,1-fu)*sx;FIELD.on=hash(iu+.37,iv+.71);return FIELD;
}
// rock with strata, snow with cool shadows on north faces; P sets the heights
export function alpine(o,x,z,h,sl,gx,gz,P){
  const n=fbm(x*.05,z*.05);
  const rk=Math.max(ss(P.steep0,P.steep1,sl)*ss(P.minH||0,(P.minH||0)+25,h),ss(P.rock0,P.rock1,h+n*24));
  if(rk>0){const st=.5+.5*Math.sin(h*.38+fbm(x*.013,z*.013)*7);paint2(o,P.rockA||'#8c847c',P.rockB||'#ab9d8a',st,rk);if(st<.16)paint(o,P.rockC||'#665f5b',rk*.7);
    if(P.granite)paint(o,P.granite,rk*ss(P.snow0-40,P.snow0+60,h)*.55);}
  const big=fbm(x*.011+3,z*.011-7);
  const sn=ss(P.snow0,P.snow1,h+(big-.5)*70+n*10)*(1-ss(P.snowSteep,P.snowSteep+.8,sl)*.85);
  const deep=ss(P.snow1+20,P.snow1+120,h)*(1-ss(P.snowSteep+.6,P.snowSteep+1.4,sl)*.6);
  const snow=Math.max(sn,deep);if(snow>0)paint2(o,'#e9ebee','#adc1e4',ss(-.05,.7,gz)*.9+ss(.5,1.4,sl)*.25,snow);
}
// upright boxes to bump into and to stand on: buildings, containers, ramps' sides. Kept in a grid of 32 m.
// the surface one sees: the ground, or the water above it (a map may have water higher up: pool(x,z))
export const surfH=(map,x,z)=>{const h=meshH(map,x,z),w=map.pool?map.pool(x,z):0;return h<w?w:h;};
export class Solids{constructor(n=32){this.n=n;this.m=new Map();this.list=[];}
  add(x,z,hw,hd,ry,y0,y1,o={}){const b={x,z,hw,hd,c:Math.cos(ry),s:Math.sin(ry),y0,y1,...o};this.list.push(b);const n=this.n,r=Math.hypot(hw,hd)+3;for(let i=Math.floor((x-r)/n);i<=Math.floor((x+r)/n);i++)for(let j=Math.floor((z-r)/n);j<=Math.floor((z+r)/n);j++){const k=i*4096+j;let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(b);}return b;}
  near(x,z){return this.m.get(Math.floor(x/this.n)*4096+Math.floor(z/this.n))||NO;}
  // push a round body of radius r out; returns [nx,nz,depth] of the last contact
  push(p,r,h=1.7,step=.45,car=false){let q=null;for(const b of this.near(p.x,p.z)){if(b.off||car&&b.car||p.y>=b.y1-(b.lo&&!car?.8:step)||p.y+h<=b.y0)continue;const dx=p.x-b.x,dz=p.z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c,ex=b.hw+r-Math.abs(u),ez=b.hd+r-Math.abs(v);if(ex<=0||ez<=0)continue;let nu=0,nv=0,d;const cu=Math.abs(u)-b.hw,cv=Math.abs(v)-b.hd;if(cu>0&&cv>0){const l=Math.hypot(cu,cv);if(l>=r)continue;d=r-l;nu=Math.sign(u)*cu/l;nv=Math.sign(v)*cv/l;}else if(ex<ez){d=ex;nu=Math.sign(u)||1;}else{d=ez;nv=Math.sign(v)||1;}const nx=nu*b.c+nv*b.s,nz=-nu*b.s+nv*b.c;p.x+=nx*d;p.z+=nz*d;q=[nx,nz,d];}return q;}
  // b.rf: a pitched roof on top, height above the wall at (u,v); whoever is in it is put on it
  top(x,z,y){let t=null;for(const b of this.near(x,z)){if(b.off||b.y1>(b.rf?y+.1:y)||!b.rf&&t!==null&&b.y1<t)continue;const dx=x-b.x,dz=z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c;if(Math.abs(u)<=b.hw&&Math.abs(v)<=b.hd){const q=b.rf?b.y1+b.rf(u,v):b.y1;if(t===null||q>t)t=q;}}return t;}
  inside(x,y,z,m=0){for(const b of this.near(x,z)){if(b.off||y>b.y1+m+(b.rise||0)||y<b.y0-m)continue;const dx=x-b.x,dz=z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c;if(Math.abs(u)<b.hw+m&&Math.abs(v)<b.hd+m&&(!b.rf||y<b.y1+b.rf(u,v)+m))return b;}return null;}}
const NO=[];
export const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);

const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3(),E=new THREE.Euler();
export function setInst(m,i,o){E.set(o.rx||0,o.ry||0,o.rz||0,o.order||'XYZ');Q.setFromEuler(E);P.set(o.x,o.y,o.z);S.set(o.sx||o.s||1,o.sy||o.s||1,o.sz||o.s||1);M.compose(P,Q,S);m.setMatrixAt(i,M);}
export function inst(geo,mat,list,shadow=true){
  const m=new THREE.InstancedMesh(geo,mat,Math.max(1,list.length));m.count=list.length;
  list.forEach((o,i)=>{setInst(m,i,o);if(o.c)m.setColorAt(i,C(o.c));});
  m.castShadow=shadow;m.receiveShadow=true;return m;
}
// many copies spread over the whole map, sorted into tiles; answers like one InstancedMesh, but only the tiles in view are drawn
export function tiles(scene,geo,mat,list,size,n=5,shadow=false){const T=new Map(),at=[];list.forEach((o,i)=>{const k=Math.max(0,Math.min(n-1,Math.floor((o.x/size+.5)*n)))*n+Math.max(0,Math.min(n-1,Math.floor((o.z/size+.5)*n)));let l=T.get(k);if(!l)T.set(k,l=[]);at[i]=[k,l.length];l.push(o);});
  const M=new Map();for(const [k,l] of T){const m=inst(geo,mat,l,shadow);m.computeBoundingSphere();m.boundingSphere.radius+=6;scene.add(m);M.set(k,m);}
  return {instanceMatrix:{},setMatrixAt(i,q){const [k,j]=at[i],m=M.get(k);m.setMatrixAt(j,q);m.instanceMatrix.needsUpdate=true;}};}
export function add(g,geo,mat,x,y,z,ry=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);return m;}
// Draw a finished model in a few calls: plain meshes of the same kind of material become one mesh with colours per corner.
// flat: everything below root; otherwise only within each group, so that wheels, arms and rotors still turn.
export function bake(root,flat=true){
  root.updateMatrixWorld(true);const jobs=new Map(),inv=new THREE.Matrix4(),X=new THREE.Matrix4();
  const visit=(o,node)=>{for(const c of o.children){if(c.isMesh&&!c.isInstancedMesh&&!c.children.length&&c.visible&&!c.userData.keep){const m=c.material;if(m.isMeshStandardMaterial&&m.userData.std&&!m.transparent&&!m.map&&!m.emissive.getHex()&&!m.vertexColors){
        const r=m.roughness<.22?.12:m.roughness<.5?.32:.9,t=m.metalness<.2?0:m.metalness,k=m.userData.std+r+'|'+Math.round(t*3)+'|'+m.side+(m.flatShading?'':'s')+(c.castShadow?'':'n')+(m.userData.steel||'')+(m.userData.surf<0&&r>.3?'p':'');let J=jobs.get(node);if(!J)jobs.set(node,J=new Map());let b=J.get(k);if(!b)J.set(k,b={m,r,t,list:[],cast:c.castShadow});b.list.push(c);}}
      else if(c.children.length&&!c.isInstancedMesh)visit(c,flat?node:c);}};
  visit(root,root);
  for(const [node,J] of jobs){inv.copy(node.matrixWorld).invert();for(const {m,r,t,list,cast} of J.values()){if(list.length<2)continue;let n=0;const parts=list.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;n+=g.attributes.position.count;return g;}),p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3),v=new THREE.Vector3(),N=new THREE.Matrix3();let i=0;
      list.forEach((o,k)=>{const g=parts[k],P=g.attributes.position,Q=g.attributes.normal,col=o.material.color,flip=o.matrixWorld.determinant()<0;X.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(X);for(let a=0;a<P.count;a++){const e=flip?a-a%3+[0,2,1][a%3]:a;v.fromBufferAttribute(P,e).applyMatrix4(X).toArray(p,i);v.fromBufferAttribute(Q,e).applyMatrix3(N).normalize().toArray(q,i);c[i]=col.r;c[i+1]=col.g;c[i+2]=col.b;i+=3;}o.removeFromParent();});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
      const z=new THREE.Mesh(g,std('#ffffff',{dry:m.userData.std==='d',vertexColors:true,steel:m.userData.steel,surf:m.userData.steel||m.userData.surf<0?m.userData.surf:undefined,roughness:r,metalness:t,side:m.side,flatShading:m.flatShading}));z.castShadow=cast;z.receiveShadow=true;node.add(z);}}
  return root;}

// a box with round edges and soft normals
export function rbox(w,h,d,r=.06,n=3,x=0,y=0,z=0){const g=new THREE.BoxGeometry(w,h,d,n,n,n).toNonIndexed(),p=g.attributes.position,q=g.attributes.normal,v=new THREE.Vector3(),c=new THREE.Vector3();r=Math.min(r,w/2,h/2,d/2);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const sn=(a,L)=>Math.sign(a)*Math.min(Math.abs(a),L/2);c.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));void sn;v.sub(c);if(v.lengthSq()>1e-9){v.normalize();q.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(c);}else v.copy(c);p.setXYZ(i,v.x+x,v.y+y,v.z+z);}return g;}
// join parts and keep their own (soft) normals
export function mergeSoft(parts){const pos=[],nor=[];for(const g0 of parts){const g=g0.index?g0.toNonIndexed():g0;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);}const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return o;}

/* wind: shared uniforms, updated by the app every frame */
export const WIND={t:{value:0},w:{value:new THREE.Vector2(1,0)},x:1,z:0,speed:4};
export function sway(mat,amount){
  mat.userData.std=0;  const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.onBeforeCompile=(sh,r)=>{prev.call(mat,sh,r);sh.uniforms.uT=WIND.t;sh.uniforms.uW=WIND.w;
    sh.vertexShader='uniform float uT;uniform vec2 uW;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 ip=vec3(0.);
      #ifdef USE_INSTANCING
      ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
      #endif
      float k=clamp(position.y*.3+.55,0.,1.6)*${amount.toFixed(3)};
      float ph=uT*1.6+ip.x*.05+ip.z*.07;
      transformed.xz+=uW*k*(.55+.45*sin(ph))+vec2(sin(ph*2.3),cos(ph*1.7))*k*.15*length(uW);`);};
  mat.customProgramCacheKey=()=>key+'|sway'+amount;return mat;
}

/* ---------- terrain ---------- */
// The heights are kept on the map so roads and water can follow the exact triangles that are drawn.
// Fields and terraces are drawn in the fragment shader so their edges stay crisp at any distance;
// map.color() writes the ground colour into o[0..2], and how much field (o[3]) and terrace (o[4]) to lay on top.
let noiseTex=null;
// the lattice of the value noise, kept in a texture: one look-up per octave instead of four hashes, which is what phones need
export function noise(){if(noiseTex)return noiseTex;const N=256,d=new Uint16Array(N*N),fr=v=>v-Math.floor(v),h=(x,y)=>{let a=fr(x*.1031),b=fr(y*.1031),c=fr(x*.1031);const q=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=q;b+=q;c+=q;return fr((a+b)*c);};for(let j=0;j<N;j++)for(let i=0;i<N;i++)d[j*N+i]=THREE.DataUtils.toHalfFloat(h(i,j));
  noiseTex=new THREE.DataTexture(d,N,N,THREE.RedFormat,THREE.HalfFloatType);noiseTex.wrapS=noiseTex.wrapT=THREE.RepeatWrapping;noiseTex.minFilter=noiseTex.magFilter=THREE.LinearFilter;noiseTex.needsUpdate=true;return noiseTex;}
const GLSL_NOISE=`uniform sampler2D uNz;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
float fb(vec2 p){return (.5*n2(p)+.25*n2(p*2.03)+.125*n2(p*4.12)+.0625*n2(p*8.36))/.9375;}`;
export function groundMaterial(map){
  const fp=(map.fieldPal||['#88aa55']).slice(0,12),tp=(map.terrPal||['#a6cf5a']).slice(0,4);
  const U={uFP:{value:Array.from({length:12},(_,i)=>{const c=C(fp[i%fp.length].replace('*',''));return new THREE.Vector4(c.r,c.g,c.b,fp[i%fp.length].includes('*')?1:0);})},uFN:{value:fp.length},uFS:{value:new THREE.Vector2(...(map.fieldSize||[46,30]))},
    uTP:{value:Array.from({length:4},(_,i)=>C(tp[i%tp.length]))},uHedge:{value:C(map.hedge||'#5c7f3e')},uBund:{value:C(map.bund||'#9b6e45')}};
  U.uNz={value:noise()};U.uHole={value:null};U.uHC={value:new THREE.Vector2(1e6,1e6)};
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,SURF,{uSnow:SEASON.snow,uSnowY:SEASON.snowY,uWet:SEASON.wet});lamplit(sh);
    sh.vertexShader='attribute vec2 aMask;varying vec2 vMask;varying vec3 vW,vWN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMask=aMask;vWN=normal;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader='uniform sampler2D uHole;uniform vec2 uHC;uniform vec4 uFP[12];uniform float uFN;uniform vec2 uFS;uniform vec3 uTP[4],uHedge,uBund;uniform float uSnow,uSnowY,uWet;varying vec2 vMask;varying vec3 vW,vWN;float gRg=.95;\n'+GLSL_NOISE+'\n'+SURF_GLSL+sh.fragmentShader
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 gN=normalize(vWN);{vec3 fl=normalize(cross(dFdx(vW),dFdy(vW)));if(fl.y<0.)fl=-fl;gN=normalize(mix(gN,fl,smoothstep(.70,.42,gN.y)*.55));}
      #ifdef HOLES
      {vec2 hq=floor(vW.xz),hd=abs(hq-uHC);if(max(hd.x,hd.y)<120.&&texture2D(uHole,(hq+.5)/256.).r>.5)discard;}
      #endif
      float wet=0.;
      if(${map.wild||map.runs?'false':'vMask.x>.01'}){
        vec2 rg=floor(vW.xz/330.+vec2(fb(vW.xz*.0042),fb(vW.xz*.0042+3.))*.7);float a=h2(rg+.5)*3.1416,c=cos(a),s=sin(a);vec2 lp=vW.xz-rg*330.;vec2 r=vec2(lp.x*c-lp.y*s,lp.x*s+lp.y*c);
        vec2 g=r/uFS+vec2(fb(vW.xz*.011),fb(vW.xz*.011+vec2(5.,-3.)))*.7,id=floor(g)+rg*131.,f=fract(g);
        float hh=h2(id*vec2(1.71,3.13)+.3);vec4 pc=uFP[int(min(hh*uFN,uFN-1.))];
        float e=min(min(f.x,1.-f.x)*uFS.x,min(f.y,1.-f.y)*uFS.y);
        float q=(h2(id+7.1)>.5?r.x:r.y)*2.4,amp=1.-smoothstep(.6,1.8,fwidth(q));
        vec3 fc=pc.rgb*(1.+(sin(q)*.07-.02)*amp*(1.-pc.a));
        fc=mix(uHedge,fc,smoothstep(.7,1.9,e));
        float w=clamp(vMask.x*1.3,0.,1.)*step(h2(id+vec2(.37,.71)),.84);
        diffuseColor.rgb=mix(diffuseColor.rgb,fc,w);wet=pc.a*w*smoothstep(.7,1.9,e);
      }
      if(vMask.y>.01){
        float lv=vW.y/2.4,fr=fract(lv);vec3 tc=uTP[int(h2(vec2(floor(lv),floor(vW.x/240.+vW.z/300.)))*3.99)];
        tc=mix(uBund,tc,smoothstep(.05,.13,fr));diffuseColor.rgb=mix(diffuseColor.rgb,tc,clamp(vMask.y*1.2,0.,1.));
      }
      // what the ground is made of follows from its colour and its slope; two sizes of every picture, so that nothing repeats
      ${map.wild?`float can=clamp(vMask.x,0.,1.),dW=distance(cameraPosition,vW),pn=${GFX.lite?'n2(vW.xz*.23)*.62+n2(vW.xz*.61)*.38':'fb(vW.xz*.23)'},nearW=1.-smoothstep(${GFX.lite?'26.,50.':GFX.ultra?'90.,170.':'55.,110.'},dW),faW=smoothstep(.05,.5,can)*smoothstep(${GFX.lite?'16.,34.':GFX.ultra?'44.,80.':'32.,64.'},dW)*.93,lw=smoothstep(.10,.50,can+(pn-.5)*.9)*smoothstep(.5,.78,gN.y)*nearW;`:''}
      {float dn=distance(cameraPosition,vW),nk=1.-smoothstep(${GFX.lite?'40.,150.':'160.,700.'},dn);vec3 v=diffuseColor.rgb;float mx=max(v.r,max(v.g,v.b))+1e-3,gr=smoothstep(.02,.16,(v.g-max(v.r*.98,v.b))/mx),bl=smoothstep(.16,.42,(v.r-v.b)/mx)*(1.-gr),lt=smoothstep(.22,.5,mx);
        float rk=smoothstep(.8,.6,gN.y),sd=bl*lt*(1.-rk),so=bl*(1.-lt)*(1.-rk),pv=(1.-gr)*(1.-bl)*(1.-rk);float gs=gr*(1.-rk);float big=fb(vW.xz*.021),mid=fb(vW.xz*.11+7.);
        v*=mix(1.,.78+.44*big,.8)*mix(1.,.86+.28*mid,.8);v=mix(v,v*vec3(1.16,1.0,.72),gs*smoothstep(.45,.72,fb(vW.xz*.034+31.))*.7);
        if(nk>.003${map.wild?'&&max(lw,faW)<.9':''}){vec3 T,B;vec2 q=sfP(vW,gN,T,B);vec3 c=vec3(0.),n=vec3(0.);float w=0.;
          #define LAY(l,s,k) if(k>.02){vec2 a=q/s,b=q.yx/(s*3.7)+.37;vec3 ca=sfH(a,l),cb=sfH(b,l),na=sfN(a,l);c+=mix(ca,cb,.4)*k;n+=na*k;w+=k;}
          LAY(7,2.6,gs) LAY(9,6.,rk) LAY(10,3.,sd) LAY(8,2.4,so) LAY(1,3.4,pv)
          c/=max(w,.01);n/=max(w,.01);c=mix(vec3(dot(c,vec3(.3333))),c,.45);v*=mix(vec3(1.),clamp(c,.25,1.9),nk);gN=normalize(gN+(T*n.x+B*n.y)*nk*1.25);gRg=mix(.95,.55+.5*n.z,nk);}
        else v*=.97;diffuseColor.rgb=v;}
      ${map.wild?`{// under the trees: fallen leaves of all ages, moss where it is damp, and further off, where no plants are drawn, their shade
        if(lw>.01&&faW<.92){vec2 q=vec2(vW.x,-vW.z);${GFX.lite?`q/=2.5;vec3 lc=sfA(q,14),na=sfN(q,14);lc*=1.25+1.1*pn;`:`vec2 r=vec2(.8*q.x+.6*q.y,.8*q.y-.6*q.x)/3.3+.31;q/=2.5;float pk=smoothstep(.44,.56,fb(vW.xz*.61+3.));vec3 lc=mix(sfA(q,14),sfA(r,14),pk),na=sfN(q,14),nb=sfN(r,14);nb.xy=vec2(.8*nb.x-.6*nb.y,.8*nb.y+.6*nb.x);na=mix(na,nb,pk);
          lc*=1.25+1.1*pn;lc=mix(lc,lc*vec3(1.15,.95,.8),smoothstep(.4,.7,n2(vW.xz*.83+9.)));`}diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*lw),lc,lw*.96);gN=normalize(gN+vec3(na.x,0.,-na.y)*lw*1.5);gRg=mix(gRg,.72,lw);}
        float mo=smoothstep(.50,.68,pn*.55+n2(vW.xz*.83+9.)*.5)*smoothstep(.05,.4,can)*nearW;if(mo>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.055,.013)*(.35+.8*sfC(vec2(vW.x,-vW.z)/1.3,7).g),mo*.72);
        if(faW>.01)diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.010,.018,.005),vec3(.030,.050,.013),smoothstep(.3,.75,n2(vW.xz*.71)*.6+n2(vW.xz*2.3)*.4)),faW);}`:''}
      float gsn=0.;
      if(uSnow>.01){vec3 gn=normalize(mix(normalize(vWN),gN,.22));float pt=fb(vW.xz*.045)*.55+fb(vW.xz*.33)*.45;
        gsn=clamp((uSnow*1.75-pt)*3.2,0.,1.)*smoothstep(.36,.80,abs(gn.y)+(pt-.5)*.42)*smoothstep(uSnowY-16.,uSnowY+16.,vW.y)*smoothstep(.2,1.1,vW.y);
        vec3 sc=mix(vec3(.5,.58,.74),vec3(.71,.745,.8),smoothstep(.15,.8,fb(vW.xz*.02+vW.y*.05)));sc*=.95+.09*fb(vW.xz*vec2(.9,.35));sc+=step(.992,h2(floor(vW.xz*26.)))*.4*(1.-smoothstep(5.,17.,distance(cameraPosition,vW)));
        ${map.runs?`{// the wind has laid the snow in low ribs, and others have been here before
          float dk=distance(cameraPosition,vW),nk=1.-smoothstep(16.,${GFX.lite?'45.':'95.'},dk);if(nk*(1.-vMask.x)>.01){float wx=vW.x*.8+vW.z*.6,wz=vW.z*.8-vW.x*.6,wv=n2(vW.xz*.4)*1.6,${GFX.lite?'rb=n2(vec2(wx*.8,wz*3.1)+wv),rc=n2(vec2(wx*.8+.13,wz*3.1)+wv),rd=n2(vec2(wx*.8,wz*3.1+.38)+wv)':'rb=fb(vec2(wx*.55,wz*2.3)+wv),rc=fb(vec2(wx*.55+.09,wz*2.3)+wv),rd=fb(vec2(wx*.55,wz*2.3+.28)+wv)'},tk=0.,ts=0.;
          for(int i=0;i<${GFX.lite?2:4};i++){float a=float(i)*.83+.2,c=cos(a),s=sin(a);vec2 q=vec2(vW.x*c-vW.z*s,vW.x*s+vW.z*c);float id=floor(q.x/6.1),hx=h2(vec2(id+.5,float(i)*7.+3.));float u=fract(q.x/6.1)*6.1-3.05+sin(q.y*(.13+.14*hx)+hx*40.)*1.25+(hx-.5)*1.4,o=smoothstep(.40,.62,n2(vec2(id*3.7+float(i)*9.,q.y*.018)));for(int k=-1;k<2;k+=2){float e=u+float(k)*.10,m=(1.-smoothstep(.03,.055+fwidth(e)*1.2,abs(e)))*o;tk=max(tk,m);ts+=m*sign(e);}}
          nk*=1.-vMask.x;sc*=1.-(.10*tk+.10*(.5-rb))*nk;gN=normalize(gN+(vec3(.8,0.,.6)*(rb-rc)*1.3+vec3(-.6,0.,.8)*(rb-rd)*1.0)*nk+vec3(.7,0.,.7)*ts*.22*nk);}}`:''}
        gsn*=.96;diffuseColor.rgb=mix(diffuseColor.rgb,sc,gsn);wet*=1.-gsn;}
      diffuseColor.rgb*=1.-.24*uWet*(1.-gsn);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(gRg,.45,uWet*(1.-gsn)*.8),.12,wet);');};
  mat.customProgramCacheKey=()=>'terrain7'+(GFX.lite?'l':GFX.ultra?'u':'')+(map.wild?'w':'')+(map.runs?'r':'');mat.userData.U=U;
  return mat;
}
// The ground is a net of squares. All over the same size, or, where a place says so, wider far out than in the middle:
// span:{x:[[from,to,metres per square],…],z:[…]} from edge to edge.
function net(seg,size,res){const f=COARSE?.72:1,P=[];if(!seg){const n=Math.round(res*f);for(let i=0;i<=n;i++)P.push(-size/2+i*size/n);return Float64Array.from(P);}
  for(const [a,b,c] of seg){const n=Math.max(1,Math.round((b-a)/c*f));for(let i=P.length?1:0;i<=n;i++)P.push(a+(b-a)*i/n);}return Float64Array.from(P);}
// for every metre the square it lies in
const table=A=>{const n=Math.ceil(A[A.length-1]-A[0])+2,L=new Uint16Array(n);let i=0;for(let m=0;m<n;m++){while(i<A.length-2&&A[i+1]<=A[0]+m)i++;L[m]=i;}return L;};
export function* ground(map){
  const X=map.X=net(map.span&&map.span.x,map.size,map.res),Z=map.Z=net(map.span&&map.span.z,map.size,map.res),nx=X.length-1,nz=Z.length-1,W=nx+1,n=W*(nz+1),H=new Float32Array(n),P=new Float32Array(n*3),Nr=new Float32Array(n*3),col=new Float32Array(n*3),mask=new Float32Array(n*2),tmp=[0,0,0,0,0];
  map.IX=table(X);map.IZ=table(Z);map.W=W;
  for(let j=0;j<=nz;j++){for(let i=0;i<=nx;i++){const k=j*W+i;P[k*3]=X[i];P[k*3+2]=Z[j];P[k*3+1]=H[k]=map.height(X[i],Z[j]);}yield;}
  for(let j=0;j<=nz;j++){const j0=Math.max(0,j-1),j1=Math.min(nz,j+1);for(let i=0;i<=nx;i++){const k=j*W+i,i0=Math.max(0,i-1),i1=Math.min(nx,i+1),gx=(H[j*W+i1]-H[j*W+i0])/(X[i1]-X[i0]),gz=(H[j1*W+i]-H[j0*W+i])/(Z[j1]-Z[j0]),l=1/Math.sqrt(1+gx*gx+gz*gz);Nr[k*3]=-gx*l;Nr[k*3+1]=l;Nr[k*3+2]=-gz*l;
    tmp[3]=tmp[4]=0;map.color(X[i],Z[j],H[k],Math.hypot(gx,gz),tmp,gx,gz);col[k*3]=lin(tmp[0]);col[k*3+1]=lin(tmp[1]);col[k*3+2]=lin(tmp[2]);mask[k*2]=tmp[3];mask[k*2+1]=tmp[4];}yield;}
  map.H=H;map.col=col;map.mask=mask;map.near=(x,z)=>{const h=map.size/2,q=(A,L,v)=>{if(v<=-h)return 0;if(v>=h)return A.length-1;let i=L[v+h|0];while(A[i+1]<v)i++;return v-A[i]>A[i+1]-v?i+1:i;};return q(Z,map.IZ,z)*W+q(X,map.IX,x);};
  // heights as a picture for the water shader (-8 … 40 m in one byte)
  const T=map.depthN=Math.min(COARSE?640:900,Math.round(map.size/(COARSE?8:5.8))),tex=new Uint8Array((T+1)*(T+1)),st=map.size/T;for(let j=0;j<=T;j++){for(let i=0;i<=T;i++)tex[j*(T+1)+i]=Math.max(0,Math.min(255,(meshH(map,-map.size/2+i*st,-map.size/2+j*st)+8)/48*255));if(j%4===0)yield;}
  const dt=map.depthTex=new THREE.DataTexture(tex,T+1,T+1,THREE.RedFormat);dt.unpackAlignment=1;dt.magFilter=dt.minFilter=THREE.LinearFilter;dt.needsUpdate=true;
  const mat=map.groundMat=groundMaterial(map),A={position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(Nr,3),color:new THREE.BufferAttribute(col,3),aMask:new THREE.BufferAttribute(mask,2)};
  // drawn in tiles that share their corners, so that whatever is out of view costs nothing
  const G=new THREE.Group(),tx=Math.max(1,Math.round(nx/57)),tz=Math.max(1,Math.round(nz/57));for(let a=0;a<tx;a++)for(let c=0;c<tz;c++){const i0=Math.round(a*nx/tx),i1=Math.round((a+1)*nx/tx),j0=Math.round(c*nz/tz),j1=Math.round((c+1)*nz/tz),ix=new Uint32Array((i1-i0)*(j1-j0)*6);let m=0,lo=1e9,hi=-1e9;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*W+i,h=H[k];if(h<lo)lo=h;if(h>hi)hi=h;if(j<j1&&i<i1){ix[m++]=k;ix[m++]=k+W;ix[m++]=k+1;ix[m++]=k+W;ix[m++]=k+W+1;ix[m++]=k+1;}}
    const t=new THREE.BufferGeometry();for(const k in A)t.setAttribute(k,A[k]);t.setIndex(new THREE.BufferAttribute(ix,1));const w=(X[i1]-X[i0])/2,d=(Z[j1]-Z[j0])/2,e=(hi-lo)/2;t.boundingSphere=new THREE.Sphere(new THREE.Vector3(X[i0]+w,(hi+lo)/2,Z[j0]+d),Math.hypot(w,d,e)+1);const q=new THREE.Mesh(t,mat);q.receiveShadow=true;G.add(q);yield;}
  return G;
}
export const terrainMesh=map=>whole(ground(map));
// the ground one sees: raised squares lie above the terrain
export const gnd=(map,x,z)=>{let y=meshH(map,x,z);const q=map.pad?map.pad(x,z):null;if(q!==null&&q>y)y=q;return map.road?Math.max(y,map.road(x,z)):y;};
// height of the drawn triangles: each square is split from its far left to its near right corner
export function meshH(map,x,z){
  const X=map.X,h=map.size/2;if(!X||x<-h||z<-h||x>=h||z>=h)return map.height(x,z);const Z=map.Z,W=map.W,H=map.H;let i=map.IX[x+h|0],j=map.IZ[z+h|0];while(X[i+1]<=x)i++;while(Z[j+1]<=z)j++;
  const u=(x-X[i])/(X[i+1]-X[i]),v=(z-Z[j])/(Z[j+1]-Z[j]),k=j*W+i,a=H[k],b=H[k+W],c=H[k+W+1],d=H[k+1];
  return u+v<=1?a+u*(d-a)+v*(b-a):c+(1-u)*(b-c)+(1-v)*(d-c);
}

/* sky colours shared with the water so the lakes can reflect the sky; the app updates them every frame */
export const SKY={top:{value:new THREE.Color('#6f9fd8')},hor:{value:new THREE.Color('#f1e3cf')},sun:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color(1,1,1)}};
/* ---------- water: waves, depth colour and shore foam in the shader ---------- */
export function waterMesh(scene,map,upd,o={}){
  const y=o.y||0,wg=o.geo||new THREE.PlaneGeometry(map.size,map.size,COARSE?110:170,COARSE?110:170);if(!o.geo)wg.rotateX(-Math.PI/2);
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.13,metalness:0,transparent:true,opacity:1,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,envMapIntensity:0});(map.waters??=[]).push(mat);
  const U={uT:WIND.t,uW:WIND.w,uNz:{value:noise()},uDepth:{value:map.depthTex},uSize:{value:map.size},uN:{value:map.depthN},uY:{value:y},
    uShallow:{value:C(o.shallow||'#7fc4c4')},uDeep:{value:C(o.deep||'#2f6f93').multiplyScalar(.42)},uAmp:{value:o.amp||(map.id==='naya'?1:.3)},uSkyTop:SKY.top,uSkyHor:SKY.hor,uSun:SKY.sun,uSunCol:SKY.sunCol};
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader='uniform float uT,uAmp;uniform vec2 uW;varying vec2 vWP;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 wp4=modelMatrix*vec4(transformed,1.);vWP=wp4.xz;
      float A=(.07+length(uW)*.6)*uAmp;vec2 wd=length(uW)>0.?normalize(uW):vec2(1.,0.);
      float p=dot(wp4.xz,wd)*.09;
      transformed.y+=sin(p-uT*1.7)*A+cos(wp4.x*.11-wp4.z*.07+uT*.9)*A*.55+sin(wp4.x*.031+wp4.z*.043-uT*.6)*A*.8;`);
    // a few layers of moving ripples give the slope; the bed shows through where it is shallow, and foam runs up the shore
    sh.fragmentShader='uniform float uT,uSize,uY,uN,uAmp;uniform vec2 uW;uniform sampler2D uDepth;uniform vec3 uShallow,uDeep,uSkyTop,uSkyHor,uSun,uSunCol;varying vec2 vWP;\nfloat gFoam=0.;\n'+GLSL_NOISE+`
      float wv(vec2 p){vec2 w=uW*2.5+vec2(.6,.25);float a=n2(p*.16-w*uT*.10)*1.6+n2(vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)*.43-w*uT*.24+7.)*.62;a+=n2(vec2(p.x*.6-p.y*.8,p.y*.6+p.x*.8)*1.15-w*uT*.55+19.)*${GFX.lite?'.30':'.24+n2(p*2.9-w*uT*.95+31.)*.085'};return a;}
      `+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float d=length(vViewPosition),e=.10+d*.0016,k=(.34+length(uW)*1.6)*mix(.28,1.,uAmp)/(1.+d*.010);float a=wv(vWP),b=wv(vWP+vec2(e,0.)),c=wv(vWP+vec2(0.,e));normal=normalize((viewMatrix*vec4(-(b-a)/e*k,1.,-(c-a)/e*k,0.)).xyz);roughnessFactor=mix(.10,.32,smoothstep(20.,900.,d))+gFoam*.5;}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 vd=normalize(vViewPosition),rv=reflect(-vd,normal),rw=normalize((vec4(rv,0.)*viewMatrix).xyz);rw.y=abs(rw.y);
      float fr=.022+.978*pow(1.-clamp(dot(normal,vd),0.,1.),5.);fr=min(fr,.82);
      vec3 skyc=mix(uSkyHor,uSkyTop,1.-pow(1.-rw.y,3.4));
      ${o.shore?`{float rh=n2(rw.xz/max(length(rw.xz),.01)*19.)*.10;skyc=mix(uSkyHor*vec3(${o.shore}),skyc,smoothstep(.03,.24,rw.y+rh-.05));}`:''}
      totalEmissiveRadiance+=skyc*fr*(1.-gFoam);diffuseColor.rgb*=1.-fr*.8;`).replace('#include <color_fragment>',`#include <color_fragment>
      float gh=texture2D(uDepth,(vWP/uSize+.5)*(uN/(uN+1.))+.5/(uN+1.)).r*48.-8.;float dep=max(uY-gh,0.);
      vec3 wc=mix(uShallow,uDeep,1.-exp(-dep*.36));${o.tint||''}wc*=.86+.28*fb(vWP*.011+uT*.004);
      float sw=n2(vWP*.13+vec2(uT*.05,0.)),lace=fb(vWP*.9+vec2(sin(uT*.35),cos(uT*.3))*.5),run=sin(dep*5.2-uT*1.05+sw*6.);
      float foam=(1.-smoothstep(.04,.62+.3*sw,dep))*smoothstep(.34,.62,lace+.18)+(1.-smoothstep(.5,2.1,dep))*smoothstep(.72,1.,run)*smoothstep(.42,.66,lace)*.8;
      gFoam=clamp(foam,0.,1.)*step(gh,uY+.6);diffuseColor.rgb=mix(wc,vec3(.74,.77,.77),gFoam*.88);
      diffuseColor.a=mix(max(mix(.30,1.,1.-exp(-dep*${(o.murk||.85).toFixed(2)})),.12),1.,gFoam*.8);`);};
  mat.customProgramCacheKey=()=>'water3'+(GFX.lite?'l':'')+(o.murk||'')+(o.shore||'')+(o.tint?'t':'');
  const water=new THREE.Mesh(wg,mat);water.position.y=y;water.receiveShadow=true;scene.add(water);
  return water;
}

/* ---------- roads: ribbons laid on the drawn terrain ---------- */
function asphalt(m,path,sett){m.userData.surf=-1;weathered(m,.3);const prev=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);Object.assign(sh.uniforms,SURF,{uNz:{value:noise()}});sh.vertexShader='attribute vec2 aR;varying vec2 vR;varying vec3 vRW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vRW=(modelMatrix*vec4(position,1.)).xyz;');
    // aR: metres from the middle, half the width. Worn darker and smoother where tyres run, patched, cracked, dusty along the edge
    sh.fragmentShader='varying vec2 vR;varying vec3 vRW;float gWet=0.;\n'+GLSL_NOISE+'\n'+SURF_GLSL+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float d=distance(cameraPosition,vRW),nk=1.-smoothstep(${GFX.lite?'25.,90.':'70.,320.'},d);vec2 p=vRW.xz;float big=fb(p*.045),mid=fb(p*.31);vec3 c=vec3(1.);float rg=.9;${path?'int L=1;float sc=2.6;':'int L=0;float sc=2.1;'}
      if(nk>.01){vec3 a=sfC(p/sc,L),b=sfC(p.yx/(sc*2.9)+.3,L),n=sfN(p/sc,L);c=mix(vec3(1.),mix(a,b,.35),nk);normal=normalize(normal+(viewMatrix*vec4(n.x,0.,-n.y,0.)).xyz*nk*${path?'.6':'.48'});rg=mix(.9,n.z*1.04,nk);}
      c*=.74+.34*big+.18*mid;float e=vR.y-abs(vR.x);
      ${path?'':`float lane=abs(abs(vR.x)-vR.y*.5),tr=1.-smoothstep(.25,.75,abs(lane-.78));c*=1.-.13*tr*(.5+mid);rg-=.09*tr;c*=1.-.16*(1.-smoothstep(.1,.5,lane))*smoothstep(.35,.7,fb(p*.21+3.));
      vec2 pc=floor(p/vec2(5.3,7.1)+big*.6);float ph=h2(pc+.5);vec2 pf=fract(p/vec2(5.3,7.1)+big*.6);float pa=step(.86,ph)*step(.12,pf.x)*step(pf.x,.62+.3*fract(ph*7.))*step(.15,pf.y)*step(pf.y,.5+.4*fract(ph*13.));c*=1.-.24*pa;
      float ck=abs(fb(p*.55)-.5),wh=step(.5,fb(p*.05+7.))*(1.-smoothstep(25.,90.,d));c*=mix(1.,.45+.55*smoothstep(.0,.011,ck),wh*(1.-pa));
      vec2 mh=vec2(mod(p.x+p.y*.0,1.),0.);`}
      ${sett==='f'?`// slabs of slate, cut to different lengths, with narrow joints
      {vec2 q=vec2(.982*p.x-.19*p.y,.19*p.x+.982*p.y);float row=floor(q.y/.42),L=.5+.34*h2(vec2(row,3.)),u=q.x/L+h2(vec2(row,9.)),id=floor(u);vec2 e=vec2(min(fract(u),1.-fract(u))*L,min(fract(q.y/.42),1.-fract(q.y/.42))*.42);float g=max(fwidth(q.x),fwidth(q.y)),ff=1.-smoothstep(.06,.3,g),t=h2(vec2(id,row)),j=1.-smoothstep(.008,.014+g,min(e.x,e.y));
      c=mix(vec3(.96),c,.5)*(1.+(t-.5)*.30*ff)*mix(vec3(1.),vec3(.94,.97,1.04),step(.55,t)*ff);c*=1.-.45*j*ff;rg=mix(rg,.78+.14*t,ff);}`:sett?`// granite setts, laid by hand in arcs, each a little different
      {vec2 q=vec2(.944*p.x-.33*p.y,.33*p.x+.944*p.y);float u=fract(q.x/1.25)-.5,v=q.y+.34*(1.-4.*u*u),row=floor(v/.105),m=u*11.+.5*mod(row,2.)+(h2(vec2(row,floor(q.x/1.25)))-.5)*.3;vec2 id=vec2(floor(m)+floor(q.x/1.25)*13.,row),f=vec2(fract(m)-.5,fract(v/.105)-.5),g=vec2(fwidth(q.x)*9.,fwidth(q.y)*9.5);float ff=1.-smoothstep(.25,.8,max(g.x,g.y)),t=h2(id+.5);vec2 fa=pow(abs(f)*2.,vec2(5.));float j=1.-smoothstep(.35,1.15,fa.x+fa.y);
      vec3 st=mix(vec3(.80,.80,.82),vec3(1.12,1.09,1.03),t);st=mix(st,vec3(1.08,.93,.82),step(.86,t));c=mix(vec3(.93),c,.45)*mix(vec3(.93),st*mix(.36,1.,j),ff);normal=normalize(normal+(viewMatrix*vec4(f.x*.55*ff*nk,0.,f.y*.55*ff*nk,0.)).xyz);rg=mix(rg,.62+.2*t,ff);}`:''}
      c=mix(c,vec3(1.35,1.27,1.12),(1.-smoothstep(.0,.9,e+mid*.5))*${sett?'.10':'.45'});diffuseColor.rgb*=c;float pd=smoothstep(.47,.38,fb(p*.13+11.)+(mid-.5)*.10-.05*smoothstep(1.4,.2,e));roughnessFactor=mix(clamp(rg,.2,1.),mix(.46+.3*(rg-.6),.07,pd),uWet);diffuseColor.rgb*=1.-uWet*(.22+.2*pd);gWet=uWet*(1.-min(1.,uSnow*1.3))*(.40+.52*pd)*(1.-smoothstep(60.,190.,d));if(uWet>.05)normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),uWet*(.3+.7*pd)));}`)
    // how much of a mirror a wet road is goes into the alpha, where the effects pass reads it, as it does for water
    .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-gWet;');};m.customProgramCacheKey=()=>key+'|road4'+(sett?sett==='f'?'f':'s':path?'p':'');return m;}
export class Roads{
  constructor(map){this.map=map;this.sets=new Map();this.curves=[];}
  // pts: [[x,z],…]; w: width; c: colour; o.lift: height above ground; o.minH: skip where the ground is lower (water)
  add(pts,w,c,o={}){
    const curve=new THREE.CatmullRomCurve3(pts.map(([x,z])=>new THREE.Vector3(x,0,z)),!!o.closed,'centripetal');
    const L=curve.getLength(),n=Math.max(2,Math.ceil(L/(o.step||2.4))),pos=[],idx=[],lift=o.lift??.16,minH=o.minH??-.3,m=this.map.id==='naya'?1:Math.max(1,Math.round(w/(COARSE?2.6:1.5)));
    const kc=c+(w<3.5?'|p':'');let set=this.sets.get(kc);if(!set){set={pos:[],idx:[],ar:[],path:w<3.5};this.sets.set(kc,set);}
    const base=set.pos.length/3,P=new THREE.Vector3(),T=new THREE.Vector3();let prev=false;
    for(let i=0;i<=n;i++){const u=i/n;curve.getPointAt(u,P);curve.getTangentAt(u,T);const nx=-T.z,nz=T.x;
      // enough points across that the ground cannot show through on a slope
      for(let k=0;k<=m;k++){const q=(k/m*2-1)*w/2,x=P.x+nx*q,z=P.z+nz*q;let y=meshH(this.map,x,z);if(m>1){const st=w/m,H=(a,b)=>meshH(this.map,x+nx*a+T.x*b,z+nz*a+T.z*b);let e=0;for(const [a,b] of [[st,0],[-st,0],[0,2.4],[0,-2.4],[st,2.4],[-st,2.4],[st,-2.4],[-st,-2.4]]){const f=H(a,b);for(const u of [.25,.5,.75])e=Math.max(e,H(a*u,b*u)-(y*(1-u)+f*u));}y+=Math.min(.5,e);}set.pos.push(x,y+lift,z);set.ar.push(q,w/2);}
      const ok=meshH(this.map,P.x,P.z)>minH;
      if(i>0&&ok&&prev)for(let k=0;k<m;k++){const a=base+(i-1)*(m+1)+k,b=a+m+1;set.idx.push(a,a+1,b,a+1,b+1,b);}prev=ok;}
    this.curves.push({curve,L,w});return curve;
  }
  // is there at least r metres between this point and the edge of every road wider than minW?
  clear(x,z,r,minW=3.5){if(this.hn!==this.curves.length){this.hn=this.curves.length;this.hash=new Map();const P=new THREE.Vector3();for(const {curve,L,w} of this.curves){const n=Math.ceil(L/2.5);for(let i=0;i<=n;i++){curve.getPointAt(i/n,P);const k=(P.x>>4)*4096+(P.z>>4);let a=this.hash.get(k);if(!a)this.hash.set(k,a=[]);a.push(P.x,P.z,w);}}}
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=this.hash.get(((x>>4)+i)*4096+(z>>4)+j);if(a)for(let k=0;k<a.length;k+=3)if(a[k+2]>=minW&&Math.hypot(a[k]-x,a[k+1]-z)<a[k+2]/2+r)return false;}return true;}
  // 4 m grid of where the asphalt is, for tyres
  grid(){const n=Math.ceil(this.map.size/4),g=new Uint8Array(n*n),P=new THREE.Vector3(),h=this.map.size/2;
    for(const {curve,L,w} of this.curves){const m=Math.ceil(L/2.5);for(let i=0;i<=m;i++){curve.getPointAt(i/m,P);const r=Math.ceil((w/2+1)/4);
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const x=Math.floor((P.x+h)/4)+a,z=Math.floor((P.z+h)/4)+b;if(x>=0&&z>=0&&x<n&&z<n&&Math.hypot((x+.5)*4-h-P.x,(z+.5)*4-h-P.z)<w/2+2.2)g[z*n+x]=w>3?2:1;}}}
    return (x,z)=>{const i=Math.floor((x+h)/4),j=Math.floor((z+h)/4);return i<0||j<0||i>=n||j>=n?0:g[j*n+i];};}
  // the height of the asphalt as it is drawn, for feet and tyres; -1e9 beside it
  top(){const H=new Map(),A=[],put=(k,i)=>{let l=H.get(k);if(!l)H.set(k,l=[]);l.push(i);};for(const s of this.sets.values()){const p=s.pos;for(let i=0;i<s.idx.length;i+=3){const a=s.idx[i]*3,b=s.idx[i+1]*3,c=s.idx[i+2]*3,ax=p[a],az=p[a+2],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2],d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-6)continue;const n=A.length;A.push((bz-cz)/d,(cx-bx)/d,(cz-az)/d,(ax-cx)/d,cx,cz,p[a+1],p[b+1],p[c+1]);
        for(let u=Math.floor(Math.min(ax,bx,cx)/3);u<=Math.floor(Math.max(ax,bx,cx)/3);u++)for(let v=Math.floor(Math.min(az,bz,cz)/3);v<=Math.floor(Math.max(az,bz,cz)/3);v++)put((u+4096)*8192+v+4096,n);}}
    const T=new Float32Array(A);for(const [k,l] of H)H.set(k,Int32Array.from(l));return (x,z)=>{const l=H.get((Math.floor(x/3)+4096)*8192+Math.floor(z/3)+4096);let y=-1e9;if(l)for(let q=0;q<l.length;q++){const i=l[q],dx=x-T[i+4],dz=z-T[i+5],u=T[i]*dx+T[i+1]*dz,v=T[i+2]*dx+T[i+3]*dz;if(u<-1e-4||v<-1e-4||u+v>1.0001)continue;const h=u*T[i+6]+v*T[i+7]+(1-u-v)*T[i+8];if(h>y)y=h;}return y;};}
  // wherever the ground would come up through a piece of road, that piece is lifted over it
  *lift(){const Q=[[.334,.333,.333],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.7,.15,.15],[.15,.7,.15],[.15,.15,.7],[.75,.25,0],[.25,.75,0],[0,.75,.25],[0,.25,.75],[.75,0,.25],[.25,0,.75]];for(const s of this.sets.values()){const p=s.pos;for(let r=0;r<3;r++){const up=new Map();for(let i=0;i<s.idx.length;i+=3){const a=s.idx[i]*3,b=s.idx[i+1]*3,c=s.idx[i+2]*3;let d=0;for(const [u,v,w] of Q)d=Math.max(d,meshH(this.map,p[a]*u+p[b]*v+p[c]*w,p[a+2]*u+p[b+2]*v+p[c+2]*w)+.03-(p[a+1]*u+p[b+1]*v+p[c+1]*w));if(d>0)for(const k of [a,b,c])up.set(k,Math.max(up.get(k)||0,d));if(i%1800===0)yield;}if(!up.size)break;for(const [k,d] of up)p[k+1]+=d;}}}
  build(scene){whole(this.lay(scene));}
  *lay(scene){yield* this.lift();yield;
    // under a paved square the road ends below the slabs: [x,z,radius,height]
    for(const [a,b,r,y] of this.under||[])for(const s of this.sets.values())for(let i=0;i<s.pos.length;i+=3)if(Math.hypot(s.pos[i]-a,s.pos[i+2]-b)<r)s.pos[i+1]=Math.min(s.pos[i+1],y);
    this.map.road=this.top();
    for(const [kc,s] of this.sets){if(!s.idx.length)continue;const c=s.path?kc.split('|')[0]:'#5d5b59',g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.pos,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(s.ar,2));g.setIndex(s.idx);g.computeVertexNormals();
      const m=new THREE.Mesh(g,asphalt(new THREE.MeshStandardMaterial({color:c,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),s.path,s.sett));m.receiveShadow=true;scene.add(m);yield;}
  }
}
// where the picture is taken from; set once per frame
export const EYE=new THREE.Vector3();
// a crowd of cars made of parts: close by in full, further off as a simple shape, and what is too far away or gone is not drawn at all
export function carSet(scene,list,parts){const two=parts.some(p=>p.far),A=GFX.lite?55:GFX.ultra?190:95,B=GFX.lite?330:GFX.ultra?1000:560,tmp={x:0,y:0,z:0,ry:0};
  const ms=parts.map(p=>{const m=inst(p.geo,p.mat||std('#ffffff',{...(p.o||{})}),list.map(()=>({x:0,y:-50,z:0})),!p.mat&&!p.flat);m.frustumCulled=false;for(let i=0;i<list.length;i++)m.setColorAt(i,C(p.colors[i%p.colors.length]));m.count=0;m.visible=false;scene.add(m);return {m,p,who:list.map((_,i)=>i),cs:p.colors.map(c=>C(c).clone())};});
  return ()=>{for(const q of ms){const {m,p,who,cs}=q;let n=0,cl=false;for(let i=0;i<list.length;i++){const v=list[i];if(v.off||v.x===undefined||p.on&&!p.on(i))continue;const d=Math.abs(v.x-EYE.x)+Math.abs(v.z-EYE.z)+Math.abs(v.y-EYE.y)*.6;if(d>B||two&&(p.far?d<A:d>=A))continue;
      tmp.x=v.x;tmp.y=v.y+p.y;tmp.z=v.z;tmp.ry=v.ry;setInst(m,n,tmp);if(who[n]!==i){who[n]=i;m.setColorAt(n,cs[i%cs.length]);cl=true;}n++;}
    m.count=n;m.visible=n>0;if(n)m.instanceMatrix.needsUpdate=true;if(cl)m.instanceColor.needsUpdate=true;}};}
// things that drive along curves (cars, buses, trams); one instanced mesh per part
export function traffic(scene,upd,map,curves,n,parts,o={}){
  const n0=o.people&&COARSE?Math.round(n*.66):n,X=own(41);n=o.people?Math.round(n*(GFX.lite?.66:GFX.ultra?1.8:1)):Math.round(n*(GFX.ultra?1.5:1));
  const list=[];for(let i=0;i<Math.max(n,n0);i++){const k=i%curves.length,cv=curves[k],D=i<n0?rnd:X,v={cv,u:D(),dir:D()<.5?1:-1,sp:(o.speed||9)*(.75+D()*.5),c:i,sd:D()<.5?1:-1};if(i<n)list.push(v);}
  // head and tail lights that come on at night
  if(o.night&&o.lights){const [len,w,y]=o.lights,hg=new THREE.BoxGeometry(w,.28,.12);hg.translate(0,0,len/2+.02);const tg=new THREE.BoxGeometry(w,.24,.12);tg.translate(0,0,-len/2-.02);
    const hm=std('#fff4d6',{emissive:0xfff0c8,emissiveIntensity:0}),tm=std('#a8261d',{emissive:0xff2a1a,emissiveIntensity:0});
    parts=[...parts,{geo:hg,y,colors:['#ffffff'],mat:hm},{geo:tg,y,colors:['#ffffff'],mat:tm}];o.night.push(k=>{hm.emissiveIntensity=k*2.2;tm.emissiveIntensity=k*1.6;});}
  const show=o.people?null:carSet(scene,list,parts),meshes=(o.people?parts:[]).map(p=>{const m=inst(p.geo,p.mat||std('#ffffff',{dry:!!o.people,...(p.o||{})}),list.map(()=>({x:0,y:-50,z:0})),!p.mat&&!p.flat);m.frustumCulled=false;list.forEach((v,i)=>m.setColorAt(i,C(p.colors[i%p.colors.length])));scene.add(m);return {m,p};});
  const P=new THREE.Vector3(),T=new THREE.Vector3(),tmp={x:0,y:0,z:0,ry:0,rx:0,order:'YXZ'};list.meshes=meshes;
  // people (o.people) remember where they are, can stop and turn to face someone (hold, face) and hop when bumped (hop)
  let fr=0;upd.push((t,dt0,pl)=>{fr++;list.forEach((v,i)=>{let dt=dt0;
      if(pl&&v.x!==undefined&&!v.off){if((fr+i)%4&&Math.hypot(v.x-pl.pos.x,v.z-pl.pos.z)>150){v.acc=(v.acc||0)+dt;return;}dt+=v.acc||0;v.acc=0;}
      if(v.off){for(const {m} of meshes){tmp.x=0;tmp.z=0;tmp.y=-90;tmp.ry=tmp.rx=0;setInst(m,i,tmp);}return;}
      if(!o.people&&o.red&&v.x!==undefined){// red lights, and the car in front
        const fx=Math.sin(v.ry),fz=Math.cos(v.ry);let g=o.red(t,v.x,v.z,fx,fz);for(const q of list){if(q===v||q.x===undefined||q.off)continue;const dx=q.x-v.x,dz=q.z-v.z;if(dx>16||dx<-16||dz>16||dz<-16)continue;const a=dx*fx+dz*fz;if(a>0&&a<16&&Math.abs(dx*fz-dz*fx)<1.5&&Math.sin(q.ry)*fx+Math.cos(q.ry)*fz>.3)g=Math.min(g,a-6.4);}
        const w=g>12?1:Math.max(0,g/12);v.q=(v.q??1)+(w-(v.q??1))*Math.min(1,dt*(w<(v.q??1)?5:1.1));if(g<.4)v.q=Math.min(v.q,Math.max(0,g/2));}
      if(!o.people&&pl&&v.x!==undefined){ // drivers brake for whoever stands in the road, and lose patience after a while
        const dx=pl.pos.x-v.x,dz=pl.pos.z-v.z,fx=Math.sin(v.ry),fz=Math.cos(v.ry),a=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx),stop=a>0&&a<(o.stop||10)&&l<2.6&&Math.abs(pl.pos.y-v.y)<4;
        v.k=(v.k??1)+((stop?0:1)-(v.k??1))*Math.min(1,dt*(stop?6:1.5));if(stop){v.wait=(v.wait||0)+dt;if(v.wait>1.6){v.wait=-2.5;o.honk&&o.honk(v);}}else v.wait=0;}
      if(v.hold>0)v.hold-=dt;else{v.u+=v.dir*v.sp*(v.k??1)*(v.q??1)*dt/v.cv.L;const ua=v.cv.sp?v.cv.sp.ua:0,ub=v.cv.sp?v.cv.sp.ub:1;if(v.u>ub||v.u<ua){if(v.cv.closed)v.u=(v.u+1)%1;else{v.dir*=-1;v.u=Math.min(ub,Math.max(ua,v.u));}}}
      const u2=Math.min(1,v.u+.002),u1=u2-.002;v.cv.curve.getPointAt(u2,T);v.cv.curve.getPointAt(u1,P);T.sub(P).normalize();const side=o.lat!=null?v.sd:(o.side??1)*v.dir,lat=(o.lat!=null?v.cv.w/2+o.lat:v.cv.w*(o.lane||.22))*side;
      if(v.ox||v.oz){const e=Math.exp(-dt*(o.people?.55:.8));v.ox*=e;v.oz*=e;if(Math.abs(v.ox)+Math.abs(v.oz)<.02)v.ox=v.oz=0;}
      // people go round walls, poles and water (walls.js) and turn back where there is no way
      let lt=lat,ld=0;if(v.way){const W=v.way,f=Math.min(W.n-.001,Math.max(0,v.u*W.n)),i0=f|0;if(W.stop[Math.round(f)]&&!(v.hold>0)){v.dir*=-1;v.u=Math.min(1,Math.max(0,v.u+v.dir*1.5/W.n));}ld=W.pl[i0+1]-W.pl[i0];lt=W.pl[i0]+ld*(f-i0);}
      const x=P.x-T.z*lt+(v.ox||0),z=P.z+T.x*lt+(v.oz||0),gy0=Math.max(v.cv.yf?v.cv.yf(x,z):o.people?meshH(map,x,z):Math.max(.3,meshH(map,x,z)),map.road?map.road(x,z):-1e9);let gy=gy0;if(o.people&&pl&&Math.abs(x-pl.pos.x)<70&&Math.abs(z-pl.pos.z)<70)for(const q of pl.plat){const h=pl.platY(q,x,z);if(h!==null&&h>gy&&h<gy0+1.4)gy=h;}let ry=ld?Math.atan2((T.x-T.z*ld)*v.dir,(T.z+T.x*ld)*v.dir):Math.atan2(T.x*v.dir,T.z*v.dir),hop=0;
      if(o.people){v.x=x;v.z=z;v.y=gy;const want=v.hold>0?v.face:ry;if(v.ry===undefined)v.ry=want;let d=want-v.ry;d-=Math.round(d/6.2832)*6.2832;v.ry+=d*Math.min(1,dt*9);ry=v.ry;
        if(v.hop>0){v.hop=Math.max(0,v.hop-dt);hop=Math.sin(v.hop/.45*Math.PI)*.32;}}else{v.x=x;v.z=z;v.y=gy;v.ry=ry;}
      if(o.people){const go=v.hold>0?0:1;v.mv=(v.mv??1)+(go-(v.mv??1))*Math.min(1,dt*7);v.ph=(v.ph??i*1.7)+dt*v.sp*4.4*go;}
      const rain=SEASON.wet.value>.35&&SEASON.snow.value<.9;
      for(const {m,p} of meshes){tmp.x=x;tmp.z=z;tmp.y=gy+p.y+hop;tmp.ry=ry;tmp.rx=0;
        if(p.on&&!p.on(i)||p.rain&&!rain)tmp.y=-90;else if(p.sw){const w=Math.sin(v.ph+(p.sw<0?Math.PI:0))*v.mv;tmp.rx=w*Math.abs(p.sw);if(p.up&&rain&&p.up(i))tmp.rx=-1.9;else if(p.wave&&v.hold>0&&!(v.jt>0))tmp.rx=-2.7+Math.sin(t*11)*.25;tmp.y+=Math.abs(Math.cos(v.ph))*.03*v.mv;}else if(o.people)tmp.y+=Math.abs(Math.cos(v.ph))*.03*v.mv;
        setInst(m,i,tmp);}});
    for(const {m} of meshes)m.instanceMatrix.needsUpdate=true;if(show)show();});
  return list;
}

/* ---------- trees ---------- */
// kinds: round, pine, tall (poplar), palm-ish bushes are just low rounds
export const trees=(...a)=>whole(planting(...a));
export function* planting(scene,map,n,pickFn,extra=[]){
  const pines=[],round=[],tall=[],trunks=[],rec=[];let gone=0;const TN=(c,x,z)=>leafTint(c||'#5f8f45',.86+.3*hash(x,z));
  const put=(x,z,h,r)=>{const s=(r.fixed?1:(.8+rnd()))*(r.s||1);
    if(!r.fixed&&map.skip&&map.skip(x,z)){gone++;return;}
    const c=TN(r.c,x,z);if(r.pine)pines.push({x,y:h+s*2.2,z,s,c});else if(r.tall)tall.push({x,y:h+s*3.2,z,s,sy:s*1.1,c});else round.push({x,y:h+s*2.6+(r.up||0),z,s,sy:s*(r.squash||1),c});
    rec.push({x,z,h,s,t:r.pine?0:r.tall?1:2,i:(r.pine?pines:r.tall?tall:round).length-1,k:trunks.length});
    // up: a street tree, pruned so that one can walk under it
    const k=s+(r.up||0)/2.3;trunks.push({x,y:h-s*.1+k*.9,z,s,sy:k});};
  for(let k=0;k<n*6&&pines.length+round.length+tall.length+gone<n;k++){
    const x=(rnd()-.5)*map.size*.96,z=(rnd()-.5)*map.size*.96,h=map.height(x,z);
    const sl=Math.hypot(map.height(x+3,z)-h,map.height(x,z+3)-h)/3;
    const r=pickFn(x,z,h,sl);if(r)put(x,z,h,r);if(k%64===0)yield;
  }
  for(const e of extra)put(e.x,e.z,e.y??map.height(e.x,e.z),e);
  yield;const far=(g,m,l)=>l.length?tiles(scene,g,m,l,map.size,Math.max(5,Math.round(map.size/540)),GFX.ultra):null,[fp,ft,fr]=farShapes(),fm=()=>leafMaterial(.2),mp=far(fp,fm(),pines),mr=far(fr,fm(),round),mt=far(ft,fm(),tall),mk=far(new THREE.CylinderGeometry(.12,.25,2.3,GFX.lite?4:5,1,true).translate(0,.25,0),std('#6a5a4c',{surf:-1}),trunks);
  yield;const NEAR=GFX.lite?44:GFX.ultra?700:170,near=(g,m)=>{const q=inst(g,m,Array.from({length:NEAR},()=>({x:0,y:-999,z:0,c:'#ffffff'})));q.frustumCulled=false;scene.add(q);return q;};
  const [gp,gt,gr]=treeShapes(),g=new Grove(rec,[[mp,pines],[mt,tall],[mr,round]],[mk,trunks]);g.near2([near(gp,leafMaterial(.2)),near(gt,leafMaterial(.2)),near(gr,leafMaterial(.2))],near(trunkShape(),barkMat()),NEAR);return g;
}
// far away a dozen large cards do
function farShapes(){const q=GFX.lite?.7:GFX.ultra?2:1;return [crown('spruce',Math.round(34*q),3),crown('tall',Math.round(22*q),4),crown('round',Math.round(26*q),5)];}
let shapes=null;
function treeShapes(){return shapes??=[crown('spruce',GFX.lite?42:GFX.ultra?98:70,3),crown('tall',GFX.lite?34:GFX.ultra?120:72,4),crown('round',GFX.lite?40:GFX.ultra?150:88,5)];}
// one good tree for places that plant their own: crown and trunk as instanced copies
export function plant(scene,list){const t=treeShapes();scene.add(inst(t[2],leafMaterial(.2),list.map(o=>({...o,c:leafTint(o.c||'#5f8f45')}))),inst(trunk(),barkMat(),list.map(o=>({x:o.x,y:o.y-o.s*1.8,z:o.z,s:o.s,ry:o.x,c:'#8a7462'}))));}
const barkMat=()=>std('#a08a78',{flatShading:false,surf:LAYER.bark,span:.9,grain:1,bump:1.6});
export const crownGeo=()=>treeShapes()[2];
function trunkShape(){return trunk(GFX.lite?6:9);}
// trees that can be knocked over; they lie for a while and then grow back
export class Grove{
  constructor(rec,crowns,trunk){this.rec=rec;this.crowns=crowns;this.trunk=trunk;this.hash=new Map();this.live=[];
    for(const r of rec){const k=(r.x>>4)*4096+(r.z>>4);let a=this.hash.get(k);if(!a)this.hash.set(k,a=[]);a.push(r);}
    this.M=new THREE.Matrix4();this.Q=new THREE.Quaternion();this.Y=new THREE.Quaternion();this.P=new THREE.Vector3();this.S=new THREE.Vector3();this.A=new THREE.Vector3();}
  // near2: the detailed set that follows the camera; everything else stays a simple shape without a shadow
  near2(crowns,trunk,n){this.N={crowns,trunk,n,free:Array.from({length:n},(_,i)=>i),on:new Map(),t:0};for(const r of this.rec)r.slot=-1;}
  set(m,i,r,o,k,big){if(!m)return;this.Q.setFromAxisAngle(this.A.set(r.ax||0,0,r.az||0),r.a||0);if(!r.a){this.Q.identity();}this.Y.setFromAxisAngle(this.A.set(0,1,0),(r.x*7.3+r.z*3.1)%6.283);this.P.set(0,(o.y-r.h)*k,0).applyQuaternion(this.Q);this.P.x+=r.x;this.P.y+=r.h;this.P.z+=r.z;this.S.set((o.sx||o.s)*k,(o.sy||o.s)*k,(o.sz||o.s)*k);if(big===0)this.S.set(0,0,0);this.M.compose(this.P,this.Q.multiply(this.Y),this.S);m.setMatrixAt(i,this.M);m.instanceMatrix.needsUpdate=true;}
  show(r,k=1){const c=this.crowns[r.t],l=c[1][r.i],t=this.trunk[1][r.k],s=r.slot;this.set(c[0],r.i,r,l,k,s<0?1:0);this.set(this.trunk[0],r.k,r,t,k,s<0?1:0);if(s>=0){const N=this.N;N.crowns.forEach((m,q)=>{if(q!==r.t){this.M.makeScale(0,0,0);m.setMatrixAt(s,this.M);m.instanceMatrix.needsUpdate=true;}});this.set(N.crowns[r.t],s,r,l,k,1);this.set(N.trunk,s,r,t,k,1);}}
  lod(x,z){const N=this.N;if(!N)return;const D=[];for(let R=64;R<=(GFX.ultra?448:192);R+=64){D.length=0;const a=x-R>>4,b=x+R>>4,c=z-R>>4,d=z+R>>4;for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=this.hash.get(i*4096+j);if(l)for(const q of l){const e=(q.x-x)**2+(q.z-z)**2;if(e<R*R){q.e=e;D.push(q);}}}if(D.length>=N.n)break;}
    D.sort((a,b)=>a.e-b.e);const want=new Set(D.slice(0,N.n));for(const [r,s] of [...N.on])if(!want.has(r)){N.on.delete(r);N.free.push(s);r.slot=-1;this.show(r);}
    const C=new THREE.Color();for(const r of want)if(r.slot<0){const s=N.free.pop();if(s===undefined)break;r.slot=s;N.on.set(r,s);C.set(this.crowns[r.t][1][r.i].c||'#ffffff');N.crowns[r.t].setColorAt(s,C);N.crowns[r.t].instanceColor.needsUpdate=true;this.show(r);}}
  near(x,z,r,f){const a=x-r>>4,b=x+r>>4,c=z-r>>4,d=z+r>>4;for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=this.hash.get(i*4096+j);if(l)for(const q of l)if(!q.down&&(q.x-x)**2+(q.z-z)**2<r*r)f(q);}}
  fell(r,dx,dz){if(r.down)return;const l=Math.hypot(dx,dz)||1;r.down=1;r.a=0;r.va=.6;r.ax=dz/l;r.az=-dx/l;r.age=0;this.live.push(r);}
  pose(r,k){this.show(r,k);}
  remove(r){r.down=1;r.gone=1;const i=this.live.indexOf(r);if(i>=0)this.live.splice(i,1);r.a=0;this.show(r,.0001);}
  follow(p){if(this.N&&(this.lx===undefined||Math.hypot(p.x-this.lx,p.z-this.lz)>7)){this.lx=p.x;this.lz=p.z;this.lod(p.x,p.z);}}
  update(dt){
    for(let i=this.live.length-1;i>=0;i--){const r=this.live[i];r.age+=dt;
      if(r.age<22){if(r.a<1.5||r.va>0){r.va+=Math.sin(r.a+.12)*7*dt;r.a+=r.va*dt;if(r.a>1.5){r.a=1.5;r.va=r.va>.8?-r.va*.22:0;}this.pose(r,1);}}
      else{r.a=0;const k=Math.min(1,(r.age-22)/3);this.pose(r,Math.max(.02,k*k*(3-2*k)));if(k>=1){r.down=0;this.live.splice(i,1);}}}}
}

/* ---------- clouds ---------- */
// Every cloud is a heap of soft puffs that always face the eye, lit from the sun's side, flat underneath.
let cloudTex=null;
function puffTex(){if(cloudTex)return cloudTex;const N=128,c=document.createElement('canvas');c.width=c.height=N*2;const g=c.getContext('2d'),im=g.createImageData(N*2,N*2);
  for(let q=0;q<4;q++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/N*2-1,v=(y+.5)/N*2-1,r=Math.hypot(u,v),n=fbm(u*2.6+q*17,v*2.6+q*9,5),f=fbm(u*6+q*31,v*6-q*7,3),a=ss(0,.62,(1-r)*1.15+(n-.52)*1.25+(f-.5)*.3)*ss(1,.8,r),i=(((q>>1)*N+y)*N*2+(q&1)*N+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=Math.max(0,Math.min(255,(n*.7+f*.3)*255));im.data[i+3]=a*255;}
  g.putImageData(im,0,0);cloudTex=new THREE.CanvasTexture(c);cloudTex.premultiplyAlpha=false;return cloudTex;}
const cloudMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:puffTex()},uSun:{value:new THREE.Vector3(0,1,0)},uLit:{value:new THREE.Color(1,1,1)},uShade:{value:new THREE.Color('#9fb0c6')},uHor:{value:new THREE.Color('#dfe6ea')},uA:{value:1}},
  vertexShader:`attribute vec3 aD;attribute vec4 aS;uniform vec3 uSun;varying vec2 vU,vQ;varying vec3 vN,vL,vP;varying float vH;
  void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float sc=length(modelMatrix[0].xyz),c=cos(aS.y),s=sin(aS.y);vec2 q=uv-.5;vU=uv*.5+vec2(mod(aS.z,2.),floor(aS.z/2.))*.5;vQ=mat2(c,s,-s,c)*q;mv.xy+=vQ*aS.x*sc;vH=aS.w;
  vN=(viewMatrix*modelMatrix*vec4(aD,0.)).xyz;vL=(viewMatrix*vec4(uSun,0.)).xyz;vP=mv.xyz;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 uLit,uShade,uHor;uniform float uA;varying vec2 vU,vQ;varying vec3 vN,vL,vP;varying float vH;
  void main(){vec4 t=texture2D(map,vU);float D=length(vP),a=t.a*uA*smoothstep(10.,90.,D);if(a<.004)discard;
  vec3 n=normalize(vec3(vQ*2.,.55)),L=normalize(vL);float d=.5+.5*dot(normalize(n*.7+normalize(vN)),L),k=smoothstep(.2,.92,d*.6+vH*.42+(t.r-.5)*.5);
  vec3 c=mix(uShade,uLit,k);c+=uLit*pow(max(0.,dot(normalize(vP),L)),12.)*(1.-t.a)*.5;gl_FragColor=vec4(mix(c,uHor,smoothstep(700.,3400.,D)*.75),a);}`});
function puff(g,mat,s,n,flat=.6,tower=0){const pos=[],uv=[],dir=[],at=[],ix=[];const L=[];for(let k=0;k<n;k++){const e=1-Math.abs((k+.5)/n*2-1);L.push([(k-(n-1)/2)*7.5*s+(rnd()-.5)*3*s,(5+rnd()*4+e*5)*s,(rnd()-.5)*9*s]);}
  for(let k=0;k<tower;k++)L.push([(rnd()-.5)*n*3*s,(6+rnd()*4)*s,(rnd()-.5)*5*s,(7+k*6+rnd()*3)*s]);const top=Math.max(...L.map(l=>l[1]*1.1*flat/.6+(l[3]||0))),Q=[];
  const X=own(97),m0=COARSE?5:9,many=GFX.lite?5:GFX.ultra?16:9;for(const [x,r,z,y0=0] of L)for(let i=0;i<Math.max(m0,many);i++){const D=i<m0?rnd:X,a=D()*6.2832,e=Math.asin(D()),q=r*(.35+D()*.6),y=y0+Math.sin(e)*q*flat/.6*1.1,z2=r*(1.25+D()*.75)*(y<r*.25?.9:1);Q.push([x+Math.cos(a)*Math.cos(e)*q*1.15,y,z+Math.sin(a)*Math.cos(e)*q,z2,(D()-.5)*1.4,D()*4|0,i<many]);}
  const w=n*4.5*s+8*s;Q.filter(o=>o[6]).forEach(([x,y,z,r,rot,cell],i)=>{const h=Math.min(1,y/top),d=[x/w,y/top*1.5-.55,z/(12*s)],l=Math.hypot(...d)||1;for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){pos.push(x,y+r*.18,z);uv.push(u,v);dir.push(d[0]/l,d[1]/l,d[2]/l);at.push(r,rot,cell,h);}const b=i*4;ix.push(b,b+1,b+2,b,b+2,b+3);});
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.setAttribute('aD',new THREE.Float32BufferAttribute(dir,3));q.setAttribute('aS',new THREE.Float32BufferAttribute(at,4));q.setIndex(ix);q.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,top/2,0),w+30*s);const m=new THREE.Mesh(q,mat);m.renderOrder=1;g.add(m);}
const LIT=new THREE.Color();
export function clouds(scene,upd,size,thermals=[],bands=[]){
  const mat=cloudMat(),list=[];
  // banks of cloud that sit on the high ridges
  const bank=[];for(const [cx,cz,y,R,n] of bands)for(let i=0;i<n;i++){const g=new THREE.Group(),s=1.6+rnd()*1.4;puff(g,mat,s,4+rnd()*4|0,.5);g.position.set(cx+(rnd()-.5)*R,y+rnd()*40,cz+(rnd()-.5)*R*.35);g.rotation.y=rnd()*.6-.3;scene.add(g);bank.push({g,x:g.position.x,p:rnd()*6});}
  for(let i=0;i<26;i++){const g=new THREE.Group(),s=.8+rnd()*1.6;puff(g,mat,s*1.2,4+rnd()*5|0,.45+rnd()*.25,rnd()<.4?2:0);
    g.position.set((rnd()-.5)*size*1.3,230+rnd()*150,(rnd()-.5)*size*1.3);scene.add(g);list.push(g);}
  // cumulus that sit on top of the thermals, downwind like the rising air, and grow with the sun
  const cu=thermals.map(th=>{const g=new THREE.Group(),s=1.2+rnd()*.7;puff(g,mat,s*1.25,5+rnd()*3|0,.7,COARSE?2:4);scene.add(g);return {g,th,top:250+rnd()*70};});
  let upCu=false;const L=size*.7;for(const g of [...list,...bank.map(b=>b.g)])g.visible=false;
  upd.push((t,dt,pl,env)=>{const up=!!pl&&pl.mode==='fly';upCu=up;
    list.forEach((g,i)=>{const k=.6+(i%3)*.25;g.position.x+=WIND.x*WIND.speed*dt*k;g.position.z+=WIND.z*WIND.speed*dt*k;
      if(g.position.x>L)g.position.x=-L;if(g.position.x<-L)g.position.x=L;if(g.position.z>L)g.position.z=-L;if(g.position.z<-L)g.position.z=L;});
    const sun=env?env.sun:1;
    cu.forEach(c=>{const up=c.top,s=.15+sun*.95;c.g.position.set(c.th.x+WIND.x*WIND.speed*up*.12,c.th.y+up,c.th.z+WIND.z*WIND.speed*up*.12);c.g.scale.setScalar(s);c.g.visible=upCu&&s>.2;});
    bank.forEach(b=>{b.g.position.x=b.x+Math.sin(t*.01+b.p)*30;});
    if(env){const U=mat.uniforms;U.uSun.value.copy(env.dir||U.uSun.value);U.uLit.value.copy(env.light).multiply(LIT.set('#fffdf8')).lerp(LIT.set('#66739a'),env.night*.92);U.uShade.value.copy(env.light).multiply(LIT.set('#c0ccdd')).lerp(env.hor,.3).lerp(LIT.set('#35406a'),env.night*.92);U.uHor.value.copy(env.hor);U.uA.value=.97-env.night*.42;}
  });
}
export function stars(scene,night){
  const sp=new Float32Array(2600*3);for(let i=0;i<2600;i++){const u=rnd()*Math.PI*2,v=Math.acos(rnd()*.95);sp.set([Math.sin(v)*Math.cos(u)*2800,Math.cos(v)*2800,Math.sin(v)*Math.sin(u)*2800],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(sp,3));
  // most of them faint, a few bright, some warm and some blue, and none in the haze above the horizon
  const p=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},s:{value:1}},
    vertexShader:`uniform float s;varying vec3 vC;float h(float n){return fract(sin(n)*43758.5453);}void main(){float i=float(gl_VertexID),a=h(i*1.31+.7),m=pow(a,7.);vC=mix(vec3(1.,.82,.66),vec3(.72,.84,1.),h(i*2.17+3.1))*(.16+.26*a+1.1*m)*smoothstep(.03,.3,normalize(position).y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(1.35+2.*m)*s;}`,
    fragmentShader:`uniform float k;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*k*smoothstep(.5,.12,d),1.);}`}));scene.add(p);const V=new THREE.Vector2();p.onBeforeRender=r=>{r.getDrawingBufferSize(V);p.material.uniforms.s.value=Math.max(1,V.y/900);};
  night.push(k=>{p.material.uniforms.k.value=k;p.visible=k>.02;});return p;
}

/* ---------- houses ---------- */
export {houses,housing,tiled,hipGeo,hipRoof} from './house.js?v=24';

/* ---------- small things ---------- */
// a line of little flags that flutter in the wind
export function bunting(scene,upd,a,b,sag,colors){
  const n=Math.max(6,Math.round(a.distanceTo(b)/1.2)),pts=[];
  for(let i=0;i<=n;i++){const t=i/n,p=a.clone().lerp(b,t);p.y-=Math.sin(Math.PI*t)*sag;pts.push(p);}
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x4a4a4a})));
  const ry=Math.atan2(b.x-a.x,b.z-a.z)+Math.PI/2,face=new THREE.Vector2(Math.sin(ry),Math.cos(ry));
  const flags=pts.slice(1,-1).map((p,i)=>({x:p.x,y:p.y,z:p.z,ry,order:'YXZ',c:colors[i%colors.length]}));
  const g=new THREE.PlaneGeometry(.8,.9);g.translate(0,-.45,0);
  const m=inst(g,new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:1}),flags,false);scene.add(m);
  upd.push(t=>{const push=(face.x*WIND.x+face.y*WIND.z)*Math.min(1.2,WIND.speed*.16);flags.forEach((f,i)=>{f.rx=push+Math.sin(t*7+i*1.3)*.12*WIND.speed*.15;setInst(m,i,f);});m.instanceMatrix.needsUpdate=true;});
  return m;
}
let pf=null;const softDot=()=>{if(pf)return pf;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(255,255,255,.85)');q.addColorStop(.5,'rgba(255,255,255,.32)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return pf=new THREE.CanvasTexture(c);};
// chimney smoke drifting with the wind
export function smoke(scene,upd,sources){
  const N=sources.length*22,pos=new Float32Array(N*3),age=new Float32Array(N);
  for(let i=0;i<N;i++)age[i]=Math.random()*6;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({map:softDot(),color:0xe9e6e0,size:3.4,transparent:true,opacity:.42,depthWrite:false}));p.frustumCulled=false;scene.add(p);
  upd.push((t,dt)=>{for(let i=0;i<N;i++){const s=sources[i%sources.length];age[i]+=dt;if(age[i]>6)age[i]=0;const a=age[i];
    pos[i*3]=s[0]+WIND.x*WIND.speed*a*.9+Math.sin(i+a)*.4;pos[i*3+1]=s[1]+a*1.6;pos[i*3+2]=s[2]+WIND.z*WIND.speed*a*.9+Math.cos(i+a)*.4;}
    g.attributes.position.needsUpdate=true;});
}
// grazing animals that wander inside a radius; o.bells: positions are reported for the cowbell sound
export function herd(scene,upd,map,centres,n,colors,o={}){
  const list=[];for(let i=0;i<n;i++){const c=centres[i%centres.length],a=rnd()*6.28,r=rnd()*c[2];list.push({cx:c[0],cz:c[1],R:c[2],x:c[0]+Math.cos(a)*r,z:c[1]+Math.sin(a)*r,ry:rnd()*6.28,v:0,c:colors[i%colors.length]});}
  const sc=o.scale||1,bg=new THREE.BoxGeometry(1.1*sc,1*sc,2.1*sc),hg=new THREE.BoxGeometry(.6*sc,.6*sc,.7*sc);
  const body=inst(bg,std('#ffffff',{dry:true}),list.map(o=>({...o,y:0}))),head=inst(hg,std('#ffffff',{dry:true}),list.map(o=>({...o,y:0,c:o.c==='#f4f2ec'&&o.patch?o.patch:o.c})));
  const legs=inst(new THREE.BoxGeometry(.9*sc,.7*sc,1.7*sc),std('#3b3330'),list.map(()=>({x:0,y:0,z:0})),false);
  scene.add(body,head,legs);const T={x:0,y:0,z:0,ry:0};
  if(o.bells)o.bells.push(list);if(o.herds)o.herds.push({list,scale:sc});
  upd.push((t,dt,pl)=>{list.forEach((a,i)=>{
      if(a.off){T.x=0;T.z=0;T.y=-90;T.ry=0;setInst(body,i,T);setInst(legs,i,T);setInst(head,i,T);return;}
      if(pl&&pl.veh&&!pl.veh.k.animal){const dx=a.x-pl.pos.x,dz=a.z-pl.pos.z,d=Math.hypot(dx,dz);if(d<13&&pl.speed>3){a.ry=Math.atan2(dx,dz);a.run=1.6;}}
      if(a.run>0){a.run-=dt;a.v=a.run>0?4.6:0;}
      if(Math.random()<.004)a.v=a.v?0:.6+Math.random()*.6;if(Math.random()<.01)a.ry+=(Math.random()-.5);
      if(Math.hypot(a.x-a.cx,a.z-a.cz)>a.R)a.ry=Math.atan2(a.cx-a.x,a.cz-a.z);
      a.x+=Math.sin(a.ry)*a.v*dt;a.z+=Math.cos(a.ry)*a.v*dt;const h=map.height(a.x,a.z);a.y=h;
      T.x=a.x;T.y=h+.95*sc+.1;T.z=a.z;T.ry=a.ry;setInst(body,i,T);T.y=h+.3*sc;setInst(legs,i,T);
      T.x=a.x+Math.sin(a.ry)*1.25*sc;T.z=a.z+Math.cos(a.ry)*1.25*sc;T.y=h+(1.15+(a.v?0:-.35+Math.sin(t+i)*.1))*sc;setInst(head,i,T);});
    body.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=true;});
}
// birds: circling over thermals (they show where the rising air is), plus flocks in V formation crossing the map
export function birds(scene,upd,thermals,o={}){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,.4,-1.1,.15,-.2,0,0,-.1, 0,0,.4,1.1,.15,-.2,0,0,-.1]),3));g.computeVertexNormals();
  const list=[];thermals.forEach(th=>{for(let i=0;i<(o.per||4);i++)list.push({th,p:rnd()*6.28,r:8+rnd()*16,h:30+rnd()*80,s:.3+rnd()*.25,big:i===0&&o.raptors?2.4:1});});
  const flocks=[];for(let f=0;f<(o.flocks||3);f++){const a=rnd()*6.28,n=7+(rnd()*6|0);flocks.push({a,y:90+rnd()*90,off:rnd()*2600,sp:12+rnd()*5,n,lat:(rnd()-.5)*1400});}
  const total=list.length+flocks.reduce((s,f)=>s+f.n,0);
  const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:o.color||0x2a2c33,side:THREE.DoubleSide}),total);m.frustumCulled=false;scene.add(m);
  const T={x:0,y:0,z:0,ry:0,rz:.3,sy:1,sx:1,sz:1};
  upd.push((t,dt,pl,env)=>{const sun=env?env.sun:1;let k=0;
    for(const o2 of list){const a=t*o2.s+o2.p,base=o2.th.y;T.x=o2.th.x+Math.cos(a)*o2.r;T.y=base+o2.h+Math.sin(t*.3+k)*4+sun*20;T.z=o2.th.z+Math.sin(a)*o2.r;
      T.ry=-a;T.rz=.3;T.sx=(.8+Math.abs(Math.sin(t*(o2.big>1?1.5:6)+k))*.4)*o2.big;T.sy=T.sz=o2.big;setInst(m,k++,T);}
    for(const f of flocks){const ca=Math.cos(f.a),sa=Math.sin(f.a),d=((t*f.sp+f.off)%2800)-1400;
      for(let i=0;i<f.n;i++){const row=Math.ceil(i/2),side=i%2?1:-1;const back=row*2.4,lat=row*2.2*side;
        T.x=ca*(d-back)-sa*(f.lat+lat);T.z=sa*(d-back)+ca*(f.lat+lat);T.y=f.y+Math.sin(t*.7+i)*.6;T.ry=Math.atan2(ca,sa);T.rz=0;T.sx=.9+Math.abs(Math.sin(t*5+i*.7))*.5;T.sy=T.sz=1.1;setInst(m,k++,T);}}
    m.instanceMatrix.needsUpdate=true;});
}
// a canoe-like hull (doonga, rowing boat); length along z
export function hullGeo(L=4.4,W=1.1,H=.55){
  const n=10,pos=[],idx=[];
  for(let i=0;i<=n;i++){const t=i/n,z=(t-.5)*L,w=W/2*Math.pow(Math.sin(Math.PI*t),.55)+.02,lift=Math.pow(Math.abs(t-.5)*2,3)*H*.6;
    pos.push(-w,H+lift,z, w,H+lift,z, w*.45,0,z, -w*.45,0,z);}
  for(let i=0;i<n;i++){const a=i*4,b=a+4;
    idx.push(a,b,a+3,b,b+3,a+3, a+1,a+2,b+1,b+1,a+2,b+2, a+3,b+3,a+2,b+3,b+2,a+2, a,a+1,b,b,a+1,b+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}

/* ---------- atmosphere ---------- */
export {ranges,mist} from './nature.js?v=24';

// boulders and scree
export function boulders(scene,map,spots,color='#8d8780'){
  const list=[];for(const [cx,cz,R,n] of spots)for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,s=.4+rnd()*rnd()*2.6;(map.rocks??=[]).push([x,z,s*.8]);list.push({x,y:map.height(x,z)+s*.3,z,s,sy:s*.7,rx:rnd()*3,ry:rnd()*3,c:pick(['#8d8780','#9b958c','#7d776f','#a7a199'])});}
  scene.add(inst(new THREE.DodecahedronGeometry(1,0),std('#ffffff'),list));
}

// merge simple geometries (each with its own matrix) into one non-indexed geometry
export function merge(parts){const pos=[],nor=[];const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for(const [g0,x,y,z,rx,ry,rz,sx=1,sy=1,sz=1] of parts){const g=g0.index?g0.toNonIndexed():g0.clone();m.compose(new THREE.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));g.applyMatrix4(m);g.computeVertexNormals();
    pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));out.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return out;}
// banana plants: a short trunk and a crown of long drooping leaves
export function bananas(scene,map,spots,cut){
  const parts=[[new THREE.CylinderGeometry(.16,.22,2.4,5),0,1.2,0,0,0,0]];
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.3,L=2+(i%3)*.45,up=.75+(i%2)*.55,g=new THREE.PlaneGeometry(1,1,2,5),p=g.attributes.position;
    for(let k=0;k<p.count;k++){const t=p.getY(k)+.5,s=p.getX(k)*2,w=.46*Math.pow(Math.sin(Math.PI*Math.min(1,t*.86+.1)),.7);p.setXYZ(k,s*w,up*t*1.9-1.75*t*t-Math.abs(s)*w*.35,t*L);}parts.push([g,Math.sin(a)*.1,2.35,Math.cos(a)*.1,0,a,0]);}
  const list=spots.map(([x,z])=>({x,y:map.height(x,z)-.1,z,ry:rnd()*6,s:.8+rnd()*.6,c:pick(['#6fae3c','#7fbf45','#5f9f38'])}));
  const m=inst(merge(parts),sway(std('#ffffff',{side:THREE.DoubleSide}),.3),list);scene.add(m);
  if(cut)cut.push((x,z)=>list.forEach((o,i)=>{if(o.s>0&&Math.abs(o.x-x)<1.7&&Math.abs(o.z-z)<1.7){o.s=0;o.y=-90;setInst(m,i,{...o,s:1e-4});m.instanceMatrix.needsUpdate=true;}}));
}

// street lamps: dark poles by day, warm glows at night
let glowTex=null;
export function glow(){
  if(!glowTex){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,240,210,1)');gr.addColorStop(.18,'rgba(255,205,140,.75)');gr.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);glowTex=new THREE.CanvasTexture(c);}
  return glowTex;}
export function lamps(scene,night,curves,map,every=22){
  glow();
  const pts=[],poles=[],P=new THREE.Vector3(),Q=new THREE.Vector3();
  for(const cv of curves){const n=Math.floor(cv.L/every);for(let i=0;i<=n;i++){const u=i/Math.max(1,n);cv.curve.getPointAt(u,P);cv.curve.getPointAt(Math.min(1,u+.001),Q);Q.sub(P).normalize();
    const side=i%2?1:-1,x=P.x-Q.z*(cv.w/2+.9)*side,z=P.z+Q.x*(cv.w/2+.9)*side,h=cv.yf?cv.yf(x,z):meshH(map,x,z);if(h<.4||map.streets&&!map.streets.clear(x,z,.4))continue;pts.push(x,h+5.2,z);poles.push({x,y:h+2.6,z,sx:1,sy:1,sz:1});}}
  map.lampPos=poles;if(!pts.length)return;lampMap(poles,night,-2.6);
  scene.add(inst(new THREE.CylinderGeometry(.07,.1,5.2,5),std('#3a3f48'),poles,false));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  const m=new THREE.PointsMaterial({map:glowTex,size:3.2,color:0xffd9a8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  const p=new THREE.Points(g,m);p.visible=false;scene.add(p);night.push(k=>{m.opacity=k*.62;p.visible=k>.03;});
}

// people walking along the streets
export function walkers(scene,upd,map,curves,n,shirts,lat=1.1){
  const B=(w,h,d,x=0,y=0,z=0,r=.07,rx=0)=>{const g=rbox(w,h,d,r,GFX.lite?1:GFX.ultra?3:2);if(rx)g.rotateX(rx);return g.translate(x,y,z);},SP=(r,a,b,x,y,z,sx=1,sy=1,sz=1,th=Math.PI)=>new THREE.SphereGeometry(r,a,b,0,6.2832,0,th).scale(sx,sy,sz).translate(x,y,z),J=(...p)=>mergeSoft(p),o={flatShading:false},zh=map.id==='zurich',cold=map.cold||zh&&[11,0,1].includes(new Date().getMonth()),SK=zh?['#e0b48f','#c99a74','#e8c3a2','#8a5a3c','#d9a985']:['#b07a55','#a06a45','#c08a62','#94603f'],
    TR=['#2b3340','#3b3330','#4a5160','#6b5440','#26303f'],HR=zh?['#2a1f1b','#6b4a2f','#b98c4a','#1d1d1f','#8d8780']:['#1d1713','#231a16','#1d1d1f'],skirt=i=>!zh&&i%4===1,cap=i=>cold?i%3===0:!zh&&i%5===2,coat=[...shirts];
  const cy=(a,b,h,x,y,z,rx=0,m=9)=>new THREE.CylinderGeometry(a,b,h,m).rotateX(rx).translate(x,y,z);
  const parts=[
    ...[-1,1].map(s=>({geo:J(B(.19,.72,.22,s*.105,-.33,0,.08),B(.19,.14,.33,s*.105,-.73,.05,.06)),y:.8,colors:TR,sw:s*.62,on:i=>!skirt(i),o})),
    {geo:J(B(.5,.64,.31,0,1.1,0,.13),...(cold?[B(.54,.36,.35,0,.76,0,.1)]:[B(.47,.14,.3,0,.8,0,.06)])),y:0,colors:coat,o},
    ...[-1,1].map(s=>({geo:B(.145,.56,.17,s*.31,-.25,0,.07),y:1.37,colors:coat,sw:-s*.55,wave:s>0,up:i=>s>0&&i%2===0,o})),
    ...[-1,1].map(s=>({geo:SP(.07,7,6,s*.315,-.56,.01),y:1.37,colors:SK,sw:-s*.55,wave:s>0,up:i=>s>0&&i%2===0,flat:1,o})),
    {geo:J(SP(.168,12,9,0,1.58,0,.95,1.08,1),SP(.028,6,5,0,1.56,.172),cy(.07,.08,.14,0,1.42,0),SP(.035,6,5,-.16,1.57,0,.5),SP(.035,6,5,.16,1.57,0,.5)),y:0,colors:SK,o},
    {geo:J(SP(.186,12,7,0,1.6,-.015,1,1.04,1,1.62),B(.25,.07,.09,0,1.7,.115,.03)),y:0,colors:HR,on:i=>!cap(i),o},
    {geo:B(.32,.38,.12,0,1.45,-.12,.055),y:0,colors:HR,on:i=>i%4===1||i%7===4,flat:1,o},
    {geo:J(SP(.02,6,5,-.06,1.6,.158),SP(.02,6,5,.06,1.6,.158)),y:0,colors:['#1d1d1f'],flat:1,o},
    {geo:J(B(.34,.42,.19,0,1.14,-.24,.08),B(.26,.17,.08,0,1.04,-.35,.035)),y:0,colors:['#6b4a35','#2f6fb3','#1d2230','#d9633b'],on:i=>i%3===2&&(zh||i%6!==5),o},
    {geo:merge([[new THREE.CylinderGeometry(.95,.78,.1,9,1),0,2.16,0,0,0,0],[new THREE.ConeGeometry(.95,.3,9),0,2.36,0,0,0,0]]),y:0,colors:['#1d2230','#d9633b','#2f6fb3','#3a9a6a','#f2c84b'],on:i=>i%2===0,rain:1}];
  if(cold)parts.push({geo:J(SP(.193,12,7,0,1.61,0,1,1.05,1,1.55),new THREE.TorusGeometry(.175,.032,6,14).rotateX(Math.PI/2).translate(0,1.62,0),SP(.058,8,6,0,1.84,0)),y:0,colors:['#d9633b','#2f6fb3','#f4efe6','#3a9a6a','#e2b13c'],on:cap,o},{geo:J(new THREE.TorusGeometry(.13,.055,7,14).rotateX(Math.PI/2),B(.09,.3,.05,.09,-.14,.17,.02)),y:1.42,colors:['#f4efe6','#b8352c','#e2b13c','#8fb3d9'],on:i=>i%2===1,flat:1,o});
  if(!zh)parts.push({geo:J(cy(.23,.37,.82,0,0,0,0,14),cy(.375,.38,.06,0,-.38,0,0,14)),y:.42,colors:['#c2342b','#d96a9b','#2f8a6a','#e0a43a','#7a3b8a'],on:skirt,o},{geo:J(cy(.15,.185,.17,0,1.73,-.01,-.1,12)),y:0,colors:['#d9633b','#b8352c','#f4efe6'],on:cap,o},
    {geo:J(cy(.3,.17,.55,0,1.18,-.36,-.1,10),cy(.27,.27,.05,0,1.42,-.4,-.1,10),B(.36,.045,.37,0,1.67,-.03,.02,.25)),y:0,colors:['#a8763f','#b98c4a'],on:i=>i%6===5,o});
  if(crew){const l=traffic(scene,upd,map,curves,n,[parts[parts.findIndex(p=>p.rain)]],{speed:1.4,lat,people:1});embody(l,upd,{cold,nepal:map.id==='pokhara',beach:map.id==='naya',skin:map.id==='naya'?undefined:SK,shirts,seed:map.id.length*31});return l;}
  return traffic(scene,upd,map,curves,n,parts,{speed:1.4,lat,people:1});
}

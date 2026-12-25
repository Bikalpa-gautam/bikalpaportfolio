import * as THREE from 'three';
import {embody,crew} from './human.js?v=13';
import {SURF,SURF_GLSL,LAYER,natural} from './surface.js?v=13';
import {crown,trunk,leafMaterial,leafTint} from './foliage.js?v=13';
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
  m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);Object.assign(sh.uniforms,{uSnow:SEASON.snow,uSnowY:SEASON.snowY,uWet:SEASON.wet},on?SURF:{});
    sh.vertexShader='varying vec3 vWQ;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWQ=(modelMatrix*wq).xyz;`);
    sh.fragmentShader='uniform float uSnow,uSnowY,uWet;varying vec3 vWQ;\n'+(on?SURF_GLSL:'')+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);
      ${FE?steel(FE):on?`float dS=distance(cameraPosition,vWQ);if(dS<${GFX.lite?'70.':'240.'}){vec3 T,B;vec2 q=sfP(vWQ,wn,T,B)/${sc.toFixed(2)};float nf=1.-smoothstep(${GFX.lite?'20.,70.':'60.,240.'},dS);vec3 dc=${L===7?`mix(sfH(q,7),sfH(q.yx*.31+.4,7),.5)*(.72+.56*texture(uSC,vec3(q*.047,1.)).g/uSM[1].g)`:`sfC(q,${L})`},dn=sfN(q,${L});
        ${m.userData.whole?`diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*dc,nf);`:`dc=mix(vec3(dot(dc,vec3(.3333))),dc,.35);dc*=.82+.36*texture(uSC,vec3(q*.13,1.)).r/uSM[1].r*.5;diffuseColor.rgb*=mix(vec3(1.),clamp(dc,.3,1.7),${am.toFixed(2)}*nf);`}
        ${J?`if(wn.y>.7){vec2 g=vWQ.xz/${J.toFixed(2)},gi=floor(g),gf=abs(fract(g)-.5)*${J.toFixed(2)},gw=fwidth(vWQ.xz);float h=fract(sin(dot(gi,vec2(12.9898,78.233)))*43758.5453),ln=1.-smoothstep(.007,.007+max(gw.x,gw.y)*1.3,${(J/2).toFixed(3)}-max(gf.x,gf.y));ln*=1.-smoothstep(${GFX.lite?'14.,34.':'30.,80.'},dS);diffuseColor.rgb*=(.90+.16*h)*(1.-.38*ln);vec2 s=vWQ.xz*2.3,si=floor(s),sf=fract(s)-.5;float q2=fract(sin(dot(si,vec2(41.3,289.1)))*4375.85);diffuseColor.rgb*=1.-.3*step(.965,q2)*(1.-smoothstep(.05,.07,length(sf+vec2(fract(q2*91.)-.5,fract(q2*57.)-.5)*.7)))*nf;normal=normalize(normal-(viewMatrix*vec4(sign(fract(g.x)-.5)*step(gf.y,gf.x),0.,sign(fract(g.y)-.5)*step(gf.x,gf.y),0.)).xyz*ln*.35);}`:''}
        normal=normalize(normal+(viewMatrix*vec4(T*dn.x+B*dn.y,0.)).xyz*${(m.userData.bump??1).toFixed(2)}*nf);roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*(.6+dn.z*.5),.04,1.),nf);}`:''}
      float sk=min(1.,uSnow*1.15)*${k.toFixed(2)}*smoothstep(.42,.72,wn.y)*smoothstep(uSnowY-14.,uSnowY+14.,vWQ.y);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.2*uWet),vec3(.66,.71,.8),sk);roughnessFactor=mix(roughnessFactor,.4,uWet*.65*(1.-sk));}`);};
  m.customProgramCacheKey=()=>key+'|w'+k+'|'+L+'e'+FE+(m.userData.whole?'a':'')+sc+am+J+(m.userData.bump??1)+(GFX.lite?'l':'');return m;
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
export class Solids{constructor(){this.m=new Map();this.list=[];}
  add(x,z,hw,hd,ry,y0,y1,o={}){const b={x,z,hw,hd,c:Math.cos(ry),s:Math.sin(ry),y0,y1,...o};this.list.push(b);const r=Math.hypot(hw,hd)+3;for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++)for(let j=Math.floor((z-r)/32);j<=Math.floor((z+r)/32);j++){const k=i*4096+j;let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(b);}return b;}
  near(x,z){return this.m.get(Math.floor(x/32)*4096+Math.floor(z/32))||NO;}
  // push a round body of radius r out; returns [nx,nz,depth] of the last contact
  push(p,r,h=1.7,step=.45){let q=null;for(const b of this.near(p.x,p.z)){if(b.off||p.y>=b.y1-step||p.y+h<=b.y0)continue;const dx=p.x-b.x,dz=p.z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c,ex=b.hw+r-Math.abs(u),ez=b.hd+r-Math.abs(v);if(ex<=0||ez<=0)continue;let nu=0,nv=0,d;const cu=Math.abs(u)-b.hw,cv=Math.abs(v)-b.hd;if(cu>0&&cv>0){const l=Math.hypot(cu,cv);if(l>=r)continue;d=r-l;nu=Math.sign(u)*cu/l;nv=Math.sign(v)*cv/l;}else if(ex<ez){d=ex;nu=Math.sign(u)||1;}else{d=ez;nv=Math.sign(v)||1;}const nx=nu*b.c+nv*b.s,nz=-nu*b.s+nv*b.c;p.x+=nx*d;p.z+=nz*d;q=[nx,nz,d];}return q;}
  top(x,z,y){let t=null;for(const b of this.near(x,z)){if(b.off||b.y1>y||t!==null&&b.y1<t)continue;const dx=x-b.x,dz=z-b.z;if(Math.abs(dx*b.c-dz*b.s)<=b.hw&&Math.abs(dx*b.s+dz*b.c)<=b.hd)t=b.y1;}return t;}
  inside(x,y,z,m=0){for(const b of this.near(x,z)){if(b.off||y>b.y1+m||y<b.y0-m)continue;const dx=x-b.x,dz=z-b.z;if(Math.abs(dx*b.c-dz*b.s)<b.hw+m&&Math.abs(dx*b.s+dz*b.c)<b.hd+m)return b;}return null;}}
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
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,SURF,{uSnow:SEASON.snow,uSnowY:SEASON.snowY,uWet:SEASON.wet});
    sh.vertexShader='attribute vec2 aMask;varying vec2 vMask;varying vec3 vW,vWN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMask=aMask;vWN=normal;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader='uniform sampler2D uHole;uniform vec2 uHC;uniform vec4 uFP[12];uniform float uFN;uniform vec2 uFS;uniform vec3 uTP[4],uHedge,uBund;uniform float uSnow,uSnowY,uWet;varying vec2 vMask;varying vec3 vW,vWN;float gRg=.95;\n'+GLSL_NOISE+'\n'+SURF_GLSL+sh.fragmentShader
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 gN=normalize(vWN);{vec3 fl=normalize(cross(dFdx(vW),dFdy(vW)));if(fl.y<0.)fl=-fl;gN=normalize(mix(gN,fl,smoothstep(.76,.5,gN.y)*.7));}
      #ifdef HOLES
      {vec2 hq=floor(vW.xz),hd=abs(hq-uHC);if(max(hd.x,hd.y)<120.&&texture2D(uHole,(hq+.5)/256.).r>.5)discard;}
      #endif
      float wet=0.;
      if(vMask.x>.01){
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
      {float dn=distance(cameraPosition,vW),nk=1.-smoothstep(${GFX.lite?'40.,150.':'160.,700.'},dn);vec3 v=diffuseColor.rgb;float mx=max(v.r,max(v.g,v.b))+1e-3,gr=smoothstep(.02,.16,(v.g-max(v.r*.98,v.b))/mx),bl=smoothstep(.16,.42,(v.r-v.b)/mx)*(1.-gr),lt=smoothstep(.22,.5,mx);
        float rk=smoothstep(.8,.6,gN.y),sd=bl*lt*(1.-rk),so=bl*(1.-lt)*(1.-rk),pv=(1.-gr)*(1.-bl)*(1.-rk);float gs=gr*(1.-rk);float big=fb(vW.xz*.021),mid=fb(vW.xz*.11+7.);
        v*=mix(1.,.78+.44*big,.8)*mix(1.,.86+.28*mid,.8);v=mix(v,v*vec3(1.16,1.0,.72),gs*smoothstep(.45,.72,fb(vW.xz*.034+31.))*.7);
        if(nk>.003){vec3 T,B;vec2 q=sfP(vW,gN,T,B);vec3 c=vec3(0.),n=vec3(0.);float w=0.;
          #define LAY(l,s,k) if(k>.02){vec2 a=q/s,b=q.yx/(s*3.7)+.37;vec3 ca=sfH(a,l),cb=sfH(b,l),na=sfN(a,l);c+=mix(ca,cb,.4)*k;n+=na*k;w+=k;}
          LAY(7,2.6,gs) LAY(9,6.,rk) LAY(10,3.,sd) LAY(8,2.4,so) LAY(1,3.4,pv)
          c/=max(w,.01);n/=max(w,.01);c=mix(vec3(dot(c,vec3(.3333))),c,.45);v*=mix(vec3(1.),clamp(c,.25,1.9),nk);gN=normalize(gN+(T*n.x+B*n.y)*nk*1.25);gRg=mix(.95,.55+.5*n.z,nk);}
        else v*=.97;diffuseColor.rgb=v;}
      float gsn=0.;
      if(uSnow>.01){vec3 gn=gN;float pt=fb(vW.xz*.045)*.55+fb(vW.xz*.33)*.45;
        gsn=clamp((uSnow*1.75-pt)*3.2,0.,1.)*smoothstep(.34,.84,abs(gn.y))*smoothstep(uSnowY-16.,uSnowY+16.,vW.y)*smoothstep(.2,1.1,vW.y);
        vec3 sc=mix(vec3(.5,.58,.74),vec3(.71,.745,.8),smoothstep(.15,.8,fb(vW.xz*.02+vW.y*.05)));sc*=.95+.09*fb(vW.xz*vec2(.9,.35));sc+=step(.992,h2(floor(vW.xz*26.)))*.4*(1.-smoothstep(5.,17.,distance(cameraPosition,vW)));
        gsn*=.96;diffuseColor.rgb=mix(diffuseColor.rgb,sc,gsn);wet*=1.-gsn;}
      diffuseColor.rgb*=1.-.24*uWet*(1.-gsn);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(gRg,.45,uWet*(1.-gsn)*.8),.12,wet);');};
  mat.customProgramCacheKey=()=>'terrain6'+(GFX.lite?'l':'');mat.userData.U=U;
  return mat;
}
export function terrainMesh(map){
  const N=COARSE?Math.round(map.res*.72):map.res,size=map.size,geo=new THREE.PlaneGeometry(size,size,N,N);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,H=new Float32Array(pos.count),col=new Float32Array(pos.count*3),mask=new Float32Array(pos.count*2),tmp=[0,0,0,0,0],cell=size/N;
  for(let i=0;i<pos.count;i++){H[i]=map.height(pos.getX(i),pos.getZ(i));pos.setY(i,H[i]);}
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const k=j*(N+1)+i,h=H[k];
    const gx=(H[j*(N+1)+Math.min(N,i+1)]-H[j*(N+1)+Math.max(0,i-1)])/(cell*(i>0&&i<N?2:1)),gz=(H[Math.min(N,j+1)*(N+1)+i]-H[Math.max(0,j-1)*(N+1)+i])/(cell*(j>0&&j<N?2:1));
    tmp[3]=tmp[4]=0;map.color(pos.getX(k),pos.getZ(k),h,Math.hypot(gx,gz),tmp,gx,gz);col[k*3]=lin(tmp[0]);col[k*3+1]=lin(tmp[1]);col[k*3+2]=lin(tmp[2]);mask[k*2]=tmp[3];mask[k*2+1]=tmp[4];}
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('aMask',new THREE.BufferAttribute(mask,2));geo.computeVertexNormals();
  map.H=H;map.N=N;map.cell=cell;map.col=col;map.mask=mask;
  // heights as a texture for the water shader (-8 … 40 m in one byte)
  const tex=new Uint8Array((N+1)*(N+1)*4);for(let i=0;i<H.length;i++){const v=Math.max(0,Math.min(255,(H[i]+8)/48*255));tex[i*4]=v;tex[i*4+3]=255;}
  map.depthTex=new THREE.DataTexture(tex,N+1,N+1,THREE.RGBAFormat);map.depthTex.magFilter=map.depthTex.minFilter=THREE.LinearFilter;map.depthTex.needsUpdate=true;
  const mat=map.groundMat=groundMaterial(map);
  // drawn in tiles that share their corners, so that whatever is out of view costs nothing
  const T=8,G=new THREE.Group(),q=geo.index.array;for(let a=0;a<T;a++)for(let c=0;c<T;c++){const i0=Math.round(a*N/T),i1=Math.round((a+1)*N/T),j0=Math.round(c*N/T),j1=Math.round((c+1)*N/T),ix=new Uint32Array((i1-i0)*(j1-j0)*6);let n=0,lo=1e9,hi=-1e9;
    for(let j=j0;j<j1;j++){ix.set(q.subarray((j*N+i0)*6,(j*N+i1)*6),n);n+=(i1-i0)*6;}for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const h=H[j*(N+1)+i];if(h<lo)lo=h;if(h>hi)hi=h;}
    const t=new THREE.BufferGeometry();for(const k in geo.attributes)t.setAttribute(k,geo.attributes[k]);t.setIndex(new THREE.BufferAttribute(ix,1));const w=(i1-i0)*cell/2,d=(j1-j0)*cell/2,e=(hi-lo)/2;t.boundingSphere=new THREE.Sphere(new THREE.Vector3(-size/2+i0*cell+w,(hi+lo)/2,-size/2+j0*cell+d),Math.hypot(w,d,e)+1);const m=new THREE.Mesh(t,mat);m.receiveShadow=true;G.add(m);}
  return G;
}
// height of the drawn triangles (matches PlaneGeometry's split of each cell)
export function meshH(map,x,z){
  const N=map.N,c=map.cell,fx=(x+map.size/2)/c,fz=(z+map.size/2)/c;let i=Math.floor(fx),j=Math.floor(fz);
  if(i<0||j<0||i>=N||j>=N)return map.height(x,z);const u=fx-i,v=fz-j,W=N+1,H=map.H;
  const a=H[j*W+i],b=H[(j+1)*W+i],cc=H[(j+1)*W+i+1],d=H[j*W+i+1];
  return u+v<=1?a+u*(d-a)+v*(b-a):cc+(1-u)*(b-cc)+(1-v)*(d-cc);
}

/* sky colours shared with the water so the lakes can reflect the sky; the app updates them every frame */
export const SKY={top:{value:new THREE.Color('#6f9fd8')},hor:{value:new THREE.Color('#f1e3cf')},sun:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color(1,1,1)}};
/* ---------- water: waves, depth colour and shore foam in the shader ---------- */
export function waterMesh(scene,map,upd,o={}){
  const y=o.y||0,wg=o.geo||new THREE.PlaneGeometry(map.size,map.size,COARSE?110:170,COARSE?110:170);if(!o.geo)wg.rotateX(-Math.PI/2);
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.13,metalness:0,transparent:true,opacity:1,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,envMapIntensity:0});(map.waters??=[]).push(mat);
  const U={uT:WIND.t,uW:WIND.w,uNz:{value:noise()},uDepth:{value:map.depthTex},uSize:{value:map.size},uN:{value:map.N},uY:{value:y},
    uShallow:{value:C(o.shallow||'#7fc4c4')},uDeep:{value:C(o.deep||'#2f6f93').multiplyScalar(.42)},uAmp:{value:o.amp||1},uSkyTop:SKY.top,uSkyHor:SKY.hor,uSun:SKY.sun,uSunCol:SKY.sunCol};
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
      {float d=length(vViewPosition),e=.10+d*.0016,k=(.34+length(uW)*1.6)*mix(.55,1.,uAmp)/(1.+d*.010);float a=wv(vWP),b=wv(vWP+vec2(e,0.)),c=wv(vWP+vec2(0.,e));normal=normalize((viewMatrix*vec4(-(b-a)/e*k,1.,-(c-a)/e*k,0.)).xyz);roughnessFactor=mix(.10,.32,smoothstep(20.,900.,d))+gFoam*.5;}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 vd=normalize(vViewPosition),rv=reflect(-vd,normal),rw=normalize((vec4(rv,0.)*viewMatrix).xyz);rw.y=abs(rw.y);
      float fr=.022+.978*pow(1.-clamp(dot(normal,vd),0.,1.),5.);fr=min(fr,.82);
      vec3 skyc=mix(uSkyHor,uSkyTop,1.-pow(1.-rw.y,3.4));
      totalEmissiveRadiance+=skyc*fr*(1.-gFoam);diffuseColor.rgb*=1.-fr*.8;`).replace('#include <color_fragment>',`#include <color_fragment>
      float gh=texture2D(uDepth,(vWP/uSize+.5)*(uN/(uN+1.))+.5/(uN+1.)).r*48.-8.;float dep=max(uY-gh,0.);
      vec3 wc=mix(uShallow,uDeep,1.-exp(-dep*.36));wc*=.86+.28*fb(vWP*.011+uT*.004);
      float sw=n2(vWP*.13+vec2(uT*.05,0.)),lace=fb(vWP*.9+vec2(sin(uT*.35),cos(uT*.3))*.5),run=sin(dep*5.2-uT*1.05+sw*6.);
      float foam=(1.-smoothstep(.04,.62+.3*sw,dep))*smoothstep(.34,.62,lace+.18)+(1.-smoothstep(.5,2.1,dep))*smoothstep(.72,1.,run)*smoothstep(.42,.66,lace)*.8;
      gFoam=clamp(foam,0.,1.)*step(gh,uY+.6);diffuseColor.rgb=mix(wc,vec3(.74,.77,.77),gFoam*.88);
      diffuseColor.a=mix(max(mix(.30,1.,1.-exp(-dep*.85)),.12),1.,gFoam*.8);`);};
  mat.customProgramCacheKey=()=>'water3'+(GFX.lite?'l':'');
  const water=new THREE.Mesh(wg,mat);water.position.y=y;water.receiveShadow=true;scene.add(water);
  return water;
}

/* ---------- roads: ribbons laid on the drawn terrain ---------- */
function asphalt(m,path){m.userData.surf=-1;weathered(m,.3);const prev=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);Object.assign(sh.uniforms,SURF,{uNz:{value:noise()}});sh.vertexShader='attribute vec2 aR;varying vec2 vR;varying vec3 vRW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vRW=(modelMatrix*vec4(position,1.)).xyz;');
    // aR: metres from the middle, half the width. Worn darker and smoother where tyres run, patched, cracked, dusty along the edge
    sh.fragmentShader='varying vec2 vR;varying vec3 vRW;float gWet=0.;\n'+GLSL_NOISE+'\n'+SURF_GLSL+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float d=distance(cameraPosition,vRW),nk=1.-smoothstep(${GFX.lite?'25.,90.':'70.,320.'},d);vec2 p=vRW.xz;float big=fb(p*.045),mid=fb(p*.31);vec3 c=vec3(1.);float rg=.9;${path?'int L=1;float sc=2.6;':'int L=0;float sc=2.1;'}
      if(nk>.01){vec3 a=sfC(p/sc,L),b=sfC(p.yx/(sc*2.9)+.3,L),n=sfN(p/sc,L);c=mix(vec3(1.),mix(a,b,.35),nk);normal=normalize(normal+(viewMatrix*vec4(n.x,0.,-n.y,0.)).xyz*nk*${path?'.8':'.7'});rg=mix(.9,n.z*1.04,nk);}
      c*=.74+.34*big+.18*mid;float e=vR.y-abs(vR.x);
      ${path?'':`float lane=abs(abs(vR.x)-vR.y*.5),tr=1.-smoothstep(.25,.75,abs(lane-.78));c*=1.-.13*tr*(.5+mid);rg-=.09*tr;c*=1.-.16*(1.-smoothstep(.1,.5,lane))*smoothstep(.35,.7,fb(p*.21+3.));
      vec2 pc=floor(p/vec2(5.3,7.1)+big*.6);float ph=h2(pc+.5);vec2 pf=fract(p/vec2(5.3,7.1)+big*.6);float pa=step(.86,ph)*step(.12,pf.x)*step(pf.x,.62+.3*fract(ph*7.))*step(.15,pf.y)*step(pf.y,.5+.4*fract(ph*13.));c*=1.-.24*pa;
      float ck=abs(fb(p*.55)-.5),wh=step(.5,fb(p*.05+7.))*(1.-smoothstep(25.,90.,d));c*=mix(1.,.45+.55*smoothstep(.0,.011,ck),wh*(1.-pa));
      vec2 mh=vec2(mod(p.x+p.y*.0,1.),0.);`}
      c=mix(c,vec3(1.35,1.27,1.12),(1.-smoothstep(.0,.9,e+mid*.5))*.45);diffuseColor.rgb*=c;float pd=smoothstep(.47,.38,fb(p*.13+11.)+(mid-.5)*.10-.05*smoothstep(1.4,.2,e));roughnessFactor=mix(clamp(rg,.2,1.),mix(.46+.3*(rg-.6),.07,pd),uWet);diffuseColor.rgb*=1.-uWet*(.22+.2*pd);gWet=uWet*(1.-min(1.,uSnow*1.3))*(.40+.52*pd)*(1.-smoothstep(60.,190.,d));if(uWet>.05)normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),uWet*(.3+.7*pd)));}`)
    // how much of a mirror a wet road is goes into the alpha, where the effects pass reads it, as it does for water
    .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-gWet;');};m.customProgramCacheKey=()=>key+'|road2'+(path?'p':'');return m;}
export class Roads{
  constructor(map){this.map=map;this.sets=new Map();this.curves=[];}
  // pts: [[x,z],…]; w: width; c: colour; o.lift: height above ground; o.minH: skip where the ground is lower (water)
  add(pts,w,c,o={}){
    const curve=new THREE.CatmullRomCurve3(pts.map(([x,z])=>new THREE.Vector3(x,0,z)),!!o.closed,'centripetal');
    const L=curve.getLength(),n=Math.max(2,Math.ceil(L/(o.step||2.4))),pos=[],idx=[],lift=o.lift??.16,minH=o.minH??-.3;
    const kc=c+(w<3.5?'|p':'');let set=this.sets.get(kc);if(!set){set={pos:[],idx:[],ar:[],path:w<3.5};this.sets.set(kc,set);}
    const base=set.pos.length/3,P=new THREE.Vector3(),T=new THREE.Vector3();let prev=false;
    for(let i=0;i<=n;i++){const u=i/n;curve.getPointAt(u,P);curve.getTangentAt(u,T);const nx=-T.z,nz=T.x;
      for(const s of [-1,1]){const x=P.x+nx*w/2*s,z=P.z+nz*w/2*s;set.pos.push(x,meshH(this.map,x,z)+lift,z);set.ar.push(s*w/2,w/2);}
      const ok=meshH(this.map,P.x,P.z)>minH;
      if(i>0&&ok&&prev){const a=base+(i-1)*2;set.idx.push(a,a+1,a+2,a+1,a+3,a+2);}prev=ok;}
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
  build(scene){
    for(const [kc,s] of this.sets){if(!s.idx.length)continue;const c=s.path?kc.split('|')[0]:'#5d5b59',g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.pos,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(s.ar,2));g.setIndex(s.idx);g.computeVertexNormals();
      const m=new THREE.Mesh(g,asphalt(new THREE.MeshStandardMaterial({color:c,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),s.path));m.receiveShadow=true;scene.add(m);}
  }
}
// things that drive along curves (cars, buses, trams); one instanced mesh per part
export function traffic(scene,upd,map,curves,n,parts,o={}){
  const n0=o.people&&COARSE?Math.round(n*.66):n,X=own(41);n=o.people?Math.round(n*(GFX.lite?.66:GFX.ultra?1.8:1)):Math.round(n*(GFX.ultra?1.5:1));
  const list=[];for(let i=0;i<Math.max(n,n0);i++){const k=i%curves.length,cv=curves[k],D=i<n0?rnd:X,v={cv,u:D(),dir:D()<.5?1:-1,sp:(o.speed||9)*(.75+D()*.5),c:i,sd:D()<.5?1:-1};if(i<n)list.push(v);}
  // head and tail lights that come on at night
  if(o.night&&o.lights){const [len,w,y]=o.lights,hg=new THREE.BoxGeometry(w,.28,.12);hg.translate(0,0,len/2+.02);const tg=new THREE.BoxGeometry(w,.24,.12);tg.translate(0,0,-len/2-.02);
    const hm=std('#fff4d6',{emissive:0xfff0c8,emissiveIntensity:0}),tm=std('#a8261d',{emissive:0xff2a1a,emissiveIntensity:0});
    parts=[...parts,{geo:hg,y,colors:['#ffffff'],mat:hm},{geo:tg,y,colors:['#ffffff'],mat:tm}];o.night.push(k=>{hm.emissiveIntensity=k*2.2;tm.emissiveIntensity=k*1.6;});}
  const meshes=parts.map(p=>{const m=inst(p.geo,p.mat||std('#ffffff',{dry:!!o.people,...(p.o||{})}),list.map(()=>({x:0,y:-50,z:0})),!p.mat&&!p.flat);m.frustumCulled=false;list.forEach((v,i)=>m.setColorAt(i,C(p.colors[i%p.colors.length])));scene.add(m);return {m,p};});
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
      if(v.hold>0)v.hold-=dt;else{v.u+=v.dir*v.sp*(v.k??1)*(v.q??1)*dt/v.cv.L;if(v.u>1||v.u<0){if(v.cv.closed)v.u=(v.u+1)%1;else{v.dir*=-1;v.u=Math.min(1,Math.max(0,v.u));}}}
      const u2=Math.min(1,v.u+.002),u1=u2-.002;v.cv.curve.getPointAt(u2,T);v.cv.curve.getPointAt(u1,P);T.sub(P).normalize();const side=o.lat!=null?v.sd:(o.side??1)*v.dir,lat=(o.lat!=null?v.cv.w/2+o.lat:v.cv.w*.22)*side;
      if(v.ox||v.oz){const e=Math.exp(-dt*(o.people?.55:.8));v.ox*=e;v.oz*=e;if(Math.abs(v.ox)+Math.abs(v.oz)<.02)v.ox=v.oz=0;}
      const x=P.x-T.z*lat+(v.ox||0),z=P.z+T.x*lat+(v.oz||0),gy=v.cv.yf?v.cv.yf(x,z):meshH(map,x,z);let ry=Math.atan2(T.x*v.dir,T.z*v.dir),hop=0;
      if(o.people){v.x=x;v.z=z;v.y=gy;const want=v.hold>0?v.face:ry;if(v.ry===undefined)v.ry=want;let d=want-v.ry;d-=Math.round(d/6.2832)*6.2832;v.ry+=d*Math.min(1,dt*9);ry=v.ry;
        if(v.hop>0){v.hop=Math.max(0,v.hop-dt);hop=Math.sin(v.hop/.45*Math.PI)*.32;}}else{v.x=x;v.z=z;v.y=gy;v.ry=ry;}
      if(o.people){const go=v.hold>0?0:1;v.mv=(v.mv??1)+(go-(v.mv??1))*Math.min(1,dt*7);v.ph=(v.ph??i*1.7)+dt*v.sp*4.4*go;}
      const rain=SEASON.wet.value>.35&&SEASON.snow.value<.9;
      for(const {m,p} of meshes){tmp.x=x;tmp.z=z;tmp.y=gy+p.y+hop;tmp.ry=ry;tmp.rx=0;
        if(p.on&&!p.on(i)||p.rain&&!rain)tmp.y=-90;else if(p.sw){const w=Math.sin(v.ph+(p.sw<0?Math.PI:0))*v.mv;tmp.rx=w*Math.abs(p.sw);if(p.up&&rain&&p.up(i))tmp.rx=-1.9;else if(p.wave&&v.hold>0&&!(v.jt>0))tmp.rx=-2.7+Math.sin(t*11)*.25;tmp.y+=Math.abs(Math.cos(v.ph))*.03*v.mv;}else if(o.people)tmp.y+=Math.abs(Math.cos(v.ph))*.03*v.mv;
        setInst(m,i,tmp);}});
    for(const {m} of meshes)m.instanceMatrix.needsUpdate=true;});
  return list;
}

/* ---------- trees ---------- */
// kinds: round, pine, tall (poplar), palm-ish bushes are just low rounds
export function trees(scene,map,n,pickFn,extra=[]){
  const pines=[],round=[],tall=[],trunks=[],rec=[];const TN=(c,x,z)=>leafTint(c||'#5f8f45',.86+.3*hash(x,z));
  const put=(x,z,h,r)=>{const s=(r.fixed?1:(.8+rnd()))*(r.s||1);
    const c=TN(r.c,x,z);if(r.pine)pines.push({x,y:h+s*2.2,z,s,c});else if(r.tall)tall.push({x,y:h+s*3.2,z,s,sy:s*1.1,c});else round.push({x,y:h+s*2.6,z,s,sy:s*(r.squash||1),c});
    rec.push({x,z,h,s,t:r.pine?0:r.tall?1:2,i:(r.pine?pines:r.tall?tall:round).length-1,k:trunks.length});
    trunks.push({x,y:h+s*.8,z,s});};
  for(let k=0;k<n*6&&pines.length+round.length+tall.length<n;k++){
    const x=(rnd()-.5)*map.size*.96,z=(rnd()-.5)*map.size*.96,h=map.height(x,z);
    const sl=Math.hypot(map.height(x+3,z)-h,map.height(x,z+3)-h)/3;
    const r=pickFn(x,z,h,sl);if(r)put(x,z,h,r);
  }
  for(const e of extra)put(e.x,e.z,map.height(e.x,e.z),e);
  const far=(g,m,l)=>l.length?tiles(scene,g,m,l,map.size,5,GFX.ultra):null,[fp,ft,fr]=farShapes(),fm=()=>leafMaterial(.2),mp=far(fp,fm(),pines),mr=far(fr,fm(),round),mt=far(ft,fm(),tall),mk=far(new THREE.CylinderGeometry(.12,.25,2.3,GFX.lite?4:5,1,true).translate(0,.25,0),std('#6a5a4c',{surf:-1}),trunks);
  const NEAR=GFX.lite?44:GFX.ultra?700:170,near=(g,m)=>{const q=inst(g,m,Array.from({length:NEAR},()=>({x:0,y:-999,z:0,c:'#ffffff'})));q.frustumCulled=false;scene.add(q);return q;};
  const [gp,gt,gr]=treeShapes(),g=new Grove(rec,[[mp,pines],[mt,tall],[mr,round]],[mk,trunks]);g.near2([near(gp,leafMaterial(.2)),near(gt,leafMaterial(.2)),near(gr,leafMaterial(.2))],near(trunkShape(),barkMat()),NEAR);return g;
}
// far away a dozen large cards do
function farShapes(){const q=GFX.lite?.7:GFX.ultra?2:1;return [crown('spruce',Math.round(30*q),3),crown('tall',Math.round(16*q),4),crown('round',Math.round(17*q),5)];}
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
// One window per cell; the shader repeats it to fit each house and lights a random half of them at night.
let facadeTex=null;
function facadeTextures(){
  if(facadeTex)return facadeTex;
  const S=256,mk=(f)=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.scale(S/64,S/64);f(g);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
  const map=mk(g=>{g.fillStyle='#ffffff';g.fillRect(0,0,64,64);let q=5;const R=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<900;i++){const k=R();g.fillStyle=k<.5?'rgba(120,105,85,.05)':'rgba(255,255,255,.35)';g.fillRect(R()*64,R()*64,.4+R()*2.2,.3+R()*.5);}
    let l=g.createLinearGradient(0,54,0,64);l.addColorStop(0,'rgba(214,204,188,0)');l.addColorStop(.18,'#efe8dc');l.addColorStop(.3,'#dcd3c4');l.addColorStop(.75,'#e9e2d6');l.addColorStop(1,'#cfc5b4');g.fillStyle=l;g.fillRect(0,55,64,9);
    g.fillStyle='rgba(60,48,36,.22)';g.fillRect(16,15,33,35);g.fillStyle='#f3efe6';g.fillRect(17,15,30,35);g.fillStyle='#d9d1c1';g.fillRect(15.5,13,33,2.6);g.fillStyle='#f8f5ee';g.fillRect(15,12.2,34,1.4);
    l=g.createLinearGradient(20,20,44,48);l.addColorStop(0,'#56657c');l.addColorStop(.5,'#2f3a4a');l.addColorStop(1,'#3f4c60');g.fillStyle=l;g.fillRect(20,19,24,29);g.fillStyle='rgba(235,228,212,.34)';g.beginPath();g.moveTo(20,19);g.lineTo(26,19);g.quadraticCurveTo(25,34,21,48);g.lineTo(20,48);g.fill();g.beginPath();g.moveTo(44,19);g.lineTo(38,19);g.quadraticCurveTo(39,34,43,48);g.lineTo(44,48);g.fill();
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(20,19,24,1.2);g.fillRect(20,19,.9,29);g.fillStyle='#f6f2e9';g.fillRect(31.2,19,1.6,29);g.fillRect(20,28.4,24,1.3);g.fillRect(20,38.6,24,.8);g.fillStyle='#e4dccd';g.fillRect(16,48,32,2.4);g.fillStyle='rgba(70,56,42,.35)';g.fillRect(16,50.4,32,1);});
  map.colorSpace=THREE.SRGBColorSpace;
  const em=mk(g=>{g.fillStyle='#000';g.fillRect(0,0,64,64);g.fillStyle='#00f';g.fillRect(9,17,7.5,33);g.fillRect(47.5,17,7.5,33);g.fillStyle='#0f0';g.fillRect(16,47.5,32,6);g.fillStyle='#fff';g.fillRect(20,19,11.2,28.5);g.fillRect(32.800,19,11.2,28.5);});
  return facadeTex={map,em};
}
function facadeMat(pal){
  const {map,em}=facadeTextures();
  const m=new THREE.MeshStandardMaterial({color:0xffffff,map,emissiveMap:em,emissive:0x000000,roughness:.88,flatShading:true});
  const U=Array.from({length:4},(_,i)=>C(pal.sh[i]));
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uSh:{value:U},uShK:{value:pal.k},uBoxK:{value:pal.box},uSnow:pal.box>.3?SEASON.snow:{value:0}});
    sh.vertexShader='flat varying float vSeed;\n'+sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vSeed=0.;
      #ifdef USE_INSTANCING
      vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      float span=abs(normal.x)>.5?sc.z:sc.x;
      vec2 rep=vec2(max(1.,floor(span/2.5+.35)),max(1.,floor(sc.y/2.9+.25)));
      if(abs(normal.y)>.5)rep=vec2(0.);
      vMapUv*=rep;vEmissiveMapUv*=rep;vSeed=floor(fract(instanceMatrix[3][0]*.137+instanceMatrix[3][2]*.291)*97.);
      #endif`);
    sh.fragmentShader='flat varying float vSeed;uniform vec3 uSh[4];uniform float uShK,uBoxK,uSnow;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 mk=texture2D(emissiveMap,vEmissiveMapUv).rgb;float r1=fract(sin(vSeed*12.7)*517.3),r2=fract(sin(vSeed*5.31+2.)*911.7);float sw=clamp(mk.b-mk.r,0.,1.)*step(r1,uShK)*(1.-clamp(mk.g,0.,1.));
      vec3 sc=uSh[int(min(3.,floor(r2*4.)))];float lv=.84+.16*step(.35,fract(vEmissiveMapUv.y*26.));diffuseColor.rgb=mix(diffuseColor.rgb,sc*lv,sw);
      float bx=clamp(mk.g-mk.r,0.,1.)*(1.-clamp(mk.b,0.,1.))*step(fract(r1*7.),uBoxK);vec2 q=floor(vEmissiveMapUv*vec2(34.,30.));float fl=fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);
      vec3 fc=mix(vec3(.05,.16,.04),fract(r2*5.)>.5?vec3(.75,.05,.06):vec3(.85,.22,.38),step(.45,fl));diffuseColor.rgb=mix(diffuseColor.rgb,mix(fc,vec3(.6,.64,.72),smoothstep(.3,.6,uSnow)*step(.3,fl)),bx);}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat glz=texture2D(emissiveMap,vEmissiveMapUv).r;roughnessFactor=mix(roughnessFactor,.07,step(.6,glz));').replace('#include <emissivemap_fragment>',`
      vec4 emc=texture2D(emissiveMap,vEmissiveMapUv);
      vec2 cid=floor(vEmissiveMapUv+.001);float lit=step(.45,fract(sin(cid.x*12.9898+cid.y*78.233+vSeed*3.7)*437.5453));
      float wm=fract(sin(cid.x*4.1+cid.y*9.7+vSeed*1.9)*917.3);totalEmissiveRadiance*=min(emc.r,min(emc.g,emc.b))*lit*mix(vec3(1.15,1.05,.95),vec3(.85,.62,.42),wm)*(.7+.45*fract(wm*7.3));`);};
  m.customProgramCacheKey=()=>'facade3';return m;
}
// rows of tiles on a roof, worked out from the size of the house
export function tiled(m,row=.34,col=.3){const prev=m.onBeforeCompile,key=m.customProgramCacheKey();m.userData.std=0;m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);
    sh.vertexShader='varying vec3 vTL;flat varying float vTS;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vTL=position;vTS=0.;
      #ifdef USE_INSTANCING
      vec3 ts=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vTL*=ts;vTS=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);
      #endif`);
    sh.fragmentShader='varying vec3 vTL;flat varying float vTS;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 tn=normalize(cross(dFdx(vTL),dFdy(vTL)));if(abs(tn.y)>.12){float sl=max(.35,length(tn.xz)),rw=vTL.y/sl/${row.toFixed(2)},cc=(abs(tn.x)>abs(tn.z)?vTL.z:vTL.x)/${col.toFixed(2)}+mod(floor(rw),2.)*.5;float fw=fwidth(rw)+fwidth(cc),am=1.-smoothstep(.35,1.1,fw);
      float th=fract(sin(dot(vec2(floor(rw),floor(cc)),vec2(12.9,78.2))+vTS*40.)*43758.5);vec2 f=vec2(fract(cc),fract(rw));float e=smoothstep(0.,.16,f.y)*smoothstep(0.,.07,min(f.x,1.-f.x));diffuseColor.rgb*=mix(1.,(.62+.38*e)*(.82+.36*th)*(.92+.16*f.y),am);diffuseColor.rgb*=.93+.14*vTS;}}`);};m.customProgramCacheKey=()=>key+'|tile';return m;}
// hip roof: a four-sided pyramid with a 2×2 base and height 1, so scale gives half-width, height, half-depth
export const hipGeo=()=>{const g=new THREE.ConeGeometry(1,1,4);g.rotateY(Math.PI/4);g.scale(1.4142,1,1.4142);return g;};
export function hipRoof(w,h,d){const g=hipGeo();g.scale(w/2,h,d/2);return g;}
// unit gable prism: footprint 1×1, ridge along z, height 1
const gableGeo=()=>{const g=new THREE.CylinderGeometry(1,1,1,3);g.rotateX(-Math.PI/2);g.scale(.5774,2/3,1);g.translate(0,1/3,0);return g;};
// list items: {x,z,w,d,h,ry,body,roof,type:'hip'|'gable'|'flat'|'chalet',tank,top,trim}
export function houses(scene,map,list,night,col){
  const bodies=[],hips=[],gables=[],slabs=[],tanks=[],plinths=[],balc=[];
  for(const o of list){const y=map.height(o.x,o.z),t=o.type||'hip',cs=Math.cos(o.ry),sn=Math.sin(o.ry);
    bodies.push({x:o.x,y:y+o.h/2-.6,z:o.z,sx:o.w,sy:o.h+1.2,sz:o.d,ry:o.ry,c:o.body});
    if(t==='flat'){slabs.push({x:o.x,y:y+o.h-.2,z:o.z,sx:o.w*1.06,sy:.4,sz:o.d*1.06,ry:o.ry,c:o.trim||'#bdb6aa'});
      if(o.top){const tw=o.w*.5,td=o.d*.5,ox=o.w*.2;bodies.push({x:o.x+cs*ox,y:y+o.h+1.1,z:o.z-sn*ox,sx:tw,sy:2.6,sz:td,ry:o.ry,c:o.body});slabs.push({x:o.x+cs*ox,y:y+o.h+2.45,z:o.z-sn*ox,sx:tw*1.1,sy:.3,sz:td*1.1,ry:o.ry,c:o.trim||'#bdb6aa'});}
      if(o.tank){const ox=-o.w*.22,oz=o.d*.18;tanks.push({x:o.x+cs*ox+sn*oz,y:y+o.h+.85,z:o.z-sn*ox+cs*oz,s:1,c:o.tank});}}
    else if(t==='gable'||t==='chalet'){const ov=t==='chalet'?1.32:1.1,rh=t==='chalet'?o.w*.36:o.w*.62;
      gables.push({x:o.x,y:y+o.h-.02,z:o.z,sx:o.w*ov,sy:rh,sz:o.d*(t==='chalet'?1.22:1.06),ry:o.ry,c:o.roof});
      if(t==='chalet'){plinths.push({x:o.x,y:y+.4,z:o.z,sx:o.w*1.02,sy:2.4,sz:o.d*1.02,ry:o.ry,c:'#eee7dc'});balc.push({x:o.x+sn*o.d*.52,y:y+o.h*.62,z:o.z+cs*o.d*.52,sx:o.w*.9,sy:.5,sz:.7,ry:o.ry,c:'#6b4a35'});}}
    else{const rh=o.w*.5;hips.push({x:o.x,y:y+o.h-.1+rh/2,z:o.z,sx:o.w*.56,sy:rh,sz:o.d*.56,ry:o.ry,c:o.roof});}
    col&&col.push([o.x,o.z,Math.max(o.w,o.d)*.62]);}
  (map.houses??=[]).push(...list);
  const mat=facadeMat(map.id==='zurich'?{sh:['#3f6a4c','#8a3b2c','#4d6b86','#6b5440'],k:.62,box:.4}:{sh:['#2f6fa8','#7a3b2a','#2f7d5b','#e0a43a'],k:.5,box:.25});scene.add(inst(new THREE.BoxGeometry(1,1,1),mat,bodies));
  if(hips.length)scene.add(inst(hipGeo(),tiled(std('#ffffff')),hips));
  if(gables.length)scene.add(inst(gableGeo(),tiled(std('#ffffff')),gables));
  if(slabs.length)scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),slabs));
  if(plinths.length)scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),plinths));
  if(balc.length)scene.add(inst(new THREE.BoxGeometry(1,1,1),std('#ffffff'),balc));
  if(tanks.length)scene.add(inst(new THREE.CylinderGeometry(.62,.62,1.3,10),std('#ffffff',{roughness:.5}),tanks));
  night.push(k=>{mat.emissive.setRGB(.7*k,.4*k,.15*k);});
}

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
// chimney smoke drifting with the wind
export function smoke(scene,upd,sources){
  const N=sources.length*22,pos=new Float32Array(N*3),age=new Float32Array(N);
  for(let i=0;i<N;i++)age[i]=Math.random()*6;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xe9e6e0,size:2.4,transparent:true,opacity:.42,depthWrite:false}));p.frustumCulled=false;scene.add(p);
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
// mountain ranges beyond the map, drawn as a few rings that follow the camera and fade into the haze
export function ranges(scene,upd,layers){
  const group=new THREE.Group();scene.add(group);const mats=[];
  for(const L of layers){
    const N=520,pos=[],col=[],rock=rgb(L.rock||'#7d8796'),snow=rgb(L.snow||'#f4f6fa'),dark=rgb(L.dark||L.rock||'#6c7686'),sy=L.snowY??1e9;
    const top=a=>{const h=L.amp(a),r=1-Math.abs(fbm(Math.cos(a)*L.f+L.seed,Math.sin(a)*L.f-L.seed,5)*2-1),q=fbm(Math.cos(a)*L.f*4+9,Math.sin(a)*L.f*4,3);return Math.max(8,h*(.3+.8*r*r)*(.85+q*.3));};
    const T=[];for(let i=0;i<=N;i++)T.push(top(i/N*Math.PI*2));
    for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2,t0=T[i],t1=T[i+1];
      const P=(a,y)=>[Math.cos(a)*L.r,y,Math.sin(a)*L.r];
      // facets that rise to the right catch the light, the others sit in shade
      const sl=(T[Math.min(N,i+4)]-T[Math.max(0,i-3)]),k=.93+.07*Math.tanh(sl/30),lit=c=>c.map(v=>Math.min(1,v*k));
      const quad=(a,b,c,d,ca,cb)=>{pos.push(...a,...b,...c,...b,...d,...c);col.push(...ca,...ca,...cb,...ca,...cb,...cb);};
      const m0=Math.min(t0,sy),m1=Math.min(t1,sy);
      quad(P(a0,-40),P(a1,-40),P(a0,m0),P(a1,m1),dark,lit(rock));
      if(t0>sy||t1>sy){const sn=lit(snow);quad(P(a0,m0),P(a1,m1),P(a0,Math.max(t0,m0)),P(a1,Math.max(t1,m1)),sn,sn);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col.map(lin),3));
    const mat=new THREE.ShaderMaterial({fog:false,depthWrite:true,uniforms:{uHor:{value:new THREE.Color()},uLight:{value:new THREE.Color(1,1,1)},uHaze:{value:L.haze},uH:{value:L.hazeY||120}},
      vertexShader:'attribute vec3 color;varying vec3 vC;varying float vY;void main(){vC=color;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform vec3 uHor,uLight;uniform float uHaze,uH;varying vec3 vC;varying float vY;void main(){float hz=clamp(uHaze+(1.-uHaze)*(1.-smoothstep(-30.,uH,vY))*.85,0.,1.);gl_FragColor=vec4(mix(vC*uLight,uHor,hz),1.);\n#include <colorspace_fragment>\n}'});
    const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=-2;group.add(mesh);mats.push(mat);}
  upd.push((t,dt,pl,env,cam)=>{if(cam)group.position.set(cam.position.x,0,cam.position.z);if(!env||!env.hor)return;
    for(const m of mats){m.uniforms.uHor.value.copy(env.hor);m.uniforms.uLight.value.copy(env.light);}});
}
// low mist over water and valley floors in the morning and evening
let mistTex=null;
export function mist(scene,upd,spots){
  if(!mistTex){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
    for(let i=0;i<22;i++){const x=24+Math.random()*80,y=24+Math.random()*80,r=10+Math.random()*26,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.3)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}
    mistTex=new THREE.CanvasTexture(c);}
  const mat=new THREE.MeshBasicMaterial({map:mistTex,transparent:true,depthWrite:false,opacity:0,color:0xffffff});mat.userData.mist=1;
  const list=spots.map(([x,y,z,s])=>({x,y,z,rx:-Math.PI/2,rz:rnd()*6,s,sz:1}));
  const m=inst(new THREE.PlaneGeometry(1,1),mat,list,false);m.receiveShadow=false;m.renderOrder=1;scene.add(m);
  upd.push((t,dt,pl,env)=>{if(!env)return;const h=env.hour,morning=ss(4.2,6.2,h)*(1-ss(7.8,9.8,h)),evening=ss(18.5,20.5,h)*(1-ss(22,23.5,h))*.5;
    mat.opacity=Math.max(morning,evening)*.27;m.visible=mat.opacity>.01;if(m.visible){mat.color.copy(env.light).lerp(env.hor,.5);}});
}

// boulders and scree
export function boulders(scene,map,spots,color='#8d8780'){
  const list=[];for(const [cx,cz,R,n] of spots)for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,s=.4+rnd()*rnd()*2.6;list.push({x,y:map.height(x,z)+s*.3,z,s,sy:s*.7,rx:rnd()*3,ry:rnd()*3,c:pick(['#8d8780','#9b958c','#7d776f','#a7a199'])});}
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
    const side=i%2?1:-1,x=P.x-Q.z*(cv.w/2+.9)*side,z=P.z+Q.x*(cv.w/2+.9)*side,h=meshH(map,x,z);if(h<.4||map.streets&&!map.streets.clear(x,z,.4))continue;pts.push(x,h+5.2,z);poles.push({x,y:h+2.6,z,sx:1,sy:1,sz:1});}}
  map.lampPos=poles;if(!pts.length)return;
  scene.add(inst(new THREE.CylinderGeometry(.07,.1,5.2,5),std('#3a3f48'),poles,false));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  const m=new THREE.PointsMaterial({map:glowTex,size:6,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  const p=new THREE.Points(g,m);p.visible=false;scene.add(p);night.push(k=>{m.opacity=k*.62;p.visible=k>.03;});
}

// people walking along the streets
export function walkers(scene,upd,map,curves,n,shirts,lat=1.1){
  const B=(w,h,d,x=0,y=0,z=0,r=.07,rx=0)=>{const g=rbox(w,h,d,r,GFX.lite?1:GFX.ultra?3:2);if(rx)g.rotateX(rx);return g.translate(x,y,z);},SP=(r,a,b,x,y,z,sx=1,sy=1,sz=1,th=Math.PI)=>new THREE.SphereGeometry(r,a,b,0,6.2832,0,th).scale(sx,sy,sz).translate(x,y,z),J=(...p)=>mergeSoft(p),o={flatShading:false},zh=map.id==='zurich',cold=zh&&[11,0,1].includes(new Date().getMonth()),SK=zh?['#e0b48f','#c99a74','#e8c3a2','#8a5a3c','#d9a985']:['#b07a55','#a06a45','#c08a62','#94603f'],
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

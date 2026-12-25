import {lamplit} from './lamp.js?v=16';
import * as THREE from 'three';
import {GFX,SEASON} from './common.js?v=16';
import {natural} from './surface.js?v=16';
// Everybody in this world: a man and a woman on one skeleton, drawn for all people in two calls (near ones finer).
// The movements are mixed here on the processor and handed to the graphics card as a small picture of bones; the same
// picture holds what is personal: colours, figure, face, and which pieces are worn.
// Bodies, hair and most clothes come from MakeHuman (CC0), the walk from a model by Quaternius (CC0); see tools/people.
let D=null,wait=null;
export function loadPeople(){return wait??=Promise.all([fetch('models/people.bin?v=16').then(r=>{if(!r.ok)throw Error('people');return r.arrayBuffer();}),pic('colour',true),pic('normal',false)]).then(([b,map,nrm])=>{const n=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,B=H.bones.length,NB=B*12;
  // turns as quaternions and places, for the man and the woman, become matrices
  const mats=(rot,tr)=>{const q=new Int16Array(b,o+rot,H.nf*B*4),t=new Int16Array(b,o+tr,H.nf*B*3),F=new Float32Array(H.nf*NB);for(let i=0,k=H.nf*B;i<k;i++){const x=q[i*4]/32767,y=q[i*4+1]/32767,z=q[i*4+2]/32767,w=q[i*4+3]/32767,e=i*12;F[e]=1-2*(y*y+z*z);F[e+1]=2*(x*y-z*w);F[e+2]=2*(x*z+y*w);F[e+3]=t[i*3]/1e4;F[e+4]=2*(x*y+z*w);F[e+5]=1-2*(x*x+z*z);F[e+6]=2*(y*z-x*w);F[e+7]=t[i*3+1]/1e4;F[e+8]=2*(x*z-y*w);F[e+9]=2*(y*z+x*w);F[e+10]=1-2*(x*x+y*y);F[e+11]=t[i*3+2]/1e4;}return F;};
  const geo=q=>{const g=new THREE.InstancedBufferGeometry(),at=(k,T,off,s,nm)=>g.setAttribute(k,new THREE.BufferAttribute(new T(b,o+off,q.n*s),s,nm));at('aP',Int16Array,q.pos,4,false);g.setAttribute('position',g.attributes.aP);at('aN',Int8Array,q.nor,4,true);at('uv',Uint16Array,q.uv,2,true);at('aSi',Uint8Array,q.si,4,false);at('aSw',Uint8Array,q.sw,4,true);at('aF',Int16Array,q.fem,4,false);at('aG',Int8Array,q.g1,4,true);at('aH',Int8Array,q.g2,4,true);at('aI',Int8Array,q.g3,4,true);g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o+q.idx,q.t),1));return g;};
  return D={H,F:[mats(H.rot,H.tr),mats(H.rotf,H.trf)],NB,W:B*3+4,hi:geo(H.hi),lo:geo(H.lo),P:Object.fromEntries(H.parts.map((k,i)=>[k,i])),map,nrm};});}
const pic=(n,colour)=>new Promise((ok,no)=>new THREE.TextureLoader().load(`assets/people/${n}.webp?v=16`,t=>{t.colorSpace=colour?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=4;ok(t);},undefined,no));
export const ready=()=>!!D;
export const SKIN=['#e2b592','#c99a74','#b07a55','#a06a45','#8a5a3c','#6b432c','#e8c3a2'],HAIR=['#1d1713','#2a1f1b','#6b4a2f','#b98c4a','#8d8780','#1d1d1f','#7a3b25'],DARK=['#1d1713','#2a1f1b','#1d1d1f','#1d1713','#3a2a20','#8d8780'];
// slots: 0 shirt, 1 skin, 2 pants, 3 shoe, 4 hair, 5 eye, 6 extra, 7 white, 8 dark, 9 sock, 10 hat
const VERT=`
uniform highp sampler2D uB;attribute vec4 aP,aN,aSi,aSw,aF,aG,aH,aI;attribute float iR;varying vec3 vC1,vC2;varying vec4 vX;varying float vRy;
vec3 unp(float c){vec3 s=vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;return s*s*(s*.305306011+.682171111)+s*.012522878;}
mat4 bn(float b,int r){int x=int(b+.5)*3;vec4 a=texelFetch(uB,ivec2(x,r),0),c=texelFetch(uB,ivec2(x+1,r),0),d=texelFetch(uB,ivec2(x+2,r),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
`,SKINV=`int row=int(iR+.5),px=BONES*3;vec4 e2=texelFetch(uB,ivec2(px+2,row),0),e3=texelFetch(uB,ivec2(px+3,row),0);int code=int(aP.w+.5),part=code&63,slot=code>>6;
  bool on=((uint(part<24?e3.x:e3.y)>>uint(part<24?part:part-24))&1u)==1u;mat4 sk=mat4(0.);vec3 rp=vec3(0.);
  if(on){sk=bn(aSi.x,row)*aSw.x;if(aSw.y>0.)sk+=bn(aSi.y,row)*aSw.y;if(aSw.z>0.)sk+=bn(aSi.z,row)*aSw.z;if(aSw.w>0.)sk+=bn(aSi.w,row)*aSw.w;rp=(aP.xyz+aF.xyz*e2.x)/16000.+vec3(aG.w,aH.xy)*(.16*e2.y);
#ifdef FINE
  rp+=vec3(aH.zw,aI.x)*(.05*e2.z)+aI.yzw*(.05*e2.w);if(e3.z>0.){float q=aF.w+32768.;rp.yz+=(vec2(floor(q/256.),mod(q,256.))-128.)*(.02/127.*e3.z);}
#endif
  }`,LOOK=`vC1=vC2=vec3(1.);vX=vec4(float(slot),.88,aN.w,0.);vRy=rp.y;
  if(on){vec4 e0=texelFetch(uB,ivec2(px,row),0),e1=texelFetch(uB,ivec2(px+1,row),0);
  if(slot==0){vC1=vC2=unp(e0.x);vX.w=e3.w;if(e3.w>.5)vC2=mix(vC1,dot(vC1,vec3(.33))<.25?vec3(.72,.70,.66):vC1*.25,.8);}
  else if(slot==1){vC1=unp(e0.y);vC2=unp(e1.x)+.004;vX.y=.5;vX.w=e2.x;}else if(slot==2){vC1=vC2=unp(e0.z);}else if(slot==3){vC1=vC2=unp(e0.w);vX.y=.46;}
  else if(slot==4){vC1=vC2=unp(e1.x)*1.1+.005;vX.y=.47;}else if(slot==5){vC2=unp(e1.z);vX.y=.12;}else if(slot==6||slot==10){vC1=unp(e1.y);vC2=vec3(.74,.71,.64);if(part==HELMET)vX.y=.32;}
  else if(slot==7)vC1=vC2=vec3(.72,.70,.65);else if(slot==8){vC1=vC2=vec3(.012,.012,.014);vX.y=.2;}else if(slot==9)vC1=vC2=vec3(.62,.61,.59);}
`;
const FRAG=`varying vec3 vC1,vC2;varying vec4 vX;varying float vRy;uniform float uWet;
`,PAINT=`vec4 tx=texture2D(map,vMapUv);{vec3 c;
  if(vX.x>3.5&&vX.x<4.5){if(tx.a<.42)discard;c=tx.rgb*2.*vC1;}
  else{float k=tx.a;if(vX.x>.5&&vX.x<1.5)k=1.-(1.-k)*(1.-.5*vX.w);if(vX.x<.5&&vX.w>1.5){float y=vRy*26.,w=fwidth(y)+.02,f=abs(fract(y)-.5);k=1.-(1.-smoothstep(.2-w,.2+w,f))*(1.-clamp(w-.3,0.,1.));}c=tx.rgb*2.*mix(vC2,vC1,k);}
  diffuseColor.rgb*=c*(1.-.2*uWet*step(.5,abs(vX.x-1.)));}`;
function mats(tex,fine){const U={uB:{value:tex}},DEF=`#define BONES ${D.H.bones.length}\n#define HELMET ${D.P.helmet}\n${fine?'#define FINE\n':''}`,off='vec3 transformed=on?(sk*vec4(rp,1.)).xyz:vec3(0.);';
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88,metalness:0,side:THREE.DoubleSide,map:D.map,normalMap:fine?D.nrm:null});m.onBeforeCompile=s=>{lamplit(s);Object.assign(s.uniforms,U,{uWet:SEASON.wet});s.vertexShader=DEF+VERT+s.vertexShader.replace('#include <beginnormal_vertex>',SKINV+LOOK+'vec3 objectNormal=on?mat3(sk)*(aN.xyz+aG.xyz*(2.*e2.x)):vec3(0.,1.,0.);').replace('#include <begin_vertex>',off);
    // light goes a little way into skin, so its shadow side starts soft and warm; cloth catches light along the edge
    s.fragmentShader=FRAG+s.fragmentShader.replace('#include <map_fragment>',PAINT).replace('#include <normal_fragment_maps>','#ifdef USE_NORMALMAP_TANGENTSPACE\nvec3 skinN=normal;\n#endif\n#include <normal_fragment_maps>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nif(vX.x>.5&&vX.x<1.5||vX.x>4.5&&vX.x<5.5)normal=skinN;\n#endif\n{vec3 vd=normalize(vViewPosition);float g=dot(normal,vd);if(g<.08)normal=normalize(normal+vd*(.08-g));}').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vX.y,min(vX.y,.4),.6*uWet);')
      .replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','vec3 wrap=vX.x>.5&&vX.x<1.5?vec3(.24,.12,.08):vec3(.04);vec3 irradiance=clamp((dot(geometryNormal,directLight.direction)+wrap)/(1.+wrap),0.,1.)*directLight.color;'))
      .replace('#include <aomap_fragment>',`float ao=vX.z;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;reflectedLight.directDiffuse*=mix(1.,ao,.4);reflectedLight.directSpecular*=ao;if(vX.x>4.5&&vX.x<5.5)reflectedLight.indirectSpecular*=.2;
      if(vX.x<.5||vX.x>1.5&&vX.x<2.5||vX.x>5.5&&vX.x<7.5){float e=1.-abs(dot(normal,geometryViewDir));reflectedLight.indirectDiffuse*=1.+.5*e*e*e;}`);};m.customProgramCacheKey=()=>'people'+fine;
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=DEF+VERT+s.vertexShader.replace('#include <begin_vertex>',SKINV+off).replace('#include <beginnormal_vertex>','');};d.customProgramCacheKey=()=>'peopleD'+fine;return [m,d];}
const hex=h=>typeof h==='number'?h:parseInt(String(h||'#888888').slice(1),16),K=new THREE.Color();
// colours as cloth has them in daylight; skin keeps more of its own
const cloth=h=>{natural(K.setHex(hex(h)));const l=.2126*K.r+.7152*K.g+.0722*K.b,q=.86;return K.setRGB(l+(K.r-l)*q,l+(K.g-l)*q,l+(K.b-l)*q).getHex();},skinC=h=>{K.setHex(hex(h));const l=.2126*K.r+.7152*K.g+.0722*K.b,q=.84;return K.setRGB(l+(K.r-l)*q,l+(K.g-l)*q,l+(K.b-l)*q).getHex();};
const lumi=h=>{K.setHex(hex(h));return .2126*K.r+.7152*K.g+.0722*K.b;},clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),HATS=['cap','beanie','topi','helmet'],OWN={hair:['h2','h4'],long:['lo','bo'],bun:['bu','bu']};
/* a person: where, which way, what movement. look: {skin,hair,shirt,pants,shoe,extra,fem,wear:[…],long,sleeve}, and for made-up people v (a number for face, figure and haircut) and pat (1 woven stripes, 2 bands) */
export class Person{
  constructor(look={}){this.x=0;this.y=0;this.z=0;this.ry=0;this.s=1;this.on=true;this.hero=false;this.M=null;this.a='idle';this.ta=Math.random()*4;this.b=null;this.tb=0;this.mix=1;this.rate=1;this.up=null;this.upk=0;this.tu=0;this.tilt=0;this.mv=0;this.turn=0;this.bl=Math.random()*5;this.dress(look);}
  dress(l){this.look=l;this.w=new Set(l.wear||['hair']);this.fem=l.fem?1:0;this.long=l.long===false?0:1;this.sleeve=l.sleeve?1:0;
    // face and figure: always the same for the same person
    const seed=l.v??(hex(l.skin)*7+hex(l.hair||'#1d1713')*13)%9973,r=k=>{const s=Math.sin(seed*12.9898+k*78.233)*43758.5453;return s-Math.floor(s);},dark=clamp((.24-lumi(l.skin))/.16,0,1),hl=lumi(l.hair||'#1d1713');this.cut=l.v===undefined?0:r(5)<.5?1:0;
    this.shape=[this.fem,(r(1)-.42)*(l.v===undefined?.5:1.5),clamp(dark*.85+(r(2)-.6)*.5,-.35,1.1),clamp((r(3)-.4)*(1.1-dark*.6),-.4,.9)];
    this.c=[cloth(l.shirt),skinC(l.skin),cloth(l.pants),cloth(l.shoe||'#2b2f38'),skinC(l.hair||'#1d1713'),cloth(l.extra||'#d9633b'),hex(hl>.05?['#64747e','#6a6b4c','#5a3a22'][r(4)*3|0]:r(4)<.7?'#4a2c1a':'#5e3d22'),0];this.pat=l.pat||0;this.sort();}
  wear(part,v){if(v)this.w.add(part);else this.w.delete(part);this.sort();}
  // which pieces are drawn. Under a hat only the hair below its edge
  sort(){const w=this.w,L=['body','shoe'],f=this.fem?'F':'M',hat=HATS.some(h=>w.has(h));L.push((this.sleeve?'shirt':'tee')+f);if(!this.sleeve)L.push('arm');if(w.has('skirt'))L.push('skirt','shin');else if(this.long)L.push('jeans'+f);else{L.push('shorts'+f,'shin','sock');if(this.fem)L.push('thigh');}
    let own=false;for(const k in OWN)if(w.has(k)){own=true;const n=OWN[k][this.cut];if(!hat)L.push(n+'t');L.push(n+'l');}if(hat&&!own)L.push('h4l');for(const k of w)if(!OWN[k]&&k!=='skirt')L.push(k);
    this.m0=this.m1=0;for(const k of L){const i=D.P[k];if(i===undefined)continue;if(i<24)this.m0|=1<<i;else this.m1|=1<<i-24;}}
  // change to another movement, blending over f seconds
  play(n,f=.22,rate=1){if(!D.H.clips[n])n='idle';this.rate=rate;if(this.a===n)return this;this.b=this.a;this.tb=this.ta;this.a=n;const c=D.H.clips[n];this.ta=c[3]?(n==='walk'||n==='run')&&(this.b==='walk'||this.b==='run')?this.tb/D.H.clips[this.b][2]*c[2]:0:0;this.mix=0;this.f=f;return this;}
}
const smp=(F,n,t,O,o,k,first)=>{const c=D.H.clips[n],NB=D.NB;let u=c[1]>1?t/c[2]*(c[3]?c[1]:c[1]-1):0;if(c[3])u-=Math.floor(u/c[1])*c[1];else u=Math.min(c[1]-1.001,Math.max(0,u));const i=u|0,f=u-i,a=(c[0]+i)*NB,b=(c[0]+(c[3]?(i+1)%c[1]:Math.min(c[1]-1,i+1)))*NB,p=k*(1-f),q=k*f;if(first)for(let j=0;j<NB;j++)O[o+j]=F[a+j]*p+F[b+j]*q;else for(let j=0;j<NB;j++)O[o+j]+=F[a+j]*p+F[b+j]*q;};
// arms (and the turn of the body) from one movement on top of the legs of another; tilt: how far up or down the arms point
const ARM=s=>['Shoulder','UpperArm','LowerArm','Palm','FingA','FingB','Thumb','ShoulderHalf','ElbowHalf','Twist'].map(k=>k+s),TOP={carry:['Torso',ARM('R')],torch:['Torso',ARM('R')],'':['Hips',['Abdomen','Torso','Neck','Head',...ARM('L'),...ARM('R')]]},CL=new Float32Array(1024),A1=new Float32Array(12),A2=new Float32Array(12);
const mul=(o,a,i,b,j)=>{for(let r=0;r<3;r++){const p=a[i+r*4],q=a[i+r*4+1],s=a[i+r*4+2],t=a[i+r*4+3];o[r*4]=p*b[j]+q*b[j+4]+s*b[j+8];o[r*4+1]=p*b[j+1]+q*b[j+5]+s*b[j+9];o[r*4+2]=p*b[j+2]+q*b[j+6]+s*b[j+10];o[r*4+3]=p*b[j+3]+q*b[j+7]+s*b[j+11]+t;}},inv=(o,a,i)=>{for(let r=0;r<3;r++){for(let c=0;c<3;c++)o[r*4+c]=a[i+c*4+r];o[r*4+3]=-(a[i+r]*a[i+3]+a[i+4+r]*a[i+7]+a[i+8+r]*a[i+11]);}};
function top(F,p,O,o){const n=p.up,[ref,set]=TOP[n]||TOP[''],B=D.H.bones,ri=B.indexOf(ref)*12,k=p.upk;smp(F,n,p.tu,CL,0,1,true);inv(A1,CL,ri);mul(A2,O,o+ri,A1,0);if(p.tilt){const c=Math.cos(p.tilt),s=Math.sin(p.tilt),y=1.28;A1.set([1,0,0,0,0,c,-s,y-c*y,0,s,c,-s*y]);const q=new Float32Array(12);mul(q,A1,0,A2,0);A2.set(q);}
  for(const b of set){const i=B.indexOf(b)*12;mul(A1,A2,0,CL,i);for(let j=0;j<12;j++)O[o+i+j]+=(A1[j]-O[o+i+j])*k;}}
// where a bone is in a movement, and where it is now: 3 x 4 numbers
export function boneIn(clip,bone,fem=0){const o=new Float32Array(D.NB);smp(D.F[fem],clip,0,o,0,1,true);const i=D.H.bones.indexOf(bone)*12;return o.slice(i,i+12);}
export function boneNow(p,bone){if(!crew||p.row===undefined)return null;const i=p.row*D.W*4+D.H.bones.indexOf(bone)*12;return crew.data.subarray(i,i+12);}
// the middle of a hand in the resting pose
const HAND={};export function restHand(bone){return HAND[bone]??=(()=>{const g=D.hi.attributes,i0=D.H.bones.indexOf(bone),P=g.aP,S=g.aSi,W=g.aSw,v=new THREE.Vector3();let n=0;for(let i=0;i<P.count;i++)if((P.array[i*4+3]&63)===0&&S.getX(i)===i0&&W.getX(i)>.85){v.x+=P.array[i*4]/16000;v.y+=P.array[i*4+1]/16000;v.z+=P.array[i*4+2]/16000;n++;}return n?v.multiplyScalar(1/n):v;})();}
export class Crew{
  constructor(){this.list=[];this.max=GFX.lite?64:160;this.near=GFX.lite?6:26;this.tick=0;const W=D.W;this.data=new Float32Array(W*4*this.max);this.tex=new THREE.DataTexture(this.data,W,this.max,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;
    const mk=(g0,n,fine)=>{const g=g0.clone(),[m,d]=mats(this.tex,fine);for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);const a=new THREE.InstancedBufferAttribute(new Float32Array(n),1);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iR',a);const q=new THREE.InstancedMesh(g,m,n);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.customDepthMaterial=d;q.castShadow=true;q.receiveShadow=true;q.frustumCulled=false;q.count=0;q.at=[a];return q;};
    this.hi=mk(D.hi,this.near+2,true);this.lo=mk(D.lo,this.max,false);this.mat=this.hi.material;}
  attach(scene){scene.add(this.hi,this.lo);this.list=this.list.filter(p=>p.hero);}
  add(look,o={}){const p=new Person(look);Object.assign(p,o);this.list.push(p);return p;}
  remove(p){const i=this.list.indexOf(p);if(i>=0)this.list.splice(i,1);}
  update(dt,cam){this.tick++;const C=cam.position,e=cam.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10],far=GFX.lite?95:GFX.ultra?260:170,V=[];for(const p of this.list){if(!p.on)continue;const px=p.M?p.M.elements[12]:p.x,py=p.M?p.M.elements[13]:p.y,pz=p.M?p.M.elements[14]:p.z,dx=px-C.x,dy=py-C.y,dz=pz-C.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);p.ta+=dt*p.rate*(p.a==='walk'&&!p.fem?.89:1);p.bl+=dt;if(p.up)p.tu+=dt;if(p.mix<1){p.mix=Math.min(1,p.mix+dt/p.f);p.tb+=dt;}if(!p.hero&&(d>far||d>9&&(dx*fx+dy*fy+dz*fz)/d<.25))continue;p.d=p.hero?d*.2:d;V.push(p);}
    V.sort((a,b)=>a.d-b.d);if(V.length>this.max)V.length=this.max;const O=this.data,ST=D.W*4,X=D.NB,hiR=GFX.lite?7:20;let nh=0,nl=0;
    V.forEach((p,i)=>{const o=i*ST;// far away people are moved every second or third frame only
      if(p.d<30||p.row!==i||(this.tick+i)%3===0||p.mix<1){const k=p.mix*p.mix*(3-2*p.mix),F=D.F[p.fem];smp(F,p.a,p.ta,O,o,k,true);if(k<1&&p.b)smp(F,p.b,p.tb,O,o,1-k,false);p.row=i;if(p.up&&p.upk>.01)top(F,p,O,o);}
      const q0=o+X,u=p.bl%4.6;for(let j=0;j<8;j++)O[q0+j]=p.c[j];for(let j=0;j<4;j++)O[q0+8+j]=p.shape[j];O[q0+12]=p.m0;O[q0+13]=p.m1;O[q0+14]=u<.18?Math.sin(u/.18*Math.PI):0;O[q0+15]=p.pat;
      const h=(p.hero||p.d<hiR)&&nh<this.hi.instanceMatrix.count,q=h?this.hi:this.lo,j=h?nh++:nl++,E=q.instanceMatrix.array,b=j*16,s=p.s;if(p.M)E.set(p.M.elements,b);else{const cs=Math.cos(p.ry)*s,sn=Math.sin(p.ry)*s;E[b]=cs;E[b+1]=0;E[b+2]=-sn;E[b+3]=0;E[b+4]=0;E[b+5]=s;E[b+6]=0;E[b+7]=0;E[b+8]=sn;E[b+9]=0;E[b+10]=cs;E[b+11]=0;E[b+12]=p.x;E[b+13]=p.y;E[b+14]=p.z;E[b+15]=1;}
      q.at[0].array[j]=i;});
    for(const [q,n] of [[this.hi,nh],[this.lo,nl]]){q.count=n;q.visible=n>0;if(n){q.instanceMatrix.needsUpdate=true;for(const a of q.at)a.needsUpdate=true;}}
    if(V.length)this.tex.needsUpdate=true;this.shown=V.length;}
}
// one crew for the whole world; it moves along when the map changes
export let crew=null;
export function staff(scene){if(!D)return null;crew??=new Crew();crew.attach(scene);return crew;}
// people who follow the streets (see traffic in common.js) get a body each
export function embody(list,upd,o){if(!crew)return false;const L=list.map((v,i)=>{const p=crew.add(stranger(i+(o.seed||1),o),{s:.94+((i*37)%17)/130});v.body=p;v.lazy=(i*13)%11===0;return p;});
  upd.push(()=>{list.forEach((v,i)=>{const p=L[i];p.on=!v.off&&v.x!==undefined;if(!p.on)return;p.x=v.x;p.z=v.z;p.y=v.y+(v.hop>0?Math.sin(v.hop/.45*Math.PI)*.3:0);p.ry=v.ry;if(v.hop>0)p.play('jump',.1);else if(v.hold>0)p.play(v.jt>0?'talk':'wave',.2);else p.play(o.beach&&v.lazy?'dance':'walk',.3,v.sp/1.42);});});return true;}
// somebody made up from a number, always the same for the same number
export function stranger(i,o={}){const r=k=>{const s=Math.sin(i*127.1+k*311.7+7.7)*43758.5453;return s-Math.floor(s);},P=(a,k)=>a[r(k)*a.length|0],fem=r(1)<.5,cold=o.cold,W=[];const hat=cold?r(2)<.4&&'beanie':o.nepal?r(2)<.2&&!fem&&'topi':r(2)<.16&&'cap';W.push(hat&&hat!=='cap'&&!fem?hat:fem?(r(3)<.62?'long':'bun'):'hair');if(hat==='cap'){if(!fem)W[0]='cap';}else if(hat&&fem)W.push(hat);if(!cold&&r(4)<.22)W.push('glasses');if(r(5)<.24)W.push('pack');if(cold&&r(6)<.55)W.push('scarf');const skirt=fem&&(o.nepal?r(7)<.5:!cold&&r(7)<.3);if(skirt)W.push('skirt');
  const skin=P(o.skin||SKIN,8);return {v:i,pat:r(16)<.2&&!o.nepal?r(17)<.6?1:2:0,fem,skin,hair:P(o.hairs||(o.nepal||lumi(skin)<.27?DARK:HAIR),9),shirt:P(o.shirts||['#f4efe6','#26303f','#8d9299','#5f7f9f','#d8cbb4','#1d1d1f','#7a2f35','#56624a','#f4efe6','#c98a4a','#2f5f93','#a9b9c6','#b5614a','#3f6f66','#d9a7a0','#43405a'],10),pants:P(skirt?['#c2342b','#d96a9b','#2f8a6a','#e0a43a','#7a3b8a','#f4efe6']:['#2b3340','#3b3330','#4a5160','#8a7a5f','#26303f','#5f7f9f','#46607c','#1f2126','#6b6a62'],11),shoe:P(['#f4efe6','#2b2f38','#e4e2dc','#5a3b28','#1f2024','#8a3a34','#7a5a3e'],12),extra:P(['#6b4a35','#2f6fb3','#1d2230','#d9633b','#3a9a6a','#b8352c'],13),wear:W,long:cold||o.nepal||r(14)<.68,sleeve:cold||r(15)<.35};}

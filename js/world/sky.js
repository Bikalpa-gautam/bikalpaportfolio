import * as THREE from 'three';
import {noise,ss} from './common.js?v=21';
// The sky of this world: the same sun, moon, clouds and colours of the day for the open world, the voyage and the lagoon.
const NZ=`uniform sampler2D uNz;float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
float vn3(vec3 p){float z=floor(p.z),f=p.z-z;f=f*f*(3.-2.*f);vec2 o=vec2(37.,17.)*z;return mix(vn(p.xy+o),vn(p.xy+o+vec2(37.,17.)),f);}`;
// where a direction lies in the picture of the clouds: finer towards the horizon
const MAP=`vec2 toUv(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,sqrt(clamp(d.y,0.,1.)));}`;
export const skyMaterial=touch=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color()},moon:{value:0},uBow:{value:0},uGrey:{value:0},uT:{value:0},uNz:{value:noise()},uCA:{value:null},uCB:{value:null},uMix:{value:0},uVol:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,hor,sunCol,sunDir;uniform float moon,uBow,uGrey,uT,uMix,uVol;uniform sampler2D uCA,uCB;varying vec3 vP;
  ${NZ}${MAP}
  float fbs(vec2 p){float s=0.,a=.5;for(int i=0;i<${touch?3:4};i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
  void main(){vec3 d=normalize(vP);float h=max(d.y,0.);vec3 sd=normalize(sunDir);float s=max(dot(d,sd),0.),low=1.-smoothstep(.0,.35,sd.y);
  // thick air at the horizon, dark blue overhead, warmer towards a low sun and cooler away from it
  float az=dot(normalize(d.xz+1e-5),normalize(sd.xz+1e-5)),lw=1.-smoothstep(.04,.42,abs(sd.y));vec3 hz=hor*mix(vec3(1.),mix(vec3(.50,.55,.70),vec3(1.05,1.,.96),pow(clamp(.5+.5*az,0.,1.),1.4)),lw*(1.-uGrey));vec3 c=mix(hz,top*mix(1.,.86+.14*az,lw),1.-pow(1.-h,3.4));c=mix(c,hz*mix(vec3(.93,.96,1.04),vec3(1.04,1.,.95),pow(s,1.5)),exp(-h*9.)*.5*(1.-uGrey));
  c+=sunCol*(smoothstep(.99989,.99996,s)*6.+pow(s,900.)*.8+pow(s,60.)*.16+pow(s,7.)*.11+pow(s,3.)*.13*low*(1.-smoothstep(0.,.3,h)));
  float m=max(dot(d,-sd*vec3(1.,-1.,1.)),0.);c+=vec3(.85,.88,1.)*smoothstep(.99985,.99993,m)*moon*(1.-uGrey);
  if(d.y>.02){vec2 q=d.xz/(d.y+.2)*vec2(1.1,2.6)+uT*vec2(.004,.0015);float n=fbs(q+fbs(q*1.7+4.)*.9),k=smoothstep(.55,.95,n)*smoothstep(.02,.3,d.y)*(1.-uGrey*.7);c=mix(c,mix(hor,vec3(max(hor.r,max(hor.g,hor.b))),.6)*1.03+sunCol*pow(s,6.)*.2,k*.34);}
  if(uVol>.5&&d.y>.004){vec2 q=toUv(d);vec4 k=mix(texture2D(uCA,q),texture2D(uCB,q),uMix);k*=smoothstep(.004,.03,d.y);c=c*(1.-k.a)+k.rgb;}
  if(uBow>.01){float a=(acos(clamp(dot(d,-sd),-1.,1.))-.705)/.045;vec3 rb=clamp(vec3(1.6-abs(a-1.)*3.2,1.5-abs(a-.55)*3.4,1.5-abs(a-.12)*3.6),0.,1.);c+=rb*uBow*.3*smoothstep(-.02,.05,d.y);}gl_FragColor=vec4(c,1.);}`});
/* clouds with volume: a layer between 1.2 and 2.6 km is walked through once for every direction of the sky, a few rows at a time, into a
   picture; when it is done the sky fades over to it and the next one begins. So they cost the same small amount on every frame. */
export function cloudscape(renderer,skyMat,touch){const W=touch?512:1024,H=touch?224:448,mk=()=>{const r=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false});r.texture.wrapS=THREE.RepeatWrapping;r.scissorTest=true;return r;},R=[mk(),mk(),mk()];
  const S=skyMat.uniforms,U={uNz:S.uNz,sunDir:{value:new THREE.Vector3()},sunCol:{value:new THREE.Color()},top:{value:new THREE.Color()},hor:{value:new THREE.Color()},uT:{value:0},uCov:{value:.5},uGrey:{value:0},uDk:{value:0},uW:{value:new THREE.Vector2()}};
  const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,fog:false,uniforms:U,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform vec3 sunDir,sunCol,top,hor;uniform float uT,uCov,uGrey,uDk;uniform vec2 uW;
  ${NZ}
  const float RE=6360.,LO=1.25,HI=2.75;
  float shell(vec3 d,float h){float b=RE*d.y;return -b+sqrt(b*b+2.*RE*h+h*h);}
  float dens(vec3 p,float h,bool fine){ // p in km, h: 0 at the base, 1 at the top
    vec2 q=p.xz+uW;float w=vn(q*.16)*.6+vn(q*.37+9.)*.4,cv=smoothstep(.78-uCov*.62,1.02-uCov*.5,w);if(cv<.01)return 0.;
    float tall=.35+.65*vn(q*.29+21.),sh=smoothstep(0.,.09,h)*(1.-smoothstep(tall*.45,tall,h));vec3 r=vec3(q.x,p.y*1.15,q.y);float n=vn3(r*2.1)*.56+vn3(r*4.7+3.)*.28;if(fine)n+=vn3(r*10.3+7.)*.13+vn3(r*23.+1.)*.07;else n+=.1;
    return clamp((n-(1.-cv*sh*.86))*5.5+cv*sh*.55,0.,1.)*step(.001,sh);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){float y=v.y*v.y,a=(v.x-.5)*6.2831853,r=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(a)*r,y,sin(a)*r),sd=normalize(sunDir);if(y<.002){gl_FragColor=vec4(0.);return;}
    float t0=shell(d,LO),t1=min(shell(d,HI),t0+16.);if(t0>70.){gl_FragColor=vec4(0.);return;}
    float mu=dot(d,sd),ph=mix(.62+.38*mu*mu,1.,.45)+.9*pow(max(mu,0.),14.)+.3*pow(max(mu,0.),4.);float dt=(t1-t0)/float(NS),t=t0+dt*hash(gl_FragCoord.xy),T=1.;vec3 L=vec3(0.);float far=0.,fw=0.;
    vec3 sun=mix(sunCol,vec3(dot(sunCol,vec3(.33))),.2),amb=mix(top,hor,.55);
    for(int i=0;i<NS;i++){vec3 p=d*t;float alt=length(p+vec3(0.,RE,0.))-RE,h=(alt-LO)/(HI-LO);float D=dens(p,h,true);
      if(D>.01){float od=0.,st=.09;vec3 q=p;for(int j=0;j<NL;j++){q+=sd*st;float hh=(length(q+vec3(0.,RE,0.))-RE-LO)/(HI-LO);if(hh>1.)break;od+=dens(q,hh,false)*st;st*=1.7;}
        float b=exp(-od*5.5)*.78+exp(-od*1.3)*.22,pw=1.-.55*exp(-D*4.);vec3 li=sun*b*ph*pw*1.02+amb*(.42+.5*h);float e=exp(-D*dt*13.);L+=T*(1.-e)*li;far+=T*(1.-e)*t;fw+=T*(1.-e);T*=e;if(T<.012)break;}
      t+=dt;}
    float al=1.-T;if(al>.002){vec3 c=L/al;float z=far/max(fw,1e-3),k=1.-exp(-max(0.,z-3.)/24.);c=mix(c,hor*1.01,k);c=mix(c,vec3(dot(c,vec3(.33))),uGrey*.6)*(1.-uGrey*.28);al*=1.-smoothstep(34.,66.,z);gl_FragColor=vec4(c*al,al);}else gl_FragColor=vec4(0.);}`});
  mat.defines={NS:touch?26:44,NL:touch?4:5};const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);quad.frustumCulled=false;const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);sc.add(quad);
  // three pictures take turns: A is shown, B is what A fades into, cur is the one being painted
  let row=0,cur=2,mixT=1,first=true,A=0,B=1,lost=0;const snap=o=>{U.sunDir.value.copy(S.sunDir.value);U.sunCol.value.copy(S.sunCol.value);U.top.value.copy(S.top.value);U.hor.value.copy(S.hor.value);U.uGrey.value=S.uGrey.value;U.uCov.value=o.cover;U.uT.value=o.t;U.uW.value.set(-o.wx*.004,-o.wz*.004);};
  const rows=n=>{const y=row,h=Math.min(n,H-row),auto=renderer.shadowMap.autoUpdate,was=renderer.getRenderTarget(),r=R[cur];renderer.shadowMap.autoUpdate=false;r.scissor.set(0,y,W,h);renderer.setRenderTarget(r);renderer.render(sc,cam);renderer.setRenderTarget(was);renderer.shadowMap.autoUpdate=auto;row+=h;return row>=H;};
  // o: {t, cover 0…1, wx, wz: how far the wind has carried them, in metres}
  const draw=(o,all)=>{if(first||all){A=0;B=1;snap(o);row=0;cur=A;rows(H);cur=B;row=0;rows(H);S.uCA.value=R[A].texture;S.uCB.value=R[B].texture;S.uMix.value=0;S.uVol.value=1;first=false;mixT=1;cur=2;row=0;snap(o);return;}
      if(mixT<1){mixT=Math.min(1,mixT+.012);S.uMix.value=mixT;if(mixT>=1){A=B;cur=(A+1)%3;S.uCA.value=R[A].texture;S.uMix.value=0;row=0;snap(o);}return;}
      if(rows(touch?3:6)){B=cur;S.uCB.value=R[B].texture;S.uMix.value=0;mixT=0;}};
  // clouds are decoration: if they ever fail they start again, and after a few times the sky stays as it is
  return {draw(o,all){if(lost>3)return;try{draw(o,all);}catch(e){lost++;first=true;renderer.setRenderTarget(null);console.error(e);}},get step(){return row;},get shown(){return [A,B,cur,mixT,lost];}};}
// what shiny things see: the same sky in linear light over a plain ground, renewed as the day goes on
export const envMaterial=skyMat=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{...skyMat.uniforms,gnd:{value:new THREE.Color('#6b7a4f')}},vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,hor,sunCol,sunDir,gnd;uniform float uGrey,uVol;uniform sampler2D uCA;varying vec3 vP;${MAP}void main(){vec3 d=normalize(vP);float h=max(d.y,0.);vec3 sd=normalize(sunDir);float az=dot(normalize(d.xz+1e-5),normalize(sd.xz+1e-5)),lw=1.-smoothstep(.04,.42,abs(sd.y));vec3 hz=hor*mix(vec3(1.),mix(vec3(.50,.55,.70),vec3(1.05,1.,.96),pow(clamp(.5+.5*az,0.,1.),1.4)),lw*(1.-uGrey));vec3 c=mix(hz,top,1.-pow(1.-h,3.4));if(uVol>.5&&d.y>.01){vec4 k=texture2D(uCA,toUv(d));c=c*(1.-k.a)+k.rgb;}c=pow(max(c,0.),vec3(2.2));c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.62);float s=max(dot(d,normalize(sunDir)),0.);c+=sunCol*(smoothstep(.985,.997,s)*9.+pow(s,24.)*.5)*(1.-uGrey);if(d.y<0.)c=mix(pow(hz,vec3(2.2))*.5,gnd*dot(hor,vec3(.33))*.8,smoothstep(0.,-.25,d.y));gl_FragColor=vec4(c,1.);}`});
const KEYS=[[-14,'#070d1e','#16203a'],[-7,'#16244a','#6d5a72'],[-2,'#2f4a80','#d08a66'],[2,'#466a9e','#eab184'],[9,'#4877ad','#e3cfb4'],[22,'#3f77b6','#cbd8e2'],[90,'#336fb4','#bfd2e4']].map(([e,a,b])=>[e,new THREE.Color(a).convertLinearToSRGB(),new THREE.Color(b).convertLinearToSRGB()]);
export function skyAt(el,cTop,cHor){let i=0;while(i<KEYS.length-2&&el>KEYS[i+1][0])i++;const [a,ta,ha]=KEYS[i],[b,tb,hb]=KEYS[i+1],t=ss(a,b,el);cTop.copy(ta).lerp(tb,t);cHor.copy(ha).lerp(hb,t);}

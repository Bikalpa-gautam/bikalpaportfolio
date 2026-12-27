// The sea of clouds: a paraglider on its way to the sun. It is the picture of the opening and of every journey between two places.
// It runs in a worker of its own (raw WebGL2, no other file needed), so that it goes on smoothly however busy the page is.
// Where workers cannot draw, the page loads the same file as a script and calls BGSky(canvas,post) itself.
(function(root){'use strict';
const PAL={ // sky above, sky middle, horizon, glow of the sun, cloud in light, cloud in shade, depth between the clouds, rock
  naya:['#2a2353','#8d4577','#f29a68','#ffcf94','#ffd3a8','#a65a82','#3a2a66','#4a3566'],
  zurich:['#35568f','#8aa5cd','#f6dcc0','#ffe9c8','#fff0de','#8ea2c8','#44598c','#4a5a80'],
  alps:['#173a72','#5f97cd','#dcedf6','#fff6e2','#ffffff','#7fa6d2','#34588f','#3d5a86'],
  pokhara:['#46568f','#c08f98','#ffc98a','#ffe0a8','#ffe4bb','#c0857f','#66527c','#5f5478'],
  amazon:['#1f4a48','#76a274','#f4dc90','#fff0b0','#fff0c0','#7fa883','#285248','#2f5148']};
const lin=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mix=(a,b,k)=>a+(b-a)*k,cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);};
let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
// ---------- pictures made of numbers: puffs, soft noise, ridges ----------
function puffs(n,f,R){const P=[];for(let i=0;i<f*f;i++)P.push(rnd(),rnd());const o=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,iu=u|0,iv=v|0;let m=9;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=(((iv+b+f)%f)*f+(iu+a+f)%f)*2,dx=iu+a+P[q]-u,dy=iv+b+P[q+1]-v,d=dx*dx+dy*dy;if(d<m)m=d;}o[y*n+x]=Math.sqrt(Math.max(0,1-m*R));}return o;}
function soft(n,f){const P=new Float32Array(f*f).map(rnd),o=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0,s=u-i,t=v-j,a=s*s*(3-2*s),b=t*t*(3-2*t),i1=(i+1)%f,j1=(j+1)%f;o[y*n+x]=mix(mix(P[j*f+i],P[j*f+i1],a),mix(P[j1*f+i],P[j1*f+i1],a),b);}return o;}
function noise(){const n=256,a=puffs(n,5,1.1),b=puffs(n,11,1.1),c=puffs(n,23,1.1),d=puffs(n,47,1.1),e=soft(n,4),f=soft(n,9),g=soft(n,19),h=soft(n,41),D=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){const w=e[i]*.6+f[i]*.4;D[i*4]=255*cl((a[i]*.56+b[i]*.28+c[i]*.12+d[i]*.04)*(.42+w*.95),0,1);D[i*4+1]=255*cl(e[i]*.5+f[i]*.27+g[i]*.15+h[i]*.08,0,1);D[i*4+2]=255*(1-Math.abs(2*(f[i]*.55+g[i]*.3+h[i]*.15)-1));D[i*4+3]=255*(b[i]*.3+c[i]*.42+d[i]*.28);}return [n,n,D];}
// the skyline of two far ranges: pointed peaks with hollow flanks
function skyline(){const n=1024,D=new Uint8Array(n*4),L=[[],[]];for(let k=0;k<2;k++)for(let i=0;i<(k?17:11);i++)L[k].push([rnd(),(i%4?.3+rnd()*.36:.7+rnd()*.3),.05+rnd()*.075,1.15+rnd()*.7]);
  const J=[40,90,190,400].map(f=>new Float32Array(f).map(rnd)),jag=x=>{let s=0,a=.5;for(const q of J){const u=x*q.length,i=u|0,t=u-i;s+=a*(1-Math.abs(2*mix(q[i%q.length],q[(i+1)%q.length],t)-1));a*=.5;}return s;};
  for(let x=0;x<n;x++)for(let k=0;k<2;k++){let h=.12;for(const [c,H,w,p] of L[k]){let d=Math.abs(x/n-c);d=Math.min(d,1-d);if(d<w)h=Math.max(h,H*Math.pow(1-d/w,p));}D[x*4+k]=255*cl(h*(.82+.24*jag((x/n+k*.37)%1)),0,1);}return [n,1,D];}
// ---------- shaders ----------
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;`,
FULL=HEAD+`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`,
COL=`uniform vec3 uC[8];uniform vec3 uSun;uniform float uP;`,
// sky and clouds, drawn small: the alpha holds how far away the cloud is
SCENE=HEAD+COL+`in vec2 v;out vec4 o;uniform sampler2D N,R;uniform vec3 uCam,uGl;uniform mat3 uM;uniform vec2 uF;uniform float uT,uPx,uQ,uFr;
float H(vec2 p,float l){return 98.*smoothstep(.02,.74,textureLod(N,p*.00118,l).r*.62+textureLod(N,p.yx*.00039+.37,l-1.6).g*.62-.27+textureLod(N,p*.0043+.2,l+1.9).a*.21);}
vec3 air(vec3 d){float e=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uC[2],uC[1],smoothstep(0.,.21,e));c=mix(c,uC[0],smoothstep(.1,.55,e));
  float k=.35+.65*uP,s2=s*s,s8=s2*s2*s2*s2;c*=.72+.28*uP;return c+uC[3]*(s2*s2*.1+s8*s8*.17+pow(s,90.)*.3)*k;}
void main(){vec3 d=normalize(uM*vec3((v*2.-1.)*uF,1.));vec3 a=air(d),c=a;float s=max(dot(d,uSun),0.),far=1.;
  if(d.y>-.03){
    // thin high clouds, combed by the wind, and the light that fans out from the sun
    vec2 q=d.xz/(max(d.y,0.)+.13);float w=texture(N,q*vec2(.13,.036)+vec2(uT*.0012,.1)).g*.62+texture(N,q*vec2(.47,.075)+vec2(uT*.002,.6)).g*.38;c+=mix(uC[3],uC[1],.35)*smoothstep(.5,.8,w)*.42*smoothstep(.02,.2,d.y)*(.35+.65*uP)*(.5+s*.8);
    vec2 r=d.xy/d.z-uSun.xy/uSun.z;float an=atan(r.x,r.y+.0001);float ray=texture(N,vec2(an*.42,uT*.0035)).g*texture(N,vec2(an*.9+.3,.5-uT*.002)).g;c+=uC[3]*smoothstep(.2,.46,ray)*pow(s,14.)*.3*uP;
    c+=uC[3]*smoothstep(.99945,.99968,s)*.9;
    // two far ranges
    float az=d.x/d.z,h1=texture(R,vec2(az*.23+.31+uCam.x*2e-6,.5)).r*.135-.008,h2=texture(R,vec2(az*.31+.62+uCam.x*6e-6,.5)).g*.088-.01;
    for(int i=0;i<2;i++){float h=i==0?h1:h2,m=smoothstep(-uPx*.8,uPx*.8,h-d.y);if(m>0.){float z=(h-d.y)*7.,f=texture(N,vec2(az*(i==0?3.1:4.)+z*.35,z*.55+float(i)*.4)).b;
      vec3 k=mix(uC[7],uC[1],i==0?.62:.3);k=mix(k,uC[4],smoothstep(.55,.95,f)*smoothstep(.55,.0,z)*(.2+.36*uP));k=mix(k,a,(i==0?.5:.3)+.45*smoothstep(.1,-.004,d.y)*(i==0?1.:.9));c=mix(c,k,m);}}
  }
  if(d.y<-.002){
    float top=max((uCam.y-97.)/-d.y,0.),bot=(uCam.y+4.)/-d.y,g=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588238,vec2(.06711056,.00583715))));
    // walk along the look until it meets the cloud, in steps that grow with the distance, then close in on the edge
    top=min(top,12000.);bot=min(bot,top+4600.);float f0=max(top,6.),k0=pow(max(bot,f0+1.)/f0,1./uQ),t=top,b0=f0*(1.+(k0-1.)*g*.45),pr=top,hit=bot;
    for(float i=0.;i<uQ;i++){t=b0;float st=t-t/k0;vec3 p=uCam+d*t;if(p.y<H(p.xz,log2(max(max(t*uPx*.28,st*.11),1.)))){float a0=pr,a1=t,l=log2(max(max(t*uPx*.28,st*.11),1.));for(int j=0;j<4;j++){float m=(a0+a1)*.5;p=uCam+d*m;if(p.y<H(p.xz,l))a1=m;else a0=m;}hit=(a0+a1)*.5;break;}pr=t;b0*=k0;}
    t=hit;vec3 p=uCam+d*t;float l=log2(max(t*uPx*.28,1.));
    vec2 sd=normalize(uSun.xz);float h0=H(p.xz,l),hs=H(p.xz+sd*46.,l),hx=H(p.xz+vec2(34.,0.),l),n=textureLod(N,p.xz*.0062+.1,l+2.4).a*.62+textureLod(N,p.zx*.019+.4,l+4.).r*.5;
    float up=clamp(p.y/84.,0.,1.),cav=clamp(.5+(h0-H(p.xz,l+4.3))*.017,0.,1.),lit=smoothstep(.3,1.12,up*.36+cav*.55+(h0-hs)*.0105+(h0-hx)*.0085+(n-.45)*.42);
    vec3 k=mix(uC[6],uC[5],smoothstep(.05,.8,up*.45+cav*.5+(n-.42)*.42));k=mix(k,uC[4]*.93,lit*(.42+.58*uP));k*=.68+.3*uP;
    float sc=max(dot(normalize(d.xz),sd),0.);k+=uC[3]*lit*(pow(sc,18.)*.2+.03)*(.3+.7*uP);
    // its soft shadow with a faint ring of colours around it
    vec2 e=(p.xz-uGl.xz-vec2(0.,66.))*vec2(1.,.55);float r=length(e);k*=1.-.16*smoothstep(8.,1.5,r)*smoothstep(3500.,300.,t);float rb=r-13.;k+=(vec3(1.,.55,.3)*exp(-pow(rb-2.4,2.)*.16)+vec3(.35,.8,.5)*exp(-rb*rb*.2)+vec3(.3,.4,1.)*exp(-pow(rb+2.4,2.)*.2))*.035;
    float fg=1.-exp(-t/2700.);vec3 hz=air(normalize(vec3(d.x,.008,d.z)));c=mix(k,hz,fg*fg*.35+fg*.65);far=log2(1.+t/20.)/9.;
    c=mix(c,a,smoothstep(-.006,-.002,d.y));}
  o=vec4(c,far);}`,
COPY=HEAD+`in vec2 v;out vec4 o;uniform sampler2D S;uniform float uSat;void main(){vec2 e=.8/vec2(textureSize(S,0));vec3 c=texture(S,v).rgb*.3+(texture(S,v+e).rgb+texture(S,v-e).rgb+texture(S,v+vec2(e.x,-e.y)).rgb+texture(S,v+vec2(-e.x,e.y)).rgb)*.175;c=c*(1.+c*.12)/(1.+c*c*.06);float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(c+(g-.5)/255.,1.);}`,
// things with a shape: peaks, bridge, glider
MV=HEAD+`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;uniform mat4 uW,uV;uniform vec3 uCam;out vec3 vn,vp;out vec4 vc;out float vd;out vec3 vl;void main(){vec4 w=uW*vec4(p,1.);vl=p;vp=w.xyz;vn=mat3(uW)*n;vc=c;vd=distance(w.xyz,uCam);gl_Position=uV*w;}`,
MF=HEAD+COL+`in vec3 vn,vp;in vec4 vc;in float vd;in vec3 vl;out vec4 o;uniform sampler2D N,S;uniform vec2 uRes;uniform vec3 uCam;uniform float uKind,uGlow;void main(){
  vec3 n=normalize(vn),d=normalize(vp-uCam);if(uKind>1.5&&dot(n,d)>0.)n=-n;vec3 L=normalize(vec3(.72,.42,.35)),alb=vc.rgb;float em=0.;
  if(uKind<.5){vec2 u=vl.xz*.0105+vl.y*vec2(.0021,-.0017);float qa=texture(N,u).b,qb=texture(N,u*2.7+.2).b,q=texture(N,u*4.3).g*.45+qa*.3+qb*.25;n=normalize(n+vec3(qa+qb-texture(N,u+vec2(.012,0.)).b-texture(N,u*2.7+vec2(.225,.2)).b,0.,qa+qb-texture(N,u+vec2(0.,.012)).b-texture(N,u*2.7+vec2(.2,.225)).b)*1.1);float sn=smoothstep(.44,.56,n.y*.86+q*.42-.13+(vl.y-120.)*.0005);alb=mix(uC[7]*(.3+q*.85),mix(uC[4],vec3(1.),.5),sn);}
  float li=max(dot(n,L),0.),b=max(dot(n,normalize(vec3(uSun.x,.15,uSun.z))),0.);
  vec3 c=alb*(mix(uC[5],uC[1],.4)*.95+uC[0]*.35)*(.75+.25*uP)+alb*uC[3]*li*(.28+.72*uP)*.95+uC[3]*pow(1.-abs(dot(n,d)),3.)*(.12+b*.5)*uP*(uKind>1.5?.35:.5);
  if(uKind>1.5){c=alb*(.5+.34*uP)*(mix(uC[4],vec3(1.),.4)*.62+uC[3]*(li*.75+.12))+alb*uC[3]*vc.a*.42*(.4+.6*uP);c+=uC[3]*uGlow*.35;}
  float fg=1.-exp(-vd/(uKind<.5?2100.:2600.));float sd=max(dot(d,uSun),0.);vec3 hz=mix(uC[2],uC[1],smoothstep(0.,.21,max(d.y,0.)))*(.72+.28*uP)+uC[3]*(pow(sd,4.)*.1+pow(sd,16.)*.17)*(.35+.65*uP);c=mix(c,hz,fg);
  float a=1.;if(uKind<1.5){vec2 e=1.3/vec2(textureSize(S,0)),u=gl_FragCoord.xy/uRes;float f=(texture(S,u+e).a+texture(S,u-e).a+texture(S,u+vec2(e.x,-e.y)).a+texture(S,u+vec2(-e.x,e.y)).a)*.25;f=20.*(exp2(f*9.)-1.);float w=30.+vd*.1;a=smoothstep(-w*.25,w,f-vd);a*=smoothstep(4.,60.,vp.y)*smoothstep(5200.,4300.,vd);}
  o=vec4(c,1.)*a;}`,
// lights: lanterns, rings, sparks, birds
SV=HEAD+`layout(location=0) in vec4 p;layout(location=1) in vec4 c;layout(location=2) in vec2 k;uniform mat4 uV;uniform mat3 uM;uniform vec3 uCam;out vec2 q;out vec4 vc;out vec2 vk;out float vd;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 r=k.x>.5&&k.x<1.5?vec3(q,0.):uM*vec3(q,0.);vec3 w=p.xyz+r*p.w;vd=distance(w,uCam);vc=c;vk=k;gl_Position=uV*vec4(w,1.);}`,
SF=HEAD+`in vec2 q;in vec4 vc;in vec2 vk;in float vd;out vec4 o;uniform sampler2D S;uniform vec2 uRes;uniform float uT;void main(){float r=length(q),f=20.*(exp2(texture(S,gl_FragCoord.xy/uRes).a*9.)-1.),a=smoothstep(-6.,14.+vd*.03,f-vd);
  if(vk.x<.5){float g=max(1.-r,0.);o=vec4(vc.rgb*(g*g*g*.9+smoothstep(.22,.08,r)*1.2)*vc.a,0.)*a;}
  else if(vk.x<1.5){ // a ring: a thin bright hoop carrying twelve small lanterns
    float e=abs(r-.72),h=exp(-e*e*900.)*.9+exp(-e*e*70.)*.34,an=atan(q.y,q.x)+uT*.25,s=6.2831853/12.,u=(fract(an/s)-.5)*s*.72;float b=length(vec2(u,r-.72));h+=smoothstep(.05,.018,b)*1.6+exp(-b*b*300.)*.8;h*=smoothstep(1.,.86,r);
    o=vec4(vc.rgb*h*vc.a+vc.rgb*vk.y*smoothstep(.74,.0,r)*.5*vc.a,h*.25*vc.a)*a;}
  else if(vk.x<2.5){ // a paper lantern
    vec2 u=q*vec2(3.,2.5);float b=smoothstep(1.,.9,length(vec2(u.x*(1.+.16*u.y),max(abs(u.y)-.35,0.)*1.6))),g=max(1.-r,0.);vec3 k=vc.rgb*(1.15-.35*smoothstep(-.9,1.,u.y));o=vec4(k*b+vc.rgb*g*g*g*.55,b*.95)*vc.a*a;}
  else { // a bird: two bent wings
    float x=abs(q.x),y=q.y-vk.y*(x*1.1-x*x*.55)*.9+.1,w=(.13*(1.-x)+.012)*step(x,.97);float b=smoothstep(w+.05,w,abs(y))+smoothstep(.13,.07,length(vec2(q.x*1.,y*1.2)));o=vec4(vc.rgb,1.)*min(b,1.)*vc.a*a;}}`,
// the place that waits behind the clouds, the mist one flies through, and its opening
HOLE=HEAD+COL+`in vec2 v;out vec4 o;uniform sampler2D N;uniform float uA,uT,uH,uRim;uniform vec2 uAt;void main(){vec2 q=(v-uAt)*vec2(uA,1.)*vec2(.8,1.18);float r=length(q),w=texture(N,q*.36+vec2(uT*.004,.1)).r*.5+texture(N,q*.8+vec2(.3,uT*.006)).r*.3+texture(N,q*1.9-uT*.004).a*.2,x=uH*1.12-w*(.1+uH*.4)-r+.01,on=smoothstep(.0,.05,uH);
  float h=smoothstep(-.05,.09,x)*on;if(uRim<.5)o=vec4(0.,0.,0.,1.-h);else{float a=smoothstep(-.2,.0,x)*smoothstep(.16,.02,x)*on*.8;o=vec4(mix(uC[5],uC[4],smoothstep(.1,.75,w+x*1.2))*(.7+.3*uP),1.)*a;}}`,
MIST=HEAD+`in vec2 v;out vec4 o;uniform sampler2D N;uniform vec3 uA,uB;uniform vec2 uAt;uniform float uAs,uT,uK,uClear;void main(){vec2 q=(v-uAt)*vec2(uAs,1.);float r=length(q)+.02,z=-.13*log(r);vec2 d=q/r;
  float a=texture(N,d*.21+vec2(z*.5+uT*.55)).r*.55+texture(N,q*.55+uT*.05).g*.45,b=mix(texture(N,q*(1.1-uClear*.35)+.4).g*.62+texture(N,d*.3+z+uT*.5).a*.38,texture(N,q*(.62-uClear*.2)+.4).g*.66+texture(N,q*(1.5-uClear*.5)+.2).r*.34,step(.0001,uClear));
  float m=smoothstep(1.05-uK*1.35,1.5-uK*1.5+.02,a+r*.12);vec3 c=mix(uB,uA,clamp(.35+b*.8-r*.25,0.,1.));float t=1.-smoothstep(uClear*1.75-.5,uClear*1.75-.02,b+r*.18+.02);o=vec4(c,1.)*m*(uClear>0.?1.-t:1.);}`;
// ---------- shapes ----------
const VN=new Float32Array(4096).map(rnd),vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),q=(m,n)=>VN[((n&63)<<6)|(m&63)];return mix(mix(q(i,j),q(i+1,j),a),mix(q(i,j+1),q(i+1,j+1),a),b);};
function peak(k){ // a mountain: hollow faces between a few sharp ridges that run up to one point, worn by smaller ridges
  const A=84,R=40,P=[],I=[],s=k*2.4+1,rf=(x,y)=>{let o=0,a=.5;for(let i=0;i<5;i++){o+=a*(1-Math.abs(2*vn(x,y)-1));x=x*2.03+7.1;y=y*2.03+3.3;a*=.5;}return o;},NR=[4,3,5][k];
  const h=(x,z)=>{const wx=x+(vn(x*3+s,z*3)-.5)*.2,wz=z+(vn(x*3,z*3+s+9)-.5)*.2,r0=Math.hypot(x,z),q=Math.min(1,r0*5),X=mix(x,wx,q),Z=mix(z,wz,q),r=Math.hypot(X,Z),a=Math.atan2(Z,X)+s,c=Math.pow(Math.abs(Math.sin(a*NR/2)),.75),e=Math.max(0,1-r*(1+.42*c)),v=rf(X*3.4+s*5,Z*3.4+s*3)-.62;
    return Math.pow(e,1.32)*.92+v*.44*Math.min(1,r*3.6)*Math.min(1,(1-r0)*2.2)*(.35+e)+(k===2?.2*Math.pow(Math.max(0,1-Math.hypot(X-.24,Z+.1)*3.1),1.2):0);};
  for(let i=0;i<=R;i++)for(let j=0;j<=A;j++){const r=Math.pow(i/R,1.3),a=j/A*6.28318,x=Math.cos(a)*r,z=Math.sin(a)*r,e=.013,nx=(h(x-e,z)-h(x+e,z))*370,nz=(h(x,z-e)-h(x,z+e))*370,ny=2*e*290,l=Math.hypot(nx,ny,nz);P.push(x*290,h(x,z)*370,z*290,nx/l,ny/l,nz/l,1,1,1,0);if(i<R&&j<A){const q=i*(A+1)+j;I.push(q,q+1,q+A+1,q+1,q+A+2,q+A+1);}}return [P,I];}
function box(P,I,x0,y0,z0,x1,y1,z1,c,t=1){const X=[x0,x1],Y=[y0,y1],Z=[z0,z1],mx=(x0+x1)/2,mz=(z0+z1)/2;for(const [n,q] of [[[1,0,0],[1,3,7,5]],[[-1,0,0],[0,4,6,2]],[[0,1,0],[2,6,7,3]],[[0,-1,0],[0,1,5,4]],[[0,0,1],[4,5,7,6]],[[0,0,-1],[0,2,3,1]]]){const b=P.length/10;for(const v of q){const up=v>>1&1,k=up?t:1;P.push(mx+(X[v&1]-mx)*k,Y[up],mz+(Z[v>>2]-mz)*k,...n,...c,0);}I.push(b,b+1,b+2,b,b+2,b+3);}}
const PYL=[0,330,660],SPAN=165;function bridge(){const P=[],I=[],L=[],c=[.62,.5,.55],d=[.5,.4,.5];box(P,I,-7,107,-SPAN,7,110,660+SPAN,d);
  for(const z of PYL){for(const s of [-1,1]){box(P,I,s*9-2.2,-20,z-3.6,s*9+2.2,222,z+3.6,c,.62);}box(P,I,-9,101,z-2.5,9,106,z+2.5,c);box(P,I,-8,186,z-1.6,8,191,z+1.6,c);box(P,I,-7.5,211,z-1.6,7.5,216,z+1.6,c);
    for(const s of [-1,1])for(let i=1;i<=11;i++)for(const e of [-1,1])L.push(s*7.6,218-i*2.7,z,0,1,0,.95,.8,.75,0,s*7,110,z+e*i*14.6,0,1,0,.95,.8,.75,0);}return [P,I,L];}
function glider(){const P=[],I=[],L=[],n=26,M=8,W=(u,v,up)=>{const th=u*1.02,R=5.5,ch=3.5*(1-.5*Math.pow(Math.abs(u),3.2)),z=(.36-v)*ch+(-.55*u*u),t=.5*ch/3.5*(up?1:-.28)*Math.sqrt(v)*(1-v)*2.6+(up?.1*Math.abs(Math.sin((u+1)/2*n*Math.PI))*(1-v*.6):0);return [Math.sin(th)*(R+t),Math.cos(th)*(R+t)+2.5+z*.36,z];};
  const col=u=>{const q=Math.abs(u);return q>.86?[.55,.17,.42]:q>.74?[1,.93,.8]:q>.42?[.97,.42,.17]:q>.34?[1,.93,.8]:q>.1?[.99,.56,.2]:[1,.93,.8];};
  for(const up of [1,0])for(let c=0;c<n;c++){const u0=c/n*2-1,c1=col((c+.5)/n*2-1);for(let s=0;s<2;s++)for(let j=0;j<M;j++){const a=u0+s/n,b=a+1/n,v0=j/M,v1=(j+1)/M,q=[W(a,v0,up),W(b,v0,up),W(b,v1,up),W(a,v1,up)],e=[0,1,2].map(i=>q[1][i]-q[0][i]),f=[0,1,2].map(i=>q[3][i]-q[0][i]),N=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...N)*(up?-1:1)||1,k=P.length/10,dk=j===M-1?.8:1;for(const p of q)P.push(...p,N[0]/l,N[1]/l,N[2]/l,c1[0]*dk,c1[1]*dk,c1[2]*dk,up?.5:1);I.push(k,k+1,k+2,k,k+2,k+3);}}
  for(const s of [-1,1])for(const u of [.08,.26,.45,.62,.8,.95])for(const v of [.12,.6]){const p=W(s*u,v,0);L.push(s*.34,-.15,v>.4?-.1:.1,0,1,0,.9,.8,.78,.4,...p,0,1,0,.9,.8,.78,.4);}
  const ball=(x,y,z,a,b,c,co,rx=0)=>{const k=P.length/10,U=12,V=8,cs=Math.cos(rx),sn=Math.sin(rx);for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const t=j/V*Math.PI,f=i/U*6.28318,X=Math.sin(t)*Math.cos(f),Y=Math.cos(t),Z=Math.sin(t)*Math.sin(f),yy=Y*b*cs-Z*c*sn,zz=Y*b*sn+Z*c*cs;P.push(x+X*a,y+yy,z+zz,X,Y*cs-Z*sn,Y*sn+Z*cs,...co,.1);if(j<V&&i<U){const q=k+j*(U+1)+i;I.push(q,q+1,q+U+1,q+1,q+U+2,q+U+1);}}};
  ball(0,-1.15,.35,.36,.34,1.05,[.2,.17,.3],-.2);ball(0,-.72,-.16,.29,.5,.25,[.95,.47,.22],.22);ball(0,-.95,-.42,.3,.42,.26,[.27,.2,.38]);ball(0,-.02,-.05,.19,.21,.21,[1,.95,.86]);for(const s of [-1,1]){ball(s*.38,-.34,0,.09,.36,.09,[.95,.47,.22],.1);ball(s*.42,-.02,.03,.075,.09,.075,[.85,.62,.48]);}
  return [P,I,L];}
// ---------- the scene ----------
root.BGSky=function(canvas,post){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'});if(!gl)return null;
  const prog=(a,b)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);p[t]=h;}gl.linkProgram(p);p.u={};return p;};
  const U=(p,n)=>n in p.u?p.u[n]:(p.u[n]=gl.getUniformLocation(p,n));
  // the sky first, so that it stands there at once; everything that flies in it is made after the first picture
  const G={scene:prog(FULL,SCENE),copy:prog(FULL,COPY)},sane=()=>{for(const k in G)if(!gl.getProgramParameter(G[k],gl.LINK_STATUS)&&!gl.isContextLost()){post({t:'fail',m:k+' '+gl.getProgramInfoLog(G[k])+' '+gl.getShaderInfoLog(G[k][gl.FRAGMENT_SHADER])+gl.getShaderInfoLog(G[k][gl.VERTEX_SHADER])});return false;}return true;};if(!sane())return null;
  const rest=()=>{PK=[0,1,2].map(k=>mesh(peak(k)));BR=mesh(bridge());GL=mesh(glider());Object.assign(G,{mesh:prog(MV,MF),spr:prog(SV,SF),hole:prog(FULL,HOLE),mist:prog(FULL,MIST)});return sane();};
  const tex=(w,h,d,mip)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,d);const w_=d?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w_);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w_);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t;};
  const N=tex(...noise(),true),R=tex(...skyline(),false),S=tex(4,4,null,false),fb=gl.createFramebuffer();
  const mesh=([P,I,L])=>{const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L?P.concat(L):P),gl.STATIC_DRAW);[3,3,4].reduce((o,n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o);return o+n*4;},0);const i=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);return {v,n:I.length,l0:P.length/10,l:L?L.length/10:0};};
  const empty=gl.createVertexArray();let PK,BR,GL;
  const MAXS=240,SD=new Float32Array(MAXS*10),sv=gl.createVertexArray(),sb=gl.createBuffer();gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,SD.byteLength,gl.DYNAMIC_DRAW);[4,4,2].reduce((o,n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o);gl.vertexAttribDivisor(i,1);return o+n*4;},0);gl.bindVertexArray(null);
  // state of the flight
  let W=2,H=2,dpr=1,lv=0,alive=true,frames=0,raf=0,last=0,t=0,slow=16,cool=0,ups=0,pal=PAL.naya.map(lin),trip=false,p=0,pt=0,dive=0,clear=0,first=true,white=false,glow=0;
  const LV=[[.75,2],[.6,1.5],[.5,1.25],[.42,1],[.34,1],[.26,.8],[.2,.66]],g={x:0,y:112,z:0,vx:0,vy:0,roll:0,sw:0},cam={x:0,y:117,roll:0,pitch:0},inp={x:0,y:0,at:-9};
  const rings=[],sparks=[],lamps=[],birds=[],peaks=[];let ringZ=150,ringX=0,brZ=420;
  for(let i=0;i<46;i++)lamps.push({x:(rnd()-.5)*620,y:60+rnd()*150,z:60+rnd()*900,s:rnd()*6.28,v:1.6+rnd()*2.6});
  for(let i=0;i<15;i++){const k=Math.ceil(i/2)*(i%2?1:-1);birds.push({x:k*6+(rnd()-.5)*3,y:-Math.abs(k)*2.4+(rnd()-.5)*2,z:-Math.abs(k)*5,p:rnd()*6});}const flock={x:-60,y:138,z:240};
  const putPeak=(q,z)=>{const s=rnd()<.5?-1:1;q.k=rnd()*3|0;q.s=.62+rnd()*.95;q.x=g.x+s*(250*q.s*.75+70+rnd()*rnd()*1100);q.z=z;q.y=-75-rnd()*45;q.a=rnd()*6.28;};
  for(let i=0;i<9;i++){peaks.push({});putPeak(peaks[i],620+i*430);}Object.assign(peaks[0],{k:0,s:1.1,x:430,z:1150,y:-60,a:.6});Object.assign(peaks[1],{k:2,s:1.45,x:-560,z:2100,y:-70,a:2.2});Object.assign(peaks[2],{k:1,s:.8,x:215,z:820,y:-95,a:4});
  const lvl=()=>LV[Math.min(lv,LV.length-1)];
  function size(){let [s,c]=lvl();s*=W<H?1.15:1;s*=Math.min(1,Math.sqrt(48e4/(W*H*s*s)));const k=Math.min(dpr,c,Math.sqrt(24e5/(W*H)));canvas.width=Math.max(2,Math.round(W*k));canvas.height=Math.max(2,Math.round(H*k));S.w=Math.max(2,Math.round(W*s));S.h=Math.max(2,Math.round(H*s));gl.bindTexture(gl.TEXTURE_2D,S);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,S.w,S.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,S,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
  function fly(dt){
    p+=(pt-p)*(1-Math.exp(-dt*1.6));const w=t-inp.at<3.5&&!dive,dv=dive?Math.min(1,(t-dive)/1.15):0,sp=(trip?46:33)*(1+dv*dv*3.2);
    // steered by hand, or by itself towards the next ring
    let n=rings.find(r=>r.z>g.z+4&&!r.hit),sx=0,sy=0;if(w){sx=inp.x;sy=inp.y;}else if(!dive){const eta=n?Math.max(.8,(n.z-g.z)/sp):1;sx=n?cl((n.x-g.x)/eta/22,-.8,.8):0;sx+=Math.sin(t*.5)*.07;sy=n?cl((n.y+3.2-g.y)/eta/9,-.7,.7):Math.sin(t*.4)*.3;}
    g.vx+=(sx*24-g.vx)*(1-Math.exp(-dt*1.9));g.vy+=(sy*10-g.vy)*(1-Math.exp(-dt*1.7));g.x+=g.vx*dt;g.y=dive?g.y-dv*62*dt:cl(g.y+g.vy*dt,102,133);g.z+=sp*dt;g.roll+=(-g.vx*.031-g.roll)*(1-Math.exp(-dt*3));g.sw=Math.sin(t*1.3)*.025-g.vx*.004;
    const f=1-Math.exp(-dt*(W<H?4.2:2.4));cam.x+=(g.x*1-cam.x)*f;cam.y+=(g.y+4.6-cam.y)*(1-Math.exp(-dt*(dive?6:1.8)));cam.roll+=(g.roll*.16-cam.roll)*f;cam.pitch=(.052+Math.sin(t*.21)*.006)*(1-dv)-dv*.3;
    while(ringZ<g.z+620){ringZ+=trip?150:118;ringX=cl(ringX+(rnd()-.5)*62,g.x-60,g.x+60);rings.push({x:ringX,y:106+rnd()*17,z:ringZ,hit:0});}
    while(rings.length&&rings[0].z<g.z-60)rings.shift();
    for(const r of rings)if(!r.hit&&!r.past&&r.z<g.z){r.past=1;if(Math.hypot(r.x-g.x,r.y+3.2-g.y)<8.5){r.hit=t;glow=1;post({t:'ring'});for(let i=0;i<34;i++){const a=rnd()*6.28,q=5+rnd()*13;sparks.push({x:r.x+Math.cos(a)*6.5,y:r.y+Math.sin(a)*6.5,z:r.z+4,vx:Math.cos(a)*q,vy:Math.sin(a)*q+3,vz:sp*(.86+rnd()*.5),t:.7+rnd()*.9,a:1});}}}
    glow*=Math.exp(-dt*1.9);for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.a-=dt/s.t;if(s.a<=0){sparks.splice(i,1);continue;}s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.vx*=.985;s.vy=s.vy*.985-3.5*dt;}
    for(const l of lamps){l.y+=l.v*dt;if(l.z<g.z-20||l.y>235){l.z=l.y>235?g.z+100+rnd()*800:g.z+700+rnd()*300;l.y=50+rnd()*70;l.x=g.x+(rnd()-.5)*(l.z-g.z<300?340:700);}}
    flock.z+=(sp-5)*dt;flock.x+=6*dt;flock.y+=Math.sin(t*.3)*dt;if(flock.z<g.z+50||flock.x>g.x+260){flock.z=g.z+420;flock.x=g.x-240;flock.y=128+rnd()*24;}
    for(const q of peaks)if(q.z<g.z-150)putPeak(q,g.z+3900+rnd()*300);if(brZ+900<g.z)brZ=g.z+2200;
  }
  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
  const model=(x,y,z,s,ry,rx=0,rz=0)=>{const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);return new Float32Array([s*(a*e+b*d*f),s*c*f,s*(-b*e+a*d*f),0,s*(-a*f+b*d*e),s*c*e,s*(b*f+a*d*e),0,s*b*c,-s*d,s*a*c,0,x,y,z,1]);};
  function draw(){
    const as=W/H,tn=Math.tan((as<.9?64:52)*Math.PI/360),cz=g.z-(as<.9?43:36),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),yaw=cl(g.vx*.0016,-.05,.05),cy=Math.cos(yaw),sy=Math.sin(yaw);
    let F=[sy*cp,sp,cy*cp],X=[cy,0,-sy],Y=[-sy*sp,cp,-cy*sp];const cr=Math.cos(cam.roll),sr=Math.sin(cam.roll),X2=X.map((v,i)=>v*cr+Y[i]*sr),Y2=Y.map((v,i)=>v*cr-X[i]*sr);
    const M=new Float32Array([...X2,...Y2,...F]),C=[cam.x,cam.y,cz],e=-.018+.132*ss(0,1,p),az=as<.9?.13:.24,q=1/Math.hypot(az,e,1),sun=[az*q,e*q,q];
    const d3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nr=1,fr=7000,VP=mul(new Float32Array([1/(tn*as),0,0,0,0,1/tn,0,0,0,0,(fr+nr)/(fr-nr),1,0,0,-2*fr*nr/(fr-nr),0]),new Float32Array([X2[0],Y2[0],F[0],0,X2[1],Y2[1],F[1],0,X2[2],Y2[2],F[2],0,-d3(X2,C),-d3(Y2,C),-d3(F,C),1]));
    const pc=new Float32Array(pal.flat()),use=P=>{gl.useProgram(P);gl.uniform3fv(U(P,'uC'),pc);gl.uniform3fv(U(P,'uSun'),sun);gl.uniform1f(U(P,'uP'),ss(0,1,p));gl.uniform3fv(U(P,'uCam'),C);gl.uniform1f(U(P,'uT'),t);gl.uniform1i(U(P,'N'),0);gl.uniform1i(U(P,P===G.scene?'R':'S'),1);gl.uniform2f(U(P,'uRes'),canvas.width,canvas.height);gl.uniformMatrix4fv(U(P,'uV'),false,VP);gl.uniformMatrix3fv(U(P,'uM'),false,M);},full=()=>{gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);};
    const mist=()=>{const m=dive?ss(.18,.98,(t-dive)/1.15):0,c=clear>0?1-Math.pow(1-cl((t-clear)/(trip?1.3:1.7),0,1),1.5):0;if(m<=0||c>=1)return;gl.disable(gl.DEPTH_TEST);use(G.mist);const A=pal[4],D=pal[3];gl.uniform3f(U(G.mist,'uA'),mix(A[0],1,.55),mix(A[1],1,.55),mix(A[2],1,.5));gl.uniform3f(U(G.mist,'uB'),mix(D[0],A[0],.4),mix(D[1],A[1],.4),mix(D[2],A[2],.4));gl.uniform2f(U(G.mist,'uAt'),.5,.44);gl.uniform1f(U(G.mist,'uAs'),as);gl.uniform1f(U(G.mist,'uK'),clear?1:m);gl.uniform1f(U(G.mist,'uClear'),c);full();};
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,N);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    // the mist clears: only the mist is left of the picture, and the real world shows through it
    if(clear){gl.bindTexture(gl.TEXTURE_2D,S);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);mist();return;}
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,S.w,S.h);use(G.scene);gl.uniform2f(U(G.scene,'uF'),tn*as,tn);gl.uniform1f(U(G.scene,'uPx'),2*tn/S.h);gl.uniform1f(U(G.scene,'uFr'),frames%16);gl.uniform1f(U(G.scene,'uQ'),lv<3?18:lv<5?14:11);gl.uniform3f(U(G.scene,'uGl'),g.x,g.y,g.z);full();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,S);
    use(G.copy);full();if(!G.mesh)return;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);
    const put=(m,w,kind)=>{gl.uniformMatrix4fv(U(G.mesh,'uW'),false,w);gl.uniform1f(U(G.mesh,'uKind'),kind);gl.uniform1f(U(G.mesh,'uGlow'),glow);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);if(m.l)gl.drawArrays(gl.LINES,m.l0,m.l);};
    use(G.mesh);for(const k of [...peaks].sort((a,b)=>b.z-a.z))if(k.z>g.z-60)put(PK[k.k],model(k.x,k.y,k.z,k.s,k.a),0);put(BR,model(-118,0,brZ,1,.05),1);
    const L=trip?mix(.1,.42,ss(0,1,p)):0;if(L){gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.ZERO,gl.SRC_ALPHA);use(G.hole);gl.uniform1f(U(G.hole,'uA'),as);gl.uniform1f(U(G.hole,'uH'),L*(as<.9?.72:1)*ss(0,1.2,t));gl.uniform2f(U(G.hole,'uAt'),.5,.66);gl.uniform1f(U(G.hole,'uRim'),0);full();gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(U(G.hole,'uRim'),1);full();gl.enable(gl.DEPTH_TEST);use(G.mesh);}
    // lights, far ones first
    let n=0;const B=[];const add=(x,y,z,s,r,gg,b,a,k,o=0)=>B.push([x,y,z,s,r,gg,b,a,k,o]);
    for(const l of lamps){const d=l.z-cz,a=ss(40,110,d)*ss(1050,800,d)*(.8+.2*Math.sin(t*2.1+l.s));add(l.x+Math.sin(t*.4+l.s)*4,l.y,l.z,d>300?4.2:3.2,1,.66,.32,a,2);}
    for(const r of rings){const d=r.z-g.z,h=r.hit?t-r.hit:0,a=r.hit?Math.max(0,1-h*1.7):ss(-14,0,d)*ss(600,380,d);if(a>0)add(r.x,r.y,r.hit?r.z+h*30:r.z,(r.hit?9.5+h*16:9.5),1,.76,.46,a,1,r.hit?Math.max(0,.6-h*1.5):0);}
    for(const b of birds)add(flock.x+b.x,flock.y+b.y,flock.z+b.z,2.5,pal[6][0]*.7,pal[6][1]*.7,pal[6][2]*.8,.85*ss(420,330,flock.z-g.z),3,Math.sin(t*5.5+b.p)*.8*(Math.sin(t*.5+b.p*.3)>-.2?1:.25)+.35);
    if(brZ-200<g.z+1500)for(let i=0;i<16;i++)for(const s of [-1,1]){const z=brZ-150+i*60;if(z>cz+8)add(-118+s*6.4+(z-brZ)*.05,113.5,z,2.6,1,.78,.45,.8*ss(1500,900,z-cz),0);}
    for(const s of sparks)add(s.x,s.y,s.z,.75,1,.8,.48,s.a*1.3,0);B.sort((a,b)=>b[2]-a[2]);
    const lights=(from,to)=>{const m=Math.min(MAXS,to-from);if(m<=0)return;for(let i=0;i<m;i++)SD.set(B[from+i],i*10);use(G.spr);gl.depthMask(false);gl.bindVertexArray(sv);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferSubData(gl.ARRAY_BUFFER,0,SD,0,m*10);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m);gl.depthMask(true);};
    const cut=B.findIndex(b=>b[2]<g.z),mid=cut<0?B.length:cut;lights(0,mid);use(G.mesh);put(GL,model(g.x,g.y+Math.sin(t*1.1)*.25,g.z,1,g.vx*.012,-.06+g.vy*.012+(dive?Math.min(.5,(t-dive)*.5):0),g.roll+g.sw),2);lights(mid,B.length);
    mist();
  }
  const next=root.requestAnimationFrame?f=>root.requestAnimationFrame(f):f=>setTimeout(()=>f(performance.now()),16);
  function loop(now){raf=0;if(!alive)return;const real=Math.min(1500,now-(last||now-16));last=now;let dt=real/1000;t+=dt;if(clear===-1)clear=t;while(dt>0){const s=Math.min(.034,dt);fly(s);dt-=s;}
    draw();frames++;if(!G.mesh&&!rest()){alive=false;return;}if(dive&&!white&&t-dive>1.12){white=true;post({t:'white'});}if(first){first=false;post({t:'first'});}if(frames%10===0)post({t:'n',n:frames,lv,ms:Math.round(slow)});
    // slower than the screen: draw the clouds smaller; fast for long: one step larger again, but only twice
    slow+=(Math.min(real,250)-slow)*(real>70?.4:.12);if(++cool>(real>70?3:14)&&frames>2){if(slow>23&&lv<LV.length-1){lv+=slow>110?3:slow>60?2:1;lv=Math.min(lv,LV.length-1);cool=0;slow=17;size();}else if(slow<17.6&&lv>0&&cool>240&&ups<2){ups++;lv--;cool=0;size();}}
    if(clear>0&&t-clear>2)return stop();raf=next(loop);}
  function stop(){if(!alive)return;alive=false;const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();post({t:'end'});}
  canvas.addEventListener&&canvas.addEventListener('webglcontextlost',e=>{e.preventDefault&&e.preventDefault();if(alive){alive=false;post({t:'fail',m:'lost'});}});
  return {msg(m){switch(m.t){case 'go':W=m.w;H=m.h;dpr=m.dpr;pal=(PAL[m.pal]||PAL.naya).map(lin);trip=!!m.trip;lv=m.lv||0;if(trip){pt=0;brZ=1e5;}size();loop(performance.now());break;
    case 'size':W=m.w;H=m.h;dpr=m.dpr;size();break;case 'in':inp.x=m.x;inp.y=m.y;inp.at=t;break;case 'p':pt=Math.max(pt,m.k);break;case 'set':p=pt=m.k;if(clear===-1)clear=t;for(let i=0;i<(m.s||0)*30;i++){t+=1/30;fly(1/30);}break;case 'dive':if(!dive){dive=t||.001;pt=1;}break;case 'clear':if(!clear){dive=dive||t-9;clear=-1;}break;case 'stop':stop();}}};
};
if(typeof document==='undefined'){let s=null;root.onmessage=e=>{const m=e.data;if(m.t==='go'){try{s=root.BGSky(m.canvas,x=>root.postMessage(x));}catch(x){root.postMessage({t:'fail',m:String(x)});return;}if(!s){root.postMessage({t:'fail',m:'no webgl'});return;}}s&&s.msg(m);};}
})(self);

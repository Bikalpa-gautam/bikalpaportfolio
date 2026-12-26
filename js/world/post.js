import * as THREE from 'three';
// What happens after the scene is drawn. The scene goes into a picture with its depth, and from the two follow the soft shadow
// where things touch, reflections on the lakes, glow, light shafts, blur with speed, depth of field for photos and the camera looks.
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk=(fragmentShader,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;\n'+fragmentShader,uniforms:Object.fromEntries(Object.entries(u).map(([k,x])=>[k,{value:x}])),depthTest:false,depthWrite:false,fog:false});
export const LOOKS=['none','film','ink','blueprint'];
const LIN='uniform sampler2D dp;uniform vec2 nf;float lz(vec2 u){float z=texture2D(dp,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}\n';
export function post(renderer,touch=false){
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene();quad.frustumCulled=false;sc.add(quad);
  const px=new THREE.Vector2(),size=new THREE.Vector2(),sunP=new THREE.Vector3(),nf=new THREE.Vector2(.4,7000),VP=new THREE.Matrix4(),IVP=new THREE.Matrix4(),rt=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false});
  // drawn exactly as it would be on screen (tone mapped, sRGB), only into a texture
  const scn=new THREE.WebGLRenderTarget(4,4,{samples:touch?2:4,colorSpace:THREE.SRGBColorSpace,generateMipmaps:false});scn.isXRRenderTarget=true;scn.texture.internalFormat='RGBA8';scn.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
  // the same without readable depth, for when nothing asks for it: much less to move around on a phone
  const flat=new THREE.WebGLRenderTarget(4,4,{samples:touch?2:4,colorSpace:THREE.SRGBColorSpace,generateMipmaps:false});flat.isXRRenderTarget=true;flat.texture.internalFormat='RGBA8';
  const A=rt(),B=rt(),C=rt(),D=rt(),R=rt(),O=rt(),O2=rt(),W=rt();
  const bright=mk(`uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=(texture2D(t,v+p*vec2(1.,1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,-1.)).rgb)*.25;
    float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,1.,l),1.);}`,{t:scn.texture,p:px,th:.8});
  const blur=mk(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;for(int i=1;i<5;i++){float f=float(i),w=i==1?.1946:i==2?.1216:i==3?.0541:.0162;c+=(texture2D(t,v+d*f).rgb+texture2D(t,v-d*f).rgb)*w;}gl_FragColor=vec4(c,1.);}`,{t:null,d:new THREE.Vector2()});
  const shafts=mk(`uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-v)*.036,q=v;vec3 c=vec3(0.);float w=1.;for(int i=0;i<24;i++){q+=d;c+=texture2D(t,clamp(q,0.,1.)).rgb*w;w*=.94;}gl_FragColor=vec4(c/13.*(.12+.88*smoothstep(.02,.24,length((s-v)*vec2(1.6,1.)))),1.);}`,{t:null,s:new THREE.Vector2()});
  // how much sky a point can see: sample a spiral round it and count what stands in front
  const ao=mk(LIN+`uniform vec2 p,ta,fp;uniform float R;
    // where exactly the depth was measured: on a wall seen at a slant half a pixel already matters
    vec3 vp(vec2 u){u=(floor(u/fp)+.5)*fp;float z=lz(u);return vec3((u*2.-1.)*ta*z,-z);}
    void main(){float z=lz(v);if(z>260.){gl_FragColor=vec4(1.);return;}vec3 P=vp(v),px1=vp(v+vec2(p.x,0.)),px2=vp(v-vec2(p.x,0.)),py1=vp(v+vec2(0.,p.y)),py2=vp(v-vec2(0.,p.y));
      // wires and birds, thinner than a pixel, touch nothing
      float th=.6+.02*z;if(P.z-px1.z>th&&P.z-px2.z>th||P.z-py1.z>th&&P.z-py2.z>th){gl_FragColor=vec4(1.);return;}
      vec3 dx=abs(px1.z-P.z)<abs(P.z-px2.z)?px1-P:P-px2,dy=abs(py1.z-P.z)<abs(P.z-py2.z)?py1-P:P-py2,N=normalize(cross(dx,dy));
      float r=R*(1.+z*.022),a=fract((mod(floor(gl_FragCoord.x),4.)*4.+mod(floor(gl_FragCoord.y),4.))*.4375+mod(floor(gl_FragCoord.x),4.)*.0625)*6.2832,o=0.;vec2 sr=min(r/(z*ta)*.5,vec2(.12));
      for(int i=0;i<NA;i++){float k=(float(i)+.5)/float(NA);a+=2.39996;vec2 u=v+vec2(cos(a),sin(a))*sr*sqrt(k);vec3 d=vp(u)-P;float l=dot(d,d);o+=max(0.,dot(d,N)-.004*z-.035)/(l+.09)*smoothstep(r*r*2.2,r*r*.3,l);}
      float s=clamp(1.-o*r*1.5/float(NA),0.,1.);gl_FragColor=vec4(mix(s,1.,smoothstep(140.,260.,z)),0.,0.,1.);}`,{dp:scn.depthTexture,nf,p:new THREE.Vector2(),fp:new THREE.Vector2(.001,.001),ta:new THREE.Vector2(),R:.95});
  const aob=mk(LIN+`uniform sampler2D t;uniform vec2 p;float sl(vec2 d,float z){float a=lz(v+d)-z,b=z-lz(v-d);return abs(a)<abs(b)?a:b;}
    // a wall seen at a slant goes on into the distance from one pixel to the next: that is no edge
    void main(){float z=lz(v),s=1e-3,w=1e-3;vec2 g=vec2(sl(vec2(p.x,0.),z),sl(vec2(0.,p.y),z));for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 e=vec2(float(i),float(j))+.5,u=v+e*p;float q=exp(-abs(lz(u)-z-dot(e,g))/(z*.02+.05));s+=texture2D(t,u).r*q;w+=q;}gl_FragColor=vec4(s/w,0.,0.,1.);}`,{t:O.texture,dp:scn.depthTexture,nf,p:new THREE.Vector2()});
  // water writes no alpha and a wet road only some, so the pass knows where to look; from there march along the mirrored view through the depth picture
  const mirror=mk(LIN+`uniform sampler2D t;uniform mat4 vp,ivp;uniform vec3 eye;uniform float T;
    vec3 prj(vec3 q){vec4 c=vp*vec4(q,1.);return vec3(c.xy/c.w*.5+.5,c.w);}
    void main(){gl_FragColor=vec4(0.);float m=1.-texture2D(t,v).a;if(m<.25)return;float d=texture2D(dp,v).r;vec4 h=ivp*vec4(v*2.-1.,d*2.-1.,1.);vec3 P=h.xyz/h.w,V=normalize(P-eye);float far=distance(P,eye),lake=smoothstep(.93,.99,m);
      vec2 q=P.xz;vec3 N=normalize(vec3((sin(q.x*.9+T*1.1)+sin(q.x*.37-q.y*.61+T*.8)+.6*sin(q.y*2.3+q.x*1.7-T*1.9))*.017,1.,(sin(q.y*.83-T*.9)+sin(q.y*.43+q.x*.71+T*.7)+.6*sin(q.x*2.1-q.y*1.3+T*1.7))*.017)*vec3(lake/(1.+far*.03+far*far*.0004),1.,lake/(1.+far*.03+far*far*.0004)));
      vec3 r=reflect(V,N);r.y=max(r.y,.004);float s=.9+far*.012,last=0.;vec2 hit=vec2(-1.);for(int i=0;i<NM;i++){vec3 c=prj(P+r*s);if(c.z<=0.||c.x<0.||c.x>1.||c.y<0.||c.y>1.)break;float z=lz(c.xy);if(c.z>z&&c.z-z<s*.42+2.5&&texture2D(dp,c.xy).r<.99999&&texture2D(t,c.xy).a>.45){float a=last,b=s;for(int k=0;k<5;k++){float e=(a+b)*.5;vec3 g=prj(P+r*e);if(g.z>lz(g.xy))b=e;else a=e;}hit=prj(P+r*b).xy;break;}last=s;s*=GM;}
      // far out the steps are long and miss thin things: take what stands behind the water there, whatever its depth
      if(hit.x<0.&&lake>.5&&far>18.)for(int i=1;i<5;i++){vec3 c=prj(P+r*far*(.18*float(i*i)));if(c.z>0.&&c.x>0.&&c.x<1.&&c.y<1.&&texture2D(dp,c.xy).r<.99999&&lz(c.xy)>far*.97&&texture2D(t,c.xy).a>.45){hit=c.xy;break;}}
      if(hit.x<0.)return;vec4 c=texture2D(t,hit);if(lake<.5){float w=1.;for(int k=1;k<5;k++){float o=float(k)*(.004+.022*(1.-m));c.rgb+=(texture2D(t,hit+vec2(0.,o)).rgb+texture2D(t,hit-vec2(0.,o)).rgb)*(1.-float(k)*.17);w+=2.*(1.-float(k)*.17);}c.rgb*=1.25/w;}float F=.05+.95*pow(1.-clamp(dot(-V,N),0.,1.),3.6),e=smoothstep(0.,.07,hit.x)*smoothstep(1.,.93,hit.x)*smoothstep(1.,.9,hit.y);float al=F*e*smoothstep(.25,.8,m)*.86*step(.5,c.a);gl_FragColor=vec4(c.rgb*al,al);}`,{t:scn.texture,dp:scn.depthTexture,nf,vp:VP,ivp:IVP,eye:new THREE.Vector3(),T:0});
  const final=mk(LIN+`uniform sampler2D t,b1,b2,r,ot,wt;uniform vec2 p,c0;uniform float uB,uR,uS,uV,uT,asp,uO,uW,foc,uD,uK;uniform int look;
    // the scene may be drawn with fewer pixels than the screen has: enlarge it with a Catmull-Rom filter, then sharpen without halos
    vec3 up(vec2 u){vec2 s=u/p,c=floor(s-.5)+.5,f=s-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(c-1.)*p,m=(c+w2/w)*p,d=(c+2.)*p;
      vec3 n=texture2D(t,vec2(m.x,a.y)).rgb,l=texture2D(t,vec2(a.x,m.y)).rgb,o=texture2D(t,m).rgb,r=texture2D(t,vec2(d.x,m.y)).rgb,q=texture2D(t,vec2(m.x,d.y)).rgb;
      vec3 x=(n*w.x*w0.y+l*w0.x*w.y+o*w.x*w.y+r*w3.x*w.y+q*w.x*w3.y)/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y),lo=min(o,min(min(n,q),min(l,r))),hi=max(o,max(max(n,q),max(l,r)));
      return clamp(x+(x-(n+l+r+q)*.25)*uK,lo-(hi-lo)*.08,hi+(hi-lo)*.08);}
    float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
    float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    float edge(vec2 u,float k){vec2 e=p*k;float a=lum(texture2D(t,u+vec2(-e.x,-e.y)).rgb),b=lum(texture2D(t,u+vec2(0.,-e.y)).rgb),c=lum(texture2D(t,u+vec2(e.x,-e.y)).rgb),d=lum(texture2D(t,u+vec2(-e.x,0.)).rgb),f=lum(texture2D(t,u+vec2(e.x,0.)).rgb),g=lum(texture2D(t,u+vec2(-e.x,e.y)).rgb),i=lum(texture2D(t,u+vec2(0.,e.y)).rgb),j=lum(texture2D(t,u+vec2(e.x,e.y)).rgb);
      float z=lz(u),zz=abs(lz(u+vec2(e.x,0.))+lz(u-vec2(e.x,0.))-2.*z)+abs(lz(u+vec2(0.,e.y))+lz(u-vec2(0.,e.y))-2.*z);return max(length(vec2(c+2.*f+j-a-2.*d-g,g+2.*i+j-a-2.*b-c)),smoothstep(.02,.08,zz/z)*.6);}
    void main(){vec3 c;
      if(uS>.01){vec2 d=(v-c0)*uS*.05*smoothstep(.12,.7,length((v-c0)*vec2(asp,1.)));c=vec3(0.);for(int i=0;i<6;i++)c+=texture2D(t,v-d*float(i)*.33).rgb;c/=6.;}else c=uK>0.?up(v):texture2D(t,v).rgb;
      if(uW>.5){vec4 w=texture2D(wt,v);c=c*(1.-w.a)+w.rgb*vec3(.9,.96,1.);}
      if(uO>.01){float o=texture2D(ot,v).r;o=mix(1.,o,uO);c*=mix(vec3(o*o*.55+o*.45),vec3(o),smoothstep(.5,1.,lum(c))*.4)*vec3(1.)+vec3(.02,.03,.06)*(1.-o)*lum(c);}
      if(uD>.01){float z=lz(v),k=clamp(abs(z-foc)/z*1.15-.06,0.,1.)*uD;if(k>.01){vec3 s=c;float w=1.;for(int i=0;i<28;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/28.);vec2 u=v+vec2(cos(a)/asp,sin(a))*q*k*.018;float zs=lz(u),ks=clamp(abs(zs-foc)/zs*1.15-.06,0.,1.),g=zs<z-1.5?ks:1.;vec3 e=texture2D(t,u).rgb;g*=1.+smoothstep(.75,1.,lum(e))*2.;s+=e*g;w+=g;}c=mix(c,s/w,smoothstep(.01,.12,k));}}
      vec3 g=texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.8;
      if(look<2){c+=g*uB*(1.-c*.55);c+=texture2D(r,v).rgb*uR*vec3(1.,.86,.66)*(1.-c*.5);
        c=mix(vec3(lum(c)),c,1.09);c=mix(c,c*c*(3.-2.*c),.16);c+=vec3(-.006,.0,.012)*(1.-lum(c));
        if(look==1){float l=lum(c);c=mix(vec3(l),c,.82);c=mix(c,vec3(.98,.93,.84)*c+vec3(.035,.02,.045),.85);c=smoothstep(-.03,1.04,c);c+=(h(v*917.+fract(uT))-.5)*.075;}
        float d=length((v-.5)*vec2(min(asp,1.5)*.82,1.));c*=1.-(uV+(look==1?.25:0.))*smoothstep(.38,.98,d);}
      else if(look==2){float l=lum(c)+lum(g)*uB*.4,e=edge(v,1.3);vec2 q=v/p;float a=(q.x+q.y)*.7071,b=(q.x-q.y)*.7071;
        float ink=smoothstep(.22,.55,e);ink=max(ink,smoothstep(.62,.40,l)*smoothstep(.45,.2,abs(fract(a/7.)-.5)*1.)*.75);ink=max(ink,smoothstep(.34,.16,l)*smoothstep(.45,.2,abs(fract(b/7.)-.5))*.85);ink=max(ink,smoothstep(.13,.05,l)*.9);
        vec3 pa=vec3(.957,.937,.902)-(h(floor(q/2.))-.5)*.02;vec3 hot=vec3(.85,.39,.23);float red=smoothstep(.16,.34,c.r-max(c.g,c.b));c=mix(mix(pa,hot,red*.75),vec3(.114,.133,.188),ink);}
      else{float e=edge(v,1.2),l=lum(c);vec2 q=v/p;vec3 b=mix(vec3(.06,.17,.37),vec3(.16,.37,.66),l*.75);float m=max(step(fract(q.x/24.),1./24.),step(fract(q.y/24.),1./24.))*.07+max(step(fract(q.x/120.),1.2/120.),step(fract(q.y/120.),1.2/120.))*.1;
        c=b+m+vec3(.92,.96,1.)*smoothstep(.1,.42,e)*.92+g*uB*.5;}
      gl_FragColor=vec4(c,1.);}`,{t:scn.texture,dp:scn.depthTexture,nf,b1:C.texture,b2:D.texture,r:R.texture,ot:O2.texture,wt:W.texture,p:px,c0:new THREE.Vector2(.5,.46),uB:.6,uR:0,uS:0,uV:.16,uT:0,asp:1.6,uO:1,uW:0,foc:10,uD:0,uK:0,look:0});
  const run=(m,target)=>{quad.material=m;renderer.setRenderTarget(target);renderer.render(sc,cam);};let last='',tick=0,lastS=null;
  const K={ao:2,wet:touch?2:1.5};
  // o: samples for contact shading, steps and growth of the march for reflections, and how much coarser than the scene both are drawn
  const tune=o=>{K.ao=o.half;K.wet=o.wet;ao.defines={NA:o.ao};mirror.defines={NM:o.steps,GM:o.grow.toFixed(2)};ao.needsUpdate=mirror.needsUpdate=true;last='';};
  const api={tune,look:0,glow:true,deep:!touch,mirror:true,scale:1,shade:1,
    render(scene,camera,o){
      renderer.getDrawingBufferSize(size);const w=Math.round(size.x*api.scale),h=Math.round(size.y*api.scale),deep=api.deep&&api.glow,wet=(deep||touch&&api.glow&&api.mirror)&&!!o.water,S=deep||wet||api.look>1||o.dof?scn:flat;
      if(S.width!==w||S.height!==h)S.setSize(w,h);if(last!==w+'x'+h){last=w+'x'+h;for(const [r,k] of [[A,4],[C,4],[R,4],[B,8],[D,8],[O,K.ao],[O2,K.ao],[W,K.wet]])r.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0));}
      for(const m of o.water||[])m.blendDstAlpha=THREE.ZeroFactor;renderer.setRenderTarget(S);
      // on slower devices the shadows are renewed every second or third frame
      const own=renderer.shadowMap.autoUpdate;tick++;if(api.shade>1&&own){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=tick%api.shade===0||scene!==lastS;}renderer.render(scene,camera);renderer.shadowMap.autoUpdate=own;lastS=scene;for(const m of o.water||[])m.blendDstAlpha=THREE.OneFactor;px.set(1/w,1/h);final.uniforms.asp.value=w/h;nf.set(camera.near,camera.far);
      const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;let ray=0;bright.uniforms.t.value=final.uniforms.t.value=S.texture;
      if(deep){const ty=Math.tan(camera.fov*Math.PI/360);ao.uniforms.ta.value.set(ty*w/h,ty);ao.uniforms.p.value.set(K.ao/w,K.ao/h);ao.uniforms.fp.value.set(1/w,1/h);aob.uniforms.p.value.set(K.ao/w,K.ao/h);run(ao,O);run(aob,O2);}
      if(wet){VP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);IVP.copy(VP).invert();mirror.uniforms.eye.value.copy(camera.position);mirror.uniforms.T.value=o.t;run(mirror,W);final.uniforms.uW.value=1;}else final.uniforms.uW.value=0;
      if(api.glow){
        bright.uniforms.th.value=o.night>.5?.42:.83;run(bright,A);
        sunP.copy(o.sun).multiplyScalar(1000).add(camera.position).project(camera);
        const off=Math.max(Math.abs(sunP.x),Math.abs(sunP.y));ray=sunP.z<1&&off<1.6?o.rays*(1-Math.max(0,off-.9)/.7):0;
        if(ray>.02){shafts.uniforms.t.value=A.texture;shafts.uniforms.s.value.set(sunP.x*.5+.5,sunP.y*.5+.5);run(shafts,R);}
        const bl=(src,dst,x,y)=>{blur.uniforms.t.value=src.texture;blur.uniforms.d.value.set(x,y);run(blur,dst);};
        const ax=1/A.width,ay=1/A.height;bl(A,C,ax,0);bl(C,A,0,ay);bl(A,B,ax*2.2,0);bl(B,D,0,ay*2.2);final.uniforms.b1.value=A.texture;}
      const u=final.uniforms;u.uB.value=api.glow?o.bloom:0;u.uR.value=ray;u.uS.value=o.speed;u.uT.value=o.t;u.look.value=api.look;u.uO.value=deep?(o.ao??.72):0;u.foc.value=o.focus||10;u.uD.value=o.dof||0;u.uK.value=api.scale<.99?.55:0;
      run(final,null);renderer.shadowMap.autoUpdate=auto;
    }};
  tune({ao:touch?8:12,steps:touch?18:34,grow:touch?1.52:1.24,half:2,wet:K.wet});return api;
}

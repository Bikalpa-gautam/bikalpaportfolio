import * as THREE from 'three';
// What happens after the scene is drawn: glow around bright things, light shafts from a low sun, a little speed blur,
// and the camera looks (film, ink, blueprint). It works on a copy of the finished picture, so the scene itself is untouched.
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk=(fragmentShader,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;\n'+fragmentShader,uniforms:Object.fromEntries(Object.entries(u).map(([k,x])=>[k,{value:x}])),depthTest:false,depthWrite:false,fog:false});
export const LOOKS=['none','film','ink','blueprint'];
export function post(renderer){
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene();quad.frustumCulled=false;sc.add(quad);
  const px=new THREE.Vector2(),size=new THREE.Vector2(),sunP=new THREE.Vector3(),rt=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false});
  let grab=null;const A=rt(),B=rt(),C=rt(),D=rt(),R=rt();
  const bright=mk(`uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=(texture2D(t,v+p*vec2(1.,1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,-1.)).rgb)*.25;
    float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,1.,l),1.);}`,{t:null,p:px,th:.8});
  const blur=mk(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;for(int i=1;i<5;i++){float f=float(i),w=i==1?.1946:i==2?.1216:i==3?.0541:.0162;c+=(texture2D(t,v+d*f).rgb+texture2D(t,v-d*f).rgb)*w;}gl_FragColor=vec4(c,1.);}`,{t:null,d:new THREE.Vector2()});
  const shafts=mk(`uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-v)*.036,q=v;vec3 c=vec3(0.);float w=1.;for(int i=0;i<24;i++){q+=d;c+=texture2D(t,clamp(q,0.,1.)).rgb*w;w*=.94;}gl_FragColor=vec4(c/13.,1.);}`,{t:null,s:new THREE.Vector2()});
  const final=mk(`uniform sampler2D t,b1,b2,r;uniform vec2 p,c0;uniform float uB,uR,uS,uV,uT,asp;uniform int look;
    float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
    float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    float edge(vec2 u,float k){vec2 e=p*k;float a=lum(texture2D(t,u+vec2(-e.x,-e.y)).rgb),b=lum(texture2D(t,u+vec2(0.,-e.y)).rgb),c=lum(texture2D(t,u+vec2(e.x,-e.y)).rgb),d=lum(texture2D(t,u+vec2(-e.x,0.)).rgb),f=lum(texture2D(t,u+vec2(e.x,0.)).rgb),g=lum(texture2D(t,u+vec2(-e.x,e.y)).rgb),i=lum(texture2D(t,u+vec2(0.,e.y)).rgb),j=lum(texture2D(t,u+vec2(e.x,e.y)).rgb);
      return length(vec2(c+2.*f+j-a-2.*d-g,g+2.*i+j-a-2.*b-c));}
    void main(){vec3 c;
      if(uS>.01){vec2 d=(v-c0)*uS*.05*smoothstep(.12,.7,length((v-c0)*vec2(asp,1.)));c=vec3(0.);for(int i=0;i<6;i++)c+=texture2D(t,v-d*float(i)*.33).rgb;c/=6.;}else c=texture2D(t,v).rgb;
      vec3 g=texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.8;
      if(look<2){c+=g*uB*(1.-c*.55);c+=texture2D(r,v).rgb*uR*vec3(1.,.86,.66)*(1.-c*.5);
        c=mix(vec3(lum(c)),c,1.06);
        if(look==1){float l=lum(c);c=mix(vec3(l),c,.82);c=mix(c,vec3(.98,.93,.84)*c+vec3(.035,.02,.045),.85);c=smoothstep(-.03,1.04,c);c+=(h(v*917.+fract(uT))-.5)*.075;}
        float d=length((v-.5)*vec2(min(asp,1.5)*.82,1.));c*=1.-(uV+(look==1?.25:0.))*smoothstep(.38,.98,d);}
      else if(look==2){float l=lum(c)+lum(g)*uB*.4,e=edge(v,1.3);vec2 q=v/p;float a=(q.x+q.y)*.7071,b=(q.x-q.y)*.7071;
        float ink=smoothstep(.22,.55,e);ink=max(ink,smoothstep(.62,.40,l)*smoothstep(.45,.2,abs(fract(a/7.)-.5)*1.)*.75);ink=max(ink,smoothstep(.34,.16,l)*smoothstep(.45,.2,abs(fract(b/7.)-.5))*.85);ink=max(ink,smoothstep(.13,.05,l)*.9);
        vec3 pa=vec3(.957,.937,.902)-(h(floor(q/2.))-.5)*.02;vec3 hot=vec3(.85,.39,.23);float red=smoothstep(.16,.34,c.r-max(c.g,c.b));c=mix(mix(pa,hot,red*.75),vec3(.114,.133,.188),ink);}
      else{float e=edge(v,1.2),l=lum(c);vec2 q=v/p;vec3 b=mix(vec3(.06,.17,.37),vec3(.16,.37,.66),l*.75);float m=max(step(fract(q.x/24.),1./24.),step(fract(q.y/24.),1./24.))*.07+max(step(fract(q.x/120.),1.2/120.),step(fract(q.y/120.),1.2/120.))*.1;
        c=b+m+vec3(.92,.96,1.)*smoothstep(.1,.42,e)*.92+g*uB*.5;}
      gl_FragColor=vec4(c,1.);}`,{t:null,b1:C.texture,b2:D.texture,r:R.texture,p:px,c0:new THREE.Vector2(.5,.46),uB:.6,uR:0,uS:0,uV:.16,uT:0,asp:1.6,look:0});
  const run=(m,target)=>{quad.material=m;renderer.setRenderTarget(target);renderer.render(sc,cam);};
  const api={look:0,glow:true,
    render(scene,camera,o){
      renderer.setRenderTarget(null);renderer.render(scene,camera);
      if(!api.glow&&!api.look&&o.speed<.05)return;
      renderer.getDrawingBufferSize(size);const w=size.x,h=size.y;
      if(!grab||grab.image.width!==w||grab.image.height!==h){grab&&grab.dispose();grab=new THREE.FramebufferTexture(w,h);grab.minFilter=grab.magFilter=THREE.LinearFilter;
        for(const [r,k] of [[A,4],[C,4],[R,4],[B,8],[D,8]])r.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0));}
      renderer.copyFramebufferToTexture(grab);px.set(1/w,1/h);final.uniforms.t.value=grab;final.uniforms.asp.value=w/h;
      const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;let ray=0;
      if(api.glow){
        bright.uniforms.t.value=grab;bright.uniforms.th.value=o.night>.5?.42:.74;run(bright,A);
        sunP.copy(o.sun).multiplyScalar(1000).add(camera.position).project(camera);
        const off=Math.max(Math.abs(sunP.x),Math.abs(sunP.y));ray=sunP.z<1&&off<1.6?o.rays*(1-Math.max(0,off-.9)/.7):0;
        if(ray>.02){shafts.uniforms.t.value=A.texture;shafts.uniforms.s.value.set(sunP.x*.5+.5,sunP.y*.5+.5);run(shafts,R);}
        const bl=(src,dst,x,y)=>{blur.uniforms.t.value=src.texture;blur.uniforms.d.value.set(x,y);run(blur,dst);};
        const ax=1/A.width,ay=1/A.height;bl(A,C,ax,0);bl(C,A,0,ay);bl(A,B,ax*2.2,0);bl(B,D,0,ay*2.2);const tx=A.texture;final.uniforms.b1.value=tx;}
      final.uniforms.uB.value=api.glow?o.bloom:0;final.uniforms.uR.value=ray;final.uniforms.uS.value=o.speed;final.uniforms.uT.value=o.t;final.uniforms.look.value=api.look;
      run(final,null);renderer.shadowMap.autoUpdate=auto;
    }};
  return api;
}

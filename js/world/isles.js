import * as THREE from 'three';
import {GFX,setGFX,COARSE,SKY,WIND,SEASON,ss,mix,fbm,C,rnd,terrainMesh,waterMesh,clouds,stars,birds,ranges,paint,paint2,shade} from './common.js?v=13';
import {skyMaterial,envMaterial,skyAt} from './sky.js?v=13';
import {post} from './post.js?v=13';
// A sea with islands under the sky of the open world: its ground, water, clouds, light and effects, for the pages about work and the lab.
// o: {map, low} – the map says how high the land is; light(el,az) sets the time of day.
export function sea(canvas,o){
  const touch=COARSE;try{const g=localStorage.getItem('bg-gfx');if(/^(light|high|ultra)$/.test(g))setGFX(g);}catch(e){}
  let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});}catch(e){return null;}
  if(!renderer.getContext())return null;
  const lite=GFX.name==='light',PR=Math.min(devicePixelRatio||1,GFX.name==='ultra'?2.25:lite?(touch?1.6:1.25):touch?2:1.75);renderer.setPixelRatio(PR);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
  const fx=post(renderer,touch);if(lite)fx.deep=fx.mirror=false;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.4,7000),fog=new THREE.Fog(0xffffff,320,2900);scene.fog=fog;
  const skyMat=skyMaterial(touch),sky=new THREE.Mesh(new THREE.SphereGeometry(3200,32,16),skyMat);sky.renderOrder=-3;
  const envScene=new THREE.Scene();envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10,24,16),envMaterial(skyMat)));const pmrem=touch?null:new THREE.PMREMGenerator(renderer);let envRT=null,envKey='';
  const hemi=new THREE.HemisphereLight(0xe6eef7,0x6b7a4f,1.1),sun=new THREE.DirectionalLight(0xfff0d8,2.6),m=lite?1024:touch?1024:2048;
  sun.castShadow=true;sun.shadow.mapSize.set(m,m);sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;Object.assign(sun.shadow.camera,{near:1,far:700});
  scene.add(sky,hemi,sun,sun.target);
  const map=o.map,upd=[],night=[],env={night:0,sun:1,el:30,hour:12,hor:new THREE.Color(),light:new THREE.Color(1,1,1),dir:new THREE.Vector3(0,1,0)};
  SEASON.snow.value=0;SEASON.wet.value=0;map.waters=[];map.houses=[];
  scene.add(terrainMesh(map));const wm=waterMesh(scene,map,upd,{shallow:map.shallow||'#6fdccb',deep:map.deep||'#0f7a9c',amp:map.amp||.6,geo:new THREE.PlaneGeometry(map.size,map.size,touch?130:220,touch?130:220).rotateX(-Math.PI/2)});
  wm.material.roughness=.66;wm.material.metalness=0;
  // the open sea beyond the map, out to the haze
  const far=new THREE.ShaderMaterial({fog:false,uniforms:{uD:{value:C(map.deep||'#0f7a9c').convertLinearToSRGB()},uH:SKY.hor,uP:SKY.top,uS:SKY.sun,uC:SKY.sunCol,uL:{value:1},uT:WIND.t,uE:{value:new THREE.Vector3()},uN:{value:C(map.rim||map.deep||'#0f7a9c').convertLinearToSRGB()}},vertexShader:'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader:`uniform vec3 uD,uH,uS,uC,uE,uP,uN;uniform float uL,uT;varying vec3 vW;void main(){vec3 d=vW-uE;float D=length(d);d/=D;vec3 n=normalize(vec3(sin(vW.x*.05+uT)*.03+sin(vW.x*.021-vW.z*.03+uT*.7)*.03,1.,sin(vW.z*.043-uT*.8)*.03));vec3 r=reflect(d,n);
    vec3 c=mix(mix(uN,uD,smoothstep(150.,1100.,D))*uL,mix(uH,uP,.45),(1.-smoothstep(0.,.3,abs(d.y)))*.42);c+=uC*pow(max(dot(r,normalize(uS)),0.),90.)*.9;gl_FragColor=vec4(mix(c,uH,smoothstep(300.,3000.,D)*.82),1.);}`});
  const rim=new THREE.Mesh(new THREE.RingGeometry(map.size*.49,3100,64,1).rotateX(-Math.PI/2),far);{const p=rim.geometry.attributes.position,h=map.size*.495;for(let i=0;i<65;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=h/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));p.setXYZ(i,Math.cos(a)*k,0,Math.sin(a)*k);}}rim.position.y=-.5;rim.frustumCulled=false;scene.add(rim);
  clouds(scene,upd,map.size*1.5,[]);stars(scene,night);if(map.thermals)birds(scene,upd,map.thermals,{per:4,flocks:3});
  // the far shores count as sky: they write no depth, so the water does not try to mirror them
  if(map.ranges){const q=scene.children.length;ranges(scene,upd,map.ranges);scene.children[q].traverse(m=>{if(m.material)m.material.depthWrite=false;});}
  /* the light of the day, as in the open world; az turns the sun to where the page wants it */
  const cTop=new THREE.Color(),cHor=new THREE.Color(),cT=new THREE.Color(),cF=new THREE.Color(),dir=env.dir,ld=new THREE.Vector3();
  function light(el,az){const er=el*Math.PI/180;dir.set(Math.sin(az)*Math.cos(er),Math.sin(er),-Math.cos(az)*Math.cos(er)).normalize();skyAt(el,cTop,cHor);const k=ss(4,-8,el);
    if(map.glow){cTop.lerp(cT.set('#1a1650'),k*.75);cHor.lerp(cT.set(map.glow),k*.62);}if(map.day){cTop.lerp(cT.set(map.day[0]),1-k);cHor.lerp(cT.set(map.day[1]),1-k);}
    env.night=k;env.sun=ss(3,25,el);env.el=el;env.hour=el>0?17:20;const U=skyMat.uniforms;U.top.value.copy(cTop);U.hor.value.copy(cHor);U.sunDir.value.copy(dir);U.moon.value=k;
    SKY.top.value.copy(cTop);SKY.hor.value.copy(cHor);SKY.sun.value.copy(dir);SKY.sunCol.value.set(el<10?'#ffb070':'#fff1d6').multiplyScalar(ss(-2,3,el)*.55);U.sunCol.value.set(el<12?'#ffb070':'#fff1d6').multiplyScalar(ss(-3,2,el));
    cF.copy(cHor).convertSRGBToLinear();fog.color.copy(cHor).lerp(cF,k*.8);fog.far=mix(2900,1900,k);fog.near=mix(320,200,k);env.hor.copy(cHor);far.uniforms.uL.value=mix(.8,.12,k);
    if(el>-2)ld.copy(dir);else ld.set(-dir.x,Math.abs(dir.y)+.4,-dir.z).normalize();
    sun.intensity=el>-2?mix(.4,2.7,ss(-2,25,el)):mix(0,.75,ss(-2,-10,el));sun.color.set(el>-2?(el<10?'#ffbf86':'#fff0d8'):'#a9bcff');
    hemi.intensity=mix(1.1,.62,k)*(pmrem?.62:1)*(1+k*.75);hemi.color.set('#e6eef7').lerp(cT.set('#8fa3dc'),k).lerp(cT.set('#ffe3c2'),.6*(1-k)).lerp(cT.set('#d3a6f0'),k*.6);hemi.groundColor.set('#6b7a4f').lerp(cT.set('#3a4260'),k).lerp(cT.set('#d9bf96'),.7*(1-k)).lerp(cT.set('#6a4a86'),k*.7);
    env.light.setRGB(1,1,1).lerp(cT.set(el<12?'#ffd2a8':'#ffffff'),1-ss(6,16,el)).multiplyScalar(mix(1,.26,k));
    if(pmrem){scene.environmentIntensity=mix(.62,.8,k);const key=Math.round(el*(el>18?.25:.6))+'|'+Math.round(az*4);if(key!==envKey){envKey=key;const r=pmrem.fromScene(envScene,0,.1,50);scene.environment=r.texture;envRT&&envRT.dispose();envRT=r;}}
    if(light.k!==k){light.k=k;for(const f of night)f(k);}}
  // shadows are drawn only round the place one looks at
  function focus(p,r){const S=sun.shadow.camera;if(S.right!==r){S.left=S.bottom=-r;S.right=S.top=r;S.updateProjectionMatrix();}sun.target.position.copy(p);sun.position.copy(p).addScaledVector(ld,300);}
  /* size, and fewer pixels when the device cannot keep up */
  let W=0,H=0;const perf={n:0,sum:0,skip:2},ADAPT=!/[?&]debug/.test(location.search)&&GFX.name==='auto';
  function resize(){W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();api.onsize&&api.onsize(W,H);}
  let t=0;const Wd=[-.55,.83];WIND.w.value.set(Wd[0]*.18,Wd[1]*.18);WIND.x=Wd[0];WIND.z=Wd[1];WIND.speed=3;
  const api={renderer,scene,camera,fx,env,upd,night,map,light,focus,resize,touch,onsize:null,get W(){return W;},get H(){return H;},get t(){return t;},
    tick(dt){t+=dt;WIND.t.value=t;skyMat.uniforms.uT.value=t;for(const f of upd)f(t,dt,null,env,camera);},
    draw(bloom=0){sky.position.copy(camera.position);far.uniforms.uE.value.copy(camera.position);
      fx.render(scene,camera,{water:map.waters,dof:0,ao:.72,focus:10,sun:dir,night:env.night,t,speed:0,bloom:mix(.42,.78,env.night)+bloom,rays:ss(-2,3,env.el)*mix(1,.4,ss(14,40,env.el))*.62});},
    // raw: seconds the last frame took
    adapt(raw){if(!ADAPT||document.hidden||raw>.4)return;perf.n++;perf.sum+=raw;if(perf.sum<1.6||perf.n<30)return;const a=perf.sum/perf.n;perf.n=perf.sum=0;if(perf.skip-->0)return;if(a>.034){if(fx.deep||fx.mirror)fx.deep=fx.mirror=false;else if(fx.scale>.62)fx.scale-=.13;else fx.glow=false;perf.skip=1;}}};
  addEventListener('resize',resize);
  return api;
}
// what the ground of an island is painted with
export function isleColor(x,z,h,sl,o){const n=fbm(x*.08,z*.08),m=fbm(x*.02+1,z*.02+4);paint(o,'#8fb465');paint(o,'#aac96f',m*.8);shade(o,.88+n*.24);paint(o,'#3f8248',ss(.45,.6,fbm(x*.03+3,z*.03))*ss(6,14,h)*.7);
  const rock=ss(.8,1.2,sl);paint2(o,'#b9ae9c','#8d8478',n,rock*ss(1.6,4,h));if(sl>1&&h>4)paint(o,'#5f8f4c',ss(.56,.66,fbm(x*.09+4,h*.05+z*.09))*.75);
  paint2(o,'#f3e3bb','#e6d09c',n,ss(2.3,1.5,h)*(1-rock*.6));if(h<.35)paint(o,'#d9c18c',ss(.4,-.3,h)*.7);if(h<-1)paint2(o,'#e9dcae','#c9c08c',n,ss(-1,-3,h));}
export {rnd};

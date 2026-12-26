import * as THREE from 'three';
import {SEASON,SKY,ss,mix} from './common.js?v=17';
import {skyMaterial,envMaterial,cloudscape,skyAt} from './sky.js?v=17';
import {HAZE} from './haze.js?v=17';
import {loadSurfaces} from './surface.js?v=17';
import {loadLeaves} from './foliage.js?v=17';
// Sky, sun, air and photographed surfaces for the pages beside the open world, with the same numbers as lightAt() in app.js,
// so that going from one to the other feels like one place. Call haze() before the first material is made.
const show=(r,g,b)=>new THREE.Color(r,g,b),NIGHT=new THREE.Color('#0c1026').convertLinearToSRGB(),GLOW=show(.235,.165,.20),T=new THREE.Color();
export function daylight(renderer,scene,camera,o={}){const touch=!!o.touch,skyMat=skyMaterial(touch),sky=new THREE.Mesh(new THREE.SphereGeometry(3200,32,16),skyMat);sky.renderOrder=-3;sky.frustumCulled=false;
  const fog=new THREE.Fog(0xffffff,320,2900),hemi=new THREE.HemisphereLight(0xe0e6ec,0x8a8474,1),sun=new THREE.DirectionalLight(0xfff0d8,4);scene.fog=fog;scene.add(sky,hemi,sun,sun.target);
  const heap=cloudscape(renderer,skyMat,touch),envMat=envMaterial(skyMat),envScene=new THREE.Scene();envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10,24,16),envMat));envMat.uniforms.gnd.value.set(o.ground||'#6b7a4f').convertSRGBToLinear();
  const pmrem=touch?null:new THREE.PMREMGenerator(renderer),env={night:0,sun:1,el:30,hour:12,hor:show(1,1,1),light:show(1,1,1),dir:new THREE.Vector3(0,1,0)},top=show(1,1,1),hor=show(1,1,1),cs=show(1,1,1),ld=new THREE.Vector3(0,1,0);let rt=null,key='',first=true,seen=30,was=0;
  const api={env,sky,skyMat,sun,hemi,fog,light:ld,glow:o.glow,cover:o.cover??.42,
    // el: height of the sun in degrees; dir: unit vector towards it
    set(el,dir){const k=ss(4,-8,el),low=ss(14,1,el),U=skyMat.uniforms;env.dir.copy(dir);skyAt(el,top,hor);if(api.glow){const q=ss(-1,-9,el);top.lerp(NIGHT,q*.6);hor.lerp(GLOW,q*.8);}
      env.night=k;env.sun=ss(3,25,el);env.el=el;env.hour=el>0?17:20;env.hor.copy(hor);U.top.value.copy(top);U.hor.value.copy(hor);U.sunDir.value.copy(dir);U.moon.value=k;U.sunCol.value.setRGB(1,mix(.95,.68,low),mix(.88,.42,low)).multiplyScalar(ss(-5,3,el)*mix(1,.92,low));
      cs.setRGB(1,mix(.945,.62,low),mix(.86,.3,low));SKY.top.value.copy(top).convertSRGBToLinear();SKY.hor.value.copy(hor).convertSRGBToLinear();SKY.sun.value.copy(dir);SKY.sunCol.value.copy(cs).multiplyScalar(ss(-2,3,el));
      fog.color.copy(hor);HAZE.set({sun:dir,k:ss(-4,2,el),col:U.sunCol.value,low,thick:mix(1/5200,1/3600,k)*(o.air||1),high:700});if(el>-2)ld.copy(dir);else ld.set(-dir.x,Math.abs(dir.y)+.4,-dir.z).normalize();
      sun.intensity=el>-2?mix(0,4.6,ss(-2,20,el)):mix(0,.62,ss(-2,-10,el));if(el>-2)sun.color.copy(cs);else sun.color.set('#9fb4ff');
      hemi.intensity=mix(1,.5,k)*(pmrem?.5:1.05);hemi.color.set('#e0e6ec').lerp(T.set('#e9d4c4'),low*(1-k)*.5).lerp(T.set('#8094d6'),k);hemi.groundColor.set('#8a8474').lerp(T.set('#3a4260'),k);if(api.glow){hemi.intensity*=1+k*1.1;hemi.color.lerp(T.set('#b9a8b4'),k*.5);hemi.groundColor.lerp(T.set('#a07c58'),k*.7);}
      env.light.setRGB(1,1,1).lerp(T.set(el<12?'#ffd2a8':'#ffffff'),1-ss(6,16,el)).multiplyScalar(mix(1,.26,k));renderer.toneMappingExposure=mix(mix(.92,1.06,low),1.5,k);
      if(pmrem){scene.environmentIntensity=mix(.8,.75,k);const q=Math.round(el*(el>18?.25:.6))+'|'+Math.round(Math.atan2(dir.x,dir.z)*4)+(first?'':'c');if(q!==key){key=q;const r=pmrem.fromScene(envScene,0,.1,50);scene.environment=r.texture;if(rt)rt.dispose();rt=r;}}},
    // once per frame, after set(): the sky follows the eye and the clouds grow a few rows further. all: at once, for a still picture
    tick(t,all=false){
      // after a jump from day to evening the old clouds would still shine: draw them anew
      seen+=(env.el-seen)*Math.min(1,Math.max(0,t-was)*.4);was=t;if(Math.abs(env.el-seen)>5){all=true;seen=env.el;}sky.position.copy(camera.position);skyMat.uniforms.uT.value=t;heap.draw({t,cover:api.cover,wx:t*3,wz:t*1.2},all||first);first=false;}};
  // everything is there in plain colours at first; the pictures follow
  api.ready=Promise.all([loadSurfaces(touch,touch?3:6).catch(()=>{}),loadLeaves(touch?2:6).catch(()=>{})]);SEASON.snow.value=0;SEASON.wet.value=0;return api;}

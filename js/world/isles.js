import * as THREE from 'three';
import {GFX,setGFX,COARSE,WIND,ss,mix,fbm,rnd,terrainMesh,waterMesh,stars,birds,ranges,paint,paint2,shade} from './common.js?v=14';
import {daylight} from './day.js?v=14';
import {haze} from './haze.js?v=14';
import {crags} from './nature.js?v=14';
import {post} from './post.js?v=14';
// A sea with islands under the sky of the open world: its ground, water, clouds, light and effects, for the pages about work and the lab.
// o: {map, low} – the map says how high the land is; light(el,az) sets the time of day.
export function sea(canvas,o){
  const touch=COARSE;try{const g=localStorage.getItem('bg-gfx');if(/^(light|high|ultra)$/.test(g))setGFX(g);}catch(e){}
  let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});}catch(e){return null;}
  if(!renderer.getContext())return null;
  const lite=GFX.name==='light',PR=Math.min(devicePixelRatio||1,GFX.name==='ultra'?2.25:lite?(touch?1.6:1.25):touch?2:1.75);renderer.setPixelRatio(PR);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;haze();
  const fx=post(renderer,touch);if(lite)fx.deep=fx.mirror=false;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.4,7000),D=daylight(renderer,scene,camera,{touch,glow:map0(o).glow}),{sun,env}=D,m=lite?1024:touch?1024:2048;
  sun.castShadow=true;sun.shadow.mapSize.set(m,m);sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;Object.assign(sun.shadow.camera,{near:1,far:700});
  const map=o.map,upd=[],night=[];map.waters=[];map.houses=[];
  scene.add(terrainMesh(map));crags(map,3,{size:10,high:900});const wm=waterMesh(scene,map,upd,{shallow:map.shallow||'#6fdccb',deep:map.deep||'#0f7a9c',amp:map.amp||.6,geo:new THREE.PlaneGeometry(map.size,map.size,touch?130:220,touch?130:220).rotateX(-Math.PI/2)});
  // the open sea beyond the map is the same water, out to the haze
  const rim=new THREE.Mesh(new THREE.RingGeometry(map.size*.49,3150,64,touch?3:6).rotateX(-Math.PI/2),wm.material);{const p=rim.geometry.attributes.position,h=map.size*.497;for(let i=0;i<65;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),k=h/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));p.setXYZ(i,Math.cos(a)*k,0,Math.sin(a)*k);}}rim.position.y=-.12;rim.frustumCulled=false;scene.add(rim);
  stars(scene,night);if(map.thermals)birds(scene,upd,map.thermals,{per:4,flocks:3});
  // the far shores count as sky: they write no depth, so the water does not try to mirror them
  if(map.ranges){const q=scene.children.length;ranges(scene,upd,map.ranges);scene.children[q].traverse(m=>{if(m.material)m.material.depthWrite=false;});}
  // the light of the day; az turns the sun to where the page wants it
  const dir=new THREE.Vector3(),ld=D.light;function light(el,az){const e=el*Math.PI/180;dir.set(Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e)).normalize();D.set(el,dir);const k=env.night;if(light.k!==k){light.k=k;for(const f of night)f(k);}}
  // shadows are drawn only round the place one looks at
  function focus(p,r){const S=sun.shadow.camera;if(S.right!==r){S.left=S.bottom=-r;S.right=S.top=r;S.updateProjectionMatrix();}sun.target.position.copy(p);sun.position.copy(p).addScaledVector(ld,300);}
  /* size, and fewer pixels when the device cannot keep up */
  let W=0,H=0;const perf={n:0,sum:0,skip:2},ADAPT=!/[?&]debug/.test(location.search)&&GFX.name==='auto';
  function resize(){W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();api.onsize&&api.onsize(W,H);}
  let t=0;const Wd=[-.55,.83];WIND.w.value.set(Wd[0]*.18,Wd[1]*.18);WIND.x=Wd[0];WIND.z=Wd[1];WIND.speed=3;
  const api={renderer,scene,camera,fx,env,ready:D.ready,upd,night,map,light,focus,resize,touch,onsize:null,get W(){return W;},get H(){return H;},get t(){return t;},
    tick(dt){t+=dt;WIND.t.value=t;for(const f of upd)f(t,dt,null,env,camera);},
    draw(bloom=0){D.tick(t);
      fx.render(scene,camera,{water:map.waters,dof:0,ao:.72,focus:10,sun:dir,night:env.night,t,speed:0,bloom:mix(.2,.72,env.night)+bloom,rays:ss(-2,3,env.el)*mix(1,.4,ss(14,40,env.el))*.4});},
    // raw: seconds the last frame took
    adapt(raw){if(!ADAPT||document.hidden||raw>.4)return;perf.n++;perf.sum+=raw;if(perf.sum<1.6||perf.n<30)return;const a=perf.sum/perf.n;perf.n=perf.sum=0;if(perf.skip-->0)return;if(a>.034){if(fx.deep||fx.mirror)fx.deep=fx.mirror=false;else if(fx.scale>.62)fx.scale-=.13;else fx.glow=false;perf.skip=1;}}};
  addEventListener('resize',resize);
  return api;
}
const map0=o=>o.map||{};
// what the ground of an island is painted with
export function isleColor(x,z,h,sl,o){const n=fbm(x*.08,z*.08),m=fbm(x*.02+1,z*.02+4);paint(o,'#7f9f55');paint(o,'#98b062',m*.8);shade(o,.88+n*.24);paint(o,'#3f7340',ss(.45,.6,fbm(x*.03+3,z*.03))*ss(6,14,h)*.7);
  const rock=ss(.8,1.2,sl);paint2(o,'#aba08d','#7d7468',n*.6+fbm(x*.21,z*.21,3)*.4,rock*ss(1.6,4,h));paint(o,'#5a544b',rock*ss(4,8,h)*ss(.5,.34,fbm(x*.17+2,z*.17,3))*.7);if(sl>1&&h>4)paint(o,'#5c7a45',ss(.54,.64,fbm(x*.09+4,h*.05+z*.09))*.8);
  paint2(o,'#e6d3a8','#d3bb88',n,ss(2.3,1.5,h)*(1-rock*.6));if(h<.35)paint(o,'#b99f6e',ss(.4,-.3,h)*.7);if(h<-1)paint2(o,'#d9cba0','#b0a878',n,ss(-1,-3,h));}
export {rnd};

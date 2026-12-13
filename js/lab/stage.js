import * as THREE from 'three';
// One look for every lab scene: the world's warm sun on cream paper, flat-shaded low-poly models, soft shadows.
export const INK='#1d2230',ACC='#d9633b',CREAM='#f4efe6';
export const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,flatShading:true,...o});
export function mesh(geo,m,x=0,y=0,z=0,parent){const o=new THREE.Mesh(geo,typeof m==='string'?mat(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent&&parent.add(o);return o;}

export function stage(canvas,o={}){
  let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){return null;}
  const coarse=matchMedia('(pointer:coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.5:1.75));renderer.setClearColor(0x000000,0);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(o.fov||30,1,.1,800);
  const hemi=new THREE.HemisphereLight(0xfff6ea,0xc9b89a,1.25),sun=new THREE.DirectionalLight(0xfff0d8,2.5);
  sun.position.set(...(o.sun||[-14,22,12]));sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sb=o.shadow||16;
  Object.assign(sun.shadow.camera,{left:-sb,right:sb,top:sb,bottom:-sb,near:1,far:120});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=4;
  scene.add(hemi,sun,sun.target);
  // the paper the model stands on: invisible except for its shadow
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.ShadowMaterial({opacity:.16}));floor.rotation.x=-Math.PI/2;floor.position.y=o.floorY||0;floor.receiveShadow=true;scene.add(floor);
  const target=new THREE.Vector3(...(o.target||[0,2,0]));let az=o.az??.7,el=o.el??.32,dist=o.dist||26;
  const view={az,el,dist,target,shiftX:o.shiftX??.16,shiftY:o.shiftY??0};
  function place(){const c=Math.cos(view.el);camera.position.set(target.x+Math.sin(view.az)*c*view.dist,target.y+Math.sin(view.el)*view.dist,target.z+Math.cos(view.az)*c*view.dist);camera.lookAt(target);}
  let W=0,H=0;
  function resize(){const r=canvas.getBoundingClientRect();W=r.width;H=r.height;if(!W||!H)return;renderer.setSize(W,H,false);camera.aspect=W/H;
    const narrow=W<760;if(narrow)camera.setViewOffset(W,H,0,H*view.shiftY,W,H);else camera.setViewOffset(W,H,-W*view.shiftX,0,W,H);
    camera.fov=(o.fov||30)*(narrow?(o.narrowFov||1.35):1);camera.updateProjectionMatrix();api.render();}
  let visible=false,raf=0,last=0,frameFn=null;const t0=performance.now();
  function loop(now){raf=0;if(!visible)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;let more=true;if(frameFn)more=frameFn(dt,(now-t0)/1000)!==false;api.render();if(more)raf=requestAnimationFrame(loop);}
  const api={renderer,scene,camera,sun,view,THREE,
    get W(){return W;},get H(){return H;},
    onFrame(f){frameFn=f;},
    render(){place();renderer.render(scene,camera);},
    wake(){if(!raf&&visible){last=0;raf=requestAnimationFrame(loop);}},
    // pointer position → normalised device coordinates that respect the view offset
    ndc(e,v=new THREE.Vector2()){const r=canvas.getBoundingClientRect();return v.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);},
    // metres per screen pixel at a given depth from the camera (for dragging things by hand)
    perPixel(p){const d=camera.position.distanceTo(p);return 2*d*Math.tan(camera.fov*Math.PI/360)/H;}};
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)api.wake();},{rootMargin:'120px'}).observe(canvas);
  resize();
  return api;
}
// a slider that is a thin line with a terracotta knob, labelled in large serif (the CSS does the look)
export function bindRange(el,out,fmt,on){const f=()=>{out.textContent=fmt(+el.value);el.style.setProperty('--p',(el.value-el.min)/(el.max-el.min)*100+'%');on&&on(+el.value);};el.addEventListener('input',f);f();return f;}

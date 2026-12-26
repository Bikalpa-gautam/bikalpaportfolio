import * as THREE from 'three';
import {GFX,SEASON,SKY,WIND,LAYER,Roads,std,inst,setInst,rnd,pick,ss,fbm,rgb,lin,noise,sway,tiled,mergeSoft,meshH,gnd,paint,paint2} from './common.js?v=21';
import {HAZE} from './haze.js?v=21';
import {CELL} from './foliage.js?v=21';
import {spans,over} from './bridges.js?v=21';
// What the land round the towns needs: far mountains, mist, rocks, banana plants, cattle, and small plants from pictures of leaves.

/* ---------- far mountains ---------- */
// rings that follow the camera. Only the outline is geometry; spurs, gullies, snow and light on them are worked out for every point.
export function ranges(scene,upd,layers){
  const group=new THREE.Group();scene.add(group);const mats=[],lite=GFX.lite,hz={value:HAZE.A};
  for(const L of layers){const N=lite?520:1500,T=[],pos=[],ix=[];
    for(let i=0;i<=N;i++){const a=(i%N)/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a),h=L.amp(a),r=1-Math.abs(fbm(c*L.f+L.seed,s*L.f-L.seed,5)*2-1),q=fbm(c*L.f*4+9,s*L.f*4,3),e=1-Math.abs(fbm(c*L.f*11-3,s*L.f*11+L.seed,4)*2-1);T.push(Math.max(8,h*(.3+.8*r*r)*(.85+q*.3)*(.9+e*.16)));}
    for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,c=Math.cos(a)*L.r,s=Math.sin(a)*L.r;pos.push(c,-40,s,c,T[i],s);if(i<N){const b=i*2;ix.push(b,b+2,b+1,b+2,b+3,b+1);}}
    const g=new THREE.BufferGeometry(),top=new Float32Array(T.length*2);T.forEach((t,i)=>{top[i*2]=top[i*2+1]=t;});g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aT',new THREE.BufferAttribute(top,1));g.setIndex(ix);
    const col=h=>new THREE.Vector3(...rgb(h).map(lin)),mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,fog:false,depthWrite:true,uniforms:{uNz:{value:noise()},uHor:{value:new THREE.Color()},uTop:SKY.top,uSkH:SKY.hor,uSun:SKY.sun,uSC:SKY.sunCol,uHz:hz,uDay:{value:1},uHaze:{value:L.haze},uH:{value:L.hazeY||120},uR:{value:L.r},uSY:{value:L.snowY??1e6},uRock:{value:col(L.rock||'#7d8796')},uDark:{value:col(L.dark||L.rock||'#6c7686')},uSnow:{value:col(L.snow||'#f4f6fa')},uS:{value:L.seed},uWi:SEASON.snow,uWy:SEASON.snowY},
      vertexShader:'attribute float aT;varying float vT;varying vec3 vP;void main(){vT=aT;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform sampler2D uNz;uniform vec3 uHor,uTop,uSkH,uSun,uSC,uRock,uDark,uSnow;uniform vec4 uHz[3];uniform float uHaze,uH,uR,uSY,uS,uDay,uWi,uWy;varying float vT;varying vec3 vP;
      float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
      // ridges run down from the summits and split on the way
      float rg(vec2 p){float s=0.,a=.5;for(int i=0;i<${lite?2:4};i++){float n=1.-abs(vn(p)*2.-1.);s+=a*n*n;p=p*2.+vec2(0.,17.);a*=.5;}return s;}
      void main(){float a=atan(vP.z,vP.x);vec2 d2=vec2(cos(a),sin(a));float w=vn(d2*9.+uS+vP.y*.004)*1.6+vn(d2*23.-uS)*.7,y=vP.y;float big=smoothstep(110.,420.,vT);vec2 p=vec2(a*40.7436654+w,y/uR*mix(58.,22.,big)+uS*3.);p.x+=(1.-big)*(vn(p*.9+31.)-.5)*1.7;
        const float e=.045;float g=rg(p),gx=(rg(p+vec2(e,0.))-g)/e,gy=(rg(p+vec2(0.,e))-g)/e;
        vec3 T=vec3(-d2.y,0.,d2.x),I=vec3(-d2.x,0.,-d2.y),N=normalize(I+vec3(0.,mix(1.1,.62,big),0.)-T*gx*mix(.5,.95,big)-vec3(0.,1.,0.)*gy*.35);
        float rel=clamp(y/max(vT,1.),0.,1.),f=vn(p*3.1+5.)*.6+vn(p*7.7)*.4,sn=smoothstep(uSY-90.,uSY+110.,y+(g-.55)*190.+(f-.5)*90.)*smoothstep(.16,.42,N.y+(f-.5)*.25);
        vec3 c=mix(uDark,uRock,smoothstep(.25,.75,rel+(f-.5)*.5))*(.62+.55*f)*(.55+.6*g);
        // woods on the lower slopes; in winter the open land between them is white and the trees are dusted
        float fo=smoothstep(.46,.6,vn(p*2.7+11.)*.62+vn(p*6.1)*.38+.1*(1.-rel))*smoothstep(uSY+20.,uSY-90.,y)*smoothstep(320.,190.,y)*smoothstep(.2,.4,N.y);c=mix(c,uDark*vec3(.62,.7,.6)*(.6+.7*f),fo*.75);c=mix(c,uSnow,sn);
        float wi=clamp(uWi*1.25,0.,1.)*smoothstep(uWy-20.,uWy+30.,y)*smoothstep(.2,.46,N.y+(f-.5)*.3)*(1.-sn);c=mix(c,uSnow*vec3(.93,.96,1.),wi*mix(.94,.2+.25*f,fo));
        float nl=max(dot(N,uSun),0.);nl*=smoothstep(.2,.55,g+.35*nl);c*=uSC*1.75*nl+mix(uTop,uSkH,.45)*.75*(.6+.4*g)*mix(.5,1.,uDay);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 v=normalize(vP),hc=mix(uHor,pow(max(uTop,0.),vec3(.4545)),smoothstep(.0,.35,v.y)*.35)*mix(.66,1.,uDay);float hs=max(dot(v,uHz[0].xyz),0.);hc+=uHz[2].rgb*uHz[0].w*(pow(hs,6.)*.5+pow(hs,40.)*.4);
        float h0=uHaze*.86,k=clamp(h0+(1.-h0)*(1.-smoothstep(-30.,uH,y))*.72,0.,1.);k=1.-(1.-k)*exp(-uR*max(0.,uHz[1].x-1./3500.));gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,k);}`});
    const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=-2;group.add(mesh);mats.push(mat);}
  upd.push((t,dt,pl,env,cam)=>{if(cam)group.position.set(cam.position.x,0,cam.position.z);if(!env||!env.hor)return;for(const m of mats){m.uniforms.uHor.value.copy(env.hor);m.uniforms.uDay.value=1-env.night;}});
}
/* ---------- low mist over water and valley floors in the morning and evening ---------- */
// long, flat, very soft banks that turn towards the eye and open up when one walks into them
export function mist(scene,upd,spots){
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uNz:{value:noise()},uC:{value:new THREE.Color()},uA:{value:0},uT:WIND.t},
    vertexShader:'varying vec2 vU;varying float vD,vS;void main(){vec3 c=instanceMatrix[3].xyz;float s=length(instanceMatrix[0].xyz);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);r.y=0.;r=normalize(r);vU=uv*2.-1.;vS=c.x*.013+c.z*.017;vec3 w=c+r*position.x*s*1.5+vec3(0.,position.y*s*.2,0.);vD=distance(cameraPosition,c)/s;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:`uniform sampler2D uNz;uniform vec3 uC;uniform float uA,uT;varying vec2 vU;varying float vD,vS;float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}
    void main(){vec2 q=vec2(vU.x*2.6+vS*7.+uT*.012,vU.y*1.3);float n=vn(q*2.+vS)*.6+vn(q*4.7)*.28+vn(q*10.)*.12,r=length(vU*vec2(1.,1.05));float a=smoothstep(1.,.15,r)*smoothstep(.18,.85,n+.28*(1.-r));gl_FragColor=vec4(uC,a*uA*smoothstep(.25,1.1,vD));}`});
  const m=inst(new THREE.PlaneGeometry(1,1),mat,spots.map(([x,y,z,s])=>{rnd();return {x,y:y+s*.02,z,s};}),false);m.receiveShadow=false;m.renderOrder=1;m.frustumCulled=false;scene.add(m);const c=new THREE.Color();
  upd.push((t,dt,pl,env)=>{if(!env)return;const h=env.hour,morning=ss(4.2,6.2,h)*(1-ss(7.8,9.8,h)),evening=ss(18.5,20.5,h)*(1-ss(22,23.5,h))*.5,k=Math.max(morning,evening)*.5;
    mat.uniforms.uA.value=k;m.visible=k>.01;if(m.visible)mat.uniforms.uC.value.copy(env.hor).lerp(c.copy(env.light),.18*(1-env.night));});
}

/* ---------- rocks ---------- */
let stone=null;
export function rockGeo(){const d=GFX.lite?1:2;if(stone&&stone.d===d)return stone;const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position,v=new THREE.Vector3();
  // cut by a few planes and roughened, so that it has faces and edges like broken stone
  const cut=[[.2,.9,.3,.62],[-.8,.3,.4,.7],[.7,.2,-.6,.72],[.1,-.5,.9,.74],[-.4,.5,-.8,.7],[.9,-.1,.5,.78]].map(([x,y,z,q])=>[new THREE.Vector3(x,y,z).normalize(),q]);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(.82+.36*fbm(v.x*1.7+4+v.y,v.z*1.7+v.y*1.3,3));for(const [n,q] of cut){const e=v.dot(n);if(e>q)v.addScaledVector(n,(q-e)*.85);}p.setXYZ(i,v.x*1.12,v.y,v.z);}
  g.computeVertexNormals();g.d=d;return stone=g;}
export function boulders(scene,map,spots,color){
  const list=[];for(const [cx,cz,R,n] of spots)for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,s=.4+rnd()*rnd()*2.6;(map.rocks??=[]).push([x,z,s*.8]);list.push({x,y:map.height(x,z)+s*.18,z,s,sy:s*.7,rx:rnd()*3,ry:rnd()*3,c:pick(['#847d74','#8f887d','#756f67','#99928a'])});}
  scene.add(inst(rockGeo(),std(color&&color[0]==='#'?color:'#ffffff',{surf:LAYER.rock,span:2.1,grain:1,bump:1.6}),list));}

/* ---------- small plants made of cards ---------- */
// each card: [picture, x, y, z, direction, width, length, turn, light at the root, light at the tip]
export function cards(list,up=1){const P=[],N=[],K=[],U=[],V=(x,y,z)=>new THREE.Vector3(x,y,z);for(const [cell,x,y,z,dir,w,h,roll=0,k0=.7,k1=1.1] of list){const [u0,v0,u1,v1]=CELL[cell],d=V(...dir).normalize(),r=(Math.abs(d.y)>.95?V(1,0,0):V(0,1,0).cross(d)).normalize().applyAxisAngle(d,roll),a=V(x,y,z),q=(s,t)=>a.clone().addScaledVector(r,w*s).addScaledVector(d,h*t),n=d.clone().multiplyScalar(1-up).add(V(0,up,0)).normalize();
    for(const [s,t] of [[-.5,0],[.5,0],[.5,1],[-.5,0],[.5,1],[-.5,1]]){const p=q(s,t),k=t?k1:k0;P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);K.push(k,k,k);U.push(s<0?u0:u1,t?v1:v0);}}
  const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',P,3);A('normal',N,3);A('color',K,3);A('aUv',U,2);return g;}
// a round little bush, about one metre wide
export function bushGeo(cell='twig',n=9){const L=[];for(let i=0;i<n;i++){const a=i*2.39996,e=.15+.8*((i*5)%n)/n;L.push([i%2&&cell==='twig'?'twig2':cell,0,.04,0,[Math.cos(a)*(1.1-e),.35+e,Math.sin(a)*(1.1-e)],.62,.66,i*1.3,.42,1.15]);}return cards(L,.6);}

/* ---------- banana plants ---------- */
export function bananas(scene,map,spots,cut){const P=[],N=[],L=[],V=(a,b)=>{P.push(...a);N.push(...b);},lite=GFX.lite,seg=lite?4:7;
  const n0=lite?6:9;for(let i=0;i<n0;i++){const a=i/n0*Math.PI*2+.3,len=2+(i%3)*.45,up=.8+(i%2)*.5,ca=Math.cos(a),sa=Math.sin(a),at=(t,s)=>{const w=.34*Math.pow(Math.sin(Math.PI*Math.min(1,t*.9+.06)),.6)*(t<.08?t/.08*.5+.12:1),y=2.3+up*t*1.9-1.85*t*t-Math.abs(s)*w*.42,o=.1+t*len;return [sa*o+ca*s*w,y,ca*o-sa*s*w];};
    for(let j=0;j<seg;j++){const t0=j/seg,t1=(j+1)/seg,sl=up*1.9-3.7*(t0+t1)/2,nr=s=>{const v=new THREE.Vector3(sa*-sl+ca*s*.55,len*.9,ca*-sl-sa*s*.55).normalize();return [v.x,v.y,v.z];};for(const s of [-1,1]){const q=[at(t0,0),at(t1,0),at(t1,s),at(t0,s)],m=nr(s);for(const k of s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){V(q[k],m);L.push(k===0||k===3?t0:t1,k>1?s:0);}}}}
  const st=mergeSoft([new THREE.CylinderGeometry(.11,.2,2.5,lite?6:10,1,true).translate(0,1.15,0)]),c=st.attributes.position;P.push(...c.array);N.push(...st.attributes.normal.array);for(let i=0;i<c.count;i++)L.push(-1,c.getY(i));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aL',new THREE.Float32BufferAttribute(L,2));
  const mat=std('#ffffff',{side:THREE.DoubleSide,flatShading:false,roughness:.55,surf:-1}),prev=mat.onBeforeCompile;mat.onBeforeCompile=(s,r)=>{prev.call(mat,s,r);s.uniforms.uSl=SKY.sun;s.uniforms.uSk=SKY.sunCol;s.vertexShader='attribute vec2 aL;varying vec2 vL;varying vec3 vLw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=aL;vLw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='uniform vec3 uSl,uSk;varying vec2 vL;varying vec3 vLw;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(vL.x<-.01)diffuseColor.rgb=mix(vec3(.13,.115,.05),vec3(.17,.10,.05),.5+.5*sin(vL.y*9.+vLw.x))*(.8+.3*sin(vL.y*31.));else{float s=abs(vL.y),v=sin((vL.x*7.-s*.9)*40.),tear=fract(sin(floor((vL.x*7.-s*.9)*5.)*91.7+floor(vLw.x*.5)*7.)*437.5);if(tear>.8&&s>.45&&fract((vL.x*7.-s*.9)*5.)<.3*(s-.35))discard;
      diffuseColor.rgb*=(.86+.1*v)*(1.-.25*smoothstep(.75,1.,s));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.36,.13),smoothstep(.1,.03,s));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.13,.05),smoothstep(.93,1.,max(s,vL.x))*.7);}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(vL.x>-.01){vec3 ve=normalize(vLw-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,1.25,.4)*uSk*(.12+.5*pow(max(dot(ve,uSl),0.),2.));}`);};mat.customProgramCacheKey=()=>'banana';
  const list=spots.map(([x,z])=>({x,y:map.height(x,z)-.1,z,ry:rnd()*6,s:.8+rnd()*.6,c:pick(['#7ba244','#87ad4c','#6b943f'])})),m=inst(g,sway(mat,.22),list);scene.add(m);
  if(cut)cut.list=[...(cut.list||[]),...list];if(cut)cut.push((x,z)=>list.forEach((o,i)=>{if(o.s>0&&Math.abs(o.x-x)<1.7&&Math.abs(o.z-z)<1.7){o.s=0;o.y=-90;setInst(m,i,{...o,s:1e-4});m.instanceMatrix.needsUpdate=true;}}));}

/* ---------- cattle ---------- */
// cows and goats: a soft body with legs that walk, a neck that bends down to graze, patches on the light ones
function beast(goat){const lite=GFX.lite,a=lite?6:12,b=lite?4:9,B=(sx,sy,sz,x,y,z,rx=0)=>new THREE.SphereGeometry(1,a,b).scale(sx,sy,sz).rotateX(rx).translate(x,y,z),C=(r0,r1,h,x,y,z,rx=0,rz=0)=>new THREE.CylinderGeometry(r0,r1,h,lite?5:8).rotateX(rx).rotateZ(rz).translate(x,y,z);
  const legs=[[-.24,.62],[.24,.62],[-.24,-.68],[.24,-.68]],body=[B(.42,.45,1.08,0,1.02,-.04),B(.33,.43,.42,0,1.02,.62),B(.36,.38,.36,0,1.1,-.72),B(.36,.36,.8,0,.92,-.08),C(.02,.035,.85,0,.84,-1.02,.12),B(.06,.12,.06,0,.42,-1.07)];if(!goat)body.push(B(.16,.13,.2,0,.62,-.5));
  const L=[];const count=g=>(g.index?g.index.count:g.attributes.position.count);for(const g of body)for(let i=0;i<count(g);i++)L.push(0);legs.forEach(([x,z],i)=>{for(const g of [C(.12,.075,.5,x,.58,z),C(.06,.055,.42,x,.2,z)]){body.push(g);for(let k=0;k<count(g);k++)L.push(i===0||i===3?1:-1);}const h=C(.075,.085,.1,x,.05,z+.01);body.push(h);for(let k=0;k<count(h);k++)L.push(i===0||i===3?1.5:-1.5);});
  const g=mergeSoft(body);g.setAttribute('aL',new THREE.Float32BufferAttribute(L,1));
  // neck and head, turning about the shoulder
  const H=[B(.2,.27,.5,0,.1,.3,-.35),B(.17,.2,.2,0,.33,.74),B(.12,.13,.27,0,.24,.98,.25),B(.115,.095,.1,0,.16,1.18)],n0=H.length;for(const s of [-1,1]){H.push(B(.15,.035,.07,s*.26,.4,.66));H.push(goat?C(.012,.035,.3,s*.08,.62,.62,-.5):C(.012,.035,.24,s*.2,.52,.66,0,-s*.7));H.push(B(.022,.025,.022,s*.135,.36,.86));}
  const M=[];H.forEach((q,i)=>{const k=i===3?2:i>=n0?[1,3,2][(i-n0)%3]:0;for(let j=0;j<count(q);j++)M.push(k);});const h=mergeSoft(H);h.setAttribute('aL',new THREE.Float32BufferAttribute(M,1));return [g,h];}
function hide(head){const m=std('#ffffff',{flatShading:false,surf:-1,roughness:.85}),prev=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);s.uniforms.uNz={value:noise()};
    s.vertexShader='attribute float aL,aG;varying float vL,vSd;varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vL=aL;vQ=position;vSd=fract(float(gl_InstanceID)*.618);${head?'':'if(abs(aL)>.5){float k=(.86-position.y)*aG*sign(aL);transformed.z+=k;transformed.y+=max(0.,aG*sign(aL))*.0+abs(k)*.12;}'}`);
    s.fragmentShader='uniform sampler2D uNz;varying float vL,vSd;varying vec3 vQ;\nfloat nq(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uNz,(i+f+.5)/256.).r;}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {float hr=nq(vQ.zy*vec2(9.,40.)+vSd*50.)*.5+nq(vec2(vQ.x*30.,vQ.z*7.))*.5,l=dot(diffuseColor.rgb,vec3(.33)),pt=nq(vec2(vQ.z*2.2+vSd*61.,vQ.y*2.+vQ.x*1.6+vSd*17.));if(l>.4)diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.95,.92,.86),vSd>.5?vec3(.13,.055,.03):vec3(.02,.018,.017),smoothstep(.5,.55,pt)*step(.25,vSd));
      diffuseColor.rgb*=.78+.4*hr;diffuseColor.rgb*=mix(.72,1.,smoothstep(.55,1.2,vQ.y${head?'+1.':''}));${head?'if(vL>2.5)diffuseColor.rgb=vec3(.35,.3,.22);else if(vL>1.5)diffuseColor.rgb=vec3(.05,.03,.028);':'if(abs(vL)>1.2)diffuseColor.rgb=vec3(.035,.028,.024);'}}`);};
  m.customProgramCacheKey=()=>'hide'+(head?1:0);m.userData.std=0;return m;}
export function herd(scene,upd,map,centres,n,colors,o={}){
  const list=[];for(let i=0;i<n;i++){const c=centres[i%centres.length],a=rnd()*6.28,r=rnd()*c[2];list.push({cx:c[0],cz:c[1],R:c[2],x:c[0]+Math.cos(a)*r,z:c[1]+Math.sin(a)*r,ry:rnd()*6.28,v:0,c:colors[i%colors.length],p:0,b:1});}
  const sc=o.scale||1,[bg,hg]=beast(sc<.8),mk=(g,m)=>{g.setAttribute('aG',new THREE.InstancedBufferAttribute(new Float32Array(n),1));const q=inst(g,m,list.map(a=>({...a,y:0})));q.frustumCulled=false;scene.add(q);return q;},body=mk(bg,hide(false)),head=mk(hg,hide(true)),G=bg.attributes.aG,T={x:0,y:0,z:0,ry:0,rx:0,s:sc,order:'YXZ'};
  if(o.bells)o.bells.push(list);if(o.herds)o.herds.push({list,scale:sc});let fr=0;
  upd.push((t,dt,pl)=>{fr++;list.forEach((a,i)=>{
      if(a.off){T.x=T.z=T.ry=T.rx=0;T.y=-90;setInst(body,i,T);setInst(head,i,T);return;}
      if(pl&&pl.veh&&!pl.veh.k.animal){const dx=a.x-pl.pos.x,dz=a.z-pl.pos.z,d=Math.hypot(dx,dz);if(d<13&&pl.speed>3){a.ry=Math.atan2(dx,dz);a.run=1.6;}}
      if(a.run>0){a.run-=dt;a.v=a.run>0?4.6:0;}
      if(Math.random()<.004)a.v=a.v?0:.6+Math.random()*.6;if(Math.random()<.01)a.ry+=(Math.random()-.5);
      if(Math.hypot(a.x-a.cx,a.z-a.cz)>a.R)a.ry=Math.atan2(a.cx-a.x,a.cz-a.z);
      {// round houses and ponds, and never into them
        const nx=a.x+Math.sin(a.ry)*a.v*dt,nz=a.z+Math.cos(a.ry)*a.v*dt,S=pl&&pl.solids,wall=(x,z)=>meshH(map,x,z)<.3||S&&!!S.inside(x,meshH(map,x,z)+.9,z,.7*sc);if(!a.v){if((fr+i)%90===0&&wall(a.x,a.z)){a.v=1;a.ry=Math.atan2(a.cx-a.x,a.cz-a.z)+(Math.random()-.5);}}else if(!wall(nx+Math.sin(a.ry)*.6,nz+Math.cos(a.ry)*.6)||wall(a.x,a.z)){a.x=nx;a.z=nz;}else a.ry+=1.2+Math.random();}
      const h=gnd(map,a.x,a.z);a.y=h;a.sr=a.sr===undefined?a.ry:a.sr+Math.atan2(Math.sin(a.ry-a.sr),Math.cos(a.ry-a.sr))*Math.min(1,dt*4);a.p+=a.v*dt*4.2/sc;a.b+=((a.v?0:1)-a.b)*Math.min(1,dt*2.5);
      G.array[i]=Math.sin(a.p)*Math.min(.5,a.v*.45)*(a.v?1:0);T.x=a.x;T.y=h-.02;T.z=a.z;T.ry=a.sr;T.rx=0;setInst(body,i,T);
      const s=Math.sin(a.sr),c=Math.cos(a.sr);T.x+=s*.72*sc;T.z+=c*.72*sc;T.y=h+1.12*sc;T.rx=a.b*(.92+Math.sin(t*1.7+i*2)*.06)+(1-a.b)*Math.sin(a.p)*.05;setInst(head,i,T);});
    body.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=G.needsUpdate=true;});void fr;
}

/* ---------- models in a few calls ---------- */
// like bake() in common.js, but parts with different surfaces stay apart, so that stone stays stone and wood stays wood
export function fuse(root,flat=true){root.updateMatrixWorld(true);const jobs=new Map(),inv=new THREE.Matrix4(),X=new THREE.Matrix4(),v=new THREE.Vector3(),N=new THREE.Matrix3();
  const visit=(o,node)=>{for(const c of o.children){const m=c.material;if(c.isMesh&&!c.isInstancedMesh&&!c.children.length&&c.visible&&!c.userData.keep){if(!m.isMeshStandardMaterial||!m.userData.std&&!m.userData.tile||m.transparent||m.map||m.emissive.getHex()||m.vertexColors)continue;const u=m.userData,r=m.roughness<.22?.12:m.roughness<.5?.32:m.roughness<.7?.6:.9,t=m.metalness<.2?0:m.metalness,k=[u.std,u.tile,r,Math.round(t*3),m.side,m.flatShading,c.castShadow,u.surf,u.skin?u.skin.id:'',...(GFX.lite?[]:[u.span,u.whole,u.grain,u.bump])].join('|');let J=jobs.get(node);if(!J)jobs.set(node,J=new Map());let b=J.get(k);if(!b)J.set(k,b={m,r,t,list:[],cast:c.castShadow});b.list.push(c);}
      else if(c.children.length&&!c.isInstancedMesh)visit(c,flat?node:c);}};visit(root,root);
  for(const [node,J] of jobs){inv.copy(node.matrixWorld).invert();for(const {m,r,t,list,cast} of J.values()){if(list.length<2)continue;const parts=list.map(o=>o.geometry.index?o.geometry.toNonIndexed():o.geometry),n=parts.reduce((s,g)=>s+g.attributes.position.count,0),p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3);let i=0;
      list.forEach((o,k)=>{const P=parts[k].attributes.position,Q=parts[k].attributes.normal,l=o.material.color,flip=o.matrixWorld.determinant()<0;X.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(X);for(let a=0;a<P.count;a++){const e=flip?a-a%3+[0,2,1][a%3]:a;v.fromBufferAttribute(P,e).applyMatrix4(X).toArray(p,i);v.fromBufferAttribute(Q,e).applyMatrix3(N).normalize().toArray(q,i);c[i]=l.r;c[i+1]=l.g;c[i+2]=l.b;i+=3;}o.removeFromParent();});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));const {std:s,surf,span,whole,grain,bump,tile}=m.userData;
      const q2=std('#ffffff',{dry:s==='d',vertexColors:true,roughness:r,metalness:t,side:m.side,flatShading:m.flatShading,surf,span,whole,grain,bump}),z=new THREE.Mesh(g,tile?tiled(q2,...tile):m.userData.skin?m.userData.skin.on(q2):q2);z.castShadow=cast;z.receiveShadow=true;node.add(z);}}
  return root;}
/* ---------- crags ---------- */
// The mountains of a map are drawn with corners six metres apart. This adds what lies between them: ribs, gullies and broken faces,
// as light and shade on the steep and high parts of the ground, at any distance.
// zones: [x,z,radius] of rocky places further down
export function crags(map,from=60,o={}){const m=map.groundMat,prev=m.onBeforeCompile,key=m.customProgramCacheKey(),lite=GFX.lite;m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);const at='float wet=0.;';if(!s.fragmentShader.includes(at)||!s.fragmentShader.includes('float n2(vec2'))return;
    s.fragmentShader=s.fragmentShader.replace('void main() {',`float cr3(vec3 p){float z=floor(p.z),f=p.z-z;f=f*f*(3.-2.*f);vec2 q=vec2(37.,17.)*z;return mix(n2(p.xy+q),n2(p.xy+q+vec2(37.,17.)),f);}
      float crg(vec3 p,float fine){float a=1.-abs(cr3(p)*2.-1.),b=1.-abs(cr3(p*2.13+7.)*2.-1.),s=a*a*.55+b*b*.28;${lite?'':'if(fine>.02){float c=1.-abs(cr3(p*4.7+3.)*2.-1.);s+=c*c*.17*fine;}'}return s;}
      void main() {`).replace(at,at+`
      {float zo=0.,st=smoothstep(.86,.62,gN.y),hi=smoothstep(${from.toFixed(1)},${(from+45).toFixed(1)},vW.y+st*30.)*max(st,smoothstep(${(o.high||150).toFixed(1)},${((o.high||150)+70).toFixed(1)},vW.y)*.6);
      ${(o.zones||[]).map(([x,z,r])=>`zo=max(zo,1.-smoothstep(${(r*.7).toFixed(1)},${r.toFixed(1)},distance(vW.xz,vec2(${x.toFixed(1)},${z.toFixed(1)}))));`).join('')}hi=max(hi,zo*smoothstep(.92,.75,gN.y)*smoothstep(.0,1.2,vW.y));zo*=.85;
      if(hi>.02){float px=length(fwidth(vW)),fine=1.-smoothstep(1.5,7.,px);vec3 p=vec3(vW.x,vW.y*.42,vW.z)/${(o.size||19).toFixed(1)}+vec3(0.,cr3(vW/70.)*1.6,0.);float e=.07,g=crg(p,fine);vec3 G=vec3(crg(p+vec3(e,0.,0.),fine)-g,(crg(p+vec3(0.,e,0.),fine)-g)*.42,crg(p+vec3(0.,0.,e),fine)-g)/e;
        float sno=smoothstep(.42,.62,min(diffuseColor.r,diffuseColor.b));G-=gN*dot(G,gN);float am=hi*(1.-smoothstep(6.,26.,px))*max(zo,mix(.26,1.,smoothstep(.12,1.6,px)));gN=normalize(gN-G*am*mix(.6,.3,sno));diffuseColor.rgb*=mix(1.,mix(.5+1.05*g,.82+.32*g,sno),am);}}`);};m.customProgramCacheKey=()=>key+'|crag'+from+(o.zones||[]).length+(lite?'l':'');}
/* ---------- roads that follow the ground across their width ---------- */
// The plain ribbon knows the ground only along its two edges; where a crest runs along the road the ground came up through the asphalt.
// Pieces where that happens are laid in several strips.
export const draped=map=>{const R=new Roads(map);R.add=function(pts,w,c,o={}){const curve=new THREE.CatmullRomCurve3(pts.map(([x,z])=>new THREE.Vector3(x,0,z)),!!o.closed,'centripetal'),L=curve.getLength(),n=Math.max(2,Math.ceil(L/(o.step||2.4))),lift=o.lift??.16,minH=o.minH??-.3,kc=c+(o.sett?'|s':o.flag?'|f':w<3.5?'|p':''),sp=w<3.5?{list:[],ua:0,ub:1}:spans(this.map,curve,L,w);
    let set=this.sets.get(kc);if(!set){set={pos:[],idx:[],ar:[],path:w<3.5,sett:o.sett||(o.flag?'f':0)};this.sets.set(kc,set);}const P=new THREE.Vector3(),T=new THREE.Vector3(),m=Math.max(2,Math.round(w/(GFX.lite?1.1:.7))),row=(u,k,even)=>{curve.getPointAt(u,P);curve.getTangentAt(u,T);const b=set.pos.length/3,v=[],dk=over(sp,u),hy=(x,z)=>dk===null?o.on?o.on(x,z):meshH(this.map,x,z):dk-.04,q=w/2,y0=even?hy(P.x+T.z*q,P.z-T.x*q):0,y1=even?hy(P.x-T.z*q,P.z+T.x*q):0;for(let j=0;j<=k;j++){const s=(j/k-.5)*w,x=P.x-T.z*s,z=P.z+T.x*s,y=even?y0+(y1-y0)*j/k:hy(x,z);v.push(y);set.pos.push(x,y+lift+.04,z);set.ar.push(s,w/2);}return {b,v,k,ok:o.on||dk!==null||u>=sp.ua&&u<=sp.ub&&meshH(this.map,P.x,P.z)>minH};},
      bulge=u=>{if(over(sp,u)!==null||sp.list.some(s=>Math.min(Math.abs(u-s.a),Math.abs(u-s.b))*L<4))return 1;if(o.on)return 1;curve.getPointAt(u,P);curve.getTangentAt(u,T);const y=s=>meshH(this.map,P.x-T.z*s,P.z+T.x*s),a=y(-w/2),e=y(w/2);let d=0;for(let j=1;j<m;j++)d=Math.max(d,y((j/m-.5)*w)-(a+(e-a)*j/m));return d;},join=(A,B)=>{for(let j=0;j<A.k;j++){const a=A.b+j,b=B.b+j;set.idx.push(a,a+1,b,a+1,b+1,b);}};
    const lon=i=>{const y=u=>{curve.getPointAt(u,P);curve.getTangentAt(u,T);return [-w/2,-w/4,0,w/4,w/2].map(s=>meshH(this.map,P.x-T.z*s,P.z+T.x*s));},a=y(i/n),b=y((i+1)/n);let d=0;for(const f of [.25,.5,.75])y((i+f)/n).forEach((v,k)=>{d=Math.max(d,v-a[k]-(b[k]-a[k])*f);});return d;};
    const D=[];for(let i=0;i<=n;i++)D.push(Math.max(bulge(i/n),i<n?bulge((i+.5)/n):0,i<n?lon(i):0));let last=null,lf=false;
    const fin=i=>i>=0&&i<n&&Math.max(D[i],D[i+1])>.07;for(let i=0;i<n;i++){const fine=fin(i),k=fine?m:1,q=fine?(GFX.lite?2:4):1;let A=last&&lf===fine?last:row(i/n,k,fine&&i>0);for(let e=1;e<=q;e++){const B=row((i+e/q)/n,k,fine&&e===q&&i<n-1&&!fin(i+1));if(A.ok&&B.ok)join(A,B);A=B;}last=A;lf=fine;}
    this.curves.push({curve,L,w,sp,on:o.on});return curve;};return R;};
/* ---------- the ground of the high mountains ---------- */
// the high mountains: layered rock, darker in the gullies, green ledges low down, scree under the walls, snow that lies where it can hold
export function alpine(o,x,z,h,sl,gx,gz,P){const n=fbm(x*.05,z*.05),rk=Math.max(ss(P.steep0,P.steep1,sl)*ss(P.minH||0,(P.minH||0)+25,h),ss(P.rock0,P.rock1,h+n*24)),A=P.rockA||'#77706a',B=P.rockB||'#9a9080',D=P.rockC||'#4f4a46',f=fbm(x*.19+9,z*.19-4,3),w=fbm(x*.017+2,z*.017+5,3);
  if(rk>0){const st=.5+.5*Math.sin(h*.21+w*13+n*2.4);paint2(o,A,B,st*.65+f*.35,rk);paint(o,D,rk*ss(.52,.3,f)*.8);if(st<.2)paint(o,D,rk*.45);if(P.granite)paint(o,P.granite,rk*ss(P.snow0-40,P.snow0+60,h)*.35);
    paint(o,'#6f7a48',rk*ss(1.45,.75,sl)*ss(P.snow0-10,P.snow0-60,h)*ss(.42,.6,f*.5+n*.5)*.9);paint2(o,'#a09a8e','#878074',f,rk*ss(.62,.8,sl)*ss(1.12,.9,sl)*ss(.45,.62,w)*.75);}
  const big=fbm(x*.011+3,z*.011-7),e=h+(big-.5)*70+n*10+(f-.5)*46,sn=ss(P.snow0,P.snow1,e)*(1-ss(P.snowSteep-.25,P.snowSteep+.5,sl+(.5-f)*1.5)*.96),deep=ss(P.snow1+20,P.snow1+120,h)*(1-ss(P.snowSteep+.35,P.snowSteep+1.15,sl+(.5-f)*1.9)*.93),snow=Math.max(sn,deep);
  if(snow>0)paint2(o,'#e8e9ea','#c2cbd8',ss(-.05,.7,gz)*.75+ss(.5,1.4,sl)*.25,snow);}

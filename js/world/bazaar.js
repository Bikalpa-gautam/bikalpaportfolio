import * as THREE from 'three';
import {inst,meshH,mergeSoft,std,mix,rbox,tiled,GFX} from './common.js?v=20';
import {concrete,ashlar,boards,iron,paint} from './landmarks.js?v=20';
import {roofY} from './house.js?v=20';
import {LAYER} from './surface.js?v=20';
// The streets of Pokhara at eye level: shutters half of them open, sign boards with pictures, steps of slate along the shops, open galleries
// with white rails, sheets of tin over the roofs, black kerbs with white, trees in round walls of stone.
const SIGN=['#b5322c','#1f5fa8','#1f7a4c','#e07b1f','#e8b92c','#5a2f7a','#14202c','#c2185b','#0f8a8f','#f1ece0'],SHUT=['#3f6f9f','#8e979c','#c9ccc9','#2f7d86','#4a7d55','#7b8488','#b9a184','#5b6f86'];
const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,n)=>new THREE.CylinderGeometry(a,b,h,n);
/* pictures for the boards: what is sold is drawn, nothing is written */
function pictures(){const c=document.createElement('canvas'),S=96;c.width=S*4;c.height=S*4;const g=c.getContext('2d');g.lineWidth=6;g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle='#fff';
  const D=[()=>{g.moveTo(10,76);g.lineTo(38,24);g.lineTo(52,48);g.lineTo(62,34);g.lineTo(86,76);g.closePath();g.fill();},// a mountain
    ()=>{g.moveTo(20,36);g.lineTo(26,74);g.lineTo(58,74);g.lineTo(64,36);g.closePath();g.fill();g.beginPath();g.arc(66,50,11,-1.4,1.6);g.stroke();for(const x of [32,44,56]){g.beginPath();g.moveTo(x-2,26);g.quadraticCurveTo(x+5,20,x-1,13);g.stroke();}},// tea
    ()=>{g.fillRect(12,50,72,16);g.fillRect(12,28,7,48);g.fillRect(77,44,7,32);g.beginPath();g.ellipse(33,43,11,7,0,0,7);g.fill();},// a bed
    ()=>{g.arc(48,50,24,0,7);g.lineWidth=9;g.stroke();g.lineWidth=6;g.fillRect(36,14,24,12);g.beginPath();g.arc(48,50,8,0,7);g.fill();},// a watch or a lens
    ()=>{g.moveTo(14,46);g.lineTo(82,46);g.quadraticCurveTo(76,78,48,78);g.quadraticCurveTo(20,78,14,46);g.fill();g.beginPath();g.moveTo(40,40);g.lineTo(76,14);g.moveTo(52,40);g.lineTo(84,22);g.stroke();},// noodles
    ()=>{g.moveTo(12,58);g.lineTo(84,58);g.lineTo(70,76);g.lineTo(26,76);g.closePath();g.fill();g.beginPath();g.moveTo(46,52);g.lineTo(46,14);g.lineTo(76,50);g.closePath();g.fill();},// a boat
    ()=>{g.moveTo(10,42);g.quadraticCurveTo(48,2,86,42);g.quadraticCurveTo(48,26,10,42);g.fill();g.beginPath();g.moveTo(14,42);g.lineTo(46,72);g.moveTo(82,42);g.lineTo(50,72);g.stroke();g.beginPath();g.arc(48,78,7,0,7);g.fill();},// a paraglider
    ()=>{g.arc(26,62,15,0,7);g.stroke();g.beginPath();g.arc(70,62,15,0,7);g.stroke();g.beginPath();g.moveTo(26,62);g.lineTo(42,38);g.lineTo(62,38);g.lineTo(70,62);g.moveTo(42,38);g.lineTo(50,62);g.lineTo(62,38);g.moveTo(60,28);g.lineTo(70,28);g.stroke();},// a bicycle
    ()=>{g.moveTo(28,14);g.lineTo(28,50);g.quadraticCurveTo(30,60,50,60);g.lineTo(76,64);g.quadraticCurveTo(86,68,84,78);g.lineTo(22,78);g.lineTo(18,56);g.lineTo(22,14);g.closePath();g.fill();},// a boot
    ()=>{for(let i=0;i<5;i++){const a=i*1.2566-1.57;g.beginPath();g.arc(48+Math.cos(a)*18,44+Math.sin(a)*18,12,0,7);g.fill();}g.fillRect(45,60,6,26);},// a flower
    ()=>{g.moveTo(12,40);g.lineTo(48,16);g.lineTo(84,40);g.lineTo(76,40);g.lineTo(76,78);g.lineTo(20,78);g.lineTo(20,40);g.closePath();g.fill();g.globalCompositeOperation='destination-out';g.fillRect(41,52,14,26);g.globalCompositeOperation='source-over';},// a house
    ()=>{g.ellipse(44,48,26,15,0,0,7);g.fill();g.beginPath();g.moveTo(66,48);g.lineTo(86,34);g.lineTo(86,62);g.closePath();g.fill();},// a fish
    ()=>{g.fillRect(14,30,68,46);g.fillRect(34,20,28,12);g.globalCompositeOperation='destination-out';g.beginPath();g.arc(48,53,15,0,7);g.fill();g.globalCompositeOperation='source-over';g.beginPath();g.arc(48,53,8,0,7);g.fill();},// a camera
    ()=>{g.arc(48,48,17,0,7);g.fill();for(let i=0;i<8;i++){const a=i*.785;g.beginPath();g.moveTo(48+Math.cos(a)*25,48+Math.sin(a)*25);g.lineTo(48+Math.cos(a)*36,48+Math.sin(a)*36);g.stroke();}},// the sun
    ()=>{g.moveTo(30,18);g.lineTo(12,34);g.lineTo(22,46);g.lineTo(30,40);g.lineTo(30,80);g.lineTo(66,80);g.lineTo(66,40);g.lineTo(74,46);g.lineTo(84,34);g.lineTo(66,18);g.quadraticCurveTo(48,32,30,18);g.fill();},// a shirt
    ()=>{g.moveTo(48,82);g.quadraticCurveTo(6,50,16,28);g.quadraticCurveTo(30,8,48,30);g.quadraticCurveTo(66,8,80,28);g.quadraticCurveTo(90,50,48,82);g.fill();}];// a heart
  D.forEach((f,i)=>{g.save();g.translate(i%4*S,(i>>2)*S);g.beginPath();g.rect(0,0,S,S);g.clip();g.beginPath();f();g.restore();});const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;}
let PIC=null;
function boardMat(night){PIC??=pictures();const m=std('#ffffff',{roughness:.5,surf:-1,flatShading:false,emissive:0xffffff,emissiveIntensity:0}),prev=m.onBeforeCompile,key=m.customProgramCacheKey(),k={value:0};night.push(v=>{k.value=v;});
  m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);s.uniforms.uPic={value:PIC};s.uniforms.uLit=k;s.vertexShader='flat varying vec4 vBd;varying vec2 vBp;varying float vBf;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBf=step(.5,abs(normal.z));vBp=position.xy;vBd=vec4(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71),sign(normal.z));');
    s.fragmentShader='flat varying vec4 vBd;varying vec2 vBp;varying float vBf;uniform sampler2D uPic;uniform float uLit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float bl_=0.;if(vBf>.5){vec2 q=vBp*vBd.xy;q.x*=vBd.w;float tall=step(vBd.x,vBd.y),L=max(vBd.x,vBd.y),B=min(vBd.x,vBd.y),n=max(1.,floor(L/B/2.3)),al=(tall>.5?-q.y:q.x)/L+.5,i=floor(al*n);vec2 c=vec2((fract(al*n)-.5)*L/n,tall>.5?q.x:q.y);vec2 u=(tall>.5?vec2(c.y,-c.x):c)/(B*.78)+.5;
        float id=floor(fract(vBd.z*7.13+i*.391)*16.);vec3 b=diffuseColor.rgb;float lum=dot(b,vec3(.3,.6,.1));vec3 ink=lum>.42?mix(vec3(.05,.07,.12),vec3(.45,.05,.04),step(.5,fract(vBd.z*3.7))):fract(vBd.z*5.3)<.35?vec3(.85,.62,.10):vec3(.86,.84,.78);
        vec2 e=vBd.xy*.5-abs(vBp*vBd.xy);float ed=min(e.x,e.y);diffuseColor.rgb=mix(b,ink,(smoothstep(.05,.06,ed)-smoothstep(.075,.085,ed))*step(.4,fract(vBd.z*11.)));
        if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){float a=texture2D(uPic,vec2((mod(id,4.)+u.x)/4.,1.-(floor(id/4.)+1.-u.y)/4.)).a;diffuseColor.rgb=mix(diffuseColor.rgb,ink,a);}bl_=1.;}`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=diffuseColor.rgb*bl_*uLit*.75;');};m.customProgramCacheKey=()=>key+'|board1';return m;}
// roller shutters: narrow slats
function slats(){const m=std('#ffffff',{roughness:.48,metalness:.25,surf:LAYER.concrete,span:3.1,grain:.22,bump:.1}),prev=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);s.vertexShader='varying float vSl;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSl=position.y*length(instanceMatrix[1].xyz);');s.fragmentShader='varying float vSl;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float w=vSl/.085,a=1.-smoothstep(.2,.7,fwidth(w));normal=normalize(normal+vec3(0.,cos(w*6.2832)*.5*a,0.));diffuseColor.rgb*=1.-.28*a*smoothstep(.30,.5,abs(fract(w)-.5));}');};m.customProgramCacheKey=()=>key+'|slat';return m;}
export function bazaar(scene,map,night,R){const L={step:[],shut:[],board:[],flag:[],post:[],edge:[],pipe:[],tin:[],leg:[],wear:[],lid:[],sun:[],ac:[],kerb:[],ring:[],seat:[]},of=(...a)=>a[Math.min(a.length-1,R()*a.length|0)],lite=GFX.lite;
  return {L,front(o,{y,a,span,at,g,push,fit,frontage,side,fronts,fx,fz,n}){const P=(k,u,yy,out,sx,sy,sz,c,q)=>{const [x,z]=at(u,out);L[k].push({x,y:yy,z,sx,sy,sz,ry:a,c,...q});},nw=o.nw,main=o.zone==='main',fh=o.h/n,shop=fit&&o.shop,W=span-.12;
    frontage(o,side,0,shop?span*.5:.62,shop?2:fit?1:0);const lift=shop?.42:0,f=g+lift;
    if(shop){// steps of slate along the whole front, then one bay after the other
      const st=lite?1:2;for(let i=0;i<=st;i++){const h=lift*(i+1)/(st+1);P('step',0,g+h-(lift/(st+1)+.5)/2,1.15-.32*i-.25,W,lift/(st+1)+.5,.5+(i===st?.5:.05),'#8f8b84');}
      const m=Math.max(1,Math.round(span/2.9)),bw=W/m,H=Math.min(2.35,fh-lift-.42),pc=nw.wall===3?'#8b6a50':R()<.3?'#8f7a62':o.body,own=of(...SHUT),same=R()<.5;
      for(let i=0;i<=m;i++)P('post',-W/2+.11+(W-.22)*i/m,f+H/2-.25,.06,.26,H+.6,.22,pc);P('post',0,f+H+.22,.05,W,.42,.2,o.body);
      for(let i=0;i<m;i++){const u=-W/2+bw*(i+.5),w=bw-.24,open=R()<(main?.66:.5);if(!open){P('shut',u,f+H/2,.015,w,H,.05,same?own:of(...SHUT));continue;}
        const kd=of(0,0,1,2,2,5);push('glass',u,f+H/2,-.02,w,H,.05+.002*kd);const door=w>1.7;if(R()<.6){push('bar',u-w/2+.05,f+H/2,.02,.07,H,.07,'#2c2f33');push('bar',u+w/2-.05,f+H/2,.02,.07,H,.07,'#2c2f33');if(door)push('bar',u+(R()<.5?-.25:.25)*w,f+H/2,.02,.06,H,.06,'#2c2f33');}
        P('lid',u,f+H-.11,.07,w,.24,.22,'#9aa0a3');
        // clothes, bags and flags hang outside, fruit stands on the steps
        const v=R();if(v<.4){const k=lite?3:Math.floor(w/.37);for(let j=0;j<k;j++)if(R()<.85)P('wear',u+(-.5+(j+.5)/k)*w,f+H-.62-R()*.12,.24+R()*.1,.33,.52+R()*.18,.12,of('#c23b2e','#2f6fb3','#e2b13c','#3a7d5a','#7a4a8a','#e07b1f','#2c3440','#d9d2c2','#b98aa0'));}
        else if(v<.62)for(let j=0,k=Math.floor(w/.62);j<k;j++){const q=u+(-.5+(j+.5)/k)*w;push('crate',q,f+.2,.55,.54,.4,.44,of('#b08a5e','#3f6fa0','#9c7850'));push('goods',q,f+.24,.55,.54,.42,.44,of('#c23b2e','#e0a52c','#6d8f3c','#d9662f','#e8c94a'));}
        else if(v<.74){push('pot',u-w*.36,f+.18,.5,.36,.36,.36,'#a05a40');push('plant',u-w*.36,f+.34,.5,.62,.7,.62,'#9fc58f');}}
      // boards above the shops: one long, or one for each
      const by=f+H+.62;if(by+.45<y+o.h+.3){const c=of(...SIGN);if(R()<.35||m===1)P('board',0,by,.2,W*.94,.68,.09,c);else for(let i=0;i<m;i++)if(R()<.9)P('board',-W/2+bw*(i+.5),by+(R()-.5)*.08,.2,bw*.92,.6+R()*.12,.09,of(...SIGN));}
      if(R()<.38){const u=of(-1,1)*(W/2-.5),h=1.5+R()*.9,yy=f+H+1.4+h/2+(n>3?R()*fh:0);if(yy+h/2<y+o.h){const [x,z]=at(u,.62);L.flag.push({x,y:yy,z,sx:.72,sy:h,sz:.08,ry:a+Math.PI/2,c:of(...SIGN)});P('leg',u,yy+h*.36,.34,.04,.04,.5,'#4a4d50');P('leg',u,yy-h*.36,.34,.04,.04,.5,'#4a4d50');}}
      if(R()<.3)P('tin',0,f+H+.34,1.0,W*.98,.04,1.9,of('#4f86bd','#8d9296','#3f7a5f','#a9422f','#d8d4c8'),{rx:.2,order:'YXZ'});
      fronts.push({x:fx,z:fz,a,W,o});}
    else if(fit){push('surr',0,g+1.14,.05,1.3,2.35,.14,of('#e9e2d2','#8a6a4c','#c9c0ae'));push('door',0,g+1.05,.05,.96,2.1,.1,of('#7a4a2e','#3f688c','#4a7a5a','#8a3f2f','#5a5f63'));P('step',0,g-.1,.45,1.7,.4,.8,'#9a958b');if(R()<.4)for(const s of [-1,1]){push('pot',s*.95,g+.18,.4,.38,.38,.38,'#a05a40');push('plant',s*.95,g+.34,.4,.7,.8,.7,'#a9cf95');}fronts.push({x:fx,z:fz,a,W:1.6,o,home:1});}
    // above: slabs with a painted edge; galleries with posts and white rails; balconies in front of some windows
    const rc=of('#eceae4','#eceae4','#c9ced1','#3f4a52','#4a6d8f'),gal=nw.front===1;
    for(let k=1;k<=n;k++){if(o.type!=='flat'&&k===n)break;const yy=y+k*fh,naked=nw.raw&&k===n;P('edge',0,yy-.16,.05,W+(gal?.1:.02),k===n?.34:.4,gal?.5:.2,naked?'#a19d94':o.trim);if(k===n)break;const bare=nw.raw&&k===n-1;
      if(gal&&!bare){const m=Math.max(1,Math.round(span/3.1));for(let i=0;i<=m;i++)P('post',-W/2+.13+(W-.26)*i/m,yy+fh/2-.1,.02,.26,fh-.3,.26,i%m===0?o.body:o.trim);P('pipe',0,yy+.04,.16,W,.98,.06,rc);
        if(!lite)for(let i=0;i<m;i++)if(R()<.4){const u=-W/2+W*(i+.3+R()*.4)/m;push('pot',u,yy+.2,-.12,.3,.3,.3,'#a05a40');push('plant',u,yy+.32,-.05,.62,.6,.62,'#a3c78f');}}
      else if(!bare&&nw.front!==2&&R()<.5){const w=R()<.45?W:Math.min(W,2.4+R()*1.6),u=w===W?0:(R()-.5)*(W-w);P('edge',u,yy+.0,.52,w,.13,1.0,o.trim);P('pipe',u,yy+.07,.98,w,.95,.05,rc);for(const s of [-1,1]){const [x,z]=at(u+s*(w/2-.03),.5);L.pipe.push({x,y:yy+.07,z,sx:.96,sy:.95,sz:.05,ry:a+Math.PI/2,c:rc});}if(!lite&&R()<.4){push('pot',u+w*.3,yy+.24,.6,.3,.3,.3,'#a05a40');push('plant',u+w*.3,yy+.38,.6,.6,.6,.6,'#a3c78f');}}
      if(!lite&&R()<.22)P('ac',(R()-.5)*W*.7,yy+.55,.2,.8,.55,.3,'#d9d8d2');}},
  roof(o,loc,top){const q=(k,lx,lz,yy,sx,sy,sz,c,e)=>{const [x,z]=loc(lx,lz);L[k].push({x,y:yy,z,sx,sy,sz,ry:o.ry,c,...e});};if(o.type!=='flat')return;const w=o.w,d=o.d;
    if(o.tin){const h=2.1+R()*.5,part=R()<.45?.62:1,sl=.21,D=d*part,off=(d-D)/2*(R()<.5?-1:1);for(const i of [-1,1])for(let j=0,m=Math.max(1,Math.round(D/3));j<=m;j++)q('leg',i*(w/2-.25),off-D/2+.25+(D-.5)*j/m,top+(h+i*w*.5*Math.tan(sl)*.9)/2,.09,h+i*w*.5*Math.tan(sl)*.9,.09,'#6b6f72');
      q('tin',0,off,top+h+.04,D+.5,.05,(w+.7)/Math.cos(sl),o.tin,{ry:o.ry-Math.PI/2,rx:sl,order:'YXZ'});if(R()<.5)q('edge',-w*.24,off,top+h*.5,.14,h,D*.8,o.body);}
    if(o.rails||o.tin){const c='#dedbd3';q('pipe',w/2-.08,0,top+.02,d-.1,.95,.05,c,{ry:o.ry+Math.PI/2});q('pipe',-w/2+.08,0,top+.02,d-.1,.95,.05,c,{ry:o.ry+Math.PI/2});for(const s of [-1,1])q('pipe',0,s*(d/2-.08),top+.02,w-.1,.95,.05,c);}
    if(o.sun)q('sun',-w*.22,-d*.26,top+.55,1.5,1,1.9,'#20262e',{rx:-.5,order:'YXZ',ry:-2.6});},
  streets(E,trees,roads){if(E)for(const {e,s} of E)for(let u=.3,i=0;u<e.L;u+=.6,i++){const [x,z,tx,tz]=e.at(u);if(!roads.clear(x,z,-.12,3.6))continue;L.kerb.push({x,y:meshH(map,x,z)+.13,z,sx:.17,sy:.3,sz:.59,ry:Math.atan2(tx,tz),c:i%2?'#e6e2d6':'#33322f'});void s;}
    for(const [x,z] of trees){const y=meshH(map,x,z);L.ring.push({x,y:y+.2,z,s:1});L.seat.push({x,y:y+.52,z,s:1});}},
  build(){for(const q of L.step)if(q.sy<1.2)(map.steps??=[]).push([q.x,q.z,q.sx/2,q.sz/2,q.ry||0,q.y-q.sy/2-.6,q.y+q.sy/2]);const cube=box(1,1,1),put=(k,geo,mat,sh=true)=>{if(L[k].length)scene.add(inst(geo,mat,L[k],sh));};
    put('step',cube,ashlar('#ffffff',{span:1.6}));put('shut',cube,slats(),false);put('board',cube,boardMat(night),false);put('flag',cube,boardMat(night));put('post',cube,std('#ffffff',{surf:LAYER.plaster,span:2.4,grain:.25,bump:.2}));put('edge',cube,concrete('#ffffff',{grain:.4}));
    put('pipe',mergeSoft([box(1,.06,1).translate(0,.95,0),...(lite?[.45]:[.24,.48,.72]).map(h=>box(1,.032,.7).translate(0,h,0)),...(lite?[]:[-.485,-.25,0,.25,.485]).map(x=>box(.012,.95,.9).translate(x,.475,0))]),paint('#ffffff',{roughness:.4}),!lite);
    put('tin',cube,tiled(std('#ffffff',{roughness:.5,metalness:.15,grain:.4,span:3}),.24,.21,true));put('leg',cube,iron('#ffffff',{metalness:.3}));put('lid',cube,paint('#ffffff'),false);
    // jackets and bags on hangers
    put('wear',mergeSoft([rbox(.8,.86,1,.3,lite?1:2).translate(0,-.06,0),box(.32,.62,.7).rotateZ(.22).translate(-.42,-.02,0),box(.32,.62,.7).rotateZ(-.22).translate(.42,-.02,0)]),std('#ffffff',{flatShading:false,roughness:.8,span:.8,grain:.3}),false);
    put('sun',mergeSoft([box(1,.06,1),cyl(.16,.16,1.05,10).rotateZ(Math.PI/2).translate(0,.2,-.52)]),std('#ffffff',{roughness:.18,metalness:.3,surf:-1}));put('ac',mergeSoft([box(1,1,1),cyl(.36,.36,.06,14).rotateX(Math.PI/2).translate(-.12,0,.5)]),std('#ffffff',{roughness:.5,surf:-1}),false);
    put('kerb',cube,concrete('#ffffff',{grain:.6}),false);put('ring',new THREE.LatheGeometry([[.98,-.5],[.98,.28],[.74,.28],[.72,.12],[0,.12]].map(p=>new THREE.Vector2(...p)),lite?12:22),ashlar('#8f897f',{span:.9}));put('seat',new THREE.RingGeometry(.66,1.08,lite?12:26).rotateX(-Math.PI/2),boards('#b98a5a',{span:.6,side:THREE.DoubleSide}),false);}};}
void mix;void roofY;

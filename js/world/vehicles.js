import * as THREE from 'three';
import {std as std0,meshH,hullGeo,WIND,ss,mix,add,bake,rbox,GFX} from './common.js?v=13';
import {Trail} from './fx.js?v=13';
import {buildCar,TRAFFIC} from './cars.js?v=13';
import {Eye} from './cam.js?v=13';
// Everything you can get into. Anything on wheels, hooves or skis shares one ground model (grip, slope, air time);
// boats, the helicopter and the balloon have their own.
const std=(c,o={})=>std0(c,{dry:true,...o}),paint=c=>std(c,{roughness:.32,metalness:.12}),glass=()=>std('#26303f',{roughness:.12,metalness:.3}),chrome=()=>std('#cfd3d8',{roughness:.25,metalness:.7}),dark=()=>std('#22262e');
// a side profile [[forward, up],…] pulled out to a width, edges bevelled
function prof(pts,w,b=.07){const s=new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y))),g=new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:4});g.translate(0,0,-(w-2*b)/2);g.rotateY(-Math.PI/2);return g;}
function wheel(g,x,y,z,r,w,front,out){const st=new THREE.Group(),sp=new THREE.Group();st.position.set(x,y,z);st.add(sp);g.add(st);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,14),dark());t.rotation.z=Math.PI/2;t.castShadow=true;sp.add(t);const h=new THREE.Mesh(new THREE.CylinderGeometry(r*.56,r*.56,w*1.06,7),chrome());h.rotation.z=Math.PI/2;sp.add(h);out.push({st,sp,front,r});}
const lamp=(g,x,y,z,r,c,L)=>{const m=std(c,{emissive:new THREE.Color(c),emissiveIntensity:0});add(g,new THREE.SphereGeometry(r,8,6),m,x,y,z).scale.z=.5;L.push(m);};
const MODEL={
  roadster:(c,M)=>buildCar('cabrio',c,M),sedan:(c,M)=>buildCar('sedan',c,M),super:(c,M)=>buildCar('super',c,M),muscle:(c,M)=>buildCar('muscle',c,M),suv:(c,M)=>buildCar('suv',c,M),van:(c,M)=>buildCar('van',c,M),
  police:(c,M)=>{M.police=1;return buildCar('sedan','#f7f7f5',M);},taxi:(c,M)=>{M.taxi=1;return buildCar('sedan',c,M);},
  jeep(c,M){const g=new THREE.Group(),W=[],L=[],p=paint(c);add(g,prof([[-1.9,.5],[-1.9,1.12],[-.1,1.12],[.1,1.2],[.55,1.2],[.62,1.12],[1.75,1.08],[1.8,.5]],1.6,.05),p,0,0,0);
    for(const s of [-1,1]){add(g,new THREE.BoxGeometry(.3,.1,.95),p,s*.9,.98,1.25);add(g,new THREE.BoxGeometry(.3,.1,.95),p,s*.9,.98,-1.3);lamp(g,s*.5,.92,1.86,.15,'#fff2cc',L);lamp(g,s*.7,.9,-1.95,.09,'#d8301f',L);}
    for(let i=-3;i<=3;i++)add(g,new THREE.BoxGeometry(.05,.34,.04),dark(),i*.11,.9,1.84);const ws=add(g,new THREE.BoxGeometry(1.5,.55,.05),std('#9db4c4',{roughness:.1,transparent:true,opacity:.45}),0,1.5,.55);ws.rotation.x=-.12;
    for(const s of [-1,1])for(const z of [.52,-1.8])add(g,new THREE.CylinderGeometry(.04,.04,1.24,5),dark(),s*.74,1.77,z);add(g,new THREE.BoxGeometry(1.64,.07,2.6),std('#c9b48f'),0,2.41,-.64);
    for(const x of [-.38,.38]){add(g,new THREE.BoxGeometry(.5,.14,.5),std('#6b4a35'),x,1.05,-.25);add(g,new THREE.BoxGeometry(.5,.55,.12),std('#6b4a35'),x,1.34,-.52);}
    add(g,new THREE.CylinderGeometry(.42,.42,.2,12),dark(),0,.98,-2).rotation.x=Math.PI/2;add(g,new THREE.BoxGeometry(1.7,.14,.18),dark(),0,.56,1.9);
    for(const [x,z,f] of [[-.88,1.2,1],[.88,1.2,1],[-.88,-1.25,0],[.88,-1.25,0]])wheel(g,x,.46,z,.46,.3,f,W);M.w=W;M.l=L;return g;},
  bus(c,M){const g=new THREE.Group(),W=[],L=[],nep=M.map==='pokhara';add(g,prof([[-4.3,.55],[-4.3,3],[-4.1,3.15],[3.9,3.15],[4.2,2.4],[4.35,1.3],[4.3,.55]],2.5,.1),paint(c),0,0,0);
    for(const s of [-1,1])add(g,new THREE.BoxGeometry(.04,.95,7.4),glass(),s*1.26,2.25,-.2);const f=add(g,new THREE.BoxGeometry(2.2,1.1,.06),glass(),0,2.2,4.28);f.rotation.x=-.2;add(g,new THREE.BoxGeometry(2.2,.9,.06),glass(),0,2.3,-4.32);
    for(const s of [-1,1]){add(g,new THREE.BoxGeometry(.05,.22,8.4),std(nep?'#f2c84b':'#f4f2ec'),s*1.27,1.35,0);lamp(g,s*.9,.95,4.36,.16,'#fff2cc',L);lamp(g,s*1,1,-4.36,.12,'#d8301f',L);}
    if(nep){for(let i=0;i<9;i++)add(g,new THREE.BoxGeometry(.24,.24,.04),std(['#d9453a','#f4efe6','#2f6fb3','#3a9a6a'][i%4]),-1.05+i*.262,3.02,4.12);add(g,new THREE.BoxGeometry(2.1,.06,5),dark(),0,3.45,-.6);for(let i=0;i<7;i++)add(g,new THREE.BoxGeometry(.6+(i%3)*.2,.45,.7),std(['#6b5440','#b8352c','#2f6fb3','#c9b48f'][i%4]),(i%2?.5:-.5),3.7,-2.6+i*.65);
      for(let i=0;i<8;i++)add(g,new THREE.IcosahedronGeometry(.09,0),std(i%2?'#f0a03c':'#f2c84b'),-.9+i*.26,2.78-Math.sin(i/7*3.14)*.22,4.33);}
    for(const [x,z,f2] of [[-1.12,2.8,1],[1.12,2.8,1],[-1.12,-2.6,0],[1.12,-2.6,0]])wheel(g,x,.52,z,.52,.34,f2,W);M.w=W;M.l=L;return g;},
  moto(c,M){const g=new THREE.Group(),W=[],L=[];add(g,prof([[-.34,.78],[-.1,1.02],[.4,1.02],[.52,.84],[.2,.74]],.34,.07),paint(c),0,0,0);add(g,prof([[-1,.8],[-.98,.92],[-.32,.86],[-.28,.76]],.3,.05),std('#3b2a22'),0,0,0);
    add(g,new THREE.BoxGeometry(.3,.42,.46),std('#8b9097',{roughness:.4,metalness:.5}),0,.55,.08);add(g,new THREE.CylinderGeometry(.05,.06,1.2,7),chrome(),.2,.42,-.42).rotation.x=Math.PI/2-.08;add(g,new THREE.BoxGeometry(.18,.05,.5),paint(c),0,.84,-.98).rotation.x=.3;
    const fk=new THREE.Group();fk.position.set(0,.9,.6);g.add(fk);for(const s of [-1,1])add(fk,new THREE.CylinderGeometry(.028,.028,.85,5),chrome(),s*.12,-.28,.12).rotation.x=-.32;add(fk,new THREE.CylinderGeometry(.025,.025,.78,5),dark(),0,.18,-.06).rotation.z=Math.PI/2;add(fk,new THREE.BoxGeometry(.18,.05,.5),paint(c),0,-.2,.26);
    lamp(fk,0,.06,.16,.13,'#fff2cc',L);lamp(g,0,.86,-1.16,.07,'#d8301f',L);wheel(g,0,.36,.86,.36,.14,1,W);wheel(g,0,.36,-.78,.36,.16,0,W);M.w=W;M.l=L;M.fork=fk;return g;},
  bike(c,M){const g=new THREE.Group(),W=[],L=[],t=(a,b,r=.025,m=paint(c))=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),m);q.position.copy(A).addScaledVector(d,.5);q.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());q.castShadow=true;g.add(q);};
    t([0,.38,-.1],[0,.95,-.28]);t([0,.9,-.26],[0,.98,.36]);t([0,.38,-.1],[0,.92,.38]);t([0,.38,-.1],[0,.36,-.58]);t([0,.9,-.26],[0,.36,-.58]);t([0,1.1,.34],[0,.36,.56]);add(g,new THREE.BoxGeometry(.16,.07,.28),dark(),0,1,-.3);t([-.28,1.12,.3],[.28,1.12,.3],.02,dark());
    add(g,new THREE.BoxGeometry(.34,.22,.26),std('#b98c5a'),0,.98,.62);for(const [z,f] of [[.56,1],[-.58,0]]){const st=new THREE.Group(),sp=new THREE.Group();st.position.set(0,.36,z);st.add(sp);g.add(st);const r=new THREE.Mesh(new THREE.TorusGeometry(.34,.028,6,20),dark());r.rotation.y=Math.PI/2;sp.add(r);for(let i=0;i<4;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(.01,.66,.012),chrome());s.rotation.x=i*Math.PI/4;sp.add(s);}W.push({st,sp,front:f,r:.36});}
    lamp(g,0,.9,.78,.06,'#fff2cc',L);M.w=W;M.l=L;return g;},
  boat(c,M){const g=new THREE.Group();M.w=[];M.l=[];add(g,hullGeo(6.4,2.2,1),std('#f4f2ec',{roughness:.3}),0,-.35,0);add(g,new THREE.BoxGeometry(1.7,.1,4),std('#b98c5a'),0,.42,-.4);add(g,prof([[.5,.5],[.7,.95],[1.7,.62],[1.8,.5]],1.6,.05),paint(c),0,0,0);
    const w=add(g,new THREE.BoxGeometry(1.5,.5,.05),std('#9db4c4',{roughness:.1,transparent:true,opacity:.5}),0,1.12,.72);w.rotation.x=-.5;for(const x of [-.4,.4]){add(g,new THREE.BoxGeometry(.55,.16,.5),std('#efe0c6'),x,.62,-.1);add(g,new THREE.BoxGeometry(.55,.5,.12),std('#efe0c6'),x,.86,-.38);}
    add(g,new THREE.BoxGeometry(1.5,.36,.55),std('#efe0c6'),0,.62,-1.5);add(g,new THREE.BoxGeometry(.5,.75,.5),dark(),0,.5,-2.65);lamp(g,-.7,.7,2,.07,'#ff3b2a',M.l);lamp(g,.7,.7,2,.07,'#39d07a',M.l);return g;},
  heli(c,M){const g=new THREE.Group();M.w=[];M.l=[];const b=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),paint(c));b.scale.set(1.12,1.12,1.9);b.position.set(0,1.75,.2);b.castShadow=true;g.add(b);const gl=new THREE.Mesh(new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2),glass());gl.scale.set(1.04,1.2,1.02);gl.rotation.x=Math.PI/2;gl.position.set(0,1.82,1.02);g.add(gl);
    const t=add(g,new THREE.CylinderGeometry(.42,.16,4.2,8),paint(c),0,2.05,-3.3);t.rotation.x=-Math.PI/2+.02;add(g,prof([[-5.7,2],[-5.95,3.2],[-5.4,3.2],[-4.9,2.1]],.12,.02),paint('#f4f2ec'),0,0,0);add(g,new THREE.BoxGeometry(1.7,.07,.5),paint(c),0,2.15,-4.7);
    for(const s of [-1,1]){add(g,new THREE.CylinderGeometry(.06,.06,3.5,6),dark(),s*.95,.12,.2).rotation.x=Math.PI/2;for(const z of [-.7,1])add(g,new THREE.CylinderGeometry(.05,.05,1,5),dark(),s*.78,.58,z).rotation.z=s*.38;add(g,new THREE.BoxGeometry(.04,.62,.2),std('#f4f2ec'),s*1.09,1.8,-.35);add(g,new THREE.BoxGeometry(.04,.2,.62),std('#f4f2ec'),s*1.09,1.8,-.35);}
    add(g,new THREE.CylinderGeometry(.12,.16,.6,8),dark(),0,3,.1);const ro=M.rotor=new THREE.Group();ro.position.set(0,3.32,.1);g.add(ro);for(let i=0;i<4;i++){const h=new THREE.Group();h.rotation.y=i*Math.PI/2;add(h,new THREE.BoxGeometry(.24,.05,4.7),dark(),0,0,2.4);ro.add(h);}
    const di=M.disc=new THREE.Mesh(new THREE.CircleGeometry(4.7,28),new THREE.MeshBasicMaterial({color:0x2a2f3a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));di.rotation.x=-Math.PI/2;di.position.copy(ro.position);g.add(di);
    const tr=M.tail=new THREE.Group();tr.position.set(.16,2.7,-5.6);g.add(tr);for(let i=0;i<2;i++)add(tr,new THREE.BoxGeometry(.03,1.5,.12),dark(),0,0,0).rotation.x=i*Math.PI/2;lamp(g,0,.85,1.5,.12,'#fff2cc',M.l);lamp(g,0,3.25,-5.7,.08,'#ff3b2a',M.l);return g;},
  balloon(c,M){const g=new THREE.Group();M.w=[];M.l=[];const pts=[];for(let i=0;i<=16;i++){const t=i/16,a=t*Math.PI*.86;pts.push(new THREE.Vector2(Math.max(.9,Math.sin(a)*8.2*(t>.6?1-(t-.6)*.38:1)),20.5-t*16.5-(1-Math.cos(a))*.6));}
    const lg=new THREE.LatheGeometry(pts.reverse(),20).toNonIndexed(),n=lg.attributes.position.count,col=new Float32Array(n*3),P=lg.attributes.position,pal=[c,'#f4efe6','#1d2230','#f2c84b','#f4efe6'].map(x=>new THREE.Color(x));
    for(let i=0;i<n;i+=3){const x=(P.getX(i)+P.getX(i+1)+P.getX(i+2))/3,z=(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3,y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3,k=Math.floor((Math.atan2(z,x)+Math.PI)/(Math.PI*2)*20+(y>12&&y<14.4?1:0))%2,q=y>12&&y<14.4?pal[k?2:3]:pal[k];for(let j=0;j<3;j++)col.set([q.r,q.g,q.b],(i+j)*3);}
    lg.setAttribute('color',new THREE.BufferAttribute(col,3));lg.computeVertexNormals();const em=M.env=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.7,side:THREE.DoubleSide,emissive:0xff8a3c,emissiveIntensity:0});const e=new THREE.Mesh(lg,em);e.castShadow=true;g.add(e);
    add(g,new THREE.BoxGeometry(1.9,1.15,1.9),std('#a8763f'),0,.6,0);add(g,new THREE.BoxGeometry(2,.14,2),std('#5a3b28'),0,1.2,0);const ls=[];for(const x of [-.9,.9])for(const z of [-.9,.9])ls.push(new THREE.Vector3(x,1.2,z),new THREE.Vector3(x*1.05,4.1,z*1.05));g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ls),new THREE.LineBasicMaterial({color:0x3a3028})));
    add(g,new THREE.CylinderGeometry(.16,.2,.4,8),chrome(),0,2.9,0);const fl=M.flame=new THREE.Mesh(new THREE.ConeGeometry(.34,1.9,8),new THREE.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.9}));fl.position.y=4;fl.visible=false;g.add(fl);return g;},
  plane(c,M){const g=new THREE.Group(),S=o=>std('#ffffff',{flatShading:false,...o}),P=std(c,{flatShading:false,roughness:.3,metalness:.2}),W=std('#f7f5ef',{flatShading:false,roughness:.35});M.w=[];M.l=[];void S;
    const lat=(pts,m,sx=1)=>{const q=new THREE.Mesh(new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(...a)),20).rotateX(Math.PI/2),m);q.scale.x=sx;q.castShadow=true;g.add(q);return q;};lat([[.001,-3.5],[.1,-3.45],[.2,-2.6],[.42,-1.2],[.58,0],[.6,1],[.56,1.7],[.42,2.05],[.2,2.15],[.001,2.2]],P,.92).position.y=1.35;
    const can=add(g,new THREE.SphereGeometry(.5,18,12),std('#1c2a3a',{roughness:.05,metalness:.4,flatShading:false}),0,1.78,.1);can.scale.set(.82,.75,1.9);const wing=(w,d,x,y,z,m,t=.12)=>{const q=add(g,rbox(w,t,d,t/2,3),m,x,y,z);return q;};wing(8.4,1.3,0,1.12,.35,W);for(const s of [-1,1]){wing(1.1,1.32,s*3.4,1.125,.35,P,.13);wing(.1,1.1,s*4.2,1.26,.25,P,.34);}
    wing(2.7,.75,0,1.5,-3.1,W,.08);const f=add(g,prof([[-3.65,1.5],[-3.75,2.65],[-3.25,2.65],[-2.6,1.6]],.1,.03),P,0,0,0);void f;for(const [x,z] of [[-.9,.9],[.9,.9]]){add(g,new THREE.CylinderGeometry(.04,.05,.75,6),chrome(),x*.85,.72,z).rotation.z=x*.3;wheel(g,x,.27,z,.27,.16,0,M.w);}wheel(g,0,.18,-3.2,.18,.1,0,M.w);
    lamp(g,-4.25,1.26,.6,.07,'#ff3b30',M.l);lamp(g,4.25,1.26,.6,.07,'#30d158',M.l);const pr=M.prop=new THREE.Group();pr.position.set(0,1.35,2.22);add(pr,new THREE.ConeGeometry(.16,.4,14).rotateX(Math.PI/2),P,0,0,.1);for(let i=0;i<3;i++){const b=add(pr,rbox(.16,1.05,.035,.015,1).translate(0,.56,0),dark(),0,0,0);b.rotation.z=i*2.0944;}g.add(pr);const d=M.disc=new THREE.Mesh(new THREE.CircleGeometry(1.1,28),new THREE.MeshBasicMaterial({color:0x222831,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));d.position.set(0,1.35,2.3);g.add(d);return g;},
  jetski(c,M){const g=new THREE.Group();M.w=[];M.l=[];const p=std(c,{flatShading:false,roughness:.25,metalness:.2}),w=std('#f7f5ef',{flatShading:false,roughness:.3});add(g,hullGeo(3.1,1.1,.5),w,0,.22,0);add(g,prof([[-1.35,.42],[-1.35,.66],[.1,.66],[.35,.98],[.72,1.0],[1.45,.52],[1.5,.42]],.72,.14),p,0,0,0);add(g,rbox(.4,.2,1.25,.09,3),dark(),0,.8,-.55);const b=add(g,rbox(.78,.06,.08,.03,2),dark(),0,1.18,.32);void b;add(g,new THREE.BoxGeometry(.1,.3,.12),dark(),0,1.05,.4).rotation.x=-.4;for(const s of [-1,1])add(g,rbox(.2,.05,1.5,.02,1),dark(),s*.42,.42,-.5);return g;},
  cow(c,M){const g=new THREE.Group(),s=M.scale||1,yak=M.yak;M.w=[];M.l=[];const b=std(c),k=std(c==='#f4f2ec'?'#3b3330':'#f4f2ec');add(g,new THREE.BoxGeometry(1.1,1,2.1),b,0,1.25,0);if(yak){add(g,new THREE.BoxGeometry(1.24,.7,2.2),std('#2e2622'),0,.95,0);add(g,new THREE.BoxGeometry(.8,.4,1),std('#c94a35'),0,1.8,-.05);}
    else{add(g,new THREE.BoxGeometry(1.12,.5,.6),k,0,1.35,.35);add(g,new THREE.BoxGeometry(1.12,.4,.5),k,0,1.2,-.6);add(g,new THREE.CylinderGeometry(.13,.2,.26,8),std('#d8b04f',{metalness:.5,roughness:.35}),0,.86,1.32);}
    const h=M.head=new THREE.Group();h.position.set(0,1.62,1.2);g.add(h);add(h,new THREE.BoxGeometry(.6,.6,.7),b,0,0,.2);add(h,new THREE.BoxGeometry(.46,.3,.24),std('#e8b7a4'),0,-.14,.6);for(const x of [-1,1]){const o=add(h,new THREE.ConeGeometry(.07,.42,6),std('#efe6d3'),x*.36,.34,.1);o.rotation.z=-x*.9;add(h,new THREE.BoxGeometry(.24,.12,.06),b,x*.42,.12,.02);add(h,new THREE.SphereGeometry(.045,6,5),dark(),x*.3,.08,.42);}
    M.legs=[];for(const [x,z] of [[-.36,.75],[.36,.75],[-.36,-.75],[.36,-.75]]){const l=new THREE.Group();l.position.set(x,.85,z);add(l,new THREE.BoxGeometry(.26,.85,.28),yak?std('#2e2622'):b,0,-.42,0);g.add(l);M.legs.push(l);}
    const t=M.tl=new THREE.Group();t.position.set(0,1.6,-1.06);add(t,new THREE.BoxGeometry(.08,.8,.08),b,0,-.4,0);add(t,new THREE.BoxGeometry(.16,.24,.16),dark(),0,-.85,0);g.add(t);g.scale.setScalar(s);return g;},
  ski(c,M){const g=new THREE.Group();M.w=[];M.l=[];for(const s of [-1,1]){add(g,prof([[-.95,.03],[-.95,.08],[.85,.08],[1.12,.24],[1.16,.2],[.9,.03]],.13,.01),paint(c),s*.15,0,.05);const p=add(g,new THREE.CylinderGeometry(.015,.015,1.25,5),dark(),s*.5,.62,-.1);p.rotation.x=.75;}return g;}
};
export function model(k,c,o={}){const M={...o};return {g:MODEL[k](c,M),M};}
// where friends sit when they ride along, measured like `seat`; in a bus, a plane or a helicopter nobody sees them from outside
const REAR=(y,z=-.98)=>[[.36,y,z],[-.36,y,z]];
// max speed, engine push, grip, turning, wheel base, half track, hit radius, camera distance/height, seat; engine = [idle Hz, range, brightness, loudness]
export const KIND={
  roadster:{type:'ground',car:1,max:45,acc:18,grip:7.5,turn:2.15,wb:1.3,tw:.78,r:1.35,cam:[9.5,3.1],seat:[-.4,-.42,-.32],pax:[[.4,-.42,-.32]],soft:.9,gears:5,pose:'sit',engine:[46,3.1,900,.085],horn:'car',out:2.1},
  sedan:{type:'ground',car:1,max:38,acc:13,grip:8,turn:2.1,wb:1.3,tw:.8,r:1.4,cam:[9.5,3.2],seat:[-.37,-.55,-.12],pose:'sit',small:.9,pax:[[.37,-.55,-.12],...REAR(-.66,-.86)],soft:1,gears:5,engine:[42,2.8,700,.075],horn:'car',out:2.1},
  super:{type:'ground',car:1,max:62,acc:26,grip:8.4,turn:2.05,wb:1.34,tw:.84,r:1.4,cam:[8.6,2.7],seat:[-.37,-.71,-.16],pose:'sit',small:.86,pax:[[.37,-.71,-.16]],soft:.5,gears:6,engine:[58,4.2,1300,.1],horn:'car',out:2.1},
  muscle:{type:'ground',car:1,max:53,acc:22,grip:6.4,turn:2.1,wb:1.45,tw:.82,r:1.45,cam:[9,2.9],seat:[-.38,-.6,-.12],pose:'sit',small:.88,pax:[[.38,-.6,-.12],...REAR(-.72,-.84)],soft:1.35,gears:4,engine:[34,3.4,820,.125],horn:'car',out:2.1},
  suv:{type:'ground',car:1,max:40,acc:15,grip:7.4,turn:2,wb:1.45,tw:.84,r:1.5,rough:.9,cam:[10,3.4],seat:[-.4,-.3,-.05],pose:'sit',small:.94,pax:[[.4,-.3,-.05],...REAR(-.3,-.95)],soft:1.25,gears:5,engine:[36,2.8,700,.09],horn:'car',out:2.2},
  van:{type:'ground',car:1,max:33,acc:11,grip:7,turn:1.9,wb:1.55,tw:.84,r:1.6,cam:[11.5,3.8],seat:[-.42,-.1,.55],pose:'sit',small:.96,pax:[[.42,-.1,.55],[.4,-.1,-.7],[-.4,-.1,-.7]],soft:1.3,gears:5,engine:[32,2.5,560,.09],horn:'car',out:2.3},
  police:{type:'ground',car:1,max:50,acc:20,grip:8.6,turn:2.2,wb:1.4,tw:.82,r:1.4,cam:[9.2,3],seat:[-.37,-.55,-.12],pose:'sit',small:.9,pax:[[.37,-.55,-.12],...REAR(-.66,-.86)],soft:.8,gears:5,engine:[44,3.1,820,.085],horn:'siren',out:2.1},
  taxi:{type:'ground',car:1,max:37,acc:14,grip:8,turn:2.1,wb:1.4,tw:.82,r:1.4,cam:[9.5,3.1],seat:[-.37,-.55,-.12],pose:'sit',small:.9,pax:[[.37,-.55,-.12],...REAR(-.66,-.86)],soft:1.1,gears:5,engine:[42,2.8,700,.075],horn:'car',out:2.1},
  jeep:{type:'ground',max:31,acc:15,grip:7,turn:2.2,wb:1.25,tw:.84,r:1.45,rough:1,cam:[9.8,3.4],seat:[-.38,.2,-.3],pax:[[.38,.2,-.3],[.42,.24,-1.3],[-.42,.24,-1.3]],soft:1.3,gears:4,pose:'sit',engine:[36,2.6,650,.095],horn:'car',out:2.1},
  bus:{type:'ground',max:27,acc:8.5,grip:8,turn:1.35,wb:2.7,tw:1.1,r:2.1,cam:[17,5.4],seat:null,pax:[0,0,0,0,0],soft:.9,gears:4,engine:[27,2.2,420,.12],horn:'bus',out:2.7},
  moto:{type:'ground',two:1,max:41,acc:19,grip:8.5,turn:2.5,wb:.82,tw:.2,r:.8,rough:.6,cam:[7.6,2.7],seat:[0,-.02,-.42],pax:[[0,.05,-.86]],gears:5,pose:'astride',helmet:1,engine:[52,3.6,1100,.085],horn:'moto',out:1.3},
  bike:{type:'ground',two:1,max:14.5,acc:7.5,grip:9,turn:2.7,wb:.58,tw:.18,r:.6,rough:.5,cam:[7,2.7],seat:[0,.05,-.3],pax:[[0,.06,-.74]],pose:'astride',horn:'bike',hop:6.5,out:1.1},
  cow:{type:'ground',animal:1,max:9.5,acc:8,grip:9,turn:2.4,wb:.8,tw:.35,r:.9,rough:1,cam:[9,3.4],seat:[0,.86,-.1],pax:[[0,.86,-.66]],pose:'astride',horn:'cow',hop:9,out:1.6},
  ski:{type:'ground',ski:1,max:44,acc:0,grip:5.5,turn:2.3,wb:.7,tw:.16,r:.5,rough:1,cam:[8,3],seat:[0,.06,0],pose:'ski',helmet:1,hop:8.5,out:.9},
  boat:{type:'boat',max:23,acc:9.5,turn:1.25,r:2.2,cam:[13,4.4],seat:[-.4,.2,-.12],pax:[[.4,.2,-.12],[.46,.18,-1.44],[-.46,.18,-1.44]],pose:'sit',engine:[38,2.8,560,.1],horn:'boat',out:2.4},
  jetski:{type:'boat',max:31,acc:15,turn:1.95,r:1.5,cam:[8.6,3],seat:[0,-.06,-.55],pax:[[0,.0,-1]],pose:'astride',engine:[58,3.4,900,.085],horn:'moto',out:1.7,light:1},
  plane:{type:'plane',max:58,r:2.6,cam:[14.5,4],seat:null,pax:[0],engine:[34,2.2,700,.11],horn:'car',out:3.4},
  heli:{type:'heli',max:38,r:2.2,cam:[17,5],seat:null,pax:[0,0,0],pose:'sit',engine:[21,.6,520,.13],horn:'car',out:2.6},
  balloon:{type:'balloon',max:16,r:1.6,cam:[34,8],seat:[0,.12,.3],pax:[[.5,.12,-.1],[-.5,.12,-.1],[0,.12,-.55]],pose:'stand',horn:null,out:2.2}
};
// passengers keep their hands in their lap and sit a little differently from the driver
for(const K of Object.values(KIND))if(K.pose==='sit'&&K.pax){K.lap='bench';for(const s of K.pax)if(s)s[1]+=.43*(K.small||1);}
const V=new THREE.Vector3(),F=new THREE.Vector3(),RT=new THREE.Vector3(),UP=new THREE.Vector3(),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),ZA=new THREE.Vector3(0,0,1),XA=new THREE.Vector3(1,0,0);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

export class Fleet{
  constructor(h){this.h=h;this.list=[];this.cur=null;this.ride=null;this.zip=null;this.shake=0;this.camMode=0;this.fov=60;this.flash=0;this.dragT=9;this.eye=new Eye(this);this.hand={x:0,y:0,run:false,jump:false};this.board=null;this.behind=false;
    this.beam=new THREE.SpotLight(0xfff0cf,0,75,.52,.65,1.25);this.beam.castShadow=false;}
  attach(scene,ctx,map){this.scene=scene;this.ctx=ctx;this.map=map;this.list=[];this.cur=null;this.ride=null;this.zip=null;this.board=null;this.eye.start();this.tr=new Trail(scene,1100);scene.add(this.beam,this.beam.target);
    for(const [k,x,z,yaw,c,o] of ctx.park)this.spawn(k,x,z,yaw,c,o);}
  spawn(k,x,z,yaw,c,o={}){const K=KIND[k],M={map:this.map.id,...o},g=new THREE.Group(),b=bake(MODEL[k](c||'#d9633b',M),false);g.add(b);this.scene.add(g);
    const v={k:K,name:k,g,b,M,x,z,y:0,yaw,vx:0,vz:0,vy:0,sp:0,steer:0,pitch:0,roll:0,lean:0,slip:0,rpm:0,load:0,grounded:true,onRoad:false,snd:!!K.engine,home:[x,z,yaw],t:0,wet:0,gas:0,color:c,spin:0,...(o.y!==undefined?{y:o.y}:{})};
    v.y=o.y??(K.type==='boat'?0:this.gh(x,z,1e9));this.list.push(v);this.place(v);return v;}
  remove(v){this.scene.remove(v.g);v.g.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose();});this.list.splice(this.list.indexOf(v),1);}
  // height of what a wheel would touch: drawn ground, bridges, terraces
  gh(x,z,y){let g=meshH(this.map,x,z);const V=this.h.player.vox;if(V&&V.any){const q=V.floor1(x,z,Math.min(y,600),.9);if(q!==null)g=q;}if(this.ctx.solids){const t=this.ctx.solids.top(x,z,y+.6);if(t!==null&&t>g)g=t;}for(const p of this.ctx.plat){const q=this.h.player.platY(p,x,z);if(q!==null&&q<=y+1.4&&q>g)g=q;}return g;}
  place(v){v.g.position.set(v.x,v.y,v.z);F.set(Math.sin(v.yaw),0,Math.cos(v.yaw));Q.setFromAxisAngle(UP.set(0,1,0),v.yaw);Q2.setFromAxisAngle(XA,-v.pitch);Q.multiply(Q2);Q2.setFromAxisAngle(ZA,v.roll+v.lean);Q.multiply(Q2);v.g.quaternion.copy(Q);}

  /* ---------- getting in and out ---------- */
  // what could be used from here: own vehicles, cars in traffic, animals, trams and boats that pass by
  near(p){let best=null,bd=1e9;const t=(d,r,o)=>{if(d<r&&d<bd){bd=d;best=o;}};
    for(const v of this.list){const d=Math.hypot(v.x-p.x,v.z-p.z);if(Math.abs(v.y-p.y)<4)t(d-.4,v.k.r+2.6,{v,x:v.x,y:v.y+(v.name==='bus'?4.2:v.name==='heli'?4.4:v.k.type==='plane'?3.4:v.name==='balloon'?3.2:2.2),z:v.z,go:()=>this.enter(v,true)});}
    for(const f of this.h.hosts()){const v=f.v,d=Math.hypot(v.x-p.x,v.z-p.z);if(Math.abs(v.y-p.y)<4&&Math.abs(v.sp)<9&&this.free_(f)>=0)t(d-1.4,v.k.r+3.4,{x:v.x,y:v.y+(v.k.car?2.2:v.name==='bus'?4.2:v.name==='heli'?4.4:3),z:v.z,go:()=>this.along(f,true)});}
    for(const c of this.ctx.cars)for(const a of c.list){if(a.off||a.x===undefined)continue;const d=Math.hypot(a.x-p.x,a.z-p.z);if(d<7&&Math.abs(a.y-p.y)<3)t(d,c.k==='bus'?5.6:4.2,{x:a.x,y:a.y+(c.k==='bus'?4:2.2),z:a.z,go:()=>this.borrow(c,a)});}
    for(const h of this.ctx.herds)for(const a of h.list){if(a.off)continue;const d=Math.hypot(a.x-p.x,a.z-p.z);if(d<5&&Math.abs((a.y||0)-p.y)<3)t(d+.6,3.6,{x:a.x,y:a.y+2.5*h.scale,z:a.z,go:()=>this.mount(h,a)});}
    for(const r of this.ctx.rides){r.o.getWorldPosition(V);const d=Math.hypot(V.x-p.x,V.z-p.z);if(d<r.r&&Math.abs(V.y-p.y)<r.r)t(d*.7,r.r,{x:V.x,y:V.y+(r.k==='steamer'||r.k==='tram'||r.k==='train'?4.4:2.8),z:V.z,go:()=>this.hop(r)});}
    return best;}
  borrow(c,a){const col=c.colors[a.c%c.colors.length],v=this.spawn(c.k==='bus'?'bus':(c.types||TRAFFIC)[a.c%(c.types||TRAFFIC).length],a.x,a.z,a.ry,col);v.y=a.y;v.from=a;a.off=1;a.ox=a.oz=0;v.vx=Math.sin(a.ry)*a.sp*(a.k??1)*.6;v.vz=Math.cos(a.ry)*a.sp*(a.k??1)*.6;this.enter(v,true);this.h.say('lend');}
  mount(h,a){a.off=1;const v=this.spawn('cow',a.x,a.z,a.ry,a.c,{scale:h.scale<1?.72:1,yak:a.c==='#2e2a28'||(this.map.id==='pokhara'&&a.y>120)});v.from=a;this.enter(v,true);this.h.sfx.honk('cow');}
  hop(r){const p=this.h.player;this.ride=r;p.mode='seat';p.wing.visible=false;p.pose('stand');p.group.rotation.set(0,0,0);p.veh=null;this.h.onEnter(r.k);}
  // walk: two or three quick steps to the door first
  enter(v,walk){const p=this.h.player;if(this.cur)return;this.cur=v;this.board=walk&&p.mode==='walk'?{t:0,x:p.pos.x,y:p.pos.y,z:p.pos.z}:null;p.mode='seat';p.veh=v;p.wing.visible=false;p.pose(v.k.pose||'sit');p.group.visible=!!v.k.seat||!!this.board;this.dragT=1;v.t=0;this.hand.x=this.hand.y=0;if(v.k.helmet){this.hat=p.hatName;p.wear('helmet');}this.h.onEnter(v.name);}
  /* riding along: a seat in the vehicle of a friend, who drives it on another screen */
  free_(f){const L=f.v&&f.v.k.pax;if(!L)return -1;const T=this.h.taken(f);for(let i=0;i<L.length;i++)if(!T.has(i))return i;return -1;}
  along(f,walk){const p=this.h.player,i=this.free_(f);if(i<0||this.cur)return false;if(this.ride||this.zip)this.exit();this.board=walk&&p.mode==='walk'?{t:0,x:p.pos.x,y:p.pos.y,z:p.pos.z}:null;this.ride={k:'friend',f,i,name:f.v.name,out:f.v.k.out};p.mode='seat';p.veh=null;p.host=f.v;p.wing.visible=false;p.pose(f.v.k.lap||f.v.k.pose||'sit');p.group.visible=true;p.group.rotation.set(0,0,0);p.camYaw=f.v.yaw;this.dragT=1;if(f.v.k.helmet){this.hat=p.hatName;p.wear('helmet');}this.h.onEnter('friend');return true;}
  // the place of a seat in the world, leaning and bouncing with the body it is fixed to
  seat(v,st,out){v.g.updateMatrixWorld();SM.copy(v.b.matrixWorld);const k=v.M.scale&&v.k.animal?1/v.M.scale:1;out.copy(SM).multiply(SN.makeTranslation(st[0],st[1],st[2]));if(k!==1)out.multiply(SN.makeScale(k,k,k));return out;}
  sit(p,v,st){if(st){this.seat(v,st,SO).decompose(p.group.position,p.group.quaternion,SV);p.group.scale.setScalar(v.k.small||1);p.pos.copy(p.group.position);}else{p.pos.set(v.x,v.y,v.z);p.group.position.copy(p.pos);}
    const b=this.board;p.walkin=false;if(b){b.t+=this.dt/.5;if(b.t>=1)this.board=null;else{const u=ss(0,1,b.t),X=p.group.position;p.walkin=b.t<.62;X.set(mix(b.x,X.x,u),mix(b.y,X.y,u*u)+Math.sin(u*Math.PI)*.22,mix(b.z,X.z,u));p.group.scale.setScalar(1);if(p.walkin)p.group.rotation.set(0,Math.atan2(v.x-b.x,v.z-b.z),0);}}p.group.visible=!!st||!!this.board;}
  // leave: beside the vehicle on dry ground, with a splash, or under the wing when there is air below
  exit(bail){const p=this.h.player,v=this.cur,r=this.ride;p.group.visible=true;p.group.scale.setScalar(1);p.walkin=false;this.board=null;p.host=null;p.body.rotation.set(0,0,0);
    if(this.hat){p.wear(this.hat);this.hat=null;}
    if(this.zip){this.zip=null;p.mode='walk';this.h.onExit();return;}
    if(r){if(r.f)r.f.v?V.set(r.f.v.x,r.f.v.y+.4,r.f.v.z):V.copy(p.pos);else r.o.getWorldPosition(V);this.ride=null;p.mode='walk';p.pos.copy(V);p.vel.set(0,0,0);const g=this.gh(V.x,V.z,V.y);if(V.y-g>12){p.pos.y=V.y+1;p.toggleFly();}else if(r.out){for(let k=0;k<16;k++){const a=k*2.4,q=r.out+k*.4,x=V.x+Math.cos(a)*q,z=V.z+Math.sin(a)*q;if(this.free(x,z,V.y,1)){p.pos.set(x,this.gh(x,z,V.y)+.1,z);break;}}}this.h.onExit();return;}
    if(!v)return;this.cur=null;p.veh=null;p.mode='walk';const s=Math.sin(v.yaw),c=Math.cos(v.yaw),air=v.y-this.gh(v.x,v.z,v.y);
    p.yaw=v.yaw;p.vel.set(v.vx*.5,0,v.vz*.5);p.pos.set(v.x,v.y+1,v.z);
    if(air>6||bail){p.pos.y=v.y+2;p.mode='walk';p.toggleFly();}
    else{let ok=0;for(const o of [v.k.out,-v.k.out,v.k.out*1.6,-v.k.out*1.6]){const x=v.x+c*o,z=v.z-s*o;if(this.free(x,z,v.y,.5)){p.pos.set(x,this.gh(x,z,v.y+1)+.1,z);ok=1;break;}}
      if(!ok&&v.k.type==='boat'){for(let q=4;q<13&&!ok;q+=1.5)for(let a=0;a<12;a++){const x=v.x+Math.cos(a*.5236)*q,z=v.z+Math.sin(a*.5236)*q;if(this.free(x,z,2,.5)&&this.gh(x,z,3)>.2){p.pos.set(x,this.gh(x,z,3)+.1,z);ok=1;break;}}if(!ok)p.pos.set(v.x+c*2.6,.4,v.z-s*2.6);}}
    v.gas=0;if(v.k.ski){[v.x,v.z,v.yaw]=v.home;v.vx=v.vz=v.vy=0;v.y=this.gh(v.x,v.z,1e9);v.grounded=true;}this.h.onExit();}
  free(x,z,y,r){const g=this.gh(x,z,y+1);if(this.ctx.solids&&this.ctx.solids.inside(x,y+.8,z,r))return false;if(Math.abs(g-y)>2.4||g<.1)return false;return !this.ctx.col.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r);}

  /* ---------- the frame ---------- */
  update(dt,inp,env,t){
    this.dt=dt;const p=this.h.player,v=this.cur;this.flash=Math.max(0,this.flash-dt);this.shake*=Math.exp(-dt*6);this.dragT+=dt;
    if(this.ctx.trees)this.ctx.trees.update(dt);this.tr.update(dt,env);
    for(const q of this.list){const act=q===v;if(!act&&!q.g.visible&&Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>420)continue;const far=Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>520;q.g.visible=!far;if(far&&!act)continue;
      const I=act?this.hands(q,inp,dt):q.ai?q.ai(dt):NONE,n=act&&q.k.type==='ground'&&dt>.021?2:1;q.t+=dt;for(let i=0;i<n;i++){this[q.k.type](q,dt/n,I,env,act);if(act&&this.cur!==q)break;}this.place(q);this.look(q,dt,I,env,act);
      if(!act&&q.from&&q.t>70&&Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>160){q.from.off=0;if(q.k.animal){q.from.x=q.x;q.from.z=q.z;}this.remove(q);break;}}
    if(v&&this.cur===v){this.sit(p,v,v.k.seat);p.yaw=v.yaw;p.vel.set(v.vx,v.vy,v.vz);p.speed=Math.hypot(v.vx,v.vz);
      this.crowd(v,dt);}
    else if(this.ride&&this.ride.f){const r=this.ride,q=r.f.v;
      if(!r.f.on||!q||q.name!==r.name)this.exit();else{p.host=q;this.sit(p,q,q.k.pax[r.i]||null);p.yaw=q.yaw;p.vel.set(q.vx,q.vy,q.vz);p.speed=Math.hypot(q.vx,q.vz);}}
    else if(this.ride){const r=this.ride;r.o.updateWorldMatrix(true,false);V.set(...r.seat).applyMatrix4(r.o.matrixWorld);const lx=this.lp;p.speed=lx?Math.min(60,V.distanceTo(lx)/Math.max(dt,1e-3)):0;(this.lp??=new THREE.Vector3()).copy(V);p.pos.copy(V);p.group.position.copy(V);r.o.getWorldQuaternion(p.group.quaternion);F.set(0,0,1).applyQuaternion(p.group.quaternion);p.yaw=Math.atan2(F.x,F.z);}
    else if(this.zip)this.slide(dt,env);
    // headlights
    const on=v&&env.night>.25&&v.k.type!=='balloon'&&v.k.type!=='plane'&&!v.k.animal&&!v.k.ski;this.beam.intensity+=((on?(this.map.glow?70:160)*env.night:0)-this.beam.intensity)*Math.min(1,dt*4);
    if(v){F.set(0,0,1).applyQuaternion(v.g.quaternion);this.beam.position.set(v.x+F.x*1.6,v.y+1.1,v.z+F.z*1.6);this.beam.target.position.set(v.x+F.x*20,v.y+(v.k.type==='heli'?-12:.2)+F.y*14,v.z+F.z*20);}
  }
  // keys are on or off, hands are not: steering, gas and brake build up and ease off, steering the slower the faster one goes
  hands(v,I,dt){const H=this.hand,k=v.k.type,f=Math.abs(v.sp),A=I.ana;if(v.k.ski||k==='balloon')return I;const go=(c,t,a,b)=>{const r=(c*t<0||Math.abs(t)<Math.abs(c)?b:a)*dt;return c+Math.max(-r,Math.min(r,t-c));},still=this.board&&this.board.t<.8;
    H.x=go(H.x,I.x,A?16:mix(6.2,3.8,ss(8,46,f)),A?16:8.5);H.y=go(H.y,still?0:I.y,A?10:5.5,10);H.run=I.run;H.jump=I.jump;return H;}
  // the body rests on springs: it squats when it pulls away, dips under the brakes, leans out of bends and settles after a jump, while the wheels stay down
  springs(v,dt,ax,ay){const K=v.k,s=K.soft||1,B=v.sus??={h:0,w:0,p:0,vp:0,r:0,vr:0,y:v.y},C=(x,m)=>Math.max(-m,Math.min(m,x)),k=95,c=8.6;if(!(dt>0))return;
    B.vp+=((C(ax*.0033,.062)*s-B.p)*k-B.vp*c)*dt;B.p+=B.vp*dt;B.vr+=((C(-ay*.0026,.075)*s-B.r)*k-B.vr*c)*dt;B.r+=B.vr*dt;
    const gy=C((v.y-B.y)/dt,16);B.y=v.y;B.w+=(-(B.h-(v.grounded?0:.05))*130-(B.w-gy)*12)*dt;B.h+=(B.w-gy)*dt;if(B.h<-.13||B.h>.1){B.h=C(B.h+.015,.115)-.015;B.w=gy;}
    v.b.position.y=B.h;v.b.rotation.x=-B.p;v.b.rotation.z=B.r;for(const w of v.M.w||[]){const q=w.st.position;w.y0??=q.y;q.y=w.y0-C(B.h+q.x*B.r+q.z*B.p,.12);}}
  // which gear, how high the engine turns, and the short pause while it shifts
  gearbox(v,f,dt){const K=v.k,n=K.gears||0,q=Math.abs(f)/K.max;if(!n){v.rpm+=((Math.min(1.1,q*1.05+v.load*.15))-v.rpm)*Math.min(1,dt*7);return;}const hi=g=>Math.pow((g+1)/n,1.35);v.gear??=0;v.cut=Math.max(0,(v.cut||0)-dt);
    if(v.gear<n-1&&q>hi(v.gear)*.97&&v.grounded){v.gear++;if(v.load>.6){v.cut=.13;v.pop=1;}}else if(v.gear>0&&q<hi(v.gear-1)*.8)v.gear--;
    const lo=v.gear?hi(v.gear-1)*.5:0,u=Math.max(0,Math.min(1.15,(q-lo)/(hi(v.gear)-lo)));v.rpm+=(Math.max(v.burn?.95+Math.sin(v.t*31)*.05:0,.12+u*.78+v.load*.12+q*.1)-v.rpm)*Math.min(1,dt*(v.cut>0?16:9));}
  // a vehicle that a friend drives: wheels, lamps, rotor, springs and engine, worked out from how it moves
  animate(v,dt,env){const n=v.name,M=v.M;if(v.k.type==='ground')this.gearbox(v,v.sp,dt);else v.rpm+=(Math.min(1.05,Math.abs(v.sp)/v.k.max*.8+.2)-v.rpm)*Math.min(1,dt*3);if(v.k.soft)this.springs(v,dt,v.ax,v.yr*v.sp);const I=BR;I.y=v.ax<-6&&v.sp>1?-1:0;this.look(v,dt,I,env,true);if(n==='heli'){M.rotor.rotation.y+=dt*28;M.tail.rotation.x+=dt*42;M.disc.material.opacity=.22;v.rpm=1.1;v.load=.7;}else if(n==='plane'){M.prop.rotation.z+=dt*40;M.disc.material.opacity=.14;v.rpm=.9;}
    // two cars never drive through each other, even on two screens
    const c=this.cur;if(c&&c.k.type===v.k.type&&Math.abs(c.y-v.y)<3){const dx=c.x-v.x,dz=c.z-v.z,d=Math.hypot(dx,dz),r=c.k.r+v.k.r;if(d<r&&d>.05){const k=Math.min(1,dt*9),nx=dx/d,nz=dz/d;c.x+=nx*(r-d)*k;c.z+=nz*(r-d)*k;const vn=(c.vx-v.vx)*nx+(c.vz-v.vz)*nz;if(vn<-1){c.vx-=nx*vn*1.2;c.vz-=nz*vn*1.2;if(vn<-3){this.h.sfx.thud(-vn);this.shake=Math.min(.5,-vn*.03);}}}}}
  scaled(k){return SN.makeScale(k,k,k);}
  look(v,dt,I,env,act){const M=v.M;for(const w of M.w||[]){v.spin=0;w.sp.rotation.x+=v.sp*dt/w.r;if(w.front)w.st.rotation.y=-v.steer*.55;}if(M.fork)M.fork.rotation.y=-v.steer*.35;
    const e=act?Math.max(env.night,0)*2.6:0;for(let i=0;i<(M.l||[]).length;i++)M.l[i].emissiveIntensity=(i%2===1&&act&&I.y<0&&v.sp>1?2.4:0)+e*(i%2?.7:1);
    if(M.legs){const s=Math.min(1,Math.abs(v.sp)/3),q=v.t*(3+Math.abs(v.sp)*1.5);M.legs.forEach((l,i)=>{l.rotation.x=Math.sin(q+(i===0||i===3?0:Math.PI))*.55*s;});v.b.position.y=Math.abs(Math.sin(q))*.1*s;M.head.rotation.x=Math.sin(q*.5)*.06+(act?0:.25);M.tl.rotation.z=Math.sin(v.t*2.2)*.4;}}

  ground(v,dt,I,env,act){
    const K=v.k,s=Math.sin(v.yaw),c=Math.cos(v.yaw),snow=this.h.snow(v.y,v.x,v.z),wet=this.h.wet(),road=this.ctx.surf?this.ctx.surf(v.x,v.z):0;v.onRoad=road===2;
    let f=v.vx*s+v.vz*c,l=v.vx*c-v.vz*s;const hb=act&&I.jump&&!K.hop,f0=f;v.hb=(v.hb||0)+((hb?1:0)-(v.hb||0))*Math.min(1,dt*(hb?14:3.4));let burn=false;
    // wheels
    const wb=K.wb,tw=K.tw,yy=v.y+.5,hf=this.gh(v.x+s*wb,v.z+c*wb,yy),hr=this.gh(v.x-s*wb,v.z-c*wb,yy),hl=this.gh(v.x+c*tw,v.z-s*tw,yy),hx=this.gh(v.x-c*tw,v.z+s*tw,yy);
    let g=(hf+hr+hl+hx)/4;const slope=Math.atan2(hf-hr,2*wb),side=Math.atan2(hl-hx,2*tw);const water=g<-1.05&&v.y<.3;
    let grip=(road===2?1:K.rough?.86:.62)*(1-.3*wet)*(K.ski?1:1-.62*snow*(K.rough?.5:1));
    if(v.grounded){
      const top=K.max*(road===2||K.ski?1:mix(.52,1,K.rough||0))*(1-snow*(K.ski?0:.22));let a=0;v.load=Math.abs(I.y);
      if(K.ski){a=-9.81*Math.sin(slope)*1.05;const w=snow>.35?1:.1;a-=Math.sign(f)*(w>.5?.35:5.5)+f*Math.abs(f)*(I.y>0?.0042:.0075)/1;if(I.y<0)a-=Math.sign(f)*Math.min(9,Math.abs(f)*2.2);if(I.y>0&&Math.abs(f)<4)a+=4.4;if(act&&Math.abs(f)<3.5&&Math.hypot(slope,side)>.05){const gx=meshH(this.map,v.x+3,v.z)-meshH(this.map,v.x-3,v.z),gz=meshH(this.map,v.x,v.z+3)-meshH(this.map,v.x,v.z-3);v.yaw+=Math.max(-1,Math.min(1,wrap(Math.atan2(-gx,-gz)-v.yaw)))*dt*1.7*(1-Math.min(1,Math.abs(I.x)));}l*=Math.exp(-dt*1.5);f-=Math.abs(v.steer)*Math.abs(f)*.12*dt;}
      else{
        if(I.y>0)a=f<-.5?22:K.acc*I.y*Math.max(0,1-Math.pow(Math.max(0,f)/top,2))*Math.min(1,.45+grip*.65)*(v.cut>0?.45:1.12);else if(I.y<0)a=f>.8?-24*Math.min(1,.35+grip)*-I.y:K.acc*.55*I.y*Math.max(0,1-Math.abs(f)/(K.max*.3));
        else a=-Math.sign(f)*Math.min(Math.abs(f)/Math.max(dt,.001),1.6+Math.abs(f)*.09);
        if(K.car){v.nos=Math.min(1,(v.nos??1)+dt*(.05+(v.slip>.45&&Math.abs(f)>9?.16:0)));v.boosting=act&&I.run&&v.nos>.02&&f>3&&!hb;v.bst=(v.bst||0)+((v.boosting?1:0)-(v.bst||0))*Math.min(1,dt*(v.boosting?7:4));if(v.boosting){v.nos=Math.max(0,v.nos-dt*.3);a=Math.max(a,0)+15.6*v.bst*(1-Math.max(0,f-top*.9)/(K.max*.42));}
          // gas and handbrake together: smoke, circles, and a flying start when the brake comes off
          if(hb&&I.y>.3&&Math.abs(f)<5){burn=true;a=-f*5;v.burn=Math.min(1.5,(v.burn||0)+dt);}else if(v.burn){if(!hb&&I.y>0)v.kick=v.burn*.34;v.burn=0;}if(v.kick>0){v.kick-=dt;a+=17;}}
        if(K.two&&K.engine){const w=act&&I.run&&I.y>0&&f>3.5&&!hb;v.wh=(v.wh||0)+((w?.62+Math.sin(v.t*2.3)*.05:0)-(v.wh||0))*Math.min(1,dt*(w?2.4:5));if(w)a+=3.5;}
        a-=9.81*Math.sin(slope)*(act?.62:(Math.abs(f)<.6?0:.6));if(f>top&&!v.boosting)a-=(f-top)*1.1;if(hb)a-=Math.sign(f)*Math.min(9,Math.abs(f)*3);if(!act&&Math.abs(f)<.4&&I.y===0){f=0;a=0;}}
      f+=a*dt;
      const want=I.x*(1-.35*ss(10,40,Math.abs(f)));v.steer+=(want-v.steer)*Math.min(1,dt*(K.ski?3.4:act?K.two?22:16:5.5));
      // the nose needs a moment to turn in and a moment to stop turning
      const aim=burn?v.steer*3.1:K.turn*v.steer*Math.min(1,Math.abs(f)/(K.two||K.animal?2.6:5.5))*Math.sign(f)/(1+Math.abs(f)*(K.ski?.028:.03))*(1+.55*v.hb)*(1-.5*Math.min(1,v.wh||0));v.yr=(v.yr||0)+(aim-(v.yr||0))*(1-Math.exp(-dt*(K.ski?90:K.two||K.animal?26:mix(12,6.5,v.hb))));v.yaw-=v.yr*dt;
      // tyres pull sideways motion back in line; the handbrake, snow and rain let it slide
      const G=K.grip*grip*mix(1,.2,v.hb)*(act&&K.car&&I.y>.8&&Math.abs(v.steer)>.55&&f>6&&f<24?.86:1);const s2=Math.sin(v.yaw),c2=Math.cos(v.yaw),wx=v.vx+(f-(v.vx*s+v.vz*c))*s,wz=v.vz+(f-(v.vx*s+v.vz*c))*c;let f2=wx*s2+wz*c2,l2=wx*c2-wz*s2;if(K.ski)l2*=Math.exp(-dt*1.5);
      const lost=Math.abs(l2)*(1-Math.exp(-G*dt));l2*=Math.exp(-G*dt);f2+=Math.sign(f2)*lost*.25;v.slip=v.slip*.8+.2*Math.abs(l2)*.35;f=f2;l=l2;v.vx=s2*f2+c2*l2;v.vz=c2*f2-s2*l2;
      if(K.hop&&act&&I.jump&&!v.hop){v.vy=K.hop;v.grounded=false;v.hop=1;}
    }else{v.load=Math.abs(I.y)*.6;v.yr=(v.yr||0)*Math.exp(-dt*1.6);v.yaw-=I.x*dt*(K.ski?2.2:.9)+(K.ski?0:v.yr*dt*.5);v.slip=0;}
    if(!I.jump)v.hop=0;v.sp=f;v.ax=(v.ax||0)+(Math.max(-40,Math.min(40,(f-f0)/Math.max(dt,.004)))-(v.ax||0))*Math.min(1,dt*9);this.gearbox(v,f,dt);
    if(water){const e=Math.exp(-dt*2.4);v.vx*=e;v.vz*=e;v.wet+=dt;g=-.75;if(act&&v.wet>1.5&&v.wet-dt<=1.5){this.h.sfx.splash();}if(act&&v.wet>2.4){v.wet=0;this.exit();if(!v.k.animal){[v.x,v.z,v.yaw]=v.home;v.y=this.gh(v.x,v.z,1e9);v.vx=v.vz=v.vy=0;}return;}}else v.wet=0;
    // move, then follow the ground or fly off it
    v.x+=v.vx*dt;v.z+=v.vz*dt;this.hit(v,act);
    const R=this.map.bound,rr=Math.hypot(v.x,v.z);if(rr>R){v.x*=R/rr;v.z*=R/rr;v.vx*=.5;v.vz*=.5;}
    const moon=this.h.player.moon?.18:1;v.vy-=24*moon*dt;const ny=v.y+v.vy*dt;let g2=water?-.75:(this.gh(v.x+Math.sin(v.yaw)*wb,v.z+Math.cos(v.yaw)*wb,yy)+this.gh(v.x-Math.sin(v.yaw)*wb,v.z-Math.cos(v.yaw)*wb,yy)+this.gh(v.x,v.z,yy)*2)/4;
    if(ny<=g2+.02){const hard=-(v.vy)-Math.max(0,-(g2-v.y)/Math.max(dt,.004));if(!v.grounded&&v.air>.25&&act){this.h.land(v,Math.min(14,-v.vy),v.air);this.shake=Math.min(.6,-v.vy*.03);}
      const climb=(g2-v.y)/Math.max(dt,.004);v.y=v.y+(g2-v.y)*Math.min(1,dt*30);v.vy=Math.max(-8,Math.min(K.ski||K.two?15:12,Math.min(climb,Math.abs(v.sp)*.75)))*.94;v.grounded=true;v.air=0;void hard;}
    else{const gap=ny-g2;if(v.grounded&&gap<.16&&v.vy<1.5){v.y=g2+gap*.4;}else{v.y=ny;v.grounded=false;v.air=(v.air||0)+dt;}}
    const k=v.grounded?Math.min(1,dt*13):Math.min(1,dt*1.2);v.pitch+=((v.grounded?slope:Math.atan2(v.vy,Math.max(6,Math.abs(f)))*.6)-v.pitch)*k;v.roll+=((v.grounded?side*(K.two||K.ski?.3:1):0)-v.roll)*k;
    const ln=K.ski?v.steer*Math.min(1,Math.abs(f)/14)*.62:K.two?Math.max(-.86,Math.min(.86,Math.atan(v.yr*f*.043))):0;v.lean+=(ln-v.lean)*Math.min(1,dt*7);
    if(K.soft)this.springs(v,dt,burn?14:v.ax,v.yr*f);else if(K.two){const w=v.wh||0,z=-K.wb;v.b.rotation.x=-w;v.b.position.set(0,-z*Math.sin(w)*1,z*(1-Math.cos(w)));}
    // marks and dust
    if(v.grounded&&Math.abs(f)>1.5&&(act||v.slip>.3)){const px=Math.cos(v.yaw),pz=-Math.sin(v.yaw),bx=v.x-Math.sin(v.yaw)*wb,bz=v.z-Math.cos(v.yaw)*wb;v.mk=(v.mk||0)+Math.abs(f)*dt;
      if(v.mk>.55){v.mk=0;const hw=K.ski?.07:K.two?.07:.13,sn=snow>.3&&road!==2,skid=v.slip>.32,show=sn?[.62,.69,.8,.75]:road===2?(skid&&!K.animal?[.08,.08,.09,.42]:null):K.animal?null:[.33,.25,.17,.3];
        for(const sd of K.two?[0]:[-1,1]){const x=bx+px*tw*sd,z=bz+pz*tw*sd;if(show)this.tr.mark(sd,x,this.gh(x,z,v.y+.6),z,px*hw,pz*hw,...show,sn?90:45);else this.tr.lift_(sd);}}
      const P=this.h.puffs,q=Math.abs(f)*(K.ski?.08+Math.abs(v.steer)*.16:road===2?(v.slip>.4?.03:0):.022+v.slip*.03);if(Math.random()<q*dt*60){const sd=K.ski?(v.steer>0?-1:1):Math.random()<.5?-1:1,x=bx+px*tw*sd,z=bz+pz*tw*sd,sn=snow>.3&&road!==2;
        const C=sn?[.93,.96,1]:road===2?[.8,.8,.82]:wet>.4?[.45,.38,.3]:this.map.id==='pokhara'?[.78,.62,.45]:[.72,.68,.5];P.add(x,v.y+.15,z,-v.vx*.05+px*sd*(K.ski?3:1)+(Math.random()-.5),1.2+Math.random()*(K.ski?3.4:1.3),-v.vz*.05+pz*sd*(K.ski?3:1)+(Math.random()-.5),.7+Math.random()*.6,K.ski?.17:sn?.26:.5,...C,sn?(K.ski?.38:.3):.36,sn?(K.ski?.5:.9):1.6,1.6,K.ski?6:1);}
    }else if(!v.grounded)for(const sd of [-1,0,1])this.tr.lift_(sd);
    if(act&&K.car){const P=this.h.puffs,sx=Math.sin(v.yaw),cz=Math.cos(v.yaw),n=GFX.lite?1:2;if(v.boosting)for(let i=0;i<n;i++)for(const sd of [-.5,.5])P.add(v.x-sx*2.35+cz*sd,v.y+.34,v.z-cz*2.35-sx*sd,v.vx-sx*7+(Math.random()-.5),(Math.random()-.5)*.8,v.vz-cz*7+(Math.random()-.5),.16+Math.random()*.1,.2,i?1:.35,i?.55:.65,i?.2:1,2.4,-.6,0,0);
      if(v.grounded&&(v.slip>.5||burn)&&road===2&&snow<.1)for(let i=0;i<n;i++)for(const sd of [-tw,tw])P.add(v.x-sx*wb+cz*sd,v.y+.15,v.z-cz*wb-sx*sd,v.vx*.18+(Math.random()-.5)*2,.7+Math.random(),v.vz*.18+(Math.random()-.5)*2,1.1+Math.random()*.9,.45,.9,.9,.93,Math.min(.4,burn?.34:v.slip*.22),2.2,1.6,-.5);
      // a flame when it shifts, water thrown up behind on wet roads
      if(v.pop){v.pop=0;for(let i=0;i<3;i++)for(const sd of [-.5,.5])P.add(v.x-sx*2.35+cz*sd,v.y+.34,v.z-cz*2.35-sx*sd,v.vx*.9-sx*3,.2,v.vz*.9-cz*3,.09+Math.random()*.06,.22,1,.6,.2,2,1.6,0,0);}
      if(wet>.4&&road===2&&v.grounded&&Math.abs(f)>9&&snow<.2){const q=ss(9,34,Math.abs(f));for(let i=0;i<n;i++)if(Math.random()<.35+q)for(const sd of [-tw,tw])P.add(v.x-sx*(wb+.3)+cz*sd,v.y+.12,v.z-cz*(wb+.3)-sx*sd,v.vx*.55+(Math.random()-.5)*2,1+q*2.6*Math.random(),v.vz*.55+(Math.random()-.5)*2,.55+q*.5,.3,.82,.87,.94,.1+q*.16,1.9,1.2,2.4);}}
  }
  // walls, trees, other cars
  hit(v,act){const K=v.k,sp=Math.hypot(v.vx,v.vz),bounce=(cx,cz,rr,e)=>{const dx=v.x-cx,dz=v.z-cz,d=Math.hypot(dx,dz);if(d>=rr||d<1e-4)return 0;const nx=dx/d,nz=dz/d,vn=v.vx*nx+v.vz*nz;v.x=cx+nx*rr;v.z=cz+nz*rr;if(vn<0){v.vx-=(1+e)*vn*nx;v.vz-=(1+e)*vn*nz;return -vn;}return 0;};
    const V=this.h.player.vox;if(V&&V.any&&sp>.2){const s=Math.sign(v.sp||1),fx=Math.sin(v.yaw)*s,fz=Math.cos(v.yaw)*s;for(const l of [-.6,0,.6]){const X=v.x+fx*(K.wb+.8)+fz*l,Z=v.z+fz*(K.wb+.8)-fx*l,a=Math.floor(X),b=Math.floor(Z);if(V.edited(a,b)&&V.blocks(X,v.y+1.05,Z)){const p=Math.abs(v.vx*fx+v.vz*fz);v.x-=fx*.35;v.z-=fz*.35;v.vx=-fx*p*.3;v.vz=-fz*p*.3;if(p>2&&act){this.h.sfx.thud(p);this.shake=Math.min(.6,p*.03);}break;}}}
    if(this.ctx.hall){const q=this.ctx.hall.push(v,K.r);if(q)bounce(q[0],q[1],K.r+.2,.3);}
    if(this.ctx.solids){// long bodies are checked at the nose, the middle and the tail
      const S=this.ctx.solids,q=this.qp??={x:0,y:0,z:0};for(const o of K.two||K.ski||K.animal?[0]:[K.wb*.95,-K.wb*.95,0]){const fx=Math.sin(v.yaw)*o,fz=Math.cos(v.yaw)*o;q.x=v.x+fx;q.z=v.z+fz;q.y=v.y;const c=S.push(q,K.two?.5:.98,1.4,.5);if(!c)continue;v.x=q.x-fx;v.z=q.z-fz;const vn=v.vx*c[0]+v.vz*c[1];if(vn<0){v.vx-=1.28*vn*c[0];v.vz-=1.28*vn*c[1];v.vx*=.97;v.vz*=.97;const p=-vn;if(o)v.yaw+=wrap(Math.atan2(v.vx,v.vz)+(v.sp<0?Math.PI:0)-v.yaw)*Math.min(.3,p*.02);if(p>2&&act){this.h.sfx.thud(p);this.shake=Math.min(.8,p*.04);this.h.crash&&this.h.crash(v,p);for(let i=0;i<Math.min(12,p);i++)this.h.puffs.add(q.x-c[0],v.y+.6,q.z-c[1],c[0]*3+(Math.random()-.5)*6,Math.random()*4,c[1]*3+(Math.random()-.5)*6,.4,.1,1,.8,.4,2,0,1,9);}}}}
    const y=v.y;for(const [cx,cz,cr] of this.ctx.col){if(Math.abs(v.x-cx)>cr+3||Math.abs(v.z-cz)>cr+3)continue;const p=bounce(cx,cz,cr*.84+K.r*.8,.35);if(p>2&&act){this.h.crash&&this.h.crash(v,p);this.h.sfx.thud(p);this.shake=Math.min(.8,p*.04);for(let i=0;i<Math.min(9,p);i++)this.h.puffs.add(v.x+(cx-v.x)*.3,y+.7,v.z+(cz-v.z)*.3,(Math.random()-.5)*6,Math.random()*4,(Math.random()-.5)*6,.4,.12,1,.8,.4,2,0,1,9);}}
    if(this.ctx.trees&&sp>.5)this.ctx.trees.near(v.x,v.z,K.r+.35,r=>{if(r.h>v.y+2.5||r.h<v.y-3)return;if(sp>6.5&&!K.two&&!K.ski&&!K.animal||(K.max>30&&sp>16)){this.ctx.trees.fell(r,v.vx,v.vz);v.vx*=.8;v.vz*=.8;if(act){this.h.sfx.crack();this.shake=.35;for(let i=0;i<14;i++)this.h.puffs.add(r.x+(Math.random()-.5)*2,r.h+2+Math.random()*3,r.z+(Math.random()-.5)*2,(Math.random()-.5)*5+v.vx*.2,Math.random()*3,(Math.random()-.5)*5+v.vz*.2,1.2,.28,.45,.62,.3,.95,0,2,5);this.h.tree&&this.h.tree();}}
      else{const p=bounce(r.x,r.z,K.r*.7+.35,.3);if(p>2&&act){this.h.sfx.thud(p);this.shake=.3;}}});
    for(const c of this.ctx.cars)for(const a of c.list){if(a.off||a.x===undefined||Math.abs(a.x-v.x)>8||Math.abs(a.z-v.z)>8||Math.abs(a.y-v.y)>3)continue;for(const o of c.k==='bus'?[-2.6,0,2.6]:[-.9,.9]){const cx=a.x+Math.sin(a.ry)*o,cz=a.z+Math.cos(a.ry)*o,vx=v.vx,vz=v.vz,p=bounce(cx,cz,K.r+(c.k==='bus'?1.4:1.05),.45);if(p>.5){a.ox=(a.ox||0)+vx*.14;a.oz=(a.oz||0)+vz*.14;a.hold=1;if(p>2&&act){this.h.bump&&this.h.bump(p);this.h.sfx.thud(p);this.shake=Math.min(.6,p*.04);this.h.sfx.honk(c.k==='bus'?'bus_'+this.map.id:'car',.7);}}}}
    for(const q of this.list){if(q===v||q.k.type!==K.type&&q.k.type!=='ground'||Math.abs(q.y-v.y)>3)continue;const vx=v.vx,vz=v.vz,p=bounce(q.x,q.z,K.r+q.k.r,.4);if(p>.5){if(act||v.ai){const m=Math.max(Math.hypot(q.vx,q.vz),Math.hypot(vx,vz)*.8);q.vx+=vx*.5;q.vz+=vz*.5;const s=Math.hypot(q.vx,q.vz);if(s>m){q.vx*=m/s;q.vz*=m/s;}}if(p>2&&(act||q===this.cur)){this.h.sfx.thud(p);if(q.cop&&act&&p>6&&sp>9&&sp>Math.hypot(q.vx-vx*.5,q.vz-vz*.5)+4)this.h.bump&&this.h.bump(p*.5);}}}
  }
  // people see it coming and jump aside; nobody ever gets run over
  crowd(v,dt){const L=this.ctx.people;if(!L||v.k.type!=='ground')return;const sp=Math.hypot(v.vx,v.vz),nx=sp>.5?v.vx/sp:Math.sin(v.yaw),nz=sp>.5?v.vz/sp:Math.cos(v.yaw);
    for(const w of L){if(w.x===undefined)continue;const dx=w.x-v.x,dz=w.z-v.z;if(Math.abs(dx)>16||Math.abs(dz)>16||Math.abs(w.y-v.y)>3)continue;const a=dx*nx+dz*nz,l=dx*nz-dz*nx,sg=l>=0?1:-1,R=v.k.r+1.1;
      if(sp>3&&a>-1&&a<sp*.55+2&&Math.abs(l)<R+1.2){const k=(R+2.4-Math.abs(l))*sg*Math.min(1,dt*9);w.ox=(w.ox||0)+nz*k;w.oz=(w.oz||0)-nx*k;if(!(w.hop>0)&&!(w.jt>v.t)){w.hop=.45;w.jt=v.t+3;w.hold=1.2;w.face=Math.atan2(-dx,-dz);this.h.dodge(w,Math.hypot(dx,dz));}}
      const d=Math.hypot(dx,dz);if(d<R&&d>.01){w.ox=(w.ox||0)+dx/d*(R-d);w.oz=(w.oz||0)+dz/d*(R-d);}}}

  boat(v,dt,I,env,act){const s=Math.sin(v.yaw),c=Math.cos(v.yaw);let f=v.vx*s+v.vz*c,l=v.vx*c-v.vz*s;const K=v.k;v.load=Math.abs(I.y);
    f+=(I.y>0?K.acc*I.y*(1-Math.max(0,f)/K.max):I.y<0?(f>1?-9:-4):0)*dt;f-=f*(I.y>0?.02:.42)*dt;l*=Math.exp(-dt*1.5);v.steer+=(I.x-v.steer)*Math.min(1,dt*(act?6:3));v.yr=(v.yr||0)+(K.turn*v.steer*Math.min(1,Math.abs(f)/6)*Math.sign(f)/(1+Math.abs(f)*.018)-(v.yr||0))*Math.min(1,dt*5);v.yaw-=v.yr*dt;v.ax=(v.ax||0)+((f-v.sp)/Math.max(dt,.004)-(v.ax||0))*Math.min(1,dt*5);
    const s2=Math.sin(v.yaw),c2=Math.cos(v.yaw),wx=s*f+c*l,wz=c*f-s*l;v.vx=wx+(act?0:WIND.x*WIND.speed*.0);v.vz=wz;const ox=v.x,oz=v.z;v.x+=v.vx*dt;v.z+=v.vz*dt;
    const wet=(x,z)=>meshH(this.map,x,z)<-.55;if(!wet(v.x+s2*2.4*Math.sign(f||1),v.z+c2*2.4*Math.sign(f||1))||!wet(v.x,v.z)){v.x=ox;v.z=oz;if(Math.abs(f)>4&&act){this.h.sfx.thud(Math.abs(f)*.5);this.shake=.3;}v.vx*=-.3;v.vz*=-.3;}
    for(const p of this.ctx.piers||[]){const d=Math.hypot(v.x-p[0],v.z-p[1]);if(d<p[2]+1.4){v.x=p[0]+(v.x-p[0])/d*(p[2]+1.4);v.z=p[1]+(v.z-p[1])/d*(p[2]+1.4);v.vx*=.5;v.vz*=.5;}}
    v.sp=v.vx*s2+v.vz*c2;v.slip=0;v.grounded=true;v.rpm+=(Math.min(1.1,Math.abs(v.sp)/K.max*.8+v.load*.3)-v.rpm)*Math.min(1,dt*3);const q=Math.abs(v.sp)/K.max,A=.05+WIND.speed*.02;
    v.y=.12+Math.sin(v.t*1.7+v.x*.09)*A+q*.28;v.pitch+=(q*.16*Math.sign(v.sp)+Math.sin(v.t*2.1)*.02*(1+q*2)-v.pitch)*Math.min(1,dt*4);v.lean+=(v.steer*q*.42-v.lean)*Math.min(1,dt*4);v.roll=Math.sin(v.t*1.3)*.03;
    if(Math.abs(v.sp)>2){const P=this.h.puffs;v.mk=(v.mk||0)+Math.abs(v.sp)*dt;if(v.mk>.8){v.mk=0;for(const sd of [-1,1]){const w=.24+q*.26,o=.72+w;this.tr.mark('w'+sd+v.home[0],v.x-s2*1.7+c2*sd*o,.17,v.z-c2*1.7-s2*sd*o,c2*w,-s2*w,.95,.98,1,sd>0?.26+q*.12:0,6.5,sd>0?0:.26+q*.12);}}
      if(Math.random()<q*dt*55){const sd=Math.random()<.5?-1:1;P.add(v.x+s2*1.6+c2*sd*1.1,.3,v.z+c2*1.6-s2*sd*1.1,c2*sd*(2+q*4)+v.vx*.35,1.4+q*2.6*Math.random(),-s2*sd*(2+q*4)+v.vz*.35,1,.26,.94,.98,1,.42,.9,1,8);if(Math.random()<q*dt*30)P.add(v.x-s2*2.9+(Math.random()-.5)*.8,.2,v.z-c2*2.9+(Math.random()-.5)*.8,(Math.random()-.5)*1.5,.5+q*2*Math.random(),(Math.random()-.5)*1.5,1.3,.4,.94,.98,1,.34,1.3,1.4,3);}}
  }
  heli(v,dt,I,env,act){const K=v.k,M=v.M;v.sp0=(v.sp0||0)+((act?1:0)-(v.sp0||0))*Math.min(1,dt*(act?.75:.35));const p=v.sp0,g=this.gh(v.x,v.z,v.y+1),agl=v.y-Math.max(g,g<-.5?0:g),up=act?(I.jump?1:0)-(I.run?1:0):-.6,fly=p>.7;
    v.steer+=(I.x-v.steer)*Math.min(1,dt*10);if(fly){v.yr=(v.yr||0)+(v.steer*1.3-(v.yr||0))*Math.min(1,dt*8);v.yaw-=v.yr*dt;const s=Math.sin(v.yaw),c=Math.cos(v.yaw),low=ss(0,3,agl),fx=s*I.y*K.max*low,fz=c*I.y*K.max*low;const e=Math.min(1,dt*.85);v.vx+=(fx+WIND.x*WIND.speed*.35*low-v.vx)*e;v.vz+=(fz+WIND.z*WIND.speed*.35*low-v.vz)*e;v.vy+=(up*11-v.vy)*Math.min(1,dt*1.6);}
    else{v.vy+=(agl>.05?-6-v.vy:0)*Math.min(1,dt);v.vx*=Math.exp(-dt*2);v.vz*=Math.exp(-dt*2);}
    v.x+=v.vx*dt;v.z+=v.vz*dt;v.y+=v.vy*dt;const R=this.map.bound,rr=Math.hypot(v.x,v.z);if(rr>R){v.x*=R/rr;v.z*=R/rr;}if(v.y>520){v.y=520;v.vy=Math.min(0,v.vy);}
    let g2=this.gh(v.x,v.z,v.y+1);if(g2<-.5)g2=.1;if(v.y<=g2){if(v.vy<-5&&act){this.shake=.4;this.h.sfx.thud(-v.vy);}v.y=g2;v.vy=Math.max(0,v.vy);if(!fly||up<=0){v.vx*=Math.exp(-dt*5);v.vz*=Math.exp(-dt*5);}}
    if(this.ctx.solids){const q=this.ctx.solids.push(v,2.6,2.6,1);if(q){const vn=v.vx*q[0]+v.vz*q[1];if(vn<0){v.vx-=1.5*vn*q[0];v.vz-=1.5*vn*q[1];if(act&&vn<-4){this.shake=.4;this.h.sfx.thud(-vn);}}}}
    if(v.y<g2+16)for(const [cx,cz,cr] of this.ctx.col){const dx=v.x-cx,dz=v.z-cz;if(Math.abs(dx)>cr+2||Math.abs(dz)>cr+2)continue;const d=Math.hypot(dx,dz);if(d<cr+1.2&&d>.01&&v.y<g2+Math.min(14,cr*1.6+4)){v.x=cx+dx/d*(cr+1.2);v.z=cz+dz/d*(cr+1.2);v.vx*=.6;v.vz*=.6;}}
    const s=Math.sin(v.yaw),c=Math.cos(v.yaw),f=v.vx*s+v.vz*c,l=v.vx*c-v.vz*s;v.sp=f;v.pitch+=((fly?-f/K.max*.2-I.y*.15*ss(0,3,agl):0)-v.pitch)*Math.min(1,dt*2.6);v.lean+=((fly?v.steer*.34*Math.min(1,.3+Math.abs(f)/20)-l*.01:0)-v.lean)*Math.min(1,dt*2.4);v.grounded=agl<.1;v.load=p*(.6+.4*Math.max(0,up));v.rpm=p*1.1;v.snd=p>.03;v.slip=0;
    M.rotor.rotation.y+=dt*p*28;M.tail.rotation.x+=dt*p*42;M.disc.material.opacity=ss(.4,1,p)*.22;
    if(act&&agl<14&&p>.6&&Math.random()<dt*46){const a=Math.random()*6.28,q=3+Math.random()*2,wt=this.gh(v.x,v.z,v.y+1)<-.5,sn=this.h.snow(v.y)>.3,C=wt?[.9,.96,1]:sn?[.95,.97,1]:[.76,.68,.52];this.h.puffs.add(v.x+Math.cos(a)*q,Math.max(g2,wt?.1:g2)+.3,v.z+Math.sin(a)*q,Math.cos(a)*8,.7,Math.sin(a)*8,1,.7,...C,.35*(1-agl/14),2,1.4,0);}
  }
  // a light aeroplane: W throttle, S brakes, Space lifts the nose, Shift lowers it, A and D bank; it stalls gently instead of falling
  plane(v,dt,I,env,act){const K=v.k,M=v.M;v.thr=(v.thr||0)+((act?I.y>0?1:I.y<0?0:v.grounded?.0:.72:0)-(v.thr||0))*Math.min(1,dt*(act?1.1:.6));let sp=v.air_||0;const g=this.gh(v.x,v.z,v.y+1),up=act?(I.jump?1:0)-(I.run?1:0):0;
    v.steer+=((act?I.x:0)-v.steer)*Math.min(1,dt*3.2);const fly=!v.grounded;sp+=(v.thr*17-(v.thr*17/(K.max*K.max)+.00022)*sp*sp-(v.grounded?(I.y<0||!act?9:.7)*Math.min(1,sp):0)-(fly&&act&&I.y<0?5:0)-9.81*Math.sin(v.pt||0)*(fly?1:0))*dt;sp=Math.max(0,sp);v.air_=sp;
    const lift=ss(17,30,sp);if(fly){v.bank=(v.bank||0)+(v.steer*1.05-(v.bank||0))*Math.min(1,dt*2.3);v.yaw-=Math.sin(v.bank)*(.85+14/(sp+16))*dt*lift;v.pt=(v.pt||0)+((up*.62*lift-(1-lift)*.5-(act?0:.12))-(v.pt||0))*Math.min(1,dt*1.5);}else{v.bank=(v.bank||0)*Math.exp(-dt*6);v.yaw-=v.steer*Math.min(1,sp/6)*.75*dt;v.pt=(v.pt||0)+((up>0&&sp>20?.3:0)-(v.pt||0))*Math.min(1,dt*3);}
    const cp=Math.cos(v.pt);v.vx=Math.sin(v.yaw)*cp*sp+(fly?WIND.x*WIND.speed*.25:0);v.vz=Math.cos(v.yaw)*cp*sp+(fly?WIND.z*WIND.speed*.25:0);v.vy=fly||v.pt>.08&&sp>20?Math.sin(v.pt)*sp-(1-lift)*7:0;v.x+=v.vx*dt;v.z+=v.vz*dt;v.y+=v.vy*dt;
    const R=this.map.bound,rr=Math.hypot(v.x,v.z);if(rr>R){v.x*=R/rr;v.z*=R/rr;v.yaw+=dt*1.6;}if(v.y>520)v.y=520;let g2=this.gh(v.x,v.z,v.y+1);const sea=g2<-.5;if(sea)g2=.1;
    if(this.ctx.solids){const q=this.ctx.solids.push(v,2.4,2,1);if(q){const vn=v.vx*q[0]+v.vz*q[1];if(vn<-3){v.yaw=Math.atan2(v.vx-1.9*vn*q[0],v.vz-1.9*vn*q[1]);v.air_*=.6;if(act){this.shake=.7;this.h.sfx.thud(-vn*.5);}}}}
    if(v.y<=g2){const hard=-v.vy;if(!v.grounded&&act){this.shake=Math.min(.6,hard*.06);if(hard>2)this.h.sfx.thud(Math.min(12,hard));if(sea){this.h.sfx.splash();v.air_*=.3;}}v.y=g2;v.grounded=true;v.pt=Math.max(0,v.pt);}else if(v.y>g2+.25)v.grounded=false;else if(v.vy<=.1)v.y=g2;
    if(v.grounded){const f=this.gh(v.x+Math.sin(v.yaw)*2,v.z+Math.cos(v.yaw)*2,v.y+1)-this.gh(v.x-Math.sin(v.yaw)*2,v.z-Math.cos(v.yaw)*2,v.y+1);if(sea)v.air_*=Math.exp(-dt*1.2);v.pitch+=(Math.atan2(f,4)+v.pt+(sp<14&&!sea?.12:0)-v.pitch)*Math.min(1,dt*6);}else v.pitch+=(v.pt-v.pitch)*Math.min(1,dt*7);
    v.lean=v.bank;v.roll=0;v.sp=sp;v.load=v.thr;v.rpm=.25+v.thr*.6+sp/K.max*.3;v.snd=act||v.thr>.05;v.slip=0;M.prop.rotation.z+=dt*(4+v.thr*46)*(act||v.thr>.02?1:0);M.disc.material.opacity=ss(.1,.6,v.thr)*.16;
    if(act&&fly&&Math.abs(v.bank)>.6&&sp>38){const s=Math.sin(v.yaw),c=Math.cos(v.yaw);for(const q of [-4.2,4.2])this.h.puffs.add(v.x+c*q*Math.cos(v.bank),v.y+1.2+q*Math.sin(v.bank)*1,v.z-s*q*Math.cos(v.bank),0,0,0,.8,.14,1,1,1,.3,.3,0,0);}}
  balloon(v,dt,I,env,act){const g=Math.max(this.gh(v.x,v.z,v.y+1),0),agl=v.y-g;v.heat??=0;v.heat+=((act&&I.jump?1:act&&I.run?-.5:0)-v.heat)*Math.min(1,dt*.7);const lift=v.heat*4.6-(act?.35:1.4)+(act?this.h.lift(v.x,v.y,v.z)*.3:0);v.vy+=(lift-v.vy)*Math.min(1,dt*.45);
    const hi=ss(2,60,agl),wk=.25+.9*ss(10,260,agl),turn=ss(20,260,agl)*1.1,wx=WIND.x*Math.cos(turn)-WIND.z*Math.sin(turn),wz=WIND.x*Math.sin(turn)+WIND.z*Math.cos(turn); // wind veers with height, so height is how you steer
    const cy=this.h.player.camYaw,nx=Math.sin(cy)*I.y-Math.cos(cy)*I.x,nz=Math.cos(cy)*I.y+Math.sin(cy)*I.x,tx=agl>.4?wx*WIND.speed*wk*1.5+nx*3.4*hi:0,tz=agl>.4?wz*WIND.speed*wk*1.5+nz*3.4*hi:0;v.vx+=(tx-v.vx)*Math.min(1,dt*.5);v.vz+=(tz-v.vz)*Math.min(1,dt*.5);
    v.x+=v.vx*dt;v.z+=v.vz*dt;v.y+=v.vy*dt;const R=this.map.bound,rr=Math.hypot(v.x,v.z);if(rr>R){v.x*=R/rr;v.z*=R/rr;}const g2=Math.max(this.gh(v.x,v.z,v.y+1),0);if(v.y<g2){if(v.vy<-3)this.shake=.25;v.y=g2;v.vy=Math.max(0,v.vy);}if(v.y>560)v.vy=Math.min(0,v.vy);
    v.sp=Math.hypot(v.vx,v.vz);v.roll=Math.sin(v.t*.8)*.02;v.pitch=Math.cos(v.t*.6)*.02;const burn=act&&I.jump;v.M.flame.visible=burn;if(burn)v.M.flame.scale.set(1,.8+Math.random()*.5,1);const gl=(burn?1:.12*(act?1:.6))*(.12+env.night*.75);v.M.env.emissiveIntensity+=(gl-v.M.env.emissiveIntensity)*Math.min(1,dt*6);v.grounded=agl<.1;v.slip=0;}

  /* ---------- ziplines ---------- */
  grab(z){const p=this.h.player;this.zip={z,s:.4,v:1};p.mode='seat';p.veh=null;p.wing.visible=false;p.pose('hang');this.h.onEnter('zip');}
  slide(dt,env){const p=this.h.player,Z=this.zip,{a,b,L,sag}=Z.z,u=Z.s/L,dy=(b.y-a.y)/L-sag*4*(1-2*u)/L*1;Z.v+=(-9.81*dy/Math.hypot(1,dy)-.0052*Z.v*Z.v-.12)*dt;Z.v=Math.max(3,Z.v);if(u>.93)Z.v+=(5-Z.v)*Math.min(1,dt*3);Z.s+=Z.v*dt;const w=Math.min(1,Z.s/L);
    V.lerpVectors(a,b,w);V.y-=sag*4*w*(1-w)+2.35;p.pos.copy(V);p.yaw=Math.atan2(b.x-a.x,b.z-a.z);p.speed=Z.v;p.vel.set(0,0,0);p.group.position.copy(V);p.group.rotation.set(Math.sin(env.t*2)*.05+.12,p.yaw,Math.sin(env.t*1.3)*.08,'YXZ');
    this.h.sfx.on&&Math.random()<0;if(w>=.995){const g=this.gh(V.x,V.z,V.y+2);this.zip=null;p.mode='walk';p.pos.set(V.x+Math.sin(p.yaw)*2,Math.max(g,V.y),V.z+Math.cos(p.yaw)*2);p.vel.set(0,0,0);this.h.onExit();this.h.zipped&&this.h.zipped();}}

  camera(cam,dt,env){this.eye.frame(cam,dt,env);}
}
const NONE={x:0,y:0,run:false,jump:false},SM=new THREE.Matrix4(),SN=new THREE.Matrix4(),SO=new THREE.Matrix4(),SV=new THREE.Vector3(),BR={x:0,y:0,run:false,jump:false};

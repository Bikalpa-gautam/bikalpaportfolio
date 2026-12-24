import * as THREE from 'three';
import {std as std0,meshH,hullGeo,WIND,ss,mix,add,bake} from './common.js?v=6';
import {Trail} from './fx.js?v=6';
// Everything you can get into. Anything on wheels, hooves or skis shares one ground model (grip, slope, air time);
// boats, the helicopter and the balloon have their own.
const std=(c,o={})=>std0(c,{dry:true,...o}),paint=c=>std(c,{roughness:.32,metalness:.12}),glass=()=>std('#26303f',{roughness:.12,metalness:.3}),chrome=()=>std('#cfd3d8',{roughness:.25,metalness:.7}),dark=()=>std('#22262e');
// a side profile [[forward, up],…] pulled out to a width, edges bevelled
function prof(pts,w,b=.07){const s=new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y))),g=new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:4});g.translate(0,0,-(w-2*b)/2);g.rotateY(-Math.PI/2);return g;}
function wheel(g,x,y,z,r,w,front,out){const st=new THREE.Group(),sp=new THREE.Group();st.position.set(x,y,z);st.add(sp);g.add(st);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,14),dark());t.rotation.z=Math.PI/2;t.castShadow=true;sp.add(t);const h=new THREE.Mesh(new THREE.CylinderGeometry(r*.56,r*.56,w*1.06,7),chrome());h.rotation.z=Math.PI/2;sp.add(h);out.push({st,sp,front,r});}
const lamp=(g,x,y,z,r,c,L)=>{const m=std(c,{emissive:new THREE.Color(c),emissiveIntensity:0});add(g,new THREE.SphereGeometry(r,8,6),m,x,y,z).scale.z=.5;L.push(m);};
function carBody(c,open,M){const g=new THREE.Group(),W=[],L=[];
  if(open){ // the roadster
    add(g,prof([[-2,.42],[-2.05,.72],[-1.86,.98],[-1.05,1.04],[-.62,.86],[.45,.86],[.62,1],[1.7,.9],[2.06,.72],[2.04,.42]],1.72,.12),paint(c),0,0,0);
    add(g,new THREE.BoxGeometry(1.34,.12,1.25),std('#efe0c6'),0,.84,-.32);for(const x of [-.38,.38]){add(g,new THREE.BoxGeometry(.56,.62,.2),std('#efe0c6'),x,1.12,-.86).rotation.x=-.2;}
    const ws=add(g,new THREE.BoxGeometry(1.42,.42,.05),std('#9db4c4',{roughness:.1,transparent:true,opacity:.5}),0,1.2,.52);ws.rotation.x=-.5;add(g,new THREE.BoxGeometry(1.5,.05,.07),chrome(),0,1.38,.42);
    add(g,new THREE.TorusGeometry(.19,.03,6,14),dark(),-.38,1.1,.22).rotation.x=-.6;add(g,new THREE.BoxGeometry(.7,.16,.08),chrome(),0,.68,2.08);
    for(const s of [-1,1]){add(g,new THREE.CylinderGeometry(.2,.2,.1,12),chrome(),s*.6,.8,2.02).rotation.x=Math.PI/2;lamp(g,s*.6,.8,2.08,.16,'#fff2cc',L);lamp(g,s*.66,.74,-2.1,.1,'#d8301f',L);}
    add(g,new THREE.BoxGeometry(1.8,.12,.16),chrome(),0,.46,2.12);add(g,new THREE.BoxGeometry(1.8,.12,.16),chrome(),0,.46,-2.12);
  }else{
    add(g,prof([[-2.05,.42],[-2.08,.92],[-1.7,1.06],[1.0,1.04],[1.95,.9],[2.08,.7],[2.06,.42]],1.8,.1),paint(c),0,0,0);add(g,prof([[-1.62,1],[-1.2,1.56],[.3,1.58],[1.0,1]],1.56,.08),glass(),0,0,0);add(g,prof([[-1.22,1.5],[-1.12,1.62],[.22,1.64],[.36,1.52]],1.5,.05),paint(c),0,0,0);
    for(const s of [-1,1]){lamp(g,s*.66,.78,2.1,.14,'#fff2cc',L);lamp(g,s*.68,.82,-2.13,.11,'#d8301f',L);}
  }
  for(const [x,z,f] of [[-.82,1.28,1],[.82,1.28,1],[-.82,-1.3,0],[.82,-1.3,0]])wheel(g,x,.38,z,.38,.26,f,W);M.w=W;M.l=L;return g;}
const MODEL={
  roadster:(c,M)=>carBody(c,true,M),sedan:(c,M)=>carBody(c,false,M),
  jeep(c,M){const g=new THREE.Group(),W=[],L=[],p=paint(c);add(g,prof([[-1.9,.5],[-1.9,1.12],[-.1,1.12],[.1,1.2],[.55,1.2],[.62,1.12],[1.75,1.08],[1.8,.5]],1.6,.05),p,0,0,0);
    for(const s of [-1,1]){add(g,new THREE.BoxGeometry(.3,.1,.95),p,s*.9,.98,1.25);add(g,new THREE.BoxGeometry(.3,.1,.95),p,s*.9,.98,-1.3);lamp(g,s*.5,.92,1.86,.15,'#fff2cc',L);lamp(g,s*.7,.9,-1.95,.09,'#d8301f',L);}
    for(let i=-3;i<=3;i++)add(g,new THREE.BoxGeometry(.05,.34,.04),dark(),i*.11,.9,1.84);const ws=add(g,new THREE.BoxGeometry(1.5,.55,.05),std('#9db4c4',{roughness:.1,transparent:true,opacity:.45}),0,1.5,.55);ws.rotation.x=-.12;
    for(const s of [-1,1])for(const z of [.52,-1.8])add(g,new THREE.CylinderGeometry(.04,.04,.95,5),dark(),s*.74,1.62,z);add(g,new THREE.BoxGeometry(1.64,.07,2.6),std('#c9b48f'),0,2.1,-.64);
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
  cow(c,M){const g=new THREE.Group(),s=M.scale||1,yak=M.yak;M.w=[];M.l=[];const b=std(c),k=std(c==='#f4f2ec'?'#3b3330':'#f4f2ec');add(g,new THREE.BoxGeometry(1.1,1,2.1),b,0,1.25,0);if(yak){add(g,new THREE.BoxGeometry(1.24,.7,2.2),std('#2e2622'),0,.95,0);add(g,new THREE.BoxGeometry(.8,.4,1),std('#c94a35'),0,1.8,-.05);}
    else{add(g,new THREE.BoxGeometry(1.12,.5,.6),k,0,1.35,.35);add(g,new THREE.BoxGeometry(1.12,.4,.5),k,0,1.2,-.6);add(g,new THREE.CylinderGeometry(.13,.2,.26,8),std('#d8b04f',{metalness:.5,roughness:.35}),0,.86,1.32);}
    const h=M.head=new THREE.Group();h.position.set(0,1.62,1.2);g.add(h);add(h,new THREE.BoxGeometry(.6,.6,.7),b,0,0,.2);add(h,new THREE.BoxGeometry(.46,.3,.24),std('#e8b7a4'),0,-.14,.6);for(const x of [-1,1]){const o=add(h,new THREE.ConeGeometry(.07,.42,6),std('#efe6d3'),x*.36,.34,.1);o.rotation.z=-x*.9;add(h,new THREE.BoxGeometry(.24,.12,.06),b,x*.42,.12,.02);add(h,new THREE.SphereGeometry(.045,6,5),dark(),x*.3,.08,.42);}
    M.legs=[];for(const [x,z] of [[-.36,.75],[.36,.75],[-.36,-.75],[.36,-.75]]){const l=new THREE.Group();l.position.set(x,.85,z);add(l,new THREE.BoxGeometry(.26,.85,.28),yak?std('#2e2622'):b,0,-.42,0);g.add(l);M.legs.push(l);}
    const t=M.tl=new THREE.Group();t.position.set(0,1.6,-1.06);add(t,new THREE.BoxGeometry(.08,.8,.08),b,0,-.4,0);add(t,new THREE.BoxGeometry(.16,.24,.16),dark(),0,-.85,0);g.add(t);g.scale.setScalar(s);return g;},
  ski(c,M){const g=new THREE.Group();M.w=[];M.l=[];for(const s of [-1,1]){add(g,prof([[-.95,.03],[-.95,.08],[.85,.08],[1.12,.24],[1.16,.2],[.9,.03]],.13,.01),paint(c),s*.15,0,.05);const p=add(g,new THREE.CylinderGeometry(.015,.015,1.25,5),dark(),s*.5,.62,-.1);p.rotation.x=.75;}return g;}
};
export function model(k,c,o={}){const M={...o};return {g:MODEL[k](c,M),M};}
// max speed, engine push, grip, turning, wheel base, half track, hit radius, camera distance/height, seat; engine = [idle Hz, range, brightness, loudness]
export const KIND={
  roadster:{type:'ground',max:43,acc:17,grip:7.5,turn:2.15,wb:1.3,tw:.78,r:1.35,cam:[9.5,3.1],seat:[-.38,.5,-.36],pose:'sit',engine:[46,3.1,900,.085],horn:'car',out:2.1},
  sedan:{type:'ground',max:36,acc:13,grip:8,turn:2.1,wb:1.3,tw:.8,r:1.4,cam:[9.5,3.2],seat:null,engine:[42,2.8,700,.075],horn:'car',out:2.1},
  jeep:{type:'ground',max:31,acc:15,grip:7,turn:2.2,wb:1.25,tw:.84,r:1.45,rough:1,cam:[9.8,3.4],seat:[-.38,.62,-.24],pose:'sit',engine:[36,2.6,650,.095],horn:'car',out:2.1},
  bus:{type:'ground',max:27,acc:8.5,grip:8,turn:1.35,wb:2.7,tw:1.1,r:2.1,cam:[17,5.4],seat:null,engine:[27,2.2,420,.12],horn:'bus',out:2.7},
  moto:{type:'ground',two:1,max:41,acc:19,grip:8.5,turn:2.5,wb:.82,tw:.2,r:.8,rough:.6,cam:[7.6,2.7],seat:[0,-.02,-.42],pose:'astride',helmet:1,engine:[52,3.6,1100,.085],horn:'moto',out:1.3},
  bike:{type:'ground',two:1,max:14.5,acc:7.5,grip:9,turn:2.7,wb:.58,tw:.18,r:.6,rough:.5,cam:[7,2.7],seat:[0,.05,-.3],pose:'astride',horn:'bike',hop:6.5,out:1.1},
  cow:{type:'ground',animal:1,max:9.5,acc:8,grip:9,turn:2.4,wb:.8,tw:.35,r:.9,rough:1,cam:[9,3.4],seat:[0,.86,-.1],pose:'astride',horn:'cow',hop:9,out:1.6},
  ski:{type:'ground',ski:1,max:44,acc:0,grip:5.5,turn:2.3,wb:.7,tw:.16,r:.5,rough:1,cam:[8,3],seat:[0,.06,0],pose:'ski',helmet:1,hop:8.5,out:.9},
  boat:{type:'boat',max:23,acc:9.5,turn:1.25,r:2.2,cam:[13,4.4],seat:[-.4,.2,-.12],pose:'sit',engine:[38,2.8,560,.1],horn:'boat',out:2.4},
  heli:{type:'heli',max:38,r:2.2,cam:[17,5],seat:[.0,.95,.9],pose:'sit',engine:[21,.6,520,.13],horn:'car',out:2.6},
  balloon:{type:'balloon',max:16,r:1.6,cam:[34,8],seat:[0,.12,0],pose:'stand',horn:null,out:2.2}
};
const V=new THREE.Vector3(),F=new THREE.Vector3(),RT=new THREE.Vector3(),UP=new THREE.Vector3(),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),ZA=new THREE.Vector3(0,0,1),XA=new THREE.Vector3(1,0,0);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

export class Fleet{
  constructor(h){this.h=h;this.list=[];this.cur=null;this.ride=null;this.zip=null;this.shake=0;this.camMode=0;this.fov=60;this.flash=0;this.dragT=9;
    this.beam=new THREE.SpotLight(0xfff0cf,0,75,.52,.65,1.25);this.beam.castShadow=false;}
  attach(scene,ctx,map){this.scene=scene;this.ctx=ctx;this.map=map;this.list=[];this.cur=null;this.ride=null;this.zip=null;this.tr=new Trail(scene,1100);scene.add(this.beam,this.beam.target);
    for(const [k,x,z,yaw,c,o] of ctx.park)this.spawn(k,x,z,yaw,c,o);}
  spawn(k,x,z,yaw,c,o={}){const K=KIND[k],M={map:this.map.id,...o},g=new THREE.Group(),b=bake(MODEL[k](c||'#d9633b',M),false);g.add(b);this.scene.add(g);
    const v={k:K,name:k,g,b,M,x,z,y:0,yaw,vx:0,vz:0,vy:0,sp:0,steer:0,pitch:0,roll:0,lean:0,slip:0,rpm:0,load:0,grounded:true,onRoad:false,snd:!!K.engine,home:[x,z,yaw],t:0,wet:0,gas:0,color:c,spin:0,...(o.y!==undefined?{y:o.y}:{})};
    v.y=o.y??(K.type==='boat'?0:this.gh(x,z,1e9));this.list.push(v);this.place(v);return v;}
  remove(v){this.scene.remove(v.g);v.g.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose();});this.list.splice(this.list.indexOf(v),1);}
  // height of what a wheel would touch: drawn ground, bridges, terraces
  gh(x,z,y){let g=meshH(this.map,x,z);const V=this.h.player.vox;if(V&&V.any){const q=V.floor1(x,z,Math.min(y,600),.9);if(q!==null)g=q;}for(const p of this.ctx.plat){const q=this.h.player.platY(p,x,z);if(q!==null&&q<=y+1.4&&q>g)g=q;}return g;}
  place(v){v.g.position.set(v.x,v.y,v.z);F.set(Math.sin(v.yaw),0,Math.cos(v.yaw));Q.setFromAxisAngle(UP.set(0,1,0),v.yaw);Q2.setFromAxisAngle(XA,-v.pitch);Q.multiply(Q2);Q2.setFromAxisAngle(ZA,v.roll+v.lean);Q.multiply(Q2);v.g.quaternion.copy(Q);}

  /* ---------- getting in and out ---------- */
  // what could be used from here: own vehicles, cars in traffic, animals, trams and boats that pass by
  near(p){let best=null,bd=1e9;const t=(d,r,o)=>{if(d<r&&d<bd){bd=d;best=o;}};
    for(const v of this.list){const d=Math.hypot(v.x-p.x,v.z-p.z);if(Math.abs(v.y-p.y)<4)t(d-.4,v.k.r+2.6,{v,x:v.x,y:v.y+(v.name==='bus'?4.2:v.name==='heli'?4.4:v.name==='balloon'?3.2:2.2),z:v.z,go:()=>this.enter(v)});}
    for(const c of this.ctx.cars)for(const a of c.list){if(a.off||a.x===undefined)continue;const d=Math.hypot(a.x-p.x,a.z-p.z);if(d<7&&Math.abs(a.y-p.y)<3)t(d,c.k==='bus'?5.6:4.2,{x:a.x,y:a.y+(c.k==='bus'?4:2.2),z:a.z,go:()=>this.borrow(c,a)});}
    for(const h of this.ctx.herds)for(const a of h.list){if(a.off)continue;const d=Math.hypot(a.x-p.x,a.z-p.z);if(d<5&&Math.abs((a.y||0)-p.y)<3)t(d+.6,3.6,{x:a.x,y:a.y+2.5*h.scale,z:a.z,go:()=>this.mount(h,a)});}
    for(const r of this.ctx.rides){r.o.getWorldPosition(V);const d=Math.hypot(V.x-p.x,V.z-p.z);if(d<r.r&&Math.abs(V.y-p.y)<r.r)t(d*.7,r.r,{x:V.x,y:V.y+(r.k==='steamer'||r.k==='tram'||r.k==='train'?4.4:2.8),z:V.z,go:()=>this.hop(r)});}
    return best;}
  borrow(c,a){const col=c.colors[a.c%c.colors.length],v=this.spawn(c.k==='bus'?'bus':'sedan',a.x,a.z,a.ry,col);v.y=a.y;v.from=a;a.off=1;a.ox=a.oz=0;v.vx=Math.sin(a.ry)*a.sp*(a.k??1)*.6;v.vz=Math.cos(a.ry)*a.sp*(a.k??1)*.6;this.enter(v);this.h.say('lend');}
  mount(h,a){a.off=1;const v=this.spawn('cow',a.x,a.z,a.ry,a.c,{scale:h.scale<1?.72:1,yak:a.c==='#2e2a28'||(this.map.id==='pokhara'&&a.y>120)});v.from=a;this.enter(v);this.h.sfx.honk('cow');}
  hop(r){const p=this.h.player;this.ride=r;p.mode='seat';p.wing.visible=false;p.pose('stand');p.group.rotation.set(0,0,0);p.veh=null;this.h.onEnter(r.k);}
  enter(v){const p=this.h.player;if(this.cur)return;this.cur=v;p.mode='seat';p.veh=v;p.wing.visible=false;p.pose(v.k.pose||'sit');p.group.visible=!!v.k.seat;p.camYaw=p.camYaw;this.dragT=1;v.t=0;if(v.k.helmet){this.hat=p.hatName;p.wear('helmet');}this.h.onEnter(v.name);}
  // leave: beside the vehicle on dry ground, with a splash, or under the wing when there is air below
  exit(bail){const p=this.h.player,v=this.cur,r=this.ride;p.group.visible=true;p.body.rotation.set(0,0,0);
    if(this.hat){p.wear(this.hat);this.hat=null;}
    if(this.zip){this.zip=null;p.mode='walk';this.h.onExit();return;}
    if(r){r.o.getWorldPosition(V);this.ride=null;p.mode='walk';p.pos.copy(V);p.vel.set(0,0,0);const g=this.gh(V.x,V.z,V.y);if(V.y-g>12){p.pos.y=V.y+1;p.toggleFly();}else if(r.out){for(let k=0;k<16;k++){const a=k*2.4,q=r.out+k*.4,x=V.x+Math.cos(a)*q,z=V.z+Math.sin(a)*q;if(this.free(x,z,V.y,1)){p.pos.set(x,this.gh(x,z,V.y)+.1,z);break;}}}this.h.onExit();return;}
    if(!v)return;this.cur=null;p.veh=null;p.mode='walk';const s=Math.sin(v.yaw),c=Math.cos(v.yaw),air=v.y-this.gh(v.x,v.z,v.y);
    p.yaw=v.yaw;p.vel.set(v.vx*.5,0,v.vz*.5);p.pos.set(v.x,v.y+1,v.z);
    if(air>6||bail){p.pos.y=v.y+2;p.mode='walk';p.toggleFly();}
    else{let ok=0;for(const o of [v.k.out,-v.k.out,v.k.out*1.6,-v.k.out*1.6]){const x=v.x+c*o,z=v.z-s*o;if(this.free(x,z,v.y,.5)){p.pos.set(x,this.gh(x,z,v.y+1)+.1,z);ok=1;break;}}
      if(!ok&&v.k.type==='boat'){for(let q=4;q<13&&!ok;q+=1.5)for(let a=0;a<12;a++){const x=v.x+Math.cos(a*.5236)*q,z=v.z+Math.sin(a*.5236)*q;if(this.free(x,z,2,.5)&&this.gh(x,z,3)>.2){p.pos.set(x,this.gh(x,z,3)+.1,z);ok=1;break;}}if(!ok)p.pos.set(v.x+c*2.6,.4,v.z-s*2.6);}}
    v.gas=0;if(v.k.ski){[v.x,v.z,v.yaw]=v.home;v.vx=v.vz=v.vy=0;v.y=this.gh(v.x,v.z,1e9);v.grounded=true;}this.h.onExit();}
  free(x,z,y,r){const g=this.gh(x,z,y+1);if(Math.abs(g-y)>2.4||g<.1)return false;return !this.ctx.col.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r);}

  /* ---------- the frame ---------- */
  update(dt,inp,env,t){
    const p=this.h.player,v=this.cur;this.flash=Math.max(0,this.flash-dt);this.shake*=Math.exp(-dt*6);this.dragT+=dt;
    if(this.ctx.trees)this.ctx.trees.update(dt);this.tr.update(dt,env);
    for(const q of this.list){const act=q===v;if(!act&&!q.g.visible&&Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>420)continue;const far=Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>520;q.g.visible=!far;if(far&&!act)continue;
      const I=act?inp:NONE;q.t+=dt;this[q.k.type](q,dt,I,env,act);this.place(q);this.look(q,dt,I,env,act);
      if(!act&&q.from&&q.t>70&&Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>160){q.from.off=0;if(q.k.animal){q.from.x=q.x;q.from.z=q.z;}this.remove(q);break;}}
    if(v){const st=v.k.seat;if(st){V.set(...st);if(v.k.animal)V.multiplyScalar(v.M.scale||1);V.applyQuaternion(v.g.quaternion);p.pos.set(v.x+V.x,v.y+V.y,v.z+V.z);p.group.position.copy(p.pos);p.group.quaternion.copy(v.g.quaternion);}else p.pos.set(v.x,v.y,v.z);
      p.yaw=v.yaw;p.vel.set(v.vx,v.vy,v.vz);p.speed=Math.hypot(v.vx,v.vz);
      if(this.dragT>1.3&&p.speed>1.5&&v.k.type!=='balloon')p.camYaw+=wrap(v.yaw+(v.sp<-1.5&&v.k.type==='ground'?Math.PI:0)-p.camYaw)*Math.min(1,dt*2.6);if(this.dragT>1.3)p.camPitch+=(.2-p.camPitch)*Math.min(1,dt*1.4);
      this.crowd(v,dt);}
    else if(this.ride){const r=this.ride;r.o.updateWorldMatrix(true,false);V.set(...r.seat).applyMatrix4(r.o.matrixWorld);const lx=this.lp;p.speed=lx?Math.min(60,V.distanceTo(lx)/Math.max(dt,1e-3)):0;(this.lp??=new THREE.Vector3()).copy(V);p.pos.copy(V);p.group.position.copy(V);r.o.getWorldQuaternion(p.group.quaternion);F.set(0,0,1).applyQuaternion(p.group.quaternion);p.yaw=Math.atan2(F.x,F.z);}
    else if(this.zip)this.slide(dt,env);
    // headlights
    const on=v&&env.night>.25&&v.k.type!=='balloon'&&!v.k.animal&&!v.k.ski;this.beam.intensity+=((on?160*env.night:0)-this.beam.intensity)*Math.min(1,dt*4);
    if(v){F.set(0,0,1).applyQuaternion(v.g.quaternion);this.beam.position.set(v.x+F.x*1.6,v.y+1.1,v.z+F.z*1.6);this.beam.target.position.set(v.x+F.x*20,v.y+(v.k.type==='heli'?-12:.2)+F.y*14,v.z+F.z*20);}
  }
  look(v,dt,I,env,act){const M=v.M;for(const w of M.w||[]){v.spin=0;w.sp.rotation.x+=v.sp*dt/w.r;if(w.front)w.st.rotation.y=-v.steer*.55;}if(M.fork)M.fork.rotation.y=-v.steer*.35;
    const e=act?Math.max(env.night,0)*2.6:0;for(let i=0;i<(M.l||[]).length;i++)M.l[i].emissiveIntensity=(i%2===1&&act&&I.y<0&&v.sp>1?2.4:0)+e*(i%2?.7:1);
    if(M.legs){const s=Math.min(1,Math.abs(v.sp)/3),q=v.t*(3+Math.abs(v.sp)*1.5);M.legs.forEach((l,i)=>{l.rotation.x=Math.sin(q+(i===0||i===3?0:Math.PI))*.55*s;});v.b.position.y=Math.abs(Math.sin(q))*.1*s;M.head.rotation.x=Math.sin(q*.5)*.06+(act?0:.25);M.tl.rotation.z=Math.sin(v.t*2.2)*.4;}}

  ground(v,dt,I,env,act){
    const K=v.k,s=Math.sin(v.yaw),c=Math.cos(v.yaw),snow=this.h.snow(v.y,v.x,v.z),wet=this.h.wet(),road=this.ctx.surf?this.ctx.surf(v.x,v.z):0;v.onRoad=road===2;
    let f=v.vx*s+v.vz*c,l=v.vx*c-v.vz*s;const hb=act&&I.jump&&!K.hop;
    // wheels
    const wb=K.wb,tw=K.tw,yy=v.y+.5,hf=this.gh(v.x+s*wb,v.z+c*wb,yy),hr=this.gh(v.x-s*wb,v.z-c*wb,yy),hl=this.gh(v.x+c*tw,v.z-s*tw,yy),hx=this.gh(v.x-c*tw,v.z+s*tw,yy);
    let g=(hf+hr+hl+hx)/4;const slope=Math.atan2(hf-hr,2*wb),side=Math.atan2(hl-hx,2*tw);const water=g<-1.05&&v.y<.3;
    let grip=(road===2?1:K.rough?.86:.62)*(1-.3*wet)*(K.ski?1:1-.62*snow*(K.rough?.5:1));
    if(v.grounded){
      const top=K.max*(road===2||K.ski?1:mix(.52,1,K.rough||0))*(1-snow*(K.ski?0:.22));let a=0;v.load=Math.abs(I.y);
      if(K.ski){a=-9.81*Math.sin(slope)*1.05;const w=snow>.35?1:.1;a-=Math.sign(f)*(w>.5?.35:5.5)+f*Math.abs(f)*(I.y>0?.0042:.0075)/1;if(I.y<0)a-=Math.sign(f)*Math.min(9,Math.abs(f)*2.2);if(I.y>0&&Math.abs(f)<4)a+=4.4;if(act&&Math.abs(f)<3.5&&Math.hypot(slope,side)>.05){const gx=meshH(this.map,v.x+3,v.z)-meshH(this.map,v.x-3,v.z),gz=meshH(this.map,v.x,v.z+3)-meshH(this.map,v.x,v.z-3);v.yaw+=Math.max(-1,Math.min(1,wrap(Math.atan2(-gx,-gz)-v.yaw)))*dt*1.7*(1-Math.min(1,Math.abs(I.x)));}l*=Math.exp(-dt*1.5);f-=Math.abs(v.steer)*Math.abs(f)*.12*dt;}
      else{
        if(I.y>0)a=f<-.5?22:K.acc*I.y*Math.max(0,1-Math.pow(Math.max(0,f)/top,2))*Math.min(1,.45+grip*.65);else if(I.y<0)a=f>.8?-24*Math.min(1,.35+grip)*-I.y:K.acc*.55*I.y*Math.max(0,1-Math.abs(f)/(K.max*.3));
        else a=-Math.sign(f)*Math.min(Math.abs(f)/Math.max(dt,.001),1.6+Math.abs(f)*.09);
        a-=9.81*Math.sin(slope)*(act?.62:(Math.abs(f)<.6?0:.6));if(f>top)a-=(f-top)*1.6;if(hb)a-=Math.sign(f)*Math.min(9,Math.abs(f)*3);if(!act&&Math.abs(f)<.4&&I.y===0){f=0;a=0;}}
      f+=a*dt;
      const want=I.x*(1-.35*ss(10,40,Math.abs(f)));v.steer+=(want-v.steer)*Math.min(1,dt*(K.ski?3.4:5.5));
      const rate=K.turn*v.steer*Math.min(1,Math.abs(f)/(K.two||K.animal?2.6:5.5))*Math.sign(f)/(1+Math.abs(f)*(K.ski?.028:.03))*(hb?1.55:1);v.yaw-=rate*dt;
      // tyres pull sideways motion back in line; the handbrake, snow and rain let it slide
      l+=rate*0;const G=K.grip*grip*(hb?.2:1);const s2=Math.sin(v.yaw),c2=Math.cos(v.yaw),wx=v.vx+(f-(v.vx*s+v.vz*c))*s,wz=v.vz+(f-(v.vx*s+v.vz*c))*c;let f2=wx*s2+wz*c2,l2=wx*c2-wz*s2;if(K.ski)l2*=Math.exp(-dt*1.5);
      const lost=Math.abs(l2)*(1-Math.exp(-G*dt));l2*=Math.exp(-G*dt);f2+=Math.sign(f2)*lost*.25;v.slip=v.slip*.8+.2*Math.abs(l2)*.35;f=f2;l=l2;v.vx=s2*f2+c2*l2;v.vz=c2*f2-s2*l2;
      if(K.hop&&act&&I.jump&&!v.hop){v.vy=K.hop;v.grounded=false;v.hop=1;}
    }else{v.load=Math.abs(I.y)*.6;v.yaw-=I.x*dt*(K.ski?2.2:.9);v.slip=0;}
    if(!I.jump)v.hop=0;v.sp=f;v.rpm+=((Math.min(1.15,(Math.abs(f)%(K.max/3.2))/(K.max/3.2)*.7+Math.abs(f)/K.max*.5+v.load*.12))-v.rpm)*Math.min(1,dt*7);
    if(water){const e=Math.exp(-dt*2.4);v.vx*=e;v.vz*=e;v.wet+=dt;g=-.75;if(act&&v.wet>1.5&&v.wet-dt<=1.5){this.h.sfx.splash();}if(act&&v.wet>2.4){v.wet=0;this.exit();if(!v.k.animal){[v.x,v.z,v.yaw]=v.home;v.y=this.gh(v.x,v.z,1e9);v.vx=v.vz=v.vy=0;}return;}}else v.wet=0;
    // move, then follow the ground or fly off it
    v.x+=v.vx*dt;v.z+=v.vz*dt;this.hit(v,act);
    const R=this.map.bound,rr=Math.hypot(v.x,v.z);if(rr>R){v.x*=R/rr;v.z*=R/rr;v.vx*=.5;v.vz*=.5;}
    const moon=this.h.player.moon?.18:1;v.vy-=24*moon*dt;const ny=v.y+v.vy*dt;let g2=water?-.75:(this.gh(v.x+Math.sin(v.yaw)*wb,v.z+Math.cos(v.yaw)*wb,yy)+this.gh(v.x-Math.sin(v.yaw)*wb,v.z-Math.cos(v.yaw)*wb,yy)+this.gh(v.x,v.z,yy)*2)/4;
    if(ny<=g2+.02){const hard=-(v.vy)-Math.max(0,-(g2-v.y)/Math.max(dt,.004));if(!v.grounded&&v.air>.25&&act){this.h.land(v,Math.min(14,-v.vy),v.air);this.shake=Math.min(.6,-v.vy*.03);}
      const climb=(g2-v.y)/Math.max(dt,.004);v.y=v.y+(g2-v.y)*Math.min(1,dt*30);v.vy=Math.max(-8,Math.min(K.ski||K.two?15:12,Math.min(climb,Math.abs(v.sp)*.75)))*.94;v.grounded=true;v.air=0;void hard;}
    else{const gap=ny-g2;if(v.grounded&&gap<.16&&v.vy<1.5){v.y=g2+gap*.4;}else{v.y=ny;v.grounded=false;v.air=(v.air||0)+dt;}}
    const k=v.grounded?Math.min(1,dt*13):Math.min(1,dt*1.2);v.pitch+=((v.grounded?slope:Math.atan2(v.vy,Math.max(6,Math.abs(f)))*.6)-v.pitch)*k;v.roll+=((v.grounded?side*(K.two||K.ski?.3:1):0)-v.roll)*k;
    const ln=K.two||K.ski?v.steer*Math.min(1,Math.abs(f)/14)*(K.ski?.62:.72):K.animal?0:-v.steer*Math.min(1,Math.abs(f)/22)*.07;v.lean+=(ln-v.lean)*Math.min(1,dt*7);
    // marks and dust
    if(v.grounded&&Math.abs(f)>1.5&&(act||v.slip>.3)){const px=Math.cos(v.yaw),pz=-Math.sin(v.yaw),bx=v.x-Math.sin(v.yaw)*wb,bz=v.z-Math.cos(v.yaw)*wb;v.mk=(v.mk||0)+Math.abs(f)*dt;
      if(v.mk>.55){v.mk=0;const hw=K.ski?.07:K.two?.07:.13,sn=snow>.3&&road!==2,skid=v.slip>.32,show=sn?[.62,.69,.8,.75]:road===2?(skid&&!K.animal?[.08,.08,.09,.42]:null):K.animal?null:[.33,.25,.17,.3];
        for(const sd of K.two?[0]:[-1,1]){const x=bx+px*tw*sd,z=bz+pz*tw*sd;if(show)this.tr.mark(sd,x,this.gh(x,z,v.y+.6),z,px*hw,pz*hw,...show,sn?90:45);else this.tr.lift_(sd);}}
      const P=this.h.puffs,q=Math.abs(f)*(K.ski?.08+Math.abs(v.steer)*.16:road===2?(v.slip>.4?.03:0):.022+v.slip*.03);if(Math.random()<q*dt*60){const sd=K.ski?(v.steer>0?-1:1):Math.random()<.5?-1:1,x=bx+px*tw*sd,z=bz+pz*tw*sd,sn=snow>.3&&road!==2;
        const C=sn?[.93,.96,1]:road===2?[.8,.8,.82]:wet>.4?[.45,.38,.3]:this.map.id==='pokhara'?[.78,.62,.45]:[.72,.68,.5];P.add(x,v.y+.15,z,-v.vx*.05+px*sd*(K.ski?3:1)+(Math.random()-.5),1.2+Math.random()*(K.ski?3.4:1.3),-v.vz*.05+pz*sd*(K.ski?3:1)+(Math.random()-.5),.7+Math.random()*.6,K.ski?.17:sn?.26:.5,...C,sn?(K.ski?.38:.3):.36,sn?(K.ski?.5:.9):1.6,1.6,K.ski?6:1);}
    }else if(!v.grounded)for(const sd of [-1,0,1])this.tr.lift_(sd);
  }
  // walls, trees, other cars
  hit(v,act){const K=v.k,sp=Math.hypot(v.vx,v.vz),bounce=(cx,cz,rr,e)=>{const dx=v.x-cx,dz=v.z-cz,d=Math.hypot(dx,dz);if(d>=rr||d<1e-4)return 0;const nx=dx/d,nz=dz/d,vn=v.vx*nx+v.vz*nz;v.x=cx+nx*rr;v.z=cz+nz*rr;if(vn<0){v.vx-=(1+e)*vn*nx;v.vz-=(1+e)*vn*nz;return -vn;}return 0;};
    const V=this.h.player.vox;if(V&&V.any&&sp>.2){const s=Math.sign(v.sp||1),fx=Math.sin(v.yaw)*s,fz=Math.cos(v.yaw)*s;for(const l of [-.6,0,.6]){const X=v.x+fx*(K.wb+.8)+fz*l,Z=v.z+fz*(K.wb+.8)-fx*l,a=Math.floor(X),b=Math.floor(Z);if(V.edited(a,b)&&V.blocks(X,v.y+1.05,Z)){const p=Math.abs(v.vx*fx+v.vz*fz);v.x-=fx*.35;v.z-=fz*.35;v.vx=-fx*p*.3;v.vz=-fz*p*.3;if(p>2&&act){this.h.sfx.thud(p);this.shake=Math.min(.6,p*.03);}break;}}}
    if(this.ctx.hall){const q=this.ctx.hall.push(v,K.r);if(q)bounce(q[0],q[1],K.r+.2,.3);}
    const y=v.y;for(const [cx,cz,cr] of this.ctx.col){if(Math.abs(v.x-cx)>cr+3||Math.abs(v.z-cz)>cr+3)continue;const p=bounce(cx,cz,cr*.84+K.r*.8,.35);if(p>2&&act){this.h.sfx.thud(p);this.shake=Math.min(.8,p*.04);for(let i=0;i<Math.min(9,p);i++)this.h.puffs.add(v.x+(cx-v.x)*.3,y+.7,v.z+(cz-v.z)*.3,(Math.random()-.5)*6,Math.random()*4,(Math.random()-.5)*6,.4,.12,1,.8,.4,2,0,1,9);}}
    if(this.ctx.trees&&sp>.5)this.ctx.trees.near(v.x,v.z,K.r+.35,r=>{if(r.h>v.y+2.5||r.h<v.y-3)return;if(sp>6.5&&!K.two&&!K.ski&&!K.animal||(K.max>30&&sp>16)){this.ctx.trees.fell(r,v.vx,v.vz);v.vx*=.8;v.vz*=.8;if(act){this.h.sfx.crack();this.shake=.35;for(let i=0;i<14;i++)this.h.puffs.add(r.x+(Math.random()-.5)*2,r.h+2+Math.random()*3,r.z+(Math.random()-.5)*2,(Math.random()-.5)*5+v.vx*.2,Math.random()*3,(Math.random()-.5)*5+v.vz*.2,1.2,.28,.45,.62,.3,.95,0,2,5);this.h.tree&&this.h.tree();}}
      else{const p=bounce(r.x,r.z,K.r*.7+.35,.3);if(p>2&&act){this.h.sfx.thud(p);this.shake=.3;}}});
    for(const c of this.ctx.cars)for(const a of c.list){if(a.off||a.x===undefined||Math.abs(a.x-v.x)>8||Math.abs(a.z-v.z)>8||Math.abs(a.y-v.y)>3)continue;for(const o of c.k==='bus'?[-2.6,0,2.6]:[-.9,.9]){const cx=a.x+Math.sin(a.ry)*o,cz=a.z+Math.cos(a.ry)*o,vx=v.vx,vz=v.vz,p=bounce(cx,cz,K.r+(c.k==='bus'?1.4:1.05),.45);if(p>.5){a.ox=(a.ox||0)+vx*.14;a.oz=(a.oz||0)+vz*.14;a.hold=1;if(p>2&&act){this.h.sfx.thud(p);this.shake=Math.min(.6,p*.04);this.h.sfx.honk(c.k==='bus'?'bus_'+this.map.id:'car',.7);}}}}
    for(const q of this.list){if(q===v||q.k.type!==K.type&&q.k.type!=='ground'||Math.abs(q.y-v.y)>3)continue;const vx=v.vx,vz=v.vz,p=bounce(q.x,q.z,K.r+q.k.r,.4);if(p>.5&&act){q.vx+=vx*.5;q.vz+=vz*.5;if(p>2)this.h.sfx.thud(p);}}
  }
  // people see it coming and jump aside; nobody ever gets run over
  crowd(v,dt){const L=this.ctx.people;if(!L||v.k.type!=='ground')return;const sp=Math.hypot(v.vx,v.vz),nx=sp>.5?v.vx/sp:Math.sin(v.yaw),nz=sp>.5?v.vz/sp:Math.cos(v.yaw);
    for(const w of L){if(w.x===undefined)continue;const dx=w.x-v.x,dz=w.z-v.z;if(Math.abs(dx)>16||Math.abs(dz)>16||Math.abs(w.y-v.y)>3)continue;const a=dx*nx+dz*nz,l=dx*nz-dz*nx,sg=l>=0?1:-1,R=v.k.r+1.1;
      if(sp>3&&a>-1&&a<sp*.55+2&&Math.abs(l)<R+1.2){const k=(R+2.4-Math.abs(l))*sg*Math.min(1,dt*9);w.ox=(w.ox||0)+nz*k;w.oz=(w.oz||0)-nx*k;if(!(w.hop>0)&&!(w.jt>v.t)){w.hop=.45;w.jt=v.t+3;w.hold=1.2;w.face=Math.atan2(-dx,-dz);this.h.dodge(w,Math.hypot(dx,dz));}}
      const d=Math.hypot(dx,dz);if(d<R&&d>.01){w.ox=(w.ox||0)+dx/d*(R-d);w.oz=(w.oz||0)+dz/d*(R-d);}}}

  boat(v,dt,I,env,act){const s=Math.sin(v.yaw),c=Math.cos(v.yaw);let f=v.vx*s+v.vz*c,l=v.vx*c-v.vz*s;const K=v.k;v.load=Math.abs(I.y);
    f+=(I.y>0?K.acc*I.y*(1-Math.max(0,f)/K.max):I.y<0?(f>1?-9:-4):0)*dt;f-=f*(I.y>0?.02:.42)*dt;l*=Math.exp(-dt*1.5);v.steer+=(I.x-v.steer)*Math.min(1,dt*3);v.yaw-=K.turn*v.steer*Math.min(1,Math.abs(f)/6)*Math.sign(f)/(1+Math.abs(f)*.018)*dt;
    const s2=Math.sin(v.yaw),c2=Math.cos(v.yaw),wx=s*f+c*l,wz=c*f-s*l;v.vx=wx+(act?0:WIND.x*WIND.speed*.0);v.vz=wz;const ox=v.x,oz=v.z;v.x+=v.vx*dt;v.z+=v.vz*dt;
    const wet=(x,z)=>meshH(this.map,x,z)<-.55;if(!wet(v.x+s2*2.4*Math.sign(f||1),v.z+c2*2.4*Math.sign(f||1))||!wet(v.x,v.z)){v.x=ox;v.z=oz;if(Math.abs(f)>4&&act){this.h.sfx.thud(Math.abs(f)*.5);this.shake=.3;}v.vx*=-.3;v.vz*=-.3;}
    for(const p of this.ctx.piers||[]){const d=Math.hypot(v.x-p[0],v.z-p[1]);if(d<p[2]+1.4){v.x=p[0]+(v.x-p[0])/d*(p[2]+1.4);v.z=p[1]+(v.z-p[1])/d*(p[2]+1.4);v.vx*=.5;v.vz*=.5;}}
    v.sp=v.vx*s2+v.vz*c2;v.slip=0;v.grounded=true;v.rpm+=(Math.min(1.1,Math.abs(v.sp)/K.max*.8+v.load*.3)-v.rpm)*Math.min(1,dt*3);const q=Math.abs(v.sp)/K.max,A=.05+WIND.speed*.02;
    v.y=.12+Math.sin(v.t*1.7+v.x*.09)*A+q*.28;v.pitch+=(q*.16*Math.sign(v.sp)+Math.sin(v.t*2.1)*.02*(1+q*2)-v.pitch)*Math.min(1,dt*4);v.lean+=(v.steer*q*.42-v.lean)*Math.min(1,dt*4);v.roll=Math.sin(v.t*1.3)*.03;
    if(Math.abs(v.sp)>2){const P=this.h.puffs;v.mk=(v.mk||0)+Math.abs(v.sp)*dt;if(v.mk>.8){v.mk=0;for(const sd of [-1,1]){const w=.24+q*.26,o=.72+w;this.tr.mark('w'+sd+v.home[0],v.x-s2*1.7+c2*sd*o,.17,v.z-c2*1.7-s2*sd*o,c2*w,-s2*w,.95,.98,1,sd>0?.26+q*.12:0,6.5,sd>0?0:.26+q*.12);}}
      if(Math.random()<q*dt*55){const sd=Math.random()<.5?-1:1;P.add(v.x+s2*1.6+c2*sd*1.1,.3,v.z+c2*1.6-s2*sd*1.1,c2*sd*(2+q*4)+v.vx*.35,1.4+q*2.6*Math.random(),-s2*sd*(2+q*4)+v.vz*.35,1,.26,.94,.98,1,.42,.9,1,8);if(Math.random()<q*dt*30)P.add(v.x-s2*2.9+(Math.random()-.5)*.8,.2,v.z-c2*2.9+(Math.random()-.5)*.8,(Math.random()-.5)*1.5,.5+q*2*Math.random(),(Math.random()-.5)*1.5,1.3,.4,.94,.98,1,.34,1.3,1.4,3);}}
  }
  heli(v,dt,I,env,act){const K=v.k,M=v.M;v.sp0=(v.sp0||0)+((act?1:0)-(v.sp0||0))*Math.min(1,dt*(act?.75:.35));const p=v.sp0,g=this.gh(v.x,v.z,v.y+1),agl=v.y-Math.max(g,g<-.5?0:g),up=act?(I.jump?1:0)-(I.run?1:0):-.6,fly=p>.7;
    v.steer+=(I.x-v.steer)*Math.min(1,dt*3);if(fly){v.yaw-=v.steer*1.25*dt;const s=Math.sin(v.yaw),c=Math.cos(v.yaw),low=ss(0,3,agl),fx=s*I.y*K.max*low,fz=c*I.y*K.max*low;const e=Math.min(1,dt*.75);v.vx+=(fx+WIND.x*WIND.speed*.35*low-v.vx)*e;v.vz+=(fz+WIND.z*WIND.speed*.35*low-v.vz)*e;v.vy+=(up*11-v.vy)*Math.min(1,dt*1.6);}
    else{v.vy+=(agl>.05?-6-v.vy:0)*Math.min(1,dt);v.vx*=Math.exp(-dt*2);v.vz*=Math.exp(-dt*2);}
    v.x+=v.vx*dt;v.z+=v.vz*dt;v.y+=v.vy*dt;const R=this.map.bound,rr=Math.hypot(v.x,v.z);if(rr>R){v.x*=R/rr;v.z*=R/rr;}if(v.y>520){v.y=520;v.vy=Math.min(0,v.vy);}
    let g2=this.gh(v.x,v.z,v.y+1);if(g2<-.5)g2=.1;if(v.y<=g2){if(v.vy<-5&&act){this.shake=.4;this.h.sfx.thud(-v.vy);}v.y=g2;v.vy=Math.max(0,v.vy);if(!fly||up<=0){v.vx*=Math.exp(-dt*5);v.vz*=Math.exp(-dt*5);}}
    if(v.y<g2+16)for(const [cx,cz,cr] of this.ctx.col){const dx=v.x-cx,dz=v.z-cz;if(Math.abs(dx)>cr+2||Math.abs(dz)>cr+2)continue;const d=Math.hypot(dx,dz);if(d<cr+1.2&&d>.01&&v.y<g2+Math.min(14,cr*1.6+4)){v.x=cx+dx/d*(cr+1.2);v.z=cz+dz/d*(cr+1.2);v.vx*=.6;v.vz*=.6;}}
    const s=Math.sin(v.yaw),c=Math.cos(v.yaw),f=v.vx*s+v.vz*c,l=v.vx*c-v.vz*s;v.sp=f;v.pitch+=((fly?-f/K.max*.32:0)-v.pitch)*Math.min(1,dt*2.4);v.lean+=((fly?v.steer*.3*Math.min(1,.3+Math.abs(f)/20)-l*.01:0)-v.lean)*Math.min(1,dt*2.4);v.grounded=agl<.1;v.load=p*(.6+.4*Math.max(0,up));v.rpm=p*1.1;v.snd=p>.03;v.slip=0;
    M.rotor.rotation.y+=dt*p*28;M.tail.rotation.x+=dt*p*42;M.disc.material.opacity=ss(.4,1,p)*.22;
    if(act&&agl<14&&p>.6&&Math.random()<dt*46){const a=Math.random()*6.28,q=3+Math.random()*2,wt=this.gh(v.x,v.z,v.y+1)<-.5,sn=this.h.snow(v.y)>.3,C=wt?[.9,.96,1]:sn?[.95,.97,1]:[.76,.68,.52];this.h.puffs.add(v.x+Math.cos(a)*q,Math.max(g2,wt?.1:g2)+.3,v.z+Math.sin(a)*q,Math.cos(a)*8,.7,Math.sin(a)*8,1,.7,...C,.35*(1-agl/14),2,1.4,0);}
  }
  balloon(v,dt,I,env,act){const g=Math.max(this.gh(v.x,v.z,v.y+1),0),agl=v.y-g;v.heat??=0;v.heat+=((act&&I.jump?1:act&&I.run?-.5:0)-v.heat)*Math.min(1,dt*.7);const lift=v.heat*4.6-(act?.35:1.4)+(act?this.h.lift(v.x,v.y,v.z)*.3:0);v.vy+=(lift-v.vy)*Math.min(1,dt*.45);
    const hi=ss(2,60,agl),wk=.25+.9*ss(10,260,agl),turn=ss(20,260,agl)*1.1,wx=WIND.x*Math.cos(turn)-WIND.z*Math.sin(turn),wz=WIND.x*Math.sin(turn)+WIND.z*Math.cos(turn); // wind veers with height, so height is how you steer
    const cy=this.h.player.camYaw,nx=Math.sin(cy)*I.y-Math.cos(cy)*I.x,nz=Math.cos(cy)*I.y+Math.sin(cy)*I.x,tx=agl>.4?wx*WIND.speed*wk*1.5+nx*3.4*hi:0,tz=agl>.4?wz*WIND.speed*wk*1.5+nz*3.4*hi:0;v.vx+=(tx-v.vx)*Math.min(1,dt*.5);v.vz+=(tz-v.vz)*Math.min(1,dt*.5);
    v.x+=v.vx*dt;v.z+=v.vz*dt;v.y+=v.vy*dt;const R=this.map.bound,rr=Math.hypot(v.x,v.z);if(rr>R){v.x*=R/rr;v.z*=R/rr;}const g2=Math.max(this.gh(v.x,v.z,v.y+1),0);if(v.y<g2){if(v.vy<-3)this.shake=.25;v.y=g2;v.vy=Math.max(0,v.vy);}if(v.y>560)v.vy=Math.min(0,v.vy);
    v.sp=Math.hypot(v.vx,v.vz);v.roll=Math.sin(v.t*.8)*.02;v.pitch=Math.cos(v.t*.6)*.02;const burn=act&&I.jump;v.M.flame.visible=burn;if(burn)v.M.flame.scale.set(1,.8+Math.random()*.5,1);const gl=(burn?1:.12*(act?1:.6))*(.12+env.night*.75);v.M.env.emissiveIntensity+=(gl-v.M.env.emissiveIntensity)*Math.min(1,dt*6);v.grounded=agl<.1;v.slip=0;}

  /* ---------- ziplines ---------- */
  grab(z){const p=this.h.player;this.zip={z,s:.4,v:1};p.mode='seat';p.veh=null;p.wing.visible=false;p.pose('hang');this.h.onEnter('zip');}
  slide(dt,env){const p=this.h.player,Z=this.zip,{a,b,L,sag}=Z.z,u=Z.s/L,dy=(b.y-a.y)/L-sag*4*(1-2*u)/L*1;Z.v+=(-9.81*dy/Math.hypot(1,dy)-.0052*Z.v*Z.v-.12)*dt;Z.v=Math.max(3,Z.v);if(u>.93)Z.v+=(5-Z.v)*Math.min(1,dt*3);Z.s+=Z.v*dt;const w=Math.min(1,Z.s/L);
    V.lerpVectors(a,b,w);V.y-=sag*4*w*(1-w)+2.35;p.pos.copy(V);p.yaw=Math.atan2(b.x-a.x,b.z-a.z);p.speed=Z.v;p.group.position.copy(V);p.group.rotation.set(Math.sin(env.t*2)*.05+.12,p.yaw,Math.sin(env.t*1.3)*.08,'YXZ');if(this.dragT>1.3)p.camYaw+=wrap(p.yaw-p.camYaw)*Math.min(1,dt*3);
    this.h.sfx.on&&Math.random()<0;if(w>=.995){const g=this.gh(V.x,V.z,V.y+2);this.zip=null;p.mode='walk';p.pos.set(V.x+Math.sin(p.yaw)*2,Math.max(g,V.y),V.z+Math.cos(p.yaw)*2);p.vel.set(0,0,0);this.h.onExit();this.h.zipped&&this.h.zipped();}}

  /* ---------- camera ---------- */
  camera(cam,dt,env){const p=this.h.player,v=this.cur;let D,H,tx=p.pos.x,ty=p.pos.y+1.5,tz=p.pos.z;
    if(v){[D,H]=v.k.cam;if(this.camMode===1)D*=1.75;tx=v.x;tz=v.z;ty=v.y+(v.k.type==='balloon'?6:v.name==='bus'?2.6:1.5);}else if(this.ride){D=this.ride.k==='plane'?24:this.ride.k==='steamer'?28:18;H=5;}else{D=9;H=2.5;}
    if(v&&this.camMode===2&&v.k.type!=='balloon'){ // bonnet
      F.set(0,0,1).applyQuaternion(v.g.quaternion);const o=v.name==='bus'?[2.5,3.4]:v.k.type==='heli'?[2.3,2.4]:v.k.two||v.k.animal||v.k.ski?[1.75+(v.k.animal?.75:0),.5]:[1.42,.25];cam.position.set(v.x+F.x*o[1],v.y+o[0],v.z+F.z*o[1]);const off=wrap(p.camYaw-v.yaw);V.copy(F).applyAxisAngle(UP.set(0,1,0),off);cam.lookAt(cam.position.x+V.x*10,cam.position.y+V.y*10-.6,cam.position.z+V.z*10);
    }else{const pt=p.camPitch*.95,cx=Math.cos(pt);V.set(tx-Math.sin(p.camYaw)*cx*D,ty+Math.sin(pt)*D+H*.35,tz-Math.cos(p.camYaw)*cx*D);const g=Math.max(meshH(this.map,V.x,V.z),-.4)+1.1;if(V.y<g)V.y=g;const lag=this.ride?4:v&&v.k.type==='balloon'?2.6:9;
      if(this.fresh){this.fresh=Math.max(0,this.fresh-dt*1.6);}const e=1-Math.exp(-dt*lag*(1-(this.fresh||0)*.85));cam.position.x+=(V.x-cam.position.x)*e+p.vel.x*dt*(v?1-e:0);cam.position.y+=(V.y-cam.position.y)*Math.min(1,e*.8);cam.position.z+=(V.z-cam.position.z)*e+p.vel.z*dt*(v?1-e:0);
      if(this.shake>.01){cam.position.x+=(Math.random()-.5)*this.shake;cam.position.y+=(Math.random()-.5)*this.shake;}cam.lookAt(tx,ty+D*.055,tz);}
  }
}
const NONE={x:0,y:0,run:false,jump:false};

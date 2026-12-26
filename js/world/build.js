import * as THREE from 'three';
import {Voxels,BL,ID,PALETTE} from './voxel.js?v=19';
import {rbox,meshH} from './common.js?v=19';
// The hands: looking through one's own eyes, digging, placing, choosing blocks, and house plans that put themselves together.
const S=[0,1,0,-1],COS=[1,0,-1,0];
/* ---------- plans: b(x,y,z,block,turn); the front door faces z = 0, the person ---------- */
export const PLANS=[
  {id:'chalet',w:9,d:9,make(b,I){const W=9,D=9;for(let x=0;x<W;x++)for(let z=0;z<D;z++)b(x,0,z,I.plank);for(let x=1;x<8;x++)b(x,0,-1,I.plank);for(let x=3;x<6;x++)b(x,0,-2,I.slab,0);
    for(let y=1;y<4;y++)for(let x=0;x<W;x++)for(let z=0;z<D;z++){const e=x===0||x===W-1,f=z===0||z===D-1;if(!e&&!f)continue;let q=e&&f?I.log:y===1?I.cobble:I.plaster;if(z===0&&x===4&&y<3)continue;if(y===2&&(f&&(x===2||x===6)||e&&(z===2||z===3||z===5||z===6)))q=I.glass;b(x,y,z,q);}
    b(4,1,0,I.door,0);for(let x=0;x<W;x++)for(const z of [0,D-1])b(x,4,z,I.log);for(let i=1;i<4;i++)for(const z of [0,D-1])for(let x=i+1;x<=7-i;x++)b(x,4+i,z,i===1&&x>2&&x<6?I.glass:I.dark);
    for(let i=-1;i<4;i++)for(let z=-1;z<=D;z++){b(i,4+i,z,I.slate,1);b(8-i,4+i,z,I.slate,3);}for(let z=-1;z<=D;z++)b(4,8,z,I.dark);
    for(let x=1;x<8;x++)b(x,4,4,I.log);b(4,3,4,I.lantern);for(let y=1;y<10;y++)b(7,y,7,y===1?I.hearth:I.cobble,3);b(1,1,6,I.bed,0);b(1,1,1,I.shelf);b(1,2,1,I.shelf);b(1,1,2,I.shelf);b(5,1,3,I.table);b(6,1,3,I.chair,1);b(5,1,2,I.chair,2);for(let x=3;x<6;x++)for(let z=5;z<8;z++)b(x,1,z,I.rug);b(7,1,1,I.plant);b(1,1,-1,I.fence);b(2,1,-1,I.fence);b(6,1,-1,I.fence);b(7,1,-1,I.fence);b(2,2,-1,I.lantern);b(6,2,-1,I.lantern);}},
  {id:'nepal',w:9,d:7,make(b,I){const W=9,D=7;for(let x=-1;x<=W;x++)for(let z=-1;z<=D;z++)b(x,0,z,x<0||z<0||x===W||z===D?I.cobble:I.brick);
    for(let y=1;y<8;y++)for(let x=0;x<W;x++)for(let z=0;z<D;z++){const e=x===0||x===W-1,f=z===0||z===D-1;if(!e&&!f)continue;if(y===4)continue;let q=y<4?(e&&f?I.dark:I.brick):(e&&f?I.dark:I.ochre);if(z===0&&x===4&&y<3)continue;const m=y===2||y===6;if(m&&(f&&(x===2||x===6)||e&&(z===2||z===4)))q=I.glass;if(m&&f&&(x===1||x===3||x===5||x===7))q=I.dark;if(y===6&&z===0&&x===4)q=I.glass;b(x,y,z,q);}
    b(4,1,0,I.door,0);for(let x=-1;x<=W;x++)for(let z=-1;z<=D;z++)if(!(x===7&&z===5))b(x,4,z,I.dark);for(let y=1;y<6;y++)b(7,y,5,I.ladder,0);
    for(let l=0;l<4;l++){const a=-1+l,c=W-l,s=-1+l,e=D-l;for(let x=a;x<=c;x++)for(let z=s;z<=e;z++){const L=x===a,R=x===c,Fr=z===s,Ba=z===e;if(!(L||R||Fr||Ba))continue;if((L||R)&&(Fr||Ba)){b(x,8+l,z,I.tile,Fr?0:2);continue;}b(x,8+l,z,I.tile,Fr?0:Ba?2:L?1:3);}}for(let x=3;x<6;x++)b(x,11,3,I.dark);b(4,12,3,I.gold);
    b(1,1,4,I.table);b(2,1,4,I.chair,1);b(1,1,3,I.chair,2);b(1,1,1,I.hearth,1);b(6,1,1,I.shelf);b(7,1,1,I.shelf);b(3,3,3,I.lantern);b(1,5,3,I.bed,0);b(3,5,4,I.rug);b(4,5,4,I.rug);b(3,5,3,I.rug);b(4,5,3,I.rug);b(5,5,1,I.plant);b(4,7,3,I.lantern);b(2,1,-1,I.plant);b(6,1,-1,I.plant);b(3,3,-1,I.lantern);b(5,3,-1,I.lantern);}},
  {id:'modern',w:11,d:9,make(b,I){const W=11,D=9;for(let x=0;x<W;x++)for(let z=0;z<D;z++)b(x,0,z,I.concrete);for(let x=0;x<W;x++)for(let z=-3;z<0;z++)b(x,0,z,I.plank);
    for(let y=1;y<4;y++)for(let x=0;x<W;x++)for(let z=0;z<D;z++){const e=x===0||x===W-1,f=z===0||z===D-1;if(!e&&!f)continue;if(z===0&&x===5&&y<3)continue;let q=z===0?(x===0||x===W-1?I.concrete:I.glass):e?(z>2&&z<6&&x===0?I.glass:I.concrete):x>3&&x<7?I.dark:I.concrete;b(x,y,z,q);}
    b(5,1,0,I.door,0);for(let x=-1;x<=W;x++)for(let z=-2;z<=D;z++)if(!(x===9&&z===7))b(x,4,z,x===-1||x===W||z===-2||z===D?I.concrete:I.concrete);for(let y=1;y<6;y++)b(9,y,7,I.ladder,0);for(let x=-1;x<=W;x++)for(const z of [-2,D])b(x,5,z,I.fence,0);for(let z=-1;z<D;z++)for(const x of [-1,W])b(x,5,z,I.fence,1);
    for(const x of [2,5,8])b(x,4,4,I.lamp);for(let x=1;x<6;x++)for(let z=1;z<5;z++)b(x,5,z,x===1||x===5||z===1||z===4?I.dark:I.grass);b(2,6,2,I.plant);b(4,6,3,I.plant);b(3,6,3,I.plant);b(7,5,3,I.table);b(8,5,3,I.chair,1);b(6,5,3,I.chair,3);
    b(1,1,6,I.bed,0);b(2,1,6,I.bed,0);b(3,1,7,I.lantern);b(8,1,2,I.table);b(9,1,2,I.chair,1);b(7,1,2,I.chair,3);for(let z=1;z<4;z++)b(9,1,z+3,I.shelf);b(9,2,4,I.shelf);for(let x=3;x<7;x++)for(let z=3;z<5;z++)b(x,1,z,I.rug);b(5,1,7,I.hearth,0);b(1,1,1,I.plant);b(1,1,-2,I.plant);b(9,1,-2,I.plant);b(4,1,-2,I.chair,2);b(6,1,-2,I.chair,2);}},
  // a house at the edge of a pool: two floors, a living room with a fireplace, a terrace on its roof
  {id:'villa',w:17,d:13,h:9,s:.078,turn:Math.PI/2,door:4,make(b,I){const R=(x0,x1,y0,y1,z0,z1,q,r=0)=>{for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)b(x,y,z,q,r);};
    // floors, deck and pool
    R(0,7,0,0,0,12,I.marble);R(8,16,0,0,6,12,I.plank);R(8,16,0,0,0,5,I.plank);R(9,16,0,0,0,4,I.marble);R(10,15,-1,-1,1,3,I.blue);R(10,15,0,0,1,3,I.pool);for(const x of [11,14])b(x,-1,2,I.lamp);R(2,6,0,0,-2,-1,I.marble);R(8,16,0,0,-1,-1,I.grass);R(8,16,1,1,-1,-1,I.hedge);R(17,17,0,0,-1,5,I.grass);R(17,17,1,1,-1,5,I.hedge);
    // the lower walls
    R(0,0,1,3,0,12,I.white);R(0,2,1,3,0,0,I.ledge);R(3,3,1,3,0,0,I.slat);R(4,4,3,3,0,0,I.slat);R(5,7,1,3,0,0,I.slat);b(5,1,0,I.pane);b(5,2,0,I.pane);R(7,7,1,3,1,5,I.pane);R(7,7,1,3,5,5,I.white);R(0,7,1,3,12,12,I.white);R(2,5,2,3,12,12,I.pane);R(0,0,2,3,8,10,I.pane);R(7,7,1,3,6,6,I.white);R(7,7,1,3,11,12,I.white);R(7,7,3,3,7,10,I.white);b(4,1,0,I.door,0);
    R(8,15,1,3,6,6,I.pane);R(11,12,1,2,6,6,0);R(16,16,1,3,6,12,I.ledge);R(8,15,1,3,12,12,I.white);R(9,14,3,3,12,12,I.pane);
    // the slab above, with a roof over the deck; the opening for the stairs
    R(0,16,4,4,5,12,I.white);R(0,9,4,4,-1,4,I.white);R(1,2,4,4,3,6,0);
    // the upper floor
    R(0,0,5,7,-1,10,I.white);R(0,9,5,7,10,10,I.white);R(9,9,5,7,-1,10,I.white);R(1,4,5,7,-1,-1,I.pane);R(5,8,5,7,-1,-1,I.slat);R(6,7,6,6,-1,-1,I.pane);R(9,9,5,7,1,3,I.pane);R(9,9,5,7,6,8,I.pane);R(9,9,5,6,7,7,0);b(9,5,7,I.door,1);R(0,0,6,7,1,2,I.pane);R(2,4,6,7,10,10,I.pane);R(6,8,6,7,10,10,I.pane);R(0,0,6,6,5,8,I.pane);R(0,9,8,8,-1,10,I.white);R(-1,10,8,8,-2,-2,I.white);R(-1,-1,8,8,-1,11,I.white);R(10,10,8,8,-1,11,I.white);R(0,9,8,8,11,11,I.white);R(2,7,9,9,2,7,I.concrete);
    R(4,8,5,7,4,4,I.white);R(5,8,5,7,4,4,I.slat);R(4,4,5,6,4,4,0);
    // stairs with books below
    for(let i=0;i<4;i++)for(const x of [1,2]){b(x,1+i,3+i,I.stairs,0);for(let y=1;y<1+i;y++)b(x,y,3+i,I.shelf);}R(3,3,5,5,3,6,I.rail,1);R(1,2,5,5,2,2,I.rail,0);
    // rails round the terrace
    R(10,16,5,5,5,5,I.rail,0);R(16,16,5,5,6,11,I.rail,1);R(0,16,5,5,12,12,I.rail,0);b(0,5,11,I.rail,1);
    // fireplace and chimney
    R(15,15,1,8,9,9,I.ledge);b(15,1,9,I.hearth,1);
    // living room
    for(let z=8;z<11;z++)b(11,1,z,I.sofa,3);b(12,1,11,I.sofa,0);b(13,1,11,I.sofa,0);R(12,14,1,1,8,10,I.rug);b(13,1,9,I.table);b(9,1,11,I.shelf);b(9,2,11,I.shelf);b(8,1,11,I.shelf);b(8,2,11,I.shelf);b(14,1,7,I.olive);b(9,1,7,I.plant);b(13,3,9,I.pendant);b(9,3,9,I.spot);b(12,3,7,I.spot);b(15,1,7,I.plant);
    // kitchen and table
    for(let x=1;x<6;x++)b(x,1,11,x===3?I.stove:I.counter,0);b(6,1,11,I.shelf);b(6,2,11,I.shelf);for(const x of [3,4]){b(x,1,8,I.table);b(x,1,7,I.chair,2);b(x,1,9,I.chair,0);b(x,3,8,I.pendant);}b(5,1,2,I.olive);b(6,1,4,I.plant);b(4,3,2,I.spot);R(4,5,1,1,3,4,I.rug);
    // bedroom and study
    b(6,5,2,I.bed,0);b(7,5,2,I.bed,0);b(5,5,3,I.table);b(5,6,3,I.lantern);b(8,5,3,I.table);b(8,6,3,I.lantern);R(5,8,5,5,0,1,I.rug);b(1,5,0,I.olive);b(3,5,0,I.sofa,2);b(4,7,1,I.spot);b(7,7,1,I.spot);
    b(5,5,9,I.table);b(6,5,9,I.table);b(5,5,8,I.chair,2);b(8,5,9,I.shelf);b(8,6,9,I.shelf);b(8,5,5,I.sofa,0);b(7,5,5,I.sofa,0);b(4,5,9,I.plant);R(5,7,5,5,6,7,I.rug);b(6,7,7,I.pendant);b(1,5,9,I.shelf);b(1,6,9,I.shelf);b(2,7,8,I.spot);
    // terrace on the roof
    b(12,5,9,I.table);b(13,5,9,I.sofa,1);b(13,5,10,I.sofa,1);b(12,5,11,I.sofa,0);b(11,5,11,I.sofa,0);b(11,5,9,I.parasol);b(15,5,6,I.olive);b(10,5,11,I.bush);b(15,5,11,I.bush);b(10,5,6,I.bush);b(16,6,6,I.lantern);b(16,6,11,I.lantern);
    // round the pool and at the door
    b(10,1,4,I.lounger,0);b(12,1,4,I.lounger,0);b(14,1,4,I.parasol);b(8,1,0,I.olive);b(16,1,0,I.bush);b(16,1,2,I.bush);b(16,1,4,I.bush);for(const x of [9,12,15])b(x,3,5,I.spot);for(const x of [1,3,5,8])b(x,3,-1,I.spot);b(1,1,-1,I.bush);b(0,1,-1,I.bush);b(6,1,-1,I.olive);b(2,1,-1,I.lantern);R(0,1,0,0,-1,-1,I.grass);R(7,7,0,0,-1,-1,I.grass);b(7,1,-1,I.bush);}},
  // a cabin that is all roof, with a front of glass
  {id:'cabin',w:15,d:13,h:10,s:.074,make(b,I){const W=15,D=13,L=W-1,M=7;for(let x=0;x<W;x++)for(let z=0;z<D;z++)b(x,0,z,I.plank);for(let x=1;x<L;x++)for(let z=-2;z<0;z++)b(x,0,z,I.plank);
    for(let i=-1;i<M;i++)for(let z=-1;z<=D;z++){b(i,1+i,z,I.slate,1);b(L-i,1+i,z,I.slate,3);}for(let z=-1;z<=D;z++){b(M,8,z,I.dark);if(z>-1&&z<D)b(M,7,z,I.dark);}
    for(let y=1;y<8;y++)for(let x=y;x<=L-y;x++){const e=x===y||x===L-y;if(!(x===M&&y<3))b(x,y,0,e||y===4||(x===M&&y>4)?I.dark:I.pane);b(x,y,D-1,e?I.dark:(y===2&&(x<6||x>8)||y===5||y===6)&&x>3&&x<11?I.pane:I.slat);}b(M,1,0,I.door,0);
    // the upper floor under the ridge
    for(let z=6;z<D-1;z++)for(let x=4;x<11;x++)b(x,4,z,I.plank);for(const x of [5,7,8,9])b(x,5,6,I.rail,0);for(let y=1;y<5;y++)b(6,y,5,I.ladder,0);
    b(7,5,9,I.bed,0);b(8,5,9,I.bed,0);b(6,5,10,I.table);b(6,6,10,I.lantern);b(9,5,10,I.plant);b(5,5,8,I.shelf);b(5,5,9,I.shelf);for(const x of [7,8])for(const z of [7,8])b(x,5,z,I.rug);
    // below: fireplace, sofas, table, kitchen
    for(let y=1;y<10;y++)b(12,y,5,I.ledge);b(12,1,5,I.hearth,1);for(const z of [2,3])b(11,1,z,I.sofa,1);for(const x of [9,10])b(x,1,4,I.sofa,0);for(let x=8;x<11;x++)for(let z=2;z<4;z++)b(x,1,z,I.rug);b(9,1,2,I.table);b(9,3,3,I.pendant);
    b(3,1,2,I.table);b(4,1,2,I.table);b(3,1,1,I.chair,2);b(4,1,1,I.chair,2);b(3,1,3,I.chair,0);b(4,1,3,I.chair,0);b(4,3,2,I.pendant);b(2,1,5,I.shelf);b(2,1,6,I.shelf);b(2,1,7,I.shelf);b(12,1,1,I.plant);b(2,1,1,I.plant);
    for(let x=4;x<11;x++)b(x,1,D-2,x===7?I.stove:I.counter,0);b(3,1,D-2,I.shelf);b(11,1,D-2,I.shelf);b(3,2,D-2,I.shelf);b(11,2,D-2,I.shelf);b(5,3,8,I.spot);b(9,3,8,I.spot);for(const x of [6,7])b(x,1,8,I.counter,2);b(6,1,7,I.chair,2);b(7,1,7,I.chair,2);
    // the porch
    b(4,1,-1,I.chair,0);b(3,1,-1,I.table);b(11,1,-1,I.sofa,0);b(10,1,-1,I.sofa,0);b(9,1,-2,I.lantern);b(5,1,-2,I.lantern);b(2,1,-1,I.bush);b(12,1,-1,I.bush);for(let x=6;x<9;x++)b(x,0,-3,I.slab,0);}}
];
export class Builder{
  constructor(h){this.h=h;this.vox=new Voxels(h);this.on=false;this.slot=0;this.bar=['stone','plank','log','plaster','glass','tile','door','lantern','bed'];this.cool=0;this.swing=0;this.hold=0;this.queue=[];this.icons=null;this.chop=new Map();
    try{const b=JSON.parse(localStorage.getItem('bg-bar')||'null');if(Array.isArray(b)&&b.length===9&&b.every(q=>ID[q]||q.startsWith('plan:')))this.bar=b;}catch(e){}
    // a shovel, and the block in hand
    const g=this.hand=new THREE.Group(),m=(geo,c,x,y,z,o={})=>{const q=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,roughness:.7,...o}));q.position.set(x,y,z);tool.add(q);return q;},tool=this.tool=new THREE.Group();
    m(new THREE.CylinderGeometry(.018,.02,.62,10),'#9b6b42',0,0,0);m(rbox(.15,.03,.035,.014),'#9b6b42',0,-.31,0);m(rbox(.034,.12,.034,.012),'#4a5160',0,.32,0);{const q=new THREE.Shape();q.moveTo(-.078,0);q.lineTo(.078,0);q.quadraticCurveTo(.088,.16,.052,.22);q.quadraticCurveTo(.02,.27,0,.285);q.quadraticCurveTo(-.02,.27,-.052,.22);q.quadraticCurveTo(-.088,.16,-.078,0);const e=new THREE.ExtrudeGeometry(q,{depth:.008,bevelEnabled:true,bevelSize:.006,bevelThickness:.005,bevelSegments:2,curveSegments:8}),a=e.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)+a.getX(i)**2*5+a.getY(i)**2*.5);e.computeVertexNormals();const k=m(e,'#98a0aa',0,.36,-.01,{metalness:.25,roughness:.42});k.rotation.x=-.1;}
    const arm=new THREE.Mesh(rbox(.12,.12,.5,.05),new THREE.MeshStandardMaterial({color:'#d9633b',roughness:.85})),fist=new THREE.Mesh(new THREE.SphereGeometry(.068,14,10),new THREE.MeshStandardMaterial({color:'#c99a74',roughness:.8}));arm.position.set(.06,-.3,.26);arm.rotation.x=.25;fist.position.set(.04,-.24,.02);this.arm=arm;g.add(arm,fist,tool);this.held=new THREE.Mesh();g.add(this.held);g.visible=false;tool.position.set(.05,-.1,-.05);tool.rotation.set(-1.02,-.22,-.2);
    this.box=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0x1d2230,transparent:true,opacity:.75}));this.box.visible=false;this.box.renderOrder=5;}
  attach(scene,ctx,map){this.scene=scene;this.ctx=ctx;this.map=map;this.queue.length=0;this.vox.attach(scene,ctx,map);scene.add(this.hand,this.box);}
  get item(){return this.bar[this.slot];}
  toggle(v=!this.on){if(v===this.on)return;const p=this.h.player;if(v&&(p.mode!=='walk'||p.swim>.5))return;this.on=v;p.eyes=v;this.hand.visible=v;this.box.visible=false;p.group.visible=!v;if(v){p.camPitch=.35;this.pick(this.slot);}this.h.onToggle(v);}
  pick(i){this.slot=(i+9)%9;const it=this.item,b=BL[ID[it]];this.held.geometry&&this.held.geometry.dispose();const g=b?this.shape(ID[it]):null;this.held.visible=!!g;if(g){this.held.geometry=g;this.held.material=this.mat(b);this.held.scale.setScalar(b.bed?.085:.13);this.held.position.set(-.7,-.06,-.12);this.held.rotation.set(.12,.62,0);}this.h.onPick(this.slot);}
  assign(q){this.bar[this.slot]=q;try{localStorage.setItem('bg-bar',JSON.stringify(this.bar));}catch(e){}this.pick(this.slot);}
  mat(b){return b.glass?this.vox.mats()[1]:this.vox.mats()[0];}
  // one block by itself, for the hand and the little pictures
  shape(id){const v=this.solo||(this.solo=new Voxels({}));v.root=new THREE.Group();v.E.clear();v.cols.clear();v.chunks.clear();v.dirty.clear();v.lamps.clear();const b=BL[id];if(b.door){v.E.clear();return this.doorGeo();}const c={x:0,z:0,k:0,cells:new Set(),m:[]};v.put(0,0,0,id+(b.front!==undefined||b.slope?0:0));c.cells=v.chunk(0,0).cells;v.build(c);const g=c.m[0]&&c.m[0].geometry;if(g)g.translate(-.5,-.5,-.5);return g;}
  doorGeo(){const v=this.solo,c={x:0,z:0,k:0,cells:new Set(),m:[]},t=BL[0];void t;BL[62]={id:'x',solid:0,op:0,snd:'wood',m:b=>{b(.22,0,.45,.78,1,.55,'#8a3b2c');for(const y of [.14,.56])for(const x of [.29,.53])b(x,y,.43,x+.18,y+.3,.45,'#b05a45');b(.7,.48,.4,.74,.52,.45,'#e2b13c');}};v.put(0,0,0,62);c.cells=v.chunk(0,0).cells;v.build(c);const g=c.m[0].geometry;g.translate(-.5,-.5,-.5);return g;}
  thumbs(renderer){if(this.icons)return this.icons;const N=168,rt=new THREE.WebGLRenderTarget(N,N,{samples:4,colorSpace:THREE.SRGBColorSpace});rt.isXRRenderTarget=true;rt.texture.internalFormat='RGBA8';const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-.92,.92,.92,-.92,.1,20),d=new THREE.DirectionalLight(0xfff4e0,2.7);d.position.set(-2,4,-3);sc.add(d,new THREE.HemisphereLight(0xf0f5ff,0x9a8c78,1.7));cam.position.set(-3,2.7,-4);cam.lookAt(0,0,0);const old=renderer.getClearColor(new THREE.Color()),oa=renderer.getClearAlpha(),buf=new Uint8Array(N*N*4),out={};
    const shoot=(o,k)=>{sc.add(o);renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(sc,cam);renderer.readRenderTargetPixels(rt,0,0,N,N,buf);sc.remove(o);const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=((N-1-y)*N+x)*4,b=(y*N+x)*4,al=buf[a+3];for(let q=0;q<3;q++)im.data[b+q]=al?Math.min(255,buf[a+q]*255/al):0;im.data[b+3]=al;}g.putImageData(im,0,0);out[k]=c.toDataURL();};
    const sh=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;for(const n of PALETTE){const id=ID[n],g=this.shape(id);if(!g)continue;const m=new THREE.Mesh(g,this.mat(BL[id]));if(BL[id].bed){m.scale.setScalar(.62);m.position.z=-.3;}else if(n==='lantern')m.scale.setScalar(2.1),m.position.y=.62;else if(n==='plant'||n==='chair'||n==='door')m.scale.setScalar(1.3);shoot(m,n);g.dispose();}
    for(const p of PLANS){const v=new Voxels({});v.root=new THREE.Group();const cs=[];p.make((x,y,z,b,r=0)=>{v.put(x+8,y,z+8,b+r*64);},ID);for(const c of v.chunks.values())v.build(c);v.root.position.set(-8-p.w/2,-4.5,-8-p.d/2);const w=new THREE.Group();w.add(v.root);w.scale.setScalar(p.s||.105);if(p.turn)w.rotation.y=p.turn;shoot(w,'plan:'+p.id);void cs;}
    renderer.setRenderTarget(null);renderer.setClearColor(old,oa);renderer.shadowMap.autoUpdate=sh;rt.dispose();return this.icons=out;}
  aim(cam){const d=new THREE.Vector3();cam.getWorldDirection(d);this.dir=d;const h=this.vox.ray(cam.position,d,6.5);
    // a tree in front?
    let tree=null;if(this.ctx.trees)for(let t=.6;t<(h?h.t:4.6)&&!tree;t+=.25){const x=cam.position.x+d.x*t,y=cam.position.y+d.y*t,z=cam.position.z+d.z*t;this.ctx.trees.near(x,z,.55,r=>{if(y>r.h-.3&&y<r.h+4.5*r.s)tree=r;});}
    this.hit=h;this.tree=tree;const b=this.box;b.visible=!!h&&!tree;if(h){const q=h.v>0?BL[h.v&63]:null,H=q&&q.h||1;if(h.smooth){const g=meshH(this.map,h.x+.5,h.z+.5);b.position.set(h.x+.5,(h.y+g)/2+.02,h.z+.5);b.scale.set(1,Math.max(.3,g-h.y),1);}else{b.position.set(h.x+.5,h.y+H/2,h.z+.5);b.scale.set(1,H,1);}}return h;}
  burst(x,y,z,c,n=12){const P=this.h.puffs();for(let i=0;i<n;i++)P.add(x+(Math.random()-.5)*.7,y+(Math.random()-.5)*.7,z+(Math.random()-.5)*.7,(Math.random()-.5)*3,Math.random()*3.4,(Math.random()-.5)*3,.55+Math.random()*.4,.13+Math.random()*.1,c[0],c[1],c[2],.95,-.05,1.2,11);}
  no(){this.h.sfx.block('no');this.swing=1;const h=this.hit;if(h)for(let i=0;i<5;i++)this.h.puffs().add(h.x+.5+h.n[0]*.55,h.y+.5+h.n[1]*.55,h.z+.5+h.n[2]*.55,(Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4,.25,.05,1,.8,.4,2,0,1,9);}
  dig(){if(this.cool>0)return;this.cool=.2;this.swing=1;const t=this.tree,h=this.hit;
    if(t){const n=(this.chop.get(t)||0)+1;this.chop.set(t,n);this.h.sfx.block('wood');this.burst(t.x-this.dir.x*.3,t.h+1.1,t.z-this.dir.z*.3,[.66,.46,.28],9);if(n>=4){this.chop.delete(t);this.ctx.trees.fell(t,this.dir.x,this.dir.z);this.h.sfx.crack();}return;}
    if(!h)return;const p=this.h.player.pos;if(this.h.may&&!this.h.may(h.x,h.z)){this.no();return;}if(h.nat&&(!this.vox.free(h.x,h.z,h.y)||h.y<-5)){this.no();return;}
    const id=this.vox.take(h),b=BL[id];this.h.sfx.block(b.snd,1);const C={grass:[.5,.42,.28],dirt:[.54,.38,.26],stone:[.58,.58,.6],wood:[.72,.52,.32],glass:[.8,.93,1]},c=b.id==='snow'?[.95,.97,1]:b.id==='sand'?[.86,.8,.62]:C[b.snd==='dirt'?'dirt':b.snd]||C.stone;this.burst(h.x+.5,h.y+.6,h.z+.5,c);
    if(h.nat&&(b.id==='gold'||b.id==='crystal')){this.h.gem(b.id);for(let i=0;i<26;i++)this.h.puffs().add(h.x+.5,h.y+.6,h.z+.5,(Math.random()-.5)*5,Math.random()*5,(Math.random()-.5)*5,1.1,.1,...(b.id==='gold'?[1,.8,.25]:[.5,.9,1]),2,0,1.5,6);}void p;}
  place(){if(this.cool>0)return;this.cool=.2;const h=this.hit,it=this.item;if(!it)return;if(it.startsWith('plan:')){this.cool=.6;this.plan(PLANS.find(p=>p.id===it.slice(5)));return;}if(!h)return;
    const id=ID[it],b=BL[id],hb=h.v>0?BL[h.v&63]:null,thin=hb&&(hb.id==='rug');let [x,y,z]=thin?[h.x,h.y,h.z]:[h.x+h.n[0],h.y+h.n[1],h.z+h.n[2]];if(!this.vox.free(x,z,y)){this.no();return;}const e=this.vox.at(x,y,z);if(e>0&&!thin){this.no();return;}
    const r=((Math.round(this.h.player.camYaw/(Math.PI/2))%4)+4)%4,p=this.h.player.pos;let turn=b.slope||b.m||b.door||b.front!==undefined?r:0;if(b.ladder&&h.n[1]===0)turn=[0,1,2,3].find(q=>S[q]===-h.n[0]&&COS[q]===-h.n[2])??r;
    const inMe=(X,Y,Z)=>X<p.x+.3&&X+1>p.x-.3&&Z<p.z+.3&&Z+1>p.z-.3&&Y<p.y+1.75&&Y+(b.h||1)>p.y+.02;if(b.solid&&inMe(x,y,z)){if(h.n[1]===1&&p.y-y<1.2){p.y=y+(b.h||1)+.02;}else{this.no();return;}}
    if(b.bed){const X=x+S[r],Z=z+COS[r];if(this.vox.solid(X,y,Z)||this.vox.at(X,y,Z)>0||!this.vox.free(X,Z,y)){this.no();return;}}
    if((it==='grass'||it==='dirt'||it==='stone'||it==='sand'||it==='snow')&&this.vox.nat(x,y,z)&&this.vox.jt(x,z)===y&&it!=='stone')this.vox.put(x,y,z,undefined);else this.vox.set(x,y,z,id+turn*64);
    this.swing=.7;this.h.sfx.block(b.snd);this.burst(x+.5,y+.1,z+.5,[.85,.82,.76],5);if(b.bed)this.h.home(x,y,z);}
  // where a plan would stand: straight ahead, or a little further or to the side if something is in the way
  site(P){const p=this.h.player,r=((Math.round(p.camYaw/(Math.PI/2))%4)+4)%4,cs=COS[r],sn=S[r];let first=null;for(const [far,side] of [[0,0],[3,0],[0,3],[0,-3],[6,0],[3,4],[3,-4],[0,6],[0,-6]]){const D=P.d/2+4.5+far,cx=Math.floor(p.pos.x+sn*D+cs*side)+.5,cz=Math.floor(p.pos.z+cs*D-sn*side)+.5,at=(x,z)=>{const a=x+.5-P.w/2,b=z+.5-P.d/2;return [Math.floor(cx+a*cs+b*sn),Math.floor(cz-a*sn+b*cs)];};
      const js=[];let ok=true;for(let x=-1;x<=P.w&&ok;x+=1)for(let z=-2;z<=P.d&&ok;z+=1){const [X,Z]=at(x,z);if(!this.vox.free(X,Z)||this.vox.top(X,Z)>this.vox.jt(X,Z))ok=false;else js.push(this.vox.jt(X,Z));}js.sort((a,b)=>a-b);if(ok&&js[js.length-1]-js[0]>8)ok=false;const base=js.length?js[js.length>>1]:Math.floor(p.pos.y),o={cx,cz,r,cs,sn,at,base,ok};if(ok)return o;first=first||o;}return first;}
  // a whole house, block by block, on a levelled base
  plan(P){if(this.queue.length)return;const o=this.site(P);if(!o.ok){this.no();return;}const {at,r,base}=o;
    const L=[];{const M=new Map();P.make((x,y,z,b,q=0)=>{const [X,Z]=at(x,z),k=X+','+y+','+Z;M.delete(k);if(b)M.set(k,[X,y,Z,b+((q+r)%4)*64]);},ID);L.push(...M.values());}const foot=new Map();for(const [x,,z] of L)foot.set(x+','+z,[x,z]);const Qe=[];for(const [x,z] of foot.values()){const j=this.vox.jt(x,z);for(let y=Math.min(j+1,base);y<base;y++)if(y>j)Qe.push([x,y,z,ID.cobble]);for(let y=base+1;y<=j;y++)Qe.push([x,y,z,0]);}for(const [x,y,z,b] of L)Qe.push([x,y+base,z,b]);
    // clear the slope just in front of the door as well
    for(let x=0;x<P.w;x++)for(let z=-4;z<0;z++){const [X,Z]=at(x,z);if(foot.has(X+','+Z)||!this.vox.free(X,Z))continue;for(let y=base+1;y<=this.vox.jt(X,Z);y++)Qe.push([X,y,Z,0]);}
    Qe.sort((a,b)=>(a[3]===0?-99:a[1])-(b[3]===0?-99:b[1]));this.queue=Qe;this.rate=Math.max(80,Qe.length/5.5);this.qt=0;this.beat=0;this.h.sfx.chime(2);const bed=L.find(q=>BL[q[3]&63]&&BL[q[3]&63].bed);if(bed)this.after=()=>this.h.home(bed[0],bed[1]+base,bed[2]);}
  update(dt,cam,env){this.cool=Math.max(0,this.cool-dt);const p=this.h.player;this.vox.update(dt,p.pos,cam);
    if(this.queue.length){this.qt+=dt*this.rate;let n=0,l=null;while(this.qt>=1&&this.queue.length){this.qt--;l=this.queue.shift();this.vox.set(l[0],l[1],l[2],l[3]===0?0:l[3]);if(++n>24)break;}if(l&&(this.beat-=dt)<0){this.beat=.07;const b=BL[l[3]&63];this.h.sfx.block(b?b.snd:'dirt');this.burst(l[0]+.5,l[1]+.6,l[2]+.5,[.9,.87,.8],5);}if(!this.queue.length){this.h.sfx.chime(5);this.after&&this.after();this.after=null;}}
    if(!this.on)return;this.aim(cam);const it=this.item;
    if(it.startsWith('plan:')&&!this.queue.length){const P=PLANS.find(q=>q.id===it.slice(5));if((this.siteT=(this.siteT||0)-dt)<0||this.siteP!==P){this.siteT=.25;this.siteP=P;this.at_=this.site(P);}const o=this.at_,b=this.box,w=o.r%2?P.d:P.w,d=o.r%2?P.w:P.d;b.visible=true;const H=P.h||8;b.position.set(o.cx,o.base+H/2,o.cz);b.scale.set(w,H,d);b.material.color.set(o.ok?'#3fae7a':'#d9432b');}else this.box.material.color.set('#1d2230');if(this.hold===1)this.dig();else if(this.hold===2)this.place();
    // the hand follows the eyes and swings
    this.swing=Math.max(0,this.swing-dt*4.6);const g=this.hand,k=Math.sin(this.swing*Math.PI),w=Math.min(1,p.speed/6)*(p.onGround?1:0),b=p.phase;g.position.copy(cam.position);g.quaternion.copy(cam.quaternion);const as=Math.min(1,cam.aspect/1.5);if(this.held.geometry)this.held.visible=as>.6&&!!BL[ID[it]];g.scale.setScalar(as<.6?.62:1);g.translateX((as<.6?.5:.3)*as-k*.12*as+Math.sin(b)*.014*w);g.translateY(-.21-k*.07+Math.abs(Math.cos(b))*.016*w);g.translateZ(-.52-k*.1);g.rotateX(-k*.75);g.rotateY(k*.3);}
}
Voxels.prototype.mats=function(){return materials_();};
import {materials as materials_} from './voxel.js?v=19';
export {BL,ID,PALETTE};

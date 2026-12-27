import {whole} from './slice.js?v=24';
import {lamplit} from './lamp.js?v=24';
import * as THREE from 'three';
import {C,GFX,SEASON,SKY,std,inst,rbox,mergeSoft,LAYER} from './common.js?v=24';
import {SURF,SURF_GLSL} from './surface.js?v=24';
// The houses of Zürich, Pokhara and the islands. Walls are worked out in the shader from the size of each house: plaster, brick, ashlar or
// boards, windows set back into the wall with frames, glass, curtains and rooms, surrounds, shutters, arches, bands between the floors.
// Parts that stand out from the wall throw a shadow along the sun, as the real ones would.
const NIGHT={value:0};
// floors and window bays of a house; the shader uses the same numbers
const floors0=h=>{const n=Math.max(1,Math.floor(h/2.7+.4));return [n,h/n];};
export const floors=(h,n)=>n?[n,h/n]:floors0(h);
export const bays=(o,span,chalet=o.type==='chalet')=>{const [nf,fh]=floors(o.h,o.nf),D=o.win,nx=Math.max(1,Math.floor(span/(D?D.p:2.5)+.35)),bw=span/nx;if(!D||chalet){const ww=Math.min(chalet?.86:1.04,bw*.44),wh=Math.min(chalet?1.1:1.5,fh*.55);return {nf,fh,nx,bw,ww,wh,y0:k=>k*fh+fh*(k?.53:.56)-wh*.5};}
  let n=D.g,gw=n*D.w+(n-1)*GAP;while(n>1&&gw>bw-.3){n--;gw-=D.w+GAP;}const wh=k=>Math.min(D.w*1.62,fh*.6)*(1.06-.18*Math.min(1,Math.max(0,(k-1)/Math.max(nf-2,1))))*(D.top&&k>nf-1.5&&nf>2?.62:1);return {nf,fh,nx,bw,ww:gw,y0:k=>k*fh+fh*(k?.54:.56)-wh(k)*.5,wavy:D.jit};};
const GAP=.13;
/* ---------- how a house is dressed ---------- */
// what the streets of the old town are made of: mostly white and cream plaster, now and then a strong colour; [colour, how often]
const WALLS={
  lane:[['#f4f1e9',6],['#efe9da',5],['#f0e4c6',3],['#e8d2a0',1.8],['#e1e2dc',2.2],['#c9cecc',1.4],['#e5c47f',1],['#d79a74',1],['#c1785b',.8],['#ad5d52',.7],['#dcb5a4',1],['#b1c2cb',.9],['#bdc8b0',.7],['#4f5356',.6],['#d3c5a4',.8]],
  quay:[['#f5f2ea',5],['#f0e8d4',3.4],['#e9d6a8',1.4],['#d6d9d4',1.6],['#e3b795',1],['#d2c4a3',1.6],['#c47668',.7],['#b8c7ce',.8]],
  grand:[['#e2d8c2',4],['#d3c7ac',3],['#ebe5d5',3],['#c7bda8',2],['#efeadd',2],['#bdb7a9',1]],
  vill:[['#f1ede2',5],['#ebe3cf',3],['#e6d3a9',1.6],['#dfe0d8',1.5],['#d9a683',.9],['#c7cdc4',1],['#e4c48a',.9]]},
 TILES=['#8f5b45','#7f5644','#986449','#6f5546','#a3694a','#5f554e','#85604c'],SLATE=['#4b5056','#565a5d','#5b534f','#494c4d'];
const draw=(R,l,not=[])=>{for(let k=0;k<6;k++){let s=0;for(const q of l)s+=q[1];s*=R();for(const q of l)if((s-=q[1])<=0){if(!not.includes(q[0]))return q[0];break;}}return l[0][0];};
/* windows. p: metres from one to the next, g: how many stand together, w: width of one, bars: 0 two leaves, 1 three rows of panes, 2 four, 3 a light on top,
   frame: 0 green sandstone, 1 white, 2 grey, 3 yellow sandstone, 4 oxblood, 5 pale yellow, 6 none, 7 dark; sash: 0 white, 1 cream, 2 green, 3 brown, 4 dark;
   shut: 0 none, 1 grey green, 2 dark green, 3 grey, 4 dark grey, 5 beige, 6 blue grey, 7 brown red, 8 pale green; jit: how crooked, top: small ones under the roof */
const WIN={
  small:{p:1.72,g:1,w:.72,bars:1},pair:{p:2.35,g:2,w:.62,bars:1},three:{p:3.1,g:3,w:.6,bars:1},tall:{p:2.05,g:1,w:.88,bars:2},plain:{p:2.2,g:1,w:.98,bars:0,frame:6},light:{p:2.15,g:1,w:.92,bars:3},crooked:{p:1.95,g:1,w:.64,bars:1,jit:2}};
// fills in a house: how high, which walls, windows, roof. For the rows of the old town also how wide and deep
export function dress(o,R,zone='vill',opt={},last=[]){const p=q=>R()<q,of=(...a)=>a[Math.min(a.length-1,R()*a.length|0)],grand=zone==='grand',vill=zone==='vill',town=!vill;
  if(town){const [a,b]=opt.nf||[3,5],nf=Math.min(b,a+Math.floor(R()*(b-a+1))),fh=grand?2.78+R()*.17:2.5+R()*.4,g=grand?0:p(.15);
    o.h=nf*fh;o.front=grand?5.6+R()*3.8:zone==='quay'?3.9+R()*R()*4.2:g?3.4+R()*1.1:3.2+R()*R()*3.8;const [d0,d1]=opt.deep||(zone==='quay'?[5,5.35]:[4.6,5]);o.deep=d0+R()*(d1-d0);
    const r=R();o.type=g?'gable':grand?(r<.6?'mansard':r<.82?'gable':r<.92?'hip':'flat'):r<.83?'gable':r<.91?'mansard':r<.96?'hip':'flat';o.gableFront=g;o.rise=(g?o.front:o.deep)*(o.type==='mansard'?.5+R()*.06:.55+R()*.13);
    o.body=draw(R,WALLS[zone],last);o.roof=o.type==='mansard'?of(...SLATE):p(.9)?of(...TILES):of(...SLATE);o.shop=p(opt.shops??(grand?.95:.75));o.arc=o.shop&&!grand&&p(zone==='quay'?.3:.22);}
  const dark=o.body==='#4f5356',strong=['#ad5d52','#c1785b','#c47668','#d79a74'].includes(o.body);
  const kind=grand?of('tall','tall','light','pair'):draw(R,[['small',3.2],['pair',town?2.6:1],['three',town?1.2:0],['tall',2],['plain',town?1:1.2],['light',1.2],['crooked',town?1.6:.6]]),W=o.win={frame:0,jit:0,top:0,shut:0,sash:0,...WIN[kind]};W.p*=.94+R()*.16;W.w*=.94+R()*.1;
  if(W.frame!==6)W.frame=dark?1:grand?of(3,3,1,0):strong?of(1,3,1,5):+draw(R,[['0',3.4],['1',2.6],['2',1.4],['3',2],['4',.7],['5',.5]]);
  W.sash=dark?0:+draw(R,[['0',7],['1',1],['2',.6],['3',1],['4',grand?2:.8]]);
  if(W.g===1&&!W.jit&&!grand&&p(vill?.7:.52)){W.shut=+draw(R,[['1',3],['2',2.6],['3',1.6],['4',1.4],['5',1.2],['6',1],['7',strong?0:.6],['8',.8]]);if(kind!=='small')W.p=Math.max(W.p,2.2);}
  W.top=town&&p(grand?.2:.3)?1:0;
  // the wall: 0 smooth, 1 rough cast, 2 ashlar; bands: 1 along the sills, 2 between the floors, 3 one above the shops; ground: 1 arches, 2 joints
  o.wall=grand?(p(.45)?2:0):p(.3)?1:0;o.band=grand?of(2,2,3,1):+draw(R,[['0',5],['1',.8],['2',.8],['3',2]]);o.ground=o.arc?1:grand&&p(.6)?2:0;o.quoin=town?p(grand?.3:.12):p(.12);o.foot=+draw(R,[['0',2.4],['1',3],['2',2]]);o.blank??=0;
  o.dorm=town&&!o.gableFront&&o.type!=='flat'&&p(o.type==='mansard'?1:.72)?[1+Math.floor(R()*Math.max(1,(o.front-.9)/1.55)),of(0,0,1)]:null;
  // a bay window hangs from the front of some, above the ground floor
  if(town&&!grand&&!o.gableFront&&o.front>3.8&&o.h>9.5&&p(.17))o.oriel={u:(R()-.5)*(o.front-2.6),n:Math.min(3,Math.round(o.h/2.7)-2),w:1.5+R()*.4,c:p(.6)?o.body:of('#d2c4a3','#efe9da','#b9a27c')};
  return o;}
/* ---------- and in Pokhara ---------- */
// frames of concrete with walls between them, plaster in every colour or none yet; open galleries, dark aluminium windows, shutters below
const NWALL={
  main:[['#f1ebdd',4],['#e9dcbc',3],['#dfb9ae',2.2],['#e59a5a',1.7],['#efd584',1.6],['#a8c5dc',1.5],['#7ba0d4',1],['#b6d8bd',1.2],['#cb6a50',1],['#cfc9bc',1.6],['#a9c465',.7],['#d9d1e2',.5]],
  lane:[['#efe8d8',4],['#e7d9b9',3],['#dcb6ab',2],['#e2a068',1.3],['#ecd48a',1.4],['#acc6d8',1.7],['#b8d3b4',1.5],['#c8705a',.9],['#cbc5b8',2]],
  city:[['#f0eade',4],['#e6d9bd',3.4],['#d9c9a6',2],['#dfbdb0',1.5],['#e4a873',1],['#a9c0d2',1.5],['#bcd2bf',1.2],['#c97a63',.8],['#cdc7bb',2.4]],
  vill:[['#f0e9da',3],['#e8d6b0',2.4],['#dcb3a6',1.4],['#a9c4d6',1.6],['#bad2ac',1.4],['#e0a878',1.2],['#cfc8b9',1.6]]},
 EDGE=[['#f2eee4',4],['#b5483c',1.6],['#d7776c',1.2],['#3d6da2',1.2],['#e6c45c',.8],['#7b766d',2],['#3f7b5c',.8]],
 NTIN=[['#8f4b39',3],['#a9422f',1.6],['#4f709e',2],['#8d9296',2],['#6d5a4c',1.2],['#3f7a5f',.8]];
// win: 0 sliding panes, 1 three lights with a small one above, 2 down to the floor, 3 small; front: 1 galleries, 2 glass; wall: 1 brick, 2 bare cement, 3 tiles; grime 0 to 3
export function dressN(o,R,zone='vill',opt={},last=[]){const p=q=>R()<q,of=(...a)=>a[Math.min(a.length-1,R()*a.length|0)],town=zone!=='vill',main=zone==='main',city=zone==='city';
  const kind=town?draw(R,main?[['gallery',3.2],['glass',2.2],['block',3],['brick',.7],['raw',.8],['old',.5]]:city?[['block',3.6],['gallery',2],['glass',1.5],['brick',1.5],['raw',1.4]]:[['block',4],['gallery',2],['brick',1.5],['raw',1],['old',1.5]]):o.type==='flat'?draw(R,[['block',4],['brick',1.6],['raw',.9]]):'old';o.kind=kind;
  if(town){const [a,b]=opt.nf||[2,4],n=o.nf=kind==='old'?2:Math.min(b,a+Math.floor(R()*(b-a+1))),fh=2.95+R()*.25;o.h=n*fh;o.front=kind==='old'?4.6+R()*2:kind==='glass'?6.5+R()*4.5:(main?5.6:city?5.8:4.6)+R()*R()*(main||city?6:3.6);const [d0,d1]=opt.deep||[5.6,7];o.deep=d0+R()*(d1-d0);
    o.type=kind==='old'?(p(.6)?'gable':'hip'):'flat';o.rise=kind==='old'?o.deep*.24:undefined;o.roof=draw(R,NTIN);o.shop=p(opt.shops??(main?.97:.7));o.body=draw(R,NWALL[zone],last);}
  else{o.body=draw(R,NWALL.vill);R();}
  o.trim=draw(R,EDGE);const W=o.win={p:2.4,g:1,w:1.3,bars:0,frame:0,jit:0,top:0,shut:0,sash:0};
  o.nw={win:kind==='glass'?0:+draw(R,[['0',3],['1',town?2.4:3.4],['2',town?.8:.2],['3',.7]]),front:kind==='gallery'?1:kind==='glass'?2:0,wall:kind==='brick'?1:kind==='raw'?2:main&&p(.16)?3:0,frame:+draw(R,[['0',3],['1',2],['2',2],['3',kind==='old'?4:1.4]]),grille:p(.45)?1:0,raw:kind==='raw'&&p(.5)||town&&kind!=='old'&&kind!=='glass'&&o.nf>2&&p(.22)?1:0,grime:kind==='raw'?1:p(.7)?0:p(.75)?1:2};
  W.w=[1.55+R()*.5,1.38+R()*.3,1.1,.9][o.nw.win];W.p=Math.max(W.w+.7,2.2+R()*.7);o.blank??=0;
  // on the flat roof: a sheet of tin on posts, the head of the stairs, a tank, a black panel for hot water
  if(o.type==='flat'&&town){o.tin=!o.nw.raw&&p(.42)?draw(R,NTIN):null;o.tank=o.tin||p(.2)?null:p(.86)?'#23262b':of('#3d6fb6','#e9c346');o.top=!o.tin&&p(.4);o.sun=!o.tin&&p(.22);o.rails=!o.nw.raw&&p(.6);}
  return o;}
const codeN=o=>{const n=o.nw;return [o.win.p,n.win+8*n.front+32*n.wall+128*n.frame+512*n.grille+1024*n.raw+2048*n.grime+8192,o.win.w,o.blank||0];};
// roofs: how far they reach out and how high they are above the walls at a given distance from the middle
const MANS=[[0,1],[.4,.66],[.5,0]];
export const roofY=(o,x)=>{x=Math.abs(x);if(o.type==='flat')return 0;if(o.type==='mansard'){const q=x/(o.w*o.ov);return q>.5?0:o.rise*(q<.4?1-.34*q/.4:.66*(.5-q)/.1);}return Math.max(0,o.rise*(1-x/(o.w*o.ov/2)));};
const FRAG=`
float hh(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
float bx(vec2 p,vec4 R,vec2 a){return smoothstep(R.x-a.x,R.x+a.x,p.x)*smoothstep(R.z+a.x,R.z-a.x,p.x)*smoothstep(R.y-a.y,R.y+a.y,p.y)*smoothstep(R.w+a.y,R.w-a.y,p.y);}
// a small room behind the glass
vec3 room(vec2 cell,vec2 p0,vec3 rd,vec2 sz,float lit,out float em){vec3 p=vec3(p0+vec2(.7,.9),0.),d=vec3(rd.xy,max(.02,rd.z)),b=vec3(sz.x+1.4,2.5,3.2);vec3 t=vec3(((d.x>0.?b.x:0.)-p.x)/d.x,((d.y>0.?b.y:0.)-p.y)/d.y,b.z/d.z);float m=min(t.x,min(t.y,t.z)),r=hh(cell);vec3 q=p+d*m;
  vec3 w=mix(vec3(.5,.44,.36),vec3(.4,.42,.4),step(.5,r));w=mix(w,vec3(.46,.3,.22),step(.85,r));vec3 c=m==t.y?(d.y>0.?vec3(.58):vec3(.2,.13,.08)):m==t.x?w*.8:w;
  if(m==t.z){float a=step(q.y,.9+.3*r)*step(abs(q.x-b.x*(.3+.4*r)),.7);c=mix(c,mix(vec3(.17,.12,.09),vec3(.3,.17,.12),r),a);float pic=step(abs(q.x-b.x*.62),.28)*step(abs(q.y-1.55),.22);c=mix(c,vec3(.16,.22,.25),pic*(1.-a));}
  em=lit*(1.-.45*q.z/b.z);return c*(.2+.24*(1.-q.z/b.z));}
// what a pane mirrors: the houses across the lane and the sky above them
vec3 across(vec3 r,vec3 lo,vec3 hi){float az=atan(r.x,r.z)*9.,c=floor(az),h=.12+.34*hh(vec2(c,3.)),el=r.y/max(.05,length(r.xz));vec3 sk=mix(lo,hi,smoothstep(0.,.8,r.y));return mix(sk,mix(vec3(.2,.18,.15),vec3(.13,.12,.12),hh(vec2(c,9.)))*(.35+dot(hi,vec3(.7))),smoothstep(h+.02,h-.02,el));}
// the shadow of a piece that stands out: everything between it and where its edge falls
float thrown(vec2 p,vec4 R,vec2 o){vec2 i=1./(o+vec2(1.3e-4,1.7e-4)),a=(R.xy-p)*i,b=(R.zw-p)*i,l=min(a,b),h=max(a,b);return smoothstep(0.,.14,min(1.,min(h.x,h.y))-max(0.,max(l.x,l.y)));}
float dg(inout float v,float n){float r=mod(v,n);v=floor(v/n+.001);return r;}
// an opening with a round head
float ar(vec2 p,vec4 R,float g,vec2 a){float r=(R.z-R.x)*.5;vec2 q=vec2(p.x-R.x-r,p.y-R.w+r);return q.y>0.?smoothstep(r+g+a.x,r+g-a.x,length(q)):smoothstep(r+g+a.x,r+g-a.x,abs(q.x))*step(R.y,p.y);}
`;
// the last two numbers of aW, see dress(): how the windows look; which sides touch a neighbour, how the wall is made; whole: hangs above the ground
const code=(W,o,whole)=>[W.p,W.g-1+4*W.bars+16*W.frame+128*W.sash+1024*W.shut+16384*W.jit+65536*W.top,W.w,(o.blank||0)+16*(o.wall||0)+64*(o.band||0)+256*(whole?0:o.ground||0)+1024*(o.quoin&&!whole?1:0)+2048*(whole?0:o.foot||0)+8192*(whole?1:0)];
/* aS: kind + 10 × floors, height of a floor, height of the middle of this piece above the ground, a number of its own
   aW: see code() below
   aF: side of the front (0…3, -1: none), middle of the door along it, half its width, 1 door or 2 shop (both are models), 3 door drawn here */
function wallMat(nep){const lite=GFX.lite,m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,envMapIntensity:1});m.userData.std=0;
  m.onBeforeCompile=s=>{lamplit(s);Object.assign(s.uniforms,SURF,{uK:NIGHT,uWet:SEASON.wet,uSnow:SEASON.snow,uSkT:SKY.top,uSkH:SKY.hor,uSun:SKY.sun});
    s.vertexShader=`attribute vec4 aS,aF,aW;uniform vec3 uSun;flat varying vec4 vS,vF,vD;varying vec2 vM;varying vec3 vRd,vSn,vTv,vWp;varying float vTop;flat varying float vW,vFc;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),n=normal;vS=aS;vF=aF;vD=aW;vTop=step(.5,abs(n.y));float ax=step(.5,abs(n.x));vW=ax>.5?sc.z:sc.x;vFc=ax>.5?(n.x>0.?2.:3.):(n.z>0.?0.:1.);
      vec3 tU=ax>.5?vec3(0.,0.,-sign(n.x)):vec3(sign(n.z),0.,0.);vM=vec2((dot(position,tU)+.5)*vW,position.y*sc.y+aS.z);mat3 rm=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vWp=w.xyz;
      vec3 v=(w.xyz-cameraPosition)*rm,l=uSun*rm;vRd=vec3(dot(v,tU),v.y,-dot(v,n));vSn=vec3(dot(l,tU),l.y,-dot(l,n));vTv=(viewMatrix*vec4(rm*tU,0.)).xyz;}`);
    s.fragmentShader=`${nep?'#define NEP\n':''}flat varying vec4 vS,vF,vD;varying vec2 vM;varying vec3 vRd,vSn,vTv,vWp;varying float vTop;flat varying float vW,vFc;uniform float uK,uWet,uSnow;uniform vec3 uSkT,uSkH;float gSun=1.,gGl=0.,gRo=.9;vec3 gN=vec3(0.,0.,-1.);\n`+SURF_GLSL+FRAG+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 emc=vec3(0.),refl=vec3(0.);
    if(vTop<.5){float dist=length(vRd),near=1.-smoothstep(${lite?'25.,90.':'70.,300.'},dist);vec3 rd=vRd/dist,base=diffuseColor.rgb,S=vSn;
      float kind=mod(vS.x,10.),nf=floor(vS.x*.1+.05),fh=vS.y,seed=vS.w,W=vW,x=vM.x,y=vM.y,H=nf*fh,s1=fract(seed*.731+.13),s2=fract(seed*1.37+.41),s3=fract(seed*2.71+.77),s4=fract(seed*5.19+.3);
      #ifndef NEP
      float q_=vD.y,gr_=dg(q_,4.)+1.,bars=dg(q_,4.),frm=dg(q_,8.),sash=dg(q_,8.),shu=dg(q_,16.),jit=dg(q_,4.),top_=q_;q_=vD.w;float bk_=dg(q_,16.),wt=dg(q_,4.),band=dg(q_,4.),grd=dg(q_,4.),quo=dg(q_,2.),foot=dg(q_,4.),pc_=q_;bool blank=mod(floor(bk_/exp2(vFc)+.001),2.)>.5;
      #endif
      #ifdef NEP
      float q_=vD.y,win=dg(q_,8.),fro=dg(q_,4.),wt=dg(q_,4.),frm=dg(q_,4.),gri=dg(q_,2.),raw=dg(q_,2.),grime=dg(q_,4.),own_=q_;bool blank=mod(floor(mod(vD.w,16.)/exp2(vFc)+.001),2.)>.5,naked=own_>.5&&raw>.5&&vM.y>(nf-1.)*fh+.06;if(own_<.5)grime=3.;
      #endif
      bool front=abs(vFc-vF.x)<.5,chalet=false,timber=false;vec2 aa=fwidth(vM)*.7+1e-4,sh=clamp(S.xy/max(-S.z,.08),-4.,4.),slope=vec2(0.);float fine=1.-smoothstep(.035,.12,max(aa.x,aa.y)),ln=0.;
      // a part that stands out by h
      #define PART(R_,h_,c_) {float k_=bx(vM,R_,aa),d_=thrown(vM,R_,sh*(h_))*(1.-k_);gSun*=1.-d_*.9*fine;col=mix(col,c_,k_);}
      float big=texture(uSC,vec3(vM*vec2(.043,.027)+seed,1.)).g/uSM[1].g,run=${nep?'texture(uSC,vec3(vM*vec2(.23,.021)+seed*.7,1.)).g/uSM[1].g':'1.'};
      /* ---------- the wall itself ---------- */
      int mat=2;float sp=2.6,gr=.6,bp=.6;vec3 wall=base;
      #ifdef NEP
      bool side=vF.x<-.5?vFc>1.5:!front;bool bare=side&&s1<.36&&kind<.5;if(own_>.5){bare=!naked&&(wt>.5&&wt<1.5||blank&&s1<.5);bool cem=naked||wt>1.5&&wt<2.5||!bare&&(blank||side&&s1>.84);gr=.12+.2*step(.5,grime);bp=.2;if(bare){mat=3;sp=1.55;gr=.9;bp=1.;wall=vec3(.33,.165,.105)*(front?1.05:.95);}else if(cem){sp=3.4;gr=.45;bp=.35;wall=vec3(.43,.42,.395)*(.9+.2*s4);}else if(wt>2.5){vec2 g=vec2(x/.62+.5*mod(floor(y/.31),2.),y/.31),f=fract(g);vec2 e=min(f,1.-f)*vec2(.62,.31);wall*=(.90+.2*hh(floor(g)+seed))*(1.-.3*(1.-smoothstep(.006,.012+max(aa.x,aa.y),min(e.x,e.y)))*(1.-smoothstep(.02,.09,max(aa.x,aa.y))));}}
      else if(bare){mat=3;sp=1.55;gr=1.;bp=1.;wall=vec3(.25,.135,.092);}else if(side&&s1<.6){mat=5;wall=vec3(.27,.255,.235);}
      #else
      chalet=kind>1.5;timber=kind>.5&&!chalet&&s1<.3;gr=.10+.10*wt;bp=.12+.34*step(.5,wt);sp=wt>.5?1.7:2.6;if(chalet){mat=11;sp=1.15;gr=.95;bp=1.1;wall=base*vec3(1.05,.92,.8);}else if(timber)wall=mix(vec3(.62,.59,.52),base*1.1,.35);
      #endif
      vec3 wn=vec3(0.,0.,.9);if(near>.01){vec2 wq=vM/sp;vec3 a=sfC(wq,mat);wn=sfN(wq,mat);if(mat!=3)a=mix(vec3(dot(a,vec3(.3333))),a,.3);wall*=mix(vec3(1.),clamp(a,.35,1.7),gr*near);}
      gRo=mix(.92,.55+.45*wn.z,near);slope=wn.xy*bp*near;
      #ifdef NEP
      // a few summers and monsoons: paler and darker patches, a trace of rain under the roof
      float gm=grime*.3333;wall*=mix(1.,.92+.08*clamp(big,.4,1.6),.35+.65*gm);wall*=mix(1.,clamp(run,.5,1.1),.18*gm*(.3+.7*near));wall=mix(wall,wall*vec3(.78,.77,.68),smoothstep(.7,-.1,y+.5*(big-1.))*.45*gm);wall=mix(wall,wall*.55,smoothstep(.5,.2,run*.8+.35*(H-y)/fh)*step(y,H)*.34*gm);
      #else
      wall*=.965+.035*clamp(big,.4,1.6);
      // blocks of cut stone: the whole front, or only the ground floor with deep joints
      if(!chalet&&(wt>1.5||(grd>.5||kind<.5&&s4>.86)&&front&&y<fh-.1)){float rh_=grd>1.5?.44:.36,row=floor(y/rh_),bl=.8+.25*hh(vec2(row,seed)),xo=x/bl+mod(row,2.)*.5+hh(vec2(row,3.)+seed)*.3;vec2 f=vec2(fract(xo)*bl,fract(y/rh_)*rh_),e=min(f,vec2(bl,rh_)-f);float t=hh(vec2(floor(xo),row)+seed*1.3);
        if(wt<1.5&&grd<1.5)wall=mix(vec3(.43,.40,.32),vec3(.50,.45,.35),s2);wall*=.93+.14*t;float jw=grd>1.5&&front&&y<fh?.022:.007,j_=min(e.y,grd>1.5&&y<fh?9.:e.x);wall*=1.-(grd>1.5?.42:.22)*(1.-smoothstep(jw,jw+.008+max(aa.x,aa.y)*1.2,j_))*(1.-smoothstep(.03,.14,max(aa.x,aa.y)));}
      #endif
      vec3 col=wall,stone=${nep?'mix(vec3(.33,.31,.265),vec3(.4,.365,.29),s2)*(.8+.25*big)':'mix(vec3(.40,.39,.33),vec3(.48,.43,.33),s2)*(.95+.05*big)'};
      if(near>.01){vec3 a=sfC(vM/1.9,2);stone*=mix(1.,clamp(dot(a,vec3(.3333)),.5,1.4),${nep?'.7':'.3'}*near);}
      /* ---------- foot, bands, corners, beams ---------- */
      #ifdef NEP
      vec3 slab=mix(vec3(.36,.345,.315),vec3(.5,.48,.44),step(.5,s2))*(.7+.35*clamp(run,.5,1.2));
      if(bare)for(int i=0;i<2;i++){float q=i==0?0.:W-.28;PART(vec4(q-.01,-3.,q+.29,H+.1),.015,slab*.85)}
      if(kind<.5&&s4<.6&&!bare&&own_<.5){vec3 pc=mix(vec3(.13,.05,.035),vec3(.15,.15,.15),step(.3,s4));PART(vec4(-1.,-3.,W+1.,.75),.02,pc*(.7+.4*big))}
      if(kind<.5&&!(own_>.5&&front)){float k=floor(y/fh+.5);if(k>.5&&k<nf-.5)PART(vec4(-1.,k*fh-.16,W+1.,k*fh+.06),.05,slab)}
      #else
      if(!chalet){float ph=foot<.5||pc_>.5?-3.:foot<1.5?.42:.7;if(foot>.5&&pc_<.5)PART(vec4(-1.,-3.,W+1.,ph),.03,foot<1.5?wall*vec3(.66,.66,.66):stone*.86)
        if(!blank){float k=floor(y/fh+.5);if(k>.5&&k<nf-.5&&(band>.5&&band<2.5||band>2.5&&k<1.5)){float at=k*fh+(band<1.5?fh*.54-min(vD.z*1.62,fh*.6)*.53-.16:0.);PART(vec4(-1.,at-.08,W+1.,at+.08),.06,mix(stone,wall*1.12,step(s3,.4)))}
        if(pc_<.5)PART(vec4(-1.,H-.16,W+1.,H+.0),.07,mix(stone,wall*1.1,step(s2,.7)))
        if(quo>.5&&y>ph&&y<H){float row=floor(y/.36),q=mod(row,2.)<.5?.46:.3,e=min(x,W-x),k=smoothstep(q+aa.x,q-aa.x,e);col=mix(col,stone*(.94+.1*hh(vec2(row,x>W*.5?1.:0.)+seed)),k);float j=min(abs(fract(y/.36)-.5)*-.36+.18,abs(e-q));col*=1.-.25*smoothstep(.014+aa.y,.004,j)*step(e,q+.02)*fine;}}}
      #endif
      /* ---------- openings ---------- */
      float nx=max(1.,floor(W/${nep?'(own_>.5?vD.x:2.5)':'vD.x'}+.35)),bw=W/nx,ww=min(chalet?.86:1.04,bw*.44),wh=min(chalet?1.1:1.5,fh*.55),mid_=chalet?.53:${nep?'.53':'.54'};vec2 c=floor(vec2(x/bw,y/fh));bool attic=y>H;
      #ifndef NEP
      if(!chalet){ww=vD.z;wh=min(ww*1.62,fh*.6)*(1.06-.18*clamp((c.y-1.)/max(nf-2.,1.),0.,1.));if(top_>.5&&c.y>nf-1.5&&nf>2.5)wh*=.62;}
      #endif
      #ifdef NEP
      if(own_>.5){ww=min(vD.z,bw-.35);wh=win<.5?min(1.4,fh*.48):win<1.5?1.68:win<2.5?2.15:.95;mid_=win>1.5&&win<2.5?.43:.54;if(naked){ww=min(ww,1.05);wh=1.05;mid_=.55;}else if(front&&fro>1.5){ww=bw-.12;wh=fh-.78;mid_=.52;}}
      #endif
      if(attic){c=vec2(0.,nf);nx=1.;bw=W;ww=chalet?W*.2:min(.8,W*.16);wh=chalet?W*.13:min(1.1,W*.22);}
      float r=hh(c+seed*3.1+vFc*7.),r2=fract(r*17.31),r3=fract(r*41.7),cx=(c.x+.5)*bw,y0=attic?H+W*(chalet?.05:.09):c.y*fh+fh*(c.y<.5?.56:mid_)-wh*.5,has=y>0.?1.:0.,gw=ww;int type=0;
      #ifndef NEP
      // several windows with a post of stone between them
      float cg=cx;bool arched=false;if(!chalet&&!attic){float g=gr_;gw=g*ww+(g-1.)*.13;for(int i=0;i<2;i++)if(g>1.5&&gw>bw-.3){g-=1.;gw-=ww+.13;}if(jit>.5)cg+=(hh(c*1.7+seed+31.)-.5)*jit*.2*max(bw-gw-.3,0.);cx=cg;if(g>1.5)cx=cg-gw*.5+ww*.5+(ww+.13)*clamp(floor((x-cg+gw*.5+.065)/(ww+.13)),0.,g-1.);
        if(blank)has=0.;
        if(grd>.5&&grd<1.5&&front&&c.y<.5){float n=max(1.,floor(W/2.3+.3));bw=W/n;c.x=floor(x/bw);cx=cg=(c.x+.5)*bw;ww=gw=min(bw*.76,2.1);wh=min(fh*.86,2.5);y0=.06;arched=true;r=hh(c+seed);}}
      if(attic&&blank&&r3<.6)has=0.;
      #endif
      if(front&&c.y<.5&&vF.w<2.5&&vF.w>.5&&abs(${nep?'cx':'cg'}-W*.5-vF.y)<vF.z+gw*.5+.18)has=0.;
      #ifdef NEP
      if((front?own_>.5?-1.:.04:.45)>r3)has=0.;if(attic||own_>.5&&blank)has=0.;if(own_>.5){if(naked&&has>.5)type=6;if(front&&fro>.5&&fro<1.5&&c.y>.5&&!naked){type=4;has=1.;c.x=0.;cx=W*.5;ww=W-.44;y0=c.y*fh+.10;wh=fh-.52;bw=W;r=hh(c+seed);}}
      if(own_<.5&&front&&c.y<.5&&has>.5&&kind<.5&&r3<.62&&nx>1.5){type=1;ww=min(1.9,bw*.78);wh=min(2.35,fh*.86);y0=.1;}
      #else
      if(!front&&r3<.14)has=0.;
      #endif
      if(front&&vF.w>2.5&&c.y<.5){float dx=W*.5+vF.y;if(nx<1.5){ww=gw=min(ww,W*.3);cx=W*.72;${nep?'':'cg=cx;'}}if(abs(x-dx)<.75){type=2;has=y>0.?1.:0.;cx=dx;ww=.98;wh=2.1;y0=.04;}else if(abs(${nep?'cx':'cg'}-dx)<gw*.5+.62)has=0.;}
      vec4 R=vec4(cx-ww*.5,y0,cx+ww*.5,y0+wh);${nep?'':'vec4 RG=type==2?R:vec4(cg-gw*.5,R.y,cg+gw*.5,R.w);if(attic||chalet)RG=R;'}float sw=chalet?.09:${nep?'.13':'frm>5.5&&frm<6.5?.0:.12'},px=max(aa.x/bw,aa.y/fh)*1.43,lod=smoothstep(.16,.4,px),flat_=smoothstep(.05,.2,px);
      #ifndef NEP
      if(timber&&y>(nf>1.5?fh:.45)){vec3 wd=mix(vec3(.115,.045,.03),vec3(.09,.06,.042),step(.21,s1))*(.75+.5*texture(uSC,vec3(vM*vec2(.9,.12)+seed,11.)).r/uSM[11].r*.5);float b=.085,k=0.;vec2 f=vec2(abs(fract(x/bw+.5)-.5)*bw,abs(fract(y/fh+.5)-.5)*fh);if(attic)f=vec2(min(abs(x-W*.27),abs(x-W*.73)),abs(y-H));
        float d=min(min(f.x,min(x,W-x)),f.y);if(has>.5)d=min(d,min(max(abs(x-R.x+.09),max(y0-.1-y,0.)),max(abs(x-R.z-.09),max(y0-.1-y,0.))));if(has>.5&&!attic)d=min(d,min(abs(y-y0+.1),abs(y-y0-wh-.1)));
        vec2 q=vec2(fract(x/bw)*bw,y-c.y*fh);if(!attic&&(c.x<.5||c.x>nx-1.5)){float e=c.x<.5?q.x:bw-q.x,t=q.y/fh;d=min(d,abs(e-(R.x-floor(x/bw)*bw-.1)*t)*.9);}
        k=smoothstep(b+aa.x,b-aa.x,d);col=mix(col,wd,k);col*=1.-.35*smoothstep(.02+aa.x,0.,abs(d-b))*fine;slope*=1.-.5*k;}
      #endif
      if(has>.5&&lod<.99){
        #ifdef NEP
        vec3 tr=type==4?wall*.95:own_>.5?mix(wall*1.08,vec3(.62,.60,.55),step(.6,s3)):mix(slab*1.15,wall*1.15,step(.5,s3));if(type!=1&&type!=4&&type!=6&&!(own_>.5&&fro>1.5&&front))PART(vec4(R.x-.09,R.y-.09,R.z+.09,R.w+.09),.02,tr)
        if(type==0&&!(own_>.5&&(fro>1.5&&front||s3<.3))){PART(vec4(R.x-.16,R.y-.12,R.z+.16,R.y-.02),.1,slab)PART(vec4(R.x-.24,R.w+.05,R.z+.24,R.w+.17),.36,slab*(y>R.w+.13?1.25:.8))}
        #else
        vec3 tr=chalet?vec3(.09,.055,.035)*(.8+.4*big):timber?vec3(.10,.045,.03):frm<.5?vec3(.40,.40,.33):frm<1.5?vec3(.66,.64,.58):frm<2.5?vec3(.31,.32,.31):frm<3.5?vec3(.50,.43,.31):frm<4.5?vec3(.22,.07,.05):frm<5.5?vec3(.60,.51,.33):frm<6.5?wall*.94:vec3(.07,.075,.08);
        if(arched){float k_=ar(vM,R,.17,aa)*(1.-step(y,.0)),d_=ar(vM+sh*.03,R,.17,vec2(.012))*(1.-k_);gSun*=1.-d_*.6*fine;vec2 v_=vec2(x-cx,y-R.w+ww*.5);float an=atan(v_.x,max(v_.y,0.)),ks=abs(fract((v_.y>0.?an/.36:y/.36)+.5)-.5)*(v_.y>0.?.36*length(v_):.36);col=mix(col,stone*(1.-.22*smoothstep(.012+aa.x,.004,ks)*fine),k_);}
        else{if(sw>.01)PART(vec4(RG.x-sw,RG.y-.02,RG.z+sw,RG.w+sw),.03,tr)
        if(type==0)PART(vec4(RG.x-sw-.05,RG.y-.11,RG.z+sw+.05,RG.y),.085,mix(sw<.01?stone:tr*1.08,vec3(.68,.73,.82),step(.35,uSnow)*step(RG.y-.045,y)))
        if(kind<.5&&(frm>.5&&frm<1.5||frm>2.5&&frm<3.5)&&s4<.34&&!attic&&pc_<.5&&c.y>.5)PART(vec4(RG.x-sw-.09,RG.w+sw,RG.z+sw+.09,RG.w+sw+.1),.13,mix(tr*1.05,vec3(.68,.73,.82),step(.35,uSnow)*step(RG.w+sw+.05,y)))}
        // wooden shutters: most of them open, a few closed over the window
        float lw=min(ww*.5,(bw-ww)*.5-sw-.08);if(chalet)shu=s2<.8?1.+floor(s2*10.):0.;
        if(type==0&&!arched&&!attic&&shu>.5&&lw>.2&&(c.y>.5||vF.w<1.5||vF.w>2.5)){vec3 sc=shu<1.5?vec3(.15,.20,.17):shu<2.5?vec3(.032,.075,.05):shu<3.5?vec3(.24,.25,.24):shu<4.5?vec3(.065,.07,.075):shu<5.5?vec3(.42,.37,.28):shu<6.5?vec3(.11,.16,.20):shu<7.5?vec3(.17,.05,.035):vec3(.26,.34,.25);
          bool shut=r3>.93;for(int i=0;i<2;i++){float a=shut?(i==0?R.x:cx):(i==0?R.x-sw-lw+.03:R.z+sw-.03),b=shut?a+ww*.5:a+lw;vec4 L=vec4(a+.005,R.y+.01,b-.005,R.w-.01);float k=bx(vM,L,aa);
            float d=thrown(vM,L,sh*.05)*(1.-k);gSun*=1.-d*.88*fine;if(k>.01){vec2 e=min(vM-L.xy,L.zw-vM);float lv=fract(y/.062),in_=smoothstep(.055,.065,min(e.x,min(e.y,abs(y-mix(L.y,L.w,.48))+.02))),am=in_*(1.-smoothstep(.015,.04,aa.y));col=mix(col,sc*mix(1.,.5+.65*lv,am)*(1.-.3*smoothstep(.012+aa.x,.0,min(e.x,e.y))),k);slope=mix(slope,vec2(0.,-.55*am),k);if(shut)ln=max(ln,k);gRo=mix(gRo,.62,k);}}}
        #endif
        float in_=${nep?'bx(vM,R,aa)':'(arched?ar(vM,R,0.,aa):bx(vM,R,aa))'}*(1.-ln);
        if(in_>.004){float dp=${nep?'(type==4?1.25:type==6?.3:.13)':'.17'},dd=dp*(1.-flat_);vec3 d=vec3(rd.xy,max(rd.z,.03)),nn=vec3(0.,0.,-1.);vec2 q=vM+d.xy/d.z*dd,ws=R.zw-R.xy;float rev=0.,tz=dd;
          float bk=bx(q,R,aa*.8);vec2 q0=q;if(bk<.999){float tx=((d.x>0.?R.z:R.x)-x)/d.x,ty=((d.y>0.?R.w:R.y)-y)/d.y,t=min(tx,ty);rev=1.-bk;tz=clamp(t*d.z,0.,dd);q=vM+d.xy*max(t,0.);nn=tx<ty?vec3(-sign(d.x),0.,0.):vec3(0.,-sign(d.y),0.);}
          float lit=1.;if(S.z<0.){vec2 o=q+S.xy/max(-S.z,.02)*tz;lit=mix(bx(o,R,vec2(.01+tz*.05)),.75,flat_);}
          vec3 ic=vec3(0.),rc=tr*(.5+.45*(1.-tz/max(dd,.001)));float ig=0.;gN=mix(gN,nn,in_*rev);q=q0;
          if(bk<.01){}else if(type==1){ // a roller shutter
            float v=fract(q.y/.085),am=1.-smoothstep(.02,.06,aa.y);vec3 mc=r2<.25?vec3(.10,.17,.27):r2<.45?vec3(.07,.17,.12):r2<.6?vec3(.25,.07,.045):vec3(.33,.34,.33);mc=mix(mc,vec3(.19,.085,.04),smoothstep(1.02,1.35,big+.35*(run-1.)+.25*smoothstep(.5,0.,q.y)));ic=mc*mix(1.,.72+.4*v,am);gN.y+=in_*.5*am*cos(v*6.2832);gRo=mix(gRo,.5,in_);}
          else if(type==2){ // a wooden door: four panels and a small window above
            vec2 f=(q-R.xy)/ws;vec3 wd=s2<.35?vec3(.12,.065,.035):s2<.6?vec3(.045,.08,.055):s2<.8?vec3(.05,.08,.13):vec3(.16,.045,.03);vec2 p=abs(fract(vec2(f.x*2.,f.y*2.2))-.5);float e=max(p.x,p.y);ic=wd*(.75+.4*texture(uSC,vec3(q.yx/vec2(1.2,.7)+seed,11.)).g/uSM[11].g)*(1.-.45*smoothstep(.04,.0,abs(e-.36))*fine);}
          #ifdef NEP
          else if(type==6){ic=vec3(.018,.017,.016);}
          else if(type==4){ // the wall at the back of an open gallery: doors and windows to the rooms
            float n4=max(1.,floor(ws.x/2.1+.5)),b4=ws.x/n4,i4=floor((q.x-R.x)/b4),u4=(fract((q.x-R.x)/b4)-.5)*b4,v4=q.y-R.y,h4=hh(vec2(i4,c.y)+seed*1.9);bool dr=h4<.42;vec2 hs=dr?vec2(.44,1.02):vec2(.68,.6),q4=abs(vec2(u4,v4-(dr?1.02:1.42)))-hs;float o4=max(q4.x,q4.y),in4=1.-smoothstep(-.012,.012,o4);
            vec3 ba=mix(mix(base,vec3(dot(base,vec3(.333))),.15),vec3(.62,.60,.55),step(.55,s2)*.7);ic=ba*(.62+.10*smoothstep(.0,.8,v4));ic*=1.-.35*smoothstep(ws.y*.6,ws.y,v4);ic=mix(ic,frm<.5?vec3(.12,.075,.05):frm<1.5?vec3(.55):frm<2.5?vec3(.05):vec3(.2,.1,.055),1.-smoothstep(.05,.062,abs(o4)));
            vec3 pn4=dr?mix(vec3(.17,.09,.05),vec3(.08,.16,.24),step(.24,h4)):vec3(.045,.05,.055);ic=mix(ic,pn4*(dr?1.-.3*smoothstep(.03,.0,abs(abs(u4)-.02)):1.),in4);if(!dr&&in4>.5){ic=mix(ic,vec3(.05),1.-smoothstep(.02,.03,abs(u4)));float on4=step(.45,fract(h4*17.3))*uK;emc=vec3(1.,.72,.42)*on4*.9;}gRo=.85;}
          #endif
          else{vec2 f=(q-R.xy)/ws,ed=min(q-R.xy,R.zw-q);
            #ifdef NEP
            vec3 frc=s4<.55?vec3(.11,.06,.035):s4<.8?vec3(.42,.42,.4):vec3(.06,.12,.2);float fw=.06,mu=1.-smoothstep(.022,.022+aa.x*2.,min(abs(f.x-.5),min(abs(f.x-.02),abs(f.x-.98)))*ws.x);mu=max(mu,1.-smoothstep(.02,.02+aa.y*2.,abs(f.y-.72)*ws.y));
            if(own_>.5){frc=frm<.5?vec3(.085,.055,.04):frm<1.5?vec3(.58,.58,.56):frm<2.5?vec3(.03,.032,.035):vec3(.20,.105,.055);bool gl=front&&fro>1.5;float np=max(2.,floor(ws.x/(gl?1.05:win>.5&&win<1.5?.5:.75)+.5)),gx=abs(fract(f.x*np+.5)-.5)/np*ws.x;fw=gl?.045:.055;mu=1.-smoothstep(.02,.02+aa.x*2.,gx);float ty_=gl?.74:win>.5&&win<2.5?.76:-9.;mu=max(mu,1.-smoothstep(.02,.02+aa.y*2.,abs(f.y-ty_)*ws.y));}
            #else
            vec3 frc=chalet?vec3(.5,.47,.4):sash<.5?vec3(.66,.65,.61):sash<1.5?vec3(.52,.45,.33):sash<2.5?vec3(.045,.085,.055):sash<3.5?vec3(.15,.085,.05):vec3(.06,.065,.07);float fw=.05,mu=1.-smoothstep(.026,.026+aa.x*2.,abs(f.x-.5)*ws.x),b_=chalet?1.:bars;
            // shop fronts under an arch have dark steel, a light on top and no small panes
            if(arched){frc=s1<.5?vec3(.05,.055,.06):vec3(.13,.075,.045);fw=.07;b_=3.;}
            float hb=b_<.5?9.:b_<1.5?min(abs(f.y-.34),abs(f.y-.67)):b_<2.5?min(abs(f.y-.5),min(abs(f.y-.25),abs(f.y-.75))):abs(f.y-.72);mu=max(mu,1.-smoothstep(b_>2.5?.024:.012,(b_>2.5?.024:.012)+aa.y*2.,hb*ws.y));if(b_>2.5&&f.y>.72)mu=max(1.-smoothstep(.024,.024+aa.y*2.,abs(f.y-.72)*ws.y),0.);
            #endif
            float lam=mix(max(1.-smoothstep(fw-aa.x,fw+aa.x,min(ed.x,ed.y)),mu),.2,flat_),on=step(.52,r)*uK,em=0.;vec3 rm;
            ${lite?'rm=mix(vec3(.045,.05,.055),vec3(.1,.085,.07),r)*(.6+.4*f.y);em=on;':'rm=near>.02?room(c+seed,q-R.xy,rd,ws,on,em):vec3(.06,.06,.065);if(near<=.02)em=on;rm=mix(vec3(.11,.115,.12),rm,near);'}
            float cu=.13+.17*r2,X=min(f.x,1.-f.x);if(${nep?'':'!arched&&'}r2>.3&&X<cu+.05*(1.-f.y)){vec3 bc=mix(vec3(.5,.47,.4),r2>.75?vec3(.36,.17,.11):vec3(.42,.42,.38),step(.55,r3));rm=bc*(.42+.2*sin(q.x*46.+r*9.));em*=.6;}else if(${nep?'':'!arched&&'}r2<.14&&f.y>.5){rm=vec3(.34,.32,.28);em*=.5;}
            vec3 pn=normalize(vec3((hh(c+7.)-.5)*.03+(f.x>.5?.008:-.008),(hh(c+11.)-.5)*.03,-1.)),rr=reflect(rd,pn);float F=.05+.95*pow(1.-clamp(dot(-rd,pn),0.,1.),5.);refl=across(rr*vec3(1.,1.,-1.),uSkH,uSkT)*F*(1.-lam)*in_;
            ic=mix(rm*(1.-F),frc,lam);ig=1.-lam;emc=(rm*2.4+vec3(.1))*mix(vec3(1.,.62,.32),vec3(1.,.84,.64),fract(r*13.))*em*ig*in_*.85;
            #ifdef NEP
            if(!${lite}&&(own_<.5?s3<.75:gri>.5&&!(front&&fro>1.5))){vec2 g=vM+d.xy/d.z*.04;vec2 l=min(vec2(abs(fract((g.x-R.x)/.17)-.5)*.17,abs(fract((g.y-R.y)/.42)-.5)*.42),1.);float b=1.-smoothstep(.007,.007+max(aa.x,aa.y)*1.4,min(l.x,l.y));b*=1.-flat_;vec3 bc=s3<.4?vec3(.06,.06,.065):vec3(.42,.42,.4);ic=mix(ic,bc,b);emc*=1.-b;refl*=1.-b;ig*=1.-b;}
            #endif
          }
          ic=mix(rc,ic,bk);ig*=bk;emc*=bk;refl*=bk;col=mix(col,ic,in_);gGl=ig*in_;gSun*=mix(1.,lit,in_);slope*=1.-in_;gRo=mix(gRo,mix(.55,.06,ig),in_);}}
      // a downpipe near one corner
      #ifdef NEP
      if(s2<.35&&vFc>1.5&&kind<.5){float a=(x-.34)/.05;float k=smoothstep(1.+aa.x*20.,1.-aa.x*20.,abs(a));col=mix(col,vec3(.36,.35,.33)*(1.-.35*a*a),k*fine);gN.x+=k*a*.8*fine;}
      #else
      if(!chalet&&vFc>1.5&&y<H&&pc_<.5&&!blank&&s1<.75){float a=(x-(vFc>2.5?W-.17:.17))/.05,k=smoothstep(1.+aa.x*20.,1.-aa.x*20.,abs(a));float d=smoothstep(1.4,.8,abs((x+sh.x*.07-(vFc>2.5?W-.17:.17))/.05))*(1.-k);gSun*=1.-d*.8*fine;col=mix(col,mix(vec3(.16,.08,.05),vec3(.24,.25,.245),step(.6,s4))*(1.-.3*a*a),k*fine);gN.x+=k*a*.9*fine;}
      #endif
      // far away a wall with windows is one mixed colour
      if(lod>.001&&!attic){float A=(front?1.:.75)*gw*wh/(bw*fh);${nep?'if(own_>.5){A=blank?0.:(front?1.:.4)*ww*wh/(bw*fh);if(type==4)A=.62;}':''}${nep?'':'if(blank)A=0.;'}vec3 r1=vec3(rd.xy,-abs(rd.z));float F=.1;col=mix(col,mix(wall,vec3(.1,.105,.112),A),lod);refl=mix(refl,mix(uSkH,uSkT,smoothstep(0.,.8,r1.y+.1))*F*A*.7,lod);emc=mix(emc,vec3(1.,.7,.42)*uK*A*.24,lod);gGl=mix(gGl,A*.5,lod);gSun=mix(gSun,1.,lod);gRo=mix(gRo,.75,lod);}
      gN=normalize(gN+vec3(slope,0.)*(1.-gGl));diffuseColor.rgb=col;
    }else{vec3 a=sfC(vWp.xz/3.1,5);diffuseColor.rgb=vec3(.3,.29,.27)*clamp(dot(a,vec3(.3333)),.4,1.5);}
    diffuseColor.rgb*=1.-.22*uWet;`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(gRo,gRo*.6,uWet*.6);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(vTop<.5){vec3 Tv=normalize(vTv),Bv=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),Nv=normalize(normal);normal=normalize(Tv*gN.x+Bv*gN.y-Nv*gN.z);}')
    .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=gSun;'))
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emc+refl;');};
  m.customProgramCacheKey=()=>'house3'+(nep?'n':'z')+(GFX.lite?'l':'');return m;}

/* ---------- roofs ---------- */
// clay tiles with round ends, laid in rows from the eaves up, each with its own colour, and moss where it stays damp; tin: painted corrugated sheets
export function tiled(m,row=.24,col=.21,tin=false){const prev=m.onBeforeCompile,key=m.customProgramCacheKey();m.userData.std=0;m.userData.tile=[row,col,tin];m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);sh.uniforms.uSnR=SEASON.snow;Object.assign(sh.uniforms,SURF);sh.fragmentShader=sh.fragmentShader.replace('min(1.,uSnow*1.15)','tHold*min(1.,uSnow*1.15)');
    sh.vertexShader='varying vec3 vTL,vTW;flat varying float vTS;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vTL=position;vTS=0.;{vec4 q=vec4(position,1.);
      #ifdef USE_INSTANCING
      vTL*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vTS=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);q=instanceMatrix*q;
      #endif
      vTW=(modelMatrix*q).xyz;}`);
    sh.fragmentShader='varying vec3 vTL,vTW;flat varying float vTS;uniform float uSnR;float tHold=1.;\n'+SURF_GLSL+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 tn=normalize((vec4(normal,0.)*viewMatrix).xyz);if(tn.y>.12&&tn.y<.985){float sl=max(.2,length(tn.xz));vec3 T=normalize(vec3(tn.z,0.,-tn.x)),U=cross(tn,T);if(U.y<0.)U=-U;float al=dot(vTW,T),up=vTL.y/sl,big=texture(uSC,vec3(vTW.xz*.05+vTS,1.)).g/uSM[1].g,mid=texture(uSC,vec3(vec2(al,up)*.21+vTS,1.)).r/uSM[1].r;float a=0.,b=0.;
      ${tin?`float w=al/.19,am=1.-smoothstep(.2,.7,fwidth(w));a=-cos(w*6.2832)*.75*am;float sheet=floor(al/.86),sr=fract(sin(sheet*12.9+vTS*40.+floor(up/2.2)*3.1)*4375.8),rust=smoothstep(.95,1.4,mid*.6+big*.55+.35*smoothstep(.5,.0,up)+(sr-.5)*.5);
      diffuseColor.rgb*=(.82+.3*sr)*(1.-.2*am*(.5+.5*sin(w*6.2832)));diffuseColor.rgb*=1.-.45*smoothstep(.02+fwidth(al),.0,abs(fract(al/.86)-.02)*.86)*am;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.075,.035)*(.6+.6*mid),rust*.85);roughnessFactor=mix(roughnessFactor,.95,rust);`
      :`float rw=up/${row.toFixed(3)},cc=al/${col.toFixed(3)},fw=max(fwidth(rw),fwidth(cc)),am=1.-smoothstep(.3,.95,fw);float k=floor(rw),fy=rw-k,fx=fract(cc+mod(k,2.)*.5),e=.36*(1.-sqrt(max(0.,1.-pow(abs(fx*2.-1.),2.)*.97))),under=step(fy,e);
      float sd=1.;if(under>.5){sd=.42+.58*smoothstep(0.,.3,e-fy);k-=1.;fy+=1.;fx=fract(cc+mod(k,2.)*.5);}else sd=1.+.16*smoothstep(.1,.0,fy-e);float id=floor(cc+mod(k,2.)*.5),th=fract(sin(dot(vec2(k,id),vec2(12.9,78.2))+vTS*40.)*43758.5),t2=fract(th*57.3);
      // tiles of many firings side by side: tan, brown, nearly black and orange; some roofs mix them freely, others are all of one kind. Here and there a patch was laid anew
      float t3=fract(t2*37.7),mx=smoothstep(.1,.85,fract(vTS*7.3+.2));vec3 tk=t3<.3?vec3(1.34,1.26,1.12):t3<.56?vec3(.66,.64,.64):t3<.68?vec3(1.3,.86,.66):t3<.74?vec3(.42,.42,.44):vec3(1.);
      vec2 pq=floor(vec2(al/3.1+vTS*9.,up/1.7+vTS*5.));float ps=fract(sin(dot(pq,vec2(41.7,17.3))+vTS*60.)*4375.8);vec3 fresh=mix(vec3(1.),vec3(1.28,.98,.82),step(.93,ps)*am);
      vec3 tc=diffuseColor.rgb*mix(vec3(1.),(.82+.36*th)*mix(vec3(1.),tk,mx)*sd*(1.-.35*smoothstep(.09,.0,min(fx,1.-fx))*(1.-under)),am)*fresh;
      float moss=smoothstep(1.2,1.6,big*.75+mid*.42+.12*smoothstep(1.5,0.,up)-tn.z*.12);tc=mix(tc*(.9+.1*big),vec3(.085,.085,.035)*(.7+.6*th),moss*.4);diffuseColor.rgb=tc;
      // snow does not stay everywhere: a warm house loses it first, near the ridge and in patches, and the rows of tiles show through
      if(uSnR>.01&&uSnR<.95){float lie=fract(vTS*13.7+.35);tHold=smoothstep(.0,.22,(mid-1.)*.75+(big-1.)*.6+.32+(lie-.5)*.95+.10*smoothstep(1.2,.0,up)-.14*smoothstep(.45,1.,fy)*am);}
      a=((fx-.5)*.5+(t2-.5)*.16)*am;b=-(.16+.2*smoothstep(.14,.0,fy-e)*(1.-under))*am;`}
      normal=normalize(normal+(viewMatrix*vec4(T*a+U*b,0.)).xyz*(1.-.75*uSnR));}
      else if(tn.y<=.12){float ra=0.;${tin?'':'if(tn.y<-.1){float q=dot(vTW,normalize(vec3(tn.z,0.,-tn.x)))/.55,w=fwidth(q);ra=smoothstep(.16+w,.16-w,abs(fract(q)-.5))*(1.-smoothstep(.3,.7,w));}'}diffuseColor.rgb=mix(tn.y<-.1?mix(vec3(.40,.31,.22),vec3(.13,.085,.055),ra):vec3(.2,.14,.09),diffuseColor.rgb*.6,${tin?'.6':'.2'});}}`);};m.customProgramCacheKey=()=>key+'|tile4'+row+col+(tin?'t':'');return m;}
const geo=T=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.flat(2),3));g.computeVertexNormals();return g;},quad=(a,b,c,d)=>[a,b,c,a,c,d];
// hip roof on a 2×2 base, height 1: scale gives half the width, the height, half the depth. r: half the length of the ridge, along z
export const hipGeo=(r=.2)=>{const y=-.5,e=-.56,A=[-1,y,-1],B=[1,y,-1],D=[1,y,1],E=[-1,y,1],a=[-1,e,-1],b=[1,e,-1],d=[1,e,1],f=[-1,e,1],P=[0,.5,-r],Q=[0,.5,r];return geo([...quad(D,B,P,Q),...quad(A,E,Q,P),E,D,Q,B,A,P,...quad(f,d,D,E),...quad(d,b,B,D),...quad(b,a,A,B),...quad(a,f,E,A),...quad(a,b,d,f)].map(v=>v));};
export function hipRoof(w,h,d){const L=Math.max(w,d),g=hipGeo(Math.max(.02,1-Math.min(w,d)/L));if(w>d)g.rotateY(Math.PI/2);g.scale(w/2,h,d/2);return g;}
// two slopes with a thickness; 1×1 on the ground, ridge along z, height 1
export const gableRoof=(t=.085)=>{const L=(z,k)=>[[-.5,-k,z],[0,1-k,z],[.5,-k,z]],[a,b,c]=L(.5,0),[d,e,f]=L(-.5,0),[g,h,i]=L(.5,t),[j,k,l]=L(-.5,t);return geo([...quad(a,b,e,d),...quad(b,c,f,e),...quad(g,j,k,h),...quad(h,k,l,i),...quad(a,g,h,b),...quad(b,h,i,c),...quad(e,k,j,d),...quad(f,l,k,e),...quad(d,j,g,a),...quad(c,i,l,f)]);};
// the same with a break: steep below, flat above
export const mansardRoof=(t=.05)=>{const T=[],p=[[-.5,0],[-.4,.66],[0,1],[.4,.66],[.5,0]],v=([x,y],z,k)=>[x,y-k,z];for(let i=0;i<4;i++){const a=p[i],b=p[i+1];T.push(...quad(v(a,.5,0),v(b,.5,0),v(b,-.5,0),v(a,-.5,0)),...quad(v(a,.5,t),v(a,-.5,t),v(b,-.5,t),v(b,.5,t)),...quad(v(a,.5,0),v(a,.5,t),v(b,.5,t),v(b,.5,0)),...quad(v(b,-.5,0),v(b,-.5,t),v(a,-.5,t),v(a,-.5,0)));}return geo(T);};
const mansardWall=(ov,t=.03)=>{const s=(.5-.5/ov)/.1*.66-t,p=z=>[[-.5,0,z],[.5,0,z],[.5,s,z],[.4*ov,.66-t,z],[0,1-t,z],[-.4*ov,.66-t,z],[-.5,s,z]],F=p(.5),B=p(-.5),T=[];for(let i=1;i<6;i++){T.push(F[0],F[i],F[i+1],B[0],B[i+1],B[i]);}return geo(T);};
// the wall under it: as wide as the house while the roof reaches out by ov
const gableWall=(ov,t=.05)=>{const s=1-1/ov-t,p=z=>[[-.5,0,z],[.5,0,z],[.5,s,z],[0,1-t,z],[-.5,s,z]],[a,b,c,d,e]=p(.5),[f,g,h,i,j]=p(-.5);return geo([a,b,c,a,c,d,a,d,e,g,f,j,g,j,i,g,i,h,...quad(b,g,h,c),...quad(f,a,e,j)]);};

/* ---------- houses ---------- */
// list items: {x,z,w,d,h,ry,body,roof,type:'hip'|'gable'|'flat'|'chalet',tank,top,trim}
export const houses=(...a)=>whole(housing(...a));
export function* housing(scene,map,list,night,col){const Z=map.id==='zurich',nep=!Z&&(map.id==='pokhara'||list.some(o=>o.type==='flat')),lite=GFX.lite;
  const bodies=[],gw=[],cw=[],hips=[],gables=[],slabs=[],para=[],tanks=[],plinths=[],balc=[],ridge=[],pipe=[],mans=[],mw=[],caps=[],corb=[],OV=Z?1.16:1.1;
  let own=7;const dice=()=>(own=(own*16807)%2147483647)/2147483647;
  for(const o of list){if(!nep&&!o.win){own=1+Math.floor(Math.abs(o.x*917.3+o.z*431.7)*10)%2147483600;for(let i=0;i<4;i++)dice();dress(o,dice);}o.ov=o.type==='chalet'?1.32:o.type==='mansard'?1.05:o.type==='gable'?OV:1.12;o.rise??=o.type==='chalet'?o.w*.36:o.type==='gable'?o.w*.62*OV/1.1:o.w*.5;if(map.id==='pokhara'&&!o.nw){own=1+Math.floor(Math.abs(o.x*917.3+o.z*431.7)*10)%2147483600;for(let i=0;i<4;i++)dice();dressN(o,dice);}const wn=nep?o.nw?codeN(o):[0,0,0,0]:code(o.win,o);const y=map.height(o.x,o.z),t=o.type||'hip',cs=Math.cos(o.ry),sn=Math.sin(o.ry),[nf,fh]=floors(o.h,o.nf),seed=Math.abs(Math.sin(o.x*3.7+o.z*1.3))*90,kind=nep?0:t==='chalet'?2:Z&&Math.hypot(o.x+5,o.z+50)<150?0:1,S=q=>[kind+nf*10,fh,q,seed],F=[0,Math.floor(o.w/2.5+.35)<2?-o.w*.2:0,.5,3];
    const at=(lx,yy,lz)=>({x:o.x+cs*lx+sn*lz,y:y+yy,z:o.z-sn*lx+cs*lz,ry:o.ry});o.parts=[];const wall=(l,q)=>{q.W=wn;l.push(q);o.parts.push([l,l.length-1]);};
    wall(bodies,{x:o.x,y:y+o.h/2-.6,z:o.z,sx:o.w,sy:o.h+1.2,sz:o.d,ry:o.ry,c:o.body,S:S(o.h/2-.6),F});
    if(t==='flat'){const tr=o.trim||'#bdb6aa';slabs.push({x:o.x,y:y+o.h-.13,z:o.z,sx:o.w*1.06,sy:.26,sz:o.d*1.06,ry:o.ry,c:tr});if(!lite)para.push({x:o.x,y:y+o.h,z:o.z,sx:o.w*1.04,sy:.42,sz:o.d*1.04,ry:o.ry,c:seed%1<.5?o.body:tr});
      if(o.top){const tw=o.w*.5,td=o.d*.5,ox=o.w*.2;bodies.push({...at(ox,o.h+1.1,0),sx:tw,sy:2.6,sz:td,c:o.body,S:[1+10,2.35,1.1,seed+3],F:[-1,0,0,0],W:wn});slabs.push({...at(ox,o.h+2.45,0),sx:tw*1.14,sy:.18,sz:td*1.14,c:tr});}
      if(o.tank)tanks.push({...at(-o.w*.22,o.h+.05,o.d*.18),s:1,c:o.tank});}
    else if(t==='gable'||t==='chalet'){const ch=t==='chalet',ov=o.ov,rh=o.rise,L=o.rowed?o.d+(o.blank%4===3?.03:.22):o.d*(ch?1.22:1.06);
      gables.push({x:o.x,y:y+o.h-.02,z:o.z,sx:o.w*ov,sy:rh,sz:L,ry:o.ry,c:o.roof});wall(ch?cw:gw,{x:o.x,y:y+o.h-.02,z:o.z,sx:o.w,sy:rh,sz:o.d,ry:o.ry,c:o.body,S:S(o.h-.02),F});
      if(!lite){ridge.push({x:o.x,y:y+o.h+rh-.03,z:o.z,sx:1,sy:1,sz:L+.02,ry:o.ry,c:o.roof});if(Z)for(const s of [-1,1])pipe.push({...at(s*(o.w*ov/2+.03),o.h-.06,0),sx:1,sy:1,sz:L,c:'#6f5a4c'});}
      if(ch){plinths.push({x:o.x,y:y+.3,z:o.z,sx:o.w*1.02,sy:2.2,sz:o.d*1.02,ry:o.ry,c:'#c9c1b2'});balc.push({x:o.x+sn*o.d*.52,y:y+o.h*.62,z:o.z+cs*o.d*.52,sx:o.w*.94,sy:.95,sz:.95,ry:o.ry,c:'#6b4a35'});}}
    else if(t==='mansard'){const rh=o.rise,L=o.d+.04;mans.push({x:o.x,y:y+o.h-.02,z:o.z,sx:o.w*o.ov,sy:rh,sz:L,ry:o.ry,c:o.roof});wall(mw,{x:o.x,y:y+o.h-.02,z:o.z,sx:o.w,sy:rh,sz:o.d+.02,ry:o.ry,c:o.body,S:S(o.h-.02),F});
      for(const s of [-1,1]){caps.push({...at(s*(o.w/2+.08),o.h-.06,0),sx:.42,sy:.2,sz:L,c:'#cfc4aa'});if(!lite)pipe.push({...at(s*(o.w*o.ov/2+.1),o.h+.05,0),sx:1,sy:1,sz:L,c:'#7a6a5c'});}}
    else{const rh=o.rise;hips.push({x:o.x,y:y+o.h-.1+rh/2,z:o.z,sx:o.w*.56,sy:rh,sz:o.d*.56,ry:o.ry,c:o.roof});if(Z&&!lite)for(const s of [-1,1])pipe.push({...at(s*o.w*.565,o.h-.13,0),sx:1,sy:1,sz:o.d*1.12,c:'#6f5a4c'});}
    // a bay window: a piece of wall of its own that hangs from the front, on a stone foot, with a small roof
    if(o.oriel&&o.face!==undefined){const q=o.oriel,h=q.n*fh,out=o.w/2+.36,W2=code({...o.win,g:1,p:9,w:Math.min(q.w-.5,1.15),bars:1,shut:0,jit:0,frame:o.win.frame===6?1:o.win.frame},{...o,blank:0},true);
      bodies.push({...at(out,fh+h/2,q.u),sx:.8,sy:h,sz:q.w,c:q.c,S:[kind+q.n*10,fh,h/2,seed+5],F:[o.face,0,0,0],W:W2});
      hips.push({...at(out-.02,fh+h+.24,q.u),sx:.56,sy:.52,sz:q.w*.6,c:o.roof});corb.push({...at(out-.06,fh-.16,q.u),sx:.8,sy:.4,sz:q.w*.96,c:'#b9ae95'});}
    col&&col.push([o.x,o.z,Math.max(o.w,o.d)*.62]);yield;}
  (map.houses??=[]).push(...list);
  const box=()=>new THREE.BoxGeometry(1,1,1),wm=wallMat(nep),walls=(g,l)=>{if(!l.length)return;const a=new Float32Array(l.length*4),f=new Float32Array(l.length*4),w=new Float32Array(l.length*4);l.forEach((q,i)=>{a.set(q.S,i*4);f.set(q.F,i*4);if(q.W)w.set(q.W,i*4);});g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aW',new THREE.InstancedBufferAttribute(w,4));l.at=new THREE.InstancedBufferAttribute(f,4);g.setAttribute('aF',l.at);scene.add(inst(g,wm,l));};
  yield;walls(box(),bodies);yield;walls(gableWall(OV),gw);yield;if(mw.length)walls(mansardWall(1.05),mw);walls(gableWall(1.32),cw);const put=(g,m,l,sh=true)=>{if(l.length)scene.add(inst(g,m,l,sh));},rm=()=>nep?tiled(std('#ffffff',{roughness:.5,metalness:.2,surf:-1}),0,0,true):tiled(std('#ffffff',{grain:.5,bump:.4,span:3.1}));
  yield;put(hipGeo(),rm(),hips);yield;put(gableRoof(),rm(),gables);if(mans.length)put(mansardRoof(),rm(),mans);if(caps.length)put(box(),std('#ffffff',{span:1.7,grain:.3,bump:.3}),caps);if(corb.length)put(mergeSoft([new THREE.BoxGeometry(1,.4,1).translate(0,.3,0),new THREE.BoxGeometry(.7,.35,.82).translate(-.15,-.05,0),new THREE.BoxGeometry(.35,.3,.6).translate(-.32,-.35,0)]),std('#ffffff',{span:1.7,grain:.4}),corb);
  yield;put(box(),std('#ffffff',{surf:LAYER.concrete,span:3.1,grain:.9}),slabs);yield;
  // a low wall round the roof
  put(mergeSoft([[0,.5,1,.05],[0,-.5,1,.05],[.5,0,.05,1],[-.5,0,.05,1]].map(([x,z,w,d])=>new THREE.BoxGeometry(w,1,d).translate(x*.95,.5,z*.95))),std('#ffffff',{span:2.2}),para,false);
  put(box(),std('#ffffff',{surf:LAYER.stone,span:1.7,grain:.9}),plinths);
  put(balcony(),std('#ffffff',{surf:LAYER.planks,span:.9,grain:.9,bump:1.2}),balc);
  put(new THREE.CylinderGeometry(.1,.1,1,6,1,false).rotateX(Math.PI/2),std('#ffffff',{flatShading:false}),ridge,false);put(new THREE.CylinderGeometry(.075,.075,1,7,1,false,Math.PI*.5,Math.PI).rotateX(Math.PI/2),std('#ffffff',{roughness:.5,metalness:.3,surf:-1,flatShading:false,side:THREE.DoubleSide}),pipe,false);
  put(tank(lite),std('#ffffff',{roughness:.5,flatShading:false,surf:-1}),tanks);
  night.push(k=>{NIGHT.value=k;});
}
// tells the walls where the front of a house is, so that no window sits behind its door
export function frontage(o,side,u,half,kind){for(const [l,i] of o.parts||[]){if(!l.at)continue;l.at.setXYZW(i,side,u,half,kind);l.at.needsUpdate=true;}}
function balcony(){const P=[],B=(w,h,d,x,y,z)=>P.push(new THREE.BoxGeometry(w,h,d).translate(x,y,z));B(1,.12,1,0,-.44,.1);B(1,.1,.1,0,.42,.55);B(1,.07,.07,0,-.26,.55);const n=GFX.lite?9:17;for(let i=0;i<n;i++)B(.72/n,.66,.04,-.5+(i+.5)/n,.07,.55);for(const s of [-1,1]){B(.02,.1,1,s*.49,.42,.1);for(let i=0;i<4;i++)B(.012,.66,.14,s*.49,.07,-.3+i*.24);}return mergeSoft(P);}
// a black water tank with ribs and a lid
function tank(lite){if(lite)return new THREE.LatheGeometry([[.6,0],[.62,1.02],[.24,1.24],[.24,1.33],[0,1.34]].map(p=>new THREE.Vector2(...p)),8);return new THREE.LatheGeometry([[0,0],[.58,0],[.6,.05],[.6,.3],[.63,.33],[.63,.4],[.6,.43],[.6,.68],[.63,.71],[.63,.78],[.6,.81],[.6,1.02],[.5,1.16],[.24,1.24],[.24,1.33],[0,1.34]].map(p=>new THREE.Vector2(...p)),18);}
/* ---------- shop windows ---------- */
// instanced boxes, turned with their front to +z: behind the glass a room with shelves full of goods, lit after dark
// what is sold: 1 clothes on rails and figures, 2 bread and cakes under warm lamps, 3 pictures on white walls, 4 watches and glass, dark with bright cases, 5 a room with tables
const ROOMS=`if(vFr>1.5&&vFr<5.5){float e1=hh(vec2(floor(w.x/.9),vSd*40.)),e2=hh(vec2(floor(w.x/.12),vSd*90.));bool back=m_==t.z;
          if(vFr<2.5){rm=vec3(.44,.42,.38);float g_=step(.7,w.y)*step(w.y,1.45+.12*e2);if(back)rm=mix(rm,mix(vec3(.10,.11,.14),mix(vec3(.42,.36,.28),vec3(.30,.10,.09),step(.7,e2)),step(.45,e2))*(.7+.5*fract(w.x/.12)),g_*step(.35,e1));rm*=1.-.8*step(abs(w.y-1.56),.018);}
          else if(vFr<3.5){float sh=step(abs(fract(w.y/.55)-.08),.05);rm=mix(vec3(.38,.25,.14),vec3(.16,.09,.05),sh);vec2 g=vec2(w.x/.24,w.y/.55),f=fract(g)-vec2(.5,.3);float k=hh(floor(g)+vSd*30.);rm=mix(rm,mix(vec3(.50,.27,.10),vec3(.62,.44,.2),k),step(length(f*vec2(1.,1.5)),.36)*step(.15,k)*step(.5,w.y)*step(w.y,2.2));}
          else if(vFr<4.5){rm=vec3(.62,.61,.57);vec2 f=abs(vec2(fract(w.x/1.05)-.5,(w.y-1.5)/1.3));rm=mix(rm,mix(mix(vec3(.12,.2,.3),vec3(.5,.3,.12),e1),vec3(.7,.66,.5),smoothstep(-.2,.3,sin(w.x*7.+e1*20.)*sin(w.y*5.+e1*9.))),step(max(f.x,f.y),.3));rm=mix(rm,vec3(.05),step(max(f.x,f.y),.33)*step(.3,max(f.x,f.y)));}
          else{rm=mix(vec3(.10,.085,.075),vec3(.17,.14,.11),step(.5,fract(w.x/1.6)));float cs_=step(.12,fract(w.x/1.1)),g_=step(.72,w.y)*step(w.y,1.3)*cs_;rm=mix(rm,vec3(.05,.045,.05),step(w.y,.72)*cs_);vec2 g=w/vec2(.13,.19),f=fract(g)-.5;float k=hh(floor(g)+vSd*20.);rm=mix(rm,vec3(.30,.26,.20),g_);rm=mix(rm,mix(vec3(.75,.62,.32),vec3(.75,.76,.78),step(.5,k)),g_*step(.3,k)*smoothstep(.24,.17,length(f*vec2(1.,1.4))));rm+=vec3(.16,.13,.09)*smoothstep(.45,.0,abs(w.y-2.1));}
        }else if(vFr>5.5){rm=mix(vec3(.40,.33,.25),vec3(.22,.13,.08),step(w.y,1.1));}`;
export function shopGlass(night){const lite=GFX.lite,m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.07,metalness:0,envMapIntensity:1.1}),k={value:0};m.userData.std=0;night.push(q=>{k.value=q;});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uK:k,uSkT:SKY.top,uSkH:SKY.hor});s.vertexShader='varying vec3 vRd;varying vec2 vP;flat varying vec3 vSz;flat varying float vSd,vFr;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));mat3 rm=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vRd=(w.xyz-cameraPosition)*rm;vP=(position.xy+.5)*sc.xy;vSz=sc;vSd=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);vFr=step(.5,normal.z)*(1.+floor((sc.z-.05)/.002+.5));}`);
    s.fragmentShader='varying vec3 vRd;varying vec2 vP;flat varying vec3 vSz;flat varying float vSd,vFr;uniform float uK;uniform vec3 uSkT,uSkH;\n'+FRAG+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 emc=vec3(0.),rf=vec3(0.);diffuseColor.rgb=vec3(.05);if(vFr>.5){vec3 rd=normalize(vRd),d=vec3(rd.xy,max(.03,-rd.z));vec3 rm=vec3(.09,.08,.07);${lite?'{float g_=hh(floor(vP*vec2(5.5,2.5))+vSd*60.),h_=step(.16,fract(vP.y*2.5))*step(fract(vP.y*2.5),.5+.4*g_)*step(.12,fract(vP.x*5.5));rm=vFr<1.5?mix(vec3(.10,.075,.055),mix(vec3(.34,.15,.09),vec3(.17,.23,.21),step(.5,g_)),h_):vFr<2.5?mix(vec3(.33,.31,.28),vec3(.10,.10,.12),h_*step(.5,g_)):vFr<3.5?mix(vec3(.24,.15,.08),vec3(.42,.25,.11),h_):vFr<4.5?vec3(.46,.45,.42):vFr<5.5?vec3(.09,.08,.075):mix(vec3(.28,.22,.16),vec3(.14,.09,.06),step(vP.y,.7));rm*=.8+.25*vP.y;}':`vec3 b=vec3(vSz.x+.8,vSz.y+.9,2.6),p=vec3(vP+vec2(.4,.7),0.);vec3 t=vec3(((d.x>0.?b.x:0.)-p.x)/d.x,((d.y>0.?b.y:0.)-p.y)/d.y,b.z/d.z);float m_=min(t.x,min(t.y,t.z));vec3 q=p+d*m_;vec2 w=m_==t.z?q.xy:vec2(q.z,q.y);
        if(m_==t.y)rm=d.y>0.?vec3(.5,.47,.42)+vec3(2.4,2.1,1.6)*smoothstep(.14,.09,length(fract(vec2(q.x/1.1,q.z/1.2))-.5)):vec3(.2,.14,.1);else{vec2 g=vec2(w.x/.17,w.y/.4),id=floor(g),f=fract(g);float e=hh(id+vSd*50.),hg=.45+.42*hh(id*1.7+3.);vec3 it=mix(mix(vec3(.42,.16,.1),vec3(.14,.2,.25),step(.35,e)),mix(vec3(.5,.41,.27),vec3(.17,.25,.15),step(.8,e)),step(.6,e));rm=mix(vec3(.1,.075,.055),it*(.6+.5*fract(e*7.)),step(.08,f.x)*step(f.x,.92)*step(.07,f.y)*step(f.y,hg));rm=mix(rm,vec3(.33,.24,.16),step(f.y,.07));
${ROOMS}}
        // a few things stand right behind the pane
        if(vFr<1.5||vFr>5.5){vec3 q2=p+d*(.35/d.z);vec2 g=vec2(q2.x/.34,(q2.y-.7)/.42);float e=hh(vec2(floor(g.x),4.)+vSd*70.),hg=.4+.6*hh(vec2(floor(g.x),9.)+vSd*20.);if(g.y>0.&&g.y<hg&&abs(fract(g.x)-.5)<.3*(1.-.3*g.y/hg)&&e>.3)rm=mix(vec3(.5,.36,.2),mix(vec3(.45,.13,.08),vec3(.55,.52,.44),step(.7,e)),step(.5,e))*(.75+.4*(1.-g.y));}
        rm*=.35+.4*(1.-q.z/b.z);`}
        vec3 r=reflect(rd,vec3(0.,0.,1.));float F=.05+.95*pow(1.-clamp(-rd.z,0.,1.),5.);rf=across(r,uSkH,uSkT)*F;diffuseColor.rgb=rm*(1.-F);vec3 l_=rm*2.6+vec3(.06);l_/=1.+l_*(vFr>1.5?1.9:.4);l_*=.85;emc=l_*vec3(1.,.84,.62)*max(uK*1.05,.16);}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emc+rf;');};
  m.customProgramCacheKey=()=>'shop2'+(lite?'l':'');return m;}

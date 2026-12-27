import * as THREE from 'three';
import {SERVER} from '../server.js?v=24';
import {crew,Person,SKIN,HAIR} from './human.js?v=24';
import {model,KIND} from './vehicles.js?v=24';
import {PLANS,ID} from './build.js?v=24';
import {PLOTS,plotAt} from './naya.js?v=24';
import {ss,bake} from './common.js?v=24';
import {GK} from './guns.js?v=24';
// The friends' side of the world: signing in, seeing each other move, homes that everybody on the street sees, talking.
// Without a server address none of this is shown and the world works as before.
const LOCAL_=/^http:\/\/localhost:\d+$/,KEY='bg-friends',SIN=[0,1,0,-1],COS=[1,0,-1,0];
const base=()=>{const q=new URLSearchParams(location.search);if(q.has('debug')&&LOCAL_.test(q.get('srv')||''))return q.get('srv');return /^https:\/\/[a-z0-9.-]+$/i.test(SERVER)?SERVER:'';};
/* ---------- clothes in one number ---------- */
const BITS=['fem','long','sleeve','cap','glasses','pack','skirt','beanie','topi','scarf'];const HT=['hair','long','bun'];
export function lookOf(o={}){const s=o.st??38,on=b=>!!(s>>BITS.indexOf(b)&1),h=HT[(s>>10)%4%3],W=[];const hat=on('cap')?'cap':on('beanie')?'beanie':on('topi')?'topi':'';if(hat&&h==='hair')W.push(hat);else{W.push(h);if(hat)W.push(hat);}for(const w of ['glasses','pack','skirt','scarf'])if(on(w))W.push(w);return {skin:o.skin||'#c08a62',hair:o.hair||'#1d1713',shirt:o.shirt||'#d9633b',pants:o.pants||'#2b3346',shoe:o.shoe||'#f4efe6',extra:o.extra||'#3f6a8a',fem:on('fem'),long:on('long'),sleeve:on('sleeve'),wear:W};}
export const bit=(s,b,v)=>{const m=1<<BITS.indexOf(b);return v===undefined?!!(s&m):v?s|m:s&~m;};
export const hairType=(s,v)=>v===undefined?(s>>10)%4%3:(s&~(3<<10))|v<<10;
export {SKIN,HAIR};
/* ---------- the house a plot starts with ---------- */
export function starter(i,k){const p=PLOTS[i],P=PLANS.find(q=>q.id===k)||PLANS[[2,0,1,1,2,0][i]],r=i%2?1:3,cs=COS[r],sn=SIN[r],cx=p.x+15.5-(i%2?-1:1)*2,cz=p.z+15.5,L=new Map(),swap=k?{}:{[ID.plaster]:[ID.plaster,ID.blue,ID.ochre,ID.plaster,ID.ochre,ID.plaster][i],[ID.concrete]:i===4?ID.plaster:ID.concrete,[ID.ochre]:i===3?ID.blue:ID.ochre,[ID.slate]:i===1?ID.tile:ID.slate,[ID.brick]:i===3?ID.plaster:ID.brick};
  const at=(x,z)=>{const a=x+.5-P.w/2,b=z+.5-P.d/2;return [Math.floor(cx+a*cs+b*sn),Math.floor(cz-a*sn+b*cs)];},put=(x,y,z,b,q=0)=>{const [X,Z]=at(x,z);if(X<p.x||Z<p.z||X>=p.x+30||Z>=p.z+30)return;const kk=X+','+y+','+Z;L.delete(kk);if(b)L.set(kk,[X,y+3,Z,(swap[b]||b)+((q+r)%4)*64]);};
  P.make(put,ID);const m=P.door||P.w>>1;for(let z=-3;z>-12;z--)for(const x of [m,m-(P.w%2?0:1)])put(x,0,z,ID.cobble);for(const z of [-5,-9])for(const x of [m-2,m+2]){put(x,1,z,ID.fence);put(x,2,z,ID.lantern);}for(const [x,z] of [[-3,1],[-3,4],[P.w+2,2]])put(x,1,z,ID.plant);return [...L.values()];}

export class Net{
  constructor(h){this.h=h;this.url=base();this.me=null;this.ws=null;this.on=false;this.seats=[];this.F=new Map();this.homes=new Map();this.chat=[];this.board=[];this.best=[];this.it=-1;this.out=[];this.held=[];this.tP=0;this.last='';this.back=1;this.voice=null;this.tag=document.createElement('div');this.tag.id='names';document.body.append(this.tag);
    try{this.me=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}if(this.me&&this.url)this.connect();}
  get ready(){return !!this.url;}
  // what came in while a place was being built
  flush(){const L=this.held;this.held=[];for(const m of L)this.got(m);}
  async post(path,body,auth){const r=await fetch(this.url+path,{method:'POST',headers:{'content-type':'application/json',...(auth?{authorization:'Bearer '+this.me.t}:{})},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'offline');return j;}
  keep(){try{this.me?localStorage.setItem(KEY,JSON.stringify(this.me)):localStorage.removeItem(KEY);}catch(e){}}
  async enter(path,body){const j=await this.post(path,body);this.me={t:j.token,name:j.name,seat:j.seat};this.keep();this.connect();return j;}
  leave(){if(this.me)this.post('/logout',{},true).catch(()=>{});this.end();}
  end(){this.talk(false);this.me=null;this.keep();this.on=false;clearTimeout(this.rt);const w=this.ws;this.ws=null;w&&w.close();for(const f of this.F.values())this.drop(f);this.F.clear();this.seats=[];this.homes.clear();this.h.homes();this.h.change();}
  connect(){clearTimeout(this.rt);if(!this.me)return;const w=this.ws=new WebSocket(this.url.replace(/^http/,'ws')+'/live',['street','t.'+this.me.t]);let opened=false;
    w.onopen=()=>{opened=true;this.back=1;};w.onmessage=e=>{if(this.ws!==w||e.data==='pong')return;let m;try{m=JSON.parse(e.data);}catch(q){return;}if(this.h.busy&&this.h.busy()){this.held.push(m);return;}this.got(m);};
    w.onclose=()=>{if(this.ws!==w)return;this.on=false;for(const f of this.F.values())f.on=false;this.h.change();if(this.gone){this.gone=false;return;}
      // refused before it opened, twice in a row: the session has ended, sign in again
      if(!opened&&(this.no=(this.no||0)+1)>3&&navigator.onLine){this.no=0;this.check();}this.back=Math.min(30,this.back*1.7);this.rt=setTimeout(()=>this.connect(),this.back*1000);};}
  async check(){try{await this.post('/me',{},true);}catch(e){if(e.message==='sign in'){this.end();this.h.toast('Please sign in again');}}}
  send(m){if(this.on&&this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(m));}
  name(s){const q=this.seats.find(x=>x.seat===s);return q?q.name:'';}
  friend(s){let f=this.F.get(s);if(!f)this.F.set(s,f={seat:s,q:[],on:false,look:{},map:'',veh:'',tag:null});return f;}
  setSeats(L){this.seats=L;for(const s of L){if(s.seat===this.me.seat)continue;const f=this.friend(s.seat);f.name=s.name;f.look=s.look;f.on=s.on;if(f.p)f.p.dress(lookOf(s.look));}for(const [k,f] of this.F)if(!L.some(s=>s.seat===k)){this.drop(f);this.F.delete(k);}}
  got(m){const h=this.h;switch(m[0]){
    case 'hi':{const d=m[1];this.on=true;this.no=0;this.me.name=d.name;this.me.seat=d.seat;this.me.owner=d.owner;this.keep();this.look=d.look;this.setSeats(d.seats);this.homes=new Map(d.homes.map(([s,b])=>[s,b]));this.chat=d.chat;this.board=d.board;this.best=d.best;this.it=d.it;h.hello(d);h.hunt(d.hunt);if(d.game)h.game(['g','go',d.game]);
      if(!(this.homes.get(d.seat)||[]).length)this.giveStarter();h.homes();h.change();if(this.voice)this.greet();break;}
    case 'seats':this.setSeats(m[1]);h.homes();h.change();break;
    case 'in':{const f=this.friend(m[1]);f.on=true;const s=this.seats.find(x=>x.seat===m[1]);if(s)s.on=true;h.toast(this.name(m[1])+' is here');h.sfx.chime(2);h.change();this.last='';if(this.voice)setTimeout(()=>this.greet(m[1]),900);break;}
    case 'out':{const f=this.F.get(m[1]);if(f){f.on=false;this.drop(f);}const s=this.seats.find(x=>x.seat===m[1]);if(s)s.on=false;this.unpeer(m[1]);h.change();break;}
    case 'p':{const f=this.friend(m[1]);f.on=true;const now=performance.now(),s={map:m[2],x:m[3],y:m[4],z:m[5],yaw:m[6],a:m[7],veh:m[8],c:m[9],sp:m[10],pitch:m[11],roll:m[12],t:now},q=f.q,l=q[q.length-1];
      // times are taken from the clock of the sender, so that a message that was held up on the way does not show as a jerk
      if(m.length>17&&m[14]){const o=now-m[14];f.off=f.off===undefined||Math.abs(o-f.off)>1500?o:o<f.off?o:f.off+(o-f.off)*.015;s.t=m[14]+f.off;f.with=m[15];f.wi=m[16];f.rs=m[17];f.r0=m[18];}else{f.with=-1;f.rs=-1;}
      if(l){if(f.map!==s.map||Math.hypot(s.x-l.x,s.z-l.z)>60||s.t<l.t-1500)q.length=0;else{if(s.t<=l.t)break;s.yaw=l.yaw+Math.atan2(Math.sin(s.yaw-l.yaw),Math.cos(s.yaw-l.yaw));if(s.t-l.t>420)l.t=s.t-120;}}f.map=s.map;q.push(s);if(q.length>14)q.shift();break;}
    case 'c':this.chat.push(m.slice(1));if(this.chat.length>80)this.chat.shift();if(m[1]!==this.me.seat){h.sfx.beep(true);h.said(m[2],m[3]);}h.change('chat');break;
    case 'w':this.board.push(m.slice(1));if(m[3]===this.me.seat&&m[2]!==this.me.seat){h.sfx.chime(0);h.said(m[4],m[5]);}h.change('board');break;
    case 'e':{const f=this.F.get(m[1]);if(!f)break;if(m[2]==='pop'){if(f.map===h.map().id&&f.x!==undefined)h.pop(f.x,f.y+1,f.z,f.sp||0,f.yaw||0);}else f.emote=m[2]||null;break;}
    case 'l':{const f=this.F.get(m[1]),s=this.seats.find(x=>x.seat===m[1]);if(s)s.look=m[2];if(f){f.look=m[2];if(f.p)f.p.dress(lookOf(m[2]));}h.change();break;}
    case 'b':{const L=this.homes.get(m[1])||[];this.homes.set(m[1],L.concat(m[2]));h.edits(m[1],m[2]);break;}
    case 'x':this.homes.set(m[1],[]);h.homes();break;
    case 'r':{const [,r,s,ms]=m,b=this.best.find(x=>x[0]===r&&x[1]===s);b?b[2]=ms:this.best.push([r,s,ms]);if(s!==this.me.seat)h.toast(`${this.name(s)}: ${(ms/1000).toFixed(1)} s`);h.change();break;}
    case 't':this.it=m[1];h.tagged(m[1],m[2]);h.change();break;
    case 'k':h.poke(m[1],m[2],m.slice(3));break;
    case 'z':h.zoo(m[1],m[2]);break;
    case 'y':h.saw(this.F.get(m[1]),m.slice(2));break;
    case 'f':h.fight(m[1],m[2],m.slice(3));break;
    case 'n':h.hunt(m[1]);h.change();break;
    case 'g':h.game(m);break;
    case 'v':this.signal(m[1],m[2]);break;
    case 'a':if(m[1]==='reset')h.reset(this.name(m[2]),m[3]);break;
    case 'bye':this.gone=m[1]==='elsewhere';if(m[1]==='out')this.end();h.toast(m[1]==='elsewhere'?'Playing on another screen':'Signed out');h.change();break;}}
  /* ---------- my plot ---------- */
  giveStarter(k){const p=PLOTS[this.me.seat],L=[];for(const [x,y,z,v] of starter(this.me.seat,k))L.push(x-p.x,y,z-p.z,v);this.homes.set(this.me.seat,L);for(let i=0;i<L.length;i+=3600)this.send(['b',L.slice(i,i+3600)]);}
  again(k){this.send(['x']);this.homes.set(this.me.seat,[]);setTimeout(()=>{this.giveStarter(k);this.h.homes();},300);}
  edit(x,y,z,v){if(!this.on)return;const p=plotAt(x+.5,z+.5);if(!p||p.i!==this.me.seat)return;const e=[x-p.x,y,z-p.z,v===undefined?-1:v];this.out.push(...e);const L=this.homes.get(p.i);if(L)L.push(...e);}
  may(x,z){const p=plotAt(x+.5,z+.5);return !p||this.on&&p.i===this.me.seat;}
  // everything that stands on the six plots right now: [seat, blocks in map coordinates]
  street(){const o=[];for(const p of PLOTS){if(!this.on){if(!this.me)o.push([p.i,starter(p.i)]);else if(this.homes.has(p.i))o.push([p.i,this.abs(p.i)]);continue;}if(this.homes.has(p.i))o.push([p.i,this.abs(p.i)]);}return o;}
  abs(i,L=this.homes.get(i)||[]){const p=PLOTS[i],m=new Map();for(let k=0;k+3<L.length;k+=4)m.set(L[k]+','+L[k+1]+','+L[k+2],[L[k]+p.x,L[k+1],L[k+2]+p.z,L[k+3]]);return [...m.values()];}
  /* ---------- friends on the screen ---------- */
  drop(f){if(f.p&&crew)crew.remove(f.p);f.p=null;f.with=-1;if(f.g){f.g.parent&&f.g.parent.remove(f.g);f.g=null;f.v=null;f.gk='';}if(f.tag){f.tag.remove();f.tag=null;}f.q.length=0;}
  attach(){for(const f of this.F.values()){f.p=null;f.g=null;f.v=null;f.gk='';}this.last='';}
  // friends who drive something here, and which of their seats are taken
  hosts(){const id=this.h.map().id,o=[];if(this.on)for(const f of this.F.values())if(f.on&&f.map===id&&f.v&&f.g&&f.g.visible)o.push(f);return o;}
  taken(f){const T=new Set();for(const g of this.F.values())if(g!==f&&g.on&&g.with===f.seat)T.add(g.wi);return T;}
  riders(){const o=[],id=this.h.map().id;if(this.on&&this.me)for(const f of this.F.values())if(f.on&&f.map===id&&f.with===this.me.seat)o.push(f);return o;}
  update(dt,t){const h=this.h,P=h.player,mapId=h.map().id,ride=h.fleet.ride,mine=ride&&ride.f?ride:null;
    if(this.on){// where I am, about nine times a second, and only when something changed; a little more often with friends on board, seldom when a friend drives
      if((this.tP-=dt)<0){const v=P.veh,crowd=v?this.riders().length:0;this.tP=mine?.4:crowd?.075:.11;const x=v?v.x:P.pos.x,y=v?v.y:P.pos.y,z=v?v.z:P.pos.z,a=v?'':P.fig?P.fig.a:'idle',[rs,r0]=v?h.radio():[-1,0],
          m=['p',mapId,+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),+P.yaw.toFixed(3),ANIM.indexOf(a)+(v||!h.tool?0:(q=>64*(q%8)+1024*(q>>3))(Math.max(0,TOOL.indexOf(h.tool()||'')))+(h.gone()?512:0)),v?v.name:P.mode==='fly'?'wing':P.chuted?'chute':'',v?v.color||'#d9633b':P.chuted?(this.look||{}).shirt||'#d9633b':'',+P.speed.toFixed(1),v?+(-v.pitch).toFixed(2):0,v?+(v.roll+v.lean).toFixed(2):+(P.bank||0).toFixed(2),0,mine?mine.f.seat:-1,mine?mine.i:0,rs,r0],s=JSON.stringify(m);if(s!==this.last||(this.quiet=(this.quiet||0)+1)>30){this.last=s;this.quiet=0;m[12]=Math.round(performance.now());this.send(m);}}
      if(this.out.length&&(this.tO=(this.tO||0)-dt)<0){this.tO=.15;for(let i=0;i<this.out.length;i+=3600)this.send(['b',this.out.slice(i,i+3600)]);this.out=[];}
      if((this.tK=(this.tK||25)-dt)<0){this.tK=25;if(this.ws.readyState===1)this.ws.send('ping');}}
    const now=performance.now()-165;
    for(const f of this.F.values()){const q=f.q;if(!f.on||!q.length||f.map!==mapId){if(f.p)f.p.on=false;if(f.g)f.g.visible=false;if(f.tag)f.tag.className='';f.here=false;continue;}f.here=true;
      // a smooth curve through the last places, and a short guess ahead when a message is late
      let i=q.length-1;while(i>0&&q[i].t>now)i--;const a=q[i],b=q[Math.min(q.length-1,i+1)],z0=q[Math.max(0,i-1)],n1=q[Math.min(q.length-1,i+2)],dT=Math.max(1,b.t-a.t),SL=(k,u,w)=>u===w?0:(w[k]-u[k])/Math.max(1,w.t-u.t);let X=0,Y=0,Z=0,W=0,vx=0,vz=0,wy=0,tilt=0,bank=0;
      if(a===b){const o=Math.max(0,Math.min(260,now-a.t)),k=z0===a?0:1;vx=SL('x',z0,a)*k;vz=SL('z',z0,a)*k;wy=SL('yaw',z0,a)*k;X=a.x+vx*o;Y=a.y+SL('y',z0,a)*k*o*.6;Z=a.z+vz*o;W=a.yaw+wy*o;tilt=a.pitch;bank=a.roll;if(now-a.t>420)vx=vz=wy=0;}
      else{const u=Math.max(0,Math.min(1,(now-a.t)/dT)),u2=u*u,u3=u2*u,H=k=>{const ma=(z0===a?SL(k,a,b):SL(k,z0,b))*dT,mb=(n1===b?SL(k,a,b):SL(k,a,n1))*dT;return [(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*ma+(3*u2-2*u3)*b[k]+(u3-u2)*mb,((6*u2-6*u)*a[k]+(3*u2-4*u+1)*ma+(6*u-6*u2)*b[k]+(3*u2-2*u)*mb)/dT];};[X,vx]=H('x');[Y]=H('y');[Z,vz]=H('z');[W,wy]=H('yaw');tilt=a.pitch+(b.pitch-a.pitch)*u;bank=a.roll+(b.roll-a.roll)*u;}
      f.x=X;f.y=Y;f.z=Z;f.yaw=W;f.sp=b.sp;f.last=b;const k=f.with>=0?'':b.veh,K=KIND[k],key=k+(k?b.c:'');
      if(key!==(f.gk||'')){if(f.g)f.g.parent&&f.g.parent.remove(f.g);f.g=null;f.v=null;f.gk=key;if(k==='wing')f.g=h.wing(b.c||'#3fb6a8');else if(k==='chute')f.g=h.chute(b.c||'#d9633b');else if(K){const m=model(k,b.c||'#d9633b',{tune:1}),g=new THREE.Group(),body=bake(m.g,false);g.add(body);f.g=g;f.v={k:K,name:k,g,b:body,M:m.M,x:X,y:Y,z:Z,yaw:W,vx:0,vy:0,vz:0,sp:0,steer:0,pitch:0,roll:0,lean:0,slip:0,rpm:0,load:0,gas:0,t:0,ax:0,yr:0,grounded:true,onRoad:false,snd:!!K.engine,color:b.c,friend:f};}if(f.g)h.scene().add(f.g);}
      if(f.g){f.g.visible=true;f.g.position.set(X,Y,Z);f.g.rotation.set(k==='wing'||k==='chute'?0:tilt||0,W,bank||0,'YXZ');}
      const v=f.v;if(v){const e=Math.min(1,dt*8),sn=Math.sin(W),cs=Math.cos(W),sp=(vx*sn+vz*cs)*1000,ax=(sp-v.sp)/Math.max(dt,.004);v.vy+=((Y-v.y)/Math.max(dt,.004)-v.vy)*e;v.x=X;v.y=Y;v.z=Z;v.yaw=W;v.vx=vx*1000;v.vz=vz*1000;v.ax+=(Math.max(-26,Math.min(26,ax))-v.ax)*Math.min(1,dt*5);v.sp=sp;v.yr+=(-wy*1000-v.yr)*e;v.pitch=-tilt;v.lean=bank;v.t+=dt;v.slip+=(Math.min(2,Math.abs(vx*cs-vz*sn)*350)-v.slip)*e;
        const q=Math.min(1,Math.abs(sp)/5.5);v.steer+=((q>.1?Math.max(-1,Math.min(1,v.yr*(1+Math.abs(sp)*.03)/((K.turn||1.4)*q)*Math.sign(sp||1))):0)-v.steer)*e;v.load=Math.max(0,Math.min(1,.25+v.ax*.07));v.onRoad=h.surf(X,Z)===2;h.fleet.animate(v,dt,h.env());}
    }
    // two who sat down on the same seat in the same moment: the later number moves over
    if(mine)for(const g of this.F.values())if(g.on&&g.with===mine.f.seat&&g.wi===mine.i&&g.seat<this.me.seat){const T=this.taken(mine.f),n=mine.f.v?mine.f.v.k.pax.length:0;let i=0;while(i<n&&T.has(i))i++;if(i<n)mine.i=i;else h.fleet.exit();break;}
    // tag: whoever is it only has to touch
    if(this.on&&this.it===this.me.seat&&(this.tT=(this.tT||0)-dt)<0)for(const f of this.F.values())if(f.on&&f.map===mapId&&f.x!==undefined&&Math.hypot(f.x-P.pos.x,f.y-P.pos.y,f.z-P.pos.z)<(P.veh?4.2:2)){this.tT=2.5;this.send(['t',f.seat]);break;}}
  // after everything has moved: the people, each on the right seat of the right vehicle, and their names
  people(){const h=this.h,P=h.player,F=h.fleet,cam=h.camera,V=this.v3??=new THREE.Vector3(),own=F.cur?this.me&&this.me.seat:F.ride&&F.ride.f?F.ride.f.seat:-2;
    for(const f of this.F.values()){if(!f.here||!f.last)continue;if(f.away){if(f.p)f.p.on=false;if(f.g)f.g.visible=false;if(f.tag)f.tag.className='';f.tool='';continue;}if(!f.p&&crew)f.p=crew.add(lookOf(f.look),{hero:true,s:1.05});const b=f.last,p=f.p;let v=f.v,st=v?v.k.seat:null;
      if(f.with>=0){v=this.me&&f.with===this.me.seat?F.cur:(this.F.get(f.with)||{}).v||null;st=v&&v.k.pax?v.k.pax[f.wi]||null:null;if(v){f.x=v.x;f.y=v.y;f.z=v.z;f.yaw=v.yaw;f.sp=Math.abs(v.sp);}}
      if(p){if(v||f.with>=0||f.g){f.tool='';p.up=null;p.upk=0;}if(v||f.with>=0){p.on=!!st;if(st){p.M=f.m4??=new THREE.Matrix4();F.seat(v,st,p.M).multiply(F.scaled(1.05*(v.k.small||1)));p.x=f.x;p.y=f.y;p.z=f.z;p.play(f.with>=0&&v.k.lap||v.k.pose||'sit',.2);}}
        else{p.M=null;p.on=true;p.x=f.x;p.y=f.y;p.z=f.z;p.ry=f.yaw;if(f.g)p.play('hang',.2);else{const n=f.emote&&b.sp<.5?f.emote:ANIM[b.a%64]||'idle';if(b.sp>.5)f.emote=null;f.tool=TOOL[Math.floor(b.a/64)%8+8*Math.floor(b.a/1024)]||'';if(!(f.slash>performance.now())){p.up=f.tool?UP[f.tool]||(f.fire>performance.now()?'aim':'ready'):null;p.upk=f.tool?1:0;}p.play(n,.22,n==='walk'?Math.max(.5,b.sp/1.5):n==='run'?.52+b.sp*.085:n==='climb'?(b.sp>.4?1:0):1);}}}
      // a name over the head, only when somebody is near and does not sit next to me
      const d=Math.hypot(f.x-cam.position.x,f.y-cam.position.y,f.z-cam.position.z),same=f.seat===own||f.with===own;V.set(f.x,f.y+(v?2.6+Math.max(0,f.with>=0?f.wi+1:0)*.55:2.25),f.z).project(cam);const show=!same&&!f.masked&&d<70&&V.z<1&&Math.abs(V.x)<1&&Math.abs(V.y)<1;if(show){if(!f.tag){f.tag=document.createElement('span');this.tag.append(f.tag);}if(f.tag.textContent!==f.name)f.tag.textContent=f.name;f.tag.className=this.it===f.seat?'on it':'on';f.tag.style.transform=`translate(-50%,-100%) translate(${(V.x*.5+.5)*innerWidth}px,${(-V.y*.5+.5)*innerHeight}px)`;}else if(f.tag)f.tag.className='';
      const pr=this.voice&&this.voice.peers.get(f.seat);if(pr&&pr.el)pr.el.volume=same?1:Math.max(.12,ss(70,8,Math.hypot(f.x-P.pos.x,f.z-P.pos.z)));}
    // who has just got in
    if(F.cur&&this.on){const R=this.riders(),S=this.aboard||new Set();for(const f of R)if(!S.has(f.seat))h.boarded(f);this.aboard=new Set(R.map(f=>f.seat));}else this.aboard=null;}
  /* ---------- talking: directly from browser to browser ---------- */
  async talk(on){if(!on){if(this.voice){for(const s of [...this.voice.peers.keys()]){this.send(['v',s,{bye:1}]);this.unpeer(s);}this.voice.stream.getTracks().forEach(t=>t.stop());this.voice=null;this.h.change();}return;}
    if(this.voice||!this.on)return;const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});this.voice={stream,peers:new Map()};this.greet();this.h.change();}
  greet(s){for(const f of this.F.values())if(f.on&&(s===undefined||f.seat===s))this.send(['v',f.seat,{hello:1}]);}
  peer(s){const V=this.voice;let p=V.peers.get(s);if(p)return p;const c=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});p={c,ice:[]};V.peers.set(s,p);V.stream.getTracks().forEach(t=>c.addTrack(t,V.stream));c.onicecandidate=e=>{if(e.candidate)this.send(['v',s,{ice:e.candidate.toJSON()}]);};c.ontrack=e=>{const a=p.el=new Audio();a.srcObject=e.streams[0];a.autoplay=true;a.play().catch(()=>{});};c.onconnectionstatechange=()=>{if(c.connectionState==='failed')this.unpeer(s);this.h.change();};return p;}
  unpeer(s){const p=this.voice&&this.voice.peers.get(s);if(!p)return;p.c.close();if(p.el)p.el.srcObject=null;this.voice.peers.delete(s);}
  async signal(s,d){if(!this.voice){return;}try{if(d.bye){this.unpeer(s);this.h.change();return;}if(d.hello){if(!d.back)this.send(['v',s,{hello:1,back:1}]);if(this.me.seat<s&&!this.voice.peers.has(s)){const p=this.peer(s);await p.c.setLocalDescription(await p.c.createOffer());this.send(['v',s,{sdp:p.c.localDescription}]);}return;}
      const p=this.peer(s);if(d.sdp){await p.c.setRemoteDescription(d.sdp);for(const i of p.ice.splice(0))await p.c.addIceCandidate(i);if(d.sdp.type==='offer'){await p.c.setLocalDescription(await p.c.createAnswer());this.send(['v',s,{sdp:p.c.localDescription}]);}}else if(d.ice){if(p.c.remoteDescription)await p.c.addIceCandidate(d.ice);else p.ice.push(d.ice);}}catch(e){console.warn('voice',e.message);}}
}
// what a pose number from a friend means
export const poseOf=a=>({n:ANIM[a%64]||'idle',gone:!!(a&512)});
const ANIM=['idle','walk','run','jump','fall','swim','float','hang','sit','wave','dance','dance2','clap','cheer','point','talk','phone','bench','ground','lean','surf','crouch','sneak','climb'],TOOL=['','blade','bow','dart','torch',...GK],UP={blade:'carry',bow:'ready',dart:'ready',torch:'torch'};
void Person;

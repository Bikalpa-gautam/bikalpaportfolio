import * as THREE from 'three';
import {SERVER} from '../server.js?v=10';
import {crew,Person,SKIN,HAIR} from './human.js?v=10';
import {model,KIND} from './vehicles.js?v=10';
import {PLANS,ID} from './build.js?v=10';
import {PLOTS,plotAt} from './naya.js?v=10';
import {ss} from './common.js?v=10';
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
export function starter(i){const p=PLOTS[i],P=PLANS[[2,0,1,1,2,0][i]],r=i%2?1:3,cs=COS[r],sn=SIN[r],cx=p.x+15.5-(i%2?-1:1)*2,cz=p.z+15.5,L=[],swap={[ID.plaster]:[ID.plaster,ID.blue,ID.ochre,ID.plaster,ID.ochre,ID.plaster][i],[ID.concrete]:i===4?ID.plaster:ID.concrete,[ID.ochre]:i===3?ID.blue:ID.ochre,[ID.slate]:i===1?ID.tile:ID.slate,[ID.brick]:i===3?ID.plaster:ID.brick};
  const at=(x,z)=>{const a=x+.5-P.w/2,b=z+.5-P.d/2;return [Math.floor(cx+a*cs+b*sn),Math.floor(cz-a*sn+b*cs)];},put=(x,y,z,b,q=0)=>{const [X,Z]=at(x,z);if(X<p.x||Z<p.z||X>=p.x+30||Z>=p.z+30)return;L.push([X,y+3,Z,(swap[b]||b)+((q+r)%4)*64]);};
  P.make(put,ID);const m=P.w>>1;for(let z=-3;z>-12;z--)for(const x of [m,m-(P.w%2?0:1)])put(x,0,z,ID.cobble);for(const z of [-5,-9])for(const x of [m-2,m+2]){put(x,1,z,ID.fence);put(x,2,z,ID.lantern);}for(const [x,z] of [[-3,1],[-3,4],[P.w+2,2]])put(x,1,z,ID.plant);return L;}

export class Net{
  constructor(h){this.h=h;this.url=base();this.me=null;this.ws=null;this.on=false;this.seats=[];this.F=new Map();this.homes=new Map();this.chat=[];this.board=[];this.best=[];this.it=-1;this.out=[];this.tP=0;this.last='';this.back=1;this.voice=null;this.tag=document.createElement('div');this.tag.id='names';document.body.append(this.tag);
    try{this.me=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}if(this.me&&this.url)this.connect();}
  get ready(){return !!this.url;}
  async post(path,body,auth){const r=await fetch(this.url+path,{method:'POST',headers:{'content-type':'application/json',...(auth?{authorization:'Bearer '+this.me.t}:{})},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'offline');return j;}
  keep(){try{this.me?localStorage.setItem(KEY,JSON.stringify(this.me)):localStorage.removeItem(KEY);}catch(e){}}
  async enter(path,body){const j=await this.post(path,body);this.me={t:j.token,name:j.name,seat:j.seat};this.keep();this.connect();return j;}
  leave(){if(this.me)this.post('/logout',{},true).catch(()=>{});this.end();}
  end(){this.talk(false);this.me=null;this.keep();this.on=false;clearTimeout(this.rt);const w=this.ws;this.ws=null;w&&w.close();for(const f of this.F.values())this.drop(f);this.F.clear();this.seats=[];this.homes.clear();this.h.homes();this.h.change();}
  connect(){clearTimeout(this.rt);if(!this.me)return;const w=this.ws=new WebSocket(this.url.replace(/^http/,'ws')+'/live',['street','t.'+this.me.t]);let opened=false;
    w.onopen=()=>{opened=true;this.back=1;};w.onmessage=e=>{if(this.ws!==w||e.data==='pong')return;let m;try{m=JSON.parse(e.data);}catch(q){return;}this.got(m);};
    w.onclose=()=>{if(this.ws!==w)return;this.on=false;for(const f of this.F.values())f.on=false;this.h.change();if(this.gone){this.gone=false;return;}
      // refused before it opened, twice in a row: the session has ended, sign in again
      if(!opened&&(this.no=(this.no||0)+1)>3&&navigator.onLine){this.no=0;this.check();}this.back=Math.min(30,this.back*1.7);this.rt=setTimeout(()=>this.connect(),this.back*1000);};}
  async check(){try{await this.post('/me',{},true);}catch(e){if(e.message==='sign in'){this.end();this.h.toast('Please sign in again');}}}
  send(m){if(this.on&&this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(m));}
  name(s){const q=this.seats.find(x=>x.seat===s);return q?q.name:'';}
  friend(s){let f=this.F.get(s);if(!f)this.F.set(s,f={seat:s,q:[],on:false,look:{},map:'',veh:'',tag:null});return f;}
  setSeats(L){this.seats=L;for(const s of L){if(s.seat===this.me.seat)continue;const f=this.friend(s.seat);f.name=s.name;f.look=s.look;f.on=s.on;if(f.p)f.p.dress(lookOf(s.look));}for(const [k,f] of this.F)if(!L.some(s=>s.seat===k)){this.drop(f);this.F.delete(k);}}
  got(m){const h=this.h;switch(m[0]){
    case 'hi':{const d=m[1];this.on=true;this.no=0;this.me.name=d.name;this.me.seat=d.seat;this.me.owner=d.owner;this.keep();this.look=d.look;this.setSeats(d.seats);this.homes=new Map(d.homes.map(([s,b])=>[s,b]));this.chat=d.chat;this.board=d.board;this.best=d.best;this.it=d.it;h.hello(d);
      if(!(this.homes.get(d.seat)||[]).length)this.giveStarter();h.homes();h.change();if(this.voice)this.greet();break;}
    case 'seats':this.setSeats(m[1]);h.homes();h.change();break;
    case 'in':{const f=this.friend(m[1]);f.on=true;const s=this.seats.find(x=>x.seat===m[1]);if(s)s.on=true;h.toast(this.name(m[1])+' is here');h.sfx.chime(2);h.change();this.last='';if(this.voice)setTimeout(()=>this.greet(m[1]),900);break;}
    case 'out':{const f=this.F.get(m[1]);if(f){f.on=false;this.drop(f);}const s=this.seats.find(x=>x.seat===m[1]);if(s)s.on=false;this.unpeer(m[1]);h.change();break;}
    case 'p':{const f=this.friend(m[1]);f.on=true;const s={t:performance.now(),map:m[2],x:m[3],y:m[4],z:m[5],yaw:m[6],a:m[7],veh:m[8],c:m[9],sp:m[10],pitch:m[11],roll:m[12]};if(f.map!==s.map||f.q.length&&Math.hypot(s.x-f.q[f.q.length-1].x,s.z-f.q[f.q.length-1].z)>60)f.q.length=0;f.map=s.map;f.q.push(s);if(f.q.length>12)f.q.shift();break;}
    case 'c':this.chat.push(m.slice(1));if(this.chat.length>80)this.chat.shift();if(m[1]!==this.me.seat){h.sfx.beep(true);h.said(m[2],m[3]);}h.change('chat');break;
    case 'w':this.board.push(m.slice(1));if(m[3]===this.me.seat&&m[2]!==this.me.seat){h.sfx.chime(0);h.said(m[4],m[5]);}h.change('board');break;
    case 'e':{const f=this.F.get(m[1]);if(f)f.emote=m[2]||null;break;}
    case 'l':{const f=this.F.get(m[1]),s=this.seats.find(x=>x.seat===m[1]);if(s)s.look=m[2];if(f){f.look=m[2];if(f.p)f.p.dress(lookOf(m[2]));}h.change();break;}
    case 'b':{const L=this.homes.get(m[1])||[];this.homes.set(m[1],L.concat(m[2]));h.edits(m[1],m[2]);break;}
    case 'x':this.homes.set(m[1],[]);h.homes();break;
    case 'r':{const [,r,s,ms]=m,b=this.best.find(x=>x[0]===r&&x[1]===s);b?b[2]=ms:this.best.push([r,s,ms]);if(s!==this.me.seat)h.toast(`${this.name(s)}: ${(ms/1000).toFixed(1)} s`);h.change();break;}
    case 't':this.it=m[1];h.tagged(m[1],m[2]);h.change();break;
    case 'k':h.poke(m[1],m[2],m.slice(3));break;
    case 'v':this.signal(m[1],m[2]);break;
    case 'a':if(m[1]==='reset')h.reset(this.name(m[2]),m[3]);break;
    case 'bye':this.gone=m[1]==='elsewhere';if(m[1]==='out')this.end();h.toast(m[1]==='elsewhere'?'Playing on another screen':'Signed out');h.change();break;}}
  /* ---------- my plot ---------- */
  giveStarter(){const p=PLOTS[this.me.seat],L=[];for(const [x,y,z,v] of starter(this.me.seat))L.push(x-p.x,y,z-p.z,v);this.homes.set(this.me.seat,L);for(let i=0;i<L.length;i+=3600)this.send(['b',L.slice(i,i+3600)]);}
  again(){this.send(['x']);this.homes.set(this.me.seat,[]);setTimeout(()=>{this.giveStarter();this.h.homes();},300);}
  edit(x,y,z,v){if(!this.on)return;const p=plotAt(x+.5,z+.5);if(!p||p.i!==this.me.seat)return;const e=[x-p.x,y,z-p.z,v===undefined?-1:v];this.out.push(...e);const L=this.homes.get(p.i);if(L)L.push(...e);}
  may(x,z){const p=plotAt(x+.5,z+.5);return !p||this.on&&p.i===this.me.seat;}
  // everything that stands on the six plots right now: [seat, blocks in map coordinates]
  street(){const o=[];for(const p of PLOTS){if(!this.on){if(!this.me)o.push([p.i,starter(p.i)]);else if(this.homes.has(p.i))o.push([p.i,this.abs(p.i)]);continue;}if(this.homes.has(p.i))o.push([p.i,this.abs(p.i)]);}return o;}
  abs(i,L=this.homes.get(i)||[]){const p=PLOTS[i],m=new Map();for(let k=0;k+3<L.length;k+=4)m.set(L[k]+','+L[k+1]+','+L[k+2],[L[k]+p.x,L[k+1],L[k+2]+p.z,L[k+3]]);return [...m.values()];}
  /* ---------- friends on the screen ---------- */
  drop(f){if(f.p&&crew)crew.remove(f.p);f.p=null;if(f.g){f.g.parent&&f.g.parent.remove(f.g);f.g=null;f.gk='';}if(f.tag){f.tag.remove();f.tag=null;}f.q.length=0;}
  attach(){for(const f of this.F.values()){f.p=null;f.g=null;f.gk='';}this.last='';}
  update(dt,t){const h=this.h,P=h.player,mapId=h.map().id;
    if(this.on){// where I am, about nine times a second, and only when something changed
      if((this.tP-=dt)<0){this.tP=.11;const v=P.veh,x=v?v.x:P.pos.x,y=v?v.y:P.pos.y,z=v?v.z:P.pos.z,a=v?'':P.fig?P.fig.a:'idle',m=['p',mapId,+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),+P.yaw.toFixed(2),ANIM.indexOf(a),v?v.name:P.mode==='fly'?'wing':'',v?v.color||'#d9633b':'',+P.speed.toFixed(1),v?+(-v.pitch).toFixed(2):0,v?+(v.roll+v.lean).toFixed(2):+(P.bank||0).toFixed(2)],s=JSON.stringify(m);if(s!==this.last||(this.quiet=(this.quiet||0)+1)>30){this.last=s;this.quiet=0;this.send(m);}}
      if(this.out.length&&(this.tO=(this.tO||0)-dt)<0){this.tO=.15;for(let i=0;i<this.out.length;i+=3600)this.send(['b',this.out.slice(i,i+3600)]);this.out=[];}
      if((this.tK=(this.tK||25)-dt)<0){this.tK=25;if(this.ws.readyState===1)this.ws.send('ping');}}
    const now=performance.now()-190,cam=h.camera,V=this.v3??=new THREE.Vector3();
    for(const f of this.F.values()){const q=f.q;if(!f.on||!q.length||f.map!==mapId||now-q[q.length-1].t>9000&&0){if(f.p)f.p.on=false;if(f.g)f.g.visible=false;if(f.tag)f.tag.className='';continue;}
      let i=q.length-1;while(i>0&&q[i].t>now)i--;const a=q[i],b=q[Math.min(q.length-1,i+1)],u=b===a?1:Math.max(0,Math.min(1.2,(now-a.t)/(b.t-a.t))),L=(k)=>a[k]+(b[k]-a[k])*u;let dy=b.yaw-a.yaw;dy-=Math.round(dy/6.2832)*6.2832;const x=L('x'),y=L('y'),z=L('z'),yaw=a.yaw+dy*u;f.x=x;f.y=y;f.z=z;f.yaw=yaw;f.sp=b.sp;
      if(!f.p&&crew)f.p=crew.add(lookOf(f.look),{hero:true,s:1.05});const k=b.veh,K=KIND[k];
      if(k!==(f.gk||'')){if(f.g)f.g.parent&&f.g.parent.remove(f.g);f.g=null;f.gk=k;if(k==='wing')f.g=h.wing(b.c||'#3fb6a8');else if(K)f.g=model(k,b.c||'#d9633b',{tune:1}).g;if(f.g)h.scene().add(f.g);}
      if(f.g){f.g.visible=true;f.g.position.set(x,y,z);f.g.rotation.set(k==='wing'?0:b.pitch||0,yaw,b.roll||0,'YXZ');}
      if(f.p){const p=f.p,seat=K&&K.seat;p.on=!K||!!seat;p.x=x;p.y=y;p.z=z;p.ry=yaw;if(seat){V.set(...seat).applyEuler(f.g.rotation);p.x+=V.x;p.y+=V.y;p.z+=V.z;p.play(K.pose||'sit',.2);}else if(k==='wing')p.play('hang',.2);else{const n=f.emote&&b.sp<.5?f.emote:ANIM[b.a]||'idle';if(b.sp>.5)f.emote=null;p.play(n,.22,n==='walk'?Math.max(.5,b.sp/1.5):n==='run'?.52+b.sp*.085:1);}}
      // a name over the head, only when somebody is near
      const d=Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z);V.set(x,y+(K?2.6:2.25),z).project(cam);const show=d<70&&V.z<1&&Math.abs(V.x)<1&&Math.abs(V.y)<1;if(show){if(!f.tag){f.tag=document.createElement('span');this.tag.append(f.tag);}if(f.tag.textContent!==f.name)f.tag.textContent=f.name;f.tag.className=this.it===f.seat?'on it':'on';f.tag.style.transform=`translate(-50%,-100%) translate(${(V.x*.5+.5)*innerWidth}px,${(-V.y*.5+.5)*innerHeight}px)`;}else if(f.tag)f.tag.className='';
      const pr=this.voice&&this.voice.peers.get(f.seat);if(pr&&pr.el)pr.el.volume=Math.max(.12,ss(70,8,Math.hypot(x-P.pos.x,z-P.pos.z)));}
    // tag: whoever is it only has to touch
    if(this.on&&this.it===this.me.seat&&(this.tT=(this.tT||0)-dt)<0)for(const f of this.F.values())if(f.on&&f.map===mapId&&f.x!==undefined&&Math.hypot(f.x-P.pos.x,f.y-P.pos.y,f.z-P.pos.z)<(P.veh?4.2:2)){this.tT=2.5;this.send(['t',f.seat]);break;}}
  /* ---------- talking: directly from browser to browser ---------- */
  async talk(on){if(!on){if(this.voice){for(const s of [...this.voice.peers.keys()]){this.send(['v',s,{bye:1}]);this.unpeer(s);}this.voice.stream.getTracks().forEach(t=>t.stop());this.voice=null;this.h.change();}return;}
    if(this.voice||!this.on)return;const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});this.voice={stream,peers:new Map()};this.greet();this.h.change();}
  greet(s){for(const f of this.F.values())if(f.on&&(s===undefined||f.seat===s))this.send(['v',f.seat,{hello:1}]);}
  peer(s){const V=this.voice;let p=V.peers.get(s);if(p)return p;const c=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});p={c,ice:[]};V.peers.set(s,p);V.stream.getTracks().forEach(t=>c.addTrack(t,V.stream));c.onicecandidate=e=>{if(e.candidate)this.send(['v',s,{ice:e.candidate.toJSON()}]);};c.ontrack=e=>{const a=p.el=new Audio();a.srcObject=e.streams[0];a.autoplay=true;a.play().catch(()=>{});};c.onconnectionstatechange=()=>{if(c.connectionState==='failed')this.unpeer(s);this.h.change();};return p;}
  unpeer(s){const p=this.voice&&this.voice.peers.get(s);if(!p)return;p.c.close();if(p.el)p.el.srcObject=null;this.voice.peers.delete(s);}
  async signal(s,d){if(!this.voice){return;}try{if(d.bye){this.unpeer(s);this.h.change();return;}if(d.hello){if(!d.back)this.send(['v',s,{hello:1,back:1}]);if(this.me.seat<s&&!this.voice.peers.has(s)){const p=this.peer(s);await p.c.setLocalDescription(await p.c.createOffer());this.send(['v',s,{sdp:p.c.localDescription}]);}return;}
      const p=this.peer(s);if(d.sdp){await p.c.setRemoteDescription(d.sdp);for(const i of p.ice.splice(0))await p.c.addIceCandidate(i);if(d.sdp.type==='offer'){await p.c.setLocalDescription(await p.c.createAnswer());this.send(['v',s,{sdp:p.c.localDescription}]);}}else if(d.ice){if(p.c.remoteDescription)await p.c.addIceCandidate(d.ice);else p.ice.push(d.ice);}}catch(e){console.warn('voice',e.message);}}
}
const ANIM=['idle','walk','run','jump','fall','swim','float','hang','sit','wave','dance','dance2','clap','cheer','point','talk','phone','bench','ground','lean','surf'];
void Person;

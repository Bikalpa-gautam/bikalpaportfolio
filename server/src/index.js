// The shared world behind bikalpagautam.com.np: six seats, six homes, one street.
// One Cloudflare Worker with one Durable Object. The object keeps accounts, homes and messages in its own SQLite database
// and holds the live connections. Nothing here is personal beyond a name, an avatar and what the friends build and write.
import {DurableObject} from 'cloudflare:workers';

const SEATS=6,SESSION_DAYS=90,ROUNDS=100000,MAX_BLOCKS=24000,PLOT={x:30,y0:-24,y1:60,z:30};
const enc=new TextEncoder();
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const random=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
const sha=async s=>b64(await crypto.subtle.digest('SHA-256',enc.encode(s)));
async function derive(pass,salt){const k=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:un64(salt),iterations:ROUNDS},k,256));}
function same(a,b){a=enc.encode(a);b=enc.encode(b);let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a[i%a.length]||0)^(b[i%b.length]||0);return d===0;}
const sites=env=>String(env.SITE||'').split(',').map(s=>s.trim().replace(/\/+$/,'')).filter(Boolean);
const ready=env=>typeof env.INVITE_CODE==='string'&&env.INVITE_CODE.length>=8&&!/change[-_ ]?me/i.test(env.INVITE_CODE)&&sites(env).length>0;
const num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.max(a,Math.min(b,v)):null;
const text=(v,n)=>typeof v==='string'?v.normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n):'';
const colour=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;
const MAPS_=new Set(['naya','zurich','pokhara','alps','amazon']),EMOTES=new Set(['','wave','dance','dance2','clap','cheer','point','talk','phone','bench','ground','lean','pop']),POKES=new Set(['wave','race','come','ring','gift','ride','cash']),GAME=new Set(['sh','hb','hh','ko','tk','dr','op','nd','bw','dn','rv','pn']),FIGHT=new Set(['hit','hurt','venom','grab','free','help','hunt','won']);

export default{
  async fetch(req,env){
    const origin=req.headers.get('Origin')||'',ok=sites(env).includes(origin),cors=ok?{'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'content-type, authorization','Access-Control-Max-Age':'86400'}:{'Vary':'Origin'};
    const url=new URL(req.url);
    if(req.method==='OPTIONS')return new Response(null,{status:ok?204:403,headers:cors});
    if(url.pathname==='/'&&req.method==='GET')return Response.json({ok:true,ready:ready(env)},{headers:cors});
    // only the site itself may talk to this server from a browser
    if(!ok)return Response.json({error:'origin'},{status:403,headers:cors});
    if(!ready(env))return Response.json({error:'setup'},{status:503,headers:cors});
    const stub=env.WORLD.get(env.WORLD.idFromName('street'));
    const r=await stub.fetch(req);if(r.status===101)return r;
    const h=new Headers(r.headers);for(const k in cors)h.set(k,cors[k]);h.set('Cache-Control','no-store');return new Response(r.body,{status:r.status,headers:h});
  }
};

export class World extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;this.homes=new Map();this.dirty=new Set();this.rate=new WeakMap();
    ctx.blockConcurrencyWhile(async()=>{this.sql.exec(`
      CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,seat INTEGER UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,look TEXT NOT NULL DEFAULT '{}',save TEXT NOT NULL DEFAULT '{}',owner INTEGER NOT NULL DEFAULT 0,made INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user TEXT NOT NULL,made INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS homes(seat INTEGER PRIMARY KEY,blocks TEXT NOT NULL,open INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS chat(n INTEGER PRIMARY KEY AUTOINCREMENT,seat INTEGER NOT NULL,name TEXT NOT NULL,body TEXT NOT NULL,at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS board(n INTEGER PRIMARY KEY AUTOINCREMENT,seat INTEGER NOT NULL,to_seat INTEGER NOT NULL,name TEXT NOT NULL,body TEXT NOT NULL,at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS best(race TEXT NOT NULL,seat INTEGER NOT NULL,ms INTEGER NOT NULL,PRIMARY KEY(race,seat));
      CREATE TABLE IF NOT EXISTS tries(k TEXT PRIMARY KEY,n INTEGER NOT NULL,until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS facts(k TEXT PRIMARY KEY,v TEXT NOT NULL);`);});
    // answered without waking the object
    try{ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));}catch(e){}
  }
  one(q,...a){return this.sql.exec(q,...a).toArray()[0]||null;}
  all(q,...a){return this.sql.exec(q,...a).toArray();}
  json(o,s=200){return Response.json(o,{status:s});}

  /* ---------- guessing is slow: a few wrong tries per address and per name, then a pause ---------- */
  blocked(k,max){const t=this.one('SELECT n,until FROM tries WHERE k=?',k);if(!t)return false;if(t.until<Date.now()){this.sql.exec('DELETE FROM tries WHERE k=?',k);return false;}return t.n>=max;}
  miss(k,mins){this.sql.exec('INSERT INTO tries(k,n,until) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1',k,Date.now()+mins*6e4);}

  async fetch(req){
    const url=new URL(req.url),ip=req.headers.get('CF-Connecting-IP')||'local';
    if(url.pathname==='/live')return this.live(req);
    if(req.method!=='POST')return this.json({error:'not found'},404);
    if(+(req.headers.get('content-length')||0)>4096)return this.json({error:'too long'},413);
    let q;try{const s=await req.text();if(s.length>4096)throw 0;q=JSON.parse(s||'{}');}catch(e){return this.json({error:'bad request'},400);}
    if(!q||typeof q!=='object')return this.json({error:'bad request'},400);
    if(url.pathname==='/join')return this.join(q,ip);
    if(url.pathname==='/login')return this.login(q,ip);
    const u=await this.who((req.headers.get('authorization')||'').replace(/^Bearer /,''));if(!u)return this.json({error:'sign in'},401);
    if(url.pathname==='/me')return this.json({ok:true,name:u.name,seat:u.seat});
    if(url.pathname==='/logout'){this.sql.exec('DELETE FROM sessions WHERE hash=?',u.session);return this.json({ok:true});}
    if(url.pathname==='/password'){if(this.blocked('p:'+u.id,8))return this.json({error:'wait'},429);
      if(typeof q.old!=='string'||q.old.length>200||!same(await derive(q.old,u.salt),u.hash)){this.miss('p:'+u.id,15);return this.json({error:'wrong'},403);}
      if(!this.goodPass(q.pass))return this.json({error:'password'},400);await this.setPass(u.id,q.pass);this.sql.exec('DELETE FROM sessions WHERE user=? AND hash<>?',u.id,u.session);return this.json({ok:true});}
    return this.json({error:'not found'},404);
  }
  goodPass(p){return typeof p==='string'&&p.length>=8&&p.length<=200;}
  async setPass(id,p){const salt=random(16),hash=await derive(p,salt);this.sql.exec('UPDATE users SET salt=?,hash=? WHERE id=?',salt,hash,id);}
  async session(id){const t=random(32);this.sql.exec('INSERT INTO sessions(hash,user,made) VALUES(?,?,?)',await sha(t),id,Date.now());this.sql.exec('DELETE FROM sessions WHERE user=? AND hash NOT IN (SELECT hash FROM sessions WHERE user=? ORDER BY made DESC LIMIT 6)',id,id);return t;}
  async who(t){if(typeof t!=='string'||t.length<20||t.length>100)return null;const h=await sha(t),s=this.one('SELECT user,made FROM sessions WHERE hash=?',h);if(!s)return null;if(Date.now()-s.made>SESSION_DAYS*864e5){this.sql.exec('DELETE FROM sessions WHERE hash=?',h);return null;}const u=this.one('SELECT * FROM users WHERE id=?',s.user);if(u)u.session=h;return u;}
  async join(q,ip){
    if(this.blocked('j:'+ip,8))return this.json({error:'wait'},429);
    if(!same(typeof q.code==='string'?q.code.trim().slice(0,200):'',this.env.INVITE_CODE)){this.miss('j:'+ip,30);return this.json({error:'code'},403);}
    const name=text(q.id,16),id=name.toLowerCase();if(!/^[\p{L}\p{N}][\p{L}\p{N}_. -]{1,15}$/u.test(name))return this.json({error:'name'},400);
    if(!this.goodPass(q.pass))return this.json({error:'password'},400);
    const salt=random(16),hash=await derive(q.pass,salt);
    // from here on nothing waits, so two people cannot take the same seat
    if(this.one('SELECT id FROM users WHERE id=?',id))return this.json({error:'taken'},409);
    const used=new Set(this.all('SELECT seat FROM users').map(r=>r.seat));let seat=-1;const want=num(q.seat,0,SEATS-1);
    if(want!==null&&Number.isInteger(want)&&!used.has(want))seat=want;else for(let i=0;i<SEATS;i++)if(!used.has(i)){seat=i;break;}
    if(seat<0)return this.json({error:'full'},409);
    this.sql.exec('INSERT INTO users(id,name,seat,salt,hash,look,owner,made) VALUES(?,?,?,?,?,?,?,?)',id,name,seat,salt,hash,JSON.stringify(this.look(q.look)),used.size?0:1,Date.now());
    const token=await this.session(id);this.cast(['seats',this.seats()]);return this.json({token,name,seat});
  }
  async login(q,ip){
    const id=text(q.id,16).toLowerCase(),pass=typeof q.pass==='string'?q.pass.slice(0,200):'';
    if(this.blocked('l:'+ip,10)||this.blocked('u:'+id,40))return this.json({error:'wait'},429);
    const u=this.one('SELECT * FROM users WHERE id=?',id),h=await derive(pass,u?u.salt:'AAAAAAAAAAAAAAAAAAAAAA');
    if(!u||!same(h,u.hash)){this.miss('l:'+ip,15);this.miss('u:'+id,60);return this.json({error:'wrong'},403);}
    this.sql.exec('DELETE FROM tries WHERE k=?','l:'+ip);return this.json({token:await this.session(id),name:u.name,seat:u.seat});
  }
  look(l){const o={};if(l&&typeof l==='object'){for(const k of ['skin','hair','shirt','pants','shoe','extra'])if(colour(l[k]))o[k]=l[k].toLowerCase();const s=num(l.st,0,65535);if(s!==null)o.st=Math.round(s);}return o;}

  /* ---------- the live connection ---------- */
  async live(req){
    if((req.headers.get('Upgrade')||'').toLowerCase()!=='websocket')return this.json({error:'websocket'},426);
    // the token travels in the protocol header, so it never appears in an address or a log
    const p=(req.headers.get('Sec-WebSocket-Protocol')||'').split(',').map(s=>s.trim()),t=(p.find(s=>s.startsWith('t.'))||'').slice(2),u=await this.who(t);if(!u||!p.includes('street'))return this.json({error:'sign in'},401);
    this.end(u.seat,'elsewhere');
    this.saveHomes();const pair=new WebSocketPair(),[a,b]=Object.values(pair);this.ctx.acceptWebSocket(b,['s'+u.seat]);b.serializeAttachment({id:u.id,seat:u.seat,name:u.name,owner:!!u.owner,h:u.session});
    b.send(JSON.stringify(['hi',{seat:u.seat,name:u.name,owner:!!u.owner,look:JSON.parse(u.look),save:JSON.parse(u.save),seats:this.seats(u.seat),homes:this.all('SELECT seat,open FROM homes').map(r=>[r.seat,this.home(r.seat).list(),r.open]),chat:this.all('SELECT seat,name,body,at FROM chat ORDER BY n DESC LIMIT 40').reverse().map(r=>[r.seat,r.name,r.body,r.at]),board:this.all('SELECT n,seat,to_seat,name,body,at FROM board ORDER BY n DESC LIMIT 60').reverse().map(r=>[r.n,r.seat,r.to_seat,r.name,r.body,r.at]),best:this.all('SELECT race,seat,ms FROM best').map(r=>[r.race,r.seat,r.ms]),it:this.fact('it',-1),hunt:this.hunt(),game:this.game()}]));
    this.cast(['in',u.seat],u.seat);return new Response(null,{status:101,webSocket:a,headers:{'Sec-WebSocket-Protocol':'street'}});
  }
  seats(extra=-1){const on=new Set(this.ctx.getWebSockets().filter(w=>w.readyState===1).map(w=>(w.deserializeAttachment()||{}).seat));on.add(extra);return this.all('SELECT seat,name,look,owner FROM users ORDER BY seat').map(r=>({seat:r.seat,name:r.name,look:JSON.parse(r.look),owner:!!r.owner,on:on.has(r.seat)}));}
  cast(m,but=-1){const s=JSON.stringify(m);for(const w of this.ctx.getWebSockets()){const a=w.deserializeAttachment();if(a&&a.seat!==but)try{w.send(s);}catch(e){}}}
  to(seat,m){const s=JSON.stringify(m);for(const w of this.ctx.getWebSockets('s'+seat))try{w.send(s);}catch(e){}}
  // said in words as well, because a browser may take a while to notice a closed line
  end(seat,why){for(const w of this.ctx.getWebSockets('s'+seat))try{w.send(JSON.stringify(['bye',why]));w.serializeAttachment(null);w.close(why==='out'?4003:4001,why);}catch(e){}if(why==='out')this.cast(['out',seat],seat);}
  fact(k,d){const r=this.one('SELECT v FROM facts WHERE k=?',k);return r?JSON.parse(r.v):d;}
  setFact(k,v){this.sql.exec('INSERT INTO facts(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,JSON.stringify(v));}
  home(seat){let h=this.homes.get(seat);if(!h){const r=this.one('SELECT blocks FROM homes WHERE seat=?',seat),m=new Map();if(r){const a=JSON.parse(r.blocks);for(let i=0;i+3<a.length;i+=4)m.set(a[i]+','+a[i+1]+','+a[i+2],a[i+3]);}h={m,list(){const o=[];for(const [k,v] of m){const q=k.split(',');o.push(+q[0],+q[1],+q[2],v);}return o;}};this.homes.set(seat,h);}return h;}
  saveHomes(){for(const s of this.dirty)this.sql.exec('INSERT INTO homes(seat,blocks) VALUES(?,?) ON CONFLICT(seat) DO UPDATE SET blocks=excluded.blocks',s,JSON.stringify(this.home(s).list()));this.dirty.clear();}
  async alarm(){this.saveHomes();}
  // the round of the hunt in the rainforest, as everybody may see it: how long it still runs and who has how many
  hunt(last=null){const h=this.fact('hunt',null);if(!h)return null;return {id:h.at,by:h.by,all:h.all??h.until-h.at,left:h.until-Date.now(),k:h.k,last,cut:h.cut?1:0,w:this.fact('wins',null)||Array(SEATS).fill(0)};}
  // the last-one-standing match: when the plane comes, the number everything follows from, who takes part, who has won how often
  game(){const g=this.fact('game',null);if(!g)return null;return {id:g.id,seed:g.seed,by:g.by,team:g.team,bots:g.bots,hard:g.hard,in:g.in,left:g.at-Date.now(),over:g.over||Date.now()-g.at>75e4?1:0,won:g.won??null,w:this.fact('crowns',null)||Array(SEATS).fill(0)};}
  // when the time is up the winner gets a star; a draw, a round without a kill and one that was stopped give none
  settle(now=false){const h=this.fact('hunt',null);if(!h||h.done||!now&&h.until+1500>Date.now())return false;const top=Math.max(...h.k),W=h.k.filter(v=>v===top).length;if(!h.cut&&top>0&&W===1){const w=this.fact('wins',null)||Array(SEATS).fill(0);w[h.k.indexOf(top)]++;this.setFact('wins',w);}this.setFact('hunt',{...h,done:1});return true;}

  // at most 40 messages a second and 64 kB each from one person
  allow(ws,n){let r=this.rate.get(ws);const t=Date.now();if(!r)this.rate.set(ws,r={k:80,t});r.k=Math.min(80,r.k+(t-r.t)*.04);r.t=t;if(n>65536||r.k<1)return false;r.k--;return true;}
  async webSocketMessage(ws,data){
    const a=ws.deserializeAttachment();if(!a||typeof data!=='string'||!this.allow(ws,data.length))return;let m;try{m=JSON.parse(data);}catch(e){return;}if(!Array.isArray(m))return;const s=a.seat;
    switch(m[0]){
      case 'p':{ // where I am: map, x y z, heading, pose, vehicle, colour, speed, tilt; then my clock, whose car I sit in and on which seat, and what the radio plays
        if(!MAPS_.has(m[1]))return;const p=[];for(let i=2;i<=6;i++){const v=num(m[i],-4000,4000);if(v===null)return;p.push(Math.round(v*1000)/1000);}
        const veh=typeof m[7]==='string'&&/^[a-z]{0,12}$/.test(m[7])?m[7]:'',c=colour(m[8])||'',x=[];for(let i=9;i<12;i++){const v=num(m[i],-1000,1000);x.push(v===null?0:Math.round(v*1000)/1000);}
        const int=(i,a,b,d)=>{const v=num(m[i],a,b);return v===null?d:Math.round(v);};x.push(0,int(12,0,1e10,0),int(13,-1,SEATS-1,-1),int(14,0,9,0),int(15,-1,99,-1),int(16,-1e10,1e10,0));
        this.cast(['p',s,m[1],...p,veh,c,...x],s);return;}
      case 'c':{const b=text(m[1],240);if(!b)return;const at=Date.now();this.sql.exec('INSERT INTO chat(seat,name,body,at) VALUES(?,?,?,?)',s,a.name,b,at);this.sql.exec('DELETE FROM chat WHERE n<=(SELECT MAX(n) FROM chat)-200');this.cast(['c',s,a.name,b,at]);return;}
      case 'w':{const to=num(m[1],0,SEATS-1),b=text(m[2],400);if(to===null||!b)return;const at=Date.now();this.sql.exec('INSERT INTO board(seat,to_seat,name,body,at) VALUES(?,?,?,?,?)',s,Math.round(to),a.name,b,at);this.sql.exec('DELETE FROM board WHERE n<=(SELECT MAX(n) FROM board)-300');const n=this.one('SELECT MAX(n) AS n FROM board').n;this.cast(['w',n,s,Math.round(to),a.name,b,at]);return;}
      case 'e':if(EMOTES.has(m[1]))this.cast(['e',s,m[1]],s);return;
      case 'b':{ // building, only ever on one's own plot, in plot coordinates
        const L=m[1];if(!Array.isArray(L)||L.length>4000||L.length%4)return;const h=this.home(s),out=[];
        for(let i=0;i<L.length;i+=4){const [x,y,z,v]=L.slice(i,i+4);if(![x,y,z].every(Number.isInteger)||x<0||z<0||x>=PLOT.x||z>=PLOT.z||y<PLOT.y0||y>=PLOT.y1)continue;const k=x+','+y+','+z;if(v===-1)h.m.delete(k);else if(Number.isInteger(v)&&v>=0&&v<256){if(h.m.size>=MAX_BLOCKS&&!h.m.has(k))continue;h.m.set(k,v);}else continue;out.push(x,y,z,v);}
        if(!out.length)return;this.dirty.add(s);if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+3000);this.cast(['b',s,out],s);return;}
      case 'x':{this.home(s).m.clear();this.dirty.add(s);this.saveHomes();this.cast(['x',s]);return;} // start the plot again
      case 'o':{const o=m[1]?1:0;this.sql.exec("INSERT INTO homes(seat,blocks,open) VALUES(?,'[]',?) ON CONFLICT(seat) DO UPDATE SET open=excluded.open",s,o);this.cast(['o',s,o]);return;}
      case 'l':{const l=this.look(m[1]);this.sql.exec('UPDATE users SET look=? WHERE id=?',JSON.stringify(l),a.id);this.cast(['l',s,l],s);return;}
      case 's':{if(!m[1]||typeof m[1]!=='object'||Array.isArray(m[1]))return;const j=JSON.stringify(m[1]);if(j.length<=20000)this.sql.exec('UPDATE users SET save=? WHERE id=?',j,a.id);return;}
      case 'r':{const race=typeof m[1]==='string'&&/^[a-z0-9-]{1,24}$/.test(m[1])?m[1]:'',ms=num(m[2],3000,36e5);if(!race||ms===null)return;const b=this.one('SELECT ms FROM best WHERE race=? AND seat=?',race,s);if(b&&b.ms<=ms)return;this.sql.exec('INSERT INTO best(race,seat,ms) VALUES(?,?,?) ON CONFLICT(race,seat) DO UPDATE SET ms=excluded.ms',race,s,Math.round(ms));this.cast(['r',race,s,Math.round(ms)]);return;}
      case 'k':{const to=num(m[1],0,SEATS-1);if(to===null||!POKES.has(m[2]))return;const e=[];for(let i=3;i<8;i++){const v=m[i];e.push(typeof v==='number'?num(v,-4000,4000):typeof v==='string'?v.slice(0,24):0);}this.to(Math.round(to),['k',s,m[2],...e]);return;}
      case 't':{ // tag: only the one who is "it" can hand it on; anybody may start or end a round
        const it=this.fact('it',-1),to=num(m[1],-1,SEATS-1);if(to===null)return;if(it>=0&&to>=0&&it!==s)return;this.setFact('it',Math.round(to));this.cast(['t',Math.round(to),s]);return;}
      case 'z':{const L=m[1];if(!Array.isArray(L)||L.length>540||!L.every(v=>typeof v==='number'&&v>-1e5&&v<1e5))return;this.cast(['z',s,L],s);return;} // the animals that live in my browser, for the others to see
      case 'y':{const e=[];for(let i=1;i<8;i++){const v=num(m[i],-4000,4000);if(v===null)return;e.push(Math.round(v*100)/100);}this.cast(['y',s,...e],s);return;} // a blow, an arrow, a dart: seen by the others
      case 'f':{const to=num(m[1],0,SEATS-1);if(to===null||!FIGHT.has(m[2]))return;const e=[];for(let i=3;i<8&&i<m.length;i++)e.push(num(m[i],-1e5,1e5)??0);this.to(Math.round(to),['f',s,m[2],...e]);return;} // between the one who has the animal and the one it meets
      case 'n':{ // the hunt: anybody may start a round, whoever started it (or the first friend) may end it; the score is kept here
        const now=Date.now(),h=this.fact('hunt',null);
        if(m[1]==='go'){const min=num(m[2],1,60),lead=Math.round((num(m[3],0,40)??0)*1e3);if(min===null||h&&h.until>now)return;this.settle(true);this.setFact('hunt',{at:now+lead,all:Math.round(min*6e4),until:now+lead+Math.round(min*6e4),by:s,k:Array(SEATS).fill(0)});this.cast(['n',this.hunt()]);}
        else if(m[1]==='stop'){if(!h||h.until<=now||h.by!==s&&!a.owner)return;this.setFact('hunt',{...h,until:now,cut:1});this.cast(['n',this.hunt()]);}
        else if(m[1]==='end'){if(this.settle())this.cast(['n',this.hunt()]);}
        else if(m[1]==='kill'){const t=ws.lastKill||0,k=num(m[2],0,63);if(k===null||!h||h.at>now||h.until+1500<now||now-t<150)return;ws.lastKill=now;h.k[s]=(h.k[s]||0)+1;this.setFact('hunt',h);this.cast(['n',this.hunt([s,Math.round(k)])]);}
        return;}
      case 'g':{ // the match: the server only knows who takes part and who has won; everything else is passed on as it is
        const now=Date.now(),g=this.fact('game',null),run=g&&!g.over&&now-g.at<75e4;
        if(m[1]==='s'){const L=m[2];if(!run||!Array.isArray(L)||L.length>260||!L.every(v=>typeof v==='number'&&v>-1e8&&v<1e8))return;this.cast(['g','s',s,L],s);return;}
        if(m[1]==='b'){const L=m[2];if(!run||!Array.isArray(L)||L.length>64)return;const all=[],one=new Map();for(const e of L){if(!Array.isArray(e)||e.length>52||!GAME.has(e[1])||!e.every((v,i)=>i===1||typeof v==='number'&&v>-1e7&&v<1e7))continue;if(e[0]===-1)all.push(e);else if(Number.isInteger(e[0])&&e[0]>=0&&e[0]<SEATS){if(!one.has(e[0]))one.set(e[0],[]);one.get(e[0]).push(e);}}if(all.length)this.cast(['g','b',s,all],s);for(const [to,l] of one)this.to(to,['g','b',s,l]);return;}
        if(m[1]==='go'){const team=m[2]?1:0,bots=num(m[3],0,29),hard=num(m[4],0,2),lead=num(m[5],2,40);if(bots===null||hard===null||lead===null)return;
          // one at a time, unless nobody is in it any more
          if(run&&now-g.at<75e4){const on=new Set(this.seats().filter(q=>q.on).map(q=>q.seat));if(g.in.some(q=>q!==s&&on.has(q)&&!(g.out||[]).includes(q))){ws.send(JSON.stringify(['g','busy']));return;}}
          this.setFact('game',{id:now,at:now+Math.round(lead*1e3),seed:1+Math.floor(Math.random()*2e9),by:s,team,bots:Math.round(bots),hard:Math.round(hard),in:[s]});this.cast(['g','go',this.game()]);return;}
        if(!g)return;
        if(m[1]==='in'){if(!run||now-g.at>4e4||g.in.includes(s))return;g.in.push(s);this.setFact('game',g);this.cast(['g','in',this.game()]);}
        else if(m[1]==='out'){if(!run||!g.in.includes(s)||(g.out||[]).includes(s))return;this.setFact('game',{...g,out:[...(g.out||[]),s]});} // out of it, only watching
        else if(m[1]==='bye'){if(!g.in.includes(s))return;g.in=g.in.filter(q=>q!==s);if(!g.in.length)g.over=1;this.setFact('game',g);this.cast(['g','in',this.game()]);}
        else if(m[1]==='stop'){if(!run||g.by!==s&&!a.owner)return;this.setFact('game',{...g,over:1});this.cast(['g','stop']);}
        else if(m[1]==='won'){if(!run||!g.in.includes(s)||now-g.at<2e4)return;const w=this.fact('crowns',null)||Array(SEATS).fill(0);for(const q of g.team?g.in:[s])w[q]=(w[q]||0)+1;this.setFact('crowns',w);this.setFact('game',{...g,over:1,won:s});this.cast(['g','end',this.game()]);}
        return;}
      case 'v':{const to=num(m[1],0,SEATS-1);if(to===null||!m[2]||typeof m[2]!=='object'||data.length>16000)return;this.to(Math.round(to),['v',s,m[2]]);return;} // introductions for a voice call between two browsers
      case 'a':{ // the first friend looks after the seats: a new password for somebody, or a free seat
        if(!a.owner)return;const to=num(m[2],0,SEATS-1);if(to===null||Math.round(to)===s)return;const u=this.one('SELECT id,seat,name FROM users WHERE seat=?',Math.round(to));if(!u)return;
        if(m[1]==='reset'){const p=random(9);await this.setPass(u.id,p);this.sql.exec('DELETE FROM sessions WHERE user=?',u.id);this.end(u.seat,'out');ws.send(JSON.stringify(['a','reset',u.seat,p]));}
        else if(m[1]==='free'){this.end(u.seat,'out');this.homes.delete(u.seat);this.dirty.delete(u.seat);for(const q of ['DELETE FROM homes WHERE seat=?','DELETE FROM best WHERE seat=?','DELETE FROM board WHERE to_seat=?','DELETE FROM users WHERE seat=?'])this.sql.exec(q,u.seat);this.sql.exec('DELETE FROM sessions WHERE user=?',u.id);for(const k of ['wins','crowns']){const w=this.fact(k,null);if(w&&w[u.seat]){w[u.seat]=0;this.setFact(k,w);}}this.cast(['x',u.seat]);this.cast(['seats',this.seats()]);}
        return;}
    }
  }
  gone(ws){const a=ws.deserializeAttachment();if(this.dirty.size)this.saveHomes();if(!a)return;if(this.ctx.getWebSockets('s'+a.seat).some(w=>w!==ws&&w.readyState===1))return;if(this.fact('it',-1)===a.seat){this.setFact('it',-1);this.cast(['t',-1,a.seat],a.seat);}this.cast(['out',a.seat],a.seat);}
  webSocketClose(ws,code){try{ws.close(code===1005||code===1006?1000:code);}catch(e){}this.gone(ws);}
  webSocketError(ws){this.gone(ws);}
}

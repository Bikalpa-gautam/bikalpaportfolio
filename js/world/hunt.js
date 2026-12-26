import {icon} from './icons.js?v=20';
import {progress as S,save} from './play.js?v=20';
// A round in the rainforest: whoever has brought down the most dangerous animals when the time is up has won.
// With friends the server keeps the time and the score; alone it runs in the browser and remembers the best result.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),KN=['jaguar','peccary','caiman','anaconda','bushmaster','coral','boa','spider'];
const NAME={jaguar:'Jaguar',peccary:'Peccary',caiman:'Caiman',anaconda:'Anaconda',bushmaster:'Bushmaster',coral:'Coral snake',boa:'Boa',spider:'Giant spider'};
export const ROUNDS=[5,10,20];
export class Hunt{
  constructor(h){this.h=h;this.el=document.querySelector('#hunt');this.r=null;this.t=0;this.el.addEventListener('click',e=>{if(this.r&&this.r.over){if(e.target.closest('button'))this.again();else this.hide();}});}
  get on(){return !!this.r&&!this.r.over;}
  get mine(){const n=this.h.net;return n.on?n.me.seat:0;}
  // start a round of some minutes, for everybody who is signed in, or for myself
  // friends who are somewhere else get time to arrive before the clock runs
  start(min){if(this.on)return;const n=this.h.net,F=n.on?[...n.F.values()].filter(f=>f.on):[],lead=!n.on?3:F.some(f=>f.map!=='amazon')||this.h.where()!=='amazon'?30:F.length?6:3;if(n.on)n.send(['n','go',min,lead]);else this.got({id:Date.now()+lead*1e3,by:0,all:min*6e4,left:min*6e4+lead*1e3,k:[0,0,0,0,0,0],last:null,solo:1});}
  again(){const r=this.r;if(!r||!r.over)return;const m=Math.max(1,Math.round(r.all/6e4));this.hide();this.start(m);}
  get wait(){return this.on?Math.max(0,(this.r.end-performance.now()-this.r.all)/1000):0;}
  stop(){if(!this.on)return;if(this.r.solo)this.finish(true);else this.h.net.send(['n','stop']);}
  may(){const n=this.h.net;return this.on&&(this.r.solo||n.me&&(this.r.by===n.me.seat||n.me.owner));}
  kill(k){if(!this.on||this.wait>0)return;if(this.r.solo){this.r.k[0]++;this.bump(0,k);}else this.h.net.send(['n','kill',Math.max(0,KN.indexOf(k))]);}
  // the state of the round, from the server (or from start())
  got(m){if(!m)return;if(m.w)this.wins=m.w;const was=this.r,fresh=!was||was.id!==m.id;if(fresh&&m.left<=0)return;if(was&&was.solo&&!m.solo)this.r=null;const end=performance.now()+m.left;this.r={id:m.id,by:m.by,all:m.all,k:m.k,end,solo:!!m.solo,over:!fresh&&was.over,go:fresh?m.left<=m.all:was.go,cut:m.cut,hide:was&&!fresh?was.hide:0};
    if(fresh){this.h.begin(m);this.el.className='on';this.said=99;}else if(m.left<=0&&!this.r.over)this.finish();else if(m.last)this.bump(m.last[0],KN[m.last[1]]);if(this.r.over)this.title=this.verdict();this.draw();}
  bump(seat,k){this.hot=seat;this.feed={k,seat,t:performance.now()+3200};this.draw();if(seat===this.mine)this.h.mark();if(seat===this.mine)this.h.sfx.coin();else this.h.sfx.tick&&this.h.sfx.tick();}
  table(){const n=this.h.net,r=this.r;if(!r)return [];if(r.solo)return [{seat:0,name:'You',k:r.k[0],c:'#d9633b',me:1}];const o=[];for(const s of n.seats){const me=s.seat===n.me.seat,f=n.F.get(s.seat),here=me||f&&f.on&&f.map==='amazon';if(!here&&!r.k[s.seat])continue;o.push({seat:s.seat,name:s.name,k:r.k[s.seat]||0,me,w:(this.wins||[])[s.seat]||0,c:/^#[0-9a-f]{6}$/i.test((s.look||{}).shirt||'')?s.look.shirt:'#d9633b'});}return o.sort((a,b)=>b.k-a.k||a.seat-b.seat);}
  verdict(){const r=this.r,T=this.table(),top=T[0]?T[0].k:0,W=T.filter(q=>q.k===top);return r.cut?'Stopped':r.solo?r.rec?'New best':'Time':!top?'No winner':W.length>1?'Draw':W[0].me?'You win':W[0].name+' wins';}
  finish(early){const r=this.r;r.over=true;r.hide=performance.now()+30000;if(early)r.cut=1;const T=this.table(),top=T[0]?T[0].k:0;if(r.solo&&!r.cut){const m=Math.round(r.all/6e4),B=S.n.hunt||(S.n.hunt={});if(top>(B[m]||0)){B[m]=top;save();r.rec=1;}}const t=this.title=this.verdict();if(!r.solo)setTimeout(()=>{if(this.h.net.on)this.h.net.send(['n','end']);},2000);this.h.done(!r.cut&&top>0&&(r.solo||T.some(q=>q.me&&q.k===top)),t);this.el.className='on over';this.draw();}
  hide(){this.el.className='';this.r=null;this.h.changed();}
  clock(){const w=this.wait,s=Math.max(0,Math.ceil(w>0?w:(this.r.end-performance.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
  draw(){const r=this.r;if(!r)return;const T=this.table(),top=T[0]?T[0].k:0,f=!r.over&&this.feed&&this.feed.t>performance.now()?this.feed:null,w=this.wait>0,key=JSON.stringify([T,r.over,this.title,this.hot,f&&f.t,w]);if(key!==this.key){this.key=key;this.el.innerHTML=`<header>${icon('blade')}<b>${r.over?esc(this.title||''):''}</b>${w?'<u>Get ready</u>':''}</header><ol>${T.map(q=>`<li class="${q.me?'me':''}${this.hot===q.seat?' hot':''}${top&&q.k===top?' top':''}"><i style="--c:${q.c}"></i><span>${esc(q.name)}</span>${r.over&&q.w?`<s>★ ${q.w}</s>`:''}<em>${q.k}</em></li>`).join('')}</ol>${f?`<p><i style="--c:${(T.find(q=>q.seat===f.seat)||{}).c||'#d9633b'}"></i>${NAME[f.k]||''}</p>`:''}${r.over?`<button type="button">Again<kbd>Enter</kbd></button>`:''}`;this.hot=-1;}
    if(!r.over){const b=this.el.querySelector('b'),c=this.clock();if(b&&b.textContent!==c)b.textContent=c;}}
  update(dt){const r=this.r;if(!r)return;if((this.t-=dt)>0)return;this.t=.2;if(r.over){if(performance.now()>r.hide)this.hide();return;}const left=(r.end-performance.now())/1000;this.el.classList.toggle('last',left<30||this.wait>0);if(!r.go&&this.wait<=0){r.go=1;this.said=99;this.h.go(r);}if(this.wait>0){const s=Math.ceil(this.wait);if(s<=3&&s!==this.said){this.said=s;this.h.sfx.beep&&this.h.sfx.beep(false);}this.draw();return;}const s=Math.ceil(left);if(s<=5&&s>0&&s!==this.said){this.said=s;this.h.sfx.beep&&this.h.sfx.beep(true);}if(left<=0)this.finish();else this.draw();}
}

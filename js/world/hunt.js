import {icon} from './icons.js?v=16';
import {progress as S,save} from './play.js?v=16';
// A round in the rainforest: whoever has brought down the most dangerous animals when the time is up has won.
// With friends the server keeps the time and the score; alone it runs in the browser and remembers the best result.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),KN=['jaguar','peccary','caiman','anaconda','bushmaster','coral','boa','spider'];
export const ROUNDS=[5,10,20];
export class Hunt{
  constructor(h){this.h=h;this.el=document.querySelector('#hunt');this.r=null;this.t=0;this.el.addEventListener('click',()=>{if(this.r&&this.r.over)this.hide();});}
  get on(){return !!this.r&&!this.r.over;}
  get mine(){const n=this.h.net;return n.on?n.me.seat:0;}
  // start a round of some minutes, for everybody who is signed in, or for myself
  start(min){if(this.on)return;const n=this.h.net;if(n.on)n.send(['n','go',min]);else this.got({id:Date.now(),by:0,all:min*6e4,left:min*6e4,k:[0,0,0,0,0,0],last:null,solo:1});}
  stop(){if(!this.on)return;if(this.r.solo)this.finish(true);else this.h.net.send(['n','stop']);}
  may(){const n=this.h.net;return this.on&&(this.r.solo||n.me&&(this.r.by===n.me.seat||n.me.owner));}
  kill(k){if(!this.on)return;if(this.r.solo){this.r.k[0]++;this.bump(0,k);}else this.h.net.send(['n','kill',Math.max(0,KN.indexOf(k))]);}
  // the state of the round, from the server (or from start())
  got(m){if(!m)return;const was=this.r,fresh=!was||was.id!==m.id;if(fresh&&m.left<=0)return;if(was&&was.solo&&!m.solo)this.r=null;const end=performance.now()+m.left;this.r={id:m.id,by:m.by,all:m.all,k:m.k,end,solo:!!m.solo,over:!fresh&&was.over};
    if(fresh){this.h.begin(m);this.el.className='on';this.said=99;}else if(m.left<=0&&!this.r.over)this.finish();else if(m.last)this.bump(m.last[0],KN[m.last[1]]);this.draw();}
  bump(seat,k){this.hot=seat;this.draw();if(seat===this.mine)this.h.sfx.coin();else{this.h.sfx.tick&&this.h.sfx.tick();}void k;}
  table(){const n=this.h.net,r=this.r;if(!r)return [];if(r.solo)return [{seat:0,name:'You',k:r.k[0],c:'#d9633b',me:1}];const o=[];for(const s of n.seats){const me=s.seat===n.me.seat,f=n.F.get(s.seat),here=me||f&&f.on&&f.map==='amazon';if(!here&&!r.k[s.seat])continue;o.push({seat:s.seat,name:s.name,k:r.k[s.seat]||0,me,c:/^#[0-9a-f]{6}$/i.test((s.look||{}).shirt||'')?s.look.shirt:'#d9633b'});}return o.sort((a,b)=>b.k-a.k||a.seat-b.seat);}
  finish(early){const r=this.r;r.over=true;r.hide=performance.now()+20000;const T=this.table(),top=T[0]?T[0].k:0,W=T.filter(q=>q.k===top);let t;if(r.solo){const m=Math.round(r.all/6e4),B=S.n.hunt||(S.n.hunt={}),rec=!early&&top>(B[m]||0);if(rec){B[m]=top;save();}t=rec?'New best':'Time';}else t=!top?'No winner':W.length>1?'Draw':W[0].me?'You win':W[0].name+' wins';this.title=t;this.h.done(top>0&&(r.solo||W.some(q=>q.me)),t);this.el.className='on over';this.draw();}
  hide(){this.el.className='';this.r=null;this.h.changed();}
  clock(){const s=Math.max(0,Math.ceil((this.r.end-performance.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
  draw(){const r=this.r;if(!r)return;const T=this.table(),top=T[0]?T[0].k:0,key=JSON.stringify([T,r.over,this.title,this.hot]);if(key!==this.key){this.key=key;this.el.innerHTML=`<header>${icon('blade')}<b>${r.over?esc(this.title||''):''}</b></header><ol>${T.map(q=>`<li class="${q.me?'me':''}${this.hot===q.seat?' hot':''}${top&&q.k===top?' top':''}"><i style="--c:${q.c}"></i><span>${esc(q.name)}</span><em>${q.k}</em></li>`).join('')}</ol>`;this.hot=-1;}
    if(!r.over){const b=this.el.querySelector('b'),c=this.clock();if(b&&b.textContent!==c)b.textContent=c;}}
  update(dt){const r=this.r;if(!r)return;if((this.t-=dt)>0)return;this.t=.2;if(r.over){if(performance.now()>r.hide)this.hide();return;}const left=(r.end-performance.now())/1000;this.el.classList.toggle('last',left<30);const s=Math.ceil(left);if(s<=5&&s>0&&s!==this.said){this.said=s;this.h.sfx.beep&&this.h.sfx.beep(true);}if(left<=0)this.finish();else this.draw();}
}

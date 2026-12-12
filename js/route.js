// Scroll-driven route on a dotted equirectangular map, with a great-circle odometer.
const STOPS=[
  ['Pokhara','Nepal',28.2096,83.9856,'Home','Where I grew up, below the Annapurnas.'],
  ['Vellore','India',12.9165,79.1325,'2020–24','BTech in Civil Engineering at VIT on a full COMPEX scholarship. First of 145, University Gold Medal.'],
  ['Chennai','India',12.9916,80.2336,'2022','Summer research at IIT Madras: language models reading US transport accident reports.'],
  ['Québec City','Canada',46.8139,-71.2080,'2023','Mitacs Globalink at Université Laval: a 12.2 m footbridge under footsteps.'],
  ['Singapore','Singapore',1.2990,103.7870,'2024','Research officer at SIMTech: BERT and Llama 2 reading sustainability reports for a construction knowledge graph.'],
  ['London','United Kingdom',51.5246,-0.1340,'2024–26','Graduate research assistant with UCL on how school buildings fare in disasters.'],
  ['Zürich','Switzerland',47.3763,8.5480,'2025–','MSc Civil Engineering at ETH Zürich, and a TA for sustainable development in the built environment.'],
  ['Medellín','Colombia',6.2442,-75.5812,'2026','My master thesis: a 3D climate-risk model of El Uvito and La Palma.']
];
const R=6371,rad=Math.PI/180;
const toV=(lat,lon)=>[Math.cos(lat*rad)*Math.cos(lon*rad),Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad)];
const toLL=v=>[Math.asin(Math.max(-1,Math.min(1,v[2])))/rad,Math.atan2(v[1],v[0])/rad];
function slerp(a,b,t){const A=toV(a[0],a[1]),B=toV(b[0],b[1]),d=Math.acos(Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2]));if(d<1e-9)return a;const s=Math.sin(d),k1=Math.sin((1-t)*d)/s,k2=Math.sin(t*d)/s;return toLL([A[0]*k1+B[0]*k2,A[1]*k1+B[1]*k2,A[2]*k1+B[2]*k2]);}
const dist=(a,b)=>{const A=toV(a[0],a[1]),B=toV(b[0],b[1]);return R*Math.acos(Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2]));};
export async function mount(reduced){
  const sec=document.getElementById('route'),cv=document.getElementById('route-canvas'),c=cv.getContext('2d');
  const odo=document.getElementById('odo'),list=document.getElementById('stops');
  list.innerHTML=STOPS.map(s=>`<li><small>${s[4]}</small><div><b>${s[0]}, ${s[1]}</b><span>${s[5]}</span></div></li>`).join('');
  const items=[...list.children];
  const pts=STOPS.map(s=>[s[2],s[3]]),legs=pts.slice(1).map((p,i)=>dist(pts[i],p));
  // rasterise land to a 1° mask
  const geo=await fetch('assets/world-land.json').then(r=>r.json());
  const mw=360,mh=180,m=document.createElement('canvas');m.width=mw;m.height=mh;const mc=m.getContext('2d');
  mc.fillStyle='#fff';
  for(const poly of geo.coordinates){mc.beginPath();for(const ring of poly){ring.forEach(([lo,la],i)=>{const x=(lo+180),y=(90-la);i?mc.lineTo(x,y):mc.moveTo(x,y);});mc.closePath();}mc.fill('evenodd');}
  const md=mc.getImageData(0,0,mw,mh).data,land=[];
  for(let la=84;la>=-58;la-=1.5)for(let lo=-180;lo<180;lo+=1.5){const x=Math.floor(lo+180),y=Math.floor(90-la);if(md[(y*mw+x)*4+3]>100)land.push([la,lo]);}
  let W=0,H=0,dpr=1,cam=[30,40],target=0,cur=0,visible=false;
  function size(){const r=cv.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;}
  function state(p){
    const u=Math.min(.9999,Math.max(0,p))*legs.length,i=Math.floor(u),f=Math.min(1,(u-i)/.72),e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2;
    return{i,e};
  }
  function draw(){
    const {i,e}=state(cur),head=slerp(pts[i],pts[i+1],e);
    let km=legs.slice(0,i).reduce((a,b)=>a+b,0)+legs[i]*e;
    odo.textContent=Math.round(km).toLocaleString('en').replace(/,/g,' ');
    const reached=e>.98?i+1:i;
    items.forEach((li,k)=>{li.classList.toggle('on',k<=reached);li.classList.toggle('now',k===reached);});
    // camera follows head
    const k=Math.max(W/230,H/100)*(W<720?1.6:1);
    cam[0]+=(head[0]*.5+20-cam[0])*(reduced?1:.08);cam[1]+=(head[1]+(W>720?-35:0)-cam[1])*(reduced?1:.08);
    const P=(la,lo)=>[W/2+(lo-cam[1])*k,H/2-(la-cam[0])*k];
    c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#07090c';c.fillRect(0,0,W,H);
    const ds=Math.max(1.2,k*.55);c.fillStyle='rgba(236,235,230,.2)';
    for(const [la,lo] of land){const [x,y]=P(la,lo);if(x>-5&&x<W+5&&y>-5&&y<H+5)c.fillRect(x,y,ds,ds);}
    // graticule
    c.strokeStyle='rgba(127,211,255,.06)';c.lineWidth=1;for(let lo=-180;lo<=180;lo+=30){const [x]=P(0,lo);c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}for(let la=-60;la<=90;la+=30){const [,y]=P(la,0);c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
    // arcs
    const arc=(a,b,t,style,w)=>{c.strokeStyle=style;c.lineWidth=w;c.beginPath();let prev=null;const n=80;for(let s=0;s<=n*t;s++){const ll=slerp(a,b,s/n),q=P(ll[0],ll[1]);if(prev&&Math.abs(ll[1]-prev)>180){c.stroke();c.beginPath();c.moveTo(q[0],q[1]);}else s?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);prev=ll[1];}c.stroke();};
    for(let j=0;j<i;j++)arc(pts[j],pts[j+1],1,'rgba(255,79,31,.45)',1.5);
    arc(pts[i],pts[i+1],e,'#ff4f1f',2.5);
    // stops
    c.font='600 11px ui-monospace,monospace';
    STOPS.forEach((s,j)=>{const [x,y]=P(s[2],s[3]),on=j<=reached;c.fillStyle=on?'#ecebe6':'rgba(236,235,230,.35)';c.beginPath();c.arc(x,y,on?4:2.5,0,7);c.fill();if(on){c.strokeStyle='rgba(255,79,31,.6)';c.beginPath();c.arc(x,y,9+4*Math.sin(performance.now()/300+j),0,7);c.stroke();c.fillText(s[0].toUpperCase(),x+10,y-8);}});
    const [hx,hy]=P(head[0],head[1]);const gr=c.createRadialGradient(hx,hy,0,hx,hy,26);gr.addColorStop(0,'rgba(255,79,31,.9)');gr.addColorStop(1,'rgba(255,79,31,0)');c.fillStyle=gr;c.beginPath();c.arc(hx,hy,26,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(hx,hy,3.5,0,7);c.fill();
    c.fillStyle='rgba(236,235,230,.45)';c.fillText(`${head[0].toFixed(2)}°, ${head[1].toFixed(2)}°`,hx+12,hy+16);
  }
  function onScroll(){const r=sec.getBoundingClientRect(),span=sec.offsetHeight-innerHeight;target=Math.min(1,Math.max(0,-r.top/Math.max(1,span)));}
  (function loop(){if(visible){cur+=(target-cur)*(reduced?1:.1);draw();}requestAnimationFrame(loop);})();
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',size);
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;}).observe(sec);
  size();onScroll();cur=target;draw();
}

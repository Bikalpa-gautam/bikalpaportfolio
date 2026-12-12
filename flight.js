const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const sound=notes=>document.dispatchEvent(new CustomEvent('tones',{detail:notes}));
export function balloonSprite(canvas){
  const ctx=canvas.getContext('2d');
  function r(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const shades=['#a92524','#df3025','#fc4a31','#ff7944','#fff1bf','#ffcb86','#441c34'];
  for(let y=0;y<=40;y++){
    const radius=y<21?Math.sqrt(400-(y-20)**2):20-(y-20)**1.5*.16;
    const w=Math.round(Math.max(4,radius));
    for(let x=-w;x<=w;x++){
      const u=x/w;
      let k=Math.abs(u)>.88?0:u<-.3?3:u<.37?2:1;
      if(Math.abs(u)<.172||Math.abs(Math.abs(u)-.68)<.11)k=u>.3?5:4;
      if(y>27&&k>0&&k<4)k--;
      if(Math.abs(x)===w||y===0||y===40)k=6;
      r(21+x,y,1,1,shades[k]);
    }
  }
  r(17,39,9,3,'#4d2833');r(16,41,1,12,'#452839');r(26,41,1,12,'#452839');
  r(19,46,6,6,'#e22e1b');r(19,47,6,3,'#0b2037');r(20,48,1,2,'white');r(23,48,1,2,'white');
  r(15,51,13,3,'#482439');r(16,54,11,5,'#4e2732');r(17,52,9,1,'#ffcf65');r(17,54,9,4,'#cc682e');r(18,54,5,3,'#f99639');
  return canvas;
}
const skies=['Clear sky','Snow','Rain','Meteors'];
export function weather(canvas,kind,t,wind=0){
  if(!kind)return;
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.save();
  c.fillStyle=['','#abcced25','#0c265d44','#33135523'][kind];
  c.fillRect(0,0,w,h);
  const count=kind===3?8:Math.ceil(w*h/530);
  const wrap=(x,size)=>(x%size+size)%size;
  for(let i=0;i<count;i++){
    const s=1+(i%5)/5;
    const y=wrap(i*79+t*s*[0,21,130,66][kind],kind===3?h*1.85:h);
    const x=wrap(i*131+t*s*(kind===3?-105:-7+wind*12)+Math.sin(i+t)*5,w);
    c.fillStyle='#fffef1';
    if(kind===1){
      c.globalAlpha=s*.5;
      c.fillRect(Math.round(x),Math.round(y),i%5===0?2:1,i%5===0?2:1);
    }else if(kind===2){
      c.globalAlpha=s*.24;
      c.fillRect(Math.round(x),Math.round(y),1,Math.round(s*4));
    }else{
      for(let k=0;k<25;k++){
        c.globalAlpha=(1-k/25)*clamp(2.1-y/h*3,0,1);
        c.fillRect(Math.round(x+k*1.6),Math.round(y-k),k===0?3:2,k===0?2:1);
      }
    }
  }
  c.restore();
}
const star=[
 '    bb    ','   byyb   ','   byyb   ','bbbywwybbb','bywwyyyyyb',
 ' boyyyyob ','  byyyyb  ',' byyooyyb ',' byobboyb ',' bb    bb '
];
export function flightController(canvas,scene){
  const root=$('top'), layer=$('flight'), balloon=$('balloon'), sky=$('sky-light');
  const tip=$('flight-tip'),stars=$('stars'),forecast=$('forecast');
  balloonSprite(balloon.querySelector('canvas'));
  const sites=[
    [[.21,.54],[.53,.25],[.82,.62]],
    [[.15,.29],[.5,.7],[.76,.38]],
    [[.19,.68],[.48,.34],[.85,.54]]
  ];
  let x=.365,y=.27,u=x,v=y,dx=0,dy=0,active=false,kind=0,index=0,elapsed=0,delay=0;
  let found=new Set(),bursts=[],keys=new Set(),trail=[];
  const postcards=[
    ['Zürich is home while I study structures at ETH.', 'I help teach sustainable development at ETH.', 'Off the clock, you’ll find me at the table tennis table.'],
    ['I grew up in Nepal. These peaks are a nod to home.', 'I studied civil engineering in Vellore, India.', 'My research has taken me from Québec to Singapore.'],
    ['I built a terrain model of two Medellín neighbourhoods.', 'The 2010 layer has 110 detected footprints. The 2021 layer has 241.', 'In El Uvito, the relief spans over 900 metres.']
  ];
  function guide(fact){
    stars.textContent='★  '+found.size+' / 9';
    tip.replaceChildren();
    if(found.size===9){
      tip.textContent='All nine stars! ';
      const reward=document.createElement('a');reward.href='#postcard';reward.textContent='Make a starry postcard ↗';
      const again=document.createElement('button');again.textContent='Play again';again.onclick=()=>{found.clear();scene.choose(0);centre()};
      tip.append(reward,again);
    }else if(sites[index].every((_,i)=>found.has(index*3+i))){
      tip.textContent=(fact||'Three stars!')+'  →';delay=fact?2.3:.65;
    }else tip.textContent=fact||(found.size?'Find three stars in each sky.':'Collect the stars. Tap, drag or use the arrow keys.');
  }
  function resetSky(i){
    const changed=i!==index;
    index=i;
    const tall=canvas.width/canvas.height<1.12;
    sky.style.left=(tall?79.6:[60.8,62.5,69.5][i])+'%';
    sky.style.top=(tall?26.2:[28.3,26.3,26.2][i])+'%';
    if(active&&changed){centre()}
  }
  function centre(){x=u=.37;y=v=.42;dx=dy=0;delay=0;trail=[];guide();position()}
  function position(){
    balloon.style.left=x*100+'%';balloon.style.top=y*100+'%';
    balloon.style.rotate=clamp(dx*20,-14,14)+'deg';
  }
  function route(){
    const show=location.hash==='#fly';
    if(show===active)return;
    active=show;
    root.classList.toggle('flying',show);layer.hidden=!show;
    for(const el of root.querySelectorAll('header,.intro'))el.inert=show;
    for(const el of document.querySelectorAll("main > section:not(#top),footer"))el.inert=show;
    balloon.inert=show;sky.inert=show;
    keys.clear();bursts=[];trail=[];delay=0;
    if(show){
      root.scrollIntoView({behavior:'instant'});
      if(found.size===9)found.clear();
      centre();$('exit-flight').focus({preventScroll:true});
    }else{
      balloon.style.cssText='';
      if(!location.hash||location.hash==='#top')balloon.focus({preventScroll:true});
    }
    scene.run();
  }
  function land(){history.replaceState(null,'',location.pathname+location.search+'#top');route()}
  $('exit-flight').onclick=land;
  forecast.onclick=()=>{
    kind=(kind+1)%skies.length;
    forecast.textContent=skies[kind];
    if(kind===3)scene.setNight(true);
  };
  sky.onclick=()=>scene.toggleLight();
  window.addEventListener('hashchange',route);
  window.addEventListener('keydown',e=>{
    if(!active||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape')land();
    const key=e.key.toLowerCase();
    if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(key)){
      e.preventDefault();keys.add(key);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',()=>keys.clear());
  function steer(e){
    const rect=canvas.getBoundingClientRect();
    u=clamp((e.clientX-rect.x)/rect.width,.07,.93);
    v=clamp((e.clientY-rect.y)/rect.height,.15,.81);
    keys.clear();
  }
  layer.onpointerdown=e=>{
    if(e.target!==layer||!e.isPrimary)return;
    layer.setPointerCapture(e.pointerId);steer(e);
  };
  layer.onpointermove=e=>{if(layer.hasPointerCapture(e.pointerId))steer(e)};
  function draw(dt){
    if(!active)return;
    elapsed+=dt;
    if(delay>0&&(delay-=dt)<=0){
      const next=[1,2].map(k=>(index+k)%3).find(n=>sites[n].some((_,i)=>!found.has(n*3+i)));
      if(next!==undefined)scene.choose(next);
    }
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    if(keys.size){
      u=clamp(x+(held('d','arrowright')-held('a','arrowleft'))*.105*h/w,.07,.93);
      v=clamp(y+(held('s','arrowdown')-held('w','arrowup'))*.105,.15,.81);
    }
    // Substep inertial steering when the display skips frames.
    const steps=Math.ceil(dt/.032)||1;
    for(let j=0;j<steps;j++){
    const k=1-Math.exp(-dt/steps*10);
    dx+=k*(clamp((u-x)*5,-.75,.75)-dx);dy+=k*(clamp((v-y)*5,-.8,.8)-dy);
    x=clamp(x+dx*dt/steps,.07,.93);y=clamp(y+dy*dt/steps,.15,.81);
    }
    position();
    weather(canvas,kind,elapsed,dx);
    trail.unshift([x*w,y*h]);if(trail.length>18)trail.pop();
    c.fillStyle='#fffadf';
    trail.forEach(([px,py],i)=>{if(i%3===0)c.fillRect(px|0,py|0,2,2)});
    sites[index].forEach(([a,b],i)=>{
      const id=index*3+i;
      if(found.has(id))return;
      const px=a*w,py=b*h+Math.sin(elapsed*3+i)*3;
      if(Math.hypot(x*w-px,y*h-py)<Math.max(18,Math.min(h*.062,w*.087))){
        found.add(id);sound([587,740,880,1175].map(f=>f*(1+i*.15)));
        for(let j=0;j<22;j++)bursts.push({px,py,angle:j*2.4,t:0});
        guide(postcards[index][i]);return;
      }
      const z=Math.max(2,Math.round(Math.min(w,h)*.006));
      for(let j=0;j<star.length;j++)for(let l=0;l<star[j].length;l++){
        const color=({b:'#67282c',w:'#fffef2',y:'#ffde32',o:'#f88319'})[star[j][l]];
        if(color){c.fillStyle=color;c.fillRect(Math.round(px+(l-5)*z),Math.round(py+(j-5)*z),z,z)}
      }
    });
    bursts=bursts.filter(p=>{
      p.t+=dt;
      c.fillStyle=p.angle%2>1?'#fe572d':'#ffe635';
      c.fillRect(p.px+Math.cos(p.angle)*p.t*61,p.py+Math.sin(p.angle)*p.t*61+p.t*p.t*33,3,3);
      return p.t<.72;
    });
  }
  return {draw,resetSky,route,get active(){return active},get won(){return found.size===9}};
}

import {landscape} from './landscape.js?v=7';
import {balloonSprite,weather} from './flight.js?v=7';
import {rally} from './rally.js?v=7';
import {carbon} from './city.js?v=7';
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const tone=notes=>document.dispatchEvent(new CustomEvent('tones',{detail:notes}));
export function paint(canvas){
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(x,y,u,v,col,size=1){
    const n=Math.ceil(Math.hypot(x-u,y-v))||1;
    for(let j=0;j<=n;j++)rect(x+(u-x)*j/n,y+(v-y)*j/n,size,size,col);
  }
  function face(points,col){
    c.fillStyle=col;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fill();
  }
  function sky(stops){
    const g=c.createLinearGradient(0,0,0,canvas.height);
    stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));
    rect(0,0,canvas.width,canvas.height,g);
  }
  function circle(x,y,r,col){
    for(let i=-r;i<=r;i++){const k=Math.round(Math.sqrt(r*r-i*i));rect(x-k,y+i,k*2+1,1,col)}
  }
  return {c,rect,line,face,sky,circle};
}
function stage(canvas,controls){
  const $=s=>controls.querySelector(s);
  return {canvas,controls,$,ui:paint(canvas),
    slider:(id,label,value,min,max,step)=>`<label>${label}<output id="${id}-value"></output><input aria-label="${label}" type="range" id="${id}" value="${value}" min="${min}" max="${max}" step="${step}"></label>`,
    group:(name,items)=>`<div class="choices" role="group" aria-label="${name}">${items.map((s,i)=>`<button aria-pressed="${i===0}">${s}</button>`).join('')}</div>`,
    choose:(group,initial,change)=>{
      const buttons=Array.from(group.children);
      function select(n){buttons.forEach((el,i)=>el.setAttribute('aria-pressed',i===n));change(n)}
      buttons.forEach((el,i)=>el.onclick=()=>select(i));select(initial);
    }
  };
}
export function playground(scene){
  const games={shake,carbon,rally,postcard};
  const host=document.getElementById('game'),section=document.getElementById('playground');
  let current='',frame=0,visible=false,session=null,last=0;
  function run(){
    cancelAnimationFrame(frame);last=performance.now();
    if(visible&&!document.hidden&&session?.draw)frame=requestAnimationFrame(tick);
    else if(!visible||document.hidden)session?.pause?.();
  }
  function tick(now){
    if(now-last>=1000/55){session.draw(Math.min(.19,(now-last)*.001));last=now}
    frame=requestAnimationFrame(tick);
  }
  function route(){
    const key=location.hash.slice(1);
    const next=Object.hasOwn(games,key)?key:key==='playground'?'shake':(current||'shake');
    if(next!==current||key==='postcard'){
      session?.dispose?.();
      current=next;section.dataset.game=current;
      for(const a of section.querySelectorAll('.selector a'))a.setAttribute('aria-current',String(a.hash==='#'+current));
      host.innerHTML=`<div class="display"><canvas width="480" height="300"></canvas><div class="readings"></div></div><div class="controls"></div>`;
      session=games[current]({...stage(host.querySelector('canvas'),host.querySelector('.controls')),readings:host.querySelector('.readings'),scene});
      session?.draw?.(0);run();
    }
    if(Object.hasOwn(games,key))requestAnimationFrame(()=>{
      const target=section.querySelector('.selector');
      if(target.getBoundingClientRect().top<0||target.getBoundingClientRect().top>innerHeight*.31)target.scrollIntoView({behavior:'instant',block:'start'});
    });
  }
  window.addEventListener('hashchange',route);route();
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;run()}).observe(host);
  document.addEventListener('visibilitychange',run);
}
export function frequency(floors,braces){return (braces?5.4:3.6)/floors}
function shake({canvas,controls,$,slider,readings,ui}){
  controls.innerHTML=`<h3>Shake the skyline</h3>
  <p>Find the rhythm that makes the tower sway most. Then try to calm it down.</p>
  ${slider('floors','Floors',9,3,12,1)}
  ${slider('rate','Ground motion',.33,.2,1.8,.01)}
  ${slider('damp','Damping',6,1,30,1)}
  <div class="choices"><button id="tune">Match rhythm</button><button id="brace" aria-pressed="false">Bracing</button></div>
  <div class="game-actions"><button class="primary" id="push">Give it a push</button><button id="pause">Pause</button></div>
  <details><summary>What am I seeing?</summary><p>A toy tower with one mode of vibration. Its chosen natural frequency is 3.6 Hz divided by the number of floors. Bracing multiplies that by 1.5. The roof moves relative to a sinusoidally moving base. Motion is exaggerated, with the drawing capped at large displacements.</p></details>`;
  readings.innerHTML='<div>Natural frequency<strong></strong></div><div>Roof swing / base<strong></strong></div><div class="condition"></div>';
  const [natural,swing]=readings.querySelectorAll('strong');
  let n=9,rate=.33,damping=.06,braced=false,fn=.4;
  let phi=0,x=0,v=0,t=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {rect,line,circle,sky,c}=ui;
  const bg=document.createElement('canvas');bg.width=480;bg.height=300;
  const city=paint(bg);
  city.sky(['#425ab0','#fa887d','#ffce89','#819abb']);
  city.circle(344,122,41,'#ffe18c');city.circle(344,122,35,'#fff1b3');
  for(let i=0;i<74;i++)city.rect(i*67%480,i*37%98,1,1,'#ffffff8c');
  for(let j=0;j<9;j++){
    let x=j*129%467,y=30+j*31%111;
    city.rect(x,y,14+j*5,2,'#ffcfb470');city.rect(x+3,y+3,20,1,'#ffcfb45c');
  }
  for(let k=0;k<3;k++){
    const color=['#a16c91','#705680','#383960'][k];
    for(let i=0;i<25;i++){
      const x=i*21,y=185+k*22-((i*19+k*59)%83)*(.8+.2*Math.sin(i));
      city.rect(x,y,24,254-y,color);
      city.rect(x+5,y-4,14,4,color);
      if(i%5===0)city.rect(x+11,y-22,1,22,color);
      for(let u=3;u<21;u+=5)for(let v=y+6;v<243;v+=7)if((u*v+i)%6<2.1)city.rect(x+u,v,3,3,k===2?'#ffba7b':'#ffc8966e');
    }
  }
  city.rect(0,238,480,62,'#333962');
  for(let i=0;i<520;i++)city.rect((i*89)%480,240+i*13%57,2+i%9,1,['#eb967e','#77698a','#434979','#555886'][i%4]+'88');
  function sync(){
    n=+$('#floors').value;rate=+$('#rate').value;damping=+$('#damp').value/100;
    fn=frequency(n,braced);
    $('#floors-value').value=n;$('#rate-value').value=rate.toFixed(2)+' Hz';$('#damp-value').value=Math.round(100*damping)+'%';
    natural.textContent=fn.toFixed(2)+' Hz';
    readings.lastElementChild.textContent=Math.abs(rate-fn)<.01?(damping<.15?'In resonance':'Damped'):(rate<fn?'Below resonance':'Above resonance');
    $('#pause').textContent=paused?'Resume':'Pause';
    if(paused)draw(0);
  }
  controls.oninput=sync;
  $('#brace').onclick=e=>{braced=!braced;e.target.setAttribute('aria-pressed',braced);sync()};
  $('#tune').onclick=()=>{$('#rate').value=fn;paused=false;sync()};
  $('#pause').onclick=()=>{paused=!paused;sync()};
  $('#push').onclick=()=>{v+=Math.sign(v||1)*fn*25;paused=false;sync();tone([165,110])};
  canvas.title='Tap either side to push the tower';
  canvas.onclick=e=>{v+=fn*(e.offsetX<canvas.clientWidth/2?-26:26);paused=false;sync()};
  function draw(dt){
    if(paused&&dt)return;
    t+=dt;
    // Relative displacement under harmonic base excitation, integrated in small steps.
    const omega=2*Math.PI*fn,drive=2*Math.PI*rate;
    for(let i=0;i<12;i++){
      phi+=drive*dt/12;
      v+=(drive*drive*Math.sin(phi)-2*damping*omega*v-omega*omega*x)*dt/12;
      x+=v*dt/12;
    }
    const base=Math.sin(phi)*3, offset=85*Math.tanh(3*x/85);
    c.drawImage(bg,0,0);
    const amp=Math.hypot(x,v/drive);
    swing.textContent=amp.toFixed(1)+'×';
    rect(0,273,480,27,'#121c36');rect(0,270,480,4,'#1d2b4e');
    const center=240+base;
    rect(center-76,256,152,14,'#0f203c');rect(center-76,256,152,4,'#bcc6d1');
    for(let j=-66;j<68;j+=12)rect(center+j,264,6,4,'#f3a15b');
    function floorX(i){return center+offset*(1-Math.cos(i/n*Math.PI/2))}
    for(let i=0;i<n;i++){
      const a=floorX(i),b=floorX(i+1),y=256-i*18;
      for(let j=0;j<18;j++){
        const xx=a+(b-a)*j/18;
        rect(xx-39,y-j,79,1,'#122139');rect(xx+24,y-j,13,1,'#283959');
        if(j>2&&j<15)for(let w=0;w<5;w++)rect(xx-34+12*w,y-j,9,1,(i*7+w*3)%8<4?'#7cb2cb':'#ffcf82');
      }
      if(braced){
        line(a-36,y-1,b+20,y-16,'#ff6649',2);line(a+20,y-1,b-36,y-16,'#ff6649',2);
      }
      rect(b-41,y-18,83,3,'#e9e1c6');
    }
    const roof=floorX(n),y=255-n*18;
    rect(roof-24,y-10,19,10,'#173157');rect(roof-24,y-10,18,2,'#c8daec');
    rect(roof+14,y-22,2,22,'#11203e');circle(roof+15,y-22,2,t%1>.5?'#fffbd4':'#ff5335');
    for(let k=0;k<9;k++)rect(center-3+k*2,281+Math.sin(phi+k*.7)*3,1,3,'#9cbbd6');
    for(const sign of [-1,1]){
      const x=center+sign*61;
      line(x,283,x+sign*15,283,'#ffb773',2);line(x+sign*15,283,x+sign*10,278,'#ffb773',2);line(x+sign*15,283,x+sign*10,288,'#ffb773',2);
    }
  }
  sync();return {draw};
}
function postcard({canvas,controls,$,readings,scene,group,choose,slider}){
  canvas.width=600;canvas.height=335;
  controls.innerHTML=`<h3>Wish you were here</h3><p>Make a little print from the places in my story.</p>
    ${group('Landscape',['Alps','Nepal','Medellín'])}${group('Light',['Day','Night'])}${group('Weather',['Clear','Snow','Rain','Stars'])}
    ${slider('moment','Moment',1,0,36,.2)}
    <label>Your message<input maxlength="52" type="text" id="greeting" value="Greetings from the Swiss Alps"></label>
    <div class="game-actions"><button class="primary" id="save-card">Save PNG ↓</button><button id="shuffle">Shuffle</button></div>`;
  const [places,lights,conditions]=controls.querySelectorAll('.choices');
  const label=document.createElement('strong');readings.append(label);
  const target=document.createElement('canvas');target.width=600;target.height=335;
  const balloon=balloonSprite(document.createElement('canvas'));
  const caption=$('#greeting'),c=canvas.getContext('2d');
  const names=['the Swiss Alps','Nepal','Medellín'];
  let loc=scene.index,night=scene.night||scene.won,kind=scene.won?3:0,time=1,custom=false,frame;
  let last='';
  function render(){
    const key=loc+'/'+night;
    if(last!==key){frame=landscape(target,loc,night);last=key}
    frame(time);
    c.imageSmoothingEnabled=false;c.drawImage(target,0,0);
    c.drawImage(balloon,Math.round(46+time*7),Math.round(60+15*Math.cos(time/4)),34,49);
    weather(canvas,kind,time);
    if(scene.won){
      c.save();c.translate(541,56);c.rotate(.15);c.strokeStyle='#ffd584';c.lineWidth=2;
      for(const r of [37,33]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
      c.fillStyle='#132844cd';c.fill();c.fillStyle='#ffd584';c.font='bold 11px monospace';c.textAlign='center';
      c.fillText('★ ★ ★',0,-11);c.fillText('9 / 9',0,4);c.fillText('AIR MAIL',0,18);c.restore();
    }
    label.textContent=caption.value;
    $('#moment-value').value=time.toFixed(1)+' s';
  }
  const setPlace=i=>{loc=i;if(!custom)caption.value='Greetings from '+names[i];render()};
  choose(places,loc,setPlace);choose(lights,+night,i=>{night=!!i;render()});choose(conditions,kind,i=>{kind=i;render()});
  $('#moment').oninput=e=>{time=+e.target.value;render()};
  caption.oninput=()=>{custom=true;render()};
  $('#shuffle').onclick=()=>{
    const rnd=n=>Math.floor(Math.random()*n);
    places.children[rnd(3)].click();lights.children[rnd(2)].click();conditions.children[rnd(4)].click();
    time=rnd(36);$('#moment').value=time;render();
  };
  $('#save-card').onclick=()=>{
    const out=document.createElement('canvas');out.width=1872;out.height=1200;
    const ctx=out.getContext('2d');ctx.fillStyle='#fff9e8';ctx.fillRect(0,0,out.width,out.height);
    ctx.imageSmoothingEnabled=false;ctx.drawImage(canvas,36,36,1800,1005);
    ctx.fillStyle='#162b40';ctx.font='bold 52px Inter, sans-serif';ctx.fillText(caption.value,44,1139,1360);
    ctx.textAlign='right';ctx.font='bold 23px monospace';ctx.fillText('BIKALPA GAUTAM',1824,1121);ctx.fillText('bikalpagautam.com.np',1824,1154);
    out.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='postcard-'+['alps','nepal','medellin'][loc]+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
    });
  };
}

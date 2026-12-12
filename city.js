// Group K, CLD thermal retrofit. Each tile stands for 100 m² of external wall.
export const materials=[
 ['Hempcrete',250,33,49,'#e98144','#ad4532','#ffd988'],
 ['Wood fibre',151,19.8,44,'#cf8e6c','#854c56','#ffc191'],
 ['Cork',141,18.8,31,'#e3b850','#bc663b','#fff7ac'],
 ['Stone wool',127,16.6,0,'#81b6cb','#466797','#cbf2ee']
];
export function totals(plots){
  let cost=0,stored=0,count=0;
  for(const tower of plots)for(const m of tower){
    cost+=Math.round(100*materials[m][2]);stored+=materials[m][3]*100;count++;
  }
  return {cost,stored,count,won:count>=12&&cost<=24000&&stored>=36000};
}
export function carbon({canvas,controls,$,readings,ui}){
  const plots=Array.from({length:9},()=>[]);
  const {rect,face,line,sky,c}=ui;
  let selected=4,mat=1,visited=[],time=0,added=0,undo=[],dirty=true;
  controls.innerHTML=`<h3>Carbon city</h3><p>Build 12 floors within <b>24 t CO₂e</b>. Can your insulation also store <b>36 t CO₂</b>? Pick a plot and a material.</p>
  <div class="materials">${materials.map(([name,mm,cost,,col])=>`<button style="--mat:${col}">${name}<small>${(cost/10).toFixed(2)} t</small></button>`).join('')}</div>
  <p id="spec"></p>
  <div class="plot"><button aria-label="Previous plot">←</button><strong></strong><button aria-label="Next plot">→</button></div>
  <div class="game-actions"><button id="build" class="primary">Add floor</button><button id="undo">Undo</button><button id="clear">Reset</button></div>
  <p id="verdict" role="status"></p>
  <details><summary>Where do the numbers come from?</summary><p>Each floor represents 100 m² of wall insulation at the same thermal resistance. These are our <a href="#cld">CLD retrofit</a> values. We track upfront emissions and biogenic carbon storage separately. Storage depends on what happens at end of life. The challenge targets and city are fictional. Other building components are excluded.</p></details>`;
  readings.innerHTML='<div>Floors<strong></strong></div><div>Upfront · t CO₂e<strong></strong></div><div>Stored · t CO₂<strong></strong></div>';
  const [floors,cost,storage]=readings.querySelectorAll('strong');
  const buttons=[...$('.materials').children];
  const plot=i=>[240+((i%3)-Math.floor(i/3))*71,96+((i%3)+Math.floor(i/3))*34];
  function update(){
    const stats=totals(plots),[name,mm,,saved]=materials[mat];
    floors.textContent=stats.count+' / 12';cost.textContent=(stats.cost/1000).toFixed(2)+' / 24';
    storage.textContent=(stats.stored/1000).toFixed(1)+' / 36';
    cost.style.color=stats.cost>24000?'#ff9370':'';
    $('#spec').textContent=name+' · '+mm+' mm · stores '+(saved/10).toFixed(1)+' t per floor';
    $('.plot strong').textContent='Plot '+(selected+1)+'  ·  '+plots[selected].length+' / 4';
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',mat===i));
    $('#undo').disabled=!undo.length;$('#build').disabled=plots[selected].length>=4;
    $('#verdict').textContent=stats.won?'You did it! Both targets met.':stats.cost>24000?'Over budget. Undo a floor and try a lighter footprint.':stats.count>=12?'Enough floors. Try storing more carbon.':plots[selected].length>=4?'This plot is full. Pick a new plot.':'';
    dirty=true;
  }
  buttons.forEach((b,i)=>b.onclick=()=>{mat=i;update()});
  $('.plot button').onclick=()=>{selected=(selected+8)%9;update()};
  $('.plot button:last-child').onclick=()=>{selected=(selected+1)%9;update()};
  $('#build').onclick=()=>{
    if(plots[selected].length===4)return;
    plots[selected].push(mat);undo.push(selected);added=time+.3;
    update();
    document.dispatchEvent(new CustomEvent('tones',{detail:totals(plots).won?[523,659,784,1047]:[330+plots[selected].length*82]}));
  };
  $('#undo').onclick=()=>{if(undo.length){selected=undo.pop();plots[selected].pop();added=0;update()}};
  $('#clear').onclick=()=>{plots.forEach(a=>a.length=0);undo=[];added=0;selected=4;update()};
  canvas.setAttribute('aria-label','Isometric neighbourhood. Select a plot here or with the previous and next buttons.');
  canvas.onclick=e=>{
    const x=e.offsetX*480/canvas.clientWidth,y=e.offsetY*300/canvas.clientHeight;
    for(const [i,px,py,h] of visited.slice().reverse()){
      if(Math.abs(x-px)/64+Math.max(0,py-h-y,y-py)/30<=1){selected=i;update();break}
    }
  };
  function diamond(x,y,w,h,col){face([[x-w,y],[x,y-h],[x+w,y],[x,y+h]],col)}
  function box(x,y,w,d,h,left,right,top){
    face([[x-w,y],[x,y+d],[x,y+d-h],[x-w,y-h]],left);
    face([[x+w,y],[x,y+d],[x,y+d-h],[x+w,y-h]],right);
    diamond(x,y-h,w,d,top);
  }
  function tree(x,y){
    diamond(x+3,y,8,3,'#457753');rect(x-1,y-13,3,13,'#774846');
    box(x,y-7,7,4,11,'#479f55','#1b7462','#95d967');
  }
  function draw(dt){
    time+=dt;
    if(!dirty&&time>added+.05)return;
    dirty=false;visited=[];
    sky(['#83cbe1','#b0e8e8','#5db6cd']);
    for(let i=0;i<144;i++)rect((i*83)%480,45+(i*73)%252,3+i%11,1,'#e3fff750');
    box(240,164,220,106,12,'#88674e','#4d4851','#405762');
    for(let i=0;i<4;i++){
      const x=240+i*71,y=51+i*34;
      for(let j=0;j<21;j++){
        line(x-10*j,y+4.8*j,x-10*j-3,y+4.8*j+1.44,'#fae6ae');
        line(480-x+10*j,y+4.8*j,480-x+10*j+3,y+4.8*j+1.44,'#fae6ae');
      }
    }
    for(const i of [0,1,3,2,4,6,5,7,8]){
      const [x,y]=plot(i),list=plots[i],chosen=i===selected;
      visited.push([i,x,y,list.length*15+9]);
      box(x,y+1,63,30,3,'#a1a590','#728792',chosen?'#fff9af':'#efebe0');
      diamond(x,y-3,59,27,chosen?'#ff854c':'#80bb6a');
      diamond(x,y-3,chosen?53:56,chosen?24:25,chosen?'#c8e589':'#9acf73');
      if(!list.length){
        tree(x-30,y-2);tree(x+25,y-8);
        c.fillStyle=chosen?'#99382a':'#386552';c.font='bold 12px monospace';c.textAlign='center';c.fillText(i+1,x,y+2);
      }else{
        diamond(x+3,y-4,41,19,'#568c61');
        list.forEach((m,j)=>{
          const [,,,,left,right,top]=materials[m];
          const lift=i===undo.at(-1)&&j===list.length-1?Math.max(0,added-time)**2*260:0;
          const yy=Math.round(y-5-j*15-lift);
          box(x,yy,32,15,15,left,right,top);
          for(let k=0;k<4;k++)for(const s of [-1,1]){
            const a=x+s*(4+k*7),b=yy+1-k*3.28;
            line(a,b,a+4*s,b-2,'#153755',3);
            line(a,b+3,a+4*s,b+1,s>0?'#204762':'#406789',3);
          }
          if(j===list.length-1){
            box(x-6,yy-16,11,5,4,'#b2b0a4','#827f83','#fbf5d8');
            box(x+12,yy-15,6,3,6,'#9c9a92','#727278','#e2e0d3');
          }
        });
        tree(x+35,y+4);
      }
      if(chosen){const y0=y-23-list.length*15;face([[x-7,y0-10],[x+7,y0-10],[x,y0]],'#f34322')}
    }
    for(const [x,y,col] of [[66,143,'#fa4a30'],[135,204,'#ffc751'],[362,196,'#faffed'],[270,245,'#f66442']]){
      box(x,y,8,4,4,col,'#172f42',col);box(x,y-4,5,2,3,'#263e53','#223846','#fff6eb');
    }
  }
  update();return {draw};
}

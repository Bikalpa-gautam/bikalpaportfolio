// Local 3D height field with an orthographic camera. East to the right,
// north up in the original grid. Pin positions are footprint vertex means.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function relief(canvas,grid,features){
  const c=canvas.getContext('2d');
  const colors=['#145268','#18686b','#1f8270','#30996a','#5fac66','#82bc65','#aad070','#c5d881','#ffe69d','#ffc878','#fe9c67','#ed7653','#ba5551'];
  const samples=Array.from(grid,(v,i)=>{
    const x=i%160,y=Math.floor(i/160);
    const rgb=parseInt(colors[Math.floor(v/20)].slice(1),16);
    const k=clamp(1+(v-grid[i+(x===159?0:1)])*.051+(grid[i+(y===88?0:160)]-v)*.047,.54,1.29);
    return {x,y,z:v,fill:'rgb('+[rgb>>16,rgb>>8&255,rgb&255].map(n=>Math.round(n*k))+')'};
  });
  function lookup(x,y){return samples[clamp(Math.round(y),0,88)*160+clamp(Math.round(x),0,159)]}
  function face(a,b,d,e,color){
    c.beginPath();c.moveTo(a.u,a.v);c.lineTo(b.u,b.v);c.lineTo(d.u,d.v);c.lineTo(e.u,e.v);
    c.closePath();c.fillStyle=c.strokeStyle=color;c.fill();c.stroke();
  }
  function draw(degrees,tilt,height,year,streams,zoom=1,coarse=false){
    const theta=degrees*Math.PI/180,cx=Math.cos(theta),sx=Math.sin(theta);
    const lean=tilt*Math.PI/180,sy=Math.sin(lean),cy=Math.cos(lean);
    const hscale=height*.1995*cy;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const p of samples){
      const a=p.x*cx-p.y*sx,b=p.x*sx+p.y*cx;
      p.u=a;p.v=b*sy-p.z*hscale;p.base=b*sy+3.8;
      left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,p.v);bottom=Math.max(bottom,p.base);
    }
    const scale=zoom*Math.min(975/(right-left),493/(bottom-top));
    const dx=520-scale*(right+left)/2,dy=284-scale*(top+bottom)/2;
    for(const p of samples){p.u=p.u*scale+dx;p.v=p.v*scale+dy;p.base=p.base*scale+dy}
    c.clearRect(0,0,1040,560);c.lineWidth=1;
    const step=coarse?2:1;
    for(let j=0;j<88;j+=step){
      const y=cx<0?88-j:j,v=cx<0?y-step:y+step;
      for(let i=0;i<159;i+=step){
        const x=sx<0?159-i:i,u=clamp(sx<0?x-step:x+step,0,159);
        const a=samples[y*160+x],b=samples[y*160+u],d=samples[v*160+u],e=samples[v*160+x];
        face(a,b,d,e,a.fill);
      }
    }
    function side(a,b,color){
      face(a,b,{u:b.u,v:b.base},{u:a.u,v:a.base},color);
      c.strokeStyle='#d6f5e33d';
      for(let z=0;z<Math.min(a.z,b.z);z+=32){
        const h=(3.8+z*hscale)*scale;
        c.beginPath();c.moveTo(a.u,a.base-h);c.lineTo(b.u,b.base-h);c.stroke();
      }
    }
    for(let i=0;i<159;i++)side(lookup(i,cx>0?88:0),lookup(i+1,cx>0?88:0),'#14535b');
    for(let j=0;j<88;j++)side(lookup(sx>0?159:0,j),lookup(sx>0?159:0,j+1),'#123d4e');
    if(streams)for(const line of features.rivers){
      c.beginPath();
      line.forEach(([x,y],i)=>{
        const [a,b]=line[Math.max(0,i-1)],n=Math.ceil(Math.hypot(x-a,y-b))||1;
        for(let j=1;j<=n;j++){
          const p=lookup(a+(x-a)*j/n,b+(y-b)*j/n);c.lineTo(p.u,p.v);
        }
      });
      c.strokeStyle='#103f80';c.lineWidth=4;c.stroke();c.strokeStyle='#85eeff';c.lineWidth=2;c.stroke();
    }
    if(year)for(const [x,y] of features.pins[year]){
      const p=lookup(x,y),u=Math.round(p.u),v=Math.round(p.v),w=Math.max(4,Math.round(scale*1.18));
      c.fillStyle='#7d271f';c.fillRect(u-1,v-w-1,w+2,w+2);
      c.fillStyle='#ff5e30';c.fillRect(u,v-w,w,w);c.fillStyle='#ffeace';c.fillRect(u,v-w,w,w*.45);
    }
  }
  function probe(u,v){
    let best=Infinity,sample;
    for(const p of samples){
      const d=(p.u-u)**2+(p.v-v)**2;
      if(d<best){best=d;sample=p}
    }
    return best<150?Math.round(1883.69+sample.z/255*(2810.54-1883.69)):null;
  }
  return {draw,probe};
}
export async function mapView(node,promise){
  const $=s=>node.querySelector(s);
  node.className='atlas';
  node.innerHTML=`<canvas width="1040" height="560" tabindex="0" aria-label="El Uvito terrain. Drag or use arrows to turn. Hover or tap for approximate height."></canvas>
    <div class="map-legend"><b>Drag to orbit</b><output>Tap for elevation</output></div>
    <div class="gallery"><button>2010</button><button>2019</button><button>2021</button><button aria-pressed="true">Streams</button><button>Reset</button></div>
    <div class="map-tools"><label>Relief <input aria-label="Relief" type="range" value="1" min=".2" max="2.6" step=".05"></label><label>Zoom <input aria-label="Zoom" type="range" min=".8" max="2.2" value="1" step=".05"></label></div>
    <small aria-live="polite"></small>`;
  const cv=$('canvas'),[exaggerate,zoom]=node.querySelectorAll('input');
  const buttons=Array.from(node.querySelectorAll('button'));
  let angle=29,tilt=34,streams=true,year=2021,grab,raf=0;
  try{
    const [grid,features]=await Promise.all([promise,fetch('assets/uvito.json').then(r=>r.json())]);
    if(!grid)throw Error('Missing grid');
    const {draw,probe}=relief(cv,grid,features);
    function render(){
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(()=>draw(angle,tilt,+exaggerate.value,year,streams,+zoom.value,!!grab));
      buttons.slice(0,3).forEach(b=>b.setAttribute('aria-pressed',+b.textContent===year));
      buttons[3].setAttribute('aria-pressed',streams);
      $('small').textContent=year+'  ·  '+features.pins[year].length+' detected building footprints in red  ·  '+Number(exaggerate.value).toFixed(2)+'× relief';
    }
    buttons.slice(0,3).forEach(b=>b.onclick=()=>{year=+b.textContent;render()});
    buttons[3].onclick=()=>{streams=!streams;render()};
    buttons[4].onclick=()=>{angle=29;tilt=34;exaggerate.value=zoom.value=1;year=2021;streams=true;render()};
    exaggerate.oninput=zoom.oninput=render;
    cv.onpointerdown=e=>{
      if(!e.isPrimary)return;
      cv.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY,angle,tilt];inspect(e);
    };
    function inspect(e){
      const r=cv.getBoundingClientRect(),v=probe((e.clientX-r.x)*1040/r.width,(e.clientY-r.y)*560/r.height);
      $('output').value=v?'≈ '+v.toLocaleString('en-GB')+' m':'Tap for elevation';
    }
    cv.onpointermove=e=>{
      if(!grab)return inspect(e);
      angle=grab[2]+(e.clientX-grab[0])*.54;tilt=clamp(grab[3]+(e.clientY-grab[1])*.36,16,82);
      $('output').value='Tilt '+Math.round(tilt)+'°';render();
    };
    cv.onlostpointercapture=()=>{grab=null;render()};
    cv.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      angle+=e.key==='ArrowRight'?10:e.key==='ArrowLeft'?-10:0;
      tilt=clamp(tilt+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),16,82);render();
    };
    render();
  }catch{node.textContent='The compact terrain could not load. Open the full map below.'}
}

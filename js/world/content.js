// Work list and generative covers for projects without a picture.
export const WORK=[
  {t:'El Uvito & La Palma',y:'2026',art:'terrain',
   d:'My master thesis: a 3D model of two hillside settlements in Medellín for talking about climate risk with the people who live there. It grew from a bilingual web map into a Unity flood model with nature-based solutions.',
   l:[['Web map','https://eluvito.netlify.app/'],['Code','https://github.com/Bikalpa-gautam/Third-Semester-Project']]},
  {t:'Finite elements you can walk through',y:'2026',img:'viewer',
   d:'Animated Abaqus results moved into an interactive Unity viewer: three loads, three fields and two meshes, with the mesh edges and colour scales kept intact.',l:[]},
  {t:'Not all synthetic defects are useful',y:'2026',art:'cracks',
   d:'Which generated images of concrete defects actually help a model recognise real cracks and spalling on bridges? A target-aware way to choose them.',l:[['Demo','https://sciml.netlify.app/']]},
  {t:'Qubits are not enough',y:'2026',art:'qubits',
   d:'A manuscript on finding a structure’s natural frequencies with variational quantum algorithms, and where deflation and measurement noise stop them.',l:[['Code','https://github.com/Akil003/QubitsAreNotEnough']]},
  {t:'Tragwerk',y:'2026',art:'truss',d:'Structural analysis as a cloud service with an open API.',l:[['Repository','https://github.com/Bikalpa-gautam/Analysis']]},
  {t:'Two wings, two roofs',y:'2026',img:'house',d:'A thermal refurbishment of the CLD building: one attic holds offices, the other storage, so each roof gets its own detail. Hempcrete walls with a lime finish.',l:[]},
  {t:'Reclaimed pavilion',y:'',art:'planks',d:'Built from salvaged parts whose sizes set the geometry. It won the Student Choice Award.',l:[]},
  {t:'A 12.2 m footbridge',y:'2023',art:'modes',d:'Walking-induced vibration of a light footbridge, modelled in Abaqus at Université Laval and checked against measurements.',l:[['Try it','lab.html#bridge-lab']]},
  {t:'Scream detection on site',y:'2024',art:'waves',d:'Real-time scream detection and position estimation for worker safety on construction sites, published with Springer.',l:[['Paper','https://doi.org/10.1007/978-981-95-6386-9_3']]}
];

let terrainBytes=null;
fetch('assets/terrain.bin').then(r=>r.ok?r.arrayBuffer():null).then(b=>{if(b)terrainBytes=new Uint8Array(b);}).catch(()=>{});
export function cover(kind,canvas,t=0){
  const W=canvas.width,H=canvas.height,c=canvas.getContext('2d');
  c.fillStyle='#ebe3d4';c.fillRect(0,0,W,H);
  const ink='#1d2230',acc='#d9633b';c.lineCap='round';
  if(kind==='terrain'){
    if(!terrainBytes){c.fillStyle=ink;return;}
    for(let lv=10;lv<250;lv+=12){c.beginPath();c.strokeStyle=lv%48===10?acc:'rgba(29,34,48,.55)';c.lineWidth=lv%48===10?2:1;
      for(let y=0;y<88;y++)for(let x=0;x<159;x++){const a=terrainBytes[y*160+x],b=terrainBytes[y*160+x+1],d=terrainBytes[(y+1)*160+x];
        const X=x/160*W,Y=y/89*H,sx=W/160,sy=H/89;
        if((a-lv)*(b-lv)<0){const f=(lv-a)/(b-a);c.moveTo(X+f*sx,Y);c.lineTo(X+f*sx,Y+sy*.9);}
        if((a-lv)*(d-lv)<0){const f=(lv-a)/(d-a);c.moveTo(X,Y+f*sy);c.lineTo(X+sx*.9,Y+f*sy);}}
      c.stroke();}
  }else if(kind==='cracks'){
    let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const crack=(x,y,a,d)=>{if(d>9)return;const l=W*.05+r()*W*.08,x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;c.lineWidth=Math.max(1,5-d*.5);c.strokeStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();crack(x2,y2,a+(r()-.5)*.9,d+1);if(r()<.35)crack(x2,y2,a+(r()-.5)*2,d+2);};
    crack(W*.08,H*.2,.45,0);crack(W*.6,H*.05,1.5,1);crack(W*.9,H*.85,3.6,1);
    c.lineWidth=3;c.strokeStyle=acc;c.setLineDash([12,8]);c.strokeRect(W*.05,H*.12,W*.45,H*.62);c.setLineDash([]);
  }else if(kind==='qubits'){
    for(let i=0;i<3;i++){const cx=W*(.22+i*.28),cy=H*.5,R=Math.min(W,H)*.17;c.strokeStyle='rgba(29,34,48,.6)';c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,R,0,7);c.stroke();c.beginPath();c.ellipse(cx,cy,R,R*.32,0,0,7);c.stroke();
      const a=t*(.6+i*.3)+i,x=cx+Math.cos(a)*R*.8,y=cy-R*.55+Math.sin(a)*R*.25;c.strokeStyle=acc;c.lineWidth=3;c.beginPath();c.moveTo(cx,cy);c.lineTo(x,y);c.stroke();c.fillStyle=acc;c.beginPath();c.arc(x,y,6,0,7);c.fill();}
  }else if(kind==='truss'){
    const n=10,x0=W*.06,dx=W*.88/n,yb=H*.72,yt=H*.36,def=i=>Math.sin(Math.PI*i/n)*H*.06*(1+Math.sin(t)*.3);c.lineWidth=3;
    for(let i=0;i<n;i++){const s=Math.abs(Math.cos(Math.PI*(i+.5)/n));c.strokeStyle=s>.5?acc:ink;const xa=x0+i*dx,xb=xa+dx;
      c.beginPath();c.moveTo(xa,yb+def(i));c.lineTo(xb,yb+def(i+1));c.moveTo(xa,yt+def(i));c.lineTo(xb,yt+def(i+1));c.moveTo(xa,yb+def(i));c.lineTo(xa,yt+def(i));c.moveTo(i%2?xa:xb,yb+def(i%2?i:i+1));c.lineTo(i%2?xb:xa,yt+def(i%2?i+1:i));c.stroke();}
  }else if(kind==='planks'){
    let s=9;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<26;i++){c.save();c.translate(W*.5+(r()-.5)*W*.2,H*.18+i*H*.026);c.rotate((r()-.5)*.25);c.fillStyle=['#b98c5a','#a7764b','#c9a06c','#8e6a48',acc][i%5];c.fillRect(-W*(.2+r()*.18),-H*.012,W*(.4+r()*.3),H*.022);c.restore();}
  }else if(kind==='modes'){
    for(let k=0;k<9;k++){c.strokeStyle=k===4?acc:'rgba(29,34,48,.35)';c.lineWidth=k===4?3:1.2;c.beginPath();for(let x=0;x<=W*.84;x+=4){const s=x/(W*.84),y=H*.5+Math.sin(Math.PI*s)*(k-4)*H*.06*Math.cos(t*2);x?c.lineTo(W*.08+x,y):c.moveTo(W*.08+x,y);}c.stroke();}
  }else if(kind==='waves'){
    c.lineWidth=2;for(let i=0;i<120;i++){const x=W*.06+i*W*.0073,a=Math.exp(-((i-60)**2)/300)*H*.32+Math.random()*H*.03;c.strokeStyle=Math.abs(i-60)<12?acc:ink;c.beginPath();c.moveTo(x,H*.5-a);c.lineTo(x,H*.5+a);c.stroke();}
  }
}

const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const groupK='Group K · Ieva Andrejevaite, Lorenzo Cipelletti, Bikalpa Gautam, Indrit Koka and Nicolò Spinoglio · Materials and Construction, ETH Zürich.';

export const projects=[
  {id:'el-uvito',year:'2026',kicker:'Master thesis · Climate risk · Medellín',title:'El Uvito & La Palma',img:null,gen:'terrain',
   short:'A 3D teaching model of two hillside settlements in Medellín, for talking about climate risk with the people who live there.',
   tags:['Unity','GIS','Flood model','Web map'],
   lead:'What changes when a hillside neighbourhood grows towards a stream?',
   body:['My master thesis sits within PARCS at the Chair of Sustainable Construction. It builds a pedagogical 3D model of El Uvito and La Palma, two informal settlements in Medellín, so that residents and trainers can see terrain, buildings, streams and hazards in one place.',
     'The first prototype was a bilingual web map: switch on the building footprints for 2010 and 2021, add streams, buffers and mapped hazards, and compare compact growth, expansion and restoration through 2040. The scenarios illustrate choices and assumptions; they cannot say which individual plots are safe.',
     'The model then moved to Unity, with nature-based solutions and a flood simulation built on the project GIS data. Try the simplified relief in the lab below.'],
   links:[['Explore the web map','https://eluvito.netlify.app/'],['Source code','https://github.com/Bikalpa-gautam/Third-Semester-Project'],['Open the relief in the lab','#terrain-lab']],
   credit:'Supervised by Ricardo Pérez-Restrepo and Prof. Guillaume Habert, Chair of Sustainable Construction, ETH Zürich.'},
  {id:'unity',year:'2026',kicker:'Semester project · Structural analysis',title:'From Abaqus to Unity',img:'viewer',
   short:'Animated finite element results moved out of Abaqus into an interactive viewer, without losing the mesh, frames or colour scale.',
   tags:['Abaqus','ParaView','Blender','Unity'],
   shots:[['viewer','Displacement'],['mesh','Von Mises stress'],['stress','Bending stress']],
   lead:'A coloured beam is only useful if you know what its colours mean.',
   body:['I wanted to move an animated finite element result out of Abaqus without losing track of the mesh, frame order or colour scale. The mesh edges visible in ParaView disappeared on export, so I turned the edges into thin tubes that travel with the model.',
     'Three loads (400, 600 and 800 N), three result fields and two mesh settings gave 18 animated GLB files with 11 frames each. Blender handled the animation, and separate legend files kept the numerical scales attached to each case.',
     'Unity displays precomputed results. Detailed analysis stays in Abaqus and ParaView, and deployment in augmented reality is a future step.'],
   credit:'AR-Assisted Finite Element Modelling · Semester project supervised by Prof. Eleni Chatzi and Dr. Konstantinos Vlachas.'},
  {id:'sciml',year:'2026',kicker:'Scientific ML · IBK chair',title:'Not all synthetic defects are useful',img:null,gen:'defects',
   short:'Choosing which synthetic concrete-defect images actually help a model recognise real cracks, spalling and corrosion.',
   tags:['Deep learning','dacl10k','CODEBRIM','Data selection'],
   lead:'More training data is not automatically better data.',
   body:['Generated images of concrete defects are cheap to make, but some of them teach a model the wrong things. This project selects synthetic images with the real target in mind, using dacl10k as the real-world target and CODEBRIM alongside it, to test which synthetic samples improve recognition of real bridge defects.',
     'It was my project for Scientific Machine and Deep Learning for Design and Construction, with a live demo site.'],
   links:[['Open the demo','https://sciml.netlify.app/'],['Demo code','https://github.com/Bikalpa-gautam/SciML-Demo']],
   credit:'Supervised by Rafael Bischof and Andreas Müller, IBK, ETH Zürich.'},
  {id:'qubits',year:'2026',kicker:'Manuscript · Quantum computing × structures',title:'Qubits are not enough',img:null,gen:'qubits',
   short:'How far variational quantum algorithms can really go for structural modal analysis, and where deflation and measurement noise stop them.',
   tags:['VQE','Modal analysis','Python','Manuscript'],
   lead:'Can a quantum computer find a structure’s natural frequencies?',
   body:['Modal analysis is an eigenvalue problem, and variational quantum eigensolvers are built for eigenvalue problems. The manuscript “Qubits Are Not Enough: Deflation and Measurement Limits in Variational Quantum Modal Analysis” examines what it takes to get higher modes out of such solvers, and how deflation and finite measurement budgets limit the result.',
     'The frame in the lab below shows the classical version of the same problem: three modes, three frequencies.'],
   links:[['Code on GitHub','https://github.com/Akil003/QubitsAreNotEnough'],['Pluck the frame','#frame-lab']],
   credit:'Manuscript in revision.'},
  {id:'tragwerk',year:'2026',kicker:'Side project · Software',title:'Tragwerk',img:null,gen:'truss',
   short:'Structural analysis software that lives in the cloud: scriptable, open API, code checks built in.',
   tags:['Cloud','API','Structural analysis'],
   lead:'What if structural analysis worked like modern software?',
   body:['Tragwerk is my attempt at a cloud-native structural analysis tool: models defined in code or through an open API, analysis on a server, and code-compliance checks attached to the results. It is an early-stage project that I build alongside my studies.'],
   links:[['Repository','https://github.com/Bikalpa-gautam/Analysis']]},
  {id:'cld',year:'2026',kicker:'Building retrofit · ETH Zürich',title:'Two wings, two roof details',img:'house',
   short:'A thermal refurbishment proposal for the CLD building that treats an office attic and a storage attic differently.',
   tags:['Retrofit','Hempcrete','LCA'],
   shots:[['house','Building'],['wall','Wall layers'],['roof','Roof layers']],
   lead:'The south attic houses offices. The north attic stores things. Why insulate both roofs the same way?',
   body:['Our group proposed insulating the roof slope above the offices and the attic floor below the unheated store. That keeps the north attic outside the heated envelope and lets us keep its roof with local repairs.',
     'For the walls, we paired the existing brickwork with 250 mm of hempcrete and a lime finish. Hempcrete had the highest upfront emissions of the four insulation options we compared; its moisture buffering and its ability to take lime render directly made the case.',
     'With district heating, we estimated greenhouse gas payback periods of 2.0 years for the south roof, 2.2 for the north attic floor and 9.4 for the walls.'],
   credit:groupK},
  {id:'steel',year:'2026',kicker:'Steel detailing · Tekla',title:'Steel carport',img:'carport',
   short:'From a Tekla model to formwork and connection details where a new steel frame meets an existing wall.',
   tags:['Tekla Structures','Detailing','Drawings'],
   shots:[['carport','Steel frame and concrete substructure']],
   lead:'How do you fit a new steel frame against an existing wall?',
   body:['In Tekla Structures I traced the carport from its concrete slab to the roof purlins, using a plan, sections and an axonometric view to show where the new structure meets the existing building.',
     'The drawing moves from a 1:25 plan to 1:5 details at the column heads and wall connections. Numbered circles tie the close-ups back to the full frame.'],
   credit:'Formwork and steel drawing · Educational exercise in Tekla Structures.'},
  {id:'footbridge',year:'2023',kicker:'Bridge dynamics · Université Laval',title:'A 12.2 m footbridge',img:null,gen:'bridge',
   short:'Pedestrian-induced vibration of a light footbridge, modelled in Abaqus and checked against measurements.',
   tags:['Abaqus','Dynamics','Mitacs'],
   lead:'On a light footbridge, the rhythm of someone’s steps can matter as much as their weight.',
   body:['During my Mitacs Globalink internship in Québec City, I modelled a pedestrian bridge in Abaqus, extracted its first five natural frequencies and mode shapes, then varied the walking pace and tracked the acceleration at midspan.',
     'I compared a moving-force model with one that included the pedestrian’s mass and damping, and checked the predictions against experimental measurements.'],
   links:[['Try the resonance figure','#bridge-lab']],
   credit:'Mitacs Globalink research internship with Prof. Pampa Dey, Université Laval.'},
  {id:'earth',year:'2026',kicker:'Materials lab · ETH Zürich',title:'Earth as a building material',img:'sediment',
   short:'How much water does a dry soil need before it becomes workable, and what does a pinch of dispersant change?',
   tags:['Lab testing','Earth','Circularity'],
   shots:[['sediment','Sedimentation test'],['discs','Dried earth specimens']],
   lead:'How much water does a dry soil need before it becomes workable?',
   body:['We settled soil in bottles, rolled it into thin cylinders, dried discs and tested how the wet samples broke. The most interesting result came from a small amount of sodium hexametaphosphate, a dispersant that helps fine particles separate.',
     'Across three trials per mix, mean water demand fell from 18.9% to 10.0% of the dry soil mass at a similar consistency.'],
   credit:groupK}
];

/* ---------- generative card art (no image) ---------- */
function genArt(kind,canvas){
  const W=canvas.width=640,H=canvas.height=400,c=canvas.getContext('2d');
  c.fillStyle='#07080a';c.fillRect(0,0,W,H);
  c.strokeStyle='rgba(236,235,230,.06)';for(let x=0;x<W;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}for(let y=0;y<H;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  if(kind==='terrain'){
    for(let k=0;k<26;k++){c.beginPath();for(let x=0;x<=W;x+=8){const y=330-k*10-60*Math.sin(x/120+k*.2)*Math.exp(-((x-380)**2)/60000)-k*k*.25+Math.sin(x/37+k)*3;x?c.lineTo(x,y):c.moveTo(x,y);}c.strokeStyle=`hsla(${160-k*5},70%,${45+k}%,${.25+k/40})`;c.stroke();}
    c.fillStyle='#ff4f1f';for(let i=0;i<70;i++){c.fillRect(260+rnd()*240,140+rnd()*120,3,3);}
  }else if(kind==='defects'){
    c.fillStyle='#3b3d42';c.fillRect(0,0,W,H);
    for(let i=0;i<5000;i++){c.fillStyle=`rgba(${200+rnd()*55|0},${200+rnd()*55|0},${200+rnd()*55|0},.05)`;c.fillRect(rnd()*W,rnd()*H,2,2);}
    function crack(x,y,a,d){if(d>7)return;const L=30+rnd()*50,x2=x+Math.cos(a)*L,y2=y+Math.sin(a)*L;c.lineWidth=Math.max(.6,4-d*.5);c.strokeStyle='#0b0c0e';c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();crack(x2,y2,a+(rnd()-.5)*.9,d+1);if(rnd()<.35)crack(x2,y2,a+(rnd()-.5)*2,d+2);}
    crack(80,90,.45,0);crack(420,40,1.6,1);
    c.strokeStyle='#7fd3ff';c.lineWidth=2;c.setLineDash([6,5]);c.strokeRect(60,60,330,240);c.strokeStyle='#ff4f1f';c.strokeRect(380,30,150,250);c.setLineDash([]);
    c.font='600 15px ui-monospace,monospace';c.fillStyle='#7fd3ff';c.fillText('crack 0.91',64,52);c.fillStyle='#ff4f1f';c.fillText('synthetic?',384,22);
  }else if(kind==='qubits'){
    c.lineWidth=1.3;
    for(let q=0;q<4;q++){const y=70+q*82;c.strokeStyle='rgba(236,235,230,.35)';c.beginPath();c.moveTo(40,y);c.lineTo(600,y);c.stroke();
      for(let g=0;g<6;g++){const x=90+g*88+(q%2)*20;c.fillStyle=g%3===0?'#7fd3ff':g%3===1?'#ff4f1f':'#ecebe6';c.fillRect(x-16,y-16,32,32);c.fillStyle='#07080a';c.font='700 13px Inter';c.textAlign='center';c.fillText(['Ry','Rz','H'][g%3],x,y+5);}}
    c.strokeStyle='#ffe14d';for(let g=0;g<3;g++){const x=180+g*176;c.beginPath();c.moveTo(x,70);c.lineTo(x,152);c.stroke();c.beginPath();c.arc(x,152,7,0,7);c.stroke();}
  }else if(kind==='truss'){
    const n=9,x0=60,dx=(W-120)/n,yb=290,yt=150;
    const def=i=>Math.sin(Math.PI*i/n)*26;
    c.lineWidth=2.4;
    for(let i=0;i<n;i++){
      const s=Math.abs(Math.cos(Math.PI*(i+.5)/n));const col=`hsl(${200-s*190},90%,60%)`;c.strokeStyle=col;
      const xa=x0+i*dx,xb=xa+dx;
      c.beginPath();c.moveTo(xa,yb+def(i));c.lineTo(xb,yb+def(i+1));c.moveTo(xa,yt+def(i));c.lineTo(xb,yt+def(i+1));c.moveTo(xa,yb+def(i));c.lineTo(xa,yt+def(i));c.moveTo(i%2?xa:xb,yb+def(i%2?i:i+1));c.lineTo(i%2?xb:xa,yt+def(i%2?i+1:i));c.stroke();
    }
    c.fillStyle='#ecebe6';c.beginPath();c.moveTo(x0,yb);c.lineTo(x0-14,yb+24);c.lineTo(x0+14,yb+24);c.fill();c.beginPath();c.moveTo(W-60,yb);c.lineTo(W-74,yb+24);c.lineTo(W-46,yb+24);c.fill();
    c.font='600 14px ui-monospace,monospace';c.fillStyle='#7fd3ff';c.fillText('POST /v1/analyse  → 200 OK',60,70);
  }else if(kind==='bridge'){
    const y0=230;
    for(let k=0;k<7;k++){c.strokeStyle=`rgba(127,211,255,${.12+k*.1})`;c.lineWidth=k===6?3:1;c.beginPath();for(let x=60;x<=580;x+=5){const s=(x-60)/520,y=y0+Math.sin(Math.PI*s)*(k-3)*12;x>60?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
    c.fillStyle='#ff4f1f';c.beginPath();c.arc(330,y0+38,9,0,7);c.fill();c.fillRect(326,y0+47,8,26);
    c.font='600 14px ui-monospace,monospace';c.fillStyle='#ecebe6';c.fillText('f₁ · mode 1 · L = 12.2 m',60,70);
  }
}

/* ---------- rail ---------- */
export function mountWork(reduced){
  const rail=$('#rail'),sec=$('#work'),pin=$('.work-pin'),bar=$('.work-progress');
  rail.innerHTML=projects.map((p,i)=>`
    <button class="card" data-id="${p.id}" aria-label="${esc(p.title)}: open project">
      <span class="num"><span>${String(i+1).padStart(2,'0')} / ${String(projects.length).padStart(2,'0')}</span><span>${p.year}</span></span>
      <span class="vis">${p.img?`<img src="assets/${p.img}.webp" alt="" loading="lazy" decoding="async">`:`<canvas data-gen="${p.gen}"></canvas>`}</span>
      <span class="num">${esc(p.kicker)}</span>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.short)}</p>
      <span class="tags">${p.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</span>
      <span class="glare"></span>
    </button>`).join('');
  rail.querySelectorAll('canvas[data-gen]').forEach(cv=>genArt(cv.dataset.gen,cv));

  const mobile=()=>innerWidth<=820;
  let target=0,cur=0,max=0;
  function size(){
    if(mobile()){sec.style.removeProperty('--work-h');rail.style.transform='';return;}
    max=Math.max(0,rail.scrollWidth-innerWidth);
    sec.style.setProperty('--work-h',(innerHeight+max*1.1)+'px');
  }
  function onScroll(){
    if(mobile())return;
    const r=sec.getBoundingClientRect(),span=sec.offsetHeight-innerHeight;
    const p=Math.min(1,Math.max(0,-r.top/Math.max(1,span)));target=p*max;bar.style.setProperty('--p',p);
  }
  (function loop(){if(!mobile()){cur+=(target-cur)*(reduced?1:.12);rail.style.transform=`translate3d(${-cur}px,0,0)`;}requestAnimationFrame(loop);})();
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{size();onScroll();});
  addEventListener('load',()=>{size();onScroll();});size();onScroll();

  // keyboard: arrows scroll the pinned section when it is in view
  addEventListener('keydown',e=>{
    if(mobile()||!['ArrowRight','ArrowLeft'].includes(e.key)||e.target.closest('input,textarea'))return;
    const r=sec.getBoundingClientRect();if(r.top>10||r.bottom<innerHeight-10)return;
    e.preventDefault();scrollBy({top:(e.key==='ArrowRight'?1:-1)*innerWidth*.42,behavior:reduced?'auto':'smooth'});
  });

  // tilt + glare
  if(!reduced&&matchMedia('(hover:hover)').matches){
    rail.addEventListener('pointermove',e=>{
      const card=e.target.closest('.card');if(!card)return;
      const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      card.style.setProperty('--ry',((x-.5)*10)+'deg');card.style.setProperty('--rx',((.5-y)*8)+'deg');
      card.style.setProperty('--gx',x*100+'%');card.style.setProperty('--gy',y*100+'%');
    });
    rail.addEventListener('pointerout',e=>{const card=e.target.closest('.card');if(card&&!card.contains(e.relatedTarget)){card.style.setProperty('--rx','0deg');card.style.setProperty('--ry','0deg');}});
  }
  // drag to scroll (desktop)
  let drag=null;
  rail.addEventListener('pointerdown',e=>{if(mobile()||e.pointerType!=='mouse')return;drag={x:e.clientX,y:scrollY,moved:false};});
  addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>6)drag.moved=true;if(drag.moved)scrollTo({top:drag.y-dx*1.1});});
  addEventListener('pointerup',()=>{setTimeout(()=>{drag=null;},0);});
  rail.addEventListener('click',e=>{
    const card=e.target.closest('.card');if(!card)return;
    if(drag&&drag.moved){e.preventDefault();return;}
    location.hash=card.dataset.id;
  });
  mountDialog(reduced);
}

/* ---------- detail dialog ---------- */
function mountDialog(){
  const dlg=$('#detail'),body=$('.d-body',dlg);
  function open(p){
    body.innerHTML=`<div class="kicker">${esc(p.kicker)} · ${p.year}</div><h2 id="d-title">${esc(p.title)}</h2>
      ${p.shots?`<div class="shots">${p.shots.map(([f,c])=>`<figure><img src="assets/${f}.webp" alt="${esc(c)}" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>`:''}
      <p class="lead">${esc(p.lead)}</p>${p.body.map(t=>`<p>${esc(t)}</p>`).join('')}
      ${p.links?`<div class="acts">${p.links.map(([t,h])=>`<a class="mag" href="${h}"${h.startsWith('http')?' target="_blank" rel="noopener"':''}>${esc(t)} ↗</a>`).join('')}</div>`:''}
      ${p.credit?`<p class="credit">${esc(p.credit)}</p>`:''}`;
    if(!dlg.open)dlg.showModal();
    requestAnimationFrame(()=>dlg.classList.add('in'));dlg.scrollTop=0;
  }
  function route(){
    const p=projects.find(p=>p.id===location.hash.slice(1));
    if(p)open(p);else if(dlg.open)close();
  }
  function close(){dlg.classList.remove('in');setTimeout(()=>dlg.close(),250);}
  $('.close',dlg).onclick=()=>history.back();
  dlg.addEventListener('cancel',e=>{e.preventDefault();history.back();});
  dlg.addEventListener('click',e=>{if(e.target===dlg)history.back();});
  body.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();const h=a.getAttribute('href');close();history.replaceState(null,'',location.pathname);setTimeout(()=>document.querySelector(h)?.scrollIntoView({behavior:'smooth'}),260);}});
  addEventListener('hashchange',route);route();
}

/* ---------- index lists ---------- */
const pubs=[
  ['Real-Time Scream Detection and Position Estimation for Worker Safety in Construction Sites','Springer · AIRISE’25 · first author','https://doi.org/10.1007/978-981-95-6386-9_3'],
  ['Comparative Analysis of Seismic Code Provisions for Structural Design in Mid-Rise RC Buildings','SSRN · Civil Engineering eJournal · first author','https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5028618'],
  ['Qubits Are Not Enough: Deflation and Measurement Limits in Variational Quantum Modal Analysis','Manuscript in revision','https://github.com/Akil003/QubitsAreNotEnough']
];
const awards=[
  ['University Gold Medal','VIT · highest rank in BTech Civil, 1 of 145','2024'],
  ['Chancellor’s Special Award','VIT · best outgoing foreign student','2024'],
  ['McCall MacBain Regional Award','Regional awardee','2024'],
  ['Singapore International Pre-Graduate Award','A*STAR','2023'],
  ['Mitacs Globalink Research Internship','Université Laval, Canada','2023'],
  ['COMPEX Scholarship','Full scholarship for the BTech, Embassy of India','2020–24'],
  ['Student Choice Award','Circular pavilion from reclaimed materials, ETH Zürich','ETH']
];
const jobs=[
  ['ETH Zürich','Teaching assistant, An Introduction to Sustainable Development in the Built Environment','2025–'],
  ['University College London','Graduate research assistant: school building vulnerability from disaster reports','2024–26'],
  ['Singapore Institute of Manufacturing Technology','Research officer: BERT and Llama 2 for sustainability disclosures, construction knowledge graph','2024'],
  ['Université Laval','Visiting research intern: footbridge dynamics in Abaqus','2023'],
  ['IIT Madras','Summer research intern: NLP on US transport accident reports','2022']
];
const repos=[
  ['Planning of Underground Space · 3D prototype','Planning-of-Underground-Space-3D-Prototype','viewer'],
  ['Structural health monitoring','SHM','stress'],
  ['Circular construction website','Circular-Website','house'],
  ['Track and trace','Track-and-Trace','mesh'],
  ['Stahlbeton I and II','Stahlbeton-I-and-II','carport'],
  ['Design of a water treatment plant in Birgunj','Design-of-Water-Treatment-Plan-in-Birgunj','sediment'],
  ['Groundwater quality in Vellore District','Analyzing-Groundwater-Quality-in-Vellore-District','discs'],
  ['Waste-to-energy project','WTE-Project','roof'],
  ['Automatic solar-tracking street light','AUTOMATIC-SOLAR-TRACKING-STREET-LIGHT-SYSTEM','wall'],
  ['Speed study with cumulative frequency curves','SPEED-STUDY-USING-CUMULATIVE-FREQUENCY-CURVE','viewer']
];
export function mountIndex(){
  $('#pubs').innerHTML=pubs.map(([t,s,h])=>`<li><a href="${h}" target="_blank" rel="noopener"><b>${esc(t)}</b><small>↗</small><span>${esc(s)}</span></a></li>`).join('');
  $('#awards').innerHTML=awards.map(([t,s,y])=>`<li><div><b>${esc(t)}</b><small>${y}</small><span>${esc(s)}</span></div></li>`).join('');
  $('#jobs').innerHTML=jobs.map(([t,s,y])=>`<li><div><b>${esc(t)}</b><small>${y}</small><span>${esc(s)}</span></div></li>`).join('');
  $('#repos').innerHTML=repos.map(([t,r,img])=>`<li><a href="https://github.com/Bikalpa-gautam/${r}" target="_blank" rel="noopener" data-peek="${r}"><b>${esc(t)}</b><small>repo ↗</small></a></li>`).join('');
  const peek=$('#peek');let x=0,y=0,px=0,py=0,on=false;
  document.addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;});
  $('#index').addEventListener('pointerover',e=>{const a=e.target.closest('[data-peek]');if(a){peek.innerHTML=`<span>github.com/<br>Bikalpa-gautam/<br><b>${esc(a.dataset.peek)}</b></span>`;peek.classList.add('on');on=true;}else{peek.classList.remove('on');on=false;}});
  $('#index').addEventListener('pointerleave',()=>{peek.classList.remove('on');on=false;});
  (function loop(){px+=(x-px)*.15;py+=(y-py)*.15;if(on)peek.style.transform=`translate(${px+24}px,${py-90}px) rotate(${(x-px)*.05}deg)`;requestAnimationFrame(loop);})();
}

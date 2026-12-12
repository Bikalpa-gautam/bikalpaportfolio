import {terrain} from './terrain.js';
import {mapView} from './relief.js?v=7';
import {mountBeam} from './beam.js?v=7';
import {reader,soil,surrogate} from './instruments.js?v=7';
const group='Group K · Ieva Andrejevaite, Lorenzo Cipelletti, Bikalpa Gautam, Indrit Koka and Nicolò Spinoglio · Materials and Construction, ETH Zürich.';
const projects={
  'el-uvito':{
    section:'Climate risk · ETH Zürich · 2026',title:'El Uvito & La Palma',
    lead:'What changes when a hillside neighbourhood grows towards a stream?',
    paragraphs:[
      'I built a bilingual terrain model of two neighbourhoods in Medellín. The first thing I like to do is turn the map on its side. A short distance on the plan can hide a steep climb.',
      'Switch on the building footprints for 2010 and 2021, then add streams, buffers and mapped hazards. The scenario tool lets you compare compact growth, expansion and restoration through 2040. The scenarios illustrate choices and assumptions. They cannot tell us which individual plots are safe to build on.'
    ],
    links:[['Explore the map','https://eluvito.netlify.app/'],['Source code','https://github.com/Bikalpa-gautam/Third-Semester-Project']],
    credit:'Supervised by Ricardo Pérez-Restrepo and Prof. Guillaume Habert, Chair of Sustainable Construction. The relief uses a reduced 2024 Medellín elevation grid for El Uvito. Dots mark approximate centres of detected footprints. Streams and dots are overlaid for comparison.'
  },
  unity:{
    section:'Structural engineering · ETH Zürich · 2026',title:'From Abaqus to Unity',
    lead:'A coloured beam is only useful if you know what its colours mean.',
    images:[['viewer','Displacement'],['mesh','Von Mises stress'],['stress','Bending stress']],
    paragraphs:[
      'I wanted to move an animated finite element result out of Abaqus without losing track of the mesh, frame order or colour scale. One small complication was that the mesh edges visible in ParaView disappeared on export. I turned the edges into thin tubes so they would travel with the model.',
      'I processed three loads (400, 600 and 800 N), three result fields and two mesh settings. That gave me 18 animated GLB files, each with 11 frames. Blender handled the animation, and separate legend files kept the numerical scales attached to each case.',
      'The images above are captures from the viewer. Unity displays precomputed results. Detailed analysis stays in Abaqus and ParaView, and deployment in augmented reality remains a future step.'
    ],

    credit:'AR-Assisted Finite Element Modelling · Semester project supervised by Prof. Eleni Chatzi and Dr. Konstantinos Vlachas.'
  },
  cld:{
    section:'Thermal refurbishment · ETH Zürich · 2026',title:'Two wings, two roof details',
    lead:'The south attic houses offices. The north attic stores things. Why insulate both roofs the same way?',
    images:[['house','Building'],['wall','Wall layers'],['roof','Roof layers']],
    paragraphs:[
      'Our group proposed insulating the roof slope above the offices and the attic floor below the unheated store. That keeps the north attic outside the heated envelope and lets us keep its roof with local repairs.',
      'For the walls, we paired the existing brickwork with 250 mm of hempcrete and a lime finish. Hempcrete had the highest upfront emissions of the four insulation options we compared. Its ability to buffer moisture and accept lime render directly helped us choose it.',
      'With district heating, we estimated greenhouse gas payback periods of 2.0 years for the south roof, 2.2 for the north attic floor and 9.4 for the walls.'
    ],links:[['Try Carbon city','#carbon']],credit:group
  },
  steel:{
    section:'Steel detailing · ETH Zürich · 2026',title:'Steel carport',
    lead:'How do you fit a new steel frame against an existing wall?',
    images:[['carport','Steel frame and concrete substructure']],
    paragraphs:[
      'In Tekla Structures I traced the carport from its concrete slab to the roof purlins. I used a plan, sections and an axonometric view to show where the new structure meets the existing building.',
      'The drawing moves from a 1:25 plan to 1:5 details at the column heads and wall connections. The numbered circles in this view tie those close-ups back to the full frame.'
    ],links:[['Open drawing detail','assets/carport.webp']],credit:'Formwork and steel drawing · Educational exercise in Tekla Structures.'
  },
  earth:{
    section:'Materials laboratory · ETH Zürich · 2026',title:'Earth as a building material',
    lead:'How much water does a dry soil need before it becomes workable?',
    images:[['sediment','Sedimentation test'],['discs','Dried earth specimen']],
    paragraphs:[
      'We settled soil in bottles, rolled it into thin cylinders, dried discs and tested how the wet samples broke. The most interesting result came from a small amount of sodium hexametaphosphate, a dispersant that helps fine particles separate.',
      'Across three trials per mix, mean water demand fell from 18.9% to 10.0% of the dry soil mass at a similar consistency. Our judgement of consistency and the scale precision both mattered. Testing compacted blocks for strength and water resistance would be a separate step.'
    ],credit:group
  },
  pavilion:{
    section:'Circular construction · ETH Zürich',title:'A pavilion from reclaimed materials',
    lead:'What if the stock of available parts determines the geometry?',
    paragraphs:[
      'Our team designed and built a pavilion from reclaimed materials in Prof. Catherine De Wolf’s circular construction course. The dimensions of the pieces we could recover gave us a starting point for the design.',
      'The pavilion received the Student Choice Award. The question I took away was how to make the next round of reuse easier for whoever takes a structure apart.'
    ],links:[['See another reuse project','#cld']]
  },
  settlement:{
    section:'Uncertainty quantification · ETH Zürich · 2026',title:'Predicting settlement',
    lead:'A model can look good on average and still miss the cases that matter most.',
    paragraphs:[
      'I trained a polynomial chaos expansion in Python to approximate a one-dimensional settlement model with five uncertain inputs. I transformed the samples, built a polynomial basis and estimated its coefficients by regression.',
      'The surrogate tracked the direct model well for low and medium settlements. It tended to underestimate larger settlements because few training samples captured the combinations that produced them.'
    ],credit:'Uncertainty Quantification and Surrogate Modeling · ETH Zürich.'
  },
  footbridge:{
    section:'Bridge dynamics · Université Laval · 2023',title:'A 12.2 m footbridge',
    lead:'On a light footbridge, the rhythm of someone’s steps can matter as much as their weight.',
    paragraphs:[
      'During my Mitacs internship in Québec City, I modelled a pedestrian bridge in Abaqus. I extracted its first five natural frequencies and mode shapes, then varied the walking pace and tracked the acceleration at midspan.',
      'I compared a moving force with a model that included mass and damping, and checked the predictions against experimental measurements. For a simpler look at resonance, try the shake table and adjust the frequency of the motion.'
    ],links:[['Try the shake table','#shake'],['See static bending','#unity']],credit:'Mitacs Globalink research internship with Prof. Pampa Dey, Université Laval.'
  }
};
const get=id=>document.getElementById(id);
function element(tag,content,style){
  const node=document.createElement(tag);
  if(content)node.textContent=content;
  if(style)node.className=style;
  return node;
}
export function mountProjects(){
  const dialog=get('study'),detail=get('detail'),thumb=get('terrain');
  let stop;
  const data=fetch('assets/terrain.bin').then(r=>r.ok?r.arrayBuffer():null)
    .then(bytes=>{
      if(!bytes||bytes.byteLength!==14240)throw Error('Terrain unavailable');
      terrain(thumb,new Uint8Array(bytes));return new Uint8Array(bytes);
    }).catch(()=>{
      const ctx=thumb.getContext('2d');ctx.font='bold 48px sans-serif';ctx.fillStyle='#152a40';
      ctx.fillText('El Uvito & La Palma',60,300);
    });
  function render(key){
    stop?.();stop=null;
    const info=projects[key];
    get('project-tag').textContent=info.section;
    const title=element('h2',info.title);
    title.id='project-title';detail.replaceChildren(title);
    if(info.images || key==='el-uvito'){
      const frame=element('div',null,'frame '+(key==='el-uvito'?'terrain':key));
      detail.append(frame);
      if(key==='el-uvito'){
        mapView(frame,data);
      }else{
        const gallery=element('div',null,'gallery');
        function set(image,item){
          image.src='assets/'+item[0]+'.webp';image.alt=item[1];
        }
        const photo=new Image();
        frame.append(photo);set(photo,info.images[0]);
        if(key==='earth'){
          const second=new Image();set(second,info.images[1]);frame.append(second);
        }else{
          const reset=reader(frame,photo);
          if(info.images.length>1){
          for(let item of info.images){
            const b=element('button',item[1]);
            b.setAttribute('aria-pressed',item===info.images[0]);
            b.onclick=()=>{
              reset();set(photo,item);
              for(let el of gallery.children)el.setAttribute('aria-pressed',b===el);
            };
            gallery.append(b);
          }
          detail.append(gallery);
          }
        }
      }
    }
    detail.append(element('p',info.lead,'lead'));
    if(key==='earth'||key==='settlement'){
      const demo=element('div');detail.append(demo);
      (key==='earth'?soil:surrogate)(demo);
    }
    for(const paragraph of info.paragraphs)detail.append(element('p',paragraph));
    if(key==='unity'){
      detail.append(get('beam-template').content.cloneNode(true));stop=mountBeam();
    }
    if(info.links){
      const links=element('div',null,'actions');
      info.links.forEach(([text,href],i)=>{
        const link=element('a',text+' ↗',i?'cv':'primary');link.href=href;links.append(link);
      });
      detail.append(links);
    }
    if(info.credit)detail.append(element('p',info.credit,'credit'));
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    if(location.hash==='#lab')get('lab').scrollIntoView({block:'center',behavior:'instant'});
  }
  function route(){
    const key=location.hash.slice(1);
    if(key==='lab')render('unity');
    else if(Object.hasOwn(projects,key))render(key);
    else if(dialog.open)dialog.close();
  }
  dialog.onclose=()=>{
    if(dialog.open)return;
    stop?.();stop=null;detail.replaceChildren();
    if(location.hash==='#lab'||Object.hasOwn(projects,location.hash.slice(1))){
      history.replaceState(null,'',location.pathname+location.search);
    }
  };
  window.addEventListener('hashchange',route);
  route();
}

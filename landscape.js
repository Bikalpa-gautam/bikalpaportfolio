// Landscape renderer. The backdrops are painted once at a deliberately low resolution.
// Moving objects pass between the stonework and the wooded foreground.
const {round, floor, ceil, abs, sqrt, max, min, sin, cos, PI, hypot} = Math;
const mix = (a,b,t) => a+(b-a)*t;
const clamp = x => min(1,max(0,x));
function random(seed) {
  return () => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}
function surface(w,h){
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  return c;
}
function painter(canvas, night, seed=42){
  const c=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
  const rng=random(seed), range=(a,b)=>a+(b-a)*rng(), pick=arr=>arr[floor(arr.length*rng())];
  // A small shared palette keeps the landscape, moving sprites and lights in sync.
  const colors=new Map();
  function shade(hex){
    if(!night || typeof hex!=='string' || hex[0]!=='#')return hex;
    if(!colors.has(hex)){
      let n=parseInt(hex.slice(1),16), r=n>>16,g=(n>>8)&255,b=n&255;
      let v=(r*.25+g*.5+b*.25)/255;
      colors.set(hex,'rgb('+[round(8+r*.24+v*v*37),round(12+g*.36+v*v*24),round(32+b*.45+v*37)]+')');
    }
    return colors.get(hex);
  }
  function rect(x,y,a,b,color){
    c.fillStyle=shade(color);c.fillRect(round(x),round(y),round(a),round(b));
  }
  function dot(x,y,col){rect(x,y,1,1,col)}
  function line(x1,y1,x2,y2,col){
    let n=max(1,ceil(max(abs(x1-x2),abs(y1-y2))));
    c.fillStyle=shade(col);
    for(let i=0;i<=n;i++)c.fillRect(round(mix(x1,x2,i/n)),round(mix(y1,y2,i/n)),1,1);
  }
  function oval(x,y,rx,ry,col) {
    for(let k=-floor(ry);k<=ry;k++){
      const l=round(rx*sqrt(1-k*k/(ry*ry)));
      rect(x-l,y+k,2*l+1,1,col);
    }
  }
  function poly(points,col){
    let top=min(...points.map(p=>p[1])), bottom=max(...points.map(p=>p[1]));
    for(let y=round(top);y<=bottom;y++){
      const xs=[];
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        let [x0,y0]=points[j],[x1,y1]=points[i];
        if((y0<=y && y1>y)||(y0>y && y1<=y))xs.push(round(mix(x0,x1,(y-y0)/(y1-y0))));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i+1<xs.length;i+=2)rect(xs[i],y,xs[i+1]-xs[i]+1,1,col);
    }
  }
  function gradient(a,b,colors){
    let g=c.createLinearGradient(0,a,0,b);
    for(const [k,col] of colors)g.addColorStop(k,col);
    rect(0,a,w,b-a,g);
  }
  function ridge(points, rough=1, detail=1) {
    const arr=[];
    function divide(x0,y0,x1,y1) {
      if(x1-x0<=1){arr[x0]=round(y0);return;}
      let x=floor((x0+x1)/2);
      let y=mix(y0,y1,(x-x0)/(x1-x0))+range(-1,1)*rough*(x1-x0)**.68;
      divide(x0,y0,x,y);divide(x,y,x1,y1);
    }
    for(let i=1;i<points.length;i++){
      let [x0,y0]=points[i-1],[x1,y1]=points[i];
      divide(round(w*x0),y0,round(w*x1),y1);
    }
    arr[w]=round(points.at(-1)[1]);
    for(let x=0;x<w;x++)arr[x]+=round(range(-.8,.8)*detail);
    return arr;
  }
  function pine(x,y,height,pal) {
    x=round(x);y=round(y);height=round(height);
    let [dark,mid,light]=pal, width=range(.125,.23);
    rect(x,y-height,1,height+1,dark);
    if(height>28)rect(x-1,y-height*.45,max(2,height/22),height*.45,dark);
    for(let i=2;i<height*.93;i++){
      let cy=y-height+i;
      let spread=(i*width+1)*(1-(i%(height/5))/height*1.7);
      let left=round(spread*range(.45,1.16)),right=round(spread*range(.4,1.25));
      if(height>20 && rng()<.13)continue;
      let rise=round(spread*.42);
      line(x-left,cy+rise,x,cy,dark);
      line(x,cy,x+right,cy+rise,dark);
      if(i<height*.86){
        line(x-left,cy+rise-1,x,cy-1,mid);
        if(rng()<.65)line(x-left,cy+rise-1,x-left*.65,cy+rise*.7-1,light);
        if(rng()<.5)line(x,cy,x+right*.8,cy+rise-1,mid);
      }
    }
  }
  function forest(profile,pal,ht,step=1.5){
    for(let x=0;x<w;x++)rect(x,profile[x],1,h-profile[x],pal[0]);
    for(let j=0;j<2;j++)for(let i=0;i<w;i+=range(.8,step*2)){
      const x=floor(i);
      pine(x,profile[x]+j*ht*.57,range(ht*.25,ht),pal);
    }
  }
  return {w,h,c,night,rect,line,dot,oval,poly,gradient,ridge,pine,forest,pick,range,rng,shade};
}

function sky(p,scene,compact){
  const {w,h,night,rect,oval,dot,gradient,range,pick,c,rng}=p;
  const tone=[
    ['#78c5f1','#b4e3f9','#fff3d3'],
    ['#f4ac86','#ffd8a6','#fff1cc'],
    ['#83cfdb','#b3e8e5','#fff0c5']
  ][scene];
  gradient(0,h,night?[[0,'#101c42'],[.47,'#2e4d87'],[.77,'#ad8fac'],[1,'#493960']]:
    [[0,tone[0]],[.32,tone[1]],[.73,tone[2]],[1,tone[2]]]);
  if(night)for(let k=0;k<w*.59;k++){
    const x=range(0,w),y=range(0,h*.66);
    c.globalAlpha=range(.25,.97);dot(x,y,'white');
    if(rng()<.065){rect(x-1,y,3,1,'white');rect(x,y-1,1,3,'white')}
  }
  c.globalAlpha=1;
  const sx=round(w*(compact?.796:[.608,.625,.695][scene])),sy=round(h*(compact?.262:[.283,.263,.262][scene]));
  const radius=round(min(h*.064,w*.055));
  const glow=c.createRadialGradient(sx,sy,0,sx,sy,radius*2.6);
  glow.addColorStop(0,night?'#a1dcff66':'#fff9c2bc');glow.addColorStop(1,'#ffffe000');
  rect(0,0,w,h,glow);
  oval(sx,sy,radius,radius,night?'rgb(255,248,204)':scene===1?'#fff7ce':'#fffddd');
  if(night){
    oval(sx-6,sy-4,2,3,'rgb(238,223,190)');oval(sx+4,sy+6,4,3,'rgb(238,223,190)');
  }
  // Banks of clouds are assembled from pixel columns, with separate, wind-stretched edges.
  function cloud(cx,cy,size){
    const x0=round(cx*w),y0=round(cy*h);
    const a=scene===1?'#fff6db':'#fffef1', b=scene===1?'#ffd4ae':'#ecf5f7',d=scene===1?'#f9b698':'#d4ecf6';
    const lobes=[[-.34,.099,.1],[-.23,.126,.142],[-.10,.17,.24],[.044,.15,.17],[.187,.127,.116],[.33,.106,.064]];
    const bumps=lobes.map(([x,r,z])=>[x*size,r*size,z*size*range(.68,1.16)]);
    for(let i=-size*.5;i<size*.5;i++){
      let top=1;
      for(let [x,r,z] of bumps){
        let k=(i-x)/r;
        if(abs(k)<1)top=max(top,z*(.34+.66*sqrt(1-k*k)));
      }
      let v=top+sin(i*.41)*.7+range(-.45,.45);
      let shade=round(max(0,v*.64+sin(i*.16)*2-2));
      rect(x0+i,y0-round(v),1,round(v)+1,a);
      rect(x0+i,y0-shade,1,shade,b);
      if(shade>2)rect(x0+i,y0-1,1,round(shade*.28),d);
    }
    for(let i=0;i<15;i++){
      rect(x0+range(-.65,.56)*size,y0+range(-.038,.049)*size,range(.018,.205)*size,1,pick([a,b,d]));
    }
  }
  c.globalAlpha=night?.28:.92;
  const clouds=compact?[[.06,.16,.21],[.98,.31,.38],[.63,.43,.29],[.09,.5,.39],[.51,.1,.12]]:
    [[.016,.29,.156],[.52,.17,.119],[.593,.373,.17],[.468,.475,.137],[.99,.277,.34],[.87,.315,.1],[.077,.575,.15],[.418,.219,.093]];
  for(let [x,y,s] of clouds)cloud(x,y,round(min(w*s,h*.395)));
  c.globalAlpha=1;
}

function peaks(p,scene,compact,u,base){
  const {w,h,ridge,rect,range,rng,poly,line,pick,gradient}=p;
  const cool=scene===1?['#e6a492','#c88489','#a58099','#846f91']:scene===2?['#9acbc6','#70b4b3','#51989c','#428091']:['#a6d1ea','#85b8da','#69a1cd','#548aba'];
  const H=v=>base-v*u;
  function fill(profile,col){
    for(let x=0;x<w;x++)rect(x,profile[x],1,h-profile[x],col);
  }
  const far=ridge([[0,H(89)],[.128,H(62)],[.26,H(38)],[.39,H(48)],[.48,H(110)],[.58,H(85)],[.675,H(140)],[.85,H(80)],[.97,H(174)],[1,H(165)]],.58);
  fill(far,cool[0]);
  const behind=ridge([[0,H(48)],[.27,H(24)],[.425,H(52)],[.6,H(106)],[.68,H(125)],[.79,H(70)],[.91,H(151)],[1,H(131)]],.46);
  fill(behind,cool[1]);
  if(scene!==2){
    const palette=scene===1?
      ['#fff4d5','#ffdab0','#f5b191','#c78686','#946782','#71547a','#594570','#e29b88']:
      ['#fffef2','#e6f6fa','#c0e2f9','#91c5ee','#659bd3','#4479b6','#335d95','#8bbce0'];
    // Snow faces follow the local slope of a set of jagged ridges.
    // Each ridge shifts with depth, turning the silhouette into gullies and spurs.
    function mountain(points,alt,dir,far){
      const outline=ridge(points.map(([x,v])=>[x,H(v)]),.48,.6);
      const height=alt*u, top=H(alt);
      let rough=[];
      for(let i=0;i<w;i++)rough[i]=range(-.8,.8);
      const at=x=>outline[max(0,min(w-1,round(x)))];
      for(let y=floor(top-14);y<=base;y++) {
        let last=-1,start=0;
        for(let x=0;x<=w;x++) {
          let idx=-1;
          if(x<w && y>=outline[x]){
            let z=y-top, t=z/height;
            let offset=dir*(y-outline[x])*.25+sin(y*.107+x*.031)*1.5;
            let k=x+offset;let v=at(k);
            let slope=(at(k+4)-at(k-4))*.07+(at(k+10)-at(k-10))*.026+(at(k+1)-at(k-1))*.16;
            let snow=sin(k*.24+y*.097)*.108+sin(k*.55+y*.23)*.046+sin(k*.081-y*.038)*.14;
            const a=x+z*(slope>0?-.31:.52)+sin(y*.18+x*.09)*1.3;
            const rock=sin(a*.43+sin(y*.08)*1.6)+.62*sin(a*1.21+y*.22)+.28*sin(a*2.27-y*.3);
            let shade=.18*max(-1.5,min(1.55,slope))+t*.83+.55*snow
              +rock*.178 +.11*sin(a*.14+sin(y*.06)) +rough[(round(k)+w)%w]*.055+range(-.047,.047);
            const distance=y-v;
            if(distance<6)shade-=.09;
            if(distance>0 && slope>0 && t>.21)shade+=.086;
            if(distance>0 && slope<-.24 && t<.63)shade-=.04;
            idx=shade<.08?0:shade<.24?1:shade<.41?2:shade<.54?3:shade<.75?4:shade<.92?5:6;
            if(far)idx=min(4,max(1,idx));
            if(t+snow*.36>.72 && idx<4)idx=7;
          }
          if(idx!==last){
            if(last!==-1)rect(start,y,x-start,1,palette[last]);
            last=idx;start=x;
          }
        }
      }
    }
    mountain([[0,3],[.322,0],[.48,93],[.516,105],[.55,129],[.566,122],[.597,140],[.644,113],[.85,18],[1,60]],140,.2,true);
    mountain([[0,0],[.36,0],[.524,55],[.59,89],[.646,126],[.688,139],[.704,165],[.72,169],[.743,218],[.761,231],[.78,227],[.794,190],[.811,183],[.852,139],[.873,153],[.914,127],[.962,170],[1,144]],231,-1.25,false);
  }
  const near=ridge([[0,H(57)],[.152,H(25)],[.31,H(6)],[.484,H(37)],[.567,H(62)],[.688,H(54)],[.836,H(113)],[.89,H(103)],[1,H(scene===2?184:135)]],.59);
  fill(near,cool[2]);
  if(scene===2){
    for(let k=0;k<w*2;k++){
      let x=floor(range(0,w)),y=range(near[x]+3,base);
      rect(x,y,range(1,5),range(1,5),pick(['#9cb9b2','#adbdaf','#96b4ad','#719ca2']));
    }
  }
  const next=ridge([[0,H(64)],[.18,H(9)],[.333,H(-12)],[.63,H(31)],[.736,H(68)],[.873,H(67)],[1,H(103)]],.35);
  p.forest(next,[cool[3],cool[3],cool[2]],max(4,7*u),1.5);
}

function valley(p,scene,u,base){
  const {w,h,night,ridge,rect,line,poly,pine,forest,range,pick,gradient,rng}=p;
  const H=t=>base-t*u;
  const slopes=[
    ['#257285','#368b8a','#5ea59b','#79b867','#acd65d','#d0e978'],
    ['#695486','#876194','#a07595','#c08061','#eda758','#ffd683'],
    ['#286573','#3f8480','#5cafa0','#62ae78','#93c868','#c3d574']
  ][scene];
  const hill=ridge([[0,H(29)],[.24,H(-19)],[.37,H(-28)],[.577,H(5)],[.665,H(30)],[.8,H(42)],[.93,H(77)],[1,H(79)]],.39);
  forest(hill,slopes.slice(0,3),max(6,16*u),2);
  const right=ridge([[0,H(-52)],[.22,H(-74)],[.513,H(-47)],[.61,H(-6)],[.74,H(14)],[.817,H(39)],[.918,H(45)],[1,H(58)]],.18);
  for(let x=0;x<w;x++){
    let y=right[x];
    rect(x,y,1,h-y,slopes[3]);
    rect(x,y,1,max(1,round((1+sin(x*.067)+.3*sin(x*.192))*6*u+range(0,3))),slopes[4]);
    if(rng()<.46)rect(x,y+1,range(1,4),1,slopes[5]);
    if(rng()<.15)rect(x,y+range(7,15),range(1,5),1,slopes[4]);
  }
  function cottage(x,y,v,kind){
    x=round(x);y=round(y);
    let walls=pick(['#feedc0','#ffddaa','#eac494','#fff1cf']),roof=pick(['#ad4734','#884144','#dd5630']);
    const r=(a,b,m,n,color)=>rect(x+round(a*v),y+round(b*v),max(1,round(m*v)),max(1,round(n*v)),color);
    const win=night?'rgb(255,222,117)':'#324357';
    if(kind==='tower'){
      r(-3,-26,7,27,'#fffada');r(2,-26,3,27,'#c49174');
      r(-4,-27,10,2,'#58394a');
      poly([[x-4*v,y-26*v],[x,y-46*v],[x+5*v,y-26*v]],'#263853');
      line(x,y-44*v,x,y-49*v,'#283c50');
      r(-1,-23,2,4,win);r(-1,-14,2,2,win); r(-1,-5,3,6,'#5b3d3c');
      return;
    }
    if(scene===2){
      r(-9,-18,18,19,pick(['#ea7956','#d8754b','#f4b676','#efa169','#f2c49d']));
      r(-10,-18,20,2,'#f9dcab');r(3,-16,6,17,'#a35148');
      for(let i=-7;i<9;i+=5)for(let k=-14;k<0;k+=6)r(i,k,2,3,win);
      return;
    }
    r(-9,-10,19,11,walls);r(2,-10,8,11,'#b77655');
    r(5,-16,2,6,'#804749');
    poly([[x-10*v,y-9*v],[x-4*v,y-16*v],[x+4*v,y-9*v]],walls);
    poly([[x-4*v,y-16*v],[x+5*v,y-16*v],[x+12*v,y-9*v],[x+2*v,y-9*v]],roof);
    line(x-11*v,y-9*v,x-4*v,y-16*v,'#713b40');
    r(1,-10,11,2,'#63313a');r(-8,-5,18,1,'#89443a');
    r(-7,-8,2,2,win);r(-3,-8,2,2,win);r(5,-8,2,2,win);r(-4,-4,3,5,win);r(6,-3,2,2,win);
  }
  if(scene===2){
    for(let row=0;row<16;row++){
      for(let x=0;x<w+4;x+=range(6,17)){
        const y=hill[floor(x)]+row*6;
        if(rng()>.24)cottage(x,y,range(.31,.72));
        else pine(x,y,range(8,19),['#266059','#2c8563','#579958']);
      }
    }
  }else{
    for(let x=round(w*.65);x<w;x+=round(range(6,19))){
      if(x>w*.8 && x<w*.86)continue;
      if(rng()>.62)cottage(x,right[x]+4,range(.47,.87)*u);
      else pine(x,right[x]+3,range(7,21)*u,['#1c545b','#33745d','#64a651']);
    }
    if(scene===0){
      for(let [k,v] of [[.807,.93],[.861,1.15],[.778,.72],[.835,1]]){
        let x=round(w*k);cottage(x,right[x]+5,v*u,k===.835?'tower':'');
      }
    }
  }
  gradient(base+16*u,h,night?[[0,'#465584'],[1,'#163654']]:[[0,scene===1?'#fab885':'#8fdace'],[1,scene===1?'#a27586':'#2381aa']]);
  for(let k=0;k<w*.72;k++)rect(range(0,w),range(base+18*u,h),range(2,13),1,pick(scene===1?['#c68284','#ffdd9c']:['#68c2cd','#b5f4d8','#3aacb8','#e6f9df']));
  const lower=ridge([[0,H(36)],[.095,H(7)],[.2,H(-9)],[.30,H(-58)],[.46,H(-126)],[.57,H(-101)],[.708,H(-30)],[.878,H(10)],[1,H(32)]],.36);
  forest(lower,scene===1?['#544470','#714b75','#b96968']:['#185568','#20696d','#2a8d77'],max(6,14*u),1.4);
}
function viaduct(p,base,unit){
  const {w,h,rect,line,dot,rng,range,pick}=p;
  let span=round(82*unit),r=round(span*.395),top=base+4,cy=top+r+round(8*unit);
  const stone=['#b2947d','#c0a289','#ae907b','#b79a83','#c9a88a','#e1b992'];

  // Each arch has a recessed, shaded intrados surrounded by radial stones.
  for(let cx=round(w*.5)-span*6;cx<w+span;cx+=span){
    for(let j=-ceil(span*.5);j<ceil(span*.5);j++){
      let x=cx+j;
      if(x<0||x>=w) continue;
      let inner=abs(j)<r?round(cy-sqrt(r*r-j*j)):h;
      let deep=abs(j-5)<r?round(cy+2-sqrt(r*r-(j-5)**2)):h;
      rect(x,top,1,max(0,deep-top),'#43394d');
      rect(x,top,1,max(0,inner-top),'#b59780');
      for(let y=top+3;y<inner;y+=3){
        if(rng()<.14)rect(x,y,1,1,pick(stone));
        if((j+floor(y/3)%2*3)%7===0 && y<inner-2)rect(x,y,1,2,pick(stone));
        if(rng()<.052 && abs(j)>r+3)rect(x,y,3,2,pick(stone));
      }
      if(abs(j)>=r){
        if(j>=r && j<r+3)rect(x,cy,1,h-cy,'#dfb28e');
        if(j<=-r && j>-r-4)rect(x,cy,1,h-cy,'#897071');
        rect(x,cy-1,1,3,'#82686b');rect(x,cy-1,1,1,'#ebc19b');
      }
    }
    for(let k=0;k<=r*4;k++){
      let a=k/(r*4)*PI, color=stone[(floor(a*7)%3)+3];
      for(let l=0;l<5;l++){
        let x=cx+cos(a)*(r+l),y=cy-sin(a)*(r+l);
        dot(x,y,l===0?'#765967':l===4?'#8d7069':k%6===0?'#937368':color);
      }
    }
  }
  rect(0,base,w,3,'#283546');rect(0,base+3,w,2,'#e5c29c');
  rect(0,base+5,w,2,'#83656a');rect(0,base+7,w,1,'#a2796c');
  rect(0,base-1,w,1,'#545263');
  for(let x=12;x<w;x+=round(89*unit)){
    rect(x,base-23*unit,1,23*unit,'#294456');
    rect(x,base-21*unit,7,1,'#294456');line(x,base-18*unit,x+5,base-21*unit,'#294456');
  }
  rect(0,base-20*unit,w,1,'#476070');
}
function train(canvas,night,unit) {
  const {rect,line,poly}=painter(canvas,night);
  const red='#e62729', dark='#98243a',glass=night?'rgb(255,222,121)':'#18334c',white='#fff7da';
  for(let i=0;i<3;i++){
    let x=2+i*55;
    rect(x,5,54,12,'#23324a');rect(x+1,4,52,12,red);
    rect(x+2,3,50,1,'#f6ebd2');rect(x+1,12,52,2,white);
    rect(x+1,15,52,1,dark);rect(x+3,5,48,1,'#fb5845');
    for(let j=0;j<6;j++){
      let xx=x+7+j*7;
      rect(xx,7,6,4,glass);rect(xx,7,3,1,night?'white':'#72adc5');
      rect(xx+1,8,1,3,night?'#f39f5e':'#2f5973');
    }
    for(let xx of [x+2,x+49]){
      rect(xx,6,3,10,dark);rect(xx,7,2,4,glass);rect(xx,16,3,1,'#88878c');
    }
    for(let xx of [x+5,x+42])rect(xx,17,8,2,'#252638');
    rect(x+19,2,11,1,'#49536a');
  }
  const x=167;
  rect(x,4,31,13,red);rect(x+3,3,22,1,white);
  poly([[x+29,4],[x+37,11],[x+37,17],[x+27,17]],red);
  rect(x+3,6,5,5,glass);rect(x+3,13,4,2,dark);
  rect(x+25,6,6,5,glass);poly([[x+29,6],[x+32,6],[x+36,11],[x+31,11]],glass);
  rect(x+25,6,3,1,'#638a9e');
  rect(x+10,6,13,9,dark);rect(x+15,7,3,7,white);rect(x+13,9,7,3,white);
  rect(x+26,12,11,2,white);rect(x+35,11,2,2,'#fff3af');
  rect(x,16,37,1,'#752439');rect(x+2,17,29,2,'#20283e');
  line(x+11,3,x+16,0,'#37435b');line(x+16,0,x+21,3,'#37435b');
  return canvas;
}

function foreground(p,scene,u,base){
  const {w,h,night,ridge,rect,line,poly,pine,range,rng,pick}=p;
  const grass=scene===1?['#944559','#d86f45','#ffbb57','#fff18c']:['#26715d','#57a743','#a7d542','#f9e661'];
  const palettes=scene===1?[['#463355','#764064','#b95a60'],['#2a2849','#483250','#94424c'],['#1b203b','#312642','#5e334b']]:
    [['#104550','#176361','#36915d'],['#123849','#105053','#21825b'],['#0c2437','#11394a','#115549']];
  for(let level=0;level<3;level++){
    let k=level,profile=ridge([[0,base+(-24+k*48)*u],[.082,base+(7+k*41)*u],[.245,h-(37-k*22)*u],[.44,h-(12-k*13)*u],[.555,h-(16-k*17)*u],[.785,h-(32-k*16)*u],[.92,base+(11+k*35)*u],[1,base+(-24+k*44)*u]],.39);
    const group=palettes[k];
    for(let x=0;x<w;x++){
      let y=profile[x];
      let meadow=(x>w*.16 && x<w*.84 && k===0);
      rect(x,y,1,h-y+3,group[0]);
      if(meadow){
        const size=(8+6*cos(x*.054)+range(0,3))*u;
        rect(x,y,1,size,grass[1]);rect(x,y,1,size*.49,grass[2]);
        if(rng()<.63)rect(x,y-1,1,2,grass[2]);
        if(rng()<.19)rect(x,y+range(1,5),2,1,grass[3]);
      }
    }
    for(let i=0;i<w;i+=range(1,3+k*4)){
      let x=floor(i),f=abs(x/w-.5)*2;
      let sz=(f>.7?range(10,57+k*4)*(f**3):range(3,23)*f)*u;
      if(f<.65 && !k)continue;
      pine(x,profile[x]+4,sz+4,group);
    }
  }
  for(let side of [0,1])for(let i=0;i<13;i++){
    let x=range(0,.175*w),y=base+(x/w*470+range(0,43))*u;
    pine(side?w-x:x,y,range(33,118)*(1-x/w*3)*u,palettes[1]);
  }
  pine(.043*w,base+67*u,138*u,palettes[2]);
  pine(.97*w,base+56*u,160*u,palettes[2]);
  for(let i=0;i<w*.65;i++){
    let x=range(0,w),f=abs(x/w-.5)*2,y=h-range(0,7+f*f*21)*u;
    rect(x,y,1,range(2,7),pick(palettes[2]));
    if(rng()<.25)rect(x,y-1,range(1,2),range(1,2),pick(['#ffbb41','#f77c47','#ffd970','#a0bf35','#ffedc4']));
  }
}
function kathmandu(p,u,b){
  const {w,rect,poly,line,pick,night,range,pine}=p;
  let x=round(.766*w),y=round(b+28*u);
  function temple(dx,dy,s,floors){
    const r=(a,b,m,n,color)=>rect(dx+a*s,dy+b*s,m*s,n*s,color);
    for(let k=0;k<floors;k++){
      let v=36-k*8,j=-k*23;
      r(-v*.69,j-20,v*1.38,24,'#8c3832');
      r(-v*.69,j-20,v*.7,24,'#c64c2d');
      for(let i=-floor(v*.09);i<=floor(v*.09);i++){
        r(i*6-2,j-14,4,12,'#412038');r(i*6-1,j-12,2,6,night?'rgb(255,185,106)':'#6a302d');
      }
      r(-v*.71,j-3,v*1.42,2,'#e79b48');
      r(-v*.68,j-19,v*1.36,4,'#4e2632');
      for(let i=-v;i<=v;i++){
        let t=abs(i/v);
        let a=-34+16*(2*t-t*t)-3*t**9;
        r(i,j+a,1.5,4,'#392237');
        r(i,j+a,1.5,2,i<0?'#f2a147':'#b3562e');
      }
      for(let a of [-v,v]){r(a,j-24,1,4,'#ae572b');r(a,j-25,1,1,'#ffd45a')}
    }
    let z=-floors*23-9;
    r(-1,z-19,2,21,'#733834');r(-2,z-8,5,6,'#efa43e');r(-1,z-11,3,4,'#ffce4d');
    poly([[dx,dy+(z-19)*s],[dx+13*s,dy+(z-15)*s],[dx,dy+(z-14)*s]],'#e52c29');
  }
  for(let i=0;i<15;i++){
    let k=w*.6+i*.031*w;
    rect(k,b-range(2,20)*u,20,64,'#704252');
  }
  temple(x-w*.111,y,.69*u,2);temple(x+w*.11,y,.67*u,3);temple(x,y,1.18*u,3);
  for(let i=0;i<2;i++){
    for(let j=0;j<w;j++){
      let y=b+u*(i*13+10+sin(PI*j/w)*(37-i*16)-.12*abs(j-w*.5));
      rect(j,y,1,1,'#4b2839');
      if(j%11===0)poly([[j,y+1],[j+9,y+2],[j+7,y+11],[j-1,y+9]],pick(['#ffa530','#fcdf73','#ba3d4d','#24627e','#42a182','#fbdfb4']));
    }
  }
}
function gondolas(p,u,b,t){
  const {w,night,rect,line}=p;
  const y=x=>b-60*u-(x-w*.52)*min(.44,b/w*.96)+15*u*sin(PI*x/w);
  for(let x=round(w*.365);x<w;x++){
    let k=y(x);
    rect(x,k,1,1,'#1c3449');
    if(x%4===0)rect(x,k+3,2,1,'#294555');
  }
  const start=w*.365;
  rect(start,y(start)-4,3,b-y(start)+36,'#274453');
  rect(start-7,y(start)-4,18,3,'#284557');
  for(let i=0;i<3;i++){
    let x=round(start+((t*12+i*w*.245+w*.103)%(w*.735))),k=round(y(x));
    line(x-2,k+1,x+3,k-2,'#112637');rect(x,k,2,10,'#172940');
    rect(x-10,k+10,21,14,'#233145');rect(x-8,k+9,17,17,'#182b42');
    rect(x-10,k+11,21,13,'#ffb82a');rect(x-9,k+20,19,4,'#e76521');
    for(let j=-8;j<=6;j+=6)rect(x+j,k+12,5,7,night?'rgb(255,211,135)':'#275469');
  }
}
function landscape(canvas,scene,night){
  const w=canvas.width,h=canvas.height, compact=w/h<1.12;
  const base=round(h*(compact?.796:.752));
  const u=min(w/(compact?374:490),h/(compact?694:427)),unit=max(.67,min(1.18,u*1.1));
  const bg=surface(w,h),fg=surface(w,h),c=canvas.getContext('2d');
  const back=painter(bg,night,33+scene);
  sky(back,scene,compact);
  peaks(back,scene,compact,u,base);
  valley(back,scene,u,base);
  if(scene===0)viaduct(back,base,unit);
  if(scene===1)kathmandu(back,u,base);
  const front=painter(fg,night,214+scene);
  foreground(front,scene,u,base);
  const sprite=train(surface(205,19),night,unit);
  const p=painter(canvas,night);
  c.imageSmoothingEnabled=false;
  const tw=min(round(w*.70),round(205*unit));
  return function draw(seconds,dx=0,dy=0,trainTime=seconds){
    c.drawImage(bg,0,0);
    if(scene===0){
      // A second train enters from the left as the first one leaves the valley.
      const spacing=w*.91, lead=((trainTime*14*unit+w*.64)%spacing+spacing)%spacing;
      for(let i=0;i<=1;i++){
        const x=round(lead+i*spacing)-tw;
        if(x>=w)continue;
        c.drawImage(sprite,x,base-round(19*unit),tw,round(19*unit));
        if(night){
          c.fillStyle='rgba(255,213,146,.22)';
          c.beginPath();c.moveTo(x+tw,base-5);c.lineTo(x+tw+38,base-10);c.lineTo(x+tw+38,base);c.fill();
        }
      }
    }
    if(scene===2)gondolas(p,u,base,seconds);
    if(!night){
      for(let i=0;i<5;i++){
        let x=round(w*(compact?.89:.495)+seconds*4-i*8)%round(w*1.4);
        if(x>w+8)x-=round(w*1.4);
        const y=round(h*(compact?.16:.306)+i*2+sin(i*2.2)*6+sin(seconds*.64+i)*2);
        const wing=round(sin(seconds*4+i*1.33)*1.45-1);
        p.line(x-2,y+wing,x,y,'#1a3e56');p.line(x,y,x+2,y+wing,'#1a3e56');
      }
    }
    c.drawImage(fg,round(dx)-3,round(dy),w+6,h);
    if(night){
      for(let i=0;i<20;i++){
        c.globalAlpha=.5+.48*sin(seconds*2+i*1.16);
        p.dot(w*(.5+.49*sin(i*11))+sin(seconds+i)*6,h*.891+sin(i*3.6)*h*.067+sin(seconds*1.1+i*4)*4,'rgb(255,240,154)');
      }
      c.globalAlpha=1;
    }
  };
}

// Browser player
import {flightController} from './flight.js?v=7';
export {landscape};
export function mountLandscape(canvas, media) {
  const hero=canvas.closest('section');
  const names=['Swiss Alps','Nepal','Medellín'];
  const descriptions=['A Swiss train crosses a stone viaduct below a snow-covered peak.',
    'Prayer flags and tiered temples beneath Himalayan peaks at sunset.',
    'Cable cars climb the hills above Medellín.'];
  const button=id=>document.getElementById(id);
  let index=0,night=false,paused=media.matches,visible=true,draw,frame=0;
  let seconds=0,last=0,target=0,parallax=0;
  const rail=button('railway');
  let trainTime=0,speed=1,grab=null,coasting=false;
  function trainMove(e){
    if(!grab||e.pointerId!==grab.id)return;
    const dist=e.clientX-grab.x;
    if(!grab.dragging && Math.abs(dist)<3)return;
    grab.dragging=true;
    const diff=dist*canvas.width/(canvas.clientWidth*14*grab.unit);
    trainTime+=diff;
    speed=max(-7,min(7,1000*diff/max(12,e.timeStamp-grab.t)));
    grab.t=e.timeStamp;grab.x=e.clientX;
    draw?.(seconds,parallax,0,trainTime);
  }
  rail.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const w=canvas.width,h=canvas.height,tall=w/h<1.12;
    grab={id:e.pointerId,x:e.clientX,t:e.timeStamp,unit:max(.67,min(1.18,min(w/(tall?374:490),h/(tall?694:427))*1.1))};
    rail.setPointerCapture(e.pointerId);
  };
  rail.onpointermove=trainMove;
  rail.onlostpointercapture=()=>{coasting=!!grab?.dragging;grab=null};
  rail.onclick=e=>{
    if(coasting&&e.detail){coasting=false;return}
    speed=6;
    if(paused){trainTime+=2;draw?.(seconds,parallax,0,trainTime)}
    document.dispatchEvent(new CustomEvent('tones',{detail:[659,659,880]}));
  };
  const flight=flightController(canvas,{choose,setNight,run,toggleLight:()=>setNight(!night)});
  function paint(){
    const {clientWidth:width,clientHeight:height}=canvas;
    const scale=max(width/820, height/575, width<700?1.55:2.12);
    const w=round(width/scale), h=round(height/scale);
    if(!w||!h)return;
    canvas.width=w;canvas.height=h;
    draw=landscape(canvas,index,night);
    flight.resetSky(index);
    draw(seconds,parallax,0,trainTime);
    canvas.setAttribute('aria-label',descriptions[index]);
  }
  function tick(now){
    if(now-last>=40 && draw){
      const dt=min(250,now-last)*.001;
      if(!paused)seconds+=dt;
      parallax+=.13*(target-parallax);
      if(!grab&&!paused){
        speed+=(1-speed)*(1-Math.exp(-dt*.86));
        trainTime+=speed*dt;
      }
      draw(seconds,parallax,0,trainTime);
      flight.draw(dt);
      last=now;
    }
    frame=requestAnimationFrame(tick);
  }
  function run(){
    cancelAnimationFrame(frame);last=performance.now();
    if(paused&&!flight.active)draw?.(seconds,parallax,0,trainTime);
    if((!paused||flight.active) && visible && !document.hidden)frame=requestAnimationFrame(tick);
    button('motion').setAttribute('aria-label',paused?'Play animation':'Pause animation');
    button('motion').title=button('motion').getAttribute('aria-label');
    hero.classList.toggle('paused',paused);
  }
  function choose(i){
    index=(i+names.length)%names.length;
    button('place').textContent=names[index];
    hero.dataset.scene=index;
    seconds=0;trainTime=0;speed=1;
    paint();
    if(!media.matches)canvas.animate([{opacity:.54},{opacity:1}],{duration:360});
  }
  function setNight(value){
    night=value;
    document.documentElement.classList.toggle('night',night);
    button('theme').setAttribute('aria-pressed',night);
    button('theme').title=night?'Switch to day':'Switch to night';
    document.querySelector('meta[name="theme-color"]').content=night?'#101c42':'#91cff2';
    paint();
  }
  button('theme').onclick=()=>setNight(!night);
  button('previous').onclick=()=>choose(index-1);
  button('next').onclick=()=>choose(index+1);
  button('motion').onclick=()=>{paused=!paused;run()};
  media.addEventListener('change',()=>{paused=media.matches;run()});
  hero.addEventListener('pointermove',e=>{if(!media.matches && e.pointerType==='mouse')target=(e.clientX/canvas.clientWidth-.5)*5});
  hero.addEventListener('pointerleave',()=>target=0);
  document.addEventListener('visibilitychange',run);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()}).observe(hero);
  let timeout,previousSize='';
  new ResizeObserver(()=>{
    const size=canvas.clientWidth+'x'+canvas.clientHeight;
    if(size===previousSize)return;
    previousSize=size;
    clearTimeout(timeout);
    if(!draw)paint(); else timeout=setTimeout(paint,140);
  }).observe(canvas);
  run();
  flight.route();
  return {choose,setNight,get index(){return index},get night(){return night},get won(){return flight.won}};

}

import {lamplit} from './lamp.js?v=17';
import * as THREE from 'three';
import {C,GFX,SEASON,SKY,std,inst,rbox,mergeSoft,LAYER} from './common.js?v=17';
import {SURF,SURF_GLSL} from './surface.js?v=17';
// The houses of Zürich, Pokhara and the islands. Walls are worked out in the shader from the size of each house: lime wash, brick or boards,
// windows set back into the wall with frames, glass, curtains and rooms, stone surrounds, shutters, bands between the floors.
// Parts that stand out from the wall throw a shadow along the sun, as the real ones would.
const NIGHT={value:0};
// floors and window bays of a house; the shader uses the same numbers
export const floors=h=>{const n=Math.max(1,Math.floor(h/2.7+.4));return [n,h/n];};
export const bays=(o,span,chalet=o.type==='chalet')=>{const [nf,fh]=floors(o.h),nx=Math.max(1,Math.floor(span/2.5+.35)),bw=span/nx,ww=Math.min(chalet?.86:1.04,bw*.44),wh=Math.min(chalet?1.1:1.5,fh*.55);return {nf,fh,nx,bw,ww,wh,y0:k=>k*fh+fh*(k?.53:.56)-wh*.5};};
const FRAG=`
float hh(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
float bx(vec2 p,vec4 R,vec2 a){return smoothstep(R.x-a.x,R.x+a.x,p.x)*smoothstep(R.z+a.x,R.z-a.x,p.x)*smoothstep(R.y-a.y,R.y+a.y,p.y)*smoothstep(R.w+a.y,R.w-a.y,p.y);}
// a small room behind the glass
vec3 room(vec2 cell,vec2 p0,vec3 rd,vec2 sz,float lit,out float em){vec3 p=vec3(p0+vec2(.7,.9),0.),d=vec3(rd.xy,max(.02,rd.z)),b=vec3(sz.x+1.4,2.5,3.2);vec3 t=vec3(((d.x>0.?b.x:0.)-p.x)/d.x,((d.y>0.?b.y:0.)-p.y)/d.y,b.z/d.z);float m=min(t.x,min(t.y,t.z)),r=hh(cell);vec3 q=p+d*m;
  vec3 w=mix(vec3(.5,.44,.36),vec3(.4,.42,.4),step(.5,r));w=mix(w,vec3(.46,.3,.22),step(.85,r));vec3 c=m==t.y?(d.y>0.?vec3(.58):vec3(.2,.13,.08)):m==t.x?w*.8:w;
  if(m==t.z){float a=step(q.y,.9+.3*r)*step(abs(q.x-b.x*(.3+.4*r)),.7);c=mix(c,mix(vec3(.17,.12,.09),vec3(.3,.17,.12),r),a);float pic=step(abs(q.x-b.x*.62),.28)*step(abs(q.y-1.55),.22);c=mix(c,vec3(.16,.22,.25),pic*(1.-a));}
  em=lit*(1.-.45*q.z/b.z);return c*(.2+.24*(1.-q.z/b.z));}
// what a pane mirrors: the houses across the lane and the sky above them
vec3 across(vec3 r,vec3 lo,vec3 hi){float az=atan(r.x,r.z)*9.,c=floor(az),h=.12+.34*hh(vec2(c,3.)),el=r.y/max(.05,length(r.xz));vec3 sk=mix(lo,hi,smoothstep(0.,.8,r.y));return mix(sk,mix(vec3(.2,.18,.15),vec3(.13,.12,.12),hh(vec2(c,9.)))*(.35+dot(hi,vec3(.7))),smoothstep(h+.02,h-.02,el));}
`;
/* aS: kind + 10 × floors, height of a floor, height of the middle of this piece above the ground, a number of its own
   aF: side of the front (0…3, -1: none), middle of the door along it, half its width, 1 door or 2 shop (both are models), 3 door drawn here */
function wallMat(nep){const lite=GFX.lite,m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,envMapIntensity:1});m.userData.std=0;
  m.onBeforeCompile=s=>{lamplit(s);Object.assign(s.uniforms,SURF,{uK:NIGHT,uWet:SEASON.wet,uSnow:SEASON.snow,uSkT:SKY.top,uSkH:SKY.hor,uSun:SKY.sun});
    s.vertexShader=`attribute vec4 aS,aF;uniform vec3 uSun;flat varying vec4 vS,vF;varying vec2 vM;varying vec3 vRd,vSn,vTv,vWp;varying float vTop;flat varying float vW,vFc;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),n=normal;vS=aS;vF=aF;vTop=step(.5,abs(n.y));float ax=step(.5,abs(n.x));vW=ax>.5?sc.z:sc.x;vFc=ax>.5?(n.x>0.?2.:3.):(n.z>0.?0.:1.);
      vec3 tU=ax>.5?vec3(0.,0.,-sign(n.x)):vec3(sign(n.z),0.,0.);vM=vec2((dot(position,tU)+.5)*vW,position.y*sc.y+aS.z);mat3 rm=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vWp=w.xyz;
      vec3 v=(w.xyz-cameraPosition)*rm,l=uSun*rm;vRd=vec3(dot(v,tU),v.y,-dot(v,n));vSn=vec3(dot(l,tU),l.y,-dot(l,n));vTv=(viewMatrix*vec4(rm*tU,0.)).xyz;}`);
    s.fragmentShader=`${nep?'#define NEP\n':''}flat varying vec4 vS,vF;varying vec2 vM;varying vec3 vRd,vSn,vTv,vWp;varying float vTop;flat varying float vW,vFc;uniform float uK,uWet,uSnow;uniform vec3 uSkT,uSkH;float gSun=1.,gGl=0.,gRo=.9;vec3 gN=vec3(0.,0.,-1.);\n`+SURF_GLSL+FRAG+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 emc=vec3(0.),refl=vec3(0.);
    if(vTop<.5){float dist=length(vRd),near=1.-smoothstep(${lite?'25.,90.':'70.,300.'},dist);vec3 rd=vRd/dist,base=diffuseColor.rgb,S=vSn;
      float kind=mod(vS.x,10.),nf=floor(vS.x*.1+.05),fh=vS.y,seed=vS.w,W=vW,x=vM.x,y=vM.y,H=nf*fh,s1=fract(seed*.731+.13),s2=fract(seed*1.37+.41),s3=fract(seed*2.71+.77),s4=fract(seed*5.19+.3);
      bool front=abs(vFc-vF.x)<.5,chalet=false,timber=false;vec2 aa=fwidth(vM)*.7+1e-4,sh=clamp(S.xy/max(-S.z,.08),-4.,4.),slope=vec2(0.);float fine=1.-smoothstep(.035,.12,max(aa.x,aa.y)),ln=0.;
      // a part that stands out by h
      #define PART(R_,h_,c_) {float k_=bx(vM,R_,aa),d_=bx(vM+sh*(h_),R_,vec2(.008+(h_)*.1))*(1.-k_);gSun*=1.-d_*.9*fine;col=mix(col,c_,k_);}
      float big=texture(uSC,vec3(vM*vec2(.043,.027)+seed,1.)).g/uSM[1].g,run=texture(uSC,vec3(vM*vec2(.23,.021)+seed*.7,1.)).g/uSM[1].g;
      /* ---------- the wall itself ---------- */
      int mat=2;float sp=2.6,gr=.6,bp=.6;vec3 wall=base;
      #ifdef NEP
      bool side=vF.x<-.5?vFc>1.5:!front;bool bare=side&&s1<.36&&kind<.5;if(bare){mat=3;sp=1.55;gr=1.;bp=1.;wall=vec3(.25,.135,.092);}else if(side&&s1<.6){mat=5;wall=vec3(.27,.255,.235);}
      #else
      chalet=kind>1.5;timber=kind>.5&&!chalet&&s1<.42;if(chalet){mat=11;sp=1.15;gr=.95;bp=1.1;wall=base*vec3(1.05,.92,.8);}else if(s3>.93){mat=6;sp=2.1;gr=.9;bp=.9;wall=vec3(.34,.31,.26);}else if(timber)wall=mix(vec3(.52,.48,.41),base*1.1,.35);
      #endif
      vec3 wn=vec3(0.,0.,.9);if(near>.01){vec2 wq=vM/sp;vec3 a=sfC(wq,mat);wn=sfN(wq,mat);if(mat!=3)a=mix(vec3(dot(a,vec3(.3333))),a,.3);wall*=mix(vec3(1.),clamp(a,.35,1.7),gr*near);}
      gRo=mix(.92,.55+.45*wn.z,near);slope=wn.xy*bp*near;
      // years of weather: blotches, streaks from the eaves, damp at the foot
      wall*=.82+.18*clamp(big,.4,1.6);wall*=mix(1.,clamp(run,.5,1.12),${nep?'.42':'.24'}*(.3+.7*near)*(chalet?.6:1.));wall=mix(wall,wall*vec3(.62,.66,.5),smoothstep(1.5,-.1,y+.8*(big-1.))*.6);
      #ifdef NEP
      wall=mix(wall,vec3(.075,.075,.06),smoothstep(.62,.25,run*.8+.35*(H-y)/fh)*step(y,H)*.55);
      #endif
      vec3 col=wall,stone=mix(vec3(.33,.31,.265),vec3(.4,.365,.29),s2)*(.8+.25*big);
      if(near>.01){vec3 a=sfC(vM/1.9,2);stone*=mix(1.,clamp(dot(a,vec3(.3333)),.5,1.4),.7*near);}
      /* ---------- foot, bands, corners, beams ---------- */
      #ifdef NEP
      vec3 slab=mix(vec3(.36,.345,.315),vec3(.5,.48,.44),step(.5,s2))*(.7+.35*clamp(run,.5,1.2));
      if(bare)for(int i=0;i<2;i++){float q=i==0?0.:W-.28;PART(vec4(q-.01,-3.,q+.29,H+.1),.015,slab*.85)}
      if(kind<.5&&s4<.6&&!bare){vec3 pc=mix(vec3(.13,.05,.035),vec3(.15,.15,.15),step(.3,s4));PART(vec4(-1.,-3.,W+1.,.75),.02,pc*(.7+.4*big))}
      if(kind<.5){float k=floor(y/fh+.5);if(k>.5&&k<nf-.5)PART(vec4(-1.,k*fh-.16,W+1.,k*fh+.06),.05,slab)}
      #else
      if(!chalet){float ph=kind>.5?.45:.62;PART(vec4(-1.,-3.,W+1.,ph),.035,stone*.72)
        if(kind<.5&&s3<.5){float k=floor(y/fh+.5);if(k>.5&&k<nf-.5&&(s3<.25||k<1.5))PART(vec4(-1.,k*fh-.09,W+1.,k*fh+.09),.07,mix(stone,wall*1.12,.4))}
        if(kind<.5)PART(vec4(-1.,H-.2,W+1.,H+.0),.09,mix(stone,wall*1.1,.55))
        if(kind<.5&&s4>.7&&y>ph){float row=floor(y/.36),q=mod(row,2.)<.5?.46:.3,e=min(x,W-x),k=smoothstep(q+aa.x,q-aa.x,e);col=mix(col,stone*(.88+.2*hh(vec2(row,x>W*.5?1.:0.)+seed)),k);float j=min(abs(fract(y/.36)-.5)*-.36+.18,abs(e-q));col*=1.-.35*smoothstep(.016+aa.y,.004,j)*step(e,q+.02)*fine;}}
      #endif
      /* ---------- openings ---------- */
      float nx=max(1.,floor(W/2.5+.35)),bw=W/nx,ww=min(chalet?.86:1.04,bw*.44),wh=min(chalet?1.1:1.5,fh*.55);vec2 c=floor(vec2(x/bw,y/fh));bool attic=y>H;if(attic){c=vec2(0.,nf);nx=1.;bw=W;ww=chalet?W*.2:min(.8,W*.18);wh=chalet?W*.13:min(1.1,W*.25);}
      float r=hh(c+seed*3.1+vFc*7.),r2=fract(r*17.31),r3=fract(r*41.7),cx=(c.x+.5)*bw,y0=attic?H+W*(chalet?.05:.09):c.y*fh+fh*(c.y<.5?.56:.53)-wh*.5,has=y>0.?1.:0.;int type=0;
      if(front&&c.y<.5&&vF.w<2.5&&abs(cx-W*.5-vF.y)<vF.z+ww*.5+.18)has=0.;
      #ifdef NEP
      if((front?.04:.45)>r3)has=0.;if(attic)has=0.;if(front&&c.y<.5&&has>.5&&kind<.5&&r3<.62&&nx>1.5){type=1;ww=min(1.9,bw*.78);wh=min(2.35,fh*.86);y0=.1;}
      #else
      if(!front&&r3<.1)has=0.;
      #endif
      if(front&&vF.w>2.5&&c.y<.5){float dx=W*.5+vF.y;if(nx<1.5){ww=min(ww,W*.3);cx=W*.72;}if(abs(x-dx)<.75){type=2;has=y>0.?1.:0.;cx=dx;ww=.98;wh=2.1;y0=.04;}else if(abs(cx-dx)<ww*.5+.62)has=0.;}
      vec4 R=vec4(cx-ww*.5,y0,cx+ww*.5,y0+wh);float sw=chalet?.09:.13,px=max(aa.x/bw,aa.y/fh)*1.43,lod=smoothstep(.16,.4,px),flat_=smoothstep(.05,.2,px);
      #ifndef NEP
      if(timber&&y>(nf>1.5?fh:.45)){vec3 wd=mix(vec3(.115,.045,.03),vec3(.09,.06,.042),step(.21,s1))*(.75+.5*texture(uSC,vec3(vM*vec2(.9,.12)+seed,11.)).r/uSM[11].r*.5);float b=.085,k=0.;vec2 f=vec2(abs(fract(x/bw+.5)-.5)*bw,abs(fract(y/fh+.5)-.5)*fh);if(attic)f=vec2(min(abs(x-W*.27),abs(x-W*.73)),abs(y-H));
        float d=min(min(f.x,min(x,W-x)),f.y);if(has>.5)d=min(d,min(max(abs(x-R.x+.09),max(y0-.1-y,0.)),max(abs(x-R.z-.09),max(y0-.1-y,0.))));if(has>.5&&!attic)d=min(d,min(abs(y-y0+.1),abs(y-y0-wh-.1)));
        vec2 q=vec2(fract(x/bw)*bw,y-c.y*fh);if(!attic&&(c.x<.5||c.x>nx-1.5)){float e=c.x<.5?q.x:bw-q.x,t=q.y/fh;d=min(d,abs(e-(R.x-floor(x/bw)*bw-.1)*t)*.9);}
        k=smoothstep(b+aa.x,b-aa.x,d);col=mix(col,wd,k);col*=1.-.35*smoothstep(.02+aa.x,0.,abs(d-b))*fine;slope*=1.-.5*k;}
      #endif
      if(has>.5&&lod<.99){
        #ifdef NEP
        vec3 tr=mix(slab*1.15,wall*1.15,step(.5,s3));if(type!=1)PART(vec4(R.x-.09,R.y-.09,R.z+.09,R.w+.09),.02,tr)
        if(type==0){PART(vec4(R.x-.16,R.y-.12,R.z+.16,R.y-.02),.1,slab)PART(vec4(R.x-.24,R.w+.05,R.z+.24,R.w+.17),.36,slab*(y>R.w+.13?1.25:.8))}
        #else
        vec3 tr=chalet?vec3(.09,.055,.035)*(.8+.4*big):timber?vec3(.10,.045,.03):stone;PART(vec4(R.x-sw,R.y-.02,R.z+sw,R.w+sw),.03,tr)
        if(type==0)PART(vec4(R.x-sw-.05,R.y-.13,R.z+sw+.05,R.y),.085,mix(tr*1.12,vec3(.68,.73,.82),step(.35,uSnow)*step(R.y-.05,y)))
        if(kind<.5&&s4<.32&&!attic)PART(vec4(R.x-sw-.09,R.w+sw,R.z+sw+.09,R.w+sw+.1),.13,mix(stone*1.1,vec3(.68,.73,.82),step(.35,uSnow)*step(R.w+sw+.05,y)))
        // wooden shutters: most of them open, a few closed over the window
        float lw=min(ww*.5,(bw-ww)*.5-sw-.08);
        if(type==0&&!attic&&s2<.8&&lw>.2&&(c.y>.5||vF.w<1.5)){vec3 sc=s2<.24?vec3(.032,.07,.045):s2<.36?vec3(.17,.045,.03):s2<.5?vec3(.15,.19,.16):s2<.62?vec3(.07,.105,.15):s2<.72?vec3(.13,.075,.042):vec3(.27,.26,.235);sc*=.75+.35*big;
          bool shut=r3>.93;for(int i=0;i<2;i++){float a=shut?(i==0?R.x:cx):(i==0?R.x-sw-lw+.03:R.z+sw-.03),b=shut?a+ww*.5:a+lw;vec4 L=vec4(a+.005,R.y+.01,b-.005,R.w-.01);float k=bx(vM,L,aa);
            float d=bx(vM+sh*.05,L,vec2(.012))*(1.-k);gSun*=1.-d*.88*fine;if(k>.01){vec2 e=min(vM-L.xy,L.zw-vM);float lv=fract(y/.062),in_=smoothstep(.055,.065,min(e.x,min(e.y,abs(y-mix(L.y,L.w,.48))+.02))),am=in_*(1.-smoothstep(.015,.04,aa.y));col=mix(col,sc*mix(1.,.5+.65*lv,am)*(1.-.3*smoothstep(.012+aa.x,.0,min(e.x,e.y))),k);slope=mix(slope,vec2(0.,-.55*am),k);if(shut)ln=max(ln,k);gRo=mix(gRo,.62,k);}}}
        #endif
        // dirt that washes off the sill
        if(type==0&&y<R.y)col*=1.-.3*(1.-smoothstep(.0,.1,min(abs(x-R.x+.04),abs(x-R.z-.04))))*smoothstep(1.1,.0,R.y-y)*clamp(run,.4,1.3)*near;
        float in_=bx(vM,R,aa)*(1.-ln);
        if(in_>.004){float dp=${nep?'.13':'.17'},dd=dp*(1.-flat_);vec3 d=vec3(rd.xy,max(rd.z,.03)),nn=vec3(0.,0.,-1.);vec2 q=vM+d.xy/d.z*dd,ws=R.zw-R.xy;float rev=0.,tz=dd;
          float bk=bx(q,R,aa*.8);vec2 q0=q;if(bk<.999){float tx=((d.x>0.?R.z:R.x)-x)/d.x,ty=((d.y>0.?R.w:R.y)-y)/d.y,t=min(tx,ty);rev=1.-bk;tz=clamp(t*d.z,0.,dd);q=vM+d.xy*max(t,0.);nn=tx<ty?vec3(-sign(d.x),0.,0.):vec3(0.,-sign(d.y),0.);}
          float lit=1.;if(S.z<0.){vec2 o=q+S.xy/max(-S.z,.02)*tz;lit=mix(bx(o,R,vec2(.01+tz*.05)),.75,flat_);}
          vec3 ic=vec3(0.),rc=tr*(.5+.45*(1.-tz/max(dd,.001)));float ig=0.;gN=mix(gN,nn,in_*rev);q=q0;
          if(bk<.01){}else if(type==1){ // a roller shutter
            float v=fract(q.y/.085),am=1.-smoothstep(.02,.06,aa.y);vec3 mc=r2<.25?vec3(.10,.17,.27):r2<.45?vec3(.07,.17,.12):r2<.6?vec3(.25,.07,.045):vec3(.33,.34,.33);mc=mix(mc,vec3(.19,.085,.04),smoothstep(1.02,1.35,big+.35*(run-1.)+.25*smoothstep(.5,0.,q.y)));ic=mc*mix(1.,.72+.4*v,am);gN.y+=in_*.5*am*cos(v*6.2832);gRo=mix(gRo,.5,in_);}
          else if(type==2){ // a wooden door: four panels and a small window above
            vec2 f=(q-R.xy)/ws;vec3 wd=s2<.35?vec3(.12,.065,.035):s2<.6?vec3(.045,.08,.055):s2<.8?vec3(.05,.08,.13):vec3(.16,.045,.03);vec2 p=abs(fract(vec2(f.x*2.,f.y*2.2))-.5);float e=max(p.x,p.y);ic=wd*(.75+.4*texture(uSC,vec3(q.yx/vec2(1.2,.7)+seed,11.)).g/uSM[11].g)*(1.-.45*smoothstep(.04,.0,abs(e-.36))*fine);}
          else{vec2 f=(q-R.xy)/ws,ed=min(q-R.xy,R.zw-q);
            #ifdef NEP
            vec3 frc=s4<.55?vec3(.11,.06,.035):s4<.8?vec3(.42,.42,.4):vec3(.06,.12,.2);float fw=.06,mu=1.-smoothstep(.022,.022+aa.x*2.,min(abs(f.x-.5),min(abs(f.x-.02),abs(f.x-.98)))*ws.x);mu=max(mu,1.-smoothstep(.02,.02+aa.y*2.,abs(f.y-.72)*ws.y));
            #else
            vec3 frc=chalet?vec3(.5,.47,.4):s1<.8?vec3(.55,.53,.47):vec3(.14,.09,.06);float fw=.058,mu=1.-smoothstep(.028,.028+aa.x*2.,abs(f.x-.5)*ws.x);mu=max(mu,1.-smoothstep(.013,.013+aa.y*2.,min(abs(f.y-.34),abs(f.y-.67))*ws.y));
            #endif
            float lam=mix(max(1.-smoothstep(fw-aa.x,fw+aa.x,min(ed.x,ed.y)),mu),.2,flat_),on=step(.52,r)*uK,em=0.;vec3 rm;
            ${lite?'rm=mix(vec3(.045,.05,.055),vec3(.1,.085,.07),r)*(.6+.4*f.y);em=on;':'rm=near>.02?room(c+seed,q-R.xy,rd,ws,on,em):vec3(.06,.06,.065);if(near<=.02)em=on;rm=mix(vec3(.11,.115,.12),rm,near);'}
            float cu=.13+.17*r2,X=min(f.x,1.-f.x);if(r2>.3&&X<cu+.05*(1.-f.y)){vec3 bc=mix(vec3(.5,.47,.4),r2>.75?vec3(.36,.17,.11):vec3(.42,.42,.38),step(.55,r3));rm=bc*(.42+.2*sin(q.x*46.+r*9.));em*=.6;}else if(r2<.14&&f.y>.5){rm=vec3(.34,.32,.28);em*=.5;}
            vec3 pn=normalize(vec3((hh(c+7.)-.5)*.03+(f.x>.5?.008:-.008),(hh(c+11.)-.5)*.03,-1.)),rr=reflect(rd,pn);float F=.05+.95*pow(1.-clamp(dot(-rd,pn),0.,1.),5.);refl=across(rr*vec3(1.,1.,-1.),uSkH,uSkT)*F*(1.-lam)*in_;
            ic=mix(rm*(1.-F),frc,lam);ig=1.-lam;emc=(rm*2.4+vec3(.1))*mix(vec3(1.,.62,.32),vec3(1.,.84,.64),fract(r*13.))*em*ig*in_*.85;
            #ifdef NEP
            if(!${lite}&&s3<.75){vec2 g=vM+d.xy/d.z*.04;vec2 l=min(vec2(abs(fract((g.x-R.x)/.17)-.5)*.17,abs(fract((g.y-R.y)/.42)-.5)*.42),1.);float b=1.-smoothstep(.007,.007+max(aa.x,aa.y)*1.4,min(l.x,l.y));b*=1.-flat_;vec3 bc=s3<.4?vec3(.06,.06,.065):vec3(.42,.42,.4);ic=mix(ic,bc,b);emc*=1.-b;refl*=1.-b;ig*=1.-b;}
            #endif
          }
          ic=mix(rc,ic,bk);ig*=bk;emc*=bk;refl*=bk;col=mix(col,ic,in_);gGl=ig*in_;gSun*=mix(1.,lit,in_);slope*=1.-in_;gRo=mix(gRo,mix(.55,.06,ig),in_);}}
      // a downpipe near one corner
      #ifdef NEP
      if(s2<.35&&vFc>1.5&&kind<.5){float a=(x-.34)/.05;float k=smoothstep(1.+aa.x*20.,1.-aa.x*20.,abs(a));col=mix(col,vec3(.36,.35,.33)*(1.-.35*a*a),k*fine);gN.x+=k*a*.8*fine;}
      #else
      if(!chalet&&vFc>1.5&&y<H){float a=(x-(vFc>2.5?W-.17:.17))/.05,k=smoothstep(1.+aa.x*20.,1.-aa.x*20.,abs(a));float d=smoothstep(1.4,.8,abs((x+sh.x*.07-(vFc>2.5?W-.17:.17))/.05))*(1.-k);gSun*=1.-d*.8*fine;col=mix(col,mix(vec3(.105,.06,.04),vec3(.17,.18,.175),step(.6,s4))*(1.-.3*a*a),k*fine);gN.x+=k*a*.9*fine;}
      #endif
      // far away a wall with windows is one mixed colour
      if(lod>.001&&!attic){float A=(front?1.:.75)*ww*wh/(bw*fh);vec3 r1=vec3(rd.xy,-abs(rd.z));float F=.1;col=mix(col,mix(wall,vec3(.1,.105,.112),A),lod);refl=mix(refl,mix(uSkH,uSkT,smoothstep(0.,.8,r1.y+.1))*F*A*.7,lod);emc=mix(emc,vec3(1.,.7,.42)*uK*A*.24,lod);gGl=mix(gGl,A*.5,lod);gSun=mix(gSun,1.,lod);gRo=mix(gRo,.75,lod);}
      gN=normalize(gN+vec3(slope,0.)*(1.-gGl));diffuseColor.rgb=col;
    }else{vec3 a=sfC(vWp.xz/3.1,5);diffuseColor.rgb=vec3(.3,.29,.27)*clamp(dot(a,vec3(.3333)),.4,1.5);}
    diffuseColor.rgb*=1.-.22*uWet;`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(gRo,gRo*.6,uWet*.6);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(vTop<.5){vec3 Tv=normalize(vTv),Bv=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),Nv=normalize(normal);normal=normalize(Tv*gN.x+Bv*gN.y-Nv*gN.z);}')
    .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=gSun;'))
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emc+refl;');};
  m.customProgramCacheKey=()=>'house1'+(nep?'n':'z')+(GFX.lite?'l':'');return m;}

/* ---------- roofs ---------- */
// clay tiles with round ends, laid in rows from the eaves up, each with its own colour, and moss where it stays damp; tin: painted corrugated sheets
export function tiled(m,row=.24,col=.21,tin=false){const prev=m.onBeforeCompile,key=m.customProgramCacheKey();m.userData.std=0;m.userData.tile=[row,col,tin];m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);sh.uniforms.uSnR=SEASON.snow;Object.assign(sh.uniforms,SURF);
    sh.vertexShader='varying vec3 vTL,vTW;flat varying float vTS;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vTL=position;vTS=0.;{vec4 q=vec4(position,1.);
      #ifdef USE_INSTANCING
      vTL*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vTS=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);q=instanceMatrix*q;
      #endif
      vTW=(modelMatrix*q).xyz;}`);
    sh.fragmentShader='varying vec3 vTL,vTW;flat varying float vTS;uniform float uSnR;\n'+SURF_GLSL+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 tn=normalize((vec4(normal,0.)*viewMatrix).xyz);if(tn.y>.12&&tn.y<.985){float sl=max(.2,length(tn.xz));vec3 T=normalize(vec3(tn.z,0.,-tn.x)),U=cross(tn,T);if(U.y<0.)U=-U;float al=dot(vTW,T),up=vTL.y/sl,big=texture(uSC,vec3(vTW.xz*.05+vTS,1.)).g/uSM[1].g,mid=texture(uSC,vec3(vec2(al,up)*.21+vTS,1.)).r/uSM[1].r;float a=0.,b=0.;
      ${tin?`float w=al/.19,am=1.-smoothstep(.2,.7,fwidth(w));a=-cos(w*6.2832)*.75*am;float sheet=floor(al/.86),sr=fract(sin(sheet*12.9+vTS*40.+floor(up/2.2)*3.1)*4375.8),rust=smoothstep(.95,1.4,mid*.6+big*.55+.35*smoothstep(.5,.0,up)+(sr-.5)*.5);
      diffuseColor.rgb*=(.82+.3*sr)*(1.-.2*am*(.5+.5*sin(w*6.2832)));diffuseColor.rgb*=1.-.45*smoothstep(.02+fwidth(al),.0,abs(fract(al/.86)-.02)*.86)*am;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.075,.035)*(.6+.6*mid),rust*.85);roughnessFactor=mix(roughnessFactor,.95,rust);`
      :`float rw=up/${row.toFixed(3)},cc=al/${col.toFixed(3)},fw=max(fwidth(rw),fwidth(cc)),am=1.-smoothstep(.3,.95,fw);float k=floor(rw),fy=rw-k,fx=fract(cc+mod(k,2.)*.5),e=.36*(1.-sqrt(max(0.,1.-pow(abs(fx*2.-1.),2.)*.97))),under=step(fy,e);
      float sd=1.;if(under>.5){sd=.42+.58*smoothstep(0.,.3,e-fy);k-=1.;fy+=1.;fx=fract(cc+mod(k,2.)*.5);}else sd=1.+.16*smoothstep(.1,.0,fy-e);float id=floor(cc+mod(k,2.)*.5),th=fract(sin(dot(vec2(k,id),vec2(12.9,78.2))+vTS*40.)*43758.5),t2=fract(th*57.3);
      vec3 tc=diffuseColor.rgb*mix(vec3(1.),(.7+.62*th)*mix(vec3(1.),vec3(1.12,.94,.8),t2)*mix(1.,.5,step(.94,t2))*sd*(1.-.4*smoothstep(.09,.0,min(fx,1.-fx))*(1.-under)),am);
      float moss=smoothstep(1.02,1.5,big*.75+mid*.42+.12*smoothstep(1.5,0.,up)-tn.z*.12);tc=mix(tc*(.72+.3*big),vec3(.085,.085,.035)*(.7+.6*th),moss*.62);tc=mix(tc,vec3(.3,.29,.2),smoothstep(1.35,1.6,mid)*.35);diffuseColor.rgb=tc;
      a=((fx-.5)*.5+(t2-.5)*.16)*am;b=-(.16+.2*smoothstep(.14,.0,fy-e)*(1.-under))*am;`}
      normal=normalize(normal+(viewMatrix*vec4(T*a+U*b,0.)).xyz*(1.-.75*uSnR));}
      else if(tn.y<=.12)diffuseColor.rgb=mix(tn.y<-.1?vec3(.42,.3,.2):vec3(.2,.14,.09),diffuseColor.rgb*.6,${tin?'.6':'.2'});}`);};m.customProgramCacheKey=()=>key+'|tile3'+row+col+(tin?'t':'');return m;}
const geo=T=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.flat(2),3));g.computeVertexNormals();return g;},quad=(a,b,c,d)=>[a,b,c,a,c,d];
// hip roof on a 2×2 base, height 1: scale gives half the width, the height, half the depth. r: half the length of the ridge, along z
export const hipGeo=(r=.2)=>{const y=-.5,e=-.56,A=[-1,y,-1],B=[1,y,-1],D=[1,y,1],E=[-1,y,1],a=[-1,e,-1],b=[1,e,-1],d=[1,e,1],f=[-1,e,1],P=[0,.5,-r],Q=[0,.5,r];return geo([...quad(D,B,P,Q),...quad(A,E,Q,P),E,D,Q,B,A,P,...quad(f,d,D,E),...quad(d,b,B,D),...quad(b,a,A,B),...quad(a,f,E,A),...quad(a,b,d,f)].map(v=>v));};
export function hipRoof(w,h,d){const L=Math.max(w,d),g=hipGeo(Math.max(.02,1-Math.min(w,d)/L));if(w>d)g.rotateY(Math.PI/2);g.scale(w/2,h,d/2);return g;}
// two slopes with a thickness; 1×1 on the ground, ridge along z, height 1
export const gableRoof=(t=.085)=>{const L=(z,k)=>[[-.5,-k,z],[0,1-k,z],[.5,-k,z]],[a,b,c]=L(.5,0),[d,e,f]=L(-.5,0),[g,h,i]=L(.5,t),[j,k,l]=L(-.5,t);return geo([...quad(a,b,e,d),...quad(b,c,f,e),...quad(g,j,k,h),...quad(h,k,l,i),...quad(a,g,h,b),...quad(b,h,i,c),...quad(e,k,j,d),...quad(f,l,k,e),...quad(d,j,g,a),...quad(c,i,l,f)]);};
// the wall under it: as wide as the house while the roof reaches out by ov
const gableWall=(ov,t=.05)=>{const s=1-1/ov-t,p=z=>[[-.5,0,z],[.5,0,z],[.5,s,z],[0,1-t,z],[-.5,s,z]],[a,b,c,d,e]=p(.5),[f,g,h,i,j]=p(-.5);return geo([a,b,c,a,c,d,a,d,e,g,f,j,g,j,i,g,i,h,...quad(b,g,h,c),...quad(f,a,e,j)]);};

/* ---------- houses ---------- */
// list items: {x,z,w,d,h,ry,body,roof,type:'hip'|'gable'|'flat'|'chalet',tank,top,trim}
export function houses(scene,map,list,night,col){const Z=map.id==='zurich',nep=!Z&&(map.id==='pokhara'||list.some(o=>o.type==='flat')),lite=GFX.lite;
  const bodies=[],gw=[],cw=[],hips=[],gables=[],slabs=[],para=[],tanks=[],plinths=[],balc=[],ridge=[],pipe=[];
  for(const o of list){const y=map.height(o.x,o.z),t=o.type||'hip',cs=Math.cos(o.ry),sn=Math.sin(o.ry),[nf,fh]=floors(o.h),seed=Math.abs(Math.sin(o.x*3.7+o.z*1.3))*90,kind=nep?0:t==='chalet'?2:Z&&Math.hypot(o.x+5,o.z+50)<150?0:1,S=q=>[kind+nf*10,fh,q,seed],F=[0,Math.floor(o.w/2.5+.35)<2?-o.w*.2:0,.5,3];
    const at=(lx,yy,lz)=>({x:o.x+cs*lx+sn*lz,y:y+yy,z:o.z-sn*lx+cs*lz,ry:o.ry});o.parts=[];const wall=(l,q)=>{l.push(q);o.parts.push([l,l.length-1]);};
    wall(bodies,{x:o.x,y:y+o.h/2-.6,z:o.z,sx:o.w,sy:o.h+1.2,sz:o.d,ry:o.ry,c:o.body,S:S(o.h/2-.6),F});
    if(t==='flat'){const tr=o.trim||'#bdb6aa';slabs.push({x:o.x,y:y+o.h-.13,z:o.z,sx:o.w*1.06,sy:.26,sz:o.d*1.06,ry:o.ry,c:tr});if(!lite)para.push({x:o.x,y:y+o.h,z:o.z,sx:o.w*1.04,sy:.42,sz:o.d*1.04,ry:o.ry,c:seed%1<.5?o.body:tr});
      if(o.top){const tw=o.w*.5,td=o.d*.5,ox=o.w*.2;bodies.push({...at(ox,o.h+1.1,0),sx:tw,sy:2.6,sz:td,c:o.body,S:[1+10,2.35,1.1,seed+3],F:[-1,0,0,0]});slabs.push({...at(ox,o.h+2.45,0),sx:tw*1.14,sy:.18,sz:td*1.14,c:tr});}
      if(o.tank)tanks.push({...at(-o.w*.22,o.h+.05,o.d*.18),s:1,c:o.tank});}
    else if(t==='gable'||t==='chalet'){const ch=t==='chalet',ov=ch?1.32:1.1,rh=ch?o.w*.36:o.w*.62,L=o.d*(ch?1.22:1.06);
      gables.push({x:o.x,y:y+o.h-.02,z:o.z,sx:o.w*ov,sy:rh,sz:L,ry:o.ry,c:o.roof});wall(ch?cw:gw,{x:o.x,y:y+o.h-.02,z:o.z,sx:o.w,sy:rh,sz:o.d,ry:o.ry,c:o.body,S:S(o.h-.02),F});
      if(!lite){ridge.push({x:o.x,y:y+o.h+rh-.03,z:o.z,sx:1,sy:1,sz:L+.02,ry:o.ry,c:o.roof});if(Z)for(const s of [-1,1])pipe.push({...at(s*(o.w*ov/2+.03),o.h-.06,0),sx:1,sy:1,sz:L,c:'#6f5a4c'});}
      if(ch){plinths.push({x:o.x,y:y+.3,z:o.z,sx:o.w*1.02,sy:2.2,sz:o.d*1.02,ry:o.ry,c:'#c9c1b2'});balc.push({x:o.x+sn*o.d*.52,y:y+o.h*.62,z:o.z+cs*o.d*.52,sx:o.w*.94,sy:.95,sz:.95,ry:o.ry,c:'#6b4a35'});}}
    else{const rh=o.w*.5;hips.push({x:o.x,y:y+o.h-.1+rh/2,z:o.z,sx:o.w*.56,sy:rh,sz:o.d*.56,ry:o.ry,c:o.roof});if(Z&&!lite)for(const s of [-1,1])pipe.push({...at(s*o.w*.565,o.h-.13,0),sx:1,sy:1,sz:o.d*1.12,c:'#6f5a4c'});}
    col&&col.push([o.x,o.z,Math.max(o.w,o.d)*.62]);}
  (map.houses??=[]).push(...list);
  const box=()=>new THREE.BoxGeometry(1,1,1),wm=wallMat(nep),walls=(g,l)=>{if(!l.length)return;const a=new Float32Array(l.length*4),f=new Float32Array(l.length*4);l.forEach((q,i)=>{a.set(q.S,i*4);f.set(q.F,i*4);});g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));l.at=new THREE.InstancedBufferAttribute(f,4);g.setAttribute('aF',l.at);scene.add(inst(g,wm,l));};
  walls(box(),bodies);walls(gableWall(1.1),gw);walls(gableWall(1.32),cw);const put=(g,m,l,sh=true)=>{if(l.length)scene.add(inst(g,m,l,sh));},rm=()=>nep?tiled(std('#ffffff',{roughness:.5,metalness:.2,surf:-1}),0,0,true):tiled(std('#ffffff',{grain:.5,bump:.4,span:3.1}));
  put(hipGeo(),rm(),hips);put(gableRoof(),rm(),gables);
  put(box(),std('#ffffff',{surf:LAYER.concrete,span:3.1,grain:.9}),slabs);
  // a low wall round the roof
  put(mergeSoft([[0,.5,1,.05],[0,-.5,1,.05],[.5,0,.05,1],[-.5,0,.05,1]].map(([x,z,w,d])=>new THREE.BoxGeometry(w,1,d).translate(x*.95,.5,z*.95))),std('#ffffff',{span:2.2}),para,false);
  put(box(),std('#ffffff',{surf:LAYER.stone,span:1.7,grain:.9}),plinths);
  put(balcony(),std('#ffffff',{surf:LAYER.planks,span:.9,grain:.9,bump:1.2}),balc);
  put(new THREE.CylinderGeometry(.1,.1,1,6,1,false).rotateX(Math.PI/2),std('#ffffff',{flatShading:false}),ridge,false);put(new THREE.CylinderGeometry(.075,.075,1,7,1,false,Math.PI*.5,Math.PI).rotateX(Math.PI/2),std('#ffffff',{roughness:.5,metalness:.3,surf:-1,flatShading:false,side:THREE.DoubleSide}),pipe,false);
  put(tank(lite),std('#ffffff',{roughness:.5,flatShading:false,surf:-1}),tanks);
  night.push(k=>{NIGHT.value=k;});
}
// tells the walls where the front of a house is, so that no window sits behind its door
export function frontage(o,side,u,half,kind){for(const [l,i] of o.parts||[]){if(!l.at)continue;l.at.setXYZW(i,side,u,half,kind);l.at.needsUpdate=true;}}
function balcony(){const P=[],B=(w,h,d,x,y,z)=>P.push(new THREE.BoxGeometry(w,h,d).translate(x,y,z));B(1,.12,1,0,-.44,.1);B(1,.1,.1,0,.42,.55);B(1,.07,.07,0,-.26,.55);const n=GFX.lite?9:17;for(let i=0;i<n;i++)B(.72/n,.66,.04,-.5+(i+.5)/n,.07,.55);for(const s of [-1,1]){B(.02,.1,1,s*.49,.42,.1);for(let i=0;i<4;i++)B(.012,.66,.14,s*.49,.07,-.3+i*.24);}return mergeSoft(P);}
// a black water tank with ribs and a lid
function tank(lite){if(lite)return new THREE.LatheGeometry([[.6,0],[.62,1.02],[.24,1.24],[.24,1.33],[0,1.34]].map(p=>new THREE.Vector2(...p)),8);return new THREE.LatheGeometry([[0,0],[.58,0],[.6,.05],[.6,.3],[.63,.33],[.63,.4],[.6,.43],[.6,.68],[.63,.71],[.63,.78],[.6,.81],[.6,1.02],[.5,1.16],[.24,1.24],[.24,1.33],[0,1.34]].map(p=>new THREE.Vector2(...p)),18);}
/* ---------- shop windows ---------- */
// instanced boxes, turned with their front to +z: behind the glass a room with shelves full of goods, lit after dark
export function shopGlass(night){const lite=GFX.lite,m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.07,metalness:0,envMapIntensity:1.1}),k={value:0};m.userData.std=0;night.push(q=>{k.value=q;});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uK:k,uSkT:SKY.top,uSkH:SKY.hor});s.vertexShader='varying vec3 vRd;varying vec2 vP;flat varying vec3 vSz;flat varying float vSd,vFr;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));mat3 rm=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vRd=(w.xyz-cameraPosition)*rm;vP=(position.xy+.5)*sc.xy;vSz=sc;vSd=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);vFr=step(.5,normal.z);}`);
    s.fragmentShader='varying vec3 vRd;varying vec2 vP;flat varying vec3 vSz;flat varying float vSd,vFr;uniform float uK;uniform vec3 uSkT,uSkH;\n'+FRAG+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 emc=vec3(0.),rf=vec3(0.);diffuseColor.rgb=vec3(.05);if(vFr>.5){vec3 rd=normalize(vRd),d=vec3(rd.xy,max(.03,-rd.z));vec3 rm=vec3(.09,.08,.07);${lite?'rm*=.6+hh(floor(vP*vec2(6.,3.))+vSd*60.);':`vec3 b=vec3(vSz.x+.8,vSz.y+.9,2.6),p=vec3(vP+vec2(.4,.7),0.);vec3 t=vec3(((d.x>0.?b.x:0.)-p.x)/d.x,((d.y>0.?b.y:0.)-p.y)/d.y,b.z/d.z);float m_=min(t.x,min(t.y,t.z));vec3 q=p+d*m_;vec2 w=m_==t.z?q.xy:vec2(q.z,q.y);
        if(m_==t.y)rm=d.y>0.?vec3(.5,.47,.42)+vec3(2.4,2.1,1.6)*smoothstep(.14,.09,length(fract(vec2(q.x/1.1,q.z/1.2))-.5)):vec3(.2,.14,.1);else{vec2 g=vec2(w.x/.17,w.y/.4),id=floor(g),f=fract(g);float e=hh(id+vSd*50.),hg=.45+.42*hh(id*1.7+3.);vec3 it=mix(mix(vec3(.42,.16,.1),vec3(.14,.2,.25),step(.35,e)),mix(vec3(.5,.41,.27),vec3(.17,.25,.15),step(.8,e)),step(.6,e));rm=mix(vec3(.1,.075,.055),it*(.6+.5*fract(e*7.)),step(.08,f.x)*step(f.x,.92)*step(.07,f.y)*step(f.y,hg));rm=mix(rm,vec3(.33,.24,.16),step(f.y,.07));}
        // a few things stand right behind the pane
        {vec3 q2=p+d*(.35/d.z);vec2 g=vec2(q2.x/.34,(q2.y-.7)/.42);float e=hh(vec2(floor(g.x),4.)+vSd*70.),hg=.4+.6*hh(vec2(floor(g.x),9.)+vSd*20.);if(g.y>0.&&g.y<hg&&abs(fract(g.x)-.5)<.3*(1.-.3*g.y/hg)&&e>.3)rm=mix(vec3(.5,.36,.2),mix(vec3(.45,.13,.08),vec3(.55,.52,.44),step(.7,e)),step(.5,e))*(.75+.4*(1.-g.y));}
        rm*=.35+.4*(1.-q.z/b.z);`}
        vec3 r=reflect(rd,vec3(0.,0.,1.));float F=.05+.95*pow(1.-clamp(-rd.z,0.,1.),5.);rf=across(r,uSkH,uSkT)*F;diffuseColor.rgb=rm*(1.-F);emc=(rm*2.6+vec3(.06))*vec3(1.,.84,.62)*max(uK*1.05,.16);}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emc+rf;');};
  m.customProgramCacheKey=()=>'shop1'+(lite?'l':'');return m;}

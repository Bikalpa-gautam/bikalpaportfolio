import {lamplit} from './lamp.js?v=20';
import * as THREE from 'three';
import {C,GFX,SEASON,SKY,rbox,mergeSoft,WIND,std,LAYER} from './common.js?v=20';
import {SURF,SURF_GLSL} from './surface.js?v=20';
import {palmCrown,leafMaterial,leafTint} from './foliage.js?v=20';
// Modern buildings without a single picture: the walls are worked out in the shader from the size of each block. Behind the glass
// there are rooms (a ray is followed into a small box behind every window), and after dark some of them have the lights on.
export const STYLE={plain:0,deco:1,glass:2,condo:3,shop:4,punched:5};
const U={k:{value:0},t:WIND.t};
const FRAG=`
// how much of a strip a..b, repeated once per unit, lies within the width w round x
float strp(float x,float a,float b,float w){float u=x-w*.5,v=x+w*.5;return clamp((floor(v)*(b-a)+clamp(fract(v)-a,0.,b-a)-floor(u)*(b-a)-clamp(fract(u)-a,0.,b-a))/w,0.,1.);}
float hh(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
// offices are lit floor by floor, in stretches, some of them only by what the cleaners left on. x: how bright, y: which white
vec2 office(vec2 c,float seed){float z=hh(vec2(floor((c.x+floor(hh(vec2(c.y,seed))*6.))/6.),c.y*1.3)+seed*1.7);return vec2(step(.60,z)*(.22+.78*pow(fract(z*37.),1.6)),fract(z*91.));}
// a room behind the glass, followed by its own little ray. shop: shelves full of things, lamps on all day
vec3 room(vec2 cell,vec2 p0,vec3 rd,vec2 sz,float seed,float lit,float shop,out float em){
  float dp=mix(3.6,5.5,shop);vec3 p=vec3(p0,0.),d=vec3(rd.xy,max(.02,rd.z));vec3 t=vec3(((d.x>0.?sz.x:0.)-p.x)/d.x,((d.y>0.?sz.y:0.)-p.y)/d.y,dp/d.z);float m=min(t.x,min(t.y,t.z));vec3 q=p+d*m;
  float r=hh(cell+seed);vec3 wall=mix(vec3(.55,.5,.43),vec3(.42,.46,.48),step(.55,r));wall=mix(wall,vec3(.5,.33,.27),step(.88,r));vec3 c=m==t.y?(d.y>0.?vec3(.6):vec3(.2,.14,.1)):m==t.x?wall*.8:wall;
  vec2 w=m==t.z?q.xy:vec2(q.z,q.y);
  if(shop>.5){float ty=floor(hh(vec2(seed*3.3,floor(cell.x/4.)))*5.);
    if(ty<2.){if(m!=t.y&&w.y>.25&&w.y<2.35){vec2 g=vec2(w.x/(ty<1.?.16:.34),(w.y-.25)/.42),id=floor(g),f=fract(g);float e=hh(id+seed*5.+cell*17.),hgt=.45+.45*hh(id*1.7+3.);vec3 it=mix(mix(vec3(.55,.2,.14),vec3(.14,.26,.36),step(.35,e)),mix(vec3(.62,.54,.38),vec3(.2,.34,.22),step(.8,e)),step(.6,e));if(ty>.5)it=mix(it,vec3(.6,.58,.52),.45);c=mix(vec3(.1,.08,.065),it*(.6+.5*fract(e*7.)),step(.08,f.x)*step(f.x,.94)*step(.07,f.y)*step(f.y,hgt));c=mix(c,vec3(.34,.27,.2),step(f.y,.07));}}
    else if(ty<3.){c=m==t.y?c:vec3(.62,.6,.56);if(m!=t.y){vec2 g=vec2(w.x/.11,0.);float id=floor(g.x),e=hh(vec2(id,seed*7.)),run=step(.25,hh(vec2(floor(w.x/1.7),seed)));float ln=1.62-.55-.4*hh(vec2(floor(id/5.),seed+2.));c=mix(c,mix(vec3(.07,.075,.09),mix(vec3(.5,.42,.33),vec3(.34,.12,.12),step(.8,e)),step(.45,e))*(.7+.5*fract(g.x)),run*step(ln,w.y)*step(w.y,1.62));c=mix(c,vec3(.12),step(abs(w.y-1.65),.018)*run);}}
    else if(ty<4.){if(m!=t.y){c=mix(vec3(.24,.15,.095),vec3(.3,.2,.13),step(.5,fract(w.x*3.)));c=mix(c,vec3(.13,.09,.065),step(w.y,1.08));c=mix(c,vec3(.42,.38,.33),step(abs(w.y-1.1),.03));vec2 g=vec2(w.x/.13,(w.y-1.5)/.36),id=floor(g),f=fract(g);float e=hh(id+seed);c=mix(c,mix(vec3(.12,.24,.14),vec3(.42,.26,.1),e)*1.3,step(1.5,w.y)*step(w.y,2.22)*step(.2,f.x)*step(f.x,.75)*step(f.y,.72));}}
    else if(m!=t.y){c=vec3(.68,.67,.64);vec2 g=vec2(fract(w.x/1.9)-.5,w.y-1.6);float e=hh(vec2(floor(w.x/1.9),seed));c=mix(c,mix(mix(vec3(.12,.2,.3),vec3(.62,.36,.2),e),vec3(.75,.7,.55),smoothstep(-.4,.4,g.y+sin(w.x*5.+e*9.)*.2)),step(abs(g.x),.3)*step(abs(g.y),.42));}
    if(m==t.y&&d.y>0.){vec2 g=fract(vec2(q.x/1.2,q.z/1.4))-.5;c+=vec3(3.,2.7,2.2)*smoothstep(.13,.09,length(g));}}
  else if(m==t.z){float a=step(q.y,.85+.25*r)*step(abs(q.x-sz.x*(.3+.4*r)),.75);c=mix(c,mix(vec3(.16,.14,.15),vec3(.36,.2,.14),r),a);float pic=step(abs(q.x-sz.x*.5),.4)*step(abs(q.y-1.7),.3);c=mix(c,mix(vec3(.5,.32,.22),vec3(.2,.32,.38),fract(r*7.)),pic*(1.-a));}
  em=max(lit,shop*.34)*(1.-.45*q.z/dp)*(m==t.y&&d.y>0.?1.5:1.);return c*(.2+.24*(1.-q.z/dp));}
// what a pane mirrors low down: the houses across the street
vec3 across(vec3 r,vec3 lo,vec3 hi,float n){float az=atan(r.x,r.z)*9.,c=floor(az),h=.10+.34*hh(vec2(c,3.+n)),el=r.y/max(.05,length(r.xz));vec3 sk=mix(lo,hi,smoothstep(0.,.8,r.y));float b=smoothstep(h+.02,h-.02,el);vec2 g=fract(vec2(az*7.,el*34.));vec3 w=mix(vec3(.17,.16,.15),vec3(.1,.11,.13),hh(vec2(c,9.)))*(.6+.7*step(.3,g.x)*step(.35,g.y));return mix(sk,w*(.35+dot(hi,vec3(.7))),b);}
`;
export function cityMat(round=0){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,metalness:0,envMapIntensity:1});
  m.onBeforeCompile=s=>{lamplit(s);Object.assign(s.uniforms,SURF,{uK:U.k,uT:U.t,uWet:SEASON.wet,uSkT:SKY.top,uSkH:SKY.hor,uSun:SKY.sun});
    s.vertexShader=`attribute vec4 aS;uniform vec3 uSun;flat varying vec4 vS;varying vec2 vM;varying vec3 vRd,vSn,vTv,vWp;varying float vTop;flat varying vec2 vSz;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vS=aS;vTop=step(.5,abs(normal.y));vec3 n=normal;vec3 tU;float w;
      ${round?`w=${round===2?'2.*(sc.x+sc.z)*.93':'1.5708*(sc.x+sc.z)'};vM=vec2(uv.x*w,uv.y*sc.y);tU=normalize(vec3(n.z,0.,-n.x));`:`float ax=step(.5,abs(n.x));w=ax>.5?sc.z:sc.x;tU=ax>.5?vec3(0.,0.,-sign(n.x)):vec3(sign(n.z),0.,0.);vM=vec2((dot(position,tU)+.5)*w,(position.y+.5)*sc.y);`}
      vSz=vec2(w,sc.y);mat3 rm=mat3(instanceMatrix[0].xyz/sc.x,instanceMatrix[1].xyz/sc.y,instanceMatrix[2].xyz/sc.z);vec4 wp0=modelMatrix*instanceMatrix*vec4(position,1.);vWp=wp0.xyz;vec3 v=normalize(wp0.xyz-cameraPosition)*rm;vRd=vec3(dot(v,tU),v.y,-dot(v,n))*distance(wp0.xyz,cameraPosition);vec3 sl=uSun*rm;vSn=vec3(dot(sl,tU),sl.y,-dot(sl,n));vTv=(viewMatrix*vec4(rm*tU,0.)).xyz;}`);
    s.fragmentShader=`flat varying vec4 vS;varying vec2 vM;varying vec3 vRd,vSn,vTv,vWp;varying float vTop;flat varying vec2 vSz;uniform float uK,uT,uWet;uniform vec3 uSkT,uSkH;float gSun=1.,gGl=0.,gRo=.88,gMe=0.;vec3 gN=vec3(0.,0.,-1.);\n`+SURF_GLSL+FRAG+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 emc=vec3(0.),refl=vec3(0.);float sty=floor(vS.x+.5),seed=vS.w,gm=clamp((vS.x-sty)*2.5,0.,1.);vec3 base=diffuseColor.rgb;float dist=length(vRd),near=1.-smoothstep(${GFX.lite?'30.,110.':'90.,420.'},dist);
      if(vTop<.5){vec3 rd=vRd/dist;
        // what the wall is made of
        float pk=fract(seed*.731+.13);int mat=sty<.5?5:sty>4.5?(pk<.52?3:pk<.74?4:2):sty>2.5&&sty<3.5?(pk<.35?5:2):sty>1.5&&sty<2.5?5:2;float sp=mat==3?1.7:mat==4?2.3:mat==5?2.6:2.8;
        vec2 wq=vM/sp;vec3 wn=vec3(0.,0.,.9);vec3 wall=base;if(near>.01){vec3 a=mat==3||mat==4?sfA(wq,mat):sfC(wq,mat);wn=sfN(wq,mat);
          if(mat==3)wall=mix(a*vec3(.92,.96,1.),a*base*1.6,.45)*(.8+.5*pk);else if(mat==4)wall=mix(a*1.05,a*base*2.2,.4);else{a=mix(vec3(dot(a,vec3(.3333))),a,.3);wall=base*mix(vec3(1.),clamp(a,.45,1.45),.62*near);}}
          else if(mat==3)wall=mix(vec3(.18,.09,.052),vec3(.19,.09,.05)*base*1.6,.45)*(.8+.5*pk);else if(mat==4)wall=mix(vec3(.33,.28,.23),vec3(.33,.28,.23)*base*2.2,.4);
        // years of weather: darker at the foot and under ledges, streaks where water runs
        float big=texture(uSC,vec3(vM*vec2(.031,.012)+seed,1.)).g/uSM[1].g,st=texture(uSC,vec3(vM*vec2(.21,.017)+seed*.7,1.)).g/uSM[1].g;wall*=mix(1.,.84+.16*clamp(big,.4,1.6),.2+.8*gm);wall*=mix(1.,clamp(st,.55,1.12),(.03+.42*gm)*near);wall*=mix(.93-.4*gm,1.,smoothstep(.0,1.1+1.2*gm,vM.y+.4*big));
        // only where nobody has painted for years: plaster fallen off the bricks, green damp, pictures sprayed on the wall
        vec4 tag=vec4(0.);if(gm>.5&&near>.02){float hl=texture(uSC,vec3(vM*.083+seed*1.7,1.)).r/uSM[1].r+.35*(big-1.)+.25*smoothstep(2.,.0,vM.y);if(mat!=3){float k=smoothstep(1.24,1.27,hl);wall=mix(wall,sfA(vM/1.7,3)*vec3(.95,.85,.8),k);wall*=1.-.45*smoothstep(1.17,1.24,hl)*(1.-k);wn=mix(wn,sfN(vM/1.7,3),k);}
          wall=mix(wall,vec3(.055,.07,.04),.55*smoothstep(1.3,.0,vM.y+.8*(1.-big))*smoothstep(.7,1.2,st));
          if(vM.y>.35&&vM.y<2.7&&sty>.5){float w_=3.4,ci=floor(vM.x/w_),e0=hh(vec2(ci,seed+4.)),e1=fract(e0*17.3),e2=fract(e0*91.7);if(e0<.62){vec2 p=vec2((fract(vM.x/w_)-.5)*w_,vM.y-1.45);p+=.10*vec2(sin(p.y*5.+e1*9.),sin(p.x*4.+e2*9.));float d=1e3;for(int i=0;i<4;i++){float f=float(i),r=.34+.12*fract(e1*7.+f*.37);d=min(d,length((p-vec2(-1.05+f*.7,.14*sin(f*2.1+e2*20.)))*vec2(1.,.72+.3*fract(e2*5.+f*.61)))-r);}
            vec3 A_=.55+.45*cos(6.2832*(e1+vec3(0.,.33,.67))),B_=.55+.45*cos(6.2832*(e2+vec3(0.,.33,.67)));float a_=fwidth(d)+.01,wear=smoothstep(.55,.9,st);vec3 g_=mix(A_,B_,clamp(p.y+.5,0.,1.))*.55;g_=mix(g_,vec3(.8),smoothstep(.05,.0,abs(d+.14))*step(.0,p.y)*.7);tag=vec4(mix(g_,vec3(.03),1.-smoothstep(.055-a_,.055+a_,abs(d))),(1.-smoothstep(.05-a_,.05+a_,d))*wear*near);wall=mix(wall,tag.rgb,tag.a);}}}
        vec2 slope=wn.xy*near*(mat==2?.55:mat==5?.7:1.1);gRo=mix(.9,.5+.5*wn.z,near);vec3 col=wall;if(sty>1.5&&sty<2.5)col=wall*.22+.035;vec2 sh2=normalize(vSn.xz+1e-4);float lwS=1.-smoothstep(.04,.42,abs(vSn.y));
        if(sty>.5){float fh=vS.y,bw=vS.z;float nx=max(1.,floor(vSz.x/bw+.4)),ny=max(1.,floor(vSz.y/fh+.4));bw=vSz.x/nx;fh=vSz.y/ny;vec2 cs=vec2(bw,fh),g=vM/cs,c=floor(g),f=fract(g),pm=f*cs;float px=max(fwidth(g.x),fwidth(g.y)),flat_=smoothstep(.05,.18,px);float r=hh(c+seed*3.1),r2=fract(r*17.31);
          vec4 b=sty<1.5?vec4(-.01,.27,1.01,.84):sty<2.5?vec4(.02,.02,.98,.985):sty<3.5?vec4(.05,.03,.95,.86):sty<4.5?vec4(.04,.115,.96,.77):vec4(.24,.24,.76,.8);float dp=sty<1.5?.2:sty<2.5?.0:sty<3.5?.3:sty<4.5?.42:.2;
          bool solid_=sty<1.5&&(vM.x<1.1||vSz.x-vM.x<1.1);if(solid_)b=vec4(2.);vec4 R=b*cs.xyxy;vec2 aa=fwidth(vM)*.7;
          // fascia, plinth, joints between floors
          if(sty<1.5){float e=abs(pm.y-R.y+.12);col=mix(col,col*1.12,smoothstep(.1,.08,e));col*=1.-.4*smoothstep(.045,.0,abs(pm.y-R.y+.27))*(1.-flat_);}
          if(sty>2.5&&sty<3.5||sty>4.5)col*=1.-.22*smoothstep(.02,.0,min(pm.y,fh-pm.y))*(1.-flat_);
          if(sty>3.5&&sty<4.5){vec3 fa=mix(vec3(.07,.1,.12),mix(vec3(.24,.06,.05),mix(vec3(.05,.13,.1),vec3(.3,.27,.21),step(.5,fract(seed*5.7))),step(.33,fract(seed*3.3))),step(.25,fract(seed*7.9)));fa=mix(fa,base*.8,step(.8,fract(seed*2.3)));float up=smoothstep(.785,.79,f.y);col=mix(col*.9,fa*(.8+.3*big),up*step(f.y,.975));col*=1.-.55*smoothstep(.05,.0,abs(f.y-.785)*fh)*(1.-flat_);col=mix(col,col*.62,step(f.y,.1));gRo=mix(gRo,.55,up);}
          float in_=smoothstep(R.x-aa.x,R.x+aa.x,pm.x)*smoothstep(R.z+aa.x,R.z-aa.x,pm.x)*smoothstep(R.y-aa.y,R.y+aa.y,pm.y)*smoothstep(R.w+aa.y,R.w-aa.y,pm.y);
          // in the old quarter most shops have been shut for good
          if(gm>.5&&sty>3.5&&sty<4.5&&r<.72){float v=fract(vM.y/.085),am=1.-smoothstep(.2,.7,fwidth(vM.y/.085));vec3 sc_=mix(vec3(.20,.21,.215),vec3(.13,.17,.20),step(.5,r2))*(1.-.35*am*step(.72,v));sc_=mix(sc_,vec3(.17,.075,.035),smoothstep(1.05,1.4,big*.6+st*.5));sc_=mix(sc_,tag.rgb,tag.a);col=mix(col,sc_,in_);slope=mix(slope,vec2(0.,cos(v*6.2832)*.4*am),in_);in_=0.;}
          vec3 S=vSn;float sz=max(-S.z,.02);
          // the sill catches light, and throws a shadow
          if(sty>4.5||sty>2.5&&sty<3.5){vec2 q=vec2(max(max(R.x-.07-pm.x,pm.x-R.z-.07),0.),pm.y-R.y);float sl=(1.-smoothstep(.0,aa.x*1.5,q.x))*smoothstep(-.11-aa.y,-.11+aa.y,q.y)*smoothstep(aa.y,-aa.y,q.y);vec3 sc=mix(vec3(.42,.4,.36),wall*1.1,step(.6,pk));col=mix(col,sc,sl*(1.-flat_*.5));if(S.z<0.){float dr=.09*S.y/sz;float sh=(1.-smoothstep(.0,.05,max(max(R.x-.07-pm.x-0.,pm.x-R.z-.07),0.)))*smoothstep(-.11-dr-.03,-.11-dr+.01,q.y)*(1.-smoothstep(-.115,-.105,q.y));gSun*=1.-sh*.85*(1.-flat_);}col*=1.-.2*smoothstep(.35,.0,-q.y-.11)*step(q.y,-.11)*(1.-smoothstep(0.,.2,q.x))*(1.-flat_);}
          if(in_>.004){float dd=dp*(1.-flat_);vec3 d=vec3(rd.xy,max(rd.z,.03));vec2 q=pm+d.xy/d.z*dd;float side=0.,tz=dd;vec3 nn=vec3(0.,0.,-1.);
            if(q.x<R.x||q.x>R.z||q.y<R.y||q.y>R.w){float tx=((d.x>0.?R.z:R.x)-pm.x)/d.x,ty=((d.y>0.?R.w:R.y)-pm.y)/d.y,t=max(min(tx,ty),0.);side=1.;tz=clamp(t*d.z,0.,dd);q=pm+d.xy*t;nn=tx<ty?vec3(-sign(d.x),0.,0.):vec3(0.,-sign(d.y),0.);}
            // does the sun reach this point in the opening?
            float shd=1.;if(S.z<0.){vec2 o=q+S.xy/sz*tz;vec2 so=vec2(.012+tz*.05);shd=smoothstep(R.x-so.x,R.x+so.x,o.x)*smoothstep(R.z+so.x,R.z-so.x,o.x)*smoothstep(R.y-so.y,R.y+so.y,o.y)*smoothstep(R.w+so.y,R.w-so.y,o.y);shd=mix(shd,.72,flat_);}
            vec3 ic;float ig=0.;
            if(side>.5){ic=wall*.92*(.55+.45*(1.-clamp(tz/max(dd,.001),0.,1.)));gN=mix(gN,nn,in_);}
            else{vec2 wf=(q-R.xy)/(R.zw-R.xy),ws=R.zw-R.xy;float dark=step(.45,fract(seed*4.7));vec3 frc=sty>3.5&&sty<4.5?mix(vec3(.05),vec3(.3,.27,.22),step(.7,fract(seed*9.1))):sty>1.5&&sty<2.5?vec3(.085,.09,.095):mix(vec3(.5,.49,.45),vec3(.055,.06,.065),dark);
              vec2 ed=min(q-R.xy,R.zw-q);float fw=sty<2.5&&sty>1.5?.035:.065,fr=1.-smoothstep(fw-aa.x,fw+aa.x,min(ed.x,ed.y));
              float mu=0.;if(sty<1.5){float a=abs(fract(wf.x*2.)-.5)*ws.x*.5;mu=1.-smoothstep(.03,.03+aa.x*2.,ws.x*.25-a);mu=max(mu,1.-smoothstep(.025,.025+aa.y*2.,abs(wf.y-.72)*ws.y));}else if(sty<2.5)mu=(1.-smoothstep(.02,.02+aa.y*2.,abs(pm.y-fh*.27)))*.9;else if(sty<3.5){float a=abs(wf.x-.5)*ws.x;mu=1.-smoothstep(.035,.035+aa.x*2.,a);}else if(sty<4.5){float a=min(abs(wf.x-.34),abs(wf.x-.67))*ws.x;mu=1.-smoothstep(.03,.03+aa.x*2.,a);mu=max(mu,1.-smoothstep(.03,.03+aa.y*2.,abs(wf.y-.8)*ws.y));}else{mu=1.-smoothstep(.022,.022+aa.x*2.,abs(wf.x-.5)*ws.x);mu=max(mu,1.-smoothstep(.022,.022+aa.y*2.,min(abs(wf.y-.33),abs(wf.y-.66))*ws.y));}
              float lam=mix(max(fr,mu),.16,flat_);float shop=step(3.5,sty)*step(sty,4.5),lit=step(shop>.5?.12:.5,r)*uK,em=0.,hue=fract(r*13.);if(sty>1.5&&sty<2.5){vec2 of=office(c,seed);lit=of.x*step(.1,r)*uK;hue=of.y;}
              vec3 rm;${GFX.lite?'rm=mix(vec3(.05,.055,.06),vec3(.1,.085,.07),r)*(.6+.4*wf.y);em=lit;if(shop>.5){em=max(lit,.3);if(near>.02){float e2;vec3 k=room(c,q-R.xy,rd,ws,seed,lit,shop,e2);rm=mix(rm,k,near);em=mix(em,e2,near);}}':'rm=near>.02?room(c,q-R.xy,rd,ws,seed,lit,shop,em):vec3(.06,.06,.065);if(near<=.02)em=lit;rm=mix(vec3(.06,.06,.065),rm,near);'}
              // blinds and curtains, each household its own
              if(shop<.5&&!(sty>1.5&&sty<2.5)){float bl=step(.42,r2)*(.15+.75*fract(r*31.7)),y=1.-wf.y,cu=step(.6,fract(r*53.1));float sl=.78+.22*sin(q.y*95.)*(1.-flat_);vec3 bc=mix(vec3(.5,.48,.43),vec3(.33,.31,.29),fract(r*7.7));if(y<bl&&cu<.5){rm=bc*sl*.62;em*=.55;}else if(cu>.5){float w=.12+.16*r2,x=min(wf.x,1.-wf.x);if(x<w){float fo=.7+.3*sin(q.x*42.+r*9.);rm=bc*fo*.6;em*=.6;}}}
              // the pane: mirrors sky and the other side of the street, more so at a flat angle; no two panes hang quite alike
              vec3 pn=normalize(vec3((hh(c+7.)-.5)*.022,(hh(c+11.)-.5)*.022,-1.));if(sty>1.5&&sty<2.5)pn.xy*=1.8;vec3 rr=reflect(rd,pn);float gt=sty>1.5&&sty<2.5?1.:0.,F=.045+.955*pow(1.-clamp(dot(-rd,pn),0.,1.),5.);F=mix(F,.3+.7*F,gt);
              float azr=dot(normalize(rr.xz+1e-4),sh2);vec3 hzr=uSkH*mix(vec3(1.),mix(vec3(.24,.28,.44),vec3(1.05,1.,.95),pow(clamp(.5+.5*azr,0.,1.),1.6)),lwS);vec3 mir=across(rr*vec3(1.,1.,-1.),hzr,uSkT,seed);vec3 tint=mix(vec3(1.),clamp(base*2.2+.12,0.,1.15),gt*.75);refl=mir*F*tint*(1.-lam)*in_*mix(1.,.82,flat_);
              float gl=1.-lam;ic=mix(rm*mix(vec3(.82,.87,.85),base*.55,gt)*(1.-F),frc,lam);ig=gl;emc=(rm*2.4+vec3(.10))*mix(mix(vec3(1.,.66,.36),vec3(1.,.86,.68),hue),vec3(1.,.87,.7),shop)*em*gl*in_*(shop>.5?.42:.5);if(shop<.5)emc=mix(emc,emc*vec3(.6,.8,1.25),step(.93,fract(r*17.)));slope*=1.-in_;}
            col=mix(col,ic,in_);gGl=ig*in_;gSun*=mix(1.,shd,in_);slope*=1.-in_*.7;gRo=mix(gRo,mix(.5,.06,ig),in_);}
          // light from the shops falls on the pavement and on the wall around
          emc+=wall*vec3(1.,.72,.45)*uK*.05*smoothstep(5.,0.,vM.y+0.)*step(3.5,sty)*step(sty,4.5)*(1.-gGl);
        }
        // from far away: floors and bays as lines of the right average width, and a mirrored skyline that slides over the glass
        if(vS.x>.5){vec4 b=sty<1.5?vec4(0.,.27,1.,.84):sty<2.5?vec4(.03,.06,.97,.985):sty<3.5?vec4(.05,.03,.95,.86):sty<4.5?vec4(.04,.115,.96,.77):vec4(.24,.24,.76,.8);float bw=vSz.x/max(1.,floor(vSz.x/vS.z+.4)),fh=vSz.y/max(1.,floor(vSz.y/vS.y+.4));vec2 fw=max(fwidth(vM)/vec2(bw,fh),vec2(1e-3));float lod=smoothstep(.13,.30,max(fw.x,fw.y));if(lod>.001){
          float gt=sty>1.5&&sty<2.5?1.:0.;vec2 g=vM/vec2(bw,fh);float A=strp(g.x,b.x,b.z,fw.x)*strp(g.y,b.y,b.w,fw.y);vec3 rd2=vRd/dist,rr=vec3(rd2.x,rd2.y,-abs(rd2.z));float F=.045+.955*pow(1.-abs(rd2.z),5.);F=mix(F+.05,.34+.66*F,gt);
          float azr=dot(normalize(rr.xz+1e-4),normalize(vSn.xz+1e-4)),lwS=1.-smoothstep(.04,.42,abs(vSn.y));vec3 hz=uSkH*mix(vec3(1.),mix(vec3(.24,.28,.44),vec3(1.05,1.,.95),pow(clamp(.5+.5*azr,0.,1.),1.6)),lwS),sk=mix(hz,uSkT,smoothstep(0.,.75,rr.y+.42*vM.y/max(vSz.y,40.)));
          float sx=vM.x/11.+rr.x*7.+seed,si=floor(sx),hb=7.+(.25+.75*gt)*52.*pow(hh(vec2(si,seed+3.)),1.7);sk=mix(sk,mix(vec3(.17,.16,.15),vec3(.09,.10,.12),hh(vec2(si,9.)))*(.35+dot(uSkT,vec3(.7))),smoothstep(3.,-3.,vM.y-hb)*.85);sk=mix(sk,hz*.32,smoothstep(-.12,-.6,rr.y)*.8);
          vec2 pc=floor(g/vec2(2.,1.));float pf=1.-smoothstep(.5,1.4,max(fw.x*.5,fw.y)),p1=hh(pc+seed*1.3);sk*=1.+(p1-.5)*.34*pf;
          vec3 wf=mix(wall,wall*.22+.035,gt),tint=mix(vec3(1.),clamp(base*2.2+.12,0.,1.15),gt*.75);col=mix(col,mix(wf,mix(vec3(.05,.053,.06),base*.10,gt),A),lod);refl=mix(refl,sk*F*tint*A,lod);
          {vec2 gg=floor(vec2(g.x/3.,g.y));float q1=hh(gg+seed),q2=hh(gg*.37+seed+5.);q1=step(.62,q1)*(.05+.17*q2);if(gt>.5){vec2 of=office(floor(g),seed);q1=of.x*.22;q2=of.y;}emc=mix(emc,mix(vec3(1.,.7,.42),vec3(.95,.9,.82),q2)*uK*A*(sty>3.5&&sty<4.5?.30:q1),lod);}gGl=mix(gGl,A*.7,lod);gSun=mix(gSun,1.,lod);gRo=mix(gRo,.6,lod);}}
        gN=normalize(gN+vec3(slope.x,slope.y,0.)*(1.-gGl));diffuseColor.rgb=clamp(col,0.,1.);refl=min(refl,vec3(3.));
      }else{vec2 q=vWp.xz;vec3 a=sfC(q/3.1,5)*.5+sfC(q.yx/7.3,1)*.5;a=vec3(dot(a,vec3(.3333)));diffuseColor.rgb=mix(base,vec3(.36,.35,.33),.62)*mix(vec3(1.),clamp(a,.4,1.6),.75);gRo=.95;}
      diffuseColor.rgb*=1.-.2*uWet;`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(gRo,gRo*.6,uWet*.6);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=0.;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(vTop<.5){vec3 Tv=normalize(vTv),Bv=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),Nv=normalize(normal);normal=normalize(Tv*gN.x+Bv*gN.y-Nv*gN.z);}')
    .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('cloudShade(geometryPosition);','cloudShade(geometryPosition)*gSun;'))
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emc+refl;');};
  m.customProgramCacheKey=()=>'city2'+round+(GFX.lite?'l':'');return m;}
export const cityNight=k=>{U.k.value=k;};
// collects blocks and turns them into a few big draws, sorted into squares so that whatever is out of view costs nothing
export class Kit{constructor(){this.L=new Map();this.B=[];}
  put(kind,o){let a=this.L.get(kind);if(!a)this.L.set(kind,a=[]);a.push(o);return o;}
  // a block of building: centre, size, turn, colour, style, floor height, bay width
  wall(x,y,z,w,h,d,ry,c,st=0,fh=3.4,bw=3,shape='box'){return this.put('wall_'+shape,{x,y:y+h/2,z,sx:w,sy:h,sz:d,ry,c,s:[st+.4*(this.grime?this.grime(x,z):0),fh,bw,Math.abs(Math.sin(x*3.7+z*1.3))*90]});}
  box(x,y,z,w,h,d,ry,c,kind='box'){if(h>=.3&&Math.min(w,d)>=.25)this.B.push([x,z,w/2,d/2,ry||0,y,y+h]);return this.put(kind,{x,y:y+h/2,z,sx:w,sy:h,sz:d,ry,c});}
  build(scene,night,size=2600){const unit={box:()=>new THREE.BoxGeometry(1,1,1),soft:()=>rbox(1,1,1,.06,2),cyl:()=>new THREE.CylinderGeometry(.5,.5,1,GFX.lite?18:36),round:()=>roundBox(),hex:()=>new THREE.CylinderGeometry(.5,.5,1,6),tube:()=>new THREE.CylinderGeometry(.5,.5,1,8),ball:()=>new THREE.SphereGeometry(.5,14,10)},mats={};const neon=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:true}),nc=new THREE.Color();
    const out=[];for(const [kind,list] of this.L){const [k,shape]=kind.split('_'),geo=unit[shape||(unit[k]?k:'box')](),W=k==='wall',Z=GROUND[k];let mat;if(Z)mat=mats[k]??=std('#ffffff',{roughness:.92,surf:LAYER[Z[0]],span:Z[1],grain:Z[2],bump:Z[3],joint:Z[4]});else if(W)mat=mats[shape]??=cityMat(shape==='box'?0:shape==='round'?2:1);else if(k==='steel'||k==='rib')mat=mats[k]??=std('#ffffff',{roughness:.55,steel:k==='rib'?2:1});else if(k==='neon')mat=neon;else if(k==='metal')mat=mats.metal??=std('#ffffff',{roughness:.3,metalness:.6,flatShading:false});else mat=mats[k==='box'?'std':'smooth']??=std('#ffffff',{flatShading:k==='box',roughness:k==='box'?.82:.6,grain:k==='box'?.6:.3,bump:k==='box'?.8:.3});
      const T=new Map(),n=W?5:6;for(const o of list){const q=Math.max(0,Math.min(n-1,Math.floor((o.x/900+.5)*n)))*n+Math.max(0,Math.min(n-1,Math.floor((o.z/1300+.5)*n)));let l=T.get(q);if(!l)T.set(q,l=[]);l.push(o);}
      for(const l of T.values()){const g=geo.clone(),m=new THREE.InstancedMesh(g,mat,l.length);if(W){const a=new Float32Array(l.length*4);l.forEach((o,i)=>a.set(o.s,i*4));g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));}
        l.forEach((o,i)=>{E.set(o.rx||0,o.ry||0,o.rz||0,'YXZ');Q.setFromEuler(E);M.compose(P.set(o.x,o.y,o.z),Q,S.set(o.sx,o.sy,o.sz));m.setMatrixAt(i,M);m.setColorAt(i,k==='neon'?NC.set(o.c):C(o.c));});m.castShadow=k!=='neon'&&k!=='flat';m.receiveShadow=k!=='neon';m.computeBoundingSphere();scene.add(m);out.push(m);}}
    night.push(k=>{cityNight(k);neon.color.copy(nc.setScalar(.3+k*1.3));});void size;return out;}}
// pavements, decks and lawns
const GROUND={pave:['paving',3.1,.55,.6,1.52],deck:['planks',1.7,1,1.2],lawn:['grass',2.6,1,1.3],stone:['stone',2.2,1,1],roof:['asphalt',3.4,1,.6],court:['asphalt',2.6,.5,.4]},NC=new THREE.Color();
const E=new THREE.Euler(),Q=new THREE.Quaternion(),M=new THREE.Matrix4(),P=new THREE.Vector3(),S=new THREE.Vector3();
// a block with round corners; u runs once round the wall
function roundBox(){const r=.16,n=5,ring=[];const cs=[[.5-r,.5-r,0],[-.5+r,.5-r,1],[-.5+r,-.5+r,2],[.5-r,-.5+r,3]];for(const [x,z,q] of cs)for(let i=0;i<=n;i++){const a=(q+i/n)*Math.PI/2;ring.push([x+Math.cos(a)*r,z+Math.sin(a)*r,Math.cos(a),Math.sin(a)]);}ring.push(ring[0]);let L=0;const len=[0];for(let i=1;i<ring.length;i++){L+=Math.hypot(ring[i][0]-ring[i-1][0],ring[i][1]-ring[i-1][1]);len.push(L);}
  const p=[],nn=[],uv=[],ix=[];ring.forEach(([x,z,a,b],i)=>{for(const y of [-.5,.5]){p.push(x,y,z);nn.push(a,0,b);uv.push(1-len[i]/L,y+.5);}});for(let i=0;i<ring.length-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3);}const b=p.length/3;p.push(0,.5,0);nn.push(0,1,0);uv.push(0,1);ring.forEach(([x,z])=>{p.push(x,.5,z);nn.push(0,1,0);uv.push(0,1);});for(let i=1;i<ring.length;i++)ix.push(b,b+i+1,b+i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;}
/* ---------- palms ---------- */
export function palms(scene,list,upd){const crown=palmCrown(GFX.lite?16:GFX.ultra?34:26,GFX.lite?4:7),tp=[];{const p=[],ix=[],n=GFX.lite?7:10,m=GFX.lite?6:16;for(let i=0;i<=m;i++){const t=i/m,b=.55*t*t,r=.2*(1-t*.42)*(1+.55*Math.exp(-t*13))*(1+(i%2)*.06);for(let j=0;j<=n;j++){const a=j/n*Math.PI*2;p.push(b+Math.cos(a)*r,t*6.4,Math.sin(a)*r);}}for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;ix.push(a,b,a+1,a+1,b,b+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();tp.push(g);for(let i=0;i<5;i++)tp.push(new THREE.SphereGeometry(.12,8,6).translate(.55+Math.cos(i*1.26)*.2,6.22,Math.sin(i*1.26)*.2));}
  const cm=leafMaterial(.07);
  const tm=std('#ffffff',{flatShading:false,surf:LAYER.bark,span:.7,grain:.9,bump:1.2}),tg=mergeSoft(tp),B=new Map();list.forEach((o,i)=>{const k=Math.floor(o.x/170)*100+Math.floor(o.z/170);let l=B.get(k);if(!l)B.set(k,l=[]);l.push([o,i]);});
  for(const l of B.values()){const a=new THREE.InstancedMesh(crown,cm,l.length),b=new THREE.InstancedMesh(tg,tm,l.length);l.forEach(([o,i],j)=>{const s=o.s||1,h=s*(.86+((i*37)%11)/28),ry=(i*2.4)%6.28,le=(((i*53)%7)-3)*.02;E.set(le,ry,le*.7,'YXZ');Q.setFromEuler(E);M.compose(P.set(o.x,o.y-.1,o.z),Q,S.set(s,h,s));b.setMatrixAt(j,M);b.setColorAt(j,C(['#c2b5a4','#b3a594','#cbbfae'][i%3]));P.set(.55,6.3,0).applyMatrix4(M);M.compose(P.clone(),Q,S.set(s*1.02,s*1.02,s*1.02));a.setMatrixAt(j,M);a.setColorAt(j,leafTint(['#5f9e4a','#6fae52','#4f8f45','#7cb65a'][i%4],.95+.25*((i*31)%7)/7));});for(const m of [a,b]){m.castShadow=true;m.receiveShadow=m===b;m.computeBoundingSphere();scene.add(m);}}void upd;}

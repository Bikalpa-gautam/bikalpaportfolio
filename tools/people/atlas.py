# one picture for everything people are made of: colours as a factor around a mean, folds as a normal picture
from skin import *;from PIL import Image;from scipy.ndimage import gaussian_filter as gf,map_coordinates
import warnings;warnings.filterwarnings('ignore')
TX=A+'textures/';AT=1024
def img(f,mode='RGB'):
    im=Image.open(TX+f)
    if mode=='RGBA' and im.mode=='P':im=im.convert('RGBA')
    return np.asarray(im.convert(mode),np.float32)/255
lin=lambda s:np.where(s<=.04045,s/12.92,((np.maximum(s,0)+.055)/1.055)**2.4).astype(np.float32);enc=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055)
lum=lambda c:c[...,0]*.2126+c[...,1]*.7152+c[...,2]*.0722
CH={}
class Chart:
    # src: colour factor (h,w,3), mask (h,w), normal (h,w,3) or None; rect in picture coordinates u0,v0,u1,v1 (v up)
    def __init__(s,name,rect,w,h,col,mask=None,nrm=None):s.r=rect;s.w=int(w);s.h=int(h);s.col=s.cut(col.astype(np.float32));s.mask=None if mask is None else s.cut(mask.astype(np.float32))[...,0];s.n=None if nrm is None else s.cut(nrm.astype(np.float32));CH[name]=s
    def cut(s,a,m=3):
        h,w=a.shape[:2];u0,v0,u1,v1=s.r;px=(u1-u0)/s.w*m;py=(v1-v0)/s.h*m;x0,x1,y0,y1=(u0-px)*w,(u1+px)*w,(1-v1-py)*h,(1-v0+py)*h
        W,H=s.w+2*m,s.h+2*m;q=a.reshape(h,w,-1);k=max(1,int(min((x1-x0)/W,(y1-y0)/H)));o=[]
        for c in range(q.shape[2]):
            t=q[...,c];pad=64;t=np.pad(t,pad,mode='edge');o.append(np.asarray(Image.fromarray(t.astype(np.float32),'F').resize((W,H),Image.BOX if k>1 else Image.BILINEAR,(x0+pad,y0+pad,x1+pad,y1+pad))))
        return np.stack(o,-1)
    def uv(s,uv):u0,v0,u1,v1=s.r;return np.stack([(s.x+(uv[...,0]-u0)/(u1-u0)*s.w)/AT,1-(s.y+(v1-uv[...,1])/(v1-v0)*s.h)/AT],-1)
def pack_rects(names,m=3):
    free=[(0,0,AT,AT)];names=sorted(names,key=lambda n:-max(CH[n].w,CH[n].h)*1000-CH[n].w*CH[n].h/1000)
    for n in names:
        w,h=CH[n].w+2*m,CH[n].h+2*m;b=None
        for x,y,fw,fh in free:
            if w<=fw and h<=fh:
                k=(min(fw-w,fh-h),max(fw-w,fh-h))
                if b is None or k<b[0]:b=(k,x,y)
        if b is None:raise SystemExit(f'no room for {n} {w}x{h}')
        _,x,y=b;CH[n].x=x+m;CH[n].y=y+m;nf=[]
        for fx,fy,fw,fh in free:
            if x>=fx+fw or x+w<=fx or y>=fy+fh or y+h<=fy:nf.append((fx,fy,fw,fh));continue
            if x>fx:nf.append((fx,fy,x-fx,fh))
            if x+w<fx+fw:nf.append((x+w,fy,fx+fw-x-w,fh))
            if y>fy:nf.append((fx,fy,fw,y-fy))
            if y+h<fy+fh:nf.append((fx,y+h,fw,fy+fh-y-h))
        free=[a for i,a in enumerate(nf) if not any(j!=i and a[0]>=c[0] and a[1]>=c[1] and a[0]+a[2]<=c[0]+c[2] and a[1]+a[3]<=c[1]+c[3] and (a!=c or j<i) for j,c in enumerate(nf))]
def flat(h,w):return np.tile(np.array([.5,.5,1],np.float32),(h,w,1))
def nrm_from(hgt,k):gy,gx=np.gradient(hgt);n=np.stack([-gx*k,gy*k,np.ones_like(hgt)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return (n*.5+.5).astype(np.float32)
def fold_shade(n,a=.35,s=6):
    # light and dark of folds, worked out from the normal picture: hollows are darker
    x=n[...,0]*2-1;y=-(n[...,1]*2-1);d=np.gradient(gf(x,s),axis=1)+np.gradient(gf(y,s),axis=0);d/=d.std()+1e-6;return 1+a*np.clip(d,-2.5,2.5)*.25
def fit(a,s=2048):return a if a.shape[0]==s else np.asarray(Image.fromarray((a*255).astype(np.uint8)).resize((s,s),Image.BICUBIC),np.float32)/255
# ---------- skin ----------
sm,sf=lin(img('skin_young_caucasian_male_bare.jpg')),lin(img('skin_young_caucasian_female_bare.jpg'));sk=sm*.5+sf*.5;del sm,sf
ref=np.median(sk[int(.42*2048):int(.62*2048),int(.85*2048):int(.97*2048)].reshape(-1,3),0)
ratio=sk/ref;ratio[int(.70*2048):,int(.965*2048):]=1;big=np.stack([gf(ratio[...,c],60) for c in range(3)],-1)
body=ratio/np.maximum(big,.05)*(.75+.25*big)           # arms and legs: even them out
face=np.clip(ratio,.02,2);yy,xx=np.mgrid[0:2048,0:2048]/2048.;lip=np.exp(-(((xx-.916)/.022)**2+((yy-.516)/.026)**2)**2).astype(np.float32)[...,None];fl=lum(face)[...,None];sat=.55+.35*lip;face=fl+(face-fl)*sat;hot=(fl[...,0]>1.05)&(lip[...,0]>.4)&(np.abs(xx-.9095)<.007);face[gf(hot.astype(np.float32),1.5)>.05]=[.42,.20,.20];face=1+(face-1)*.9;del xx,yy,fl,hot
# hair on the skin: brows and the shorn scalp, laid into the picture through the shape of the head
q_=(BA['regions'][FV]==0).any(1);ft,fu=tris(FV[q_],FT[q_])
def points(v,t,uv,tu,n,seed=1):
    r=np.random.default_rng(seed);a=np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1);k=r.choice(len(t),n,p=a/a.sum());b=r.random((n,2));m=b.sum(1)>1;b[m]=1-b[m];b=np.column_stack([1-b.sum(1),b]);return (v[t[k]]*b[...,None]).sum(1),(uv[tu[k]]*b[...,None]).sum(1)
from scipy.spatial import cKDTree
fp,fuv=points(M,ft,UV,fu,600000);noear=~((np.abs(fp[:,0])>.70)&(fp[:,1]<8.42)&(fp[:,1]>7.4)&(fp[:,2]>-.15)&(fp[:,2]<.62));fp,fuv=fp[noear],fuv[noear];tree=cKDTree(fp)
def lay(px,val,R=.05):
    # spread values of loose points over the skin picture
    d,i=tree.query(px,k=1);m=d<R;x=(fuv[i[m],0]*2048).astype(int).clip(0,2047);y=((1-fuv[i[m],1])*2048).astype(int).clip(0,2047);s=np.zeros((2048,2048),np.float32);c=np.zeros((2048,2048),np.float32);np.add.at(s,(y,x),val[m]);np.add.at(c,(y,x),1);return s,c
br=Proxy('eyebrows_eyebrow012');bi=img('eyebrows_eyebrow012.png','RGBA');bp,bu=points(br.fit(M),br.t,br.uv,br.tu,500000);h_,w_=bi.shape[:2];al=bi[((1-bu[:,1])*h_).astype(int).clip(0,h_-1),(bu[:,0]*w_).astype(int).clip(0,w_-1),3]
s,c=lay(bp,al,.25);brow=np.clip(gf(s,1.6)/np.maximum(gf(c,1.6),.02)*1.1,0,1)*(gf(c,3)>.02);brow=np.clip(brow*1.25,0,.93)
cap=Proxy('hair_short04');cv=cap.fit(M);ci=img('hair_short04.png','RGBA');big_=cap.uv[cap.tu][:,:,1].min(1)>.38;cp,cu=points(cv,cap.t[big_],cap.uv,cap.tu[big_],500000,2);ca=ci[((1-cu[:,1])*2048).astype(int).clip(0,2047),(cu[:,0]*2048).astype(int).clip(0,2047),3]
s,c=lay(cp[ca>.35],np.ones((ca>.35).sum()),.45);scalp=np.clip(gf(s,9)*3,0,1);scalp=np.clip((gf((scalp>.4).astype(float),7)-.35)*2.2,0,1)
rng=np.random.default_rng(3);grain=gf(rng.normal(size=(2048,2048)).astype(np.float32),1.2);grain/=grain.std();scalp=np.clip(scalp+grain*.22*(scalp*(1-scalp)*4),0,1)*.9
yy,xx=np.mgrid[0:2048,0:2048]/2048.;vv=np.abs(yy-.5);scalp[(xx>.8335)&(vv>.108)&(vv<.15)]=0;del xx,yy,vv;hairm=np.maximum(brow,scalp)
bh=np.clip(.55+.18*grain,.2,1.2)                      # strands on the skin, dark
fcol=face*(1-hairm[...,None])+bh[...,None]*hairm[...,None]
pore=lum(face)-gf(lum(face),5);pn=nrm_from(gf(pore,.9)*1.0,2.6)
Chart('face',(.80,.32,.995,.68),270,498,fcol,1-hairm,pn);Chart('scalp',(.641,.149,.994,.818),124,236,fcol,1-hairm,pn)
Chart('body',(.009,.138,.752,.974),176,198,body,None,None);Chart('handL',(.361,.012,.554,.197),132,126,face*.5+body*.5,None,pn);Chart('handR',(.57,.011,.763,.196),132,126,face*.5+body*.5,None,pn)
del fcol,pn,ratio,big,body,face,hairm,brow,scalp,bh,grain,pore,sk,tree,fp,fuv
# ---------- eyes: white as it is, the iris takes its own colour ----------
e=lin(fit(img('eyes_brown.png')));L=lum(e);yy,xx=np.mgrid[0:2048,0:2048]/2048.;ri=np.hypot(xx-.71,yy-.297)
iris=np.clip((.121-ri)/.012,0,1);pup=np.clip((.047-ri)/.008,0,1);w=L[...,None]*np.array([1.03,1,.97])*.5+e*.5;w=np.clip(w/np.percentile(w[ri<.3],80),0,1.1)*.50
irr=np.clip(L/.03,.25,1.9)*np.clip(1.25-ri/.121*.5,.5,1.2);col=w*(1-iris[...,None])+(irr*(1-pup)+.02*pup)[...,None]*iris[...,None];Chart('eye',(.43,.43,.97,.97),92,92,col,1-iris)
EYE2=np.array([.71-.295,(1-.297)-(1-.71)])
# ---------- cloth ----------
def weave(h,w,a=.05,seed=5):r=np.random.default_rng(seed);n=gf(r.normal(size=(h,w)),(.8,1.6))+gf(r.normal(size=(h,w)),(1.6,.8));return 1+a*n/n.std()
n06=img('outfit_male_casualsuit06_normal.jpg');wv=weave(2048,2048,.035)
tee=fold_shade(n06,.30)*wv;rgb3=lambda g:np.repeat(np.clip(g,0,2)[...,None],3,2).astype(np.float32)
def boost(n,k):x=(n[...,:2]*2-1)*k;z=np.sqrt(np.clip(1-(x**2).sum(-1),.05,1));return np.dstack([x*.5+.5,z*.5+.5]).astype(np.float32)
Chart('tee',(.02,.60,.68,.98),318,184,rgb3(tee),None,boost(n06,1.35));Chart('teeS',(.70,.60,.92,.87),96,118,rgb3(tee),None,boost(n06,1.35))
j=lum(lin(fit(img('outfit_male_casualsuit04.jpg'))));jd=j/np.median(j[1100:1800,200:650]);jl=gf(jd,40);jd=np.clip(jd/jl*jl**.45,.3,1.9)
n04=img('outfit_male_casualsuit04_normal.jpg');Chart('jeans',(.02,.02,.79,.58),322,236,rgb3(jd*fold_shade(n04,.22)),None,boost(n04,1.25))
s3=lum(lin(img('outfit_male_casualsuit03.jpg')));n03=img('outfit_male_casualsuit03_normal.jpg');bad=n03.sum(-1)<.6;n03=n03.copy();n03[bad]=[.5,.5,1]
stripe=np.clip((gf(s3,.8)-.045)/.10,0,1);sh=fold_shade(n03,.30)*wv
Chart('shirt',(.01,.02,.98,.47),428,200,rgb3(sh),1-stripe,boost(n03,1.3));Chart('shirtR',(.80,.45,.98,.79),80,150,rgb3(sh),1-stripe,boost(n03,1.3));Chart('collar',(.05,.45,.14,.73),34,104,rgb3(wv),1-stripe,None);Chart('collar2',(.44,.45,.47,.70),10,70,rgb3(wv),None,None)
# the woman's top lies on its side in its picture: folds of the other shirt, turned
def turned(rect_from,rect_to,n):
    o=flat(2048,2048);u0,v0,u1,v1=rect_to;a0,b0,a1,b1=rect_from;Y,X=np.mgrid[int((1-v1)*2048):int((1-v0)*2048),int(u0*2048):int(u1*2048)];tu=(X/2048-u0)/(u1-u0);tv=1-((Y/2048-(1-v1))/(v1-v0))
    su=a1-(tv)*(a1-a0);sv=b0+tu*(b1-b0);s=np.stack([map_coordinates(n[...,c],[(1-sv)*2048,su*2048],order=1,mode='nearest') for c in range(3)],-1)
    # up in the source is right here, right in the source is down here
    o[Y,X]=np.dstack([s[...,1],1-s[...,0],s[...,2]]);return o
nf=turned((.02,.60,.34,.98),(.02,.58,.49,.96),n06);nf2=turned((.41,.60,.67,.95),(.52,.59,.96,.95),n06);nf[:,int(.5*2048):]=nf2[:,int(.5*2048):]
Chart('ftee',(.02,.58,.97,.96),290,116,rgb3(fold_shade(nf,.26)*wv),None,boost(nf,1.2));Chart('fteeS',(.73,.15,.99,.42),74,76,rgb3(wv),None,None)
del tee,j,jd,jl,n04,s3,n03,stripe,sh,nf,nf2,n06
# ---------- shoes ----------
o=lin(fit(img('outfit_shoes01.jpg')));L=lum(o);n1=fit(img('outfit_shoes01_normal.jpg'));r=np.clip(L/np.median(L[1000:1700,300:900]),.12,1.9)
yy,xx=np.mgrid[0:2048,0:2048]/2048.
Chart('shoe',(.01,.03,1,.70),214,146,rgb3(np.clip(r,.2,1.7)**.8),None,boost(n1,1));Chart('sole',(.03,.69,.83,.99),70,28,rgb3(np.clip(r*.6+.3,.2,1.5)),None,None)
sx=lum(lin(fit(img('outfit_shoes01.jpg'))));Chart('sock',(.83,.74,1,1),34,52,rgb3(np.clip(sx/np.median(sx[100:500,1720:2030]),.3,1.6)),None,None)
# ---------- hair ----------
def hair(name,f,rect,w,h,flatten=30,gain=1.,ext='png'):
    a=fit4(img(f'hair_{f}.{ext}','RGBA'));L=lum(lin(a[...,:3]));al=a[...,3];m=al>.5;W=gf(m.astype(float),flatten)+1e-4;mean=gf(np.where(m,L,0),flatten)/W;r=np.where(m,L/np.maximum(mean,1e-4),0)
    # spread the strands beyond the cut-out edge so that small pictures of the picture stay clean
    e=gf(np.where(m,r,0),4)/np.maximum(gf(m.astype(float),4),1e-3);r=np.where(m,r,np.where(gf(m.astype(float),4)>.01,e,1));r=np.clip(1+(r-1)*gain,.15,2)
    Chart(name,rect,w,h,rgb3(r),al,nrm_from(gf(np.log(np.maximum(r,.1)),1.6),2.3))
def fit4(a,s=2048):return a if a.shape[0]==s else np.asarray(Image.fromarray((a*255).astype(np.uint8),'RGBA').resize((s,s),Image.BICUBIC),np.float32)/255
hair('h2','short02',(.06,.01,.92,.97),270,300,40,1.25);hair('h4','short04',(.01,.02,.98,1.),220,216,40,1.2);hair('long','long01',(.01,.01,.30,.99),140,300,60,1.2)
hair('bob','toigo_curled_under_bob',(.05,0.,.62,.99),124,170,50,.55);hair('bun','rehmanpolanski_hair_bun_brown',(0.,.25,.99,1.),216,164,50,.8);hair('bunB','rehmanpolanski_hair_bun_brown',(0.,.01,.65,.24),104,40,50,.8)
# ---------- small things, drawn here ----------
def tile(name,h,w,g,mask=None,n=None):Chart(name,(0,0,1,1),w,h,g if g.ndim==3 else rgb3(g),mask,n)
y,x=np.mgrid[0:256,0:512];rib=np.abs(np.sin(x/512*np.pi*16));kn=rib**.6*(.75+.25*np.abs(np.sin(y/256*np.pi*20+(x//32%2)*1.57)));tile('knit',56,112,.55+.55*kn,None,nrm_from(kn*6,.6))
cv_=weave(256,256,.09,9);tile('canvas',56,56,cv_,None,nrm_from(cv_*4,.5))
# woven cotton of the topi: small steps and diamonds in the second colour
Y,X=np.mgrid[0:12,0:48];d=(np.abs((X%8)-4)+np.abs((Y%8)-4));pat=((d%3)==1).astype(np.float32);pat[(Y%6)==0]=0;pat=np.kron(pat,np.ones((8,8),np.float32));tile('topi',48,192,weave(96,384,.06,4),1-pat*.75)
tile('mouth',10,10,np.tile(np.array([.16,.05,.05],np.float32),(32,32,1)));tile('plain',10,10,np.ones((32,32),np.float32))
yy=np.linspace(0,1,256)[:,None]*np.ones((1,64));tile('skirt',60,24,weave(256,64,.03,8)*(1.0+.0*yy))
pack_rects(list(CH));use=sum((c.w+6)*(c.h+6) for c in CH.values())/AT**2;print('atlas use',round(use,3))
C=np.zeros((AT,AT,4),np.float32);C[...,:3]=.5;C[...,3]=1;N=flat(AT,AT)
for k,c in CH.items():
    a=c.col;H,W=a.shape[:2];s_=np.s_[c.y-3:c.y-3+H,c.x-3:c.x-3+W];C[s_][...,:3]=a*.5
    if c.mask is not None:C[s_][...,3]=c.mask
    if c.n is not None:
        n=c.n*2-1;n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-6;N[s_]=n*.5+.5
C[...,:3]=enc(np.clip(C[...,:3],0,1));C8=(np.clip(C,0,1)*255+.5).astype(np.uint8);N[...,2]=1.;N8=(np.clip(N,0,1)*255+.5).astype(np.uint8)
def save(d):
    os.makedirs(d,exist_ok=True);Image.fromarray(C8,'RGBA').save(d+'/colour.webp',quality=90,alpha_quality=90,method=6,exact=True);Image.fromarray(N8,'RGB').save(d+'/normal.webp',quality=90,method=6,use_sharp_yuv=True);print({f:os.path.getsize(d+'/'+f) for f in('colour.webp','normal.webp')})

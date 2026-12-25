# Second step for models/people.bin and assets/people: puts the people together. Body, clothes, hair and things to wear,
# in a fine and a coarse version, plus the movements for the man and the woman.
#   npm pack ara3d-data@1.4.0 && tar xf ara3d-data-1.4.0.tgz && pip install numpy scipy pillow meshoptimizer
#   MH_ASSETS=package/assets python3 tools/people/build.py      (about two minutes, needs gcc)
from atlas import *;from skin import _I
import meshoptimizer as mo,scipy.sparse as sp,scipy.sparse.csgraph as cg
S_={'shirt':0,'skin':1,'pants':2,'shoe':3,'hair':4,'eye':5,'extra':6,'white':7,'dark':8,'sock':9,'hat':10}
PARTS=['body','arm','shin','teeM','shirtM','jeansM','shortsM','teeF','shirtF','jeansF','shortsF','skirt','shoe','sock','h2t','h2l','h4t','h4l','lot','lol','bot','bol','but','bul','cap','beanie','topi','helmet','glasses','pack','scarf','phone','tail','thigh']
PI={k:i for i,k in enumerate(PARTS)}
# other faces and figures, always from the same neck upwards
hw=np.clip((W0[:,_I['Head']]+W0[:,_I['Neck']]*.6-.25)/.6,0,1)[:,None]
neck=np.nonzero(BA['regions']==1)[0]
def var(sex,race,ex=()):
    B=M if sex=='m' else F;v=person('male' if sex=='m' else 'female',race,.58 if sex=='m' else .5,.47 if sex=='m' else .44,.5,.85,HAND+(EXM if sex=='m' else EXF)+list(ex));return B+hw*((v-v[neck].mean(0))-(B-B[neck].mean(0)))
dA=(var('m',(0,0,1))-M+var('f',(0,0,1))-F)/2*.9;dB=(var('m',(0,1,0))-M+var('f',(0,1,0))-F)/2*.9
def closed(sex):
    B=M if sex=='m' else F;o=B.copy()
    for r,w in zip(('caucasian','asian','african'),RACE):
        for s in('left','right'):i,d=target(f'expression/units/{r}/eye-{s}-closure');np.add.at(o,i,d*w)
    return o-B
dC=(closed('m')+closed('f'))/2
hvM=person('male',RACE,.58,1.,.5,.85,HAND+EXM)-M;hvF=person('female',RACE,.5,.95,.5,.85,HAND+EXF)-F
WH=halves(W0)
class Var:pass
def garment(p,sex):
    q=Proxy(p) if isinstance(p,str) else p;g=Var();g.t=q.t;g.uv=q.uv;g.tu=q.tu;B=M if sex!='f' else F;H=hvM if sex!='f' else hvF
    g.p=q.fit(B);g.h=q.fit(B+H)-g.p;g.f=q.fit(F)-g.p if sex=='b' else g.p*0;g.a=q.fit(B+dA)-g.p;g.b=q.fit(B+dB)-g.p;g.c=g.p*0
    if sex=='b':g.h=(g.h+q.fit(F+hvF)-q.fit(F))/2
    w=(WH[q.r]*np.maximum(q.w,0)[...,None]).sum(1);g.W=w/w.sum(1,keepdims=True);g.dv=q.dv;g.sex=sex;return g
bdy=Var();bdy.t,bdy.tu=tris(FV,FT);bdy.uv=UV;bdy.p=M;bdy.f=F-M;bdy.h=(hvM+hvF)/2;bdy.a,bdy.b,bdy.c=dA,dB,dC;bdy.W=WH;bdy.sex='b';bdy.dv=[]
OUT=[]
def nrm(g,v):return normals(v,g.t)
def piece(g,part,slot,chart,keep=None,hi=300,lo=30,uvf=None,flip=False,nw=.6,ao=1,push=None):
    # chart: name or function of the triangle's uv giving names
    t=g.t if keep is None else g.t[keep];tu=g.tu if keep is None else g.tu[keep]
    if not hasattr(g,'n'):g.n=nrm(g,g.p);g.nf=nrm(g,g.p+g.f)-g.n if g.sex=='b' else g.n*0
    uv=(g.uv if uvf is None else uvf(g.uv));cn=np.array([chart]*len(t),object) if isinstance(chart,str) else (chart if keep is None else chart[keep]) if isinstance(chart,np.ndarray) else chart(uv[tu])
    key=np.unique(cn);cid=np.searchsorted(key,cn.astype(str) if 0 else cn);k=np.stack([t.ravel(),tu.ravel(),np.repeat(cid,3)],1);u,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.reshape(-1,3)
    q=np.zeros((len(u),2));
    for i,n in enumerate(key):m=u[:,2]==i;q[m]=CH[n].uv(np.full((m.sum(),2),.5) if n in('plain','mouth') else uv[u[m,1]])
    v=u[:,0];o=dict(part=PI[part] if isinstance(part,str) else part,slot=S_[slot],sex=g.sex,p=(g.p[v] if push is None else g.p[v]-g.n[v]*push[v][:,None])*S,n=g.n[v],f=g.f[v]*S,nf=g.nf[v],h=g.h[v]*S,a=g.a[v]*S,b=g.b[v]*S,c=g.c[v]*S,W=g.W[v],uv=q,t=inv,hi=hi,lo=lo,nw=nw,ao=ao);OUT.append(o);return o
def y_of(g):return g.p[g.t][:,:,1]
# ---------- skin ----------
T_=garment('outfit_male_casualsuit06','m');SH=garment('outfit_male_casualsuit03','m');J4=garment('outfit_male_casualsuit04','m');FT_=garment('outfit_female_casualsuit01','f');BL=garment('outfit_female_elegantsuit01','f');SHOE=garment('shoes_shoes01','b')
R=BA['regions'];d=np.zeros(NV,bool)
BN_=normals(M,bdy.t);BNF=normals(F,bdy.t);ADJ=sp.coo_matrix((np.ones(len(bdy.t)*3),(np.concatenate([bdy.t[:,0],bdy.t[:,1],bdy.t[:,2]]),np.concatenate([bdy.t[:,1],bdy.t[:,2],bdy.t[:,0]]))),shape=(NV,NV)).tocsr()
def cover(g,keep=None,far=.9):
    # skin points with cloth right in front of them, away from the edges of the cloth
    t=g.t if keep is None else g.t[keep];tri=g.p[t];V,N_=(M,BN_) if g.sex=='m' else (F,BNF);i=np.nonzero(np.isin(R,(1,2,3,4,5,7))&(np.arange(NV)<13380))[0];hit=np.zeros(NV,bool);a=tri[:,0];e1,e2=tri[:,1]-a,tri[:,2]-a
    for k in range(0,len(i),150):
        j=i[k:k+150];o=V[j]-N_[j]*.12;d_=N_[j][:,None];h=np.cross(d_,e2[None]);det=(h*e1).sum(-1);f_=np.where(np.abs(det)>1e-9,1/np.where(np.abs(det)>1e-9,det,1),0);s_=o[:,None]-a[None];u_=f_*(s_*h).sum(-1);q=np.cross(s_,e1[None]);v_=f_*(q*d_).sum(-1);t_=f_*(q*e2[None]).sum(-1);hit[j]=((u_>=-.01)&(v_>=-.01)&(u_+v_<=1.01)&(t_>0)&(t_<far)&(f_!=0)).any(1)
    out=(ADJ+ADJ.T)@(~hit).astype(float)>0;return hit,hit&~out
def dead(*G):
    o=np.zeros(NV,bool)
    for g in G:o[g.dv]=1
    return o
u=UV[bdy.tu];mid=u.mean(1);inner=((mid[:,0]<.152)&(mid[:,1]>.54)&(mid[:,1]<.64))|((mid[:,0]>.757)&(mid[:,1]<.14))
rt=R[bdy.t];yb=M[bdy.t][:,:,1]
chest=(rt==2).all(1)&(yb.max(1)>4.1)&(np.abs(M[bdy.t][:,:,0]).max(1)<1.55);CV={k:cover(g) for k,g in (('teeM',T_),('shirtM',SH),('teeF',FT_),('shirtF',BL))};TOPS={'teeM':T_,'shirtM':SH,'teeF':FT_,'shirtF':BL};seen={k:chest&~CV[k][1][bdy.t].all(1) for k,g in TOPS.items()};common=np.logical_and.reduce(list(seen.values()))
always=np.isin(rt,(0,1)).any(1)|common;ps={k:CV[k][0]*.13 for k in TOPS};pa=np.max(list(ps.values()),0)*(R==2)
hand=(rt==6).all(1)|((rt==6)|(M[bdy.t][:,:,0]*0+1>2)).all(1)
wr=np.isin(rt,(5,6)).all(1)&~hand;ax=np.abs(M[bdy.t][:,:,0]).min(1)
def islands(uv,F_):n=len(uv);e=np.concatenate([F_[:,[0,1]],F_[:,[1,2]]]);return cg.connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),False)[1][F_[:,0]]
il=islands(UV,bdy.tu);hi_=UV[bdy.tu].max(1);lo_=UV[bdy.tu].min(1);ish=il==np.argmax(np.bincount(il[lo_[:,0]>.8]))
headchart=np.where(ish&(lo_[:,0]>=.80)&(lo_[:,1]>=.32)&(hi_[:,1]<=.68),'face',np.where(ish,'scalp','body')).astype(object)
piece(bdy,'body','skin',headchart,always&~inner&~hand&(yb.min(1)>5.6),3300,170,nw=1.1)
piece(bdy,'body','skin',headchart,always&~inner&~hand&(yb.min(1)<=5.6),300,16,push=pa)
for k in TOPS:
    e=seen[k]&~common
    if e.any():piece(bdy,k,'skin',headchart,e,160,8,push=ps[k])
piece(bdy,'body','skin','mouth',(mid[:,0]>.757)&(mid[:,1]<.14),90,0)
for s,n in((1,'handL'),(-1,'handR')):
    k=hand&(np.sign(M[bdy.t][:,:,0]).sum(1)*s>0);c='handL' if UV[bdy.tu[k]][:,:,0].mean()<.56 else 'handR';piece(bdy,'body','skin',c,k,620,34,nw=.5)
    am=np.isin(rt,(4,5,6)).all(1)&~hand&(np.sign(M[bdy.t][:,:,0]).sum(1)*s>0);aM,aF=(am&~CV[k][1][bdy.t].all(1) for k in ('teeM','teeF'));ac=lambda q,c=c:np.where(q[:,:,1].max(1)<.2,c,'body')
    piece(bdy,'arm','skin',ac,aM&aF,250,24,push=(ps['teeM']+ps['teeF'])*.8)
    for pt,e in(('teeM',aM&~aF),('teeF',aF&~aM)):
        if e.any():piece(bdy,pt,'skin',ac,e,60,4,push=ps[pt]*1.3)
kn=M[R==7][:,1].min();SHORT=-2.55
for s in(1,-1):
    k=np.isin(rt,(3,7,8,9)).all(1)&(yb.max(1)<-.9)&(yb.min(1)>-7.75)&(np.sign(M[bdy.t][:,:,0]).sum(1)*s>0);lowr=yb.min(1)<-2.75;up_=np.clip((M[:,1]+3.05)/.3,0,1)*.16
    piece(bdy,'shin','skin','body',k&lowr,270,28,push=up_);piece(bdy,'thigh','skin','body',k&~lowr,110,12,push=np.clip((F[:,1]+1.25)/.3,0,1)*.1)
E_=garment('eyes_low-poly','b')
def eyeuv(uv):
    o=uv.copy();m=uv[:,0]*1.0+uv[:,1]<1.0;o[m]+=EYE2;return o
E_.uv=eyeuv(E_.uv);piece(E_,'body','eye','eye',None,172,24,nw=.2)
# ---------- clothes ----------
def tee(q):return np.where(q[:,:,0].min(1)>.69,'teeS','tee')
def isj(g):
    u=g.uv[g.tu];return (u[:,:,1].max(1)<.585)&(u[:,:,0].max(1)<(.80 if g.sex=='m' else .765))&~((g.sex=='f')&(u[:,:,0].min(1)>.725))
piece(T_,'teeM','shirt',tee,~isj(T_),1250,110)
def leg(g,part,hem,hi,lo,wide):
    k=isj(g) if g is not SH else g.uv[g.tu][:,:,1].min(1)>.40
    if hem is None:return piece(g,part,'pants','jeans',k,hi,lo)
    q=Var();q.__dict__.update(g.__dict__);n=normals(g.p,g.t);y=g.p[:,1];w=np.clip((.2-y)/(.2-hem),0,1.2);
    leg_=(np.abs(g.p[:,0])>-1);side=np.sign(g.p[:,0]);J=joints(M if g.sex=='m' else F);q.p=g.p.copy()
    # looser towards the hem, away from the middle of each leg
    for s,e in((1,'.L'),(-1,'.R')):
        a,b_=J['upperleg01'+e+'____head'],J['lowerleg01'+e+'____head'];tt=np.clip((y-a[1])/(b_[1]-a[1]),0,1.3)[:,None];c=a+(b_-a)*tt;d_=g.p-c;d_[:,1]=0;m=(side==s)&(y<.2);q.p[m]+=(d_/np.maximum(np.linalg.norm(d_,axis=1,keepdims=True),.1)*(w*wide)[:,None])[m]
    # end the cloth at the hem: points below are drawn up to it
    k=k&(g.p[g.t][:,:,1].max(1)>hem);below=q.p[:,1]<hem;q.p[below,1]=hem;return piece(q,part,'pants','jeans',k,hi,lo)
leg(J4,'jeansM',None,1100,130,0);leg(J4,'shortsM',-3.1,700,70,.17);leg(FT_,'jeansF',None,1100,130,0);leg(FT_,'shortsF',-1.35,520,60,.10)
def shirt(q):
    x0=q[:,:,0].min(1);x1=q[:,:,0].max(1);y1=q[:,:,1].max(1);y0=q[:,:,1].min(1)
    return np.where((x0>.795)&(y0>.44),'shirtR',np.where((x1<.145)&(y0>.475),'collar',np.where((x0>.435)&(x1<.475)&(y0>.44),'collar2','shirt')))
l=islands(SH.uv,SH.tu);c_=np.bincount(l);SHk=c_[l]!=856
piece(SH,'shirtM','shirt',shirt,SHk,1700,150)
def ftee(q):return np.where((q[:,:,0].min(1)>.725)&(q[:,:,1].max(1)<.43),'fteeS','ftee')
piece(FT_,'teeF','shirt',ftee,~isj(FT_),1250,110)
l=islands(BL.uv,BL.tu);c_=np.bincount(l);kb=c_[l]!=728
def blouse(q):
    x0=q[:,:,0].min(1);x1=q[:,:,0].max(1);y0=q[:,:,1].min(1);y1=q[:,:,1].max(1);return np.where((x0>.895)&(y1<.27),'plain',np.where((x0>.775)&(x1<.825)&(y0>.67),'plain',np.where((x0>.795)&(y0>.44),'shirtR','shirt')))
piece(BL,'shirtF','shirt',blouse,kb,1400,140)
def shoech(q):x0=q[:,:,0].min(1);y0=q[:,:,1].min(1);return np.where((x0>.825)&(y0>.735),'sock',np.where((y0>.685)&(q[:,:,0].max(1)<.835),'sole','shoe'))
cs=shoech(SHOE.uv[SHOE.tu]);
for s in(1,-1):
    m=np.sign(SHOE.p[SHOE.t][:,:,0].mean(1))==s;piece(SHOE,'shoe','shoe',shoech,m&(cs!='sock'),520,34);piece(SHOE,'sock','sock','sock',m&(cs=='sock'),70,12)
# ---------- hair: above and below the brim of a hat ----------
brim=lambda p:p[:,2]*.27+8.02      # height of the brim (dm), lower at the back
def hairs(name,part,chart,hi,lo,keep=None,uvf=None,soft=False):
    g=garment('hair_'+name,'b')
    if soft:
        # long hair rests on the back and shoulders and moves with them below the neck
        w=np.clip((6.5-g.p[:,1])/2.2,0,1)[:,None];T=np.zeros(NBN);T[_I['Torso']]=1;Nk=np.zeros(NBN);Nk[_I['Head']]=1;g.W=Nk*(1-w)+T*w
    else:g.W=np.tile(np.eye(NBN)[_I['Head']],(len(g.p),1))
    for a in('a','b'):pass
    k0=np.ones(len(g.t),bool) if keep is None else keep(g);top=(g.p[g.t][:,:,1]>brim(g.p[g.t].reshape(-1,3)).reshape(-1,3)).any(1);r=(k0&top).sum()/max(k0.sum(),1)
    g.crown=1
    for nm,k,q in((part+'t',k0&top,r),(part+'l',k0&~top,1-r)):
        if k.sum():piece(g,nm,'hair',chart,k,max(60,int(hi*q)),max(16,int(lo*q)),uvf,nw=.35,ao=.6)
hairs('short02','h2','h2',1500,130)
hairs('short04','h4','h4',900,120)
def lu(uv):
    o=uv.copy();m=uv[:,0]>.31;o[m,0]=.62-o[m,0];return o
hairs('long01','lo','long',1300,120,lambda g:g.uv[g.tu][:,:,0].max(1)<.615,lu,True)
hairs('toigo_curled_under_bob','bo','bob',1200,120)
def bunk(g):
    c=g.uv[g.tu];l=islands(g.uv,g.tu);n=np.bincount(l)[l];return (n!=1056)
hairs('rehmanpolanski_hair_bun_brown','bu',lambda q:np.where(q[:,:,1].max(1)<.245,'bunB','bun'),1500,130,bunk)
exec(open(HERE+'things.py').read())

# ---------- light in the hollows, fewer triangles, file ----------
def pts(o,sex):return o['p']+(o['f'] if sex=='f' else 0)
SETS={'m':['body','arm','teeM','jeansM','shoe','h2t','h2l'],'f':['body','arm','teeF','jeansF','shoe','bot','bol']}
SWAP={'shirtM':'teeM','shortsM':'jeansM','shirtF':'teeF','shortsF':'jeansF','shin':'jeansM','skirt':'jeansM','sock':None}
cache={}
def occ(sex,part):
    L=list(SETS[sex]);n=PARTS[part]
    if n in('shirtM','shirtF'):L=[a for a in L if a not in('teeM','teeF','arm')]+[n]
    elif n in('shortsM','shortsF','skirt'):L=[a for a in L if a[:5]!='jeans']+[n,'shin']
    elif n in('shin','thigh'):L=[a for a in L if a[:5]!='jeans']+['shortsM' if sex=='m' else 'shortsF','shin']
    elif n not in L:L=[a for a in L if not(n[0:2] in('lo','bo','bu','h4') and a in('h2t','h2l','bot','bol'))]+[n]
    if n in('body','arm'):L=[a for a in L if a[:2] not in('h2','bo')]
    k=(sex,tuple(sorted(L)))
    if k not in cache:
        P=[];T=[];c=0
        for o in OUT:
            if PARTS[o['part']] in L:P.append(pts(o,sex));T.append(o['t']+c);c+=len(o['p'])
        cache[k]=(np.concatenate(P),np.concatenate(T))
    return cache[k]
for o in OUT:
    sx='f' if o['sex']=='f' else 'm';v,t=occ(sx,o['part']);n=o['n']+(o['nf'] if sx=='f' else 0);a=ao(v,t,pts(o,sx),n,160,384,.012);o['ao']=1-(1-np.clip(a*1.12,0,1))*o['ao'] if o['ao'] else np.ones(len(o['p']))
for o in OUT:o['ao']=np.maximum(o['ao'],.45 if o['slot'] in(1,5) else .22)
print('pieces',len(OUT),'full',sum(len(o['t']) for o in OUT))
import glob,ctypes as ct
_mo=ct.CDLL(glob.glob(os.path.dirname(mo.__file__)+'/*.so')[0])
_mo.meshopt_simplifyWithAttributes.restype=ct.c_size_t;_mo.meshopt_simplifyWithAttributes.argtypes=[ct.c_void_p,ct.c_void_p,ct.c_size_t,ct.c_void_p,ct.c_size_t,ct.c_size_t,ct.c_void_p,ct.c_size_t,ct.c_void_p,ct.c_size_t,ct.c_void_p,ct.c_size_t,ct.c_float,ct.c_uint,ct.c_void_p]
_mo.meshopt_simplifySloppy.restype=ct.c_size_t;_mo.meshopt_simplifySloppy.argtypes=[ct.c_void_p,ct.c_void_p,ct.c_size_t,ct.c_void_p,ct.c_size_t,ct.c_size_t,ct.c_size_t,ct.c_float,ct.c_void_p]
def simp(o,target,lock=None,err=1.):
    t=np.ascontiguousarray(o['t'].astype(np.uint32).ravel());n=len(o['t'])
    if n<=target:return o['t']
    d=np.zeros(len(t),np.uint32);p=np.ascontiguousarray((o['p']+(o['f'] if o['sex']=='f' else 0)).astype(np.float32));at=np.ascontiguousarray(o['n'].astype(np.float32));w=np.full(3,o['nw'],np.float32);q=lambda a:None if a is None else a.ctypes.data
    k=_mo.meshopt_simplifyWithAttributes(q(d),q(t),len(t),q(p),len(p),12,q(at),12,q(w),3,q(lock),target*3,err,0,None);r=d[:k].reshape(-1,3).astype(int).copy()
    if len(r)>target*1.5 and lock is None:
        k=_mo.meshopt_simplifySloppy(q(d),q(t),len(t),q(p),len(p),12,target*3,1.,None);r2=d[:k].reshape(-1,3).astype(int)
        if len(r2)>4:r=r2
    return r
key3=lambda p:[tuple(a) for a in np.round(p/.00005).astype(int)]
from collections import Counter
cnt=Counter()
for o in OUT:o['key']=key3(o['p']);cnt.update((o['slot']!=4,k) for k in set(o['key']))
def make(lod):
    A_={k:[] for k in('p','n','f','nf','h','a','b','c','W','uv','ao','part','slot')};I=[];n=0;rep={}
    for o in OUT:
        tg=o[lod]
        if tg<=0:continue
        lk=np.array([cnt[(o['slot']!=4,k)]>1 for k in o['key']],np.uint8) if lod=='hi' else None
        t=simp(o,tg,lk);u,inv=np.unique(t,return_inverse=True);I.append(inv.reshape(-1,3)+n);n+=len(u)
        for k in A_:
            if k in('part','slot'):A_[k].append(np.full(len(u),o[k]))
            else:A_[k].append(o[k][u])
        rep[PARTS[o['part']]]=rep.get(PARTS[o['part']],0)+len(t)
    A_={k:np.concatenate(v) for k,v in A_.items()};print(lod,'verts',n,'tris',sum(len(i) for i in I),rep);return A_,np.concatenate(I)
blob=[b''];size=0
def push(a):
    global size
    a=np.ascontiguousarray(a);b=a.tobytes();pad=(-size)%4;blob.append(b'\0'*pad);size+=pad;o=size;blob.append(b);size+=len(b);return o
q16=lambda a,k:np.clip(np.round(a*k),-32767,32767).astype(np.int16);q8=lambda a,k:np.clip(np.round(a*k),-127,127).astype(np.int8)
def four(a,b):return np.column_stack([a,b])
def write(A_,I):
    n=len(A_['p']);si,sw=top4(A_['W']);w=np.round(sw*255).astype(int);w[:,0]+=255-w.sum(1)
    # points in good order for the cache of the graphics card
    I=I.astype(np.uint32)
    fn_=q8(A_['nf']/2,127);hv_=q8(A_['h'],127/.16);fa_=q8(A_['a'],127/.05);fb_=q8(A_['b'],127/.05);fc_=q8(A_['c'],127/.02).astype(int);cc=((fc_[:,1]+128)*256+fc_[:,2]+128-32768).astype(np.int16)
    return dict(n=n,t=int(I.size),pos=push(four(q16(A_['p'],16000),(A_['part']+A_['slot']*64).astype(np.int16))),nor=push(four(q8(A_['n'],127),np.round(A_['ao']*127).astype(np.int8))),uv=push(np.round(np.clip(A_['uv'],0,1)*65535).astype(np.uint16)),si=push(si.astype(np.uint8)),sw=push(w.astype(np.uint8)),fem=push(four(q16(A_['f'],16000),cc)),g1=push(np.column_stack([fn_,hv_[:,:1]])),g2=push(np.column_stack([hv_[:,1:],fa_[:,:2]])),g3=push(np.column_stack([fa_[:,2:],fb_])),idx=push(I.astype(np.uint16)))
print('largest h,a,b,c,f',[np.abs(np.concatenate([o[k] for o in OUT])).max().round(3) for k in 'habcf'])
RES={l:make(l) for l in('hi','lo')};HD=dict(bones=BN,clips=CL,nf=NF,parts=PARTS,slots=S_,hi=write(*RES['hi']),lo=write(*RES['lo']))
MV={}
for x in 'mf':MV['R'+x],MV['T'+x]=build(x)
Q=Ro.from_matrix(MV['Rm'].reshape(-1,3,3)).as_quat();Q[Q[:,3]<0]*=-1;Qf=Ro.from_matrix(MV['Rf'].reshape(-1,3,3)).as_quat();Qf[Qf[:,3]<0]*=-1
HD['rot']=push(q16(Q,32767));HD['rotf']=push(q16(Qf,32767));HD['tr']=push(q16(MV['Tm'],10000));HD['trf']=push(q16(MV['Tf'],10000))
js=json.dumps(HD,separators=(',',':')).encode();js+=b' '*((-(len(js)+4))%4)
if __name__=='__main__':
    D=HERE+'../../';open(D+'models/people.bin','wb').write(struct.pack('<I',len(js))+js+b''.join(blob));print('people.bin',os.path.getsize(D+'models/people.bin'));save(D+'assets/people')

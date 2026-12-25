# Part of build.py: hats, glasses, phone, backpack, scarf and skirt, drawn with a few formulas.
# ---------- things to wear, drawn here (decimetres, on the man; carried over to the other figures) ----------
sk_=(R==0)&(np.arange(NV)<13380)&(M[:,1]>7.7);tr_=(np.isin(R,(2,3)))
def affine(D,m):X=np.column_stack([M[m],np.ones(m.sum())]);return np.linalg.lstsq(X,D[m],rcond=None)[0]
def carry(p,m):
    X=np.column_stack([p,np.ones(len(p))]);z=[X@affine(d_,m) for d_ in(F-M,(hvM+hvF)/2,dA,dB)];return z
def thing(p,t,uv,bone,m=sk_,tu=None):
    g=Var();g.p=np.asarray(p,float);g.t=np.asarray(t);g.uv=np.asarray(uv,float);g.tu=g.t if tu is None else tu;g.f,g.h,g.a,g.b=carry(g.p,m);g.c=g.p*0;g.W=np.tile(np.eye(NBN)[_I[bone]],(len(g.p),1)) if isinstance(bone,str) else bone;g.sex='b';g.dv=[];return g
def grid(nu,nv,fn,close=False):
    # surface over a grid, u goes round, v goes up; outside is to the right of up x round
    U,V=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1));p=np.array([fn(a,b) for a,b in zip(U.ravel(),V.ravel())]);i=np.arange(nv)[:,None]*(nu+1)+np.arange(nu)[None];i=i.ravel();t=np.concatenate([np.stack([i,i+1,i+nu+2],1),np.stack([i,i+nu+2,i+nu+1],1)]);return p,t,np.stack([U.ravel(),V.ravel()],1)
def join(*G):
    P=[];T=[];Q=[];n=0
    for p,t,q in G:P.append(p);T.append(t+n);Q.append(q);n+=len(p)
    return np.concatenate(P),np.concatenate(T),np.concatenate(Q)
def weldn(g):
    # normals across the seam of a closed ring
    k=np.unique(np.round(g.p/.004).astype(int),axis=0,return_inverse=True)[1].ravel();n=np.zeros((k.max()+1,3));q=normals(g.p,g.t);a=np.zeros((len(g.p),3));
    c=np.cross(g.p[g.t[:,1]]-g.p[g.t[:,0]],g.p[g.t[:,2]]-g.p[g.t[:,0]])
    for i in range(3):np.add.at(n,k[g.t[:,i]],c)
    n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);g.n=n[k];g.nf=g.n*0;return g
C0=np.array([0,8.05,.52])
def dome(rx,rz,top,base,pw=2.3,vmax=1.,wob=0):
    def fn(u,v):
        a=u*2*np.pi;x=np.sin(a)*rx;z=C0[2]+np.cos(a)*rz;yb=base(a) if callable(base) else 8.02+.27*z+base;t=v*vmax;s=(1-t**pw)**(1/pw);return np.array([x*s,yb+(top-yb)*t,C0[2]+(z-C0[2])*s])
    return fn
import math
# cap: six panels, a curved peak and a button
def capd(u,v):
    p=dome(.81,1.09,9.27,-.03,2.2)(u,v);k=abs(math.sin(u*2*math.pi*3));c=np.array([0,p[1],C0[2]]);return c+(p-c)*(1-.018*(1-k)**6*(v<.98))
def peak(up):
    def fn(u,v):
        a=(u-.5)*2.15;e=v;b=dome(.815,1.095,9.27,-.03,2.2)(a/(2*math.pi)%1,.03);w=math.cos(a/2.15*math.pi)**.55 if abs(u-.5)<.4999 else 0;return b+np.array([0,-.10*e-.16*(abs(u-.5)*2)**2*e*1.2-(0 if up else .035),.80*e*max(w,0)])
    return fn
cp_=join(grid(36,9,capd),grid(12,1,lambda u,v:np.array([.07*math.sin(u*6.2832)*(1-v),9.265+.04*v,C0[2]+.07*math.cos(u*6.2832)*(1-v)])));vis=grid(16,4,peak(True));vi2=grid(16,4,peak(False));vi2=(vi2[0],vi2[1][:,::-1],vi2[2])
piece(weldn(thing(*cp_,'Head')),'cap','hat','canvas',None,420,50);piece(weldn(thing(*join((vis[0],vis[1][:,::-1],vis[2]),(vi2[0],vi2[1][:,::-1],vi2[2])),'Head')),'cap','hat','canvas',None,150,16)
# beanie: ribbed, with a folded edge
def bean(u,v):p=dome(.86,1.15,9.42,.05,2.05)(u,v);return p
def cuff(u,v):
    p=dome(.865,1.155,9.42,.0,2.05)(u,0);q=(v-.5)*2;o=np.array([p[0],0,p[2]-C0[2]]);o/=np.linalg.norm(o);return p+o*(.075*(1-q**4))+np.array([0,.46*v-.05,0])
piece(weldn(thing(*grid(30,10,bean),'Head')),'beanie','extra','knit',None,420,46);piece(weldn(thing(*grid(30,4,cuff),'Head')),'beanie','white','knit',None,200,20)
def ball(c,r,n=12,m=7,sq=(1,1,1),wob=0):return grid(n,m,lambda u,v:np.array(c)+np.array([math.sin(u*2*math.pi)*math.sin(v*math.pi)*sq[0],-math.cos(v*math.pi)*sq[1],math.cos(u*2*math.pi)*math.sin(v*math.pi)*sq[2]])*r*(1+wob*math.sin(u*37+v*23)))
piece(weldn(thing(*ball((0,9.55,.40),.27,14,8,wob=.07),'Head')),'beanie','white','knit',None,170,12)
# topi: woven cotton, a little higher in front, with a crease on top
def topi(u,v):
    a=u*2*math.pi;s=1.0-.13*v;x=math.sin(a)*.80*s;z=C0[2]-.02+math.cos(a)*1.06*s;return np.array([x,8.20+.22*(z-C0[2])+v*(.98+.16*math.cos(a))+.03*math.sin(a*2+1)*v,z-.10*v])
def topt(u,v):b=topi(u,1.);c=np.array([0,b[1]-.10,b[2]*0+C0[2]-.12]);q=b+(c-b)*v;q[1]+=.06*math.sin(v*math.pi)-.05*v;return q
tp=grid(32,4,topi);tp=(tp[0],tp[1],tp[2]*np.array([1,1]));tt=grid(32,3,topt)
tp2=thing(*tp,'Head');tp2.uv=np.column_stack([tp[2][:,0],tp[2][:,1]*.98+.01]);piece(weldn(tp2),'topi','hat','topi',None,190,34);piece(weldn(thing(*tt,'Head')),'topi','hat','canvas',None,120,12)
# helmet: a smooth shell over the ears, dark edge and strap
def edge(a):c=math.cos(a);return 7.52+.98*max(0,(c+.15)/1.15)**.7*(1 if c>-.15 else 0)-.10*(c<-.15)*(-c)
def shell(u,v):return dome(1.02,1.30,9.52,edge,2.25)(u,v)
def rim(u,v):p=shell(u,0);a=v*2*math.pi;o=np.array([p[0],0,p[2]-C0[2]]);o/=np.linalg.norm(o);return p+o*(.035*math.cos(a)-.03)+np.array([0,.045*math.sin(a),0])
piece(weldn(thing(*grid(34,12,shell),'Head')),'helmet','hat','plain',None,560,60);piece(weldn(thing(*grid(34,5,rim),'Head')),'helmet','dark','plain',None,300,24)
def strip(path,w,th=.05,tw=None):
    # flat band along a path: points, outward directions
    P,N_=np.array(path[0]),np.array(path[1]);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);B_=np.cross(T,N_);B_/=np.linalg.norm(B_,axis=1,keepdims=True);w=np.broadcast_to(w,len(P))[:,None];c=[P-B_*w/2,P-B_*w/2+N_*th,P+B_*w/2+N_*th,P+B_*w/2,P-B_*w/2];p=np.stack(c,1).reshape(-1,3);n=len(P);t=[];q=[]
    for i in range(n):
        for k_ in range(5):q.append([(0,.1,.9,1,0)[k_],i/(n-1)])
    for i in range(n-1):
        for k_ in range(4):a=i*5+k_;t+=[[a,a+5,a+6],[a,a+6,a+1]]
    t=np.array(t);f_=t[2];nn=np.cross(p[f_[1]]-p[f_[0]],p[f_[2]]-p[f_[0]])
    if nn@N_[0]<0:t=t[:,::-1]
    return p,t,np.array(q)
a=np.linspace(-1,1,15);st=[np.array([.86*math.sin(x*math.pi/2),7.62-.93*math.cos(x*math.pi/2)**.75,.50+.62*math.cos(x*math.pi/2)]) for x in a];no=[np.array([p[0],p[1]-7.6,p[2]-.4])/np.linalg.norm([p[0],p[1]-7.6,p[2]-.4]) for p in st]
piece(weldn(thing(*strip((st,no),.13,.03),'Head')),'helmet','dark','plain',None,110,10)
# sunglasses
def lens(s):
    def fn(u,v):a=u*2*math.pi;r=v;x=math.copysign(abs(math.cos(a))**.72,math.cos(a))*.27*r;y=math.copysign(abs(math.sin(a))**.72,math.sin(a))*.20*r-.02*r*(1 if math.sin(a)<0 else -1)*0;X=s*(.315)+x;return np.array([X,8.055+y-.02*(x*s>0)*r*0,1.70-.30*(X/.6)**2*.62+.012*(1-r)])
    return fn
G=[]
for s in(1,-1):
    p,t,q=grid(20,2,lens(s));G.append((p,t if s>0 else t,q))
gl=join(*G);gn=weldn(thing(*gl,'Head'));fl_=gn.n[:,2].mean()<0
if fl_:gn.t=gn.t[:,::-1];gn.tu=gn.t;gn.n=-gn.n
piece(gn,'glasses','dark','plain',None,150,8)
def tube(path,r,n=5):
    P=np.array(path);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);up=np.array([0,1.,.01]);A=np.cross(T,up);A/=np.maximum(np.linalg.norm(A,axis=1,keepdims=True),1e-6);B_=np.cross(A,T);p=[];q=[];t=[]
    for i in range(len(P)):
        for k_ in range(n+1):a=k_/n*2*math.pi;p.append(P[i]+(A[i]*math.cos(a)+B_[i]*math.sin(a))*r);q.append([k_/n,i/(len(P)-1)])
    for i in range(len(P)-1):
        for k_ in range(n):a=i*(n+1)+k_;t+=[[a,a+1,a+n+2],[a,a+n+2,a+n+1]]
    return np.array(p),np.array(t),np.array(q)
G=[tube([lens(s)(u,1.0)+[0,0,.012] for u in np.linspace(0,1,17)],.022,4) for s in(1,-1)]+[tube([[-.06,8.10,1.735],[0,8.125,1.75],[.06,8.10,1.735]],.022,4)]+[tube([[s*.575,8.10,1.52],[s*.72,8.12,1.30],[s*.80,8.12,.95],[s*.80,8.10,.45],[s*.78,7.98,.22]],.024,4) for s in(1,-1)]
piece(weldn(thing(*join(*G),'Head')),'glasses','dark','plain',None,330,20,ao=0)
# phone in the right hand, the glass towards the face
jm=joints(M);wri,ind,pin=jm['wrist.R____head'],jm['finger2-1.R____head'],jm['finger5-1.R____head'];mi=(ind+pin)/2-wri;mi/=np.linalg.norm(mi);la=ind-pin;la-=mi*(la@mi);la/=np.linalg.norm(la);no_=np.cross(mi,la)
if no_@np.array([-1,0,0])>0:no_=-no_          # out of the palm, towards the body
def rbox(c,X,Y,Z,w,h,d,r,ex=4,n=16,m=7):
    def fn(u,v):a=u*2*math.pi;b=(v-.5)*math.pi;cu=lambda k,e:math.copysign(abs(k)**e,k);e=2/ex;x=cu(math.sin(a),e)*cu(math.cos(b),r);y=cu(math.cos(a),e)*cu(math.cos(b),r);z=cu(math.sin(b),r);return np.array(c)+np.array(X)*x*w/2+np.array(Y)*y*h/2+np.array(Z)*z*d/2
    return grid(n,m,fn)
ph=weldn(thing(*rbox((ind+pin)/2+mi*.25+no_*.20+la*.05,la,mi*.97+no_*.12,no_,.74,1.52,.10,.22,6,20,5),'PalmR'));ph.f=np.tile(rest('f')['PalmR']/S-rest('m')['PalmR']/S,(len(ph.p),1))
if ((ph.p-ph.p.mean(0))*ph.n).sum()<0:ph.t=ph.t[:,::-1];ph.tu=ph.t;ph.n=-ph.n
piece(ph,'phone','dark','plain',None,120,12)
# ---------- on the back and round the neck ----------
def solid(G):return [(g.p[g.t]) for g in G]
def cast(tri,o,d_):
    a,b_,c=tri[:,0],tri[:,1],tri[:,2];e1,e2=b_-a,c-a;h=np.cross(d_,e2);det=(e1*h).sum(1);ok=np.abs(det)>1e-9;f_=np.where(ok,1/np.where(ok,det,1),0);s_=o-a;u_=f_*(s_*h).sum(1);q=np.cross(s_,e1);v_=f_*(q@d_);t_=f_*(e2*q).sum(1);m=ok&(u_>=0)&(v_>=0)&(u_+v_<=1)&(t_>0);return t_[m].max() if m.any() else None
near=lambda p,G:np.concatenate([g.W for g in G])[cKDTree(np.concatenate([g.p for g in G])).query(p)[1]]
def straps(sex):
    G=[T_,SH] if sex=='m' else [FT_,BL];B=M if sex=='m' else F;tri=np.concatenate([g.p[g.t] for g in G]+[B[bdy.t][np.isin(rt,(2,)).all(1)]]);j_=joints(B);sh_=j_['upperarm01.L____head'];o=[]
    x0=.80 if sex=='m' else .66;cy=sh_[1]-1.05;cz=.25
    for s in(1,-1):
        P=[];N_=[]
        for a in np.linspace(-1.25,1.75,22):   # over the shoulder, from the back to the chest
            d_=np.array([s*.10*math.sin((a+1.25)/3*math.pi),math.cos(a),math.sin(a)]);d_/=np.linalg.norm(d_);og=np.array([s*x0*(1+.12*max(0,a-.6)),cy,cz]);r=cast(tri,og,d_);r=1. if r is None else r;P.append(og+d_*(r+.035));N_.append(d_)
        y0=P[-1][1]
        for k_ in np.linspace(.08,1,12):        # and under the arm back to the pack
            a=.42+k_*2.05;yy_=y0-1.25*math.sin(k_*1.5);d_=np.array([s*math.sin(a),0,math.cos(a)]);og=np.array([0,yy_,cz]);r=cast(tri[(np.abs(tri[:,:,0]).max(1)<2.6)],og,d_);r=1.3 if r is None else min(r,1.95);P.append(og+d_*(r+.03));N_.append(d_)
        P=np.array(P);
        for _ in range(3):P[1:-1]=P[1:-1]*.5+(P[:-2]+P[2:])*.25
        w=np.concatenate([np.full(24,.48),np.linspace(.42,.2,10)]);o.append(strip((P,N_),w,.09))
    return join(*o),(cy,cz,tri)
(sm_,ss,sq_),(cym,czm,trm)=straps('m');(sf_,_,_),(cyf,czf,trf)=straps('f')
def pg(p,pf,t,q,W):g=thing(p,t,q,W,tr_);g.f=pf-p;return weldn(g)
wst=near(sm_,[T_,SH]);wst=wst*np.array([1. if k in('Torso','Abdomen','Hips','Neck') or k.startswith('Shoulder') else 0 for k in BN]);wst/=np.maximum(wst.sum(1,keepdims=True),1e-6);wst[wst.sum(1)<.5]=np.eye(NBN)[_I['Torso']]
g_=pg(sm_,sf_,ss,sq_,wst)
piece(g_,'pack','extra','canvas',None,420,30)
def packs(tri,cy_,k):
    bz=min(-(cast(tri,np.array([0,y,.2]),np.array([0,0,-1.])) or .8)+.2 for y in(cy_-.6,cy_,cy_-1.6));c=np.array([0,cy_-.75,bz-.72*k]);X,Y,Z=[1,0,0],[0,1,0],[0,0,-1.]
    def shape(G,taper):p,t,q=G;y=(p[:,1]-c[1])/(2.1*k);p=p.copy();p[:,0]*=1-.10*np.clip(y,0,1)**2;p[:,2]+=.22*np.clip(y,0,1)**2*(p[:,2]<bz-.5);return p,t,q
    main=shape(rbox(c,X,Y,Z,2.75*k,4.1*k,1.45*k,.45,4,28,12),1);pock=rbox(c+np.array([0,-.75,-.72])*k,X,Y,Z,2.05*k,1.9*k,.62*k,.5,4,22,8);lid=rbox(c+np.array([0,1.45,-.30])*k,X,Y,Z,2.35*k,1.0*k,1.25*k,.5,4,22,8);hnd=tube([c+np.array(q)*k for q in([-.35,1.95,.35],[-.33,2.25,.38],[0,2.38,.40],[.33,2.25,.38],[.35,1.95,.35])],.06*k,5);return main,pock,lid,hnd
pm=packs(trm,cym,1.);pf=packs(trf,cyf,.92);TW=np.eye(NBN)[_I['Torso']]
for i,(hi_,lo_,sl) in enumerate(((420,50,'extra'),(230,18,'extra'),(200,14,'extra'),(60,0,'dark'))):
    p,t,q=pm[i];g_=pg(p,pf[i][0],t,q*np.array([2,2])%1.0001,np.tile(TW,(len(p),1)))
    if (g_.n*(g_.p-g_.p.mean(0))).sum()<0:g_.t=g_.t[:,::-1];g_.tu=g_.t;g_.n=-g_.n
    piece(g_,'pack',sl,'canvas',None,hi_,lo_)
# scarf: one turn with folds and two ends
def scarf(sex):
    B=M if sex=='m' else F;j_=joints(B);n0=j_['neck01____head']*.5+j_['neck02____head']*.5;k=1 if sex=='m' else .88;c=n0+np.array([0,.22,.12])*k
    def ring(u,v):
        a=u*2*math.pi;b=v*2*math.pi;R_=np.array([math.sin(a)*(1.0 if True else 1),0,math.cos(a)*1.02]);o=np.array([math.sin(a),0,math.cos(a)]);r=.23+.05*math.sin(a*3+b*2)+.045*math.sin(b*4+a*2);h=.31+.05*math.sin(a*2+1);p=c+R_*k*(.88+.10*math.cos(a))+o*math.cos(b)*r*k+np.array([0,math.sin(b)*h*k-.12*k-.30*math.cos(a)*k,0]);return p
    G=[grid(30,12,ring)];tri=trm if sex=='m' else trf
    for s,L_ in((.42,3.3),(-.30,2.7)):
        P=[];N_=[]
        for i in range(12):y=c[1]-.35*k-i/11*L_*k;x=s*k*(1+.12*math.sin(i*.5));r=cast(tri,np.array([x,y,.1]),np.array([0,0,1.]));z=.1+(r if r else 1.1)+.07;z=max(z,.98*k) if i<3 else z;P.append([x,y,z]);N_.append([.05*s,.0,1.])
        G.append(strip((P,np.array(N_)),.62*k,.09))
    return join(*G)
a_,b2,c2=scarf('m');f2=scarf('f')[0];w=np.clip((a_[:,1]-(joints(M)['neck01____head'][1]-.05))/.5,0,1)[:,None];ws=np.eye(NBN)[_I['Neck']]*w+TW*(1-w);g_=pg(a_,f2,b2,c2*np.array([1,1]),ws)
rg=len(grid(30,12,lambda u,v:np.zeros(3))[0]);v0=g_.p[:rg]-joints(M)['neck02____head']
if (g_.n[:rg]*v0*np.array([1,0,1])).sum()<0:
    m=(g_.t<rg).all(1);g_.t[m]=g_.t[m][:,::-1];g_.tu=g_.t;g_.n[:rg]*=-1
piece(g_,'scarf','white','knit',None,620,44)
# skirt: close at the hips, then falling in soft folds to the calf
def skirt(sex):
    B=M if sex=='m' else F;j_=joints(B);top=j_['upperleg01.L____head'][1]+(1.25 if sex=='f' else .9);kn_=j_['lowerleg01.L____head'][1];bot=kn_-1.35;b_=B[bdy.t][np.isin(rt,(2,3,7)).all(1)];o0=np.array([0,0,.30]);nu,nv=48,11
    ys=top+(bot-top)*(np.linspace(0,1,nv+1));Rm=np.zeros((nv+1,nu+1))
    for i,y in enumerate(ys):
        for k_ in range(nu+1):
            a=k_/nu*2*math.pi;d_=np.array([math.sin(a),0,math.cos(a)]);r=cast(b_,np.array([0,max(y,j_['upperleg01.L____head'][1]-.9),.30]),d_);Rm[i,k_]=(r or 1.2)
    Rm=np.maximum.accumulate(Rm,0);Rm=gf(Rm,(.8,1.5),mode=('nearest','wrap'));Rm[:,-1]=Rm[:,0];P=[]
    for i,y in enumerate(ys):
        t=i/nv
        for k_ in range(nu+1):
            a=k_/nu*2*math.pi;r=Rm[i,k_]*(1+.03*min(1,t*6))-.05+.13*min(1,t*7)+.95*max(0,t-.18)**1.15+(.13*math.cos(9*a+.7*math.sin(2*a))+.06*math.cos(16*a+1))*min(1,max(0,t-.12)*1.5);P.append([math.sin(a)*r,y+.05*math.cos(9*a)*t,.30+math.cos(a)*r*.92])
    i=np.arange(nv)[:,None]*(nu+1)+np.arange(nu)[None];i=i.ravel();t=np.concatenate([np.stack([i,i+nu+2,i+1],1),np.stack([i,i+nu+1,i+nu+2],1)]);U,V=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(1,0,nv+1));return np.array(P),t,np.stack([U.ravel()*4%1.00001,V.ravel()],1),np.repeat(np.linspace(0,1,nv+1),nu+1)
p,t,q,v_=skirt('m');pf_=skirt('f')[0];W_=np.zeros((len(p),NBN));rr=np.clip(.5+p[:,0]*.42,0,1);rr=rr*rr*(3-2*rr);dn=np.clip((v_-.10)/.32,0,1);lw=np.clip((v_-.62)/.38,0,1)*.45
W_[:,_I['Hips']]=1-dn*.92;W_[:,_I['HipHalfL']]=0
for s,r_ in(('L',rr),('R',1-rr)):hf=dn*(1-dn)*2;W_[:,_I['UpperLeg'+s]]=(dn*.92)*r_*(1-lw);W_[:,_I['LowerLeg'+s]]=dn*.92*r_*lw
g_=pg(p,pf_,t,q,W_)
if (g_.n*(g_.p*np.array([1,0,1]))).sum()<0:g_.t=g_.t[:,::-1];g_.tu=g_.t;g_.n=-g_.n
g_.tu=g_.t;piece(g_,'skirt','pants','skirt',None,900,80,nw=.8)

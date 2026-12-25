# paints the plants of the rainforest: assets/surf/jungle.webp (2048 x 1024, rgba) and the forest floor that surf.py packs
# every leaf has a height: veins lie deep, the blade bulges between them and curls at the rim; light from the upper left follows from it
import cv2,numpy as np,cairocffi as cairo,math,sys,os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/surf/')
def ctx(w,h):
    s=cairo.ImageSurface(cairo.FORMAT_A8,w,h);return s,cairo.Context(s)
def arr(s):
    s.flush();h,w,st=s.get_height(),s.get_width(),s.get_stride();return np.frombuffer(bytes(s.get_data()),np.uint8).reshape(h,st)[:,:w].astype(np.float32)/255
def tn(r,h,w,f,o=4):# soft noise 0..1
    s=np.zeros((h,w),np.float32);a=1;t=0
    for _ in range(o):
        g=r.random((max(2,int(f*h/w))+2,int(f)+2)).astype(np.float32);s+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC);t+=a;a*=.55;f*=2.1
    return np.clip(s/t,0,1)
def bez(p0,p1,p2,n=14):
    t=np.linspace(0,1,n)[:,None];return (1-t)**2*np.array(p0)+2*t*(1-t)*np.array(p1)+t*t*np.array(p2)
class Leaf:
    # outline and veins in units of the length, base at (0,0), tip at (1,0)
    def __init__(s,out,veins,holes=(),mid=.012):s.out,s.veins,s.holes,s.mid=out,veins,holes,mid
    def draw(s,L,seed,pal,bulge=1.,curl=.5,wear=.15,gloss=.10,vein=.35,sat=1.):
        r=np.random.default_rng(seed);o=np.array(s.out);x0,y0=o.min(0)-.03;x1,y1=o.max(0)+.03;w,h=int((x1-x0)*L),int((y1-y0)*L);q=lambda p:((p[0]-x0)*L,(p[1]-y0)*L)
        a,c=ctx(w,h);c.move_to(*q(o[0]))
        for p in o[1:]:c.line_to(*q(p))
        c.close_path();c.fill();c.set_operator(cairo.OPERATOR_CLEAR)
        for H in s.holes:
            c.move_to(*q(H[0]))
            for p in H[1:]:c.line_to(*q(p))
            c.close_path();c.fill()
        A=arr(a);v,c=ctx(w,h);c.set_line_cap(cairo.LINE_CAP_ROUND)
        for P,wd in s.veins:
            n=len(P)
            for i in range(n-1):c.set_line_width(max(.7,wd*L*(1-.7*i/n)));c.move_to(*q(P[i]));c.line_to(*q(P[i+1]));c.stroke()
        V=arr(v);d=cv2.distanceTransform((V<.4).astype(np.uint8),cv2.DIST_L2,5)/L;e=cv2.distanceTransform((A>.5).astype(np.uint8),cv2.DIST_L2,5)/L
        H=np.sqrt(np.clip(d,0,.03)/.03)*.010*bulge-V*.004+tn(r,h,w,5,3)*.05*curl-np.exp(-e/.018)*.012*curl+tn(r,h,w,60,2)*.0022
        H=cv2.GaussianBlur(H,(0,0),max(.6,L/900));gx=cv2.Sobel(H,cv2.CV_32F,1,0,ksize=3)*L/8*1.6;gy=cv2.Sobel(H,cv2.CV_32F,0,1,ksize=3)*L/8*1.6;l=np.sqrt(gx*gx+gy*gy+1);nx,ny,nz=-gx/l,-gy/l,1/l
        lit=np.clip(nx*-.42+ny*-.52+nz*.74,0,1);sp=np.clip(nx*-.25+ny*-.35+nz*.90,0,1)**26
        n1=tn(r,h,w,4,4);n2=tn(r,h,w,22,3);base,young,old=[np.array(k,np.float32) for k in pal];C=base*(.80+.42*n2[:,:,None]);k=np.clip((n1-.55)*2.2,0,1)[:,:,None]*.55;C=C*(1-k)+young*k
        k=np.clip(np.exp(-e/.02)*(.35+n1*.9)*wear*3+np.clip((tn(r,h,w,9,4)-.68)*7,0,1)*wear*3,0,1)[:,:,None];C=C*(1-k)+old*(.7+.5*n2[:,:,None])*k
        k=(V*vein)[:,:,None];C=C*(1-k)+(young*.75+np.array([70,120,120],np.float32)*.35)*k;C=C*(.42+.74*lit[:,:,None])+255*gloss*sp[:,:,None]*(.4+.6*n2[:,:,None]);g=C.mean(2,keepdims=True);C=g+(C-g)*sat
        return C.clip(0,255),A,(-x0*L,-y0*L),H
def feather(W,n,ang,wf,cut=0,r=None,lobes=None):# a leaf with a midrib and side veins; wf(t): half width
    T=np.linspace(0,1,90);up=[(t,-wf(t)) for t in T];dn=[(t,wf(t)) for t in T[::-1]];out=up+dn;v=[(np.array([(t,0) for t in np.linspace(0,.985,24)]),W*.055+.004)]
    for i in range(n):
        t=.03+.93*(i+.5)/n;w=wf(min(1,t+.05))
        for s in (-1,1):
            tt=t+(.35/n)*(s>0);e=min(.995,tt+w/math.tan(ang));v.append((bez((tt,0),(tt+(e-tt)*.45,s*w*.62),(e,s*wf(e)*.96)),W*.014+.0012))
    if cut and r is not None:
        H=[]
        for _ in range(cut):
            s=r.choice([-1,1]);t=.12+.8*r.random();w=wf(t);dp=.25+.72*r.random();e=min(.99,t+w/math.tan(ang));g=.004+.012*r.random();H.append([(t+(e-t)*(1-dp),s*w*(1-dp)),(e-g,s*w*1.2),(e+g*1.6,s*w*1.2)])
        return Leaf(out,v,H)
    return Leaf(out,v)
def heart(lob=.30,wide=.46,split=0,r=None):# elephant ear and split leaf: the stalk joins at (0,0), two lobes reach back
    P=[(0,.012),(-lob*.55,.05),(-lob*.98,.15),(-lob*.86,wide*.68),(-lob*.2,wide*.98),(.22,wide*.95),(.52,wide*.64),(.80,wide*.26),(1,0)];K=[]
    p=np.array(P)
    for i in range(len(p)-1):
        a=p[max(0,i-1)];b=p[i];c=p[i+1];d=p[min(len(p)-1,i+2)]
        for u in np.linspace(0,1,14,endpoint=False):K.append(tuple(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3)))
    up=[(x,-y) for x,y in K];out=up+[(1,0)]+K[::-1];v=[(np.array([(t,0) for t in np.linspace(0,.985,24)]),.022)];H=[]
    ends=[(-lob*.84,wide*.42),(-lob*.25,wide*.9),(.10,wide*.95),(.30,wide*.86),(.47,wide*.68),(.62,wide*.49),(.76,wide*.29),(.88,wide*.14)]
    for s in (-1,1):
        for i,(x,y) in enumerate(ends):
            st=0 if i<3 else (i-2)*.115;v.append((bez((st,0),(st+(x-st)*.35,s*y*.45),(x,s*y)),.0105))
            for u in (.35,.55,.75):# finer veins between them
                a=np.array([st+(x-st)*u,s*y*u]);x2,y2=ends[min(i+1,7)];b=np.array([x2*.96,s*y2*.93])*(.55+.45*u);v.append((bez(a,(a+b)/2+np.array([.02,0]),b),.0035))
        if split:
            for i in range(2,7):
                x,y=ends[i];x2,y2=ends[i+1];ex,ey=(x+x2)/2,(y+y2)/2;st=(max(0,i-2)+.5)*.115;dp=.50+.22*r.random();a=(st+(ex-st)*(1-dp),s*ey*(1-dp));g=.026+.016*r.random();H.append([(a[0]-.012,a[1]),(a[0]+.004,a[1]-s*.012),(a[0]+.016,a[1]),(ex+g*1.1,s*ey*1.3),(ex-g*1.1,s*ey*1.3)])
                if r.random()<.8:
                    cx,cy=st+(ex-st)*.24,s*ey*.24;H.append([(cx+math.cos(q)*.022+math.sin(q)*.0,cy+math.sin(q)*.011) for q in np.linspace(0,6.28,14)])
    return Leaf(out,v,H)
def put(I,A,Z,lf,x,y,ang,sc=1.,tone=1.,sh=.45,wrap=False,off=(3,4)):# lay a painted leaf down; what is below gets its shadow
    C,a,(bx,by),H=lf;ca,sa=math.cos(ang)*sc,math.sin(ang)*sc;M=np.array([[ca,-sa,0],[sa,ca,0]],np.float32);h,w=a.shape;cor=np.array([[0,0],[w,0],[0,h],[w,h]],np.float32)@M[:,:2].T;b=M[:,:2]@np.array([bx,by]);lo=np.floor(cor.min(0)-b+np.array([x,y])-9).astype(int);hi=np.ceil(cor.max(0)-b+np.array([x,y])+9).astype(int)
    M[:,2]=np.array([x,y])-b-lo;W2,H2=hi-lo;fl=cv2.INTER_AREA if sc<.7 else cv2.INTER_LINEAR
    if sc<.6:k=max(1,int(1/sc/1.3));a=cv2.blur(a,(k,k));C=cv2.blur(C,(k,k))
    c2=cv2.warpAffine(C,M,(W2,H2),flags=fl);m2=cv2.warpAffine(a,M,(W2,H2),flags=fl);z2=cv2.warpAffine(H.astype(np.float32),M,(W2,H2),flags=fl)
    s2=cv2.GaussianBlur(np.roll(m2,off,(1,0)),(0,0),3.2)*sh;S,T=A.shape
    for oy in ((-S,0,S) if wrap else (0,)):
        for ox in ((-T,0,T) if wrap else (0,)):
            X0,Y0=lo[0]+ox,lo[1]+oy;a0,b0=max(0,X0),max(0,Y0);a1,b1=min(T,X0+W2),min(S,Y0+H2)
            if a1<=a0 or b1<=b0:continue
            q=(slice(b0-Y0,b1-Y0),slice(a0-X0,a1-X0));t=(slice(b0,b1),slice(a0,a1));mm=m2[q][:,:,None];I[t]=I[t]*(1-s2[q][:,:,None]*(1-mm));I[t]=I[t]*(1-mm)+c2[q]*tone*mm;A[t]=np.maximum(A[t],m2[q])
            if Z is not None:Z[t]=Z[t]*(1-m2[q])+(Z[t]*.35+.05+z2[q])*m2[q]
# colours in blue, green, red
GREEN=((26,74,50),(38,112,88),(42,92,122));DEEP=((25,62,40),(34,98,70),(36,70,96));FRESH=((28,96,68),(44,138,110),(54,120,150));BLUE=((40,80,48),(54,110,78),(52,92,110))
DEAD=[((44,74,104),(58,104,146),(24,40,58)),((38,58,86),(52,86,124),(22,34,48)),((64,98,128),(92,136,170),(40,60,80)),((30,52,96),(40,76,140),(22,32,50)),((46,96,120),(60,130,160),(30,56,76)),((34,44,60),(48,66,88),(18,26,36))]
def lance(w=.17,n=9,p=.75):return feather(w,n,.85,lambda t:w*max(0,math.sin(math.pi*min(1,max(0,t))**p))**.85+.0015)
def fern(L=2000,H=760):
    I=np.zeros((H,L,3),np.float32);A=np.zeros((H,L),np.float32);r=np.random.default_rng(3);n=30
    # one pinna: a narrow leaf cut into teeth that lie close together
    def wf(t):e=.115*(1-t)**.62*min(1,t*9+.25);return e*(.40+.60*abs(math.sin(t*math.pi*17))**.55)
    P=[feather(.09,17,.95,wf).draw(820,40+i,(GREEN,DEEP,GREEN,FRESH)[i],bulge=1.2,curl=.5,wear=.10,gloss=.05,vein=.30) for i in range(4)]
    for ly in (0,1):
        for i in range(n):
            t=(i+.5)/n;x=L*(.05+.925*t);ln=H*.56*(math.sin(math.pi*min(1,t*.93+.10))**.75)*(.94+.1*r.random())+6
            for s in (-1,1):
                if (i+(s>0))%2!=ly:continue
                a=s*(1.32-.52*t+r.normal(0,.035));put(I,A,None,P[int(r.integers(4))],x,H/2,a,ln/820,(.84 if ly==0 else 1.02)*(.9+.2*r.random()),.5)
    sf,c=ctx(L,H);c.move_to(0,H*.489);c.line_to(L*.985,H*.4985);c.line_to(0,H*.511);c.close_path();c.fill();m=arr(sf)[:,:,None];I=I*(1-m)+np.array([44,74,70],np.float32)*(.8+.3*np.linspace(1,0,H)[:,None,None])*m;A=np.maximum(A,m[:,:,0]);return I,A
def one(lf,L,W,H,x,y,ang=0,**k):
    I=np.zeros((H,W,3),np.float32);A=np.zeros((H,W),np.float32);put(I,A,None,lf.draw(L,**k),x,y,ang);return I,A
def seedling(S=1024):# a young plant with long shining leaves, darker inside
    r=np.random.default_rng(31);I=np.zeros((S,S,3),np.float32);A=np.zeros((S,S),np.float32);P=[lance(.15+.05*(i%3),10,.8).draw(560,70+i,(DEEP,GREEN,BLUE,GREEN,FRESH)[i%5],curl=.9,wear=.16,gloss=.12) for i in range(6)];sf,c=ctx(S,S);c.set_line_cap(cairo.LINE_CAP_ROUND);J=[]
    for k in range(7):
        a=-math.pi/2+(k-3)*.27+r.normal(0,.06);x,y=S*.5,S*.99;L=S*(.86-.10*abs(k-3))*(.85+.2*r.random())
        for i in range(9):
            a+=r.normal(0,.05)+(k-3)*.022;x1,y1=x+math.cos(a)*L/9,y+math.sin(a)*L/9;c.set_line_width(S*.0075*(1-i/12));c.move_to(x,y);c.line_to(x1,y1);c.stroke();x,y=x1,y1
            if i>1:
                for s in (-1,1):J.append((x,y,a+s*(.75+.35*r.random()),i))
        J.append((x,y,a,10))
    m=arr(sf)[:,:,None];I=np.array([44,66,58],np.float32)*m;A=m[:,:,0].copy();r.shuffle(J);n=len(J)
    for i,(x,y,a,k) in enumerate(J):
        L=S*(.15+.10*r.random())*(1 if k<10 else 1.1);ex,ey=x+math.cos(a)*L,y+math.sin(a)*L
        if min(ex,ey,S-ex,S-ey)<8:continue
        put(I,A,None,P[int(r.integers(6))],x,y,a,L/560,.62+.66*i/n*(.8+.4*r.random()),.5)
    return I,A
def hang(S=1024):# a curtain of thin roots and small leaves
    r=np.random.default_rng(8);I=np.zeros((S,S,3),np.float32);A=np.zeros((S,S),np.float32);P=[lance(.26,6,.7).draw(260,90+i,(GREEN,DEEP,FRESH)[i%3],curl=.8,gloss=.10) for i in range(3)]
    for k in range(34):
        x=S*(.03+.94*(k+r.random()*.8)/34);L=S*(.35+.64*r.random()**.7);y=0;a=math.pi/2+r.normal(0,.05);n=int(L/16);pts=[(x,y)]
        for i in range(n):a+=(math.pi/2-a)*.12+r.normal(0,.05);x+=math.cos(a)*16;y+=math.sin(a)*16;pts.append((x,y))
        t=.55+.6*r.random();col=np.array([(48,70,84),(40,66,58),(58,84,96)][k%3],np.float32)*t;p=np.int32(np.array(pts)*16);m=np.zeros((S,S),np.float32);cv2.polylines(m,[p],False,1.,int(3+3*r.random()),cv2.LINE_AA,4);I[:]=I*(1-m[:,:,None])+col*m[:,:,None];A=np.maximum(A,m)
        if k%5<3:
            for i in range(2,n):
                if r.random()<.62:q=pts[i];put(I,A,None,P[int(r.integers(3))],q[0],q[1],math.pi/2+r.choice([-1,1])*(.5+.5*r.random()),(34+26*r.random())/260,.6+.6*r.random(),.4,off=(1,2))
    return I,A
def bleed(I,A):# colour spreads under the transparent part, so no dark rim appears when it is made smaller
    I=I.copy();m=(A>.35).astype(np.float32);c=I*m[:,:,None];w=m.copy();o=np.where(m[:,:,None]>0,I,0);have=m>0
    for s in (2,4,8,16,32,64):
        b=cv2.GaussianBlur(c,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s);q=b/np.maximum(bw,1e-5)[:,:,None];new=(~have)&(bw>1e-3);o[new]=q[new];have|=new
    o[~have]=c.sum((0,1))/max(w.sum(),1);return o
def atlas():
    T=np.zeros((1024,2048,4),np.uint8);r=np.random.default_rng(5)
    def lay(IA,x,y,w,h):
        I,A=IA;I=cv2.resize(bleed(I,A),(w,h),interpolation=cv2.INTER_AREA);A=cv2.resize(A,(w,h),interpolation=cv2.INTER_AREA);T[y:y+h,x:x+w,:3]=I.clip(0,255);T[y:y+h,x:x+w,3]=(A*255).clip(0,255)
    lay(fern(2048,768),0,0,1024,384)
    bw=lambda t:.118*min(1,(t+.012)*7)**.5*(1-max(0,(t-.62)/.38)**2.6)**.6+.001
    lay(one(feather(.09,44,1.12,bw,15,r),2010,2048,512,14,256,seed=6,pal=FRESH,bulge=.8,curl=.5,wear=.16,gloss=.10,vein=.30),1024,0,1024,256)
    st=lambda t:.052*(1-t**2.4)**.8*min(1,t*3+.55)+.001
    lay(one(feather(.03,3,.12,st),2010,2048,256,14,128,seed=9,pal=BLUE,bulge=1.2,curl=.35,wear=.2,gloss=.10,vein=.16),1024,256,1024,128)
    lay(one(heart(.30,.40),740,1024,1024,512,262,math.pi/2,seed=12,pal=GREEN,bulge=.85,curl=.8,wear=.12,gloss=.13,vein=.45),0,384,512,512)
    lay(one(heart(.28,.46,1,np.random.default_rng(4)),740,1024,1024,512,248,math.pi/2,seed=15,pal=DEEP,bulge=.8,curl=.7,wear=.08,gloss=.16,vein=.42),512,384,512,512)
    lay(seedling(),1024,384,512,512);lay(hang(),1536,384,512,512)
    for i in range(16):
        w=.16+.16*r.random();lf=lance(w,8+i%4,.7+.4*r.random());I,A=one(lf,470,512,512,42,256,seed=200+i,pal=DEAD[i%6] if i%8 else FRESH,bulge=1.3,curl=1.5,wear=.35,gloss=.05,vein=.4);lay((I,A),i*128,896,128,128)
    return T
def floor(N=1024):# fallen leaves of all ages on dark soil, tileable; returns colour, normal (x, y) and roughness in the order surf.py uses
    r=np.random.default_rng(17);D='/home/claude/dl/env/package/asset/forrest_ground_03_2k_jpg/forrest_ground_03_';I=cv2.resize(cv2.imread(D+'diff_2k.jpg'),(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)*np.array([.42,.44,.46],np.float32);A=np.zeros((N,N),np.float32);Z=np.zeros((N,N),np.float32);R=np.full((N,N),.86,np.float32)
    P=[lance(.15+.03*(i%6),7+i%5,.65+.1*(i%5)).draw(300,300+i,DEAD[i%6],bulge=1.4,curl=1.7,wear=.4,gloss=.05,vein=.42) for i in range(18)]+[lance(.2,8,.8).draw(300,340+i,(GREEN,FRESH,((40,110,150),(60,160,190),(40,70,110)))[i],curl=1.2,wear=.4) for i in range(3)]
    n=1500
    for i in range(n):
        t=i/n;k=int(r.integers(18)) if r.random()<.985 or t<.6 else 18+int(r.integers(3));L=(34+58*r.random()**1.4)*(1 if t<.7 else 1.15);put(I,A,Z,P[k],r.random()*N,r.random()*N,r.random()*6.283,L/300,(.34+.70*t)*(.82+.36*r.random()),.62,True,(2,3))
        if i%46==0:# twigs
            x,y,a=r.random()*N,r.random()*N,r.random()*6.28;q=[]
            for _ in range(9):q.append((x,y));a+=r.normal(0,.22);x+=math.cos(a)*(9+9*r.random());y+=math.sin(a)*12
            w=2+int(r.integers(3))
            for ox in (-N,0,N):
                for oy in (-N,0,N):
                    p=np.int32((np.array(q)+[ox,oy])*16)
                    if p.max()<0 or p.min()>N*16:continue
                    m=np.zeros((N,N),np.float32);cv2.polylines(m,[p],False,1.,w,cv2.LINE_AA,4);s=cv2.GaussianBlur(np.roll(m,(3,2),(0,1)),(0,0),2)*.6;m=m[:,:,None];I=I*(1-s[:,:,None]*(1-m));I=I*(1-m)+np.array([46,62,78],np.float32)*(.6+.5*r.random())*m;Z=Z*(1-m[:,:,0])+(Z*.4+.09)*m[:,:,0]
    Z=cv2.GaussianBlur(np.pad(Z,8,'wrap'),(0,0),1.1)[8:-8,8:-8];gx=(np.roll(Z,-1,1)-np.roll(Z,1,1))*15;gy=(np.roll(Z,-1,0)-np.roll(Z,1,0))*15;l=np.sqrt(gx*gx+gy*gy+1);big=cv2.GaussianBlur(np.pad(I.mean(2),200,'wrap'),(0,0),60)[200:-200,200:-200];I*=(big.mean()/big)[:,:,None]**.8
    return I.clip(0,255).astype(np.uint8),np.dstack([(R*255).astype(np.uint8),((gy/l*.5+.5)*255).astype(np.uint8),((-gx/l*.5+.5)*255).astype(np.uint8)])
if __name__=='__main__':
    if len(sys.argv)>1:c,n=floor();cv2.imwrite(sys.argv[1]+'floor_c.png',c);cv2.imwrite(sys.argv[1]+'floor_n.png',n)
    T=atlas();cv2.imwrite(OUT+'jungle.webp',T,[cv2.IMWRITE_WEBP_QUALITY,82]);print(os.path.getsize(OUT+'jungle.webp')//1024,'KB')
    a=T[:,:,3:]/255.;cv2.imwrite('/home/claude/shots/jg.jpg',(T[:,:,:3]*a+np.array([200,180,165])*(1-a)).astype(np.uint8))

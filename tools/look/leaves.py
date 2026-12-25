# foliage atlas 2048x1024 rgba: two broadleaf twigs, a spruce bough, a tuft of grass (512 each, upper row), a palm frond (1024x384) and a flowering twig below
import cv2,numpy as np,cairocffi as cairo,math
rng=np.random.default_rng(12)
import jungle as jg
# leaves painted by jungle.py: long ones, broad ones, some gone yellow
LEAF={k:[jg.lance(.17+.035*(i%4),8+i%3,.72+.08*(i%3)).draw(320,500+i,p[i%len(p)],bulge=.9,curl=1.,wear=.14,gloss=.09,vein=.34) for i in range(10)] for k,p in {'g':(jg.GREEN,jg.DEEP,jg.GREEN,jg.FRESH),'d':(jg.DEEP,jg.BLUE,jg.DEEP,jg.GREEN),'a':(((36,72,132),(44,104,168),(30,52,96)),((40,96,150),(56,130,182),(30,60,100)),((34,56,122),(46,84,160),(26,40,80)),((44,92,104),(56,120,130),(34,70,110)))}.items()}
def stems(S,segs,col=(74,96,110)):
    I=np.zeros((S,S,3),np.float32);A=np.zeros((S,S),np.float32)
    for x0,y0,x1,y1,w in segs:cv2.line(A,(int(x0*16),int(y0*16)),(int(x1*16),int(y1*16)),1.,max(1,int(w)),cv2.LINE_AA,4)
    I[:]=np.array(col,np.float32)*.8;return I,A
def twig(S,seed,n=9,size=.115,kind='g',flower=None):
    global rng;rng=np.random.default_rng(seed);segs=[];pts=[]
    def grow(x,y,a,L,w,d):
        st=6
        for i in range(st):
            a+=rng.normal(0,.10);x1=x+math.cos(a)*L/st;y1=y+math.sin(a)*L/st;segs.append((x,y,x1,y1,w*(1-i/st*.5)));x,y=x1,y1;pts.append((x,y,a,d))
            if d<2 and i>0 and rng.random()<.92:
                for sd in ([-1,1] if rng.random()<.6 else [rng.choice([-1,1])]):grow(x,y,a+sd*(.65+rng.random()*.45),L*(.52-.05*i)*(1 if d==0 else .7),w*.55,d+1)
    grow(S*.5,S*.985,-math.pi/2,S*.80,S*.012,0);I,A=stems(S,segs);P=[]
    for x,y,a,d in pts:
        for q in range(4 if d else 2):P.append((x+rng.normal(0,S*.022),y+rng.normal(0,S*.022),a+rng.normal(0,.95),d))
    rng.shuffle(P)
    for i,(x,y,a,d) in enumerate(P):
        L=S*size*(.72+rng.random()*.6);ex,ey=x+math.cos(a)*L,y+math.sin(a)*L
        if min(ex,ey,S-ex,S-ey)<S*.012:continue
        t=.50+.62*(i/len(P))*(.7+.6*rng.random())
        jg.put(I,A,None,LEAF[kind][int(rng.integers(10))],x,y,a,L/320,t,.5,off=(3,5))
        if flower is not None and rng.random()<.5:
            r=int(S*.018*(.8+rng.random()*.6));c=np.array(flower)*(.8+.35*rng.random())
            for z in range(5):
                q=z*1.2566+rng.random();cx,cy=int(ex+math.cos(q)*r*.9),int(ey+math.sin(q)*r*.9);cv2.circle(A,(cx,cy),r,1.,-1,cv2.LINE_AA);cv2.circle(I,(cx,cy),r,tuple(float(v) for v in c*(.85+.05*z)),-1,cv2.LINE_AA)
            cv2.circle(I,(int(ex),int(ey)),max(1,r//2),(60.,190.,230.),-1,cv2.LINE_AA)
    return I,A
def cv(S,W=None):
    sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W or S,S);return sf,cairo.Context(sf)
def out(sf):
    a=np.frombuffer(bytes(sf.get_data()),np.uint8).reshape(sf.get_height(),sf.get_width(),4).astype(np.float32);al=a[:,:,3]/255;return a[:,:,:3]/np.maximum(al,1e-3)[:,:,None],al
def spruce(S):
    r=np.random.default_rng(3);sf,c=cv(S);c.set_line_cap(cairo.LINE_CAP_ROUND)
    def bough(x,y,a,L,w,d):
        n=int(L/S*170);px,py=x,y
        for i in range(n):
            t=i/n;a+=r.normal(0,.012);x1=px+math.cos(a)*L/n;y1=py+math.sin(a)*L/n
            c.set_source_rgb(.22,.16,.11);c.set_line_width(w*(1-t*.7));c.move_to(px,py);c.line_to(x1,y1);c.stroke()
            for q in range(5):
                sd=r.choice([-1,1]);b=a+sd*(.5+r.random()*.75);nl=S*.034*(.75+r.random()*.5)*(1-t*.35);g=.55+.6*r.random();c.set_source_rgb(.115*g+.02,.205*g+.02,.105*g+.015);c.set_line_width(S*.0036);c.move_to(x1,y1);c.line_to(x1+math.cos(b)*nl,y1+math.sin(b)*nl);c.stroke()
            if d==0 and i>n*.07 and i%6==0:
                for sd in (-1,1):bough(x1,y1,a+sd*(.8+r.random()*.2),L*.44*(1-t)**.8+S*.03,w*.5,1)
            px,py=x1,y1
    bough(S*.5,S*.98,-math.pi/2,S*.93,S*.014,0);return out(sf)
def tuft(S):
    r=np.random.default_rng(5);sf,c=cv(S);c.set_line_cap(cairo.LINE_CAP_ROUND)
    for i in range(210):
        x=S*(.5+r.normal(0,.13));a=r.normal(0,.34)+(x/S-.5)*1.1;L=S*(.45+r.random()*.48);w=S*(.006+.007*r.random());ex=x+math.sin(a)*L;ey=S*.995-math.cos(a)*L;bx=x+math.sin(a*.35)*L*.6;by=S*.995-L*.62;t=.5+.6*i/210*(.7+.5*r.random());dry=max(0,r.normal(0,.35))
        g=cairo.LinearGradient(x,S,ex,ey);g.add_color_stop_rgb(0,.10*t,.13*t,.045*t);g.add_color_stop_rgb(1,(.27+.3*dry)*t,(.36+.12*dry)*t,.10*t);c.set_source(g);c.move_to(x-w,S);c.curve_to(bx-w,by,bx-w*.5,by,ex,ey);c.curve_to(bx+w*.6,by,bx+w,by,x+w,S);c.close_path();c.fill()
    return out(sf)
def frond(H,W):
    r=np.random.default_rng(9);sf,c=cv(H,W);n=66
    for ly in (0,1):
        for i in range(n):
            t=(i+.5)/n;x=W*(.02+.95*t);y=H*.5;L=H*.50*(math.sin(min(1,t*1.02+.10)*math.pi)**.55)*(.93+r.random()*.1);
            for sd in (-1,1):
                a=(.98-.55*t)+r.normal(0,.05);ex=x+math.cos(a)*L*.95;ey=y+sd*math.sin(a)*L*1.12;ey=min(max(ey,H*.012),H*.988);w=W*.0072*(1-.35*t);g=cairo.LinearGradient(x,y,ex,ey);k=(.62+.5*r.random())*(.82 if ly==0 else 1.05);dr=.25*max(0,r.normal(0,.7))
                g.add_color_stop_rgb(0,.17*k,.24*k,.075*k);g.add_color_stop_rgb(.6,.20*k,.30*k,.09*k);g.add_color_stop_rgb(1,(.32+dr)*k,(.34+dr*.5)*k,.12*k);c.set_source(g);mx=(x+ex)/2+math.sin(a)*w*1.4;my=(y+ey)/2-sd*math.cos(a)*w*1.4;c.move_to(x,y);c.curve_to(mx,my,mx,my,ex,ey);mx=(x+ex)/2-math.sin(a)*w*1.4;my=(y+ey)/2+sd*math.cos(a)*w*1.4;c.curve_to(mx,my,mx,my,x,y);c.close_path();c.fill()
    g=cairo.LinearGradient(0,0,W,0);g.add_color_stop_rgb(0,.42,.40,.2);g.add_color_stop_rgb(1,.33,.38,.15);c.set_source(g);c.move_to(0,H*.478);c.line_to(W*.985,H*.499);c.line_to(0,H*.522);c.close_path();c.fill();return out(sf)
bleed=jg.bleed
T=np.zeros((1024,2048,4),np.uint8)
def lay(IA,x,y,w,h):
    I,A=IA;I=bleed(I,A);I=cv2.resize(I,(w,h),interpolation=cv2.INTER_AREA);A=cv2.resize(A,(w,h),interpolation=cv2.INTER_AREA);T[y:y+h,x:x+w,:3]=I.clip(0,255);T[y:y+h,x:x+w,3]=(A*255).clip(0,255)
lay(twig(1024,21,size=.078),0,0,512,512);lay(twig(1024,8,size=.066,kind='d'),512,0,512,512);lay(spruce(1024),1024,0,512,512);lay(tuft(1024),1536,0,512,512)
lay(frond(768,2048),0,512+64,1024,384);lay(twig(1024,33,size=.078,flower=(150,120,232)),1024,512,512,512);lay(twig(1024,77,size=.088,kind='a'),1536,512,512,512)
# brightness of each picture (mean of what is not transparent, linear): the tints in the code were chosen for these
AIM={(0,0):.096,(512,0):.086,(1024,512):.19,(1536,512):.09}
def bright(x,y,w,h):
    c=T[y:y+h,x:x+w,:3].astype(np.float32)/255;m=T[y:y+h,x:x+w,3]>110;l=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);return float((l@np.array([.0722,.7152,.2126],np.float32))[m].mean())
for (x,y),v in AIM.items():
    b=bright(x,y,512,512);k=(v/b)**(1/2.2);T[y:y+512,x:x+512,:3]=(T[y:y+512,x:x+512,:3]*k).clip(0,255);print((x,y),round(b,4),'->',round(bright(x,y,512,512),4))
O=jg.OUT+'leaves.webp';cv2.imwrite(O,T,[cv2.IMWRITE_WEBP_QUALITY,82]);import os;print(os.path.getsize(O)//1024,'KB',[round(float((T[y:y+512,x:x+512,3]>110).mean()),2) for y in (0,512) for x in (0,512,1024,1536)])
a=T[:,:,3:]/255.;cv2.imwrite('/home/claude/shots/lv.jpg',(T[:,:,:3]*a+np.array([215,190,170])*(1-a)).astype(np.uint8))

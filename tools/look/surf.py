# packs surfaces: colour (rgb) and nrm (normal x, normal y, roughness), 512 px, tileable
import cv2,numpy as np,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import jungle
A='/home/claude/dl/env/package/asset/';F='/home/claude/dl/tex/';N=512
rd=lambda p,g=1:cv2.imread(p,cv2.IMREAD_COLOR if g else 0)
def fit(im):return cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA)
def hav(d,b,dx=False):
    c=fit(rd(f'{A}{d}/{b[0]}'));n=fit(rd(f'{A}{d}/{b[1]}'));r=fit(rd(f'{A}{d}/{b[2]}',0));ao=fit(rd(f'{A}{d}/{b[3]}',0)) if len(b)>3 else None
    if dx:n[:,:,1]=255-n[:,:,1]
    if ao is not None:c=(c.astype(np.float32)*(.45+.55*ao[:,:,None]/255.)).clip(0,255).astype(np.uint8)
    return c,np.dstack([r,n[:,:,1],n[:,:,2]])   # bgr order: b=rough g=ny r=nx
def fto(k):
    c=fit(rd(f'{F}{k}_0.webp'));n=fit(rd(f'{F}{k}_1.webp'));m=fit(rd(f'{F}{k}_2.webp'));ao=m[:,:,2:3]/255.
    return (c*(.4+.6*ao)).clip(0,255).astype(np.uint8),np.dstack([m[:,:,1],n[:,:,1],n[:,:,2]])
rng=np.random.default_rng(4)
def tn(f,o=4):# tileable noise 0..1
    s=np.zeros((N,N),np.float32);a=1;t=0
    for _ in range(o):
        g=rng.random((f,f),np.float32);g=np.pad(g,((0,1),(0,1)),'wrap');y=np.linspace(0,f,N,endpoint=False);i=y.astype(int);u=y-i;u=u*u*(3-2*u)
        c=(g[i][:,i]*(1-u)[:,None]+g[i+1][:,i]*u[:,None])*(1-u)[None]+(g[i][:,i+1]*(1-u)[:,None]+g[i+1][:,i+1]*u[:,None])*u[None];s+=a*c;t+=a;a*=.55;f*=2
        if f>N:break
    return s/t
def nr(h,k):gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(gx*gx+gy*gy+1);return ((-gx/l*.5+.5)*255).astype(np.uint8),((gy/l*.5+.5)*255).astype(np.uint8)
def asphalt():
    st=rng.random((N,N),np.float32);b=cv2.GaussianBlur(np.pad(st,8,'wrap'),(0,0),.8)[8:-8,8:-8];b=(b-b.min())/(b.max()-b.min());big=tn(4,5);mid=tn(24,3)
    # stones: bright and dark grains in black binder
    g=np.clip((b-.52)*5,0,1);d=np.clip((.42-b)*5,0,1);v=.36+.13*(big-.5)+.1*(mid-.5)+.17*g-.13*d
    x=np.linspace(0,2*np.pi,N,endpoint=False);w=tn(5,5);cr=np.abs(w-.5);ck=np.clip(1-cr/.0045,0,1)*(tn(3,2)>.52);v=v*(1-.55*ck)
    c=np.dstack([v*1.02,v,v*.985]);h=b*.8+g*.5-ck*1.2;nx,ny=nr(h,1.5);return (c*255).clip(0,255).astype(np.uint8),np.dstack([((.86-.12*g)*255).astype(np.uint8),ny,nx])
def sand():
    c,n=hav('Snow003_2K-JPG',['Snow003_2K_Color.jpg','Snow003_2K_Normal.jpg','Snow003_2K_Roughness.jpg']);l=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32);l=l/l.mean();s=rng.random((N,N),np.float32);v=l*(.93+.14*s)*(.94+.12*tn(6,4))
    o=np.dstack([v*150,v*184,v*208]).clip(0,255).astype(np.uint8);n[:,:,0]=225;return o,n
L=[('asphalt',asphalt),('paving',lambda:fto('floor.concrete')),('plaster',lambda:fto('wall.plaster-white')),('brick',lambda:fto('wall.brick-red')),('brickw',lambda:fto('wall.brick-white')),('concrete',lambda:fto('wall.concrete')),('stone',lambda:fto('wall.stone')),
 ('grass',lambda:hav('aerial_grass_rock_2k_jpg',['aerial_grass_rock_diff_2k.jpg','aerial_grass_rock_nor_2k.jpg','aerial_grass_rock_rough_2k.jpg','aerial_grass_rock_ao_2k.jpg'])),
 ('forest',lambda:hav('forrest_ground_03_2k_jpg',['forrest_ground_03_diff_2k.jpg','forrest_ground_03_nor_2k.jpg','forrest_ground_03_rough_2k.jpg','forrest_ground_03_AO_2k.jpg'])),
 ('rock',lambda:hav('rock_05_2k_jpg',['rock_05_diff_2k.jpg','rock_05_nor_2k.jpg','rock_05_rough_2k.jpg','rock_05_ao_2k.jpg'])),('sand',sand),
 ('planks',lambda:hav('brown_planks_04_2k_jpg',['brown_planks_04_diff_2k.jpg','brown_planks_04_nor_2k.jpg','brown_planks_04_rough_2k.jpg','brown_planks_04_ao_2k.jpg'])),
 ('bark',lambda:hav('bark_brown_02_2k_jpg',['bark_brown_02_diff_2k.jpg','bark_brown_02_nor_2k.jpg','bark_brown_02_rough_2k.jpg','bark_brown_02_ao_2k.jpg'])),
 ('snow',lambda:hav('Snow003_2K-JPG',['Snow003_2K_Color.jpg','Snow003_2K_Normal.jpg','Snow003_2K_Roughness.jpg'])),
 ('litter',lambda:tuple(fit(x) for x in jungle.floor(1024))),('mossy',lambda:hav('mossy_rock_2k_jpg',['mossy_rock_diff_2k.jpg','mossy_rock_nor_2k.jpg','mossy_rock_rough_2k.jpg','mossy_rock_ao_2k.jpg']))]
# does the older set use OpenGL normals? compare with the height map of the rock
d=cv2.resize(rd(A+'rock_05_2k_jpg/rock_05_disp_2k.jpg',0),(N,N),interpolation=cv2.INTER_AREA).astype(np.float32);n=fit(rd(A+'rock_05_2k_jpg/rock_05_nor_2k.jpg')).astype(np.float32)
gy=np.roll(d,-1,0)-np.roll(d,1,0);gx=np.roll(d,-1,1)-np.roll(d,1,1);print('green vs slope down the picture',np.corrcoef(gy.ravel(),n[:,:,1].ravel())[0,1].round(3),'(+ = OpenGL)  red',np.corrcoef(-gx.ravel(),n[:,:,2].ravel())[0,1].round(3))
C=[];M=[];mean=[]
for k,f in L:
    c,m=f();C.append(c);M.append(m);lin=np.where(c/255.<=.04045,c/255./12.92,((c/255.+.055)/1.055)**2.4);mean.append((k,[round(float(x),4) for x in lin.reshape(-1,3).mean(0)[::-1]],round(float(m[:,:,0].mean()/255),2)))
out='/home/claude/bikalpaportfolio/assets/surf/'
import os;os.makedirs(out,exist_ok=True)
# two tall strips; one request each
cv2.imwrite(out+'colour.webp',np.vstack(C),[cv2.IMWRITE_WEBP_QUALITY,78]);cv2.imwrite(out+'normal.webp',np.vstack(M),[cv2.IMWRITE_WEBP_QUALITY,84])
for q in mean:print(q)
W=[cv2.resize(x,(256,256),interpolation=cv2.INTER_AREA) for x in C]+[cv2.resize(x,(256,256),interpolation=cv2.INTER_AREA) for x in M];cv2.imwrite('/home/claude/shots/surf.jpg',np.vstack([np.hstack(W[i:i+7]) for i in range(0,len(W)-6,7)]))
print([ (f,os.path.getsize(out+f)//1024) for f in os.listdir(out)])

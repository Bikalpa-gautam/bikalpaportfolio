# Reads the MakeHuman data (npm package ara3d-data, folder assets; CC0) and holds a small rasteriser (soft.c).
import os,sys,struct,json,gzip,subprocess,tempfile,ctypes,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))+'/';TMP=tempfile.gettempdir()+'/people-build/';os.makedirs(TMP,exist_ok=True)
A=os.environ.get('MH_ASSETS','ara3d-data/assets').rstrip('/')+'/'
T={'Uint32Array':np.uint32,'Float32Array':np.float32,'Uint8Array':np.uint8,'Uint16Array':np.uint16,'Int16Array':np.int16,'Int8Array':np.int8,'Int32Array':np.int32}
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];j=json.loads(b[8:8+n]);o=8+n
    if o%4:o+=4-o%4
    return j['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in j['arrays']}
subprocess.check_call(['gcc','-O3','-ffast-math','-shared','-fPIC','-o',TMP+'soft.so',HERE+'soft.c','-lm']);_L=ctypes.CDLL(TMP+'soft.so');_f=np.ctypeslib.ndpointer(np.float32,flags='C');_i=np.ctypeslib.ndpointer(np.int32,flags='C')
_L.ao.argtypes=[_f,ctypes.c_int,ctypes.c_int,_i,_f,_f,ctypes.c_int,_f,ctypes.c_int,ctypes.c_int,ctypes.c_float,_f,_f]
def ao(v,t,p,n,nd=220,S=512,bias=.006):
    k=np.arange(nd)+.5;y=1-2*k/nd;r=np.sqrt(1-y*y);a=k*2.399963;D=np.stack([r*np.cos(a),y,r*np.sin(a),.35+.65*np.clip(y*.5+.5,0,1)],1).astype(np.float32)
    o=np.zeros(len(p),np.float32);w=np.zeros(len(p),np.float32);v=np.ascontiguousarray(v,np.float32);t=np.ascontiguousarray(t,np.int32)
    _L.ao(v,len(v),len(t),t,np.ascontiguousarray(p,np.float32),np.ascontiguousarray(n,np.float32),len(p),np.ascontiguousarray(D),nd,S,bias,o,w);return o/np.maximum(w,1e-6)
# ---- body and garments ----
BM,BA=pack('base.pack');BV=BA['positions'].reshape(-1,3).astype(np.float64);NV=len(BV)
FV=BA['faceVerts'].reshape(-1,4).astype(np.int64);FT=BA['faceUVs'].reshape(-1,4).astype(np.int64);UV=BA['uvs'].reshape(-1,2)
TM,TA=pack('targets.pack')
def target(name):
    o,n,s=TM['targets'][name];i=np.cumsum(TA['idx'][o:o+n].astype(np.int64));
    c=[(TA[a+'lo'][o:o+n].astype(np.uint16)|(TA[a+'hi'][o:o+n].astype(np.uint16)<<8)).astype(np.int16) for a in 'xyz'];return i,np.cumsum(np.stack(c,1).astype(np.int64),0)*s
def morph(L):
    v=BV.copy()
    for n,w in L:
        if abs(w)>1e-6:i,d=target(n);np.add.at(v,i,d*w)
    return v
def person(sex,race=(1,0,0),muscle=.5,weight=.5,height=.5,prop=.5,extra=(),age='young'):
    L=[(f'macrodetails/{r}-{sex}-{age}',w) for r,w in zip(('caucasian','asian','african'),race)]
    tri=lambda x,a,b,c:[(a,max(0,1-2*x)),(b,1-abs(2*x-1)),(c,max(0,2*x-1))]
    for m,wm in tri(muscle,'minmuscle','averagemuscle','maxmuscle'):
        for g,wg in tri(weight,'minweight','averageweight','maxweight'):
            if wm*wg<=0:continue
            L.append((f'macrodetails/universal-{sex}-{age}-{m}-{g}',wm*wg))
            if height!=.5:L.append((f'macrodetails/height/{sex}-{age}-{m}-{g}-'+('maxheight' if height>.5 else 'minheight'),wm*wg*abs(2*height-1)))
            if prop!=.5:L.append((f'macrodetails/proportions/{sex}-{age}-{m}-{g}-'+('idealproportions' if prop>.5 else 'uncommonproportions'),wm*wg*abs(2*prop-1)))
    return morph(L+list(extra))
class Proxy:
    def __init__(s,f):
        s.m,a=pack('proxies/'+f+'.pack');s.r=a['refs'].reshape(-1,3).astype(np.int64);s.w=a['weights'].reshape(-1,3).astype(np.float64);s.o=a['offsets'].reshape(-1,3).astype(np.float64)
        s.uv=a['uvs'].reshape(-1,2);s.dv=a['deleteVerts'].astype(np.int64);T=[];U=[];fs=a['faceSizes'].astype(np.int64);k=np.concatenate([[0],np.cumsum(fs)]) if a['faceVerts'].size==fs.sum() else np.arange(len(fs)+1)*4
        fv=a['faceVerts'].astype(np.int64);fu=a['faceUVs'].astype(np.int64);s.q=(fs,k)
        q=k[:-1];T=[np.stack([fv[q],fv[q+1],fv[q+2]],1)];U=[np.stack([fu[q],fu[q+1],fu[q+2]],1)];m=fs==4;T.append(np.stack([fv[q[m]],fv[q[m]+2],fv[q[m]+3]],1));U.append(np.stack([fu[q[m]],fu[q[m]+2],fu[q[m]+3]],1));s.t=np.concatenate(T);s.tu=np.concatenate(U)
    def fit(s,v):
        S=[abs(v[a,i]-v[b,i])/d for i,(a,b,d) in enumerate(s.m['scale'])];return (v[s.r]*s.w[...,None]).sum(1)+s.o*np.array(S)
def tris(q,u):return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]),np.concatenate([u[:,[0,1,2]],u[:,[0,2,3]]])
def normals(v,t):
    n=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);o=np.zeros_like(v)
    for k in range(3):np.add.at(o,t[:,k],n)
    return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-12)

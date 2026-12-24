import ctypes,numpy as np,re,os,wave,subprocess
from scipy.signal import fftconvolve
SR=44100;L=ctypes.CDLL(os.path.dirname(os.path.abspath(__file__))+'/syn.so');F=np.ctypeslib.ndpointer(np.float32,flags='C');D=ctypes.c_double;I=ctypes.c_int;f32=ctypes.c_float
L.synth.argtypes=[F,F,I,D,D,D,F];L.fm.argtypes=[F,F,I,D,D,D,F];L.kick.argtypes=[F,F,I,D,F];L.nois.argtypes=[F,F,I,D,F];L.samp.argtypes=[F,F,I,D,D,F,I,D,F];L.lim.argtypes=[F,F,I,f32,f32];L.filt.argtypes=[F,I,f32,f32,I];L.sweep.argtypes=[F,I,F,I]
NM={'C':0,'Db':1,'C#':1,'D':2,'Eb':3,'D#':3,'E':4,'F':5,'Gb':6,'F#':6,'G':7,'Ab':8,'G#':8,'A':9,'Bb':10,'A#':10,'B':11}
def mid(s):
    if isinstance(s,(int,float)):return s
    m=re.match(r'([A-G][b#]?)(-?\d)',s);return NM[m[1]]+12*(int(m[2])+1)
hz=lambda n:440*2**((n-69)/12);A=lambda *a:np.array(a,np.float32)
CH={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'maj7':(0,4,7,11),'m9':(0,3,7,10,14),'maj9':(0,4,7,11,14),'9':(0,4,7,10,14),'sus4':(0,5,7),'add9':(0,4,7,14),'6':(0,4,7,9),'m11':(0,3,7,10,14,17),'13':(0,4,10,14,21),'sus2':(0,2,7),'dim':(0,3,6)}
def chord(s,o=3):
    m=re.match(r'([A-G][b#]?)(.*)',s);r=NM[m[1]]+12*(o+1);return [r+i for i in CH[m[2]]]
def voiced(s,c=62):  # keep chords in one place: every note folded towards c
    return sorted({n+12*round((c-n)/12) for n in chord(s)})
def root(s,o=1):
    m=re.match(r'([A-G][b#]?)',s);return NM[m[1]]+12*(o+1)
P={ # voices det sq sub noise cut envOct envDec reso A D S R gain pan vib vibHz glFrom glT drive spread atkF pwm
 'pad':(7,14,0,.0,.01,900,1.2,1.6,.1,.35,1,.9,.9,.10,0,0,0,0,0,0,.95,.5,0),
 'saws':(9,22,0,.12,.0,3200,1.2,.4,.12,.012,.5,.8,.25,.16,0,0,0,0,0,.05,.95,0,0),
 'lead':(3,9,.25,.1,0,2600,1.3,.5,.25,.015,.4,.75,.22,.20,0,16,5.4,0,0,.12,.35,0,.1),
 'pluck':(3,8,0,0,0,700,3.0,.13,.3,.003,.22,.0,.14,.26,0,0,0,0,0,.05,.6,0,0),
 'arp':(2,6,.6,0,0,900,2.2,.11,.35,.003,.16,.05,.1,.20,0,0,0,0,0,.05,.5,0,.1),
 'bass':(2,7,.35,.7,0,420,1.8,.16,.25,.004,.3,.65,.05,.34,0,0,0,0,0,.25,.1,0,0),
 'reese':(3,24,0,.7,0,520,.6,.5,.15,.01,.5,.9,.08,.34,0,0,0,0,0,.35,.4,0,0),
 'stab':(7,18,0,0,0,1500,1.8,.16,.2,.004,.25,.15,.16,.20,0,0,0,0,0,.08,.9,0,0),
 'chip':(1,0,1,0,0,3000,.5,.2,.1,.003,.2,.3,.08,.12,0,0,0,0,0,0,0,0,.2)}
_s={}
def smp(inst,n):
    if inst not in _s:
        d={}
        for f in os.listdir(f'{os.path.dirname(os.path.abspath(__file__))}/sf/{inst}'):
            if f.endswith('.wav'):
                w=wave.open(f'{os.path.dirname(os.path.abspath(__file__))}/sf/{inst}/{f}');x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768;nz=np.nonzero(abs(x)>.004)[0];x=x[max(0,nz[0]-30):] if len(nz) else x;d[mid(f[:-4])]=np.ascontiguousarray(x/max(.05,abs(x).max())*.8)
        _s[inst]=d
    d=_s[inst];k=min(d,key=lambda q:abs(q-n));return d[k],2**((n-k)/12+{'choir_aahs':20,'steel_drums':11}.get(inst,0)/1200)
class Song:
    def __init__(s,name,bpm,bars,swing=0,seed=1,tail=3):
        s.name=name;s.bpm=bpm;s.b=60/bpm;s.bars=bars;s.sw=swing;s.N=int((bars*4*s.b+tail)*SR);s.t={};s.o={};s.k=[];s.wide=1.55;s.r=np.random.default_rng(seed)
    def tr(s,n,**o):
        if n not in s.t:s.t[n]=(np.zeros(s.N,np.float32),np.zeros(s.N,np.float32));s.o[n]=dict(g=1,rev=0,dly=0,sc=0,hp=0,lp=0)
        s.o[n].update(o);return s.t[n]
    def T(s,b):
        q=b*4;i=int(q+1e-6);f=q-i
        if s.sw and i%2==1:return (i+f+s.sw*(1-f))/4*s.b
        return b*s.b
    def hum(s,a=.006):return float(s.r.normal(0,a))
    def syn(s,tr,p,b,d,n,v=1,h=.0,**o):
        q=list(P[p]);K=dict(cut=5,env=6,edec=7,res=8,A=9,D=10,S=11,R=12,pan=14,vib=15,gl=17,glt=18,drive=19,det=1,noise=4)
        q[13]*=v
        for k,x in o.items():q[K[k]]=x
        if q[17]:q[17]=hz(mid(q[17]))
        q[5]*=.6+.4*v;l,r=s.tr(tr);L.synth(l,r,s.N,s.T(b)+s.hum(h),d*s.b,hz(mid(n)),A(*q))
    def fm(s,tr,b,d,n,v=1,p=(14,1.6,.25,.003,.9,.0,.4,.22,0,1,.6,.8,.12,.1),pan=None,h=.004):
        q=list(p);q[7]*=v;q[1]*=.4+.6*v
        if pan is not None:q[8]=pan
        l,r=s.tr(tr);L.fm(l,r,s.N,s.T(b)+s.hum(h),d*s.b,hz(mid(n)),A(*q))
    def smp(s,tr,inst,b,d,n,v=1,pan=0,A_=.003,R=.18,cut=16000,bend=0,bt=.08,vib=0,h=.005):
        x,st=smp(inst,mid(n));l,r=s.tr(tr);L.samp(l,r,s.N,s.T(b)+s.hum(h),d*s.b,x,len(x),st,A(A_,R,v*.5,pan,cut*(.45+.55*v),bend,bt,vib,0,0))
    def kick(s,b,v=1,p=(170,48,.028,.16,.5,.18,.85,.03),tr='kick',side=True):
        q=list(p);q[6]*=v;l,r=s.tr(tr);L.kick(l,r,s.N,s.T(b),A(*q));side and s.k.append(s.T(b))
    def bass808(s,b,d,n,v=1,drive=.4,gl=None,tr='808'):
        f=hz(mid(n));l,r=s.tr(tr);L.kick(l,r,s.N,s.T(b),A(hz(mid(gl)) if gl else f*2.2,f,.05 if gl else .018,.12,.15,drive,.62*v,d*s.b))
    def n(s,tr,b,p,v=1):q=list(p);q[5]*=v;l,r=s.tr(tr);L.nois(l,r,s.N,s.T(b)+s.hum(.002),A(*q))
    def hat(s,b,v=1,op=False,pan=.15,tr='hat'):s.n(tr,b,(8200 if not op else 7600,.8,2,.001,.024 if not op else .13,.28,pan,0,1,.5),v)
    def snare(s,b,v=1,tone=190,tr='snare',body=.5,dec=.085):
        s.n(tr,b,(1900,.55,1,.001,dec,.75,0,0,1,.5),v);s.n(tr,b,(5200,.7,2,.001,dec*.8,.22,0,0,1,.7),v);l,r=s.tr(tr);L.kick(l,r,s.N,s.T(b),A(tone*1.7,tone,.02,.05,.1,.1,body*v,0))
    def clap(s,b,v=1,tr='clap'):
        for i,o in enumerate((0,.011,.022,.03)):
            l,r=s.tr(tr);L.nois(l,r,s.N,s.T(b)+o,A(1500,.9,1,.0005,.007 if i<3 else .1,.75*v,(-.3,.3,-.1,0)[i],0,1,.6))
    def shaker(s,b,v=1,pan=-.3):s.n('shk',b,(6500,.7,2,.012,.03,.22,pan,0,1,.3),v)
    def cow(s,b,n,v=1,d=.3,tr='cow'):
        f=hz(mid(n));l,r=s.tr(tr)
        for m,g in ((1,.2),(1.4826,.16)):L.synth(l,r,s.N,s.T(b),d*s.b,f*m,A(1,0,1,0,0,5200,.6,.05,.3,.001,.14,.12,.12,g*v,0,0,0,0,0,.35,0,0,0))
    def crash(s,b,v=1):s.n('crash',b,(5200,.5,2,.002,.6,.3,-.2,0,1,1),v);s.n('crash',b,(9000,.7,1,.002,.9,.16,.2,0,1,1),v)
    def riser(s,b,d,v=1):l,r=s.tr('fx');L.nois(l,r,s.N,s.T(b),A(400,1.6,1,d*s.b,.05,.3*v,0,9000,d*s.b,.8))
    def tom(s,b,f,v=1,pan=0):l,r=s.tr('tom');L.kick(l,r,s.N,s.T(b),A(f*1.6,f,.05,.12,.2,.1,.55*v,.02))
    def madal(s,b,k,v=1):
        l,r=s.tr('madal')
        if k=='g':L.kick(l,r,s.N,s.T(b)+s.hum(.004),A(150,86,.09,.17,.06,.05,.6*v,.01))
        elif k=='t':L.kick(l,r,s.N,s.T(b)+s.hum(.004),A(400,372,.03,.075,.1,.03,.32*v,0));L.kick(l,r,s.N,s.T(b),A(760,742,.03,.04,.0,.0,.14*v,0))
        else:s.n('madal',b,(2400,1.2,1,.001,.02,.3,.1,0,1,.2),v)
    # a tune written as text: note:beats, - for a rest, | is only for the eye
    def tune(s,b,txt,f,tr=0,v=1):
        for w in txt.replace('|',' ').split():
            n,_,d=w.partition(':');d=float(d or 1);sl=None
            if '>' in n:sl,n=n.split('>')
            if n!='-':
                q=[mid(x)+tr for x in n.split('+')]
                for x in q:f(b,d,x,v if not n.endswith('!') else v)
            b+=d
        return b
    def mix(s,rev=1.9,lufs=-11.5,rt=None,fade=0,bright=1.5,out=None):
        N=s.N;sc=np.ones(N,np.float32);m=int(.32*SR);c=1-np.exp(-np.arange(m)/SR/.075)*np.cos(np.minimum(np.arange(m)/m,1)*np.pi/2)**.5;c=c.astype(np.float32)
        for t in s.k:
            i=int(t*SR);j=min(N,i+m);sc[i:j]=np.minimum(sc[i:j],c[:j-i])
        ML=np.zeros(N,np.float32);MR=ML.copy();RL=ML.copy();RR=ML.copy();DL=ML.copy();DR=ML.copy()
        for n,(l,r) in s.t.items():
            o=s.o[n]
            for x in (l,r):
                if o['hp']:L.filt(x,N,o['hp'],.71,2)
                if o['lp']:L.filt(x,N,o['lp'],.71,0)
                if 'sweep' in o:
                    c_=np.interp(np.arange(N//64+2)*64/SR/s.b/4,*zip(*o['sweep'])).astype(np.float32);L.sweep(x,N,np.ascontiguousarray(c_),0)
            g=o['g']*(1-o['sc']+o['sc']*sc);
            if 'vol' in o:g=g*np.interp(np.arange(N)/SR/s.b/4,*zip(*o['vol'])).astype(np.float32)
            l=l*g;r=r*g;ML+=l;MR+=r;RL+=l*o['rev'];RR+=r*o['rev'];DL+=l*o['dly'];DR+=r*o['dly']
        d=int(.75*s.b*SR);fb=.42;g=.75;a,b=DL,DR
        for i in range(1,7):
            if i*d>=N:break
            a,b=b,a;ML[i*d:]+=a[:N-i*d]*g;MR[i*d:]+=b[:N-i*d]*g;RL[i*d:]+=a[:N-i*d]*g*.15;RR[i*d:]+=b[:N-i*d]*g*.15;g*=fb*1.35
        q=np.random.default_rng(5);n=int(rev*1.4*SR);t=np.arange(n)/SR
        def ir():
            x=q.normal(0,1,n).astype(np.float32);y=x.copy();L.filt(y,n,2600,.6,0);x=(x*np.exp(-t/rev*9)+y*1.6*np.exp(-t/rev*5.2)).astype(np.float32);p=int(.018*SR);x=np.concatenate([np.zeros(p,np.float32),x])[:n]*np.minimum(1,t/.004+.2);L_=np.ascontiguousarray(x.astype(np.float32));L.filt(L_,n,180,.7,2);return L_/np.sqrt((L_**2).sum())*.55
        ML+=fftconvolve(RL,ir())[:N].astype(np.float32);MR+=fftconvolve(RR,ir())[:N].astype(np.float32)
        # tone, glue, level, ceiling
        m_=(ML+MR)*.5;d_=(ML-MR)*.5;L.filt(d_,N,140,.71,2);d_*=s.wide;X=np.stack([m_+d_,m_-d_]).astype(np.float32);f=np.fft.rfftfreq(N,1/SR);H=(f/28)**2/(1+(f/28)**2)*(1+(10**(bright/20)-1)*f**2/(f**2+5500**2))*(1-.18*np.exp(-((np.log2(np.maximum(f,1)/320))**2)/.5));X=np.fft.irfft(np.fft.rfft(X)*H,N).astype(np.float32)
        w=int(.09*SR);e=np.sqrt(np.maximum(1e-9,np.convolve((X**2).mean(0),np.ones(w)/w,'same')));th=np.percentile(e,70);X*=np.where(e>th,(th/e)**.35,1).astype(np.float32)
        act=e>e.max()*.12;X*=10**((lufs+.7)/20)/np.sqrt((X[:,act]**2).mean());X=np.tanh(X*.9)/.9
        a,b=np.ascontiguousarray(X[0].astype(np.float32)),np.ascontiguousarray(X[1].astype(np.float32));L.lim(a,b,N,.89,.00012)
        n=int(.02*SR);a[:n]*=np.linspace(0,1,n);b[:n]*=np.linspace(0,1,n);k=int((fade or 1.5)*SR);z=np.linspace(1,0,k)**1.5;a[-k:]*=z;b[-k:]*=z
        y=(np.stack([a,b],1)*32767).astype(np.int16);p=out or f'out/{s.name}.wav';w=wave.open(p,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(y.tobytes());w.close();print(s.name,round(N/SR,1),'s','peak',round(float(max(abs(a).max(),abs(b).max())),2),'rms dB',round(20*np.log10(np.sqrt((np.stack([a,b])[:,act]**2).mean())),1));return p

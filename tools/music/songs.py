# The eight songs of the radio, written as notes and played by eng.py. In this folder:
#   gcc -O3 -march=native -ffast-math -shared -fPIC syn.c -o syn.so -lm && python3 fetch.py && mkdir -p out && python3 songs.py
# then encode out/*.wav to ../../music/*.m4a (ffmpeg -c:a aac -b:a 112k -movflags +faststart)
import sys;from eng import *
def grid(txt,step=.25):
    return [(i*step,{'x':1,'o':.6,'.':0,'X':1.15,'-':.35}[c]) for i,c in enumerate(txt.replace(' ','').replace('|','')) if c!='.']
# 1 ---- neon drive: synthwave, 104, A minor
def neon():
    s=Song('naya-bay-drive',104,60,seed=3);P1=['Am9','Fmaj7','C','G'];P2=['Fmaj7','G','Am7','Em7'];s.tr('pad',rev=.5,sc=.45,g=.8,hp=160);s.tr('bass',sc=.3,g=.95);s.tr('lead',rev=.35,dly=.3,g=.95,hp=250);s.tr('arp',rev=.25,dly=.25,g=.75,hp=300,sweep=[(0,700),(8,3500),(28,9000),(32,1500),(40,9000),(60,9000)]);s.tr('snare',rev=.38,g=.95);s.tr('tom',rev=.35);s.tr('bell',rev=.45,dly=.3,g=.6);s.tr('hat',g=.7);s.tr('kick',g=1)
    ch=lambda b:(P2 if 20<=b<28 or 44<=b<52 else P1)[b%4]
    for b in range(56):
        c=ch(b);B=b*4;full=8<=b<36 or b>=40;drop=36<=b<40
        for n in voiced(c,60):s.syn('pad','saws' if (20<=b<28 or 44<=b<52) else 'pad',B,3.95,n,.55 if b<4 else .75,cut=1500+min(b,20)*90)
        if b>=4:
            r=root(c,1)
            for i in range(8):s.syn('bass','bass',B+i*.5,.42,r+(12 if i in(3,6) else 0),.95 if i%2==0 else .8,cut=420 if b<8 else 620)
        a=voiced(c,72);seq=[a[0],a[1],a[2],a[-1],a[2],a[1],a[0]+12,a[2]]
        for i in range(16):s.syn('arp','arp',B+i*.25,.2,seq[(i*3+b)%8],.55+.35*(i%4==0),pan=.4*np.sin(i*.8))
        if full:
            for q in (0,1,2,3):s.kick(B+q,.95)
            for q in (1,3):s.snare(B+q,1,dec=.16);s.clap(B+q,.5)
            for q,v in grid('.x.x.x.x.x.x.x.x' if b>=12 else '..x...x...x...x.'):s.hat(B+q,.7*v)
            for q in range(4):s.hat(B+q+.5,.5,op=True)
            if b%8==7:
                for i,f in enumerate((210,210,160,160,120,120,90,90)):s.tom(B+2+i*.25,f,.9,.5-i/8)
        elif drop and b>=38:
            for q in range(4 if b==38 else 8):s.snare(B+q*(1 if b==38 else .5),.5+.06*q,dec=.1)
        if b in(8,20,28,40,44,52):s.crash(B)
    s.riser(4*4,16,.8);s.riser(36*4,16,1)
    L1="A4:1.5 C5:.5 E5:1.5 D5:.5 | C5:1 A4:1 G4:.5 A4:1.5 | G4:1.5 C5:.5 E5:1 G5:1 | D5:2.5 B4:.5 G4:1"
    L2="A5:1 G5:.5 E5:1 C5:.5 E5:1 | D5:1.5 B4:.5 D5:1 G5:1 | E5:1 C5:.5 A4:1 C5:.5 E5:1 | D5:1 B4:1 G4:1 B4:1"
    f=lambda b,d,n,v:s.syn('lead','lead',b,d*.95,n,.8,gl=None)
    g=lambda b,d,n,v:(s.syn('lead','lead',b,d*.95,n,.8,cut=3400),s.syn('lead','lead',b,d*.95,n+12,.3,cut=4200,pan=.3))
    for b in (12,16):s.tune(b*4,L1,f)
    for b in (20,24,44,48):s.tune(b*4,L2,g)
    for b in (28,32):s.tune(b*4,L1,lambda b,d,n,v:s.fm('bell',b,d,n,.7,(3.01,2.2,.3,.002,.8,0,.5,.3,.1,1,.4,.5,.1,.1)))
    s.tune(52*4,L1,f);s.tune(36*4,"E5:4 | C5:4 | G5:4 | B5:4",f)
    for n in voiced('Am9',60)+[33,45]:s.syn('pad','pad',56*4,8,n,.7,cut=1600)
    return s.mix(2.4,-11,fade=5)
# 2 ---- funk and disco, 116, D minor
def funk():
    s=Song('boulevard',116,58,swing=.12,seed=8);P1=['Dm9','G13','Dm9','G13'];P2=['Bbmaj9','C9','Am7','Dm9'];ch=lambda b:(P2 if(b//8)%3==2 else P1)[b%4]
    s.tr('bass',g=1.15,lp=5200);s.tr('gtr',g=.55,rev=.12,hp=350);s.tr('ep',g=.62,rev=.2);s.tr('br',g=.95,rev=.28);s.tr('str',g=.62,rev=.45,hp=300,sc=.2);s.tr('sax',g=1.0,rev=.35,dly=.18);s.tr('hat',g=.62);s.tr('kick',g=.95);s.tr('snare',g=.85,rev=.16);s.tr('clap',g=.6,rev=.25);s.tr('cl',g=.35,rev=.2)
    for b in range(56):
        c=ch(b);B=b*4;hook=(b//8)%3==2;brk=24<=b<28
        if b>=2:
            r=root(c,1);r=r if r<=33+7 else r-12
            for q,v,n in ([(0,1,0),(.75,.7,0),(1,.8,12),(1.5,.8,10 if 'm' in c else 9),(2,.9,0),(2.5,.7,7),(2.75,.75,10),(3.5,.9,12),(3.75,.6,0)] if not hook else [(0,1,0),(.5,.8,12),(1,.9,0),(1.5,.8,12),(2,.9,0),(2.5,.8,12),(3,.9,7),(3.5,.8,12)]):
                s.smp('bass','slap_bass_1',B+q,.3,r+n+(12 if r+n<28 else 0),v,cut=7000,R=.06)
                s.syn('bass','bass',B+q,.24,r+n+(12 if r+n<28 else 0),.45*v,cut=300)
        v=voiced(c,65)
        for q,k in grid('x..x..x...x..x..' if b%2 else 'x..x..x.x..x..x.'):
            if b>=1:
                for n in v[1:]:s.smp('gtr','electric_guitar_muted' if k<1 or b%4!=3 else 'electric_guitar_clean',B+q,.12,n+5*0,.7*k,pan=-.45,R=.05)
        if not brk:
            for q,d,k in ((.5,.9,.6),(2.25,1.2,.75)):
                for n in v:s.smp('ep','electric_piano_1',B+q,d,n,k,pan=.3,R=.25)
        if b>=4 and not brk:
            for q in range(4):s.kick(B+q,1,(150,52,.03,.13,.5,.2,.85,.03))
            for q in (1,3):s.snare(B+q,.9,210,dec=.1);s.clap(B+q,.7)
            for q in range(4):s.hat(B+q+.5,.8,op=True)
            for q,k in grid('x-o-x-o-x-o-x-o-'):s.hat(B+q,.6*k,pan=.25);s.shaker(B+q,.5*k)
            for q in (1.75,2.25):s.snare(B+q,.16,220,dec=.04)
        elif brk:
            for q in (1,3):s.clap(B+q,1)
            for q,k in grid('x...x...x...x...'):s.cow(B+q,'G5',.25,.2,'cl')
        if hook:
            for n in v:s.smp('str','string_ensemble_1',B,3.9,n+12,.6,A_=.08,R=.4,pan=.2)
            if b%2==0:s.tune(B+2,"- :.0",lambda *a:0) if 0 else [s.smp('str','string_ensemble_1',B+2+i*.25,.3,root(c,5)+x,.5,A_=.02) for i,x in enumerate((0,2,3,5,7,8,10,12))]
        if b>=8 and not brk:
            for q,d,k in (((0,.18,.9),(.75,.15,.7),(1.5,.5,1)) if b%4==3 else ((3.5,.3,.8),) if b%2 else ()):
                for n in (v[-1],v[-2],v[1]):s.smp('br','brass_section',B+q,d,n+5*0+(0 if n>60 else 12),k,pan=-.1,R=.09,cut=9000)
        if b in(4,16,28,40):s.crash(B,.8)
    H="A5:.75 G5:.25 F5:.5 D5:1 F5:.5 G5:1 | E5:.75 G5:.75 E5:.5 C5:2 | C5:.5 E5:.5 G5:.75 A5:.75 G5:1.5 | F5:.5 E5:.5 D5:2 -:1"
    S1="D5:.5 F5:.5 A5:1 G5:.5 F5:.5 D5:1 | -:1 B4:.5 D5:.5 F5:1 E5:.5 D5:.5 | C5:.5 D5:1.5 -:.5 A4:.5 C5:.5 D5:.5 | F5:1 E5:.5 D5:.5 B4:1 -:1"
    sx=lambda b,d,n,v:s.smp('sax','tenor_sax',b,d*.92,n-12,.95,bend=-.7,bt=.06,vib=14 if d>=1 else 0,R=.12,cut=8500)
    for b in (16,20,40,44):s.tune(b*4,H,sx)
    for b in (8,28,32):s.tune(b*4,S1,sx)
    s.tune(36*4,"A5:1.5 G5:.5 F5:.5 G5:.5 A5:1 | B5:1.5 A5:.5 G5:1 D5:1 | F5:.33 G5:.33 A5:.34 C6:1 A5:1 G5:1 | F5:.5 D5:.5 F5:.5 G5:.5 D5:2",sx);s.tune(48*4,S1,sx);s.tune(52*4,H,sx)
    for n in voiced('Dm9',65):s.smp('ep','electric_piano_1',224,6,n,.8)
    s.smp('bass','slap_bass_1',224,4,38,1);s.kick(224);s.crash(224)
    return s.mix(1.5,-10.8,fade=3)
# 3 ---- deep house with marimba and bansuri, 120, F# minor pentatonic
def house():
    s=Song('lakeside-after-dark',120,68,seed=5);P1=['F#m9','Dmaj7','A','E'];s.tr('pad',rev=.55,sc=.7,g=.75,hp=180);s.tr('bass',sc=.55,g=1.05);s.tr('mar',rev=.3,dly=.32,g=.95);s.tr('fl',rev=.55,dly=.25,g=1.0);s.tr('stab',rev=.35,dly=.3,sc=.4,g=.55,hp=300,sweep=[(0,500),(16,2200),(24,6000),(36,900),(44,7000),(68,3000)]);s.tr('hat',g=.6);s.tr('kick',g=1.05);s.tr('clap',g=.6,rev=.3);s.tr('conga',g=.6,rev=.15);s.tr('ch',rev=.6,g=.5,sc=.5)
    M="F#5:.75 C#5:.75 E5:.5 F#5:.75 A5:.75 E5:.5 | F#5:.75 C#5:.75 E5:.5 D5:.75 C#5:.75 A4:.5 | E5:.75 C#5:.75 A4:.5 E5:.75 F#5:.75 A5:.5 | B5:.75 G#5:.75 E5:.5 F#5:1.5 E5:.5"
    for b in range(64):
        c=P1[b%4];B=b*4;on=8<=b<32 or 40<=b<60;brk=32<=b<40
        for n in voiced(c,61):s.syn('pad','pad',B,3.95,n,.7,cut=1100 if not on else 1700)
        if on or 4<=b<8:
            r=root(c,1);r-=12 if r>41 else 0
            for q,d,n,v in ((.5,.4,0,1),(1.25,.2,0,.8),(1.75,.3,12,.8),(2.5,.4,0,1),(3.25,.2,7,.8),(3.75,.2,10 if 'm' in c else 12,.8)):s.syn('bass','bass',B+q,d,r+n+(12 if r+n<30 else 0),v,cut=380,env=2.2)
        if b<4 or on or 4<=b<8:
            if b>=4:
                for q in range(4):s.kick(B+q,1,(160,47,.03,.17,.45,.2,.9,.04))
            if on:
                for q in (1,3):s.clap(B+q,.9)
                for q in range(4):s.hat(B+q+.5,.9,op=True)
            for q,v in grid('x-o-x-oxx-o-x-ox'):s.shaker(B+q,.7*v)
            for q,f,v in ((.75,310,.7),(1.5,210,.9),(1.75,210,.5),(2.75,310,.7),(3.25,310,.5),(3.5,210,.9)):l,r=s.tr('conga');L.kick(l,r,s.N,s.T(B+q)+s.hum(.004),A(f*1.12,f,.03,.075,.12,.05,.42*v,0))
        if on and b>=16:
            for q in (.0,.75,1.5,2.5,3.25):
                for n in voiced(c,69):s.syn('stab','stab',B+q,.22,n,.6)
        if b%4==0 and (b<32 or b>=36):s.tune(B,M,lambda b,d,n,v:(s.smp('mar','marimba',b,.6,n,.75,pan=-.25,R=.4),s.smp('mar','marimba',b,.6,n-12,.45,pan=.25,R=.4)))
        if brk:
            for n in voiced(c,66):s.smp('ch','choir_aahs',B,3.9,n,.6,A_=.3,R=.8)
        if b in(8,24,40,52):s.crash(B,.8)
    F1="C#6:1.5 B5:.25 A5:.25 F#5:2 | A5:1 B5:.5 C#6:.5 A5:2 | E6:1.5 C#6:.5 B5:.5 A5:.5 B5:1 | G#5:.5 B5:.5 E5:2 -:1"
    F2="F#5:.5 A5:.5 B5:.5 C#6:1.5 E6:1 | D6:.5 C#6:.5 A5:3 | C#6:.5 B5:.5 A5:.5 F#5:.5 E5:2 | F#5:.5 G#5:.5 B5:3"
    fl=lambda b,d,n,v:s.smp('fl','flute',b,d*.97,n,.85,bend=-1.2,bt=.07,vib=22 if d>=1 else 0,R=.2,A_=.02,cut=9000)
    s.tune(16*4,F1,fl);s.tune(20*4,F2,fl);s.tune(28*4,F1,fl);s.tune(32*4,F2,fl);s.tune(36*4,F1,fl);s.tune(44*4,F1,fl);s.tune(48*4,F2,fl);s.tune(56*4,F1,fl);s.riser(36*4,16,1);s.riser(16,16,.6)
    return s.mix(2.2,-11,fade=8)
# 4 ---- drift phonk, 132 half-time feel, F minor
def phonk():
    s=Song('drift-tax',132,56,seed=11);s.tr('808',g=.74);s.tr('cow',g=1.35,rev=.22,dly=.12);s.tr('pad',rev=.5,g=.5,hp=200);s.tr('kick',g=1);s.tr('snare',g=.95,rev=.12);s.tr('clap',g=.75,rev=.2);s.tr('hat',g=.62);s.tr('ch',g=.55,rev=.5);s.tr('ld',g=.6,rev=.3,dly=.2)
    T1="F5:.75 F5:.75 Ab5:.5 G5:.75 F5:.75 C5:.5 | Eb5:.75 Eb5:.75 F5:.5 C5:1.5 Bb4:.5 | Db5:.75 Db5:.75 F5:.5 Eb5:.75 Db5:.75 C5:.5 | C5:.5 E5:.5 G5:.5 Bb5:.5 Ab5:.5 G5:.5 E5:.5 C5:.5"
    T2="C6:.5 Ab5:.5 F5:.5 Ab5:.5 C6:.75 Bb5:.75 Ab5:.5 | Bb5:.5 G5:.5 Eb5:.5 G5:.5 Bb5:.75 Ab5:.75 G5:.5 | Ab5:.5 F5:.5 Db5:.5 F5:.5 Ab5:.75 G5:.75 F5:.5 | G5:.5 E5:.5 C5:.5 E5:.5 G5:.5 Bb5:.5 C6:1"
    R=['F','Eb','Db','C'];C_=['Fm','Eb','Db','C7']
    for b in range(54):
        B=b*4;c=R[b%4];r=root(c,1);on=8<=b<24 or 28<=b<50
        if b<8 or b>=24:
            for n in voiced(C_[b%4],58):s.smp('ch','choir_aahs',B,3.9,n,.55,A_=.2,R=.7)
        if on:
            for q,d,n in ((0,.7,0),(.75,.7,0),(1.5,.45,12),(2.5,.7,0),(3.25,.6,-2 if b%4!=3 else 3)):s.bass808(B+q,d,r+n+(12 if r+n<29 else 0),.95,.75)
            for q,v in ((0,1),(.75,.8),(1.5,.9),(2.5,1),(3.25,.7)):s.kick(B+q,v,(210,50,.022,.09,.7,.5,.8,.02))
            for q in (1,3):s.snare(B+q,1,230,dec=.11);s.clap(B+q,.9)
            for q,v in grid('x-xox-xxx-xox-xx'):s.hat(B+q,.85*v)
            if b%4==3:
                for i in range(12):s.hat(B+3+i/12,.4+.04*i,pan=-.3+i*.05)
            for q in (.5,2.5):s.hat(B+q,.5,op=True)
        elif 24<=b<28:
            for q in ((0,2) if b<26 else (0,1,2,3) if b<27 else [i*.5 for i in range(8)]):s.kick(B+q,.8)
        if b%4==0:
            cw=lambda b,d,n,v:s.cow(b,n,1.0,min(d,.6));
            if b<48:s.tune(B,T2 if 16<=b<24 or 36<=b<44 else T1,cw)
            if 36<=b<48:s.tune(B,T1,lambda b,d,n,v:s.syn('ld','saws',b,d*.8,n-12,.7,cut=2200,drive=.4))
        if b in(8,16,28,36,44):s.crash(B)
    s.riser(16,16,1);s.riser(24*4,16,1.1);s.bass808(50*4,8,29,.9,.6)
    return s.mix(1.7,-9.8,bright=1,fade=6)
# 5 ---- lofi with sax, 80, Eb
def lofi():
    s=Song('nachtbus-home',80,40,swing=.3,seed=21);P1=['Ebmaj9','Cm9','Abmaj9','Bb13'];P2=['Abmaj9','Gm7','Fm9','Bb9'];s.tr('ep',g=.95,rev=.28,sc=.25,lp=5200);s.tr('bass',g=.95);s.tr('sax',g=.9,rev=.5,dly=.2);s.tr('gt',g=.6,rev=.3,dly=.2);s.tr('kick',g=.9,lp=5000);s.tr('snare',g=.65,rev=.2,lp=7000);s.tr('hat',g=.4,lp=9000);s.tr('vin',g=1);s.tr('vb',g=.5,rev=.5,dly=.3)
    ch=lambda b:(P2 if (b//4)%4==3 else P1)[b%4]
    l,r=s.tr('vin');q=np.random.default_rng(1);x=q.normal(0,.0035,s.N).astype(np.float32);k=q.integers(0,s.N,int(s.N/SR*7));x[k]+=q.normal(0,.05,len(k)).astype(np.float32);x=np.ascontiguousarray(x);L.filt(x,s.N,3200,.6,1);l+=x;r+=np.roll(x,40)
    for b in range(38):
        c=ch(b);B=b*4;v=voiced(c,63)
        for q,d,k in ((0,1.9,.75),(2.25,.6,.5),(3,.9,.6)) if b%2 else ((0,2.4,.8),(2.75,1.1,.55)):
            for i,n in enumerate(v):s.smp('ep','electric_piano_1',B+q+i*.018,d,n,k,pan=(-.3,.3,-.1,.2,0,0)[i],R=.4,cut=5200,vib=5)
        rr=root(c,1);rr+=12 if rr<30 else 0
        if b>=2:
            for q,d,n,k in ((0,1.4,0,.9),(1.75,.3,7,.6),(2.5,1,0,.8),(3.5,.4,-1 if b%2 else 5,.6)):s.smp('bass','acoustic_bass',B+q,d,rr+n,k,cut=2600,R=.12);s.syn('bass','bass',B+q,d*.8,rr+n,.3,cut=180,env=.6)
        if b>=4 and b not in (20,21):
            for q,k in ((0,1),(1.75,.5),(2.5,.8)) if b%2==0 else ((0,1),(.75,.5),(2.25,.8)):s.kick(B+q,k,(120,50,.03,.11,.25,.2,.85,.03))
            for q in (1,3):s.snare(B+q,.8,180,dec=.1)
            for q,k in grid('x.xox.x-x.xox.xo'):s.hat(B+q,.7*k)
        if b%4==2:
            for i,n in enumerate(chord(c,4)[1:]):s.smp('gt','acoustic_guitar_nylon',B+2+i*.25,1.2,n,.5,pan=.45,R=.5)
    X="G5:1.5 F5:.5 Eb5:.5 D5:.5 Bb4:1 | C5:.5 Eb5:.5 G5:1 F5:.5 Eb5:.5 D5:1 | Eb5:1 C5:.5 Bb4:.5 G4:2 | -:.5 F4:.5 G4:.5 Bb4:.5 D5:.5 C5:1.5"
    Y="C5:1 Eb5:.5 G5:1.5 Bb5:1 | A5:.25 Bb5:.75 F5:1 D5:2 | Ab5:1.5 G5:.5 Eb5:.5 C5:1.5 | D5:.5 F5:.5 Ab5:.5 G5:.5 F5:2"
    sx=lambda b,d,n,v:s.smp('sax','tenor_sax',b,d*.97,n-12,.75,bend=-.8,bt=.09,vib=20 if d>=1 else 6,R=.25,A_=.03,cut=5200)
    s.tune(8*4,X,sx);s.tune(12*4,Y,sx);s.tune(24*4,X,sx);s.tune(28*4,Y,sx);s.tune(32*4,X,sx)
    s.tune(16*4,X,lambda b,d,n,v:s.smp('vb','vibraphone',b,d,n,.6,pan=-.3,R=.5));s.tune(20*4,"G5:2 D5:2 | Eb5:2 G5:2 | C6:2 Bb5:2 | Ab5:2 F5:2",lambda b,d,n,v:s.smp('vb','vibraphone',b,d,n,.6,pan=-.3,R=.5))
    for n in voiced('Ebmaj9',63):s.smp('ep','electric_piano_1',152,6,n,.7,cut=4800)
    s.smp('bass','acoustic_bass',152,5,39,.8,cut=2600)
    return s.mix(1.9,-13.5,bright=-1.5,fade=3)
# 6 ---- hills: bansuri, sitar, madal in 6/8 feel over an electronic floor, 96, D (Nepali pentatonic colour)
def hills():
    s=Song('pokhara-express',100,52,seed=31);P1=['D','Bm','G','A'];P2=['G','D','Em','A'];s.tr('madal',g=1.1,rev=.12);s.tr('fl',g=1.0,rev=.5,dly=.22);s.tr('sit',g=.75,rev=.3,dly=.15);s.tr('gt',g=.55,rev=.2);s.tr('bass',g=.95,sc=.35);s.tr('kick',g=.95);s.tr('clap',g=.65,rev=.3);s.tr('pad',g=.6,rev=.5,sc=.45,hp=200);s.tr('hat',g=.5);s.tr('saw',g=.5,rev=.35,sc=.5,hp=250)
    ch=lambda b:(P2 if 16<=b<24 or 36<=b<44 else P1)[b%4]
    # khyali-like cycle: 12 triplet eighths per bar of 4 beats
    K=[(0,'g',1),(2,'t',.8),(3,'t',.6),(4,'g',.7),(6,'g',1),(7,'k',.5),(8,'t',.9),(9,'t',.6),(10,'g',.8),(11,'t',.5)]
    for b in range(48):
        c=ch(b);B=b*4;big=16<=b<24 or 28<=b<44
        if b>=2:
            for q,k,v in K:s.madal(B+q/3,k,v)
        for i in range(12):
            v=voiced(c,57);n=[v[0]-12 if v[0]>50 else v[0],v[1],v[2],v[0]+12,v[2],v[1]][i%6];s.smp('gt','acoustic_guitar_nylon',B+i/3,.5,n,.62 if i%3==0 else .42,pan=-.35,R=.3)
        r=root(c,1);r+=12 if r<30 else 0
        if b>=8:
            for q,d,n in ((0,.9,0),(4/3,.5,0),(2,.9,7),(10/3,.5,12)):s.syn('bass','bass',B+q,d*.8,r+n,.9,cut=340)
        if b>=8 and b not in range(24,28):
            for q in range(4):s.kick(B+q,.9,(150,50,.03,.13,.4,.15,.85,.03))
            for q in (1,3):s.clap(B+q,.8)
            for i in range(12):s.hat(B+i/3,.6 if i%3==2 else .35)
        for n in voiced(c,62):s.syn('pad','pad',B,3.95,n,.7,cut=1200 if not big else 1900)
        if big:
            for q in (0,4/3,2,10/3):
                for n in voiced(c,66):s.syn('saw','saws',B+q,.5,n,.55,cut=2400)
        if b in(8,16,28,36):s.crash(B,.8)
    t=1/3
    A1="F#5:.667 A5:.333 B5:1 A5:.667 F#5:.333 E5:1 | D5:.667 E5:.333 F#5:1 E5:.667 D5:.333 B4:1 | D5:.667 E5:.333 G5:1 F#5:.667 E5:.333 D5:1 | E5:.667 F#5:.333 A5:1 E5:2"
    B1="B5:1 D6:.667 B5:.333 A5:.667 G5:.333 B5:1 | A5:1 F#5:.667 A5:.333 D6:2 | B5:.667 A5:.333 G5:.667 E5:.333 G5:.667 B5:.333 A5:1 | A5:.667 B5:.333 C#6:.667 B5:.333 A5:2"
    fl=lambda b,d,n,v:s.smp('fl','flute',b,d*.97,n,.9,bend=-1.5 if d>=1 else -.6,bt=.08,vib=26 if d>=1 else 0,R=.2,A_=.015,cut=10000)
    st=lambda b,d,n,v:s.smp('sit','sitar',b,max(d,.5),n-12,.8,bend=-1 if d>=1 else 0,bt=.1,R=.4,pan=.3,cut=9000)
    s.tune(4*4,A1,fl);s.tune(8*4,A1,st);s.tune(12*4,A1,fl);s.tune(16*4,B1,fl);s.tune(20*4,B1,fl);s.tune(24*4,A1,fl);s.tune(28*4,A1,st);s.tune(32*4,A1,fl);s.tune(32*4,A1,st);s.tune(36*4,B1,fl);s.tune(40*4,B1,fl);s.tune(40*4,B1,st);s.tune(44*4,A1,fl)
    for n in voiced('D',62)+[38,50]:s.smp('gt','acoustic_guitar_nylon',192,5,n,.8,R=1)
    fl(192,4,81,1)
    return s.mix(2.1,-11.5,fade=4)
# 7 ---- tropical dembow, 96, G minor
def dembow():
    s=Song('mango-avenue',96,50,seed=41);P1=['Gm9','Ebmaj7','Bb','F'];s.tr('808',g=.62);s.tr('kick',g=.9);s.tr('snare',g=.9,rev=.12);s.tr('hat',g=.6);s.tr('pan',g=1.35,rev=.35,dly=.25);s.tr('pl',g=1.35,rev=.35,dly=.3,sc=.25);s.tr('pad',g=.6,rev=.5,sc=.5,hp=200);s.tr('gt',g=1.0,rev=.2,dly=.1);s.tr('tr',g=1.05,rev=.4,dly=.2);s.tr('voc',g=1.1,rev=.45,dly=.3)
    H1="D5:.75 D5:.25 F5:.5 G5:1 F5:.5 D5:1 | Bb4:.75 C5:.25 D5:.5 G4:1.5 -:1 | D5:.75 D5:.25 F5:.5 Bb5:1 A5:.5 F5:1 | G5:.5 F5:.5 C5:1 A4:1 C5:1"
    H2="G5:.5 Bb5:.5 A5:.5 G5:1 F5:.5 D5:1 | Eb5:.5 G5:.5 F5:.5 Eb5:1 D5:.5 Bb4:1 | D5:.5 F5:.5 Bb5:.5 A5:1 F5:.5 D5:1 | C5:.5 F5:.5 A5:.5 G5:1 F5:.5 C5:1"
    for b in range(48):
        c=P1[b%4];B=b*4;r=root(c,1);r+=12 if r<29 else 0;on=4<=b<24 or 28<=b<46
        for n in voiced(c,60):s.syn('pad','pad',B,3.95,n,.7,cut=1300)
        a=voiced(c,60)
        for i,q in enumerate((0,.5,.75,1.5,2,2.5,2.75,3.5)):
            if b<4 or b>=8:s.smp('gt','acoustic_guitar_nylon',B+q,.5,a[(i*2)%len(a)]+(12 if i%3==1 else 0),.65,pan=-.3,R=.25)
        if on:
            for q in range(4):s.kick(B+q,1,(150,52,.028,.12,.4,.25,.85,.03))
            for q in (.75,1.5,2.75,3.5):s.snare(B+q,.95 if q in(1.5,3.5) else .75,260,dec=.07)
            for q,v in grid('..x...x...x...x.'):s.hat(B+q,.8*v,op=(b%2==1))
            for q,v in grid('x-o-x-o-x-o-x-o-'):s.shaker(B+q,.7*v)
            for q,d in ((0,1.2),(1.5,.4),(2,1.2),(3.5,.4)):s.bass808(B+q,d,r,.9,.3)
        if b in(4,12,28,36):s.crash(B,.8)
    pl=lambda b,d,n,v:(s.syn('pl','pluck',b,.3,n,.9),s.syn('pl','pluck',b,.3,n+12,.35,pan=.3))
    sp=lambda b,d,n,v:s.smp('pan','steel_drums',b,d,n,.75,pan=.2,R=.3)
    tp=lambda b,d,n,v:s.smp('tr','trumpet',b,d*.92,n,.75,bend=-.5,bt=.05,vib=12 if d>=1 else 0,R=.1,cut=7500)
    vc=lambda b,d,n,v:s.smp('voc','choir_aahs',b,d*.8,n,.9,bend=-2,bt=.06,R=.12,cut=6000)
    for b in (4,8,28,32):s.tune(b*4,H1,sp)
    for b in (12,16,36,40):s.tune(b*4,H2,pl)
    for b in (16,40):s.tune(b*4,H2,tp)
    for b in (20,24):s.tune(b*4,H1,vc)
    s.tune(44*4,H1,sp);s.riser(24*4,16,1);s.riser(0,16,.6)
    return s.mix(1.8,-10.8,fade=5)
# 8 ---- liquid drum and bass, 172, E minor
def dnb():
    s=Song('gotthard-172',172,96,seed=51);P1=['Em9','Cmaj9','G','D'];s.tr('pad',rev=.6,sc=.35,g=.75,hp=180);s.tr('reese',sc=.4,g=.85);s.tr('kick',g=1);s.tr('snare',g=1.0,rev=.14);s.tr('hat',g=.55);s.tr('pno',g=.75,rev=.45,dly=.2);s.tr('ld',g=.9,rev=.4,dly=.3);s.tr('voc',g=1.0,rev=.6,dly=.3);s.tr('ghost',g=.5)
    ch=lambda b:P1[(b//2)%4]
    for b in range(92):
        c=ch(b);B=b*4;on=16<=b<48 or 56<=b<88
        if b%2==0:
            for n in voiced(c,61):s.syn('pad','pad',B,7.9,n,.75,cut=1200 if not on else 2000)
            if on:
                r=root(c,1);r+=12 if r<28 else 0
                for q,d,n in ((0,2.4,0),(2.5,1.2,0),(4,2,12),(6.5,1.2,7)):s.syn('reese','reese',B+q,d,r+n,.95,cut=380+240*((b//2)%2),env=.8)
            v=voiced(c,67)
            for i,q in enumerate((0,.75,1.5,2.5,3.25,4,4.75,5.5,6.5,7.25)):s.smp('pno','acoustic_grand_piano',B+q,.9,v[(i*2)%len(v)]+(12 if i%4==3 else 0),.6 if i%3 else .8,pan=-.2+.1*(i%5),R=.35,cut=9000)
        if on:
            s.kick(B,1,(190,52,.025,.1,.6,.35,.9,.03));s.kick(B+2.5,.95,(190,52,.025,.1,.6,.35,.9,.03))
            for q in (1,3):s.snare(B+q,1,215,dec=.12)
            for q in (1.75,2.25,3.75):s.snare(B+q,.22,230,'ghost',dec=.05)
            for q,v in grid('x-o-x-o-x-o-x-o-'):s.hat(B+q,.75*v)
            s.hat(B+.5,.4,op=True);s.hat(B+2.5,.4,op=True)
        elif 8<=b<16 or 48<=b<56:
            for q in range(0,4):s.hat(B+q,.4)
            if b%8>=6:
                for q in range(8):s.snare(B+q*.5,.25+.05*q+(.2 if b%8==7 else 0),dec=.06)
        if b in(16,32,56,72):s.crash(B)
    M="B5:3 A5:1 G5:2 E5:2 | G5:3 E5:1 D5:4 | B5:3 D6:1 B5:2 G5:2 | A5:3 F#5:1 D5:4"
    N="E5:1 G5:1 B5:2 A5:1 G5:1 E5:2 | D5:1 E5:1 G5:2 E5:4 | G5:1 B5:1 D6:2 B5:1 A5:1 G5:2 | F#5:1 A5:1 D5:6"
    ld=lambda b,d,n,v:s.syn('ld','lead',b,d*.95,n,.8,cut=2800)
    vc=lambda b,d,n,v:s.smp('voc','choir_aahs',b,d*.95,n,.8,bend=-1,bt=.08,vib=14,R=.35,A_=.05,cut=6500)
    for b in (8,48):s.tune(b*4,M,vc)
    for b in (24,40,64):s.tune(b*4,M,vc)
    for b in (32,56,72,80):s.tune(b*4,N,ld)
    s.tune(80*4,M,vc);s.riser(8*4,32,1);s.riser(48*4,32,1)
    return s.mix(2.2,-10.5,fade=7)
S=dict(neon=neon,funk=funk,house=house,phonk=phonk,lofi=lofi,hills=hills,dembow=dembow,dnb=dnb)
if __name__=='__main__':
    for k in (sys.argv[1:] or S):S[k]()

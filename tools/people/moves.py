# carries the movements over to the joints of the new bodies; keeps names, root offsets and what hands and feet touch
import json,struct;from shape import *
b=open(HERE+'moves.bin','rb').read();_n=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+_n]);_o=4+_n;OB=H['bones'];CL=H['clips'];NF=H['nf']
OF=np.frombuffer(b,np.int16,NF*len(OB)*12,_o+H['frames']).reshape(NF,-1,3,4)/10900.
OJ={k:np.array(v) for k,v in H['rest'].items()}
BN=['Hips','Abdomen','Torso','Neck','Head']+[k+s for s in 'LR' for k in('Shoulder','UpperArm','LowerArm','Palm','FingA','FingB','Thumb','UpperLeg','LowerLeg','Foot','Toe','ShoulderHalf','ElbowHalf','Twist','HipHalf','KneeHalf')]
nz=lambda v:v/max(np.linalg.norm(v),1e-9)
def swing(a,b):
    a,b=nz(a),nz(b);c=np.cross(a,b);d=a@b
    if d<-.9999:return -np.eye(3)
    K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+d)
def axang(a,t):a=nz(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def fr(d,l):d=nz(d);h=nz(np.cross(d,l));return np.stack([d,np.cross(h,d),h],1)   # along, side, across
from scipy.spatial.transform import Rotation as Ro
def half(a,b,t=.5):r=Ro.from_matrix(a.T@b).as_rotvec();return a@Ro.from_rotvec(r*t).as_matrix()
SEAT={'sit','astride','bench','ground','hang','swim','float','climb'};HANDS={'sit','astride','stand','ski','hang'};STILLFEET={'sit','astride','bench','ground','hang'}
# hands a little lower than the old, taller figure had them, so that they meet wheels and handlebars
REACH={'sit':(0,-.13,.03),'astride':(0,-.36,0),'ski':(0,-.03,-.42)}
# a little higher on car seats, since the new figures are shorter from the hip up
LIFT={'sit':.06,'bench':.06}
AIR={'jump','fall'}
# how far the fingers close: first joints, the others, thumb (degrees), left and right
CURL={'':((20,28,8),)*2,'climb':((34,40,10),)*2,'carry':((20,28,8),(76,94,34)),'slash':((20,28,8),(76,94,34)),'torch':((20,28,8),(76,94,34)),'ready':((60,72,26),(72,90,32)),'aim':((58,70,26),(66,84,30)),'bow':((74,92,32),(56,76,20)),'sit':((74,92,30),)*2,'astride':((78,96,32),)*2,'stand':((74,92,30),)*2,'ski':((78,96,32),)*2,'hang':((78,96,32),)*2,'run':((46,58,18),)*2,'walk':((26,34,10),)*2,'clap':((4,6,0),)*2,'wave':((20,28,8),(-2,4,0)),'phone':((20,28,8),(34,46,20)),'swim':((4,8,0),)*2,'float':((10,14,0),)*2,'point':((30,40,10),(6,8,14)),'cheer':((58,66,24),)*2,'dance':((34,44,12),)*2,'dance2':((40,50,14),)*2,'ground':((14,20,4),)*2,'fall':((6,12,0),)*2,'surf':((6,12,0),)*2,'talk':((18,24,6),(12,20,4))}
# turning the forearm so that the palm looks at the thigh, or at the face with the phone
SUP={'idle':(38,38),'walk':(38,38),'wave':(38,0),'phone':(38,62),'point':(20,0),'talk':(10,10),'lean':(0,0)}
def build(sex):
    J=rest(sex);T=np.zeros((NF,len(BN),3));RR=np.zeros((NF,len(BN),3,3));sole=(M if sex=='m' else F)[:13380,1].min()*S-.02
    legL=lambda s:(np.linalg.norm(J['LowerLeg'+s]-J['UpperLeg'+s]),np.linalg.norm(J['Foot'+s]-J['LowerLeg'+s]));hip=(J['UpperLegL']+J['UpperLegR'])/2;hipO=(OJ['UpperLegL']+OJ['UpperLegR'])/2
    for name,(f0,n,_,_) in CL.items():
      for f in range(f0,f0+n):
       up=LIFT.get(name,0.)*(1 if sex=='m' else 1.45)
       for again in(0,1):
        A={k:OF[f,i,:,:3]/1.06445 for i,k in enumerate(OB)};P=lambda k,j:OF[f,OB.index(k),:,:3]@j+OF[f,OB.index(k),:,3];D=lambda a,b_:nz(P(a,OJ[b_])-P(a,OJ[a]))
        R={k:A[k] for k in('Hips','Abdomen','Torso','Neck','Head')};p={}
        hc=P('Body',hipO)+np.array([0,up,0]);p['Hips']=hc+R['Hips']@(J['Hips']-hip)
        for a,b_ in(('Hips','Abdomen'),('Abdomen','Torso'),('Torso','Neck'),('Neck','Head')):p[b_]=p[a]+R[a]@(J[b_]-J[a])
        body=A['Body']
        for s in 'LR':
            k=1 if s=='L' else -1
            # legs
            U,L_,Ft,To=('UpperLeg'+s,'LowerLeg'+s,'Foot'+s,'Toe'+s);p[U]=hc+body@(J[U]-hip);l1,l2=legL(s)
            u=nz(P(U,OJ[L_])-P(U,OJ[U]));heel=OJ[Ft];w=nz(P(L_,heel)-P(L_,OJ[L_]));R[Ft]=A[Ft]
            if name in STILLFEET:
                # the ankle where it was, the knee bends on the same side
                t=P(Ft,np.array([heel[0],.0316+(J[Ft][1]-sole)*.62,heel[2]+.012]));d=t-p[U];ln=np.linalg.norm(d);ln=min(ln,(l1+l2)*.9995);d=nz(d);kn=P(U,OJ[L_])-P(U,OJ[U]);side=nz(kn-d*(kn@d));c=(l1*l1+ln*ln-l2*l2)/(2*l1*ln);c=np.clip(c,-1,1);u=d*c+side*np.sqrt(1-c*c);w=nz(p[U]+d*ln-(p[U]+u*l1))
            u0=nz(J[L_]-J[U]);w0=nz(J[Ft]-J[L_]);fwd=body[:,2]
            hr=nz(np.cross(nz(u),fwd)) if abs(nz(u)@fwd)<.95 else nz(np.cross(u,body@np.array([0,1.,0])));h0=nz(np.cross(u0,[0,0,1.]))
            # the knee keeps pointing where the leg bends
            fl=np.cross(w,u);m=np.linalg.norm(fl);q=np.clip((m-.12)/.25,0,1)
            if fl@hr<0:fl=-fl*0+hr*m
            hr=nz(hr*(1-q)+fl/max(m,1e-6)*q) if m>1e-6 else hr
            R[U]=fr(u,np.cross(hr,u))@fr(u0,np.cross(h0,u0)).T;R[L_]=fr(w,np.cross(hr,w))@fr(w0,np.cross(h0,w0)).T
            p[L_]=p[U]+R[U]@(J[L_]-J[U]);p[Ft]=p[L_]+R[L_]@(J[Ft]-J[L_])
            # arms: the shoulder rises with the arm, the elbow turns to where the arm bends
            Sh,Ua,La,Pa=('Shoulder'+s,'UpperArm'+s,'LowerArm'+s,'Palm'+s);u=nz(P(Ua,OJ[La])-P(Ua,OJ[Ua]));w=nz(P(La,OJ[Pa])-P(La,OJ[La]))
            RT=R['Torso'];ul=RT.T@u;el=np.arcsin(np.clip(ul[1],-1,1));lift=np.radians(24)*np.clip((el+np.radians(35))/np.radians(115),0,1);R[Sh]=A[Sh]@axang([0,0,1.],k*lift)
            p[Sh]=p['Torso']+RT@(J[Sh]-J['Torso']);p[Ua]=p[Sh]+R[Sh]@(J[Ua]-J[Sh]);a1,a2=np.linalg.norm(J[La]-J[Ua]),np.linalg.norm(J[Pa]-J[La])
            tgt=None
            if name in HANDS:tgt=P(Pa,OJ[Pa])+np.array(REACH.get(name,(0,0,0)))
            if name=='clap':tgt=P(Pa,OJ[Pa])*np.array([.8,1,1])+np.array([0,up-.2,0])
            if tgt is not None:
                d=tgt-p[Ua];ln=min(np.linalg.norm(d),(a1+a2)*.995);d=nz(d);side=u-d*(u@d);pole=np.array([k*.35,-1,-.25]) if name in('sit','stand','astride') else side
                side=nz(nz(side)*.5+nz(pole-d*(pole@d))*.5);c=np.clip((a1*a1+ln*ln-a2*a2)/(2*a1*ln),-1,1);u=d*c+side*np.sqrt(1-c*c);w=nz(d*ln-u*a1)
            u0=nz(J[La]-J[Ua]);w0=nz(J[Pa]-J[La]);h0=nz(np.cross(u0,w0));hd=nz(RT@swing(u0,RT.T@u)@h0);hf=np.cross(u,w);m=np.linalg.norm(hf);q=np.clip((m-.1)/.35,0,1);q=q*q*(3-2*q)
            if hf@hd<-.3*m:q*=.35
            hr=nz(hd*(1-q)+hf/max(m,1e-6)*q);hr=nz(hr-u*(hr@u));R[Ua]=np.stack([u,np.cross(hr,u),hr],1)@np.stack([u0,np.cross(h0,u0),h0],1).T
            hw=nz(hr-w*(hr@w));hw0=nz(h0-w0*(h0@w0));R[La]=np.stack([w,np.cross(hw,w),hw],1)@np.stack([w0,np.cross(hw0,w0),hw0],1).T
            p[La]=p[Ua]+R[Ua]@(J[La]-J[Ua]);p[Pa]=p[La]+R[La]@(J[Pa]-J[La])
            # hand: along the palm, thumb side
            old=np.stack([nz(OJ['MiddleHand'+s]-OJ[Pa]),[0,0,1.]]);lat=J['index'+s]-J['pinky'+s];mid=(J['index'+s]+J['pinky'+s])/2-J[Pa];R[Pa]=A[Pa]@fr(old[0],old[1])@fr(mid,lat).T;R[Pa]=axang(w,-k*np.radians(SUP.get(name,(0,0))[0 if s=='L' else 1]))@R[Pa]
            ca,cb,ct=np.radians(CURL.get(name,CURL[''])[0 if s=='L' else 1]);ax=nz(lat)   # fingers close towards the palm
            nrm=np.cross(nz(mid),nz(lat))*k;ax=ax*k
            R['FingA'+s]=R[Pa]@axang(ax,ca);p['FingA'+s]=p[Pa]+R[Pa]@(J['FingA'+s]-J[Pa]);R['FingB'+s]=R['FingA'+s]@axang(ax,cb);p['FingB'+s]=p['FingA'+s]+R['FingA'+s]@(J['FingB'+s]-J['FingA'+s])
            td=nz(J['ttip'+s]-J['Thumb'+s]);R['Thumb'+s]=R[Pa]@axang(ax,ct*.9)@axang(np.cross(td,nz(mid)),np.radians(10 if name in('wave','fall','surf') else 20));p['Thumb'+s]=p[Pa]+R[Pa]@(J['Thumb'+s]-J[Pa])
            # in-between bones keep the volume of shoulder, elbow, hip and knee
            R['ShoulderHalf'+s]=half(R[Sh],R[Ua]);p['ShoulderHalf'+s]=p[Ua];R['ElbowHalf'+s]=half(R[Ua],R[La]);p['ElbowHalf'+s]=p[La]
            rel=Ro.from_matrix(R[La].T@R[Pa]).as_quat();ax_=w0;tw=2*np.arctan2(rel[:3]@ax_,rel[3]);tw=(tw+np.pi)%(2*np.pi)-np.pi;R['Twist'+s]=R[La]@axang(ax_,tw*.5);p['Twist'+s]=p[La]
            R['HipHalf'+s]=half(R['Hips'],R[U]);p['HipHalf'+s]=p[U];R['KneeHalf'+s]=half(R[U],R[L_]);p['KneeHalf'+s]=p[L_]
            # toes stay flat while the heel is up
            fz=R[Ft][:,2];pt=np.arcsin(np.clip(-fz[1],-1,1));bend=np.clip(pt,0,.75) if name in('walk','run','dance','dance2','clap','idle') else np.clip(pt-.35,0,.4)*0;R[To]=R[Ft]@axang([1.,0,0],-bend);p[To]=p[Ft]+R[Ft]@(J[To]-J[Ft])
        # feet on the ground where they were
        if name not in SEAT:
            y=[];yo=[]
            for s in 'LR':
                Ft='Foot'+s;To='Toe'+s
                y+=[(p[Ft]+R[Ft]@(np.array([J[Ft][0],sole,J[Ft][2]-.06])-J[Ft]))[1],(p[To]+R[To]@(np.array([J[To][0],sole,J[To][2]+.05])-J[To]))[1],(p[To]+R[To]@(np.array([J[To][0],sole,J[To][2]])-J[To]))[1]]
                yo+=[P(Ft,np.array([OJ[Ft][0],0,OJ[Ft][2]-.03]))[1],P(Ft,np.array([OJ[Ft][0],0,.17]))[1]]
            dy=min(yo)-min(y)
            if name in('walk','clap','idle','stand','ski','wave','dance','dance2','point','phone','talk','lean','surf','crouch','sneak','carry','ready','aim','bow','slash','torch'):dy=-min(y)
            up+=dy
        for i,k_ in enumerate(BN):RR[f,i]=R[k_];T[f,i]=p[k_]-R[k_]@(J[k_] if k_ in J else J[{'ShoulderHalf':'UpperArm','ElbowHalf':'LowerArm','Twist':'LowerArm','HipHalf':'UpperLeg','KneeHalf':'LowerLeg'}[k_[:-1]]+k_[-1]])
    return RR,T

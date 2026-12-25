# bone weights of the MakeHuman rig folded onto the game's bones
from moves import *
import re
def tgt(n):
    s=n[-1] if n[-2:] in('.L','.R') else '';b=n[:-2] if s else n
    if s:
        if b=='clavicle':return[('Shoulder'+s,1)]
        if b=='shoulder01':return[('Shoulder'+s,.35),('ShoulderHalf'+s,.65)]
        if b=='upperarm01':return[('UpperArm'+s,1)]
        if b=='upperarm02':return[('UpperArm'+s,1)]
        if b=='lowerarm01':return[('LowerArm'+s,1)]
        if b=='lowerarm02':return[('Twist'+s,1)]
        if b.startswith('finger1'):return[('Thumb'+s,1)] if b[-1]!='1' else [('Thumb'+s,.8),('Palm'+s,.2)]
        if re.match('finger[2-5]-1',b):return[('FingA'+s,1)]
        if b.startswith('finger'):return[('FingB'+s,1)]
        if b=='wrist' or b.startswith('metacarpal'):return[('Palm'+s,1)]
        if b=='pelvis':return[('Hips',1)]
        if b.startswith('upperleg'):return[('UpperLeg'+s,1)]
        if b.startswith('lowerleg'):return[('LowerLeg'+s,1)]
        if b=='foot':return[('Foot'+s,1)]
        if b.startswith('toe'):return[('Toe'+s,1)]
        if b=='breast':return[('Torso',1)]
        return[('Head',1)]
    return{'root':[('Hips',1)],'spine05':[('Hips',1)],'spine04':[('Hips',.4),('Abdomen',.6)],'spine03':[('Abdomen',.7),('Torso',.3)],'spine02':[('Torso',1)],'spine01':[('Torso',1)],'neck01':[('Neck',.75),('Torso',.25)],'neck02':[('Neck',.8),('Head',.2)],'neck03':[('Neck',.35),('Head',.65)]}.get(b,[('Head',1)])
NBN=len(BN);_I={k:i for i,k in enumerate(BN)};_map=np.zeros((len(BM['bones']),NBN))
for i,q in enumerate(BM['bones']):
    for k,w in tgt(q['name']):_map[i,_I[k]]+=w
W0=np.zeros((NV,NBN));_v=np.repeat(np.arange(NV),np.diff(BA['wOff'].astype(np.int64)));np.add.at(W0,_v,_map[BA['wBone']]*BA['wVal'][:,None]);W0/=np.maximum(W0.sum(1,keepdims=True),1e-9)
def halves(W):
    # between two bones of a joint the weight goes through the bone in between
    W=W.copy()
    for s in 'LR':
        for a,h,b in(('Shoulder','ShoulderHalf','UpperArm'),('UpperArm','ElbowHalf','LowerArm'),('Hips','HipHalf','UpperLeg'),('UpperLeg','KneeHalf','LowerLeg')):
            ia=_I[a+s] if a!='Hips' else _I['Hips'];ib,ih=_I[b+s],_I[h+s];m=2*np.minimum(W[:,ia],W[:,ib])
            if a=='Shoulder':m0=2*np.minimum(W[:,ia]+W[:,_I['Torso']],W[:,ib]);t=np.minimum(W[:,ia],m0/2);W[:,ih]+=t*2*0+m0/2+t;W[:,ia]-=t;W[:,ib]-=m0/2;W[:,_I['Torso']]-=0;W[:,ih]-=(m0/2+t)-(t+m0/2);continue
            W[:,ih]+=m;W[:,ia]-=m/2;W[:,ib]-=m/2
    W=np.maximum(W,0);return W/W.sum(1,keepdims=True)
def top4(W):
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);w[w<.012]=0;w/=w.sum(1,keepdims=True);return i,w

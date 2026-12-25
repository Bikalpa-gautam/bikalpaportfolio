# the man and the woman: shapes, joints and scale
from mh import *
RACE=(.55,.25,.2)
HAND=[(f'armslegs/{s}-hand-fingers-distance-decr',.8) for s in 'lr']
# a calm, friendly face: brows a little up, corners of the mouth too
EX=[(f'expression/units/{r}/{n}',w*k) for r,w in zip(('caucasian','asian','african'),RACE) for n,k in (('eyebrows-left-inner-up',.34),('eyebrows-right-inner-up',.34),('eyebrows-left-up',.25),('eyebrows-right-up',.25),('mouth-corner-puller',.22),('eye-left-closure',.10),('eye-right-closure',.10))]
HAND+=EX
EXM=[('eyebrows/eyebrows-trans-up',.35),('chin/chin-prominent-incr',.10)]
EXF=[('eyebrows/eyebrows-trans-up',.45),('head/head-oval',.40),('chin/chin-width-decr',.35),('chin/chin-prominent-decr',.20),('chin/chin-bones-decr',.25),('nose/nose-volume-decr',.30),('nose/nose-scale-horiz-decr',.25),('nose/nose-point-up',.15),('mouth/mouth-upperlip-volume-incr',.35),('mouth/mouth-lowerlip-volume-incr',.25),('forehead/forehead-nubian-decr',0)]+[(f'eyes/{s}-eye-{n}',w) for s in 'lr' for n,w in (('scale-incr',.30),('corner2-up',.25))]
M=person('male',RACE,.58,.47,.5,.85,HAND+EXM);F=person('female',RACE,.5,.44,.5,.85,HAND+EXF)
S=.1045   # decimetres to metres, a man of 1.80 m
def joints(v):return {k:v[i].mean(0) for k,i in BM['joints'].items()}
def rest(sex):
    j=joints(M if sex=='m' else F);h=lambda k:j[k+'____head']*S;t=lambda k:j[k+'____tail']*S;J={}
    J['Hips']=h('spine05');J['Abdomen']=h('spine04');J['Torso']=h('spine02');J['Neck']=h('neck01');J['Head']=h('neck03')
    for s in 'LR':
        e='.'+s;J['Shoulder'+s]=h('clavicle'+e);J['UpperArm'+s]=h('upperarm01'+e);J['LowerArm'+s]=h('lowerarm01'+e);J['Palm'+s]=h('wrist'+e)
        J['FingA'+s]=np.mean([h(f'finger{i}-1'+e) for i in(2,3,4,5)],0);J['FingB'+s]=np.mean([h(f'finger{i}-2'+e) for i in(2,3,4,5)],0);J['Thumb'+s]=h('finger1-1'+e);J['ttip'+s]=t('finger1-3'+e)
        J['UpperLeg'+s]=h('upperleg01'+e);J['LowerLeg'+s]=h('lowerleg01'+e);J['Foot'+s]=h('foot'+e);J['Toe'+s]=np.mean([h(f'toe{i}-1'+e) for i in(1,2,3)],0)
        J['index'+s]=h('finger2-1'+e);J['pinky'+s]=h('finger5-1'+e)
    return J

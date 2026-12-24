import os,subprocess,concurrent.futures as cf
B='https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/'
N=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']
I={'electric_piano_1':(3,6),'tenor_sax':(3,5),'acoustic_guitar_nylon':(3,6),'slap_bass_1':(1,3),'brass_section':(3,5),'string_ensemble_1':(3,6),'flute':(4,6),'choir_aahs':(3,5),'marimba':(3,6),'steel_drums':(4,6),'sitar':(3,5),'acoustic_grand_piano':(3,6),'acoustic_bass':(1,3),'electric_guitar_muted':(3,5),'electric_guitar_clean':(3,5),'trumpet':(4,5),'overdriven_guitar':(2,4),'vibraphone':(4,6)}
def one(a):
    i,n,o=a;d=f'sf/{i}';os.makedirs(d,exist_ok=True);p=f'{d}/{n}{o}'
    if os.path.exists(p+'.wav'):return 0
    r=subprocess.run(['curl','-sf','-o',p+'.mp3',B+f'{i}-mp3/{n}{o}.mp3']);
    if r.returncode:return 1
    subprocess.run(['ffmpeg','-v','error','-y','-i',p+'.mp3','-ac','1','-ar','44100',p+'.wav']);os.remove(p+'.mp3');return 0
J=[(i,n,o) for i,(a,b) in I.items() for o in range(a,b+1) for n in ('C','Eb','Gb','A')]
with cf.ThreadPoolExecutor(8) as x:print(len(J),'failed',sum(x.map(one,J)))

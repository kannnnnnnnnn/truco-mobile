"""Synchronized percussion and bass stems plus stings for the 96 BPM table music."""
from compose import R, chords, rng, np, subprocess
def render(name,seconds,events):
    mix=np.zeros(round(seconds*R))
    for start,voice,note,volume in events:
        n=round(R*start)
        t=np.arange(min(len(mix)-n,round(1.65*R)))/R
        a=2*np.pi*440*2**((note-69)/12)*t
        noise=rng.normal(size=len(t))
        if voice=='drum':
            x=np.exp(-15*t)*(np.sin(a+6*(1-np.exp(-60*t)))+.32*np.sin(1.54*a))+.14*noise*np.exp(-84*t)
        elif voice=='rim':
            x=(np.sin(a)+.65*np.sin(1.5*a)+noise*.88)*np.exp(-58*t)
        elif voice=='rattle':
            x=np.diff(noise,prepend=0)*np.exp(-34*t)*np.minimum(1,130*t)*.46
        elif voice=='bass':
            x=np.exp(-4*t)*(np.sin(a)+.34*np.sin(2*a)+.17*np.sin(3*a))
        else:
            x=sum(np.sin(k*a)*np.exp(-(3+1.8*k)*t)/k for k in range(1,8))+.2*np.sin(4.03*a)*np.exp(-12*t)
        mix[n:n+len(t)]+=x*volume*np.minimum(t*480,1)
    mix+=np.roll(mix,int(.067*R))*.095
    mix[-300:]*=np.linspace(1,0,300)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','96k',name+'.mp3'],input=(.87*np.tanh(mix)).astype('<f4').tobytes(),check=True)
groove=[];bass=[]
for bar in range(16):
    root,notes=chords[(bar+4)%16]
    for step in [.75,1.5,2.75,3.5]:
        groove.append(((bar*4+step)*.625,'drum',48 if step%1==.75 else 54,.57))
    for step in [.5,1.25,2.5,3.75]:
        groove.append(((bar*4+step)*.625,'rattle',0,.34))
    for step,m in [(0,root),(1.5,root+12),(2,root+7),(3.5,root+12)]:
        bass.append(((bar*4+step)*.625,'bass',m,.56))
    for j in range(4):
        bass.append(((bar*4+j+.5)*.625,'pluck',notes[j],.21))
render('groove',40,groove)
render('drive',40,bass)
for i,n in enumerate([3,6,9,12]):
    hits=[(.045*j,'rim',72+j,.21+j*.045) for j in range(2+i)]
    hits.extend([(.1+i*.045,'drum',44-i*2,1.6),(.14+i*.045,'rattle',0,.66)])
    if i>1:hits.append((.42,'drum',52,.86))
    render('call'+str(n),.88,hits)
for win in [True,False]:
    notes=[60,64,67,72,76,79,76,79,84] if win else [69,67,64,60,57]
    seq=[(.13*j,'pluck',n,.63) for j,n in enumerate(notes)]
    t=len(notes)*.13
    seq += [(t+i*.021,'pluck',m,.41) for i,m in enumerate([48,55,64,67,72,76] if win else [45,52,60,64])]
    if win:seq += [(i*.25,'drum',48+i%2*7,.69) for i in range(6)]+[(i*.125,'rattle',0,.32) for i in range(12)]
    render('victory' if win else 'defeat',2.65,seq)

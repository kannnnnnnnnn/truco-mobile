"""Build original procedural surf, card-contact and applause layers. Requires numpy and FFmpeg."""
from pathlib import Path
import numpy as np,subprocess as sp
root=Path('dist/client') if Path('dist/client').is_dir() else Path('.')
rng=np.random.default_rng(28)
sr=24000
def save(name,y):
 y=.84*y/np.max(abs(y))
 sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-i','-','-b:a','80k',str(root/(name+'.mp3'))],input=y.astype('<f4').tobytes(),check=True)
def air(n,f,q):
 x=np.fft.rfft(rng.standard_normal(n))
 z=np.fft.rfftfreq(n,1/sr)
 return np.fft.irfft(x*np.exp(-.5*((z-f)/q)**2)*np.minimum(1,z/210),n)
def add(y,t,x):y[int(t*sr):int(t*sr)+len(x)]+=x
n=sr*16
t=np.arange(n)/sr
swell=(.6+.24*np.sin(2*np.pi*t*3/16)+.14*np.cos(2*np.pi*t*5/16))
y=air(n,330,290)*swell+air(n,1550,830)*swell**3*.46+air(n,5400,1500)*swell**6*.19
save('shore',y)
t=np.arange(3300)/sr
save('felt',(.55*air(len(t),980,490)*np.exp(-115*t)+np.sin(2*np.pi*(212*t-396*t*t))*.58*np.exp(-47*t)+air(len(t),3050,900)*.36*np.exp(-280*t))*np.minimum(1,t*3500))
y=np.zeros(sr*2)
for k in range(32):
 x=sp.check_output(['ffmpeg','-v','error','-i',str(root/'audio'/('rezo-6-'+str(k%2)+'.mp3')),'-ar',str(sr),'-f','f32le','-'])
 a=np.frombuffer(x,'<f4')
 a=a[np.flatnonzero(abs(a)>.012)[0]:][:13500]
 a=np.interp(np.arange(0,len(a),rng.uniform(.57,1.05)),np.arange(len(a)),a)
 add(y,rng.uniform(.01,.52),a*np.hanning(len(a))*.36)
for k in range(86):
 t=np.arange(2200)/sr
 add(y,rng.uniform(.25,1.64),air(len(t),rng.uniform(850,1900),680)*np.exp(-t*76)*rng.uniform(.15,.56))
y+=air(len(y),800,450)*.18
save('stands',y*np.interp(np.arange(len(y))/sr,[0,.25,.5,1.1,1.85,2],[0,.41,1,.48,0,0]))

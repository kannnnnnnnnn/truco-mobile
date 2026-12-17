"""Render the four Brazilian calls from the approved v71 cast. Requires NumPy, FFmpeg and Git.
Run from the engineering repo with python call_mix.py dist/client or pass a staging directory."""
import sys, subprocess as sp, numpy as np
from pathlib import Path
R=24000
out=Path(sys.argv[1])/'audio/pt'
out.mkdir(exist_ok=True,parents=True)
def ff(x,*args):
 return sp.run(['ffmpeg','-v','error','-y',*args],input=x,stdout=sp.PIPE,check=True).stdout
raw=['-f','f32le','-ar',str(R),'-ac','1']
def name(i,p,v):
 return (f'2-{i}' if p==2 else ['shout','raise6','raise9','raise12'][i]+f'-{p}-{v}')+'.mp3'
def read(n):
 x=sp.check_output(['git','show','b9fe058:dist/client/audio/pt/'+n])
 y=np.frombuffer(ff(x,'-i','-',*raw,'-'),'<f4')
 a=np.where(abs(y)>max(abs(y))*.032)[0]
 return y[max(0,a[0]-440):a[-1]+900].astype(float)
# Stretch the stressed vowel using locally correlated waveform overlaps.
def stretch(x,length):
 w=720;h=360
 y=np.zeros(length+w); x=np.pad(x,(0,w))
 for j in range(0,length,h):
  pos=int(j*(len(x)-w)/length)
  if j:
   lo=max(0,pos-174);hi=min(len(x)-w,pos+175)
   d=x[lo:hi+h-1]; norm=np.cumsum(np.r_[0,d*d])
   pos=lo+np.argmax(np.correlate(d,y[j:j+h])/np.sqrt(norm[h:]-norm[:-h]+1e-6))
  ramp=np.linspace(0,1,h)
  y[j:j+h]+=ramp*(x[pos:pos+h]-y[j:j+h])
  y[j+h:j+w]=x[pos+h:pos+w]
 return y[:length]
def shape(x,i,p,v):
 t=np.arange(len(x))/len(x)
 # Preserve consonants at the front and back, project the accented vowel.
 attack=[.19,.21,.12,.13][i]
 pitch=np.interp(t,[0,attack,attack+.11,.54,.76,1],[-1,1,2.3+.38*i,1.7+.25*i,.2,-2.2])
 pitch+=.32*np.sin(t*28+v)+[0,.35,-.45][v]
 if p==0:pitch-=1.65
 if p==2:pitch+=.6
 phase=np.cumsum(2**(pitch/12))
 y=np.interp(np.arange(0,len(x)),phase,x)
 a=int(attack*len(y)); b=int(len(y)*[.48,.56,.47,.44][i])
 extra=int(R*([.71,.77,.83,.92][i]+[0,.055,-.04][v]))-len(y)
 mid=stretch(y[a-240:b+240],b-a+480+max(0,extra))
 fade=np.linspace(0,1,240)
 mid[:240]=mid[:240]*fade+y[a-240:a]*(1-fade)
 mid[-240:]=mid[-240:]*(1-fade)+y[b:b+240]*fade
 z=np.r_[y[:a-240],mid,y[b+240:]]
 # Drive the pitch through the sustained note rather than freezing the vowel.
 u=np.arange(len(z))/len(z)
 bend=np.interp(u,[0,.12,.29,.47,.63,.78,1],[-1.3,-1,0,1.35,1.1,-.8,-1.45])
 bend+=.19*np.sin(u*33)*np.sin(u*np.pi)
 phase=np.cumsum(2**(bend/12))
 z=np.interp(phase, np.arange(len(z)),z,right=0)
 z/=max(abs(z))
 z=np.tanh(z*(1.48+.1*i))
 return z/np.sqrt(np.mean(z*z))
def render(i):
 bank={(p,v):shape(read(name(i,p,v)),i,p,v) for p in range(4) for v in range(1 if p==2 else 3)}
 for (p,v),lead in bank.items():
  y=np.pad(lead,(0,6000))
  for j,q in enumerate(k for k in range(4) if k!=p):
   gain=[[.07,0,0],[.11,.06,0],[.14,.09,.06],[.18,.14,.09]][i][j]
   if not gain:continue
   x=bank[q,0 if q==2 else (v+j+1)%3]
   delay=R*(.027+.022*j)
   y+=gain*np.interp((np.arange(len(y))-delay)*len(x)/len(lead),np.arange(len(x)),x,left=0,right=0)
  # Short diffuse room reflections, no repeated syllables.
  rng=np.random.default_rng(42)
  for ms in rng.uniform(34,177,28):
   n=int(ms*24)
   y[n:n+len(lead)]+=lead*rng.choice([-1,1])*(.041+.006*i)*np.exp(-ms/89)
  y*=.157/np.sqrt(np.mean(y[:len(lead)]**2))
  ff(y.astype('<f4').tobytes(),*raw,'-i','-','-af',f'highpass=f=90,equalizer=f=2150:t=q:w=1.1:g=2.6,volume={i*.7}dB,alimiter=limit=0.78:level=0:latency=1','-b:a','112k',str(out/name(i,p,v)))
for i in range(4):render(i)

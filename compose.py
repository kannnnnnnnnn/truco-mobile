"""Render original instrumental loops. Requires numpy and ffmpeg."""
import subprocess
import numpy as np
R=32000
rng=np.random.default_rng(29)
chords=[
 (41,[57,60,64,67]),(40,[55,58,62,64]),(38,[53,57,60,64]),(43,[53,57,59,64]),
 (36,[52,55,59,62]),(45,[55,61,64,70]),(38,[53,57,60,64]),(36,[52,58,62,67]),
 (41,[57,60,64,67]),(46,[56,60,62,67]),(40,[55,59,62,67]),(45,[55,58,61,64]),
 (38,[53,57,60,64]),(43,[53,57,59,64]),(36,[52,55,59,62]),(36,[52,58,62,67])]
def render(name,bpm,bright,city=0):
 beat=60/bpm
 size=round(R*beat*64)
 bus=np.zeros((size,2))
 def put(b,y,pan=0):
  j=round(R*(b*beat+rng.normal(0,.005)))%size
  z=y[:,None]*np.sqrt([1-pan,1+pan])
  n=min(len(y),size-j)
  bus[j:j+n]+=z[:n]
  if n<len(y): bus[:len(y)-n]+=z[n:]
 def note(b,m,length,vol,pan=0,kind='pluck'):
  t=np.arange(int(R*(length*beat+.05)))/R
  f=440*2**((m-69)/12)*rng.uniform(.999,1.001)
  a=2*np.pi*f*t
  if kind=='bass':
   y=(np.sin(a)+.38*np.sin(2*a)+.16*np.sin(3*a))*np.exp(-2*t)
  elif kind=='bell':
   y=(np.sin(a)+.29*np.sin(3.99*a)*np.exp(-10*t)+.1*np.sin(7.6*a)*np.exp(-17*t))*np.exp(-4*t)
  else:
   y=sum(np.sin(a*k*(1+.00002*k*k))*np.sin(.66*k)*np.exp(-t*(3+k*1.65))/k for k in range(1,13))
   y+=.085*rng.standard_normal(len(t))*np.exp(-95*t)
  put(b,vol*y*np.minimum(1,t/.005)*np.minimum(1,(t[-1]-t)/.05),pan)
 for bar in range(16):
  base=bar*4
  root,voicing=chords[(bar+(0 if bright else 4))%16]
  for step,m in [(0,root),(2,root+7 if root<=40 else root-5)]:
   note(base+step,m,1.38,.31,kind='bass')
  for step in ([0,1.5,2.5,3.5] if bar%2==0 else [.5,1.5,2,3]):
   for j,m in enumerate(voicing):
    note(base+step+j*.012,m,.31 if step%1 else .62,rng.uniform(.15,.22),-.32+.14*j)
  for j in range(16):
   t=np.arange(2800)/R
   hiss=np.diff(rng.standard_normal(len(t)+1))
   put(base+j/4,hiss*np.exp(-t*55)*np.minimum(t*180,1)*[.028,.009,.044,.012][j%4],.35)
  for step in [0,2]:
   t=np.arange(8000)/R
   put(base+step,.32*np.sin(2*np.pi*(62*t+.9*(1-np.exp(-45*t))))*np.exp(-19*t))
  for step in ([1,2.5,3] if bar%2 else [1,3]):
   t=np.arange(3800)/R
   put(base+step,.12*(np.sin(2*np.pi*735*t)+.8*np.sin(2*np.pi*1280*t)+rng.normal(0,.7,len(t)))*np.exp(-62*t),-.3)
  if city:
   pattern=[[],[(0,3),(.75,2),(1.5,1),(2.75,3),(3.5,2)],[(.5,0),(1.5,2),(2.25,1),(3.5,3)],[(0,0),(1,1),(2.5,3)],[(0,2),(.5,3),(1,2),(2,1),(3,0)]][city]
   if bar%4!=3:
    for step,j in pattern:
     pitch=voicing[(j+bar%2)%4]+(12 if city!=2 else 0)
     note(base+step,pitch,.95,.14,.26,'bell' if city in (1,3) else 'pluck')
     if city==4:note(base+step,pitch-12,.8,.13,-.23,'bell')
  elif bright or bar%4 in [1,3]:
   motif=[[(.5,1),(1,2),(1.5,3),(2.75,2),(3,1)],[(0,0),(1.5,1),(2,0)],[(.5,2),(1.25,1),(1.5,0),(3,1)],[(0,2),(2.5,0),(3,1)]][bar%4]
   for step,j in motif:note(base+step,voicing[j]+12,.65,.145 if bright else .095,.22,'bell')
 dry=bus.copy()
 for delay in [.043,.071,.123,.181,.245,.313]:
  bus+=np.roll(dry[:,::-1],round(R*delay),axis=0)*.105*np.exp(-5*delay)
 y=np.tanh(bus*1.25)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a','128k',name+'.mp3'],input=y.astype('<f4').tobytes(),check=True)
if __name__ == '__main__':
 render('menu',108,True)
 render('table',96,False)


"""Short, pitch-shaped calls. Run with edge-tts, numpy and FFmpeg."""
import asyncio, edge_tts, tempfile, subprocess
from pathlib import Path
import numpy as np
sem=asyncio.Semaphore(4)
rate=24000
def ff(*args,data=None):
 return subprocess.run(['ffmpeg','-v','error','-y',*args],input=data,stdout=subprocess.PIPE,check=True).stdout
words={'':['True-co!','Six!','Nine!','Twelve!'],'pt':['Truco!','Seis!','Nove!','Doze!'],'zh':['特鲁科！','六分！','九分！','十二分！']}
async def call(lang,p,v,speaker,tier):
 prefix='shout' if tier==0 else f'raise{3*(tier+1)}'
 dest=Path('audio')/lang/f'{prefix}-{p}-{v}.mp3'
 if dest.exists():return
 async with sem:
  with tempfile.TemporaryDirectory() as tmp:
   src=Path(tmp)/'raw.mp3'
   word=words[lang][tier]
   for attempt in range(3):
    try:
     await edge_tts.Communicate(word,speaker,pitch=f'+{[24,16,30][v]+tier*3+(18 if p==0 else 0)}Hz',rate=['-14%','-21%','-6%'][v]).save(str(src))
     break
    except Exception:
     if attempt==2:raise
   raw=np.frombuffer(ff('-i',str(src),'-ar',str(rate),'-f','f32le','-'),dtype='<f4')
   nz=np.flatnonzero(abs(raw)>.004)
   raw=raw[max(0,nz[0]-360):nz[-1]+1100]
   # Stretch the stressed vowel, then accelerate through the release.
   duration=[.88,.99,.79][v] if not tier else [.0,.65,.78,.91][tier]+[0,.055,-.04][v]
   speed=len(raw)/(rate*duration)
   x=np.frombuffer(ff('-f','f32le','-ar',str(rate),'-i','-','-af',f'atempo={max(.5,speed):.4f},highpass=f=115,equalizer=f=3100:t=q:w=1.2:g=3','-f','f32le','-',data=raw.tobytes()),dtype='<f4')
   t=np.linspace(0,1,len(x))
   pitch=np.interp(t,[0,.14,.34,.57,.72,1],[[0,1,3,2,1,-2],[1,3,2,1,3,-1],[0,1,2,3,2,-3]][v])
   if tier:
    pitch+=np.interp(t,[0,.25,.52,.76,1],[-1,tier*.38,0,-.3,-tier*.65])
   pos=np.cumsum(2**((pitch+(1 if not p else 0))/12))
   y=np.interp(pos,np.arange(len(x)),x,right=0)
   y=np.tanh(2.5*y/max(abs(y)))
   if tier>=2:
    # Subtle lower double behind the lead for the two highest calls.
    double=np.interp(np.arange(len(y))*.965-490,np.arange(len(y)),y,left=0)
    y+=double*(.12 if tier==2 else .24)
   y=np.pad(y,(0,3600))
   for ms,vol in [(48,.11),(87,.075),(128,.04)]:
    n=ms*24
    y[n:]+=vol*y[:-n]*(1+tier*.16)
   ff('-f','f32le','-ar',str(rate),'-i','-','-af','loudnorm=I=-14:TP=-2:LRA=7','-ar',str(rate),'-b:a','96k',str(dest),data=y.astype('<f4').tobytes())
async def main():
 jobs=[]
 for lang,cast in [('',('en-US-AnaNeural','en-US-GuyNeural','en-US-JennyNeural')),('pt',('pt-BR-FranciscaNeural','pt-BR-AntonioNeural','pt-BR-ThalitaMultilingualNeural')),('zh',('zh-CN-XiaoyiNeural','zh-CN-YunxiNeural','zh-CN-XiaoxiaoNeural'))]:
  for p,speaker in zip([0,1,3],cast):
   jobs.extend(call(lang,p,v,speaker,tier) for tier in range(4) for v in range(3))
 await asyncio.gather(*jobs)
asyncio.run(main())

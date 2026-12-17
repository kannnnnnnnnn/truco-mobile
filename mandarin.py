"""Mandarin alternate cast. Run python mandarin.py, then review voice-review/zh."""
import asyncio,edge_tts,subprocess,tempfile,sys
from pathlib import Path
out=Path('voice-review/zh')
out.mkdir(parents=True,exist_ok=True)
cast=['Yunxia','Yunxi','Xiaoxiao','Xiaoyi']
jobs={}
def add(key,p,line,rate=0):jobs[key]=(cast[p],line,rate)
for i,lines in enumerate([
'特鲁科！|来，特鲁科！|我叫特鲁科！|接招，特鲁科！',
'六分！|加到六分！','九分！|九分，跟吗？','十二分！|拼了，十二分！',
'跟了！|来呀！','我先撤啦。|这把不跟了。','好耶！|拿下！|击个掌！|恐龙出马！|赢啦！|漂亮！',
'哎呀。|就差一点！|糟了。|哎哟。|下把再来！|唉，差点儿。','嘿，搭档！|来一局吗？|你来啦！|一起打牌吧！',
'哈哈，好痒！|挑一张吧！|当当！|嘿嘿，再来！|手太短啦！|看我的！','咱们赢啦！|耶，冠军！|真有默契！|赢啦，击个掌！']):
 for j,line in enumerate(lines.split('|')):add(f'rezo-{i}-{j}',0,line,[3,4,4,2,3,-2,5,-3,0,4,3][i])
for i,line in enumerate('搭档，你回来啦！|又赢啦！|重新来过！|好牌！|先出小的。|上当了吧！|连赢两墩！|翻盘啦！|好险啊！|谁能挡我！|下把加油！|这招漂亮！|连赢两墩！|赛点到了！'.split('|')):
 add(('rezo-story-' if i<11 else 'partner-')+str(i),0 if i<11 else 2,line,2)
for p,row in enumerate(['','我跟！|不跟了。|好牌！|稳了！|差一点啊。|赢了！|下回再战！','跟吧！|这把算了。|出得好！|漂亮！|真可惜。|咱们赢了！|下把再来。','跟就跟！|我撤啦。|有两下子！|拿下啦！|哎呀，好险。|赢啦！|下次见！']):
 if p:
  for i,line in enumerate(('特鲁科！|六分！|九分！|十二分！|'+row).split('|')):add(f'{p}-{i}',p,line,2 if i not in (5,8) else -2)
for i,line in enumerate([
'嗨，搭档！先出红桃三，梅花七留着。它可是最大的王牌。',
'咱们已经赢了一墩，手里还有最大的王牌。现在叫特鲁科，把这一局从一分加到三分！',
'出梅花七！亮牌是六，所以七是王牌。四种花色里，梅花最大，没人能压过你！',
'漂亮，连赢两墩！刚才叫了特鲁科，这局咱们就拿到了三分。哪队先到十二分，哪队就赢了！',
'咱俩是一队。每人三张牌，一人出一张，牌最大的赢下这一墩。赢两墩就拿下这一局。哪队先到十二分，哪队就赢了！',
'这里比的是牌的顺序。看，从左往右，牌越来越大。三排在尖和二的后面，所以普通牌里，三最大。',
'看到黑桃六了吗？这张叫亮牌。按刚才的顺序，六后面是七，所以这局所有的七都是王牌。再大的普通牌也赢不了王牌。',
'先出红桃三吧。普通牌里，只有另一张三能跟它打平。最厉害的梅花七，咱们留到后面再出。'
],1):add(f'bia-{i}',2,line,-2)
for p in [0,1,3]:
 for tier,(prefix,lines) in enumerate([('shout','特鲁科！|来，特鲁科！|特鲁科，跟吗？'),('raise6','六分！|加到六分！|来，六分！'),('raise9','九分！|加到九分！|九分，敢跟吗？'),('raise12','十二分！|拼了，十二分！|十二分，来吧！')]):
  for j,line in enumerate(lines.split('|')):add(f'{prefix}-{p}-{j}',p,line,[0,3,6][j]+tier)
assert {x.stem for x in Path('dist/client/audio/zh').glob('*.mp3')}==set(jobs)
sem=asyncio.Semaphore(4)
async def make(key):
 dest=out/(key+'.mp3')
 if dest.exists():return
 name,line,rate=jobs[key]
 async with sem:
  with tempfile.TemporaryDirectory() as tmp:
   raw=Path(tmp)/'raw.mp3'
   for attempt in range(4):
    try:
     await edge_tts.Communicate(line,'zh-CN-'+name+'Neural',rate=f'{rate:+d}%').save(str(raw))
     break
    except Exception:
     if attempt==3:raise
     await asyncio.sleep(2**attempt)
   level=-16 if key.startswith(('raise','shout')) else -18
   subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(raw),'-af',f'highpass=f=78,loudnorm=I={level}:TP=-2:LRA=9','-ar','24000','-b:a','80k',str(dest)],check=True)
async def main():
 await asyncio.gather(*(make(k) for k in (sys.argv[1:] or jobs)))
if __name__=='__main__':asyncio.run(main())

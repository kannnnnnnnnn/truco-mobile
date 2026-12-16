import asyncio, edge_tts, subprocess, tempfile
from pathlib import Path
groups = [
 ["True-co!", "Let's go True-co!", "I call True-co!", "It's True-co time!"],
 ["Six!", "Make it six!"], ["Nine!", "Up to nine!"], ["Twelve!", "All in for twelve!"],
 ["You're on!", "Let's do it!"], ["I fold!", "I'll pass!"],
 ["Woo-hoo!", "We got it!", "High five!", "Dino power!", "That one's ours!", "We did it!"],
 ["Aww, nuts!", "So close!", "Oh no!", "Oopsie!", "Aw, next time!", "Ouch!"],
 ["Hi, partner!", "Ready to play?", "Hey, bestie!", "Let's play True-co!"],
 ["That tickles!", "Pick a card!", "Ta-da!", "Hee hee! Again!", "My tiny arms!", "Watch this!"],
 ["We won the match!", "Woo-hoo! We're champions!", "Best team ever!", "High five, partner! We won!"]
]
limit = asyncio.Semaphore(4)
async def render(i,j,text):
    dest=Path(f'audio/rezo-{i}-{j}.mp3')
    if dest.exists() and dest.stat().st_size: return
    async with limit:
        with tempfile.TemporaryDirectory() as tmp:
            src=Path(tmp)/'take.mp3'
            for attempt in range(3):
                try:
                    await edge_tts.Communicate(text,'en-US-AnaNeural',rate=['+7%','+12%','+9%'][j%3],pitch=('-9Hz' if i==7 else ['+10Hz','+3Hz','+14Hz'][j%3])).save(str(src))
                    break
                except Exception:
                    if attempt==2: raise
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(src),'-af','asetrate=26400,aresample=24000,highpass=f=105,loudnorm=I=-17:TP=-2:LRA=8','-ar','24000','-b:a','80k',str(dest)],check=True)
async def main():
    await asyncio.gather(*(render(i,j,t) for i,row in enumerate(groups) for j,t in enumerate(row)))
if __name__=='__main__': asyncio.run(main())


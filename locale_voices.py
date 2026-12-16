from rezo_voice import groups
import asyncio,edge_tts,subprocess,tempfile
from pathlib import Path
sem=asyncio.Semaphore(5)
async def render(lang,name,text,speaker):
    dest=Path('audio')/lang/(name+'.mp3')
    dest.parent.mkdir(exist_ok=True)
    if dest.exists() and dest.stat().st_size: return
    async with sem:
        with tempfile.TemporaryDirectory() as tmp:
            src=Path(tmp)/'clip.mp3'
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(text,speaker,rate='+4%' if name.startswith('bia') else '+14%',pitch='+25Hz' if name.startswith('rezo') else '+0Hz').save(str(src))
                    break
                except Exception:
                    await asyncio.sleep(1+attempt)
                    if attempt==3:raise
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(src),'-af','highpass=f=105,loudnorm=I=-17:TP=-2:LRA=8','-ar','24000','-b:a','64k',str(dest)],check=True)
async def main():
    jobs=[]
    for lang,cast,rezo,other,tips in [
    ('zh',['zh-CN-XiaoyiNeural','zh-CN-YunxiNeural','zh-CN-XiaoxiaoNeural','zh-CN-XiaoyiNeural'],
    '特鲁科！|来吧，特鲁科！|我叫特鲁科！|特鲁科时间！|六分！|加到六分！|九分！|上九分！|十二分！|拼了，十二分！|接招！|来吧！|我弃牌！|不跟了！|耶！|拿下了！|击个掌！|恐龙威力！|我们赢啦！|太棒啦！|哎呀！|差一点！|糟糕！|哎哟！|下次加油！|呜呜！|嗨，搭档！|准备好了吗？|你好呀！|一起玩特鲁科吧！|好痒呀！|选张牌吧！|噔噔！|嘿嘿，再来！|小短手！|看我的！|我们赢了比赛！|耶，我们是冠军！|最佳搭档！|击个掌，我们赢啦！',
    '特鲁科！|六分！|九分！|十二分！|我跟！|我弃牌。|好牌！|漂亮！|好可惜！|我们赢啦！|下次再战！',
    '嗨，搭档！出红桃三。三是最大的普通牌，先留着王牌梅花七。|我们赢了一墩，还有最大的王牌。现在叫特鲁科，把这一局从一分加到三分！|出梅花七！亮牌是六，所以七是王牌。梅花最大，谁也赢不了它！|我们连赢两墩，叫了特鲁科就能拿三分。先到十二分的队伍获胜！'),
    ('pt',['pt-BR-FranciscaNeural','pt-BR-AntonioNeural','pt-BR-FranciscaNeural','pt-BR-ThalitaMultilingualNeural'],
    'Truco!|Bora, truco!|Peço truco!|É truco!|Seis!|Quero seis!|Nove!|Vai pra nove!|Doze!|Vale doze!|Aceito!|Bora!|Corro!|Tô fora!|Uhu!|Boa!|Toca aqui!|Força dino!|É nossa!|Mandou bem!|Puxa!|Quase!|Ah, não!|Ops!|Na próxima!|Ai!|Oi, dupla!|Bora jogar?|Oi, tudo bem?|Vamos jogar truco!|Faz cócegas!|Pega uma carta!|Tcharam!|De novo!|Olha os bracinhos!|Olha só!|Ganhamos a partida!|Uhu! Somos campeões!|Que dupla incrível!|Toca aqui! Ganhamos!',
    'Truco!|Seis!|Nove!|Doze!|Aceito!|Corro!|Boa jogada!|Essa é nossa!|Quase!|Ganhamos!|Na próxima a gente ganha!',
    'Oi, dupla! Jogue o três de copas. É a carta mais forte fora das manilhas. Guarde o sete de paus.|Ganhamos a primeira rodada e temos a melhor manilha. Peça truco agora para a mão passar de um para três pontos!|Jogue o sete de paus! O vira é seis, então os setes são manilhas. O sete de paus é imbatível!|Vencemos duas rodadas e ganhamos três pontos com o truco. A primeira dupla a fazer doze pontos vence!')]:
        names=[f'rezo-{i}-{j}' for i,row in enumerate(groups) for j in range(len(row))]
        assert len(names)==len(rezo.split('|'))
        jobs.extend(render(lang,n,t,cast[0]) for n,t in zip(names,rezo.split('|')))
        jobs.extend(render(lang,'bia-'+str(i),t,cast[2]) for i,t in enumerate(tips.split('|'),1))
        for p in range(1,4):
            jobs.extend(render(lang,f'{p}-{i}',t,cast[p]) for i,t in enumerate(other.split('|')))
    await asyncio.gather(*jobs)
if __name__=='__main__': asyncio.run(main())

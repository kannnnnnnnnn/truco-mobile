from locale_voices import render,asyncio
import compose
async def voices():
 jobs=[]
 for lang,dino,bia,lines in [
 ('','en-US-AnaNeural','en-US-AriaNeural','Welcome back, partner!|Look at that streak!|Fresh start, partner!|What a hand!|Tiny cards!|They fell for it!|Two in a row!|What a comeback!|Right at the wire!|Unstoppable!|We bounce back!|Nice bluff!|Two for two!|Last point!'),
 ('pt','pt-BR-FranciscaNeural','pt-BR-FranciscaNeural','Que bom que voltou!|Que sequência!|Vamos de novo!|Que mão!|Só cartinha!|Caíram nessa!|Duas seguidas!|Que virada!|No sufoco!|Ninguém segura!|Vamos dar a volta!|Belo blefe!|Duas de duas!|Último ponto!'),
 ('zh','zh-CN-XiaoyiNeural','zh-CN-XiaoxiaoNeural','欢迎回来，搭档！|我们连胜啦！|重新出发吧！|好牌！|小小牌！|他们上当啦！|连赢两墩！|大逆转！|险胜啦！|势不可挡！|下次一定行！|好一招！|连赢两墩！|赛点啦！')]:
  for i,t in enumerate(lines.split('|')):
   jobs.append(render(lang,('rezo-story-' if i<11 else 'partner-')+str(i),t,dino if i<11 else bia))
 await asyncio.gather(*jobs)
asyncio.run(voices())
for i in range(1,5):compose.render('city'+str(i),96,False,i)

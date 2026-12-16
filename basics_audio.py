from locale_voices import render,asyncio
async def main():
 jobs=[]
 for lang,speaker,lines in [
 ('','en-US-AriaNeural',[
 "We're a team! We each get three cards. Everyone plays one card per trick. The strongest card wins the trick. Win two tricks to take the hand. First team to twelve points wins!",
 "Truco has its own order. Read it from left to right, weakest to strongest. Three comes after the ace and the two. That's why it's the strongest ordinary card.",
 "See the six of spades? That's the upcard. The next rank in the order is seven. So every seven is trump for this hand. A trump beats any ordinary card.",
 "Play the three of hearts. It beats every ordinary card except another three, which ties. Save the seven of clubs, our strongest trump, for later."]),
 ('zh','zh-CN-XiaoxiaoNeural',[
 "我们是一队！每人拿三张牌。每人出一张，牌最大的人赢得这一墩。赢两墩就赢一局。先得十二分的队伍获胜！",
 "特鲁科有自己的牌序。看这排牌，从左到右越来越大。三排在 A 和二后面，所以三是最大的普通牌。",
 "看到黑桃六了吗？这是亮牌。牌序中六的下一张是七，所以这一局所有的七都是王牌。王牌比任何普通牌都大。",
 "出红桃三吧。三能赢过其他普通牌，遇到另一张三就打平。把最强的王牌梅花七留到后面。"]),
 ('pt','pt-BR-FranciscaNeural',[
 "Somos uma dupla! Cada um recebe três cartas e joga uma por rodada. A carta mais forte vence a rodada. Ganhe duas rodadas para levar a mão. Vence quem fizer doze pontos primeiro!",
 "O truco tem uma ordem própria. Da esquerda para a direita, as cartas ficam mais fortes. O três vem depois do ás e do dois. Por isso é a maior carta comum.",
 "Viu o seis de espadas? É o vira. O sete vem logo depois do seis. Por isso, nesta mão, todos os setes são manilhas. Uma manilha vence qualquer carta comum.",
 "Jogue o três de copas. Ele vence as outras cartas comuns e empata com outro três. Guarde o sete de paus, a nossa melhor manilha."])]:
  for i,line in enumerate(lines,5):jobs.append(render(lang,'bia-'+str(i),line,speaker))
 await asyncio.gather(*jobs)
asyncio.run(main())

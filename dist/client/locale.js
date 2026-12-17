const languageKey = "pgc.lang:truco-brasil";
const languages = { en: "English", zh: "简体中文", pt: "Português (Brasil)" };
const deviceLanguage = navigator.languages
  .map((s) => s.split(/[-_]/)[0])
  .find((s) => Object.hasOwn(languages, s));
let lang = Object.hasOwn(languages, localStorage[languageKey])
  ? localStorage[languageKey]
  : deviceLanguage || "en";
const catalog = new Map(
  `Language|语言|Idioma
PLAY|开始游戏|JOGAR
Play with friends|好友对战|Jogar com amigos
Solo vs bots|单人对战电脑|Contra bots
Guided first hand|新手教学|Primeira mão guiada
Sound on|声音已开启|Som ligado
Sound off|声音已关闭|Som desligado
Basics · # / 3|基础 · # / 3|Noções básicas · # / 3
You and Bia are partners|你和比娅是一队|Você e Bia são uma dupla
You + Bia|你 + 比娅|Você + Bia
Each player gets 3 cards. Everyone plays one card per trick. The strongest card wins the trick.|每人拿 3 张牌。每人出一张牌算一墩，牌最大的人赢得这一墩。|Cada um recebe 3 cartas e joga uma por rodada. A carta mais forte vence a rodada.
Win 2 tricks to win the hand|赢两墩就赢下这一局|Vença 2 rodadas para levar a mão
Weakest to strongest|从小到大|Da menor à maior
Truco has its own order. The 3 comes after the Ace and 2, so it beats every other ordinary rank.|特鲁科有自己的牌序。3 排在 A 和 2 后面，所以 3 是最大的普通牌。|No truco, o 3 vem depois do ás e do 2. Por isso, é a carta comum mais forte.
Another 3 is a tie|对方也出 3 则平手|Outro 3 empata
Which cards are trump?|哪些牌是王牌？|Quais são as manilhas?
The rank after the upcard is trump. After 6 comes 7, so every 7 beats every ordinary card this hand.|亮牌是 6，下一点数是 7。所以本局四张 7 都是王牌，比所有普通牌都大。|A carta após o vira é manilha. Depois do 6 vem o 7. Nesta mão, todo 7 vence as cartas comuns.
New upcard each hand|每局重新翻一张亮牌|Cada mão tem um novo vira
Try it ›|试一试 ›|Praticar ›
The 3 beats every ordinary rank below it. Save your 7 of clubs, the strongest trump, for later.|3 能赢过所有更小的普通牌。先留着最强的王牌梅花 7。|O 3 vence as cartas comuns menores. Guarde o 7 de paus, a maior manilha.
How to play|玩法说明|Como jogar
Stats|战绩|Estatísticas
Sound|声音|Som
Wins #|胜场 #|Vitórias #
Losses #|负场 #|Derrotas #
Best win streak #|最高连胜 #|Melhor sequência #
Back|返回|Voltar
Pause|暂停|Pausa
Resume|继续游戏|Continuar
Settings|设置|Configurações
Audio settings|音频设置|Ajustes de som
Skip tutorial|跳过教学|Pular tutorial
Leave match|退出比赛|Sair da partida
Leave the table?|要离开牌桌吗？|Sair da mesa?
Forfeit match|认输并退出|Desistir
Audio|声音|Som
Master sound is muted|已关闭全部声音|Som desativado
music|音乐|Música
effects|音效|Efeitos
voices|语音|Vozes
US|我方|NÓS
THEM|对方|ELES
You|你|Você
Upcard|亮牌|Vira
★ BRAZIL ★|★ 巴西 ★|★ BRASIL ★
Stakes · #|分值 · #|Vale · #
Trump · #|王牌 · #|Manilha · #
Our trick|我方赢墩|Nossa rodada
Tie|平墩|Empate
Unplayed|未出牌|Por jogar
Shuffling…|洗牌中…|Embaralhando…
Dealing…|发牌中…|Distribuindo…
11-point hand|11 分局|Mão de onze
Bia’s cards|比娅的牌|Cartas da Bia
Play for 3|争夺 3 分|Jogar por 3
Fold · Give up 1|弃牌 · 让出 1 分|Correr · Ceder 1
They folded!|对方弃牌了！|Eles correram!
You folded|你弃牌了|Você correu
Face-down card|暗牌|Carta virada
Blind hand · Pick a card|盲打 · 选一张牌|No escuro · Escolha
Your turn · Tap a card|轮到你了 · 点牌出牌|Sua vez · Toque na carta
Hand #|第 # 局|Mão #
Go!|加油！|Vai!
Deal!|跟了！|Topo!
Fold|弃牌|Correr
Accept|跟注|Aceitar
Raise #|加到 #|Pedir #
You raised to #!|你加到了 # 分！|Você pediu #!
Accepted! Stakes now at #|已接受！本局 # 分|Aceito! Vale #
Our trick!|我们赢了这墩！|Rodada nossa!
Their trick|对方赢了这墩|Rodada deles
Tied trick!|这墩平了！|Empatou!
We won the hand!|我们赢了这局！|Mão nossa!
They won the hand|对方赢了这局|Mão deles
Hand tied|本局平手|Mão empatada
SIX!|六分！|SEIS!
NINE!|九分！|NOVE!
TWELVE!|十二分！|DOZE!
★ # POINTS ★|★ # 分 ★|★ # PONTOS ★
Victory!|胜利！|Vitória!
They take it|对方获胜|Eles venceram
Bia · We’ll get them next time!|比娅 · 下次一定赢！|Bia · Na próxima a gente ganha!
Bia · We did it, partner!|比娅 · 搭档，我们赢啦！|Bia · Ganhamos, dupla!
Rematch|再来一场|Jogar de novo
Home|主界面|Início
Play with Rezonasaur|和 Rezonasaur 玩|Brincar com Rezonasaur
You, Rezonasaur|你，Rezonasaur|Você, Rezonasaur
Rezonasaur cheering|Rezonasaur 在欢呼|Rezonasaur comemorando
Play the 3 of hearts|出红桃 3|Jogue o 3 de copas
The 3 is the highest ordinary card. Save your trump, the 7 of clubs, for later.|3 是最大的普通牌。先留着王牌梅花 7。|O 3 é a maior carta comum. Guarde a manilha, o 7 de paus.
Call Truco!|叫 Truco！|Peça truco!
You won a trick and still hold the best trump. Raise the stakes from 1 to 3.|你已赢了一墩，手里还有最大的王牌。把分值从 1 加到 3 吧！|Você ganhou uma rodada e tem a melhor manilha. Aumente de 1 para 3 pontos.
Play the 7 of clubs|出梅花 7|Jogue o 7 de paus
The 6 makes all 7s trump. Clubs rank highest, so the 7 of clubs wins!|亮牌是 6，所有的 7 都是王牌。梅花最大，出梅花 7 必胜！|O vira é 6, então os setes são manilhas. O 7 de paus é imbatível!
Tap Truco to raise|点 Truco 加分|Toque em Truco
Tap the highlighted card|点高亮的牌|Toque na carta em destaque
Practice hand · # / 3|练习 · # / 3|Treino · # / 3
First team to 12 wins|先得 12 分的队伍获胜|Vence quem fizer 12
Resume match|继续比赛|Continuar partida
Start match|开始比赛|Iniciar partida
Practice complete|练习完成|Fim do treino
You earned 3 points!|你得了 3 分！|Você fez 3 pontos!
You and Bia won two tricks. Your match is ready right where you left it.|你和比娅赢了两墩。现在可以继续之前的比赛了。|Você e Bia venceram duas rodadas. Continue de onde parou.
You and Bia won two tricks. Your real match starts at 0–0.|你和比娅赢了两墩。正式比赛从 0 比 0 开始。|Você e Bia venceram duas rodadas. A partida começa em 0 a 0.
Bia’s voice is muted|比娅的语音已关闭|Voz da Bia desativada
Replay Bia’s tip|重听比娅的提示|Ouvir a dica da Bia
Bia|比娅|Bia
Caio|卡约|Caio
Lia|莉娅|Lia
Close guide|关闭说明|Fechar guia
Replay tutorial|重玩教学|Repetir tutorial
Close|关闭|Fechar
Play now|马上开始|Jogar agora
Next ›|下一步 ›|Avançar ›
First to 12 points|先得 12 分获胜|Faça 12 pontos
You and Bia share a score. Beat Caio and Lia by reaching 12 points first.|你和比娅是一队。抢在卡约和莉娅前拿到 12 分就赢了。|Você e Bia jogam juntos. Façam 12 pontos antes de Caio e Lia.
Your team|我方|Sua dupla
Rivals|对方|Rivais
12 points|12 分|12 pontos
Everyone gets 3 cards at the start of each hand.|每局开始时，每人拿 3 张牌。|Cada jogador recebe 3 cartas por mão.
Play a card|出牌|Jogue uma carta
Tap one card on your turn. Once everyone plays, the strongest card wins the trick.|轮到你时点一张牌。每人出一张，最大的牌赢得这一墩。|Na sua vez, toque em uma carta. Depois que todos jogarem, a mais forte vence a rodada.
Low → High|小 → 大|Menor → Maior
Tap the strongest card|点最大的牌|Toque na carta mais forte
The winner leads the next trick. This example has no trumps.|赢的人下一墩先出。这道题里没有王牌。|Quem vence começa a próxima rodada. Aqui não há manilhas.
Find the trump|找到王牌|Ache a manilha
Look at the face-up card. The next rank becomes trump and beats all ordinary cards.|亮牌的下一个点数就是王牌，能赢过所有普通牌。|A carta seguinte ao vira é a manilha. Ela vence qualquer carta comum.
Upcard 6 → Trump 7|亮牌 6 → 王牌 7|Vira 6 → Manilha 7
After 3 comes 4. Among trumps, clubs beat hearts, then spades, then diamonds.|3 的下一张是 4。王牌从大到小依次是梅花、红桃、黑桃、方块。|Depois do 3 vem o 4. Nas manilhas, a ordem é paus, copas, espadas e ouros.
Win the hand|赢下一局|Vença a mão
Win two tricks to take the hand. Most hands start at 1 point.|赢两墩就赢下本局。每局通常从 1 分开始。|Vença duas rodadas para ganhar a mão. Em geral, ela começa valendo 1 ponto.
Example hand|示例牌局|Exemplo de mão
1st|第 1 墩|1ª
2nd|第 2 墩|2ª
3rd|第 3 墩|3ª
Us|我方|Nós
Them|对方|Eles
Your team +1|我方 +1|Sua dupla +1
Equal top cards on opposite teams tie. If any trick ties, the first team to win a trick takes the hand. Three ties score nothing.|双方最大牌相同则平墩。有平墩时，先赢一墩的一方获胜。三墩都平不得分。|Cartas máximas iguais de duplas opostas empatam. Se houver empate, leva a mão quem venceu uma rodada primeiro. Três empates não dão pontos.
Before you play, tap Truco to raise the hand from 1 point to 3. Your rivals choose how to respond.|出牌前点 Truco，将本局从 1 分加到 3 分。对方选择如何回应。|Antes de jogar, toque em Truco para aumentar de 1 para 3 pontos. Os rivais decidem como responder.
Play for 3 points|争夺 3 分|Jogar por 3 pontos
Give you 1 point|给你 1 分|Dar 1 ponto a você
Raise|加分|Aumentar
Ask you to play for 6|要求加到 6 分|Pedir 6 pontos
Teams take turns raising. If you fold, the other team gets the previous stake.|双方轮流加分。弃牌时，对方拿到加分前的分值。|As duplas se alternam nos aumentos. Se correr, a outra dupla leva o valor anterior.
Match point|赛点|Ponto decisivo
At 11 points, check Bia’s cards. Play for 3 points or give your rivals 1 point.|得到 11 分时可查看比娅的牌。可以打 3 分局，也可以让对方得 1 分。|Com 11 pontos, veja as cartas da Bia. Jogue por 3 pontos ou dê 1 ponto aos rivais.
Play|继续打|Jogar
For 3 points|争夺 3 分|Vale 3
Give up 1|让出 1 分|Ceder 1
No raises at 11. At 11–11, pick cards without seeing them. The next point wins.|11 分时不能加分。双方都是 11 分时盲打，先拿 1 分者胜。|Com 11 não há aumentos. Em 11 a 11, jogue sem ver as cartas. O próximo ponto decide.
Yes! A 3 beats every other ordinary card.|对！3 比其他普通牌都大。|Isso! O 3 vence qualquer outra carta comum.
Try again. Look to the right of the scale.|再试一次。看看顺序表的右边。|Tente de novo. Veja a ponta direita.
Yes! The 7 is trump, so it beats the 3.|对！7 是王牌，能赢过 3。|Isso! O 7 é manilha e vence o 3.
Look for the rank just above 6. Try the 7.|找 6 的下一个点数。试试 7。|Qual vem depois do 6? Tente o 7.`
    .split("\n")
    .map((row) => {
      const [key, ...values] = row.split("|");
      return [key, values];
    }),
);
function translate(raw) {
  if (lang === "en") return raw;
  const zh = lang === "zh",
    key = raw.trim().replace(/\s+/g, " ");
  if (!key) return raw;
  const lookup = (k) => catalog.get(k)?.[zh ? 0 : 1];
  let value = lookup(key),
    match;
  if (
    !value &&
    (match = key.match(/^(Bia|Caio|Lia) is (thinking|playing)…$/))
  ) {
    const action = match[2] === "thinking";
    value =
      lookup(match[1]) +
      (zh
        ? action
          ? "思考中…"
          : "出牌中…"
        : action
          ? " pensando…"
          : " jogando…");
  }
  if (!value && (match = key.match(/^(YOU|CAIO|LIA|BIA) CALLED$/))) {
    const who = {
      YOU: ["你", "VOCÊ"],
      CAIO: ["卡约", "CAIO"],
      LIA: ["莉娅", "LIA"],
      BIA: ["比娅", "BIA"],
    }[match[1]][zh ? 0 : 1];
    value = who + (zh ? "叫了" : " PEDIU");
  }
  if (!value && (match = key.match(/^(Caio|Bia|Lia): (.+)$/)))
    value = lookup(match[1]) + ": " + match[2];
  if (!value && (match = key.match(/^Step (\d+) of (\d+)$/)))
    value = zh
      ? "第 " + match[1] + " 步，共 " + match[2] + " 步"
      : "Etapa " + match[1] + " de " + match[2];
  if (
    !value &&
    (match = key.match(/^(.) of (diamonds|spades|hearts|clubs)$/))
  ) {
    const suit = {
      diamonds: ["方块", "ouros"],
      spades: ["黑桃", "espadas"],
      hearts: ["红桃", "copas"],
      clubs: ["梅花", "paus"],
    }[match[2]];
    value = zh ? suit[0] + match[1] : match[1] + " de " + suit[1];
  }
  if (!value && (match = key.match(/\d+|[AJQK]$/)))
    value = lookup(key.replace(match[0], "#"))?.replace("#", match[0]);
  return value ? raw.replace(raw.trim(), value) : raw;
}
// Keep the source text with its node, including when a paused table is detached for practice.
const originals = new WeakMap();
function translateNode(node) {
  const attr = node.nodeType === 1;
  const raw = attr ? node.getAttribute("aria-label") : node.data;
  if (!raw) return;
  const old = originals.get(node);
  const sourceText = old?.shown === raw ? old.original : raw;
  const shown = translate(sourceText);
  if (shown === raw) return;
  originals.set(node, { original: sourceText, shown });
  if (attr) node.setAttribute("aria-label", shown);
  else node.data = shown;
}
function localizeTree(node) {
  if (node.nodeType === 3) return translateNode(node);
  if (node.nodeType !== 1) return;
  translateNode(node);
  const walk = document.createTreeWalker(
    node,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
  );
  while (walk.nextNode()) translateNode(walk.currentNode);
}
new MutationObserver((records) => {
  for (const record of records) {
    if (record.type === "childList") record.addedNodes.forEach(localizeTree);
    else translateNode(record.target);
  }
}).observe(document.querySelector("main"), {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ["aria-label"],
});
let revealVersion = 0;
async function revealLogo(art, mascot) {
  const version = ++revealVersion;
  const backdrop = document.getElementById("rio");
  const commit = () => {
    backdrop.src = art;
    backdrop.parentElement.style.setProperty("--home-art", "url(" + art + ")");
  };
  document.querySelector(".logo-change")?.remove();
  if (!mascot) return commit();
  const image = new Image();
  image.src = art;
  const request = speechRequest;
  await image.decode().catch(() => {});
  if (version !== revealVersion) return;
  if (
    !mascot.isConnected ||
    modal.open ||
    document.hidden ||
    !image.naturalWidth
  )
    return commit();
  if (quietMotion.matches) {
    welcomePose(mascot);
    commit();
    if (request === speechRequest) mascotLine(8, mascot);
    return;
  }
  // The logo is painted into the scenery. Keep the old shield above the new
  // one until the glint sweeps across it, leaving the mascot and controls live.
  const shield = document.createElement("div");
  shield.className = "logo-change";
  shield.style.backgroundImage = "url(" + backdrop.src + ")";
  document.querySelector(".logo-front").after(shield);
  commit();
  perform(mascot, "toss");
  welcomePose(mascot, 330);
  cue("flip");
  const timing = {
    duration: 610,
    delay: 180,
    easing: "cubic-bezier(.35,0,.22,1)",
    fill: "both",
  };
  const wipe = shield.animate(
    [{ maskPosition: "100% 0" }, { maskPosition: "0% 0" }],
    timing,
  );
  wipe.onfinish = () => shield.remove();
  setTimeout(() => {
    if (version !== revealVersion || !mascot.isConnected || modal.open) return;
    if (request === speechRequest) mascotLine(8, mascot);
  }, 310);
}
function applyLanguage(mascot = null) {
  document.documentElement.lang = { zh: "zh-CN", pt: "pt-BR", en: "en-US" }[
    lang
  ];
  document.title = { zh: "巴西特鲁科", pt: "Truco Brasil", en: "Truco Brazil" }[
    lang
  ];
  const backdrop = document.getElementById("rio");
  const art = { en: "bay.webp", pt: "bay-pt.webp", zh: "bay-zh.webp" }[lang];
  backdrop.alt = document.title;
  revealLogo(art, mascot);
  document
    .querySelectorAll(".language select")
    .forEach((el) => (el.value = lang));
  localizeTree(document.querySelector("main"));
}
function languagePicker() {
  return (
    '<label class="language badge"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></svg><select aria-label="Language" onchange="changeSettingsLanguage(this.value)">' +
    Object.entries(languages)
      .map(
        ([id, name]) =>
          '<option value="' +
          id +
          '" ' +
          (lang === id ? "selected" : "") +
          ">" +
          name +
          "</option>",
      )
      .join("") +
    '</select><span aria-hidden="true"></span></label>'
  );
}
function changeSettingsLanguage(id) {
  const onHome = scene === "menu" && !online.state;
  if (onHome) modal.close();
  chooseLanguage(id);
  if (!onHome) {
    if (online.state) online.options();
    else mixerPanel();
  }
}
function chooseLanguage(id) {
  if (lang === id || !Object.hasOwn(languages, id)) return;
  stopTip();
  source?.stop();
  speechRequest++;
  for (const key of Object.keys(clips)) delete clips[key];
  for (const key of Object.keys(tips)) delete tips[key];
  lang = id;
  localStorage[languageKey] = id;
  const mascot = !modal.open && $(".mascot");
  if (mascot) {
    greetingPending = false;
    unlock();
  }
  if (ctx) warmVoices();
  applyLanguage(mascot);
  if (mascot && $(".passport")) $(".passport").outerHTML = tourDock();
}
applyLanguage();

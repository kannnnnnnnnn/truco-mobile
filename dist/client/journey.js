const tr = (en, zh, pt) => ({ en, zh, pt })[lang];
const profile = {
  xp: 0,
  city: 0,
  cleared: 0,
  back: 0,
  outfit: 0,
  medals: [],
  daily: null,
  last: null,
  ...JSON.parse(localStorage.trucoTour || "{}"),
};
const saveTour = () => (localStorage.trucoTour = JSON.stringify(profile));
const level = () => 1 + Math.floor(profile.xp / 100);
const cityName = (i = profile.city) =>
  tr(
    ["Rio", "Salvador", "São Paulo", "Manaus", "Brasília"],
    ["里约", "萨尔瓦多", "圣保罗", "马瑙斯", "巴西利亚"],
    ["Rio", "Salvador", "São Paulo", "Manaus", "Brasília"],
  )[i];
const tourName = () => tr("Brazil tour", "巴西之旅", "Tour pelo Brasil");
const medalName = () => tr("Achievements", "成就", "Conquistas");
const closetName = () => tr("Collection", "收藏", "Coleção");
const nextLabel = () => tr("Next challenge", "下一挑战", "Próximo desafio");
const namesOfGoals = () => [
  [
    tr("First victory", "首胜", "Primeira vitória"),
    tr("Win a match", "赢一场比赛", "Vença uma partida"),
  ],
  [
    tr("Perfect hand", "完美一局", "Mão perfeita"),
    tr(
      "Win the first two tricks",
      "连赢头两墩",
      "Vença as duas primeiras rodadas",
    ),
  ],
  [
    tr("Bold bluff", "大胆诈唬", "Belo blefe"),
    tr(
      "Force a fold with only low cards (4–K, no trump)",
      "仅剩普通 4 至 K 时加分迫使对方弃牌",
      "Faça os rivais correrem só com cartas de 4 a K, sem manilha",
    ),
  ],
  [
    tr("Comeback", "大逆转", "Virada"),
    tr(
      "Win after trailing by 4 points",
      "落后至少 4 分后获胜",
      "Vire uma diferença de 4 pontos",
    ),
  ],
  [
    tr("Clutch victory", "险胜", "Na raça"),
    tr(
      "Win after rivals reach 11",
      "对方达到 11 分后获胜",
      "Vença após os rivais chegarem a 11",
    ),
  ],
  [
    tr("Unstoppable", "势不可挡", "Imbatível"),
    tr("Win 3 matches in a row", "连胜 3 场", "Vença 3 partidas seguidas"),
  ],
  [
    tr("High stakes", "高手对决", "Vale tudo"),
    tr(
      "Win a hand worth 6 or more",
      "赢下一局至少 6 分的牌",
      "Vença uma mão de 6 pontos ou mais",
    ),
  ],
  [
    tr("Tour champion", "巡回冠军", "Campeão do tour"),
    tr("Win in all five cities", "在五座城市获胜", "Vença nas cinco cidades"),
  ],
  [
    tr("Daily star", "每日之星", "Estrela do dia"),
    tr(
      "Complete a daily challenge",
      "完成每日挑战",
      "Complete um desafio diário",
    ),
  ],
  [
    tr("Trump master", "王牌高手", "Rei da manilha"),
    tr(
      "Win 10 tricks in a match",
      "一场比赛赢 10 墩",
      "Vença 10 rodadas numa partida",
    ),
  ],
];
function today() {
  const d = new Date(),
    day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  if (profile.daily?.day !== day) profile.daily = { day, count: 0 };
  const [goal, text, field] = [
    [5, tr("Win 5 tricks", "赢 5 墩", "Vença 5 rodadas"), "tricks"],
    [2, tr("Win 2 hands", "赢 2 局", "Vença 2 mãos"), "hands"],
    [
      1,
      tr("Win a raised hand", "赢一局加分牌", "Vença uma mão com aumento"),
      "raises",
    ],
    [1, tr("Win a match", "赢一场比赛", "Vença uma partida"), "win"],
  ][day % 4];
  return { goal, text, field };
}
let run;
function beginTourMatch() {
  run = {
    tricks: 0,
    hands: 0,
    raises: 0,
    calls: 0,
    bluffs: 0,
    deficit: 0,
    clutch: false,
    perfect: false,
    big: false,
    weak: false,
    called: false,
    bonus: 0,
  };
}
function tourTrick(team) {
  if (teaching) return;
  if (team === 0) run.tricks++;
  if (tricks.length === 2 && tricks.every((t) => t === 0)) run.perfect = true;
}
function tourHand(team, msg, done) {
  if (teaching || run.finished) return;
  run.deficit = Math.max(run.deficit, score[1] - score[0]);
  run.clutch ||= score[1] === 11;
  if (team === 0) {
    run.hands++;
    if (run.called) run.calls++;
    if (stake >= 3 && !locked) run.raises++;
    if (stake >= 6) run.big = true;
    if (msg && offer === 0 && run.weak) {
      run.bluffs++;
      run.highlight = 2;
    } else if (tricks.length === 2 && tricks.every((t) => t === 0))
      run.highlight = 1;
  }
  if (!done) return;
  run.finished = true;
  const win = team === 0;
  run.win = Number(win);
  profile.last = win;
  if (win && profile.city === profile.cleared) {
    profile.cleared++;
    if (profile.cleared < 5) run.nextCity = cityName(profile.cleared);
  }
  const { goal, field } = today();
  const daily = profile.daily;
  if (daily.count < goal) {
    daily.count = Math.min(goal, daily.count + run[field]);
    if (daily.count === goal) run.bonus = 50;
  }
  const flags = [
    win,
    run.perfect,
    run.bluffs > 0,
    win && run.deficit >= 4,
    win && run.clutch,
    win && Number(localStorage.streak) >= 3,
    run.big,
    profile.cleared === 5,
    !!run.bonus,
    run.tricks >= 10,
  ];
  run.newMedals = flags.flatMap((earned, i) =>
    earned && !profile.medals.includes(i) ? [i] : [],
  );
  profile.medals.push(...run.newMedals);
  run.best = [7, 3, 4, 5, 2, 6, 9, 1, 0].find(
    (i) => flags[i] && (i !== 7 || run.newMedals.includes(i)),
  );
  run.gain =
    (win ? 75 : 30) +
    Math.min(25, run.tricks * 3) +
    run.bonus +
    run.newMedals.length * 10;
  const old = level();
  profile.xp += run.gain;
  run.levelUp = level() > old;
  run.unlocks = [2, 3, 4, 5].filter((n) => n > old && n <= level());
  saveTour();
}
function tourDock() {
  return (
    '<button class="passport" onclick="tourPanel()"><b>★ ' +
    level() +
    "</b><span>" +
    cityName() +
    '<small>' + (profile.xp % 100) + '/100 XP</small><i><em style="width:' +
    (profile.xp % 100) +
    '%"></em></i></span>' +
    icon("cup") +
    " " +
    profile.medals.length +
    "/10 ›</button>"
  );
}
function applyStyle() {
  document.documentElement.dataset.deck = profile.back;
  document.documentElement.dataset.outfit = profile.outfit;
}
function dailyPanel() {
  const { goal, text } = today(),
    n = profile.daily.count;
  return (
    '<div class="daily"><b>' +
    tr("Daily", "每日", "Diário") +
    " · +50 XP</b> " +
    text +
    " <strong>" +
    (n === goal ? "✓" : n + "/" + goal) +
    "</strong></div>"
  );
}
function tourPanel(tab = 0) {
  const titles = [tourName(), medalName(), closetName()];
  let body = "";
  if (!tab) {
    body =
      "<p>" +
      (profile.cleared === 5
        ? namesOfGoals()[7][0]
        : profile.city < profile.cleared
          ? tr("Next stop", "下一站", "Próxima parada") +
            " · " +
            cityName(Math.min(4, profile.cleared))
          : tr(
              "Win here to unlock the next city.",
              "在当前城市获胜，解锁下一站。",
              "Vença para liberar a próxima cidade.",
            )) +
      "</p>";
    for (let i = 0; i < 5; i++) {
      const open = i <= profile.cleared;
      body +=
        '<button class="city ' +
        (i === profile.city ? "chosen" : "") +
        '" data-stop="' +
        i +
        '" ' +
        (open ? 'onclick="equip(0,' + i + ')"' : "disabled") +
        "><b>" +
        (i < profile.cleared ? "★" : i + 1) +
        "</b>" +
        cityName(i) +
        "<small>" +
        (i === profile.city
          ? "✓"
          : open
            ? "›"
            : tr("Locked", "未解锁", "Bloqueado")) +
        "</small></button>";
    }
  } else if (tab === 1) {
    body =
      "<p>" +
      profile.medals.length +
      " / 10 · +10 XP " +
      tr("per achievement", "每项成就", "por conquista") +
      "</p>" +
      namesOfGoals()
        .map(
          ([name, desc], i) =>
            '<div class="award ' +
            (profile.medals.includes(i) ? "earned" : "") +
            '"><b>' +
            ["★", "♠", "♦", "↗", "♣", "⚡", "♛", "★", "☀", "♥"][i] +
            "</b><div><strong>" +
            name +
            "</strong><br>" +
            desc +
            "</div></div>",
        )
        .join("");
  } else {
    body =
      "<p>" +
      tr(
        "Level 2 · Tap three times for a new cheer",
        "等级 2 · 点三次解锁新欢呼",
        "Nível 2 · Toque três vezes para festejar",
      ) +
      "</p>";
    const items = [
      tr(
        ["Classic", "Lagoon", "Ruby"],
        ["经典", "碧波", "红宝石"],
        ["Clássico", "Lagoa", "Rubi"],
      ),
      tr(
        ["Classic", "Captain", "Royal"],
        ["经典", "船长", "皇家"],
        ["Clássico", "Capitão", "Real"],
      ),
    ];
    for (let j = 0; j < 2; j++) {
      body +=
        "<p>" +
        [tr("Card backs", "牌背", "Versos"), "Rezonasaur"][j] +
        "</p><section>";
      items[j].forEach((label, i) => {
        const req = [
            [1, 2, 4],
            [1, 3, 5],
          ][j][i],
          selected = profile[j ? "outfit" : "back"] === i;
        body +=
          '<button class="item ' +
          (selected ? "chosen" : "") +
          '" data-skin="' +
          i +
          '" ' +
          (level() >= req
            ? 'onclick="equip(' + (j + 1) + "," + i + ')"'
            : "disabled") +
          '><i class="' +
          (j ? "miniature" : "sample") +
          '"></i>' +
          label +
          "<small>" +
          (selected
            ? "✓"
            : level() >= req
              ? tr("Equip", "装备", "Usar")
              : tr("Level ", "等级 ", "Nível ") + req) +
          "</small></button>";
      });
      body += "</section>";
    }
  }
  popup(
    titles[tab],
    '<div class="tour"><nav>' +
      titles
        .map(
          (label, i) =>
            '<button class="' +
            (i === tab ? "chosen" : "") +
            '" onclick="tourPanel(' +
            i +
            ')">' +
            label +
            "</button>",
        )
        .join("") +
      '</nav><div class="xp">' +
      tr("Level", "等级", "Nível") +
      " " +
      level() +
      " · " +
      (profile.xp % 100) +
      "/100 XP</div>" +
      dailyPanel() +
      '<div class="tour-scroll">' +
      body +
      "</div></div>",
    "resume()",
  );
}
function equip(type, index) {
  profile[["city", "back", "outfit"][type]] = index;
  saveTour();
  applyStyle();
  cue("flip");
  $(".passport").outerHTML = tourDock();
  tourPanel(type ? 2 : 0);
}
function advanceTour() {
  if (profile.city < Math.min(4, profile.cleared)) profile.city++;
  else if (profile.cleared === 5) profile.city = (profile.city + 1) % 5;
  saveTour();
  start();
}
function recap() {
  if (!run?.finished) return "";
  const highlights = namesOfGoals();
  const summary = [run.tricks, run.calls, run.bluffs];
  const labels = tr(
    ["Tricks won", "Calls won", "Bluffs"],
    ["赢墩", "加分获胜", "诈唬成功"],
    ["Rodadas", "Pedidos ganhos", "Blefes"],
  );
  return (
    '<div class="recap">' +
    (run.newMedals.length
      ? '<div class="medal-note">' +
        tr("Achievements earned", "获得成就", "Conquistas obtidas") +
        " · " +
        run.newMedals.length +
        "</div>"
      : "") +
    (run.best !== undefined && !run.newMedals.includes(run.best)
      ? "<strong>★ " + highlights[run.best][0] + "</strong>"
      : "") +
    "<section>" +
    summary
      .map((v, i) => "<span><b>" + podium.statIcon(i) + v + "</b>" + labels[i] + "</span>")
      .join("") +
    '</section><div class="resultXP"><b>★ +' +
    run.gain +
    " XP · " +
    tr("Level", "等级", "Nível") +
    " " +
    level() +
    (run.levelUp ? " ↑" : "") +
    '</b><progress max="100" value="' + (profile.xp % 100) +
    '" aria-label="XP"></progress><small>' + (profile.xp % 100) + '/100</small></div>' +
    (run.nextCity
      ? '<div class="reward">' +
        tr("Unlocked", "已解锁", "Liberado") +
        " · " +
        run.nextCity +
        "</div>"
      : "") +
    run.unlocks
      .map(
        (n) =>
          '<div class="reward">★ ' +
          tr(
            ["Lagoon deck + cheer", "Captain hat", "Ruby deck", "Royal crown"],
            ["碧波牌背和欢呼", "船长帽", "红宝石牌背", "皇家皇冠"],
            [
              "Baralho Lagoa + festa",
              "Chapéu de capitão",
              "Baralho Rubi",
              "Coroa real",
            ],
          )[n - 2] +
          "</div>",
      )
      .join("") +
    (run.bonus
      ? "<div>" +
        tr("Daily complete", "每日挑战完成", "Desafio diário concluído") +
        " +50 XP</div>"
      : "") +
    run.newMedals
      .map((i) => "<small>◆ " + highlights[i][0] + "</small>")
      .join("") +
    "</div>"
  );
}
applyStyle();
const storyId = (i) => (i < 11 ? "rezo-story-" : "partner-") + i;
function customizeDeal() {
  const city = profile.city;
  $(".table").dataset.city = city;
  if (city) $(".seal small").textContent = "★ " + cityName() + " ★";
  if (teaching) return;
  run.weak = run.called = false;
  run.highlight = null;
  if (locked) voice(6, 2, 13);
}
function handMood() {
  if (teaching || locked || handNo % 3 !== 1) return;
  const strong = strength(0) >= 6;
  if (strong || strength(0) <= 1) {
    seatReaction(strong ? "cheer" : "draw");
    voice(strong ? 6 : 7, 0, strong ? 3 : 4);
  }
}
// A short upward flick takes the exact same path as a legal tap.
let drag;
document.addEventListener("pointerdown", (e) => {
  const card = e.target.closest(".hand button:not(:disabled)");
  if (!card || !wait || modal.open || !e.isPrimary) return;
  drag = { card, y: e.clientY, x: e.clientX, id: e.pointerId };
  card.setPointerCapture(e.pointerId);
});
document.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId || quietMotion.matches) return;
  const lift = Math.min(42, Math.max(0, drag.y - e.clientY));
  drag.card.style.translate = "0 -" + lift + "px";
});
function releaseCard(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const { card, y, x } = drag;
  drag = null;
  card.style.translate = "";
  if (e.type !== "pointerup" || !card.isConnected || !wait || modal.open)
    return;
  const dy = y - e.clientY;
  if (Math.abs(x - e.clientX) > 22 || dy < -22) {
    const block = (e) => {
      if (e.isTrusted) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    card.addEventListener("click", block, true);
    setTimeout(() => card.removeEventListener("click", block, true), 320);
  }
  if (dy > 32 && dy > Math.abs(x - e.clientX)) card.click();
}
document.addEventListener("pointerup", releaseCard);
document.addEventListener("pointercancel", releaseCard);

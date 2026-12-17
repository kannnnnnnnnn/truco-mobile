// Presentation consumes game events. It never schedules a turn or picks a card.
const quietMotion = matchMedia("(prefers-reduced-motion: reduce)");
const cues = new Map();
let sting;
const pendingCues = new Set();
function prepareShow() {
  for (const name of [
    "victory",
    "defeat",
    "call3",
    "call6",
    "call9",
    "call12",
  ]) {
    if (cues.has(name) || pendingCues.has(name)) continue;
    pendingCues.add(name);
    fetch(name + ".mp3")
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((b) => cues.set(name, b))
      .catch(() => {})
      .finally(() => pendingCues.delete(name));
  }
}
function hit(name) {
  const musicCue = !name.startsWith("call");
  sting?.stop();
  if (!sound || !ctx || !cues.has(name)) return;
  sting = ctx.createBufferSource();
  sting.buffer = cues.get(name);
  const volume = ctx.createGain();
  volume.gain.value = musicCue ? 0.32 : 0.39;
  sting.connect(volume).connect(musicCue ? channels.music : channels.effects);
  sting.start(ctx.currentTime + (name === "call12" ? 0.07 : 0));
}
function buzz(length) {
  if (
    !quietMotion.matches &&
    navigator.userActivation?.hasBeenActive &&
    volumes.effects &&
    sound
  )
    if(localStorage.trucoBuzz!=="off")navigator.vibrate?.(length);
}
function decorateHome() {
  sting?.stop();
  mountMascot();
}
function setupTable() {
  clearTimeout(idleTrick);
  sting?.stop();
  setMood(1);
  const table = $(".table");
  $("#screen").insertAdjacentHTML(
    "beforeend",
    '<div class="your-seat" role="img" aria-label="You, Rezonasaur"><div><span></span><i class="think-art"><i class="chin-paw"></i></i></div><b>You</b></div>',
  );
  table.innerHTML =
    '<div class="lamps"></div><div class="seal"><b>♣</b>TRUCO<br><small>★ BRAZIL ★</small></div>';
  finishFX.scenery(table);
  for (const num of $(".board").querySelectorAll("b")) num.className = "digit";
}
function setMood(level) {
  const table = $(".table");
  if (!table) return;
  table.dataset.level = level;
  table.classList.toggle("matchPoint", score.some(points => points < 12 && points + level >= 12));
  table.classList.toggle("critical", locked);
  music?.intensity(level, locked);
}
function soundReaction() {
  if (!sound) sting?.stop();
  if (!$(".table")) {
    const mascot = $(".mascot");
    if (mascot) perform(mascot, "wink");
    return;
  }
  react(2, sound ? "cheer" : "sad", 720);
}
function markSpeaker(p, playing) {
  const face = p
    ? $(".p" + p + " .face")
    : modal.open
      ? $("dialog .champ, dialog .encourage")
      : $(".dino, .your-seat");
  if (!face) return;
  face.speaker = playing;
  face.classList.add("chatting");
  playing.addEventListener(
    "ended",
    () => {
      if (face.speaker !== playing) return;
      face.speaker = null;
      face.classList.remove("chatting");
    },
    { once: true },
  );
}
function followCard(p) {
  if (!p) {
    seatReaction("play");
    buzz(9);
  }
  if (quietMotion.matches) return;
  for (let n = 1; n <= 3; n++) {
    const face = $(".p" + n + " .face");
    if (n === p) continue;
    const dx = [0, -1, 0, 1][p];
    motion(
      face,
      [
        { transform: "none" },
        {
          transform: "translate(" + dx * 6 + "%,4%) rotate(" + dx * 5 + "deg)",
          offset: 0.39,
        },
        { transform: "none" },
      ],
      720,
      0,
      "none",
    );
    if (n === 2 || (n === 1 && p === 3) || (n === 3 && p === 1)) {
      face.classList.add("glance");
      setTimeout(() => face.classList.remove("glance"), 510);
    }
  }
}
function raiseShow(level, p) {
  if (p === 0) seatReaction("call", level === 3 ? "Truco!" : level + "!");
  setMood(level);
  music?.accent(level);
  hit("call" + level);
  const tier = level / 3 - 1;
  buzz(
    [
      [12, 125, 32],
      [16, 130, 42],
      [18, 145, 46, 95, 22],
      [22, 165, 55, 90, 40],
    ][tier],
  );
  $(".raise-scene")?.remove();
  const el = document.createElement("div");
  el.className = "raise-scene r" + level;
  el.innerHTML =
    "<div><small>" +
    ["YOU", "CAIO", "BIA", "LIA"][p] +
    " CALLED</small><b>" +
    { 3: "TRUCO!", 6: "SIX!", 9: "NINE!", 12: "TWELVE!" }[level] +
    "</b><span>★ &nbsp; " +
    level +
    " POINTS &nbsp; ★</span></div>";
  if (tier >= 2)
    el.insertAdjacentHTML(
      "beforeend",
      '<u class="bolt"></u><u class="bolt mirror"></u>',
    );
  if (tier === 3)
    el.firstChild.insertAdjacentHTML(
      "afterbegin",
      '<svg class="raise-crown" viewBox="0 0 100 64" aria-hidden="true"><path fill="#ffbd20" stroke="#ffef9d" stroke-width="4" d="M14 52L4 13L31 31L50 4L69 31L96 13L86 52Z M16 60H84"/><path fill="#e42e14" d="M50 20L59 33L50 46L41 33Z"/></svg>',
    );
  {
    el.firstChild.insertAdjacentHTML(
      "afterbegin",
      '<i aria-hidden="true" class="shouter caller-' + p + '"></i>',
    );
    const sparks = document.createElement("aside");
    sparks.setAttribute("aria-hidden", "true");
    sparks.innerHTML = Array.from(
      { length: quietMotion.matches?0:finishFX.light?8:18 + tier * 8 },
      (_, i) =>
        '<i style="--angle:' +
        (i * 360) / (18 + tier * 8) +
        "deg;--travel:" +
        (30 + tier * 5 + ((i * 13) % 25)) +
        'cqw"></i>',
    ).join("");
    el.append(sparks);
  }
  root.append(el);
  finishFX.showdown(tier,el);
  motion(
    $(".table"),
    [{ scale: 1 }, { scale: 1.035+tier*.019 }, { scale: 1 }],
    820,
    0,
    "none",
  );
  const duration = [1150, 1170, 1210, 1260][tier];
  if (tier && !quietMotion.matches) {
    for (let i = 0; i < (tier === 3 ? 2 : 1); i++) {
      const ring = document.createElement("i");
      ring.className = "impact-ring";
      el.append(ring);
      motion(
        ring,
        [
          { scale: 0.2, opacity: 0 },
          { opacity: 0.9, offset: 0.14 },
          { scale: 1.45 + tier * 0.22, opacity: 0 },
        ],
        560,
        140 + tier * 35 + i * 200,
        "both",
        "ease-out",
      );
    }
  }
  if (!quietMotion.matches) {
    motion(
      el,
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.76 },
        { opacity: 0 },
      ],
      duration,
      0,
      "both",
      "linear",
    );
    motion(
      el.firstChild,
      [
        { transform: "scale(.25) rotate(-15deg)" },
        { transform: "scale(1.07) rotate(-6deg)", offset: 0.24 },
        { transform: "scale(.97) rotate(-4deg)", offset: 0.45 },
        { transform: "scale(1) rotate(-4deg)", offset: 0.79 },
        { transform: "translateY(-14%) scale(1.06) rotate(-4deg)" },
      ],
      duration,
      0,
      "both",
      "linear",
    );
    if (level >= 6)
      motion(
        $(".table"),
        [
          { transform: "scale(1)" },
          { transform: "scale(1.035) translateX(1%)" },
          { transform: "scale(1.02) translateX(-1%)" },
          { transform: "none" },
        ],
        340,
        0,
        "none",
      );
  }
  for (let n = 1; n <= 3; n++)
    if (n !== p && n % 2 !== p % 2) {
      const f = $(".p" + n + " .face");
      f.classList.add("startled");
      clearTimeout(f.startleTimer);
      f.startleTimer = setTimeout(
        () => f.classList.remove("startled"),
        duration,
      );
    }
  setTimeout(() => el.remove(), duration);
}
function markScore(team, done) {
  if (team === 2) return;
  const number = $(".board").querySelectorAll("b")[team];
  number.textContent = score[team];
  number.classList.add("scored");
  if (!quietMotion.matches) {
    const points = document.createElement("div");
    points.className = "points";
    points.textContent = "+" + stake;
    root.append(points);
    const [x, y] = distance(points, number.getBoundingClientRect());
    motion(
      points,
      [
        { opacity: 0, scale: 0.5 },
        { opacity: 1, scale: 1.16, offset: 0.2 },
        { opacity: 1, scale: 1, translate: "0px 0px", offset: 0.48 },
        { opacity: 0, translate: x + "px " + y + "px", scale: 0.4 },
      ],
      960,
      0,
      "both",
      "linear",
    ).onfinish = () => points.remove();
  }
  if (done) {
    music?.intensity(stake, false, true);
    hit(team ? "defeat" : "victory");
    buzz(team ? 16 : [24, 50, 18]);
  }
}
function defeatPortrait() {
  return '<img class="defeatPortrait" src="sad-rezo.webp" alt="' +
    tr("Disappointed Rezonasaurus", "失落的雷佐龙", "Rezonasaurus triste") + '">';
}
function results(team) {
  const last =
    played.length === 4 ? topCards().filter((a) => a.p % 2 === team) : [];
  const title = team ? tr("Defeat", "落败", "Derrota") : "Victory!";
  const caption = team
    ? "Bia · We’ll get them next time!"
    : "Bia · We did it, partner!";
  const decisive = last.length
    ? '<div class="last-cards">' +
      last.map((a) => card(a.c)).join("") +
      "</div>"
    : "";
  const portrait = (n) => '<i class="podium who' + n + '"></i>';
  const faces = team
    ? defeatPortrait()
    : portrait(2) +
      '<span class="champ" role="img" aria-label="Rezonasaur cheering"></span>';
  popup(
    title,
    '<div class="finale ' +
      (team ? "loss" : "win-game") +
      '"><div class="winners">' +
      faces +
      (team ? "" : decisive) +
      '</div><div class="final-score">US <b>' +
      score[0] +
      "</b>–<b>" +
      score[1] +
      "</b> THEM</div><p>" +
      caption +
      "</p>" +
      finishFX.recap() + recap() +
      (team ? "" : btn(nextLabel(), "advanceTour()", "gold")) +
      btn("Rematch", "start()", team ? "gold" : "secondary") +
      btn("Home", "home()") +
      "</div>",
  );
  if (!team) {champion();finishFX.victory()}

}
document.addEventListener("pointerdown", (event) => {
  const button = event.target.closest(".hand button");
  if (button && wait && !button.disabled) cue("touch");
  else if (
    event.target.closest("button:enabled") &&
    !button &&
    !event.target.closest(".circle")
  )
    buzz(event.target.closest(".danger,.confirmExit") ? 15 : event.target.closest(".positive,.startroom") ? 10 : 7);
});

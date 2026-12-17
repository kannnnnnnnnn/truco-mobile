const $ = (s) => document.querySelector(s),
  root = $("#screen"),
  modal = $("dialog");
const icons = {
  on: "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18",
  off: "M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  cup: "M6 3H18V9Q18 16 12 16Q6 16 6 9ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 16V21M8 21H16",
  menu: "M5 6H19M5 12H19M5 18H19",
};
const icon = (k) =>
  '<svg class="icon" viewBox="0 0 24 24"><path d="' + icons[k] + '"/></svg>';
let sound = localStorage.sound !== "off",
  stats = JSON.parse(localStorage.trucoStats || "[0,0,0]"),
  cardSounds,
  ctx,
  source;
const clips = [];
let music,
  channels,
  scene = "menu";
const volumes = {
  music: localStorage.music === "off" ? 0 : 85,
  effects: 95,
  voices: 95,
};
for (const key of Object.keys(volumes)) {
  const stored = localStorage.getItem("volume." + key);
  if (stored !== null && Number(stored) >= 0 && Number(stored) <= 100)
    volumes[key] = Number(stored);
}
function syncMusic() {
  finishFX.mix();
  music?.select(sound && volumes.music ? scene : "");
}
function setVolume(input) {
  const key = input.name;
  volumes[key] = Number(input.value);
  localStorage.setItem("volume." + key, input.value);
  input.previousElementSibling.textContent = input.value + "%";
  if (channels && volumes[key] === 0) {
    channels[key].gain.cancelScheduledValues(ctx.currentTime);
    channels[key].gain.setValueAtTime(0, ctx.currentTime);
  } else
    channels?.[key].gain.setTargetAtTime(
      volumes[key] / 100,
      ctx.currentTime,
      0.018,
    );
  if (key === "music") syncMusic();
  if (key === "voices" && !volumes.voices) source?.stop();
}
function mixerPanel() {
  const rows = Object.entries(volumes)
    .map(
      ([key, value]) =>
        `<label class="mixrow">${key}<output>${value}%</output><input type="range" min="0" max="100" name="${key}" value="${value}" oninput="setVolume(this)" onchange="audition(this.name)"></label>`,
    )
    .join("");
  popup(
    "Settings",
    languagePicker() +
      (sound ? "" : "Master sound is muted") +
      rows + finishFX.hapticButton(),
    scene === "menu" ? "modal.close()" : "pauseGame()",
  );
}
function audition(key) {
  if (key === "effects") cue("play");
  if (key === "voices") voice(6, 2);
}
function unlock() {
  if (!sound) return;
  if(ctx)finishFX.audioStart();
  if (ctx) {
    if (ctx.state !== "running") ctx.resume();
    return;
  }
  ctx = new AudioContext();
  channels = createMixer(ctx, volumes);
  finishFX.audioStart();
  cardSounds = createCardSounds(ctx, channels.effects);
  music = createMusic(ctx, channels.music);
  syncMusic();
  warmVoices();
}
const shoutTakes = (p, tier = 0) =>
  [0, 1, 2].map(
    (v) => (tier ? "raise" + (tier + 1) * 3 : "shout") + "-" + p + "-" + v,
  );
function warmVoices() {
  if (scene === "menu") {
    rezoTakes[8].forEach(loadTake);
    return;
  }
  if (teaching) prepareTips();
  prepareShow();
  for (let tier = 0; tier <= 3; tier++) loadTake("2-" + tier);
  for (const p of [0, 1, 3]) shoutTakes(p).forEach(loadTake);
  for (const tier of [1, 2, 3])
    for (const p of [0, 1, 3]) loadTake(shoutTakes(p, tier)[0]);
  for (const i of [6, 7, 10, 4, 5]) loadTake(rezoTakes[i][0]);
  for (let i = 0; i < 14; i++) loadTake(storyId(i));
  // Warm one take for every event. Load alternatives as their events occur.
  if (lang !== "en") {
    for (let p = 1; p <= 3; p++)
      for (let i = 0; i < 11; i++) loadTake(p + "-" + i);
    return;
  }
  for (const bank of [0, 1, 4])
    for (let i = 0; i < 11; i++) loadTake(bank * 11 + i);
}
const loadingTakes = new Map();
const voiceDecoder = new OfflineAudioContext(1, 1, 24000);
function takeKey(id) {
  // All stake calls use the original Brazilian Portuguese recordings.
  if (/^(?:2-[0-3]$|shout-|raise(?:6|9|12)-)/.test(id)) return "pt/" + id;
  return lang === "en" ? id : lang + "/" + id;
}
function loadTake(id) {
  const i = takeKey(id);
  if (clips[i]) return clips[i];
  if (loadingTakes.has(i)) return loadingTakes.get(i);
  const url = "audio/" + i + ".mp3";
  const task = fetch(url)
    .catch(() => fetch(url))
    .then((r) => r.arrayBuffer())
    .then((a) => voiceDecoder.decodeAudioData(a))
    .then((buffer) => {
      if (i === takeKey(id)) clips[i] = buffer;
      return buffer;
    })
    .catch(() => {})
    .finally(() => loadingTakes.delete(i));
  loadingTakes.set(i, task);
  return task;
}
const rezoTakes = [4, 2, 2, 2, 2, 2, 6, 6, 4, 6, 4].map((count, i) =>
  Array.from({ length: count }, (_, j) => "rezo-" + i + "-" + j),
);
const banks = [null, [0, 2, 6, 7, 8], [1, 3, 9, 10, 11], [4, 5, 12, 13, 14]];
const previous = new Map(),
  rotations = new Map();
function voice(i, p = 0, story) {
  if (!sound || !ctx || !volumes.voices) return;
  const isCall = i >= 0 && i <= 3;
  const ids = isCall
    ? p === 2 ? ["2-" + i] : shoutTakes(p, i)
    : story !== undefined && clips[takeKey(storyId(story))]
      ? [storyId(story)]
      : !p
        ? rezoTakes[i]
        : lang === "en"
          ? banks[p].map((b) => b * 11 + i)
          : [p + "-" + i];
  ids.forEach(loadTake);
  const options = ids.map(takeKey).filter((k) => clips[k]);
  if (!options.length) return;
  const key = p + ":" + i;
  // Exhaust the available variations before starting a new cycle.
  const cycle = lang + ":" + key + ":" + ids[0];
  const used = rotations.get(cycle) || new Set();
  let pool = options.filter((id) => !used.has(id));
  if (!pool.length) {
    used.clear();
    pool = options.filter((id) => id !== previous.get(key));
  }
  const k = pool.length
    ? pool[Math.floor(Math.random() * pool.length)]
    : options[0];
  used.add(k);
  rotations.set(cycle, used);
  previous.set(key, k);
  const speech = playSpeech(
    clips[k],
    isCall || lang === "zh" ? 1 : [1, 0.94, 1, 1.02][p],
    [0.095, 0.115, 0.14, 0.17][i] ?? 0,
  );
  markSpeaker(p, speech.playing);
}
function playSpeech(buffer, speed = 1, delay = 0) {
  if (source) {
    const old = source,
      now = ctx.currentTime;
    old.envelope.gain.setTargetAtTime(0, now, 0.004);
    old.stop(now + 0.02);
  }
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = speed;
  source.envelope = ctx.createGain();
  source.connect(source.envelope).connect(channels.voices);
  music.duck(true);
  const playing = source;
  playing.onended = () => {
    if (source === playing) music.duck(false);
  };
  // Keep 25 ms of room before speech and up to 90 ms after it.
  const data = source.buffer.getChannelData(0),
    rate = source.buffer.sampleRate;
  let start = 0,
    end = data.length;
  while (start < end && Math.abs(data[start]) < 0.004) start++;
  while (end > start && Math.abs(data[end - 1]) < 0.004) end--;
  const offset = Math.max(0, start / rate - 0.025);
  const at = ctx.currentTime + delay;
  const length = Math.min(buffer.duration, end / rate + 0.09) - offset;
  const env = source.envelope.gain;
  env.setValueAtTime(0, at);
  env.linearRampToValueAtTime(1, at + 0.006);
  env.setTargetAtTime(0, at + Math.max(0.006, length / speed - 0.022), 0.005);
  source.start(at, offset, length);
  return { playing, at, offset };
}
function react(p, mood, ms = 1250, label = "") {
  const face = $(".p" + p + " .face");
  if (!face) return;
  clearTimeout(face.reset);
  face.dataset.mood = mood;
  face.textContent = "";
  if (mood === "cheer") finishFX.sparkle(face);
  if (label) {
    const tag = document.createElement("b");
    tag.textContent = label;
    face.append(tag);
  }
  face.reset = setTimeout(() => {
    delete face.dataset.mood;
    face.textContent = "";
  }, ms);
}
function resultReactions(team, ms) {
  if (team === 2) return;
  for (let p = 1; p <= 3; p++) react(p, p % 2 === team ? "cheer" : "sad", ms);
}
function opponent() {
  return Math.random() < 0.5 ? 1 : 3;
}
function commentOnResult(team, line) {
  if (team === 2) return;
  const winner = team ? (leader % 2 ? leader : opponent()) : 2;
  const loser = team ? 2 : opponent();
  if (Math.random() < 0.36) voice(line === 9 ? 10 : 8, loser);
  else voice(line, winner);
}
document.addEventListener("click", unlock, true);
document.addEventListener("pointerdown", unlock);
function btn(label, action, cls = "secondary", aria = "") {
  return (
    '<button class="' +
    cls +
    '" onclick="' +
    action +
    '" ' +
    (aria ? 'aria-label="' + aria + '"' : "") +
    ">" +
    label +
    "</button>"
  );
}
const mute = () =>
  btn(icon(sound ? "on" : "off"), "toggle(this)", "circle", "Sound");
function toggle(b) {
  sound = !sound;
  localStorage.sound = sound ? "on" : "off";
  b.innerHTML = icon(sound ? "on" : "off");
  syncMusic();
  if (!sound) {
    stopTip();
    source?.stop();
    cardSounds?.stop();
    sting?.stop();
  } else {
    unlock();
    if (teaching) speakTip();
  }
  updateTipButton();
  soundReaction();
  if (b.closest("header")) {
    b.setAttribute("aria-pressed", sound);
    root.querySelector(".audioNote")?.remove();
    const note = document.createElement("output");
    note.className = "audioNote";
    note.textContent = sound ? "Sound on" : "Sound off";
    b.after(note);
    setTimeout(() => note.remove(), 1300);
  }
}
const ranks = "4567QJKA23",
  suits = "♦♠♥♣",
  names = ["You", "Caio", "Bia", "Lia"];
function card(c, cl = "") {
  let r = ranks[c >> 2],
    s = suits[c % 4];
  return (
    '<div class="card ' +
    ("AKQJ".includes(r) ? "court rank" + r + " " : "") +
    ("AKQJ".includes(r)
      ? ["diamonds ", "spades ", "hearts ", "clubs "][c % 4]
      : "") +
    cl +
    (c % 2 ? "" : " red") +
    '"><i>' +
    r +
    "<br>" +
    s +
    "</i><strong>" +
    s +
    "</strong><i>" +
    r +
    "<br>" +
    s +
    "</i></div>"
  );
}
let timer, pending, scheduled;
function later(fn, ms = 850) {
  clearTimeout(timer);
  scheduled = fn;
  timer = setTimeout(() => {
    scheduled = null;
    if (modal.open) pending = fn;
    else fn();
  }, ms);
}
// A paused table carries its remaining time through settings and practice.
let decisionInterval;
function clearDecision() {
  clearInterval(decisionInterval);
  document.querySelector(".decisionTimer")?.remove();
}
function pauseDecision() {
  const el = $(".decisionTimer");
  if (!el || el.pausedMs != null) return;
  el.pausedMs = Math.max(0, el.deadline - Date.now());
  clearInterval(decisionInterval);
}
function paintDecisionRing(el, deadline) {
  const tag = el.parentElement.matches(".your-seat") && el.parentElement.querySelector("b");
  let gap = 0;
  if (tag) {
    // Intersect the ring centerline with the localized nameplate.
    const ring = el.getBoundingClientRect(), label = tag.getBoundingClientRect();
    const radius = ring.width * 0.47;
    if (radius) gap = Math.min(
      Math.asin(Math.min(1, label.width / (2 * radius))),
      Math.acos(Math.max(0, Math.min(1, (label.top - ring.top - ring.height / 2) / radius)))
    ) * 180 / Math.PI;
  }
  el.style.setProperty("--start", (tag ? 180 + gap : 0) + "deg");
  // Measure the nameplate only on clock updates, never in the frame loop.
  el.arc = 360 - gap * 2;
  el.ringDeadline = deadline;
  if (el.ringFrame) return;
  const draw = () => {
    el.ringFrame = 0;
    if (!el.isConnected || el.pausedMs != null) return;
    const ms = Math.max(0, el.ringDeadline - Date.now());
    el.style.setProperty("--time", el.arc * Math.min(1, ms / 45000) + "deg");
    if (ms) el.ringFrame = requestAnimationFrame(draw);
  };
  draw();
}
function runDecision(el) {
  clearInterval(decisionInterval);
  el.deadline = Date.now() + (el.pausedMs ?? 45000);
  el.pausedMs = null;
  const tick = () => {
    if (!el.isConnected) return clearInterval(decisionInterval);
    const seconds = Math.max(0, Math.ceil((el.deadline - Date.now()) / 1000));
    if (!seconds) {
      clearDecision();
      if (wait && !el.inPrompt) {
        const best = blind ? 0 : hands[0].reduce((i, c, j) =>
          power(c) > power(hands[0][i]) ? j : i, 0);
        return play(best);
      }
      if (el.inPrompt) modal.close();
      end(1, tr("Time up · You folded", "超时自动弃牌", "Tempo esgotado · Você fugiu"));
      return;
    }
    const label = seconds + tr("s","秒","s");
    if (el.textContent === label && el.ringDeadline === el.deadline) return;
    el.textContent = label;
    paintDecisionRing(el, el.deadline);
    el.classList.toggle("urgent", seconds <= 10);
  };
  el.updateClock = tick;
  decisionInterval = setInterval(tick, 200);
  tick();
}
// Check absolute time on release too, including after a throttled background tab.
document.addEventListener("click", event => {
  const el = $(".decisionTimer");
  if (!el || el.pausedMs != null || Date.now() < el.deadline) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  el.updateClock();
}, true);
function startDecision(inPrompt = false) {
  if (teaching) return;
  clearDecision();
  const el = document.createElement("em");
  el.className = "decisionTimer";
  el.setAttribute("role","timer");
  el.inPrompt = inPrompt;
  if (inPrompt) {
    const portrait = document.createElement("figure");
    portrait.className = "clockPortrait";
    modal.querySelector("h2").after(portrait);
    portrait.append(el);
  } else $(".your-seat").append(el);
  runDecision(el);
}
function home() {
  clearDecision();
  teaching = false;
  scene = "menu";
  syncMusic();
  cardSounds?.stop();
  source?.stop();
  clearTimeout(timer);
  scheduled = null;
  pending = null;
  modal.close();
  root.innerHTML =
    "<header>" +
    btn('<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.7"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>', "mixerPanel()", "circle settingsBtn", "Settings") +
    mute() +
    '</header><span class="spark" style="left:10%;top:31%">✦</span><span class="spark" style="right:12%;top:38%">✦</span><span class="spark" style="right:26%;top:13%">✦</span>' +
    btn(
      '<span class="pack">' +
        card(14) +
        card(29) +
        card(39) +
        '</span><span class="startLabel">PLAY<small>' +
        (localStorage.trucoTutorial === "done"
          ? "Solo vs bots" : "Guided first hand") +
        '</small></span><span class="arrow">›</span>',
      "start()",
      "gold play",
    ) +
    btn(
      '<svg viewBox="0 0 32 24"><circle cx="11" cy="7" r="5"/><circle cx="23" cy="8" r="4"/><path d="M1 22Q1 13 11 13T21 22M21 14Q31 13 31 22H23Z"/></svg><span>' +
        "Play with friends" +
        "</span>",
      "online.menu()",
      "friends",
    ) +
    "<footer>" +
    btn(icon("book") + " How to play", "howToPlay()", "") +
    btn(icon("cup") + " Stats", "historyView()", "") +
    "</footer>";
  finishFX.scenery(root);
  root.insertAdjacentHTML("afterbegin", '<div class="lagoon" aria-hidden="true"></div>');
  root.querySelector("header .circle:not(.settingsBtn)").setAttribute("aria-pressed",sound);
  decorateHome();
  root.insertAdjacentHTML("beforeend", tourDock());
}
function popup(t, html, dismiss = "") {
  const closeButton = dismiss
    ? `<button class="dismiss" aria-label="${dismiss === "closeGuide()" ? "Close guide" : "Close"}" onclick="${dismiss}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></button>`
    : "";
  modal.innerHTML = "<h2>" + t + "</h2>" + closeButton + html;
  const illustration = modal.querySelector(".guide")
    ? "think"
    : modal.querySelector(".tour .award")
      ? "wave"
      : null;
  if (illustration)
    modal
      .querySelector("h2")
      .insertAdjacentHTML(
        "afterbegin",
        '<i class="title-pose ' +
          illustration +
          '-art" aria-hidden="true"></i>',
      );
  modal.showModal();
}
function resume() {
  modal.close();
  const clock = $(".decisionTimer");
  if (clock?.pausedMs != null) runDecision(clock);
  if (teaching) speakTip();
  if (pending) {
    later(pending, 300);
    pending = null;
  }
}
modal.oncancel = (e) => {
  e.preventDefault();
  const closeButton = modal.querySelector(":scope > .dismiss");
  if (closeButton) return closeButton.click();
  if (modal.querySelector('[onclick="resume()"]')) resume();
};
function historyView() {
  popup(
    "Stats",
    "<p>Wins &nbsp; " +
      stats[0] +
      "<br>Losses &nbsp; " +
      stats[1] +
      "<br>Best win streak &nbsp; " +
      stats[2] +
      "</p>" +
      btn(medalName(), "tourPanel(1)"),
    "resume()",
  );
}
const resumeButton = () => btn("Resume", "resume()", "gold resumeGame");
function pauseGame() {
  pauseDecision();
  stopTip();
  source?.stop();
  cardSounds?.stop();
  popup(
    "Pause",
    resumeButton() +
      btn("Settings", "mixerPanel()") +
      btn("How to play", "howToPlay(true)") +
      (teaching
        ? btn("Skip tutorial", "leavePractice()")
        : btn("Leave match", "quit()", "danger")),
  );
}
function quit() {
  popup(
    "Leave the table?",
    resumeButton() +
      btn("Forfeit match", "record(false);home()", "danger"),
  );
}
function record(w) {
  stats[w ? 0 : 1]++;
  let n = w ? Number(localStorage.streak || 0) + 1 : 0;
  localStorage.streak = n;
  stats[2] = Math.max(stats[2], n);
  localStorage.trucoStats = JSON.stringify(stats);
}
let score,
  first,
  turn,
  leader,
  hands,
  vira,
  tricks,
  played,
  stake,
  rights,
  offer,
  blind,
  locked,
  asked,
  wait,
  handNo;
const amounts = [1, 3, 6, 9, 12],
  raise = () => amounts[amounts.indexOf(stake) + 1],
  callName = () => (stake === 1 ? "TRUCO!" : raise() + "!");
function start(forcePractice = false) {
  finishFX.reset();
  source?.stop();
  teaching = forcePractice || localStorage.trucoTutorial !== "done";
  if (!teaching) beginTourMatch();
  scene = "table";
  syncMusic();
  if (ctx && sound) warmVoices();
  unlock();
  modal.close();
  score = [0, 0];
  first = 0;
  handNo = 0;
  deal();
}
function power(c) {
  return c >> 2 === (1 + (vira >> 2)) % 10 ? 10 + (c % 4) : c >> 2;
}
function strength(p) {
  return hands[p].reduce((v, c) => v + Math.max(0, power(c) - 5), 0);
}
function deal() {
  clearDecision();
  finishFX.newHand();
  handNo++;
  let d = Array.from({ length: 40 }, (_, i) => i);
  for (let i = 39; i; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  hands = [0, 1, 2, 3].map((i) => d.slice(i * 3, i * 3 + 3));
  vira = teaching ? 9 : d[12];
  played = [];
  tricks = [];
  leader = turn = first;
  first = (first + 1) % 4;
  stake = 1;
  rights = -1;
  offer = null;
  asked = false;
  locked = score.includes(11);
  blind = score.every((n) => n === 11);
  root.innerHTML =
    '<div class="table"></div><div class="score">' +
    btn(icon("menu"), "pauseGame()", "circle", "Pause") +
    '<div class="board">US <b>' +
    score[0] +
    "</b> × <b>" +
    score[1] +
    "</b> THEM</div>" +
    mute() +
    '</div><div class="vira">' +
    card(vira) +
    'Upcard</div><div class="pot"></div><div class="pile"></div><div class="status" aria-live="polite"></div><div class="hand"></div><div class="actions"></div>';
  for (let p = 1; p < 4; p++)
    root.insertAdjacentHTML(
      "beforeend",
      '<div class="player p' +
        p +
        '">' +
        portrait(p) +
        names[p] +
        '<div class="mini"></div></div>',
    );
  setupTable();
  customizeDeal();
  if (teaching) practiceDeal();
  renderHand();
  display("Shuffling…");
  $(".pot").style.visibility = "hidden";
  $(".vira").style.color = "transparent";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = reduced ? 340 : 550,
    step = reduced ? 32 : 64,
    duration = reduced ? 220 : 390;
  const reveal = start + 12 * step;
  let deck = $(".vira .card").getBoundingClientRect();
  if (!reduced) deck = shuffleDeck(reveal);
  cue("shuffle");
  cue("deal", start);
  const seats = [".hand", ".p1 .mini", ".p2 .mini", ".p3 .mini"];
  for (let i = 0; i < 12; i++) {
    const seat = (leader + i) % 4;
    const el = document.querySelectorAll(seats[seat] + " .card")[
      Math.floor(i / 4)
    ];
    const delay = start + i * step;
    fly(el, deck, !seat && !blind, delay, duration);
  }
  fly($(".vira .card"), deck, true, reveal, 310);
  cue("flip", reveal + 40);
  later(() => {
    $(".status").textContent = "Dealing…";
    later(finishDeal, reveal + 330 - start);
  }, start);
}
function finishDeal() {
  handMood();
  $(".pot").style.visibility = "";
  $(".vira").style.color = "";
  if (locked && !blind) {
    if (score[0] === 11) {
      popup(
        "11-point hand",
        'Bia’s cards<div class="row" style="--w:17cqw;margin:4cqw">' +
          hands[2].map((c) => card(c)).join("") +
          "</div>" +
          btn("Play for 3", "eleven()", "gold positive") +
          btn("Fold · Give up 1", "modal.close();end(1)", "danger"),
      );
      return startDecision(true);
    }
    if (strength(1) + strength(3) < 7)
      return later(() => end(0, "They folded!"));
    stake = 3;
  }
  next();
}
function eleven() {
  clearDecision();
  modal.close();
  stake = 3;
  next();
}
function renderHand() {
  $(".hand").innerHTML = hands[0]
    .map(
      (c, i) =>
        '<button style="animation-delay:' +
        i * 0.08 +
        's" onclick="human([...this.parentNode.children].indexOf(this))" aria-label="' +
        (blind ? "Face-down card" : ranks[c >> 2] + suits[c % 4]) +
        '">' +
        (blind ? '<div class="card back"></div>' : card(c)) +
        "</button>",
    )
    .join("");
}
function display(msg, actions = "", active = -1) {
  clearDecision();
  wait = false;
  $(".hand").classList.remove("ready");
  $(".status").textContent = msg;
  $(".your-seat").classList.toggle("thinking", active > 0);
  if (teaching) {
    stopTip();
    $(".coach").hidden = true;
    $(".vira").classList.remove("lit-upcard");
    $(".actions").innerHTML = (tricks.length < 2 ? skipButton() : "") + actions;
    for (const button of $(".hand").children) {
      button.disabled = true;
      button.classList.remove("guided-card");
    }
  } else $(".actions").innerHTML = actions;
  $(".pot").innerHTML =
    "Stakes · " +
    stake +
    "<br>Trump · " +
    ranks[((vira >> 2) + 1) % 10] +
    "<br>" +
    Array.from(
      { length: 3 },
      (_, i) =>
        '<i class="trick-dot" role="img" aria-label="' +
        (["Our trick", "Their trick", "Tie"][tricks[i]] || "Unplayed") +
        '" data-owner="' +
        (tricks[i] ?? "empty") +
        '">' + (["✓","×","="][tricks[i]] || "") + "</i>",
    ).join(" ");
  for (let p = 1; p < 4; p++) {
    let el = $(".p" + p);
    el.classList.toggle("active", active === p);
    el.querySelector(".mini").innerHTML =
      '<div class="card back"></div>'.repeat(hands[p].length);
  }
}
function canRaise(team) {
  return !locked && stake < 12 && (rights === -1 || rights === team);
}
function next() {
  if (teaching) {
    if (turn === 0) return tricks.length ? teachTurn() : basics(0);
    display(names[turn] + " is playing…", "", turn);
    return later(() => play(0), 780);
  }
  if (!turn) {
    display(
      blind ? "Blind hand · Pick a card" : "Your turn · Tap a card",
      canRaise(0) ? btn(callName(), "ask(0)", "gold wager bet" + raise()) : "Hand " + handNo,
    );
    $(".hand").classList.add("ready");
    wait = true;
    startDecision();
    return;
  }
  display(names[turn] + " is thinking…", "", turn);
  later(
    () => {
      if (
        turn % 2 &&
        !asked &&
        canRaise(1) &&
        Math.random() < (strength(turn) >= 5 ? 0.4 : 0.065)
      )
        ask(turn);
      else bot();
    },
    540 + Math.random() * 265,
  );
}
function ask(p) {
  if (teaching && (!wait || tutorialCard() !== null)) return;
  if (teaching) stopTip();
  if (!p && !wait && offer === null) return;
  if (offer !== null) stake = raise();
  if (!teaching && p === 0) {
    run.weak = hands[0].every((c) => power(c) < 7);
    run.called = true;
  }
  offer = p;
  raiseShow(raise(), p);
  voice(amounts.indexOf(stake), p);
  if (p) react(p, "call", 1500, callName());
  else react(2, "call", 1100, "Go!");
  if (p) {
    asked = true;
    display(
      names[p] + ": " + callName(),
      btn("Fold", "fold()", "danger") +
        btn("Accept", "accept()", "gold positive") +
        (raise() < 12
          ? btn("Raise " + amounts[amounts.indexOf(stake) + 2], "ask(0)", "secondary wager bet" + amounts[amounts.indexOf(stake) + 2])
          : ""),
      p,
    );
    startDecision();
  } else {
    display("You raised to " + raise() + "!");
    $(".your-seat").classList.add("thinking");
    if (teaching) return later(accept, 1400);
    later(() => {
      let s = Math.max(strength(1), strength(3));
      if (s >= 6 && raise() < 12 && Math.random() < 0.32) ask(opponent());
      else if (s < raise() * 0.55 && Math.random() < 0.76) fold();
      else accept();
    }, 1300);
  }
}
function fold() {
  voice(5, offer ? 0 : opponent());
  end(offer % 2, offer ? "You folded" : "They folded!");
}
function accept() {
  rights = 1 - (offer % 2);
  stake = raise();
  setMood(stake);
  const caller = offer ? 0 : opponent();

  voice(4, caller);
  if (caller) react(caller, "call", 950, "Deal!");
  display("Accepted! Stakes now at " + stake);
  offer = null;
  later(next, 1100);
}
function human(i) {
  const clock = $(".decisionTimer");
  if (clock && Date.now() >= clock.deadline) return clock.updateClock();
  if (teaching && hands[0][i] !== tutorialCard()) return;
  if (wait) {
    play(i);
  }
}
function bot() {
  let sorted = hands[turn]
    .map((c, i) => i)
    .sort((a, b) => power(hands[turn][a]) - power(hands[turn][b]));
  let best = topCards(),
    i = sorted[0];
  if (blind) i = 0;
  else if (!best.length) i = sorted.at(-1);
  else if (!best.some((a) => a.p % 2 === turn % 2))
    i = sorted.find((k) => power(hands[turn][k]) > power(best[0].c)) ?? i;
  play(i);
}
function topCards() {
  return played.filter((a) => played.every((b) => power(a.c) >= power(b.c)));
}
function play(i) {
  let p = turn,
    sourceCard = p ? $(".p" + p + " .mini .card") : $(".hand").children[i],
    origin = sourceCard.getBoundingClientRect(),
    rest = p
      ? []
      : [...$(".hand").children]
          .filter((a) => a !== sourceCard)
          .map((a) => [a, a.getBoundingClientRect().left]),
    c = hands[p].splice(i, 1)[0];
  if (!p) {
    sourceCard.remove();
    for (let [a, left] of rest)
      motion(
        a,
        [
          { translate: left - a.getBoundingClientRect().left + "px" },
          { translate: "0px" },
        ],
        240,
      );
  }
  played.push({ p, c });
  followCard(p);
  cue("play", quietMotion.matches ? 0 : 55);
  $(".pile").insertAdjacentHTML("beforeend", card(c, "c" + p));
  let el = $(".c" + p);
  const reveal = played.length === 4 && !quietMotion.matches;
  const revealMs = revealTime(tricks.length);
  if (reveal) revealLastCard(el, origin, revealMs);
  else fly(el, origin, p !== 0 || blind, 0, 420);
  if(played.length===3 && (tricks.length||stake>=3)){music?.hush();finishFX.tension()}
  if (played.length < 4) {
    turn = (turn + 1) % 4;
    next();
  } else {
    display("");
    later(resolveTrick, reveal ? revealMs : 450);
  }
}
function winner(t) {
  if (t.length < 2) return null;
  let [a, b, c] = t;
  if (a === 2 && b !== 2) return b;
  if (a !== 2 && (a === b || b === 2)) return a;
  if (t.length < 3) return null;
  return c === 2 ? a : c;
}
function resolveTrick() {
  let best = topCards(),
    team = best[0].p % 2;
  if (best.some((a) => a.p % 2 !== team)) team = 2;
  else leader = best[0].p;
  tricks.push(team);
  if(team!==2)finishFX.remember(played,best[0]);
  tourTrick(team);
  seatReaction(["cheer", "miss", "draw"][team]);
  if (team !== 2)
    voice(
      team ? 7 : 6,
      0,
      !teaching && team === 0 && tricks.length === 2 && tricks[0] === 0
        ? 6
        : undefined,
    );
  if (team !== 2) cue(team === 0 ? "won" : "lost");
  for (let a of best) finishFX.highlightCard($(".c" + a.p), team !== 2);
  display(["Our trick!", "Their trick", "Tied trick!"][team]);

  let w = winner(tricks);
  if (w === null) {
    resultReactions(team, 1190);
  }
  const destination = $(
    team === 2 ? ".vira" : leader ? ".p" + leader : ".hand",
  ).getBoundingClientRect();
  cue("collect", 680);
  const center = $(".pile").getBoundingClientRect();
  for (const el of document.querySelectorAll(".pile .card")) {
    const [cx, cy] = distance(el, center);
    const [x, y] = distance(el, destination);
    motion(
      el,
      [
        { translate: "0px", scale: 1, opacity: 1 },
        {
          translate: cx + "px " + cy + "px",
          scale: 0.96,
          opacity: 1,
          offset: 0.39,
        },
        {
          translate: cx + "px " + cy + "px",
          scale: 0.92,
          opacity: 1,
          offset: 0.5,
        },
        { translate: x + "px " + y + "px", scale: 0.24, opacity: 0 },
      ],
      450,
      680,
      "both",
      "linear",
    );
  }
  later(() => {
    if (teaching && w !== null) return practiceWon();
    if (w !== null) return end(w);
    turn = leader;
    played = [];
    $(".pile").innerHTML = "";
    next();
  }, 1170);
}
function end(team, msg) {
  if (team !== 2) score[team] += stake;
  let done = score[team] >= 12;
  finishFX.tally({number:handNo,last:{team},stake,fold:!!msg});

  markScore(team, done);
  display(msg || ["We won the hand!", "They won the hand", "Hand tied"][team]);
  if (done) {
    record(team === 0);
    if (!team) celebrate();
  }
  tourHand(team, msg, done);
  if (run?.highlight && !done) display(namesOfGoals()[run.highlight][0] + "!");
  resultReactions(team, done ? 3200 : 1550);
  if (done) voice(team ? 10 : 9, 2);
  else if (run?.highlight === 2) {
    seatReaction("giggle");
    if (run.bluffs % 2) voice(6, 0, 5);
    else voice(7, 2, 11);
  } else if (run?.highlight === 1) voice(7, 2, 12);
  else if (!msg) commentOnResult(team, 7);
  later(
    () => {
      if (done) results(team);
      else deal();
    },
    done ? 1500 : 1220,
  );
}
home();

function portrait(p) {
  return '<span class="face" aria-hidden="true"></span>';
}
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < (finishFX.light?18:65); i++) {
    let bit = document.createElement("span");
    bit.className = "confetti";
    bit.style.cssText =
      "position:absolute;pointer-events:none;top:-3%;width:2cqw;height:3cqw;left:" +
      Math.random() * 100 +
      "%;background:" +
      ["#ffcd20", "#26dcac", "#ff5b55", "#fff"][i % 4];
    if (i % 6 === 0) {
      bit.style.width = "1.2cqw";
      bit.style.height = "10cqw";
      bit.style.borderRadius = "60% 10%";
      bit.style.background =
        "linear-gradient(125deg,#ffaf25,#fff177,#f68314,#fff08f)";
    }
    root.append(bit);
    bit.animate(
      [
        { transform: "none" },
        { transform: "translate(5cqw,110cqh) rotate(600deg)" },
      ],
      { duration: 1200 + Math.random() * 1400, delay: Math.random() * 600 },
    ).onfinish = () => bit.remove();
  }
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
function motion(
  el,
  frames,
  duration,
  delay = 0,
  fill = "both",
  easing = "cubic-bezier(.25,.65,.3,1)",
) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  return el.animate(frames, {
    duration,
    delay,
    fill,
    easing,
  });
}
function distance(el, from) {
  const to = el.getBoundingClientRect();
  return [
    from.x + from.width / 2 - to.x - to.width / 2,
    from.y + from.height / 2 - to.y - to.height / 2,
  ];
}
// The card touches down covered. Swap sides only while the edge faces the camera.
// Use only public stakes and completed tricks, never the hidden outcome.
function revealTime(completed) {
  const point = score.some(n => n + stake >= 12);
  if (stake === 12 || (point && completed >= 1)) return 1300;
  return completed >= 2 ? 1160 : 960;
}
function revealLastCard(el, origin, revealDuration) {
  const back = document.createElement("span");
  back.className = "reverse";
  back.style.zIndex = 20;
  el.append(back);
  el.classList.add("revealing");
  el.setAttribute("aria-hidden", "true");
  fly(el, origin, false, 0, 350);
  const finale = revealDuration > 960;
  const delay = finale ? Math.round(revealDuration * .56) : 510;
  const duration = revealDuration - delay;
  const zoom = finale ? (revealDuration >= 1250 ? 1.38 : 1.27) : 1.15;
  if (finale) {
    music?.hush();
    finishFX.revealBeat(delay + duration * .64);
    for (const sibling of el.parentElement.children) {
      if (sibling === el) continue;
      sibling.animate([{opacity:1},{opacity:.48,offset:.34},
        {opacity:.48,offset:.78},{opacity:1}], {duration:revealDuration});
    }
    if (!finishFX.light) {
      const halo = document.createElement("span");
      halo.className = "revealHalo";
      el.append(halo);
      halo.animate([{opacity:0,scale:.84},{opacity:1,scale:1.01,offset:.28},
        {opacity:0,scale:1.33}],{delay:delay+duration*.43,duration:duration*.57,
        fill:"both",easing:"ease-out"}).onfinish = () => halo.remove();
    }
  }
  const pose = (angle, lift, zoom) =>
    "perspective(560px) translateY(" + lift + "%) rotateY(" + angle + "deg) scale(" + zoom + ")";
  const flip = el.animate([
    { transform: pose(0, 0, 1), easing:"ease-in" },
    { transform: pose(-90, -11, zoom), offset:.42 },
    { transform: pose(90, -11, zoom), offset:.42, easing:"ease-out" },
    { transform: pose(-4, -4, finale ? 1.2 : 1.09), offset:.76 },
    { transform: pose(0, 0, 1) }
  ], {delay, duration, composite:"add"});
  back.animate([{opacity:1},{opacity:0}], {duration:1, delay:delay+duration*.42, fill:"both"});
  el.animate([
    {boxShadow:"0 1px 5px #001a26aa"},
    {boxShadow:"0 0 3cqw #ffd05bbb",offset:.41},
    {boxShadow:"0 0 6cqw #fff1a8",offset:.75},
    {boxShadow:"0 1px 5px #001a26aa"}
  ],{duration:revealDuration});
  setTimeout(() => {
    if (back.isConnected && !document.hidden) cue("flip");
  }, delay + 55);
  flip.onfinish = flip.oncancel = () => {
    back.remove();
    el.removeAttribute("aria-hidden");
    el.classList.remove("revealing");
  };
}
function fly(el, origin, flip, delay, duration) {
  if(quietMotion.matches && el.closest(".pile"))finishFX.flight(el,0,0,0,0);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const [x, y] = distance(el, origin);
  finishFX.flight(el,x,y,delay,duration);
  const start = origin.width / el.offsetWidth;
  const path = [
    { translate: x + "px " + y + "px", scale: start, opacity: delay ? 0 : 1 },
    {
      translate:
        x * 0.58 +
        (x >= 0 ? 1 : -1) * Math.min(root.clientWidth*.105, Math.abs(y) * 0.23) +
        "px " +
        (y * 0.58 - Math.min(52,Math.hypot(x,y)*.19)) +
        "px",
      scale: (start + 1) / 2 + 0.14,
      opacity: 1,
      offset: 0.38,
      easing: "cubic-bezier(.38,.1,.75,.85)",
    },
    { translate: "0px 1px", scale: 0.985, offset: 0.82, easing: "ease-out" },
    { translate: "0px -1px", scale: 1.008, offset: 0.93 },
    { translate: "0px 0px", scale: 1 },
  ];
  motion(el, path, duration, delay, "backwards", "linear");
  if (!flip)
    motion(
      el,
      [
        { rotate: "0deg" },
        { rotate: (x > 0 ? -10 : 10) + "deg", offset: 0.43 },
        {
          rotate:
            getComputedStyle(el).rotate === "none"
              ? "0deg"
              : getComputedStyle(el).rotate,
        },
      ],
      duration,
      delay,
      "backwards",
    );
  if (el.closest(".pile")) {
    el.classList.add("landing");
    if(!finishFX.light)
    motion(
      el,
      [
        { filter: "drop-shadow(0 2px 1px #001b3344)" },
        { filter: "drop-shadow(0 14px 6px #001b3399)", offset: 0.44 },
        { filter: "drop-shadow(0 1px 1px #001b3333)" },
      ],
      duration,
      0,
      "none",
    );
  }
  if (flip) {
    const back = document.createElement("span");
    back.className = "reverse";
    el.append(back);
    back.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 1,
      delay: delay + duration * 0.4,
      fill: "both",
    }).onfinish = () => back.remove();
    el.animate([{ rotate: "y 180deg" }, { rotate: "y 0deg" }], {
      delay,
      duration: duration * 0.8,
      fill: "backwards",
    });
  }
}

function cue(name, ms = 0) {
  if (sound && volumes.effects) cardSounds?.cue(name, ms / 1000);
}
function shuffleDeck(reveal) {
  const deck = document.createElement("div");
  deck.className = "shuffle";
  deck.setAttribute("aria-hidden", "true");
  deck.innerHTML = '<div class="card back"></div>'.repeat(12);
  root.append(deck);
  const bounds = deck.getBoundingClientRect();
  Array.from(deck.children).forEach((card, i) => {
    const side = i % 2 ? 1 : -1;
    const y = (11 - i) * 0.6;
    const fan = side * (53 + i * 1.1);
    const split =
      "translate(" +
      fan +
      "%," +
      y +
      "%) rotate(" +
      side * (9 + i * 0.7) +
      "deg)";
    const stacked = "translateY(" + y + "%)";
    card.animate(
      [
        { transform: stacked },
        { transform: split, offset: 0.23 },
        { transform: split, offset: 0.26 + i * 0.035 },
        {
          transform:
            "translate(" +
            side * 6 +
            "%," +
            y +
            "%) rotate(" +
            side * 3 +
            "deg)",
          offset: 0.45 + i * 0.035,
        },
        { transform: stacked },
      ],
      { duration: 540, fill: "forwards" },
    );
  });
  deck.animate(
    [
      { opacity: 1, scale: 1 },
      { opacity: 0, scale: 0.65 },
    ],
    { delay: reveal, duration: 150, fill: "forwards" },
  ).onfinish = () => deck.remove();
  return bounds;
}

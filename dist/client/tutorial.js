// A practice deal uses the regular table, turn order, raise and trick resolution.
let teaching = false,
  restoreMatch = null;
function replayTutorial() {
  // The practice deal replaces the live arrays, so keep the original objects and table together.
  if (guideFromPause && !teaching) {
    const state = [
      score,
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
      handNo,
    ];
    const nodes = [...root.childNodes];
    const continuation = pending || scheduled;
    restoreMatch = () => {
      [
        score,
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
        handNo,
      ] = state;
      root.replaceChildren(...nodes);
      const speaker = $(".score button:last-child");
      speaker.innerHTML = icon(sound ? "on" : "off");
      setMood(offer === null ? stake : raise());
      pending = continuation;
      resume();
    };
  }
  stopTip();
  clearTimeout(timer);
  scheduled = pending = null;
  cardSounds?.stop();
  source?.stop();
  start(true);
}
function practiceDeal() {
  const replay = document.createElement("button");
  replay.className = "bia-replay";
  replay.onclick = speakTip;
  replay.innerHTML =
    '<span class="bia-face" aria-hidden="true"></span><span class="bia-name">Bia <span aria-hidden="true">↻</span></span>';
  root.append(replay);
  vira = 9; // 6 of spades
  hands = [
    [4, 38, 15],
    [29, 39, 16],
    [26, 7, 20],
    [32, 14, 0],
  ];
  root.insertAdjacentHTML(
    "beforeend",
    '<aside class="coach" role="status" hidden></aside>',
  );
}
function skipButton() {
  return btn("Skip tutorial", "leavePractice()", "skip-practice");
}
function leavePractice() {
  if (!teaching) return;
  stopTip();
  clearTimeout(timer);
  scheduled = pending = null;
  source?.stop();
  cardSounds?.stop();
  localStorage.trucoTutorial = "done";
  teaching = false;
  if (restoreMatch) {
    const restore = restoreMatch;
    restoreMatch = null;
    restore();
  } else start();
}
function tutorialCard() {
  if (!tricks.length) return 38;
  return stake === 3 ? 15 : null;
}
function basics(page) {
  if (!teaching || tricks.length || modal.open) return;
  if (page === 3) return teachTurn();
  const [title, body, summary] = [
    [
      "You and Bia are partners",
      "Each player gets 3 cards. Everyone plays one card per trick. The strongest card wins the trick.",
      "Win 2 tricks to win the hand",
    ],
    [
      "Weakest to strongest",
      "Truco has its own order. The 3 comes after the Ace and 2, so it beats every other ordinary rank.",
      "Another 3 is a tie",
    ],
    [
      "Which cards are trump?",
      "The rank after the upcard is trump. After 6 comes 7, so every 7 beats every ordinary card this hand.",
      "New upcard each hand",
    ],
  ][page];
  display(
    summary,
    btn(
      page === 2 ? "Try it ›" : "Next ›",
      "basics(" + (page + 1) + ")",
      "gold basics-next",
    ),
  );
  const coach = $(".coach");
  const art = [
    '<div class="goal-strip"><span>You + Bia</span> → <span>12 points</span></div>',
    '<div class="order-strip">' +
      [...ranks].map((r) => "<b>" + r + "</b>").join("") +
      "</div>",
    '<div class="goal-strip"><span>6♠</span> → <span><em>7♦</em> 7♠ <em>7♥</em> 7♣</span></div>',
  ][page];
  coach.dataset.line = page + 5;
  coach.innerHTML =
    "<small>Basics · " +
    (page + 1) +
    " / 3</small><h3>" +
    title +
    "</h3>" +
    art +
    body;
  coach.hidden = false;
  $(".vira").classList.toggle("lit-upcard", page === 2);
  speakTip();
}
function teachTurn() {
  const target = tutorialCard();
  const step = !tricks.length ? 1 : target === null ? 2 : 3;
  const [title, why] = [
    [
      "Play the 3 of hearts",
      "The 3 beats every ordinary rank below it. Save your 7 of clubs, the strongest trump, for later.",
    ],
    [
      "Call Truco!",
      "You won a trick and still hold the best trump. Raise the stakes from 1 to 3.",
    ],
    [
      "Play the 7 of clubs",
      "The 6 makes all 7s trump. Clubs rank highest, so the 7 of clubs wins!",
    ],
  ][step - 1];
  display(
    step === 2 ? "Tap Truco to raise" : "Tap the highlighted card",
    step === 2 ? btn("TRUCO!", "ask(0)", "gold guided-raise wager bet3") : "",
  );
  const coach = $(".coach");
  coach.innerHTML = `<small>Practice hand &nbsp; · &nbsp; ${step} / 3</small><h3>${title}</h3>${why}`;
  coach.hidden = false;
  $(".vira").classList.toggle("lit-upcard", step === 3);
  for (const [i, button] of [...$(".hand").children].entries()) {
    const selected = hands[0][i] === target;
    button.disabled = !selected;
    button.classList.toggle("guided-card", selected);
    if (selected) button.setAttribute("aria-describedby", "practice-tip");
  }
  coach.id = "practice-tip";
  coach.dataset.line = step === 1 ? 8 : step;
  speakTip();
  wait = true;
}
function practiceWon() {
  localStorage.trucoTutorial = "done";
  resultReactions(0, 2200);

  display(
    "First team to 12 wins",
    btn(
      restoreMatch ? "Resume match" : "Start match",
      "leavePractice()",
      restoreMatch ? "gold resumeGame" : "gold",
    ),
  );
  const coach = $(".coach");
  coach.innerHTML =
    "<small>Practice complete</small><h3>You earned 3 points!</h3>You and Bia won two tricks. " +
    (restoreMatch
      ? "Your match is ready right where you left it."
      : "Your real match starts at 0–0.");
  coach.hidden = false;
  coach.dataset.line = 4;
  speakTip();
}

// Keep narration separate from the randomized match banter.
const tips = {};
let tipVersion = 0,
  tipNode;
function prepareTips() {
  for (let n = 1; n <= 8; n++) {
    const key = takeKey("bia-" + n);
    tips[key] ??= fetch("audio/" + key + ".mp3")
      .then((r) => r.arrayBuffer())
      .then((bytes) => ctx.decodeAudioData(bytes))
      .catch(() => {
        tips[key] = null;
        return null;
      });
  }
}
function updateTipButton() {
  const button = $(".bia-replay");
  if (!button) return;
  button.disabled = !sound || !volumes.voices;
  button.setAttribute(
    "aria-label",
    button.disabled ? "Bia’s voice is muted" : "Replay Bia’s tip",
  );
}
function stopTip() {
  tipVersion++;

  tipNode?.stop();
  tipNode = null;
  const button = $(".bia-replay");
  if (!button) return;
  button.classList.remove("talking");
}
async function speakTip() {
  const coach = $(".coach");
  if (!teaching || !coach || coach.hidden || modal.open) return;
  stopTip();
  updateTipButton();
  if (!sound || !volumes.voices || !ctx) return;
  const version = tipVersion;
  const line = Number(coach.dataset.line);
  prepareTips();
  const buffer = await tips[takeKey("bia-" + line)];
  if (
    !buffer ||
    version !== tipVersion ||
    coach.hidden ||
    modal.open ||
    !coach.isConnected
  )
    return;
  const button = $(".bia-replay");
  const { playing } = playSpeech(buffer);
  tipNode = playing;
  button.classList.add("talking");
  playing.addEventListener("ended", () => {
    if (playing === tipNode) {
      tipNode = null;
      stopTip();
    }
  });
}

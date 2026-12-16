let guideFromPause = false,
  guideStep = 0;
function howToPlay(paused = false) {
  guideFromPause = paused;
  showLesson(0);
}
function closeGuide() {
  if (guideFromPause) pauseGame();
  else resume();
}
function pickExample(button, correct) {
  const box = button.closest(".lesson-art");
  box
    .querySelectorAll("button")
    .forEach((b) => b.classList.remove("picked", "retry"));
  button.classList.add(correct ? "picked" : "retry");
  box.querySelector("output").textContent =
    guideStep === 1
      ? correct
        ? "Yes! A 3 beats every other ordinary card."
        : "Try again. Look to the right of the scale."
      : correct
        ? "Yes! The 7 is trump, so it beats the 3."
        : "Look for the rank just above 6. Try the 7.";
  cue(correct ? "play" : "flip");
}
function showLesson(step) {
  guideStep = step;
  const player = (n) => `<span><i class="student s${n}"></i>${names[n]}</span>`;
  const practice = (options, answer) =>
    `<div class="practice">${options.map((c) => btn(card(c), `pickExample(this,${c === answer})`, "choice", ranks[c >> 2] + " of " + ["diamonds", "spades", "hearts", "clubs"][c % 4])).join("")}</div><output aria-live="polite">Tap the strongest card</output>`;
  const lessons = [
    [
      "First to 12 points",
      "You and Bia share a score. Beat Caio and Lia by reaching 12 points first.",
      `<div class="teams"><div><b>Your team</b><section>${player(0)}${player(2)}</section></div><em>VS</em><div><b>Rivals</b><section>${player(1)}${player(3)}</section></div></div><div class="target">${icon("cup")}12 points</div>`,
      "Everyone gets 3 cards at the start of each hand.",
    ],
    [
      "Play a card",
      "Tap one card on your turn. Once everyone plays, the strongest card wins the trick.",
      `<small>Low → High</small><div class="rankline">${[...ranks].map((r) => "<b>" + r + "</b>").join("")}</div>${practice([29, 38, 7], 38)}`,
      "The winner leads the next trick. This example has no trumps.",
    ],
    [
      "Find the trump",
      "Look at the face-up card. The next rank becomes trump and beats all ordinary cards.",
      `<div class="trump-example">${card(9)}<span>Upcard 6 &nbsp; → &nbsp; Trump 7</span></div>${practice([39, 30, 13], 13)}`,
      "After 3 comes 4. Among trumps, clubs beat hearts, then spades, then diamonds.<div class='suitorder'>♣ &gt; ♥ &gt; ♠ &gt; ♦</div>",
    ],
    [
      "Win the hand",
      "Win two tricks to take the hand. Most hands start at 1 point.",
      `<small>Example hand</small><div class="tricks"><span>1st<b>Us</b></span><span>2nd<b>Them</b></span><span>3rd<b>Us</b></span></div><div class="target">${icon("cup")} Your team +1</div>`,
      "Equal top cards on opposite teams tie. If any trick ties, the first team to win a trick takes the hand. Three ties score nothing.",
    ],
    [
      "Call Truco!",
      "Before you play, tap Truco to raise the hand from 1 point to 3. Your rivals choose how to respond.",
      `<div class="ladder"><span>1</span>→<span>3</span>→<span>6</span>→<span>9</span>→<span>12</span></div><div class="responses"><b>Accept</b>Play for 3 points<b>Fold</b>Give you 1 point<b>Raise</b>Ask you to play for 6</div>`,
      "Teams take turns raising. If you fold, the other team gets the previous stake.",
    ],
    [
      "Match point",
      "At 11 points, check Bia’s cards. Play for 3 points or give your rivals 1 point.",
      `<div class="matchscore">11 &nbsp; – &nbsp; 8</div><div class="decision"><span>Play<b>For 3 points</b></span><span>Fold<b>Give up 1</b></span></div><div class="covered"><b>11–11</b>${'<div class="card back"></div>'.repeat(3)}</div>`,
      "No raises at 11. At 11–11, pick cards without seeing them. The next point wins.",
    ],
  ];
  const [title, body, art, tip] = lessons[step];
  const last = step === lessons.length - 1;
  popup(
    "How to play",
    `<div class="guide"><button class="dismiss" aria-label="Close guide" onclick="closeGuide()">×</button>
 <div class="progress" aria-label="Step ${step + 1} of ${lessons.length}">${lessons.map((_, i) => `<i class="${i <= step ? "lit" : ""}"></i>`).join("")}</div>
 <article aria-live="polite"><h3>${title}</h3><div>${body}</div><div class="lesson-art">${art}</div><div class="hint">${tip}</div></article>
 <button class="replay-tutorial" onclick="replayTutorial()"><svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>Replay tutorial</button>
 <div class="lesson-buttons">${btn(step ? "Back" : "Close", step ? "showLesson(" + (step - 1) + ")" : "closeGuide()")}${btn(last ? (guideFromPause ? "Resume" : "Play now") : "Next  ›", last ? (guideFromPause ? "resume()" : "start()") : "showLesson(" + (step + 1) + ")", "gold")}</div></div>`,
  );
  modal.scrollTop = 0;
}

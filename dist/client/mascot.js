let idleTrick;
function welcomePose(button, delay = 0) {
  clearTimeout(button.waveTimer);
  button.waveTimer = setTimeout(() => {
    if (!button.isConnected || modal.open) {
      button.classList.remove("waving");
      return;
    }
    button.classList.add("waving");
    button.waveTimer = setTimeout(
      () => button.classList.remove("waving"),
      1550,
    );
  }, delay);
}
// One intact illustration per gesture. Card flights and body motion carry the action.
const gestures = {
  encore: [8, 980],
  play: [2, 480],
  call: [4, 1150],
  cheer: [7, 970],
  miss: [3, 920],
  draw: [0, 650],
  toss: [2, 920],
  surprise: [2, 1010],
  giggle: [5, 580],
  wink: [5, 230],
  victory: [8, 0],
};
function pose(el, n) {
  el.dataset.pose = n;
  el.style.backgroundPosition =
    (n % 3) * 50 + "% " + Math.floor(n / 3) * 50 + "%";
}
function seatReaction(key, label = "You") {
  const seat = $(".your-seat");
  if (!seat) return;
  clearTimeout(seat.reset);
  seat.dataset.reaction = key;
  if (key === "cheer") finishFX.sparkle(seat);
  const badge = seat.querySelector("b");
  badge.textContent = label;
  sequence(seat.querySelector("span"), key);
  const duration = gestures[key][1];
  seat.reset = setTimeout(() => {
    delete seat.dataset.reaction;
    badge.textContent = "You";
  }, duration);
}
function sequence(el, key) {
  clearTimeout(el.sequence);
  const [frame, duration] = gestures[key];
  pose(el, quietMotion.matches && key === "surprise" ? 5 : frame);
  if (duration) el.sequence = setTimeout(() => pose(el, 0), duration);
}
function scheduleTrick(button, delay) {
  clearTimeout(idleTrick);
  if (quietMotion.matches) return;
  idleTrick = setTimeout(() => {
    if (!button.isConnected) return;
    if (document.hidden || modal.open) return scheduleTrick(button, 2000);
    const beat=button.idles++%5;
    if(beat===2){
      const fan=button.querySelector(".fan-cards")
      fan.animate([{rotate:"0deg"},{rotate:"-8deg",translate:"0 -4%"},{rotate:"0deg"}],{duration:970,easing:"ease-in-out"})
      for(const [i,c] of [...fan.children].entries())c.animate([{translate:"0 0"},{translate:"0 -10%"},{translate:"0 0"}],{duration:460,delay:i*140})
      scheduleTrick(button,5200)
    }else if(beat===4){welcomePose(button);scheduleTrick(button,6200)}
    else perform(button,beat===1?"giggle":beat===3?"wink":"toss");
  }, delay);
}
let greetingPending = true;
let speechRequest = 0;
async function mascotLine(line, sprite, story) {
  const request = ++speechRequest;
  if (!sound || !volumes.voices || !ctx) return;
  await Promise.all([
    ...(story === undefined ? rezoTakes[line] : [storyId(story)]).map(loadTake),
  ]);
  if (
    request !== speechRequest ||
    !sprite.isConnected ||
    document.hidden ||
    (line === 10 ? !modal.open : modal.open)
  )
    return;
  voice(line, 0, story);
}
function greet(button) {
  if (!greetingPending || !sound || !volumes.voices) return;
  unlock();
  function ready() {
    if (!button.isConnected || !greetingPending) return cleanup();
    if (ctx.state !== "running" || document.hidden || modal.open) return;
    greetingPending = false;
    cleanup();
    mascotLine(
      8,
      button,
      profile.last === null
        ? undefined
        : !profile.last
          ? 2
          : Number(localStorage.streak) > 1
            ? 1
            : 0,
    );
  }
  function cleanup() {
    ctx.removeEventListener("statechange", ready);
    document.removeEventListener("visibilitychange", ready);
  }
  ctx.addEventListener("statechange", ready);
  document.addEventListener("visibilitychange", ready);
  ready();
}
function mountMascot() {
  root.insertAdjacentHTML(
    "afterbegin",
    `
 <button class="mascot waving" aria-label="Play with Rezonasaur">
 <span class="dino"></span><span class="hello" aria-hidden="true"><i class="wave-body"><b class="wave-art"></b></i><i class="wave-arm"><b class="wave-art"></b></i></span>
 <span class="fan-cards" aria-hidden="true">${[0, 1, 2].map((i) => '<i style="--angle:' + (i * 19 - 10) + 'deg"></i>').join("")}</span>
 <span class="paw"></span><span class="hello grip" aria-hidden="true"><i><b class="wave-art"></b></i></span></button>
 <div class="logo-front"></div><div class="glint"></div><div class="sunlit"></div>`,
  );
  const button = $(".mascot");
  button.idles = 0;
  button.taps = 0;
  button.onclick = () => {
    const tricks =
      level() >= 2 ? ["surprise", "giggle", "encore"] : ["surprise", "giggle"];
    perform(button, tricks[button.taps++ % tricks.length], true);
  };
  welcomePose(button);
  scheduleTrick(button, 3400);
  if (document.readyState === "complete") greet(button);
  else
    window.addEventListener(
      "load",
      () => {
        if (button.isConnected) greet(button);
      },
      { once: true },
    );
}
function perform(button, key, tapped = false) {
  clearTimeout(button.waveTimer);
  button.classList.remove("waving");
  const sprite = button.querySelector(".dino");
  const fan = button.querySelector(".fan-cards");
  for (const a of fan.getAnimations({ subtree: true }))
    if (a instanceof Animation && !(a instanceof CSSAnimation)) a.cancel();
  for (const a of sprite.getAnimations())
    if (!(a instanceof CSSAnimation)) a.cancel();
  button.querySelectorAll(".splash").forEach((e) => e.remove());
  sequence(sprite, key);
  if (tapped) {
    greetingPending = false;
    cue(key === "giggle" ? "won" : "flip");
    mascotLine(9, button);
  }
  if (!quietMotion.matches) {
    const flying = key === "toss" || key === "surprise";
    const duration = key === "surprise" ? 1030 : 920;
    if (flying) {
      for (const [i, el] of [...fan.children].entries()) {
        const frames = [];
        for (let j = 0; j <= 24; j++) {
          const t = j / 24,
            arc = 4 * t * (1 - t);
          const x = arc * ((i - 1) * 9 - 9) - Math.sin(t * 2 * Math.PI) * 3;
          const y =
            2.4 * Math.sin(t * Math.PI * 2) * (1 - arc) -
            (9.5 + i * 1.25) * arc;
          frames.push({
            translate: x + "cqw " + y + "cqh",
            transformOrigin: "50% " + (95 - 45 * Math.min(1, arc * 2.6)) + "%",
            rotate: i * 19 - 10 + t * 360 * (i === 2 ? -1 : 1) + "deg",
            scale: 1 - 0.21 * arc,
          });
        }
        el.animate(frames, { duration, delay: i * 23 });
      }
    } else {
      fan.animate(
        [
          { transform: "none" },
          { transform: "rotate(13deg) translateY(8%)" },
          { transform: "rotate(-9deg)" },
          { transform: "none" },
        ],
        { duration: 480 },
      );
    }
    if (tapped) {
      sprite.animate(
        [
          { translate: "0 0" },
          { translate: "0 3%" },
          { translate: "0 -5%" },
          { translate: "0 0" },
        ],
        { duration: 465 },
      );
      burst(button, 8);
    }
  }
  scheduleTrick(button, key === "wink" ? 3400 : 5400);
}
function burst(parent, count) {
  if (quietMotion.matches) return;
  for (let i = 0; i < count; i++) {
    const s = document.createElement("i");
    s.className = "splash";
    s.textContent = ["✦", "♥", "★", "♣"][i % 4];
    parent.append(s);
    const a = (2 * Math.PI * i) / count;
    const r = parent.matches(".mascot") ? 37 : 21;
    s.animate(
      [
        { opacity: 0, scale: 0.25 },
        { opacity: 1, offset: 0.2 },
        {
          translate: r * Math.cos(a) + "cqw " + r * 0.72 * Math.sin(a) + "cqw",
          rotate: (i % 2 ? 42 : -42) + "deg",
          opacity: 0,
          scale: 1.3,
        },
      ],
      { duration: 720 + i * 16, delay: 15 * i, easing: "ease-out" },
    ).onfinish = () => s.remove();
  }
}
function champion() {
  const champ = $(".champ");
  sequence(champ, "victory");
  mascotLine(10, champ, { 3: 7, 4: 8, 5: 9 }[run?.best]);
  if (quietMotion.matches) return;
  champ.animate(
    [
      { translate: "0 0" },
      { translate: "0 -7%" },
      { translate: "0 0" },
      { translate: "0 -3%" },
      { translate: "0 0" },
    ],
    { duration: 980, iterations: 1, easing: "ease-in-out" },
  );
  burst(champ, 16);
}

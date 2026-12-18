// Presentation only. No turn timers or game-state writes.
const finishFX = (() => {
  const light = !!(
    (navigator.deviceMemory && navigator.deviceMemory <= 3) ||
    navigator.hardwareConcurrency <= 4 ||
    navigator.connection?.saveData
  );
  document.documentElement.classList.toggle("lite", light);
  const canMove = () => !quietMotion.matches && !document.hidden;
  const audio = new Map(),
    running = new Set();
  let bed, bedVolume;
  function audioStart() {
    if (!ctx || !sound) return;
    for (const key of ["felt", "stands", "shore"]) {
      if (audio.has(key)) continue;
      audio.set(key, null);
      fetch(key + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((buffer) => {
          audio.set(key, buffer);
          if (key === "shore") {
            bed = ctx.createBufferSource();
            bed.buffer = buffer;
            bed.loop = true;
            bedVolume = ctx.createGain();
            bedVolume.gain.value = 0;
            bed.connect(bedVolume).connect(channels.effects);
            bed.start();
            mix();
          }
        })
        .catch(() => audio.delete(key));
    }
  }
  function mix() {
    if (!sound || document.hidden) for (const node of running) node.stop();
    if (bedVolume)
      bedVolume.gain.setTargetAtTime(
        !sound || document.hidden ? 0 : scene === "menu" ? 0.048 : 0.012,
        ctx.currentTime,
        sound && !document.hidden ? 0.45 : 0.012,
      );
  }
  document.addEventListener("visibilitychange", mix);
  function soundAt(key, level, after = 0, rate = 1) {
    if (
      !audio.get(key) ||
      !sound ||
      !volumes.effects ||
      document.hidden ||
      running.size >= 7
    )
      return;
    const node = ctx.createBufferSource(),
      levelBus = ctx.createGain();
    node.buffer = audio.get(key);
    node.playbackRate.value = rate;
    levelBus.gain.value = level;
    node.connect(levelBus).connect(channels.effects);
    running.add(node);
    node.onended = () => running.delete(node);
    node.start(ctx.currentTime + after);
  }
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest("button");
      if (b && !b.disabled && !b.closest(".swapInvite,.leavePrompt")) {
        if (b.matches(".positive,.rematchAction")) {
          soundAt("felt", 0.19, 0, 1.18);
          soundAt("felt", 0.16, 0.075, 1.78);
          return;
        }
        if (b.matches(".danger:not(.exitTable)")) {
          soundAt("felt", 0.28, 0, 0.72);
          return;
        }
        if (b.matches(".wager")) {
          soundAt("felt", 0.23, 0, 0.96);
          return;
        }
      }
      if (
        !b ||
        b.closest(".circle,.hand,.swapInvite,.actions,.clubtools .choices") ||
        b.matches(".exitTable,.inviteFriends,.reactbtn")
      )
        return;
      if (b.matches(".friends, .passport")) {
        const friends = b.matches(".friends");
        soundAt("felt", 0.17, 0, friends ? 1.05 : 1.5);
        soundAt("felt", 0.105, 0.074, friends ? 1.48 : 1.96);
        return;
      }
      soundAt("felt", 0.12, 0, b.classList.contains("gold") ? 1.67 : 1.3);
    },
    true,
  );
  document.addEventListener("pointerdown", (event) => {
    const button = event.target.closest(
      ".play,.friends,.passport,footer button",
    );
    if (!button || !event.isPrimary || !canMove() || light) return;
    const bounds = button.getBoundingClientRect();
    const pulse = document.createElement("i");
    pulse.className = "menuPulse";
    pulse.style.background =
      "radial-gradient(circle at " +
      (event.clientX - bounds.left) +
      "px " +
      (event.clientY - bounds.top) +
      "px,#fff9,transparent 38%)";
    button.append(pulse);
    pulse.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 340,
      easing: "ease-out",
    }).onfinish = () => pulse.remove();
  });
  function hapticButton() {
    if (!navigator.vibrate) return "";
    return btn(
      tr("Vibration", "振动", "Vibração") +
        " · " +
        (localStorage.trucoBuzz === "off"
          ? tr("Off", "关", "Desativada")
          : tr("On", "开", "Ativada")),
      "finishFX.vibration(this)",
      "buzzOption",
    );
  }
  function vibration(b) {
    localStorage.trucoBuzz = localStorage.trucoBuzz === "off" ? "on" : "off";
    b.outerHTML = hapticButton();
    buzz(12);
  }
  function scenery(container) {
    if (light || !canMove()) return;
    container.insertAdjacentHTML(
      "afterbegin",
      '<div class="coast" aria-hidden="true"><i></i><i></i><span></span><span></span><span></span></div>',
    );
  }
  function flight(el, x, y, delay, duration) {
    const pile = el.closest(".pile");
    if (pile)
      soundAt(
        "felt",
        0.29,
        (delay + 0.81 * duration) / 1000,
        0.94 + Math.random() * 0.12,
      );
    if (!canMove() || light) return;
    const lift = Math.min(12, Math.hypot(x, y) * 0.05);
    const bend =
      "perspective(540px) rotateX(" +
      lift +
      "deg) skewX(" +
      (x > 0 ? -2 : 2) +
      "deg)";
    el.animate(
      [
        { transform: "none" },
        { transform: bend, offset: 0.42 },
        { transform: "perspective(540px) rotateX(-3deg)", offset: 0.76 },
        { transform: "none" },
      ],
      { delay, duration, composite: "add" },
    );
    if (!pile) return;
    const ring = document.createElement("span");
    ring.className = "feltRing";
    el.append(ring);
    ring.animate(
      [
        { opacity: 0.7, scale: 0.97 },
        { opacity: 0, scale: 1.17 },
      ],
      {
        delay: delay + 0.8 * duration,
        duration: 245,
        easing: "ease-out",
        fill: "both",
      },
    ).onfinish = () => ring.remove();
  }
  function showdown(tier, el) {
    soundAt(
      "stands",
      [0.037, 0.058, 0.086, 0.12][tier],
      0.29,
      1.15 - tier * 0.055,
    );
    if (!canMove()) return;
    const table = $(".table");
    table.style.setProperty(
      "--flare",
      ["#ff922d", "#ff572f", "#ff3156", "#bc78ff"][tier],
    );
    const wash = document.createElement("i");
    wash.className = "flare";
    table.append(wash);
    wash.animate(
      [
        { opacity: 0 },
        { opacity: 0.24 + 0.12 * tier, offset: 0.18 },
        { opacity: 0 },
      ],
      { duration: 850 + 100 * tier },
    ).onfinish = () => wash.remove();
    if (light) return;
    const card = el.querySelector(".shouter");
    card?.animate(
      [
        { scale: 0.79 },
        { scale: 1.07 + tier * 0.025, offset: 0.31 },
        { scale: 1 },
      ],
      { duration: 530, easing: "ease-out" },
    );
    const pile = $(".pile");
    pile.animate(
      [
        { scale: 1 },
        { scale: 1.025 + 0.016 * tier, offset: 0.32 },
        { scale: 1 },
      ],
      { duration: 870 },
    );
  }
  // Emit from the rim, never the rank corners or the nameplate.
  function sparkle(host, card = false) {
    if (!host || !canMove() || (card && host.classList.contains("win"))) return;
    host.querySelector(":scope > .winDust")?.remove();
    const layer = document.createElement("em");
    layer.className = "winDust";
    layer.setAttribute("aria-hidden", "true");
    host.append(layer);
    const anchors = card
      ? [[95,4, .65,-.8, 5.6,0],[5,91,-.72,.68,3.9,88],
         [55,0,.1,-1,2.8,150],[101,37,1,-.26,2.5,205],
         [1,59,-1,.1,2.1,38],[41,100,-.26,1,2,115]]
      : [[78,9,.6,-.8,4.2,55],[12,19,-.45,-.9,3,142],[98,40,1,-.4,2.2,210]];
    const end = card ? 650 : 740;
    for(const [x,y,dx,dy,size,delay] of anchors.slice(0,light ? 2 : anchors.length)){
      const count = light ? 1 : size >= 3 ? 4 : 2;
      for(let i=0;i<count;i++){
        const star = document.createElement("em");
        const width = i ? .54 + .17*i : size;
        star.className = i ? "goldDust" : "goldStar";
        star.style.cssText = "left:"+x+"%;top:"+y+"%;width:"+width+"cqw";
        layer.append(star);
        const spread = [0,-.68,.66,.12][i];
        const reach = i ? 3.3+i*1.05 : 2.35;
        const tx=(dx-dy*spread)*reach, ty=(dy+dx*spread)*reach;
        const pose=(d,s,r,opacity)=>({
          transform:"translate(-50%,-50%) translate("+tx*d+"cqw,"+ty*d+"cqw) rotate("+r+"deg) scale("+s+")",
          opacity
        });
        const lag=delay+i*18;
        star.animate([
          pose(0,.08,-27,0),
          {...pose(.32,1,0,1),offset:.22},
          {...pose(.69,i?.82:.63,13,.94),offset:.56},
          pose(1,0,32,0)
        ],{delay:lag,duration:Math.min(end-lag,i?365:545),fill:"both"});
      }
    }
    setTimeout(()=>layer.remove(),end);
  }
  function highlightCard(el, celebrate) {
    if (!el) return;
    if (celebrate) sparkle(el,true);
    el.classList.add("win");
  }
  function tension() {
    if (!canMove()) return;
    const hero = $(".your-seat");
    if (hero)
      hero.animate(
        [
          { translate: "0 0" },
          { translate: "0 -5%", rotate: "-4deg" },
          { translate: "0 0" },
        ],
        { duration: 820, easing: "ease-in-out" },
      );
  }
  function lobby(prev, s) {
    const primary =
      modal.querySelector(".startroom, .readytoggle.positive") ||
      (!s.ready[s.me] || s.me === s.host
        ? modal.querySelector(".inviteFriends")
        : null);
    primary?.classList.add("priority");
    if (!prev || prev.phase !== "lobby") return;
    const couldStart = prev.me === prev.host && prev.players.filter(Boolean).length > 1 &&
      prev.players.every((name,i) => !name || (prev.ready[i] && prev.presence[i] === "online"));
    if (primary?.matches(".startroom") && !s.swap && canMove() && !couldStart) {
      primary.animate(
        [
          { scale: 0.96 },
          { scale: 1.025, filter: "brightness(1.25)" },
          { scale: 1 },
        ],
        { duration: 380 },
      );
    }
    const shifted =
      prev.me !== s.me ||
      (prev.swap &&
        !s.swap &&
        s.players[prev.swap.to] === prev.players[prev.swap.from]);
    const ready = s.ready.some((r, i) => r && !prev.ready[i]);
    if (shifted) cue("flip");
    else if (ready) soundAt("felt", 0.25, 0, 1.85);
    if (!canMove()) return;
    for (const seat of modal.querySelectorAll(".seatcard")) {
      const i = +seat.dataset.seat;
      if (s.ready[i] && !prev.ready[i])
        seat
          .querySelector(".voted")
          ?.animate(
            [{ scale: 0.1 }, { scale: 1.36, offset: 0.6 }, { scale: 1 }],
            { duration: 360 },
          );
      if (!shifted || !s.players[i]) continue;
      const from = i === s.me ? prev.me : prev.players.indexOf(s.players[i]);
      const other = modal.querySelector('[data-seat="' + from + '"]');
      if (!other || from === i) continue;
      const delta =
        other.getBoundingClientRect().left - seat.getBoundingClientRect().left;
      seat.animate(
        [
          { translate: delta + "px 0" },
          {
            translate: delta * 0.45 + "px " + (delta > 0 ? -9 : 9) + "px",
            offset: 0.46,
          },
          { translate: "0 0" },
        ],
        { duration: 400, easing: "ease-in-out" },
      );
    }
  }
  function count(el, ms) {
    if (ms < 1300 || !canMove()) return;
    const box = document.createElement("aside");
    box.className = "countIn";
    const span = Math.min(ms - 160, 2440) / 3;
    for (let i = 0; i < 3; i++) {
      const n = document.createElement("b");
      n.textContent = 3 - i;
      box.append(n);
      n.animate(
        [
          { opacity: 0, scale: 0.65 },
          { opacity: 1, scale: 1.1, offset: 0.23 },
          { opacity: 1, scale: 1, offset: 0.73 },
          { opacity: 0, scale: 0.94 },
        ],
        { duration: span, delay: i * span, fill: "both" },
      );
      soundAt("felt", 0.24, (i * span) / 1000, 1.15 + 0.27 * i);
    }
    el.append(box);
  }
  let won = [],
    finalTrick = null,
    history = [],
    hand = [];
  function newHand() {
    finalTrick = null;
    hand = [];
  }
  function reset() {
    won = [0, 0, 0, 0];
    history = [];
    newHand();
  }
  function remember(cards, winner) {
    if (!winner) return;
    won[winner.p]++;
    finalTrick = { cards: cards.slice(), winner };
    hand.push(finalTrick);
  }
  function tally(s) {
    if (!s.last || history.some((h) => h.n === s.number)) return;
    const w = s.last.team;
    if (w < 0 || (!s.ffa && w === 2)) return;
    history.push({ n: s.number, w, points: s.stake, fold: s.fold });
  }
  function comeback(s) {
    const mine=s ? (s.ffa?s.me:s.me%2):0;
    const totals=(s?.score||score).slice();
    for(const h of history.slice().reverse()){
      totals[h.w]-=h.points;
      if(Math.max(...totals)-totals[mine]>=6)return true;
    }
    return false;
  }
  function recap(s,pic) {
    const h = s?.highlights;
    const people = h?.lineup || names;
    const tied =
      h?.mvps ||
      won.flatMap((v, i) => (v && v === Math.max(...won) ? [i] : []));
    const picked = h ? h.card : finalTrick?.winner;
    const fold = s ? s.last.reason === "fold" : history.at(-1)?.fold;
    const frames =
      fold || !picked
        ? []
        : hand.find((t) =>
            t.cards.some((x) => x.c === picked.c && x.p === picked.p),
          )?.cards || [picked];
    const winner = s ? s.last.team : score[0] >= 12 ? 0 : 1;
    const current = s ? s.score : score;
    const gains = history.filter((h) => h.w === winner);
    const prior = current[winner] - (gains.at(-1)?.points || stake);
    const total = current[winner];
    const mvp = tied
      .map((i) => (i === (s?.me ?? 0) ? tr("You", "你", "Você") : people[i]))
      .join(" · ");
    const count = Math.max(...(h?.wins || won));
    const headline = mvp
      ? "★ " +
        tr("MVP", "最佳", "MVP") +
        " · " +
        mvp +
        (count ? " × " + count : "")
      : tr("Final hand", "最后一局", "Mão final");
    const actor=picked && (picked.p===(s?.me??0)?tr("You","你","Você"):people[picked.p]);
    const note = fold
      ? tr("Won by fold", "对手弃牌", "Vitória por fuga")
      : tr("Last trick", "决胜回放", "Rodada decisiva");
    return (
      '<section class="spotlight"><div>' +
      (tied.length?'<div class="mvpPic">'+pic(tied[0])+'</div>':"")+
      '<strong>' +
      headline +
      "</strong><span>" +
      Math.max(0, prior) +
      " + " +
      (total - prior) +
      " = <b>" +
      total +
      "</b></span>" +
      (frames.length?'<div class="miniPlay">'+card(picked.c)+'</div>':"")+
      "</div>" +
      (frames.length
        ? '<details ontoggle="finishFX.replay(this)"><summary>▶ ' +
          (frames.length>1 ? tr("Watch final trick", "回放决胜墩", "Rever rodada final") :
          tr("Winning card","获胜牌","Carta vencedora")) +
          '</summary><div class="playCaption">'+
          tr("Winning play","制胜一击","Jogada vencedora")+" · "+actor+" · "+
          ranks[picked.c >> 2] +
          suits[picked.c % 4] +
          '</div><div class="recards">' +
          frames
            .map(
              (x) =>
                '<div class="' +
                (x.c === picked.c ? "acePlay" : "") +
                '">' +
                card(x.c) +
                "<small>" +
                people[x.p] +
                "</small></div>",
            )
            .join("") +
          "</div></details>"
        : s?.highlights?.final ? "" : "<small>" + note + "</small>") +
      "</section>"
    );
  }
  function replay(el) {
    if (!el.open) return;
    el.scrollIntoView({ block: "nearest" });
    if (!canMove()) return;
    const frames = el.querySelectorAll(".recards>div");
    frames.forEach((card, i) => {
      card.animate(
        [
          { opacity: 0, translate: "0 20%", rotate: "-9deg" },
          { opacity: 1, translate: "0 0", rotate: "0deg" },
        ],
        { duration: 270, delay: i * 220, fill: "backwards" },
      );
      soundAt("felt", 0.22, i * 0.22, 1 + i * 0.1);
    });
  }
  function victory() {
    soundAt("stands", 0.15, 0.1);
    modal.querySelector("h2")?.classList.add("winnerTitle");
    if (!canMove()) return;
    const node = modal.querySelector(".spotlight");
    if (!node) return;
    for (let i = 0; i < (light ? 5 : 13); i++) {
      const star = document.createElement("i");
      star.textContent = "✦";
      star.setAttribute("aria-hidden", "true");
      node.append(star);
      star.animate(
        [
          { opacity: 0, translate: "0 0" },
          { opacity: 1, offset: 0.22 },
          {
            opacity: 0,
            translate:
              (i % 2 ? -1 : 1) * (8 + ((i * 7) % 23)) +
              "cqw -" +
              (12 + (i % 6) * 3) +
              "cqw",
            rotate: "130deg",
          },
        ],
        { duration: 980, delay: i * 50, fill: "both" },
      ).onfinish = () => star.remove();
    }
  }
  return {
    audioStart,
    mix,
    flight,
    sparkle,
    highlightCard,
    revealBeat(impactMs) {
      soundAt("felt", .35, .34, .66);
      soundAt("felt", .22, .49, .85);
      soundAt("stands", .12, impactMs / 1000, 1.12);
    },
    scenery,
    showdown,
    tension,
    lobby,
    count,
    reset,
    newHand,
    remember,
    tally,
    comeback,
    recap,
    replay,
    victory,
    hapticButton,
    vibration,
    light,
  };
})();

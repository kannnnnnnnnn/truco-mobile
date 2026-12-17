// A room is viewed from the local seat. Only public cards and this hand are sent.
const online = (() => {
  const text = (s) => s.split("|")[{ en: 0, zh: 1, pt: 2 }[lang]],
    action = (label, op, style = "secondary") =>
      btn(text(label), "online.send('" + op + "')", style);
  const lobbyIcon = (path) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
    path +
    "</svg>";
  const leaveButton = () =>
    btn(
      lobbyIcon('<path d="M10 3H4v18h6M9 12h12m-5-5 5 5-5 5"/>') +
        text("Leave Table|离开牌桌|Sair da mesa"),
      "online.tableAction(this,false)",
      "danger exitTable",
    );
  const inviteButton = () =>
    btn(
      lobbyIcon(
        '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M20 7v7m-3.5-3.5h7"/>',
      ) +
        "<span>" +
        text("Invite Friends|邀请好友|Convidar amigos") +
        "</span>",
      "online.tableAction(this,true)",
      "inviteFriends",
    );
  function tableAction(button, invite) {
    button.classList.add("pressed");
    setTimeout(() => button.classList.remove("pressed"), 430);
    if (invite) {
      swapSound(true, [523.25, 659.25, 783.99]);
      return navigator.share ? share() : copy();
    }
    leave();
  }
  let state = null,
    clock,
    retryAt = 0,
    poll,
    code = "",
    busy = false,
    generation = 0,
    copiedTimer,
    notice = "",
    key = "",
    nickname = "",
    seat = 1;
  const label = (i, s = state) =>
    s.players[i] ||
    ["Rio", "Caio", "Bia", "Lia"][i] + " · " + text("Bot|电脑|Robô");
  const local = (i) => (i + 4 - state.me) % 4;
  const pair = (i) => (i === 2 ? 2 : (i + state.me) % 2);
  function menu(invite = "") {
    if (state) return;
    source?.stop();
    let saved = localStorage.trucoRoom || "";
    popup(
      text("Play with friends|好友对战|Jogar com amigos"),
      '<div class="netmenu"><p>' +
        text(
          "2–4 players · Bots fill open seats|2至4人 · 空位由电脑补齐|2 a 4 pessoas · Robôs completam a mesa",
        ) +
        '</p><input id="alias" maxlength="10" autocomplete="off" placeholder="' +
        text("Your name|昵称|Seu nome") +
        '">' +
        (saved
          ? btn(
              text("Rejoin|重新加入|Voltar") + " · " + saved,
              "online.join(2)",
              "gold",
            )
          : "") +
        btn(
          text("Create table|创建牌桌|Criar mesa"),
          "online.join(0)",
          invite ? "secondary" : "gold",
        ) +
        '<div class="joinrow"><input id="pin" maxlength="7" autocapitalize="characters" autocomplete="off" placeholder="' +
        text("Code|房间码|Código") +
        '">' +
        btn(
          text("Join|加入|Entrar"),
          "online.join(1)",
          invite ? "gold" : "secondary",
        ) +
        '</div><select id="side"><option value="1">' +
        text("Against host|与房主对战|Contra anfitrião") +
        '</option><option value="0">' +
        text("Team up with host|与房主组队|Dupla com anfitrião") +
        "</option></select><small>" +
        text(
          "2v2 preference only|仅限双人组队模式|Preferência apenas para 2v2",
        ) +
        '</small><div id="neterror"></div></div>',
      "online.close()",
    );
    $("#alias").value = localStorage.trucoName || "";
    $("#pin").value = invite;
  }
  function close() {
    generation++;
    busy = false;
    modal.close();
    history.replaceState(null, "", location.pathname + location.search);
  }
  function join(mode) {
    if (busy) return;
    nickname = $("#alias").value.trim();
    localStorage.trucoName = nickname;
    code =
      mode === 2
        ? localStorage.trucoRoom
        : $("#pin").value.trim().toUpperCase();
    if (mode && !/^[A-Z2-9]{7}$/.test(code))
      return ($("#neterror").textContent = text(
        "Enter a 7-character code|请输入7位房间码|Digite os 7 caracteres",
      ));
    seat = Number($("#side").value);
    key = (mode && localStorage["seat." + code]) || crypto.randomUUID();
    send(mode ? "join" : "create");
  }
  function reset() {
    panel = "";
    lastEmoji = 0;
    clearTimeout(introTimer);
    clearTimeout(idleTrick);
    clearTimeout(poll);
    clearInterval(clock);
    generation++;
    busy = false;
    wait = false;
    state = null;
    panel = "";
    root.classList.remove("nettable");
    if (localStorage.trucoRoom === code) localStorage.removeItem("trucoRoom");
    localStorage.removeItem("seat." + code);
    history.replaceState(null, "", location.pathname + location.search);
    home();
  }
  function error(reason) {
    let msg = text(
      {
        missing:
          "Room expired or not found|房间已过期或不存在|Mesa expirada ou inexistente",
        gone: "Seat unavailable|座位不可用|Lugar indisponível",
        full: "Table full|牌桌已满|Mesa cheia",
        started: "Match already started|对局已开始|Partida em andamento",
      }[reason] ||
        "Connection lost. Try again.|连接失败，请重试|Falha de conexão. Tente de novo.",
    );
    if (
      ["missing", "gone", "started"].includes(reason) &&
      localStorage.trucoRoom === code
    ) {
      reset();
      menu();
    }
    if ($("#neterror")) {
      $("#neterror").textContent = msg;
      $("#neterror").dataset.transient = "1";
    } else if (state) {
      notice = text("Reconnecting…|重新连接中…|Reconectando…");
      statusClock();
    }
  }
  async function send(op, index) {
    if (busy) {
      if (op === "poll" || op === "create" || op === "join") return;
      if (
        [
          "mode",
          "ready",
          "swap",
          "exchange",
          "cancelSwap",
          "emote",
          "style",
        ].includes(op) ||
        op === "leave" ||
        op === "again" ||
        op === "start" ||
        op === "card" ||
        op === "accept" ||
        op === "raise" ||
        op === "fold"
      ) {
        if (busy !== "poll" && busy !== "emote") return;
        generation++;
        busy = false;
      }
    }
    let token = generation;
    busy = op;
    clearTimeout(poll);
    if (op !== "poll" && $("#neterror")) $("#neterror").textContent = "";
    let ctrl = new AbortController(),
      timeout = setTimeout(() => ctrl.abort(), 7000);
    try {
      let res = await fetch("/api/room", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op,
          index,
          code,
          name: nickname,
          key,
          side: seat,
          modeSeen: !!state?.ffa,
          style: JSON.parse(localStorage.trucoDress || "null"),
          version: state?.version,
        }),
        signal: ctrl.signal,
      });
      let next = await res.json();
      if (token !== generation) return;
      if (!res.ok || next.error) {
        error(next.error);
        return;
      }
      if (next.left) {
        reset();
        return;
      }
      if (op === "leave") {
        reset();
        return;
      }
      let before = state;
      if (before?.swap && !next.swap) panel = "";
      state = next;
      retryAt = Date.now() + next.ms;
      notice = "";
      const err = $("#neterror[data-transient]");
      if (err) {
        err.textContent = "";
        delete err.dataset.transient;
      }
      if (!before) {
        code = next.code;
        localStorage.trucoRoom = code;
        localStorage["seat." + code] = key;
        history.replaceState(
          null,
          "",
          location.pathname + location.search + "#room=" + code,
        );
        modal.close();
        clearTimeout(timer);
        clearInterval(clock);
        clock = setInterval(statusClock, 500);
      }
      if (
        !before ||
        before.version !== state.version ||
        (state.phase === "lobby" &&
          String(before.presence) !== String(state.presence)) ||
        ["swap", "style", "ready"].includes(op)
      )
        draw(before);
      reactions(before);
      statusClock();
    } catch (e) {
      if (token === generation) {
        console.warn(e);
        error();
      }
    } finally {
      clearTimeout(timeout);
      if (token === generation) {
        busy = false;
        if (state)
          poll = setTimeout(
            () => send("poll"),
            notice
              ? 2000
              : document.hidden
                ? 3500
                : state.phase === "lobby" || state.phase === "done"
                  ? 1350
                  : 650,
          );
      }
    }
  }
  function statusClock() {
    const el = $("#nettime");
    if (!el) return;
    const secs = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
    const active =
      state?.ms > 0 &&
      ["turn", "offer", "eleven"].includes(state.phase) &&
      state.players.some(Boolean);
    const timed = active && state.timed;
    if (el.textContent !== notice) el.textContent = notice || "";
    el.classList.toggle("offline", !!notice);
    let ring = root.querySelector(".seatClock");
    if (!timed) return ring?.remove();
    // Shared team responses appear on each eligible player's own portrait.
    const actor = state.phase === "turn" ? state.turn :
      state.ffa ? state.responder :
      state.legal.includes("accept") ? state.me :
      state.players.findIndex((player, i) => player && local(i) % 2 === 1);
    const seat = local(actor);
    const target = root.querySelector(seat ? ".p" + seat + " .face" : ".your-seat");
    if (!target) return ring?.remove();
    if (!ring) {
      ring = document.createElement("em");
      ring.className = "seatClock";
      ring.setAttribute("role", "timer");
    }
    if (ring.parentNode !== target) target.append(ring);
    const value = secs + tr("s","秒","s");
    if (ring.textContent !== value) ring.textContent = value;
    paintDecisionRing(ring, retryAt);
    ring.classList.toggle("urgent", secs <= 10);
  }
  const crown =
    '<svg class="hosticon" viewBox="0 0 32 26" aria-hidden="true"><path fill="#ffd34b" stroke="#773b07" d="M4 20L1 5l9 6 6-10 6 10 9-6-3 15zm0 2h24v3H4z"/></svg>';
  const linkIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M10 14l4-4M8 10l-3 3a4 4 0 0 0 6 6l3-3M16 14l3-3a4 4 0 0 0-6-6l-3 3"/></svg>';
  let panel = "",
    draft = [],
    lastEmoji = 0,
    muted = localStorage.trucoChats === "off",
    introTimer;
  const signals = ["😂", "👏", "😏", "🔥", "😲", "🤝"];
  const signalNames = () =>
    [
      "Haha!|哈哈！|Haha!",
      "Well played!|好牌！|Boa jogada!",
      "Bold move!|够大胆！|Que ousadia!",
      "On fire!|太强了！|Tá demais!",
      "Wow!|哇！|Uau!",
      "Good game!|好局！|Bom jogo!",
    ].map(text);
  const skin = (i) => state.styles?.[i] || [i, i, i];
  const look = ([a, f, b]) => "look costume" + a + " frame" + f + " deck" + b;
  const lookPic = (i) => '<i class="seatpic ' + look(skin(i)) + '"></i>';
  function control(s, i) {
    if (s.phase === "done")
      return s.votes.includes(i) ? '<b class="voted">✓</b>' : "";
    if (!s.players[i]) return "";
    if (s.presence[i] !== "online") return '<b class="voted out">!</b>';
    return s.ready[i]
      ? '<b class="voted">✓</b>'
      : '<b class="voted idle">•</b>';
  }
  function signalLabel(s, i) {
    return s.presence[i] === "slow"
      ? text("Reconnecting|重连中|Reconectando")
      : text("Offline|离线|Offline");
  }
  function openPanel(name = "") {
    panel = name;
    if (name === "style") draft = [...skin(state.me)];
    lobby();
  }
  function option(k, n) {
    draft[k] = n;
    lobby();
  }
  function saveLook() {
    localStorage.trucoDress = JSON.stringify(draft);
    panel = "";
    send("style");
  }
  function dresser() {
    const captions = [
      "Costume|服装|Fantasia",
      "Frame|头像框|Moldura",
      "Card back|牌背|Verso",
    ];
    const titles = [
      [
        "Classic|经典|Clássico",
        "Royal|国王|Rei",
        "Beach|海滩|Praia",
        "Pirate|海盗|Pirata",
      ],
      [
        "Gold|金色|Ouro",
        "Mint|薄荷|Menta",
        "Rose|玫红|Rosa",
        "Violet|紫罗兰|Violeta",
      ],
      [
        "Ocean|海洋|Oceano",
        "Ruby|红宝石|Rubi",
        "Palm|棕榈|Palmeira",
        "Night|夜色|Noite",
      ],
    ];
    popup(
      text("Your look|我的装扮|Seu estilo"),
      '<div class="netmenu wardrobe"><div class="fitting"><i class="seatpic ' +
        look(draft) +
        '"></i><i class="sampleback deck' +
        draft[2] +
        '"></i></div>' +
        captions
          .map(
            (c, k) =>
              "<b>" +
              text(c) +
              " · " +
              text(titles[k][draft[k]]) +
              '</b><div class="choices">' +
              titles[k]
                .map((a, n) =>
                  btn(
                    '<i class="' +
                      [
                        "seatpic look costume" + n,
                        "rim frame" + n,
                        "sampleback deck" + n,
                      ][k] +
                      '"></i>',
                    "online.option(" + k + "," + n + ")",
                    n === draft[k] ? "chosen" : "swatch",
                    text(a),
                  ),
                )
                .join("") +
              "</div>",
          )
          .join("") +
        btn(
          text("Save look|保存装扮|Salvar visual"),
          "online.saveLook()",
          "gold",
        ) +
        '<div id="neterror"></div></div>',
      "online.openPanel()",
    );
  }
  function swapSound(accept, melody) {
    if (!sound || !volumes.effects || !ctx || !channels?.effects) return;
    cue("touch");
    const now = ctx.currentTime;
    const notes = melody || (accept ? [659.25, 987.77] : [440, 329.63]);
    notes.forEach((hz, i) => {
      const start = now + i * (accept ? 0.085 : 0.115);
      const decay = accept && i ? 0.27 : 0.145;
      for (const [ratio, amplitude, length] of [
        [1, 0.19, decay],
        [2, accept ? 0.056 : 0.022, 0.082],
        [3.98, accept ? 0.025 : 0.009, 0.038],
      ]) {
        const tone = ctx.createOscillator(),
          env = ctx.createGain();
        tone.frequency.value = hz * ratio;
        env.gain.setValueAtTime(0, start);
        env.gain.linearRampToValueAtTime(amplitude, start + 0.003);
        env.gain.exponentialRampToValueAtTime(0.0001, start + length);
        tone.connect(env).connect(channels.effects);
        tone.start(start);
        tone.stop(start + length);
      }
    });
  }
  function incomingSwap(s) {
    const w = s.swap,
      box = document.createElement("dialog");
    box.className = "swapInvite";
    box.setAttribute("aria-labelledby", "swapTitle");
    const person = (i, name) =>
      "<div>" + lookPic(i) + "<span>" + name + "</span></div>";
    box.innerHTML =
      '<h2 id="swapTitle">' +
      text("Swap seats?|交换座位？|Trocar de lugar?") +
      "</h2>" +
      '<div class="swapPair">' +
      person(w.from, label(w.from)) +
      '<b aria-hidden="true">⇄</b>' +
      person(s.me, text("You|你|Você")) +
      "</div>" +
      "<p>" +
      label(w.from) +
      text(
        " wants to swap seats with you.|想和你交换座位。| quer trocar de lugar com você.",
      ) +
      "</p>" +
      '<div class="swapTime"><i></i></div><div class="netmenu clubtools">' +
      btn(
        text("Decline|拒绝|Recusar"),
        "online.send('cancelSwap','" + w.id + "')",
        "secondary",
      ) +
      btn(
        text("Accept|接受|Aceitar"),
        "online.send('exchange','" + w.id + "')",
        "gold positive",
      ) +
      "</div>";
    for (const button of box.querySelectorAll("button")) {
      button.addEventListener(
        "click",
        () => swapSound(button.classList.contains("gold")),
        { capture: true },
      );
    }
    box.oncancel = (e) => {
      e.preventDefault();
      send("cancelSwap", w.id);
    };
    modal.append(box);
    box.showModal();
    box.style.setProperty(
      "--remaining",
      Math.max(0, Math.min(20000, w.until - Date.now())) + "ms",
    );
    cue("flip");
  }
  function swapControls(s) {
    const w = s.swap;
    if (w) {
      if (w.to === s.me) return "";
      const mine = w.from === s.me;
      return (
        '<div class="swapquery">' +
        (mine
          ? text("Waiting for |等待确认 · |Aguardando ") + label(w.to)
          : text("Seat swap pending|正在换座|Troca pendente")) +
        "</div>" +
        (mine
          ? btn(
              text("Cancel|取消|Cancelar"),
              "online.send('cancelSwap','" + w.id + "')",
            )
          : "")
      );
    }
    const n = s.players.filter(Boolean).length,
      all = s.players.every(
        (x, i) => !x || (s.ready[i] && s.presence[i] === "online"),
      );
    const controls =
      '<div class="clubtools">' +
      btn("✦ " + text("My look|装扮|Visual"), "online.openPanel('style')") +
      '<small class="seatHint">' +
      text(
        "Tap a seat to move or swap|点座位即可入座或换座|Toque num lugar para mudar ou trocar",
      ) +
      "</small>" +
      "</div>";
    const ready = s.ready[s.me];
    const go = s.me === s.host && all && n > 1;
    return (
      controls +
      '<p class="tableInfo">' +
      lobbyIcon(
        '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7v.3"/>',
      ) +
      (n < 4
        ? text("Bots fill open seats. |空位由电脑补齐。|Robôs ocupam vagas. ")
        : "") +
      text(
        "45s: Play highest card or fold on a call.|45秒超时：自动出最大牌，遇到叫分则弃牌。|45 s: joga a maior carta ou foge se houver pedido.",
      ) +
      "</p>" +
      (go
        ? action(
            "Start match|开始比赛|Iniciar partida",
            "start",
            "gold startroom",
          )
        : s.me === s.host
          ? ""
          : btn(
              ready
                ? "✓ " + text("Ready · Undo|已准备 · 取消|Pronto · Desfazer")
                : text("Ready up|准备|Estou pronto"),
              "online.send('ready'," + !ready + ")",
              ready ? "readytoggle secondary" : "readytoggle gold positive",
            )) +
      (n < 4 ? inviteButton() : "") +
      (ready && !go && n > 1
        ? "<small>" +
          (all
            ? text("Waiting for the host|等待房主|Aguardando o anfitrião")
            : text("Waiting for players|等待其他玩家|Aguardando jogadores")) +
          "</small>"
        : "")
    );
  }
  function intro() {
    if (quietMotion.matches || state.ms <= 1900) return;
    const el = document.createElement("div");
    el.className = "matchintro";
    el.innerHTML = [0, 1]
      .map(
        (k) =>
          "<div><strong>" +
          text(k ? "Opponents|对手|Rivais" : "Your team|我方|Sua dupla") +
          "</strong><section>" +
          [k, k + 2]
            .map((p) => {
              let i = (state.me + p) % 4;
              return (
                "<div>" +
                (state.players[i]
                  ? lookPic(i)
                  : '<i class="seatpic pic' + p + '"></i>') +
                "<span>" +
                label(i) +
                "</span></div>"
              );
            })
            .join("") +
          "</section></div>",
      )
      .join("<b>VS</b>");
    if (state.ffa) {
      const headers = el.querySelectorAll("strong");
      headers[0].textContent = freeTitle();
      headers[1].textContent = goalText();
      el.querySelector("b").textContent = "1v1v1v1";
      el.classList.add("individualIntro");
    }
    root.append(el);
    finishFX.count(el,state.ms-1750);
    cue("flip");
    clearTimeout(introTimer);
    introTimer = setTimeout(() => el.remove(), Math.max(100, state.ms - 1750));
  }
  function reactions(before) {
    if (!state || state.phase === "lobby" || state.phase === "done") return;
    for (let p = 0; p < 4; p++) {
      let i = (state.me + p) % 4,
        el = p ? $(".player.p" + p) : $(".your-seat");
      if (!el) continue;
      el.dataset.connection = state.presence[i];
      let icon = el.querySelector(".linkdot");
      if (!icon) {
        icon = document.createElement("i");
        icon.className = "linkdot";
        el.append(icon);
      }
      icon.textContent =
        state.presence[i] === "away"
          ? "!"
          : state.presence[i] === "slow"
            ? "↻"
            : "";
      icon.removeAttribute("aria-label");
      if (icon.textContent)
        icon.setAttribute("aria-label", signalLabel(state, i));
    }
    if (muted) return;
    for (const r of state.reactions || []) {
      if (before?.reactions?.some((x) => x.at === r.at && x.p === r.p))
        continue;
      const p = local(r.p),
        bubble = document.createElement("div");
      root.querySelector(".emoji" + p)?.remove();
      bubble.className = "reactionBubble emoji" + p;
      bubble.innerHTML =
        "<b>" + signals[r.index] + "</b>" + signalNames()[r.index];
      bubble.setAttribute("role", "status");
      root.append(bubble);
      setTimeout(() => bubble.remove(), 2400);
      if (!p) seatReaction("giggle");
    }
  }
  function toggleEmotes() {
    const el = $(".emotes");
    if (el) return el.remove();
    root.insertAdjacentHTML(
      "beforeend",
      '<div class="emotes">' +
        signalNames()
          .map((n, i) =>
            btn(signals[i], "online.emoji(" + i + ")", "reactbtn", n),
          )
          .join("") +
        "</div>",
    );
  }
  function emoji(i) {
    $(".emotes")?.remove();
    if (Date.now() - lastEmoji < 3500) return;
    lastEmoji = Date.now();
    const b = $(".openEmotes");
    if (b) {
      b.disabled = true;
      setTimeout(() => (b.disabled = false), 3500);
    }
    send("emote", i);
  }
  function toggleChats() {
    muted = !muted;
    localStorage.trucoChats = muted ? "off" : "on";
    $(".openEmotes").hidden = muted;
    $(".emotes")?.remove();
    options();
  }
  function highlights(s) {
    const h = s.highlights;
    if (!h) return "";
    const row = (title, value) =>
      "<div><span>" + text(title) + "</span><b>" + value + "</b></div>";
    let end = h.final;
    return (
      '<section class="highlights">' +
      (end
        ? row(
            "Winning fold|弃牌决胜|Vitória por fuga",
            end.p == null && s.timedOut?.length
              ? text("Time expired|时间到|Tempo esgotado")
              : end.p == null
              ? text("11-point hand|11分局|Mão de 11")
              : h.lineup[end.p] + " +" + end.stake,
          )
        : "") +
      row(
        "Biggest bluff|最大诈唬|Maior blefe",
        h.bluff ? h.lineup[h.bluff.p] + " · " + h.bluff.level : "—",
      ) +
      "</section>"
    );
  }

  const freeTitle = () => text("Free-for-all|四人混战|Cada um por si");
  const goalText = () => text("First to 12|先得12分获胜|Primeiro a 12");
  const soloColors = ["#64ffe2", "#ff967e", "#ffe383", "#c4a4ff"];
  function modePicker(s) {
    const options = [
      text("2v2 · Classic|2v2 · 经典|2v2 · Clássico"),
      "1v1v1v1",
    ];
    if (s.me !== s.host || s.swap)
      return (
        '<div class="modeTag">' +
        (s.ffa ? options[1] + " · " + freeTitle() : options[0]) +
        "</div>"
      );
    return (
      '<div class="modePick" role="group" aria-label="' +
      text("Game mode|游戏模式|Modo de jogo") +
      '">' +
      options
        .map(
          (v, i) =>
            '<button aria-pressed="' +
            (!!s.ffa === !!i) +
            '" onclick="online.send(&quot;mode&quot;,' +
            !!i +
            ')">' +
            v +
            "</button>",
        )
        .join("") +
      "</div>"
    );
  }
  function soloBoard(s) {
    const board = $(".board");
    board.classList.add("individual");
    board.innerHTML = [0, 1, 2, 3]
      .map(
        (i) =>
          '<div style="--seat:' +
          soloColors[i] +
          '" class="' +
          (s.folded.includes(i) ? "folded" : "") +
          '"><span><i class="seat-index">' + (i + 1) + '</i>' +
          (i === s.me ? text("You|你|Você") : label(i).split(" · ")[0]) +
          "</span><strong>" +
          s.score[i] +
          "</strong></div>",
      )
      .join("");
    for (let i = 0; i < 4; i++) {
      const el = i === s.me ? $(".your-seat") : $(".player.p" + local(i));
      el.style.setProperty("--seat", soloColors[i]);
      el.classList.toggle("satout", s.folded.includes(i));
    }
    $(".hand").classList.toggle("satout", s.folded.includes(s.me));
    $(".pot")
      .querySelectorAll(".trick-dot")
      .forEach((el, k) => {
        const i = s.tricks[k];
        if (i >= 0) {
          el.style.background = soloColors[i];
          el.dataset.owner = "seat";
          el.textContent = String(i + 1);
          el.setAttribute("aria-label", label(i));
        }
      });
  }
  function teams(prev) {
    const s = state;
    const fixed = s.phase === "lobby";
    return (
      s.ffa
        ? [[0, 1, 2, 3]]
        : [
            [0, 2],
            [1, 3],
          ]
    )
      .map((pair, column) => {
        const t = fixed ? (column + s.me) % 2 : column;
        return (
          '<section class="squad ' +
          (s.ffa ? "each" : t ? "rivals" : "allies") +
          '"><strong>' +
          (s.ffa
            ? freeTitle() + " · " + goalText()
            : t
              ? text("Opponents|对手|Rivais")
              : text("Your team|我方|Sua dupla")) +
          "</strong><div>" +
          pair
            .map((p) => {
              const i = fixed || s.ffa ? p : (s.me + p) % 4,
                full = !!s.players[i] || s.phase === "done",
                host = i === s.host;
              let name = full
                ? label(i).split(" · ")[0]
                : text("Open|空位|Livre");
              const role =
                i === s.me
                  ? text("You|你|Você")
                  : !s.ffa && i === (s.me ^ 2)
                    ? text("Partner|搭档|Parceiro")
                    : "";
              const mark = control(s, i);
              return (
                '<div data-seat="' +
                i +
                '" class="seatcard ' +
                (full ? "" : "vacant ") +
                (prev &&
                full &&
                (!prev.players[i] ||
                  (prev.me !== s.me && (i === s.me || i === prev.me)))
                  ? "arrived"
                  : "") +
                '"><i class="seatpic ' +
                (full && s.players[i] ? look(skin(i)) : "pic" + p) +
                '">' +
                (full ? (host ? crown : "") : "⇄") +
                mark +
                "</i><span>" +
                name +
                "</span><small>" +
                (s.ffa && !fixed
                  ? (s.last.team === i ? "★ " : "") + s.score[i]
                  : s.players[i] && s.presence[i] !== "online"
                    ? signalLabel(s, i)
                    : full
                      ? [
                          role,
                          !s.players[i]
                            ? text("Bot|电脑|Robô")
                            : host
                              ? text("Host|房主|Anfitrião")
                              : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      : "") +
                "</small></div>"
              );
            })
            .join("") +
          "</div></section>"
        );
      })
      .join("");
  }
  function lobby(prev) {
    const s = state,
      n = s.players.filter(Boolean).length,
      host = s.me === s.host;
    const share = typeof navigator.share === "function";
    if (
      s.swap?.to === s.me &&
      prev?.swap?.id === s.swap.id &&
      modal.querySelector(".swapInvite[open]")
    )
      return;
    if (s.swap) panel = "";
    if (panel === "style") return dresser();
    popup(
      text("Friends’ table|好友牌桌|Mesa de amigos"),
      '<div class="netmenu lounge"><div class="invitation"><div><small>' +
        text("Room code|房间码|Código da mesa") +
        '</small><strong class="roomcode">' +
        code +
        "</strong></div>" +
        btn(
          linkIcon +
            "<span>" +
            text("Copy link|复制链接|Copiar link") +
            "</span>",
          "online.copy()",
          "copylink",
        ) +
        (share
          ? btn(
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2"/></svg>',
              "online.share()",
              "sharelink",
              text("Share|分享|Compartilhar"),
            )
          : "") +
        "</div>" +
        modePicker(s) +
        '<div class="rosterhead"><span>' +
        text("Ready|已准备|Prontos") +
        " · " +
        s.ready.filter((v, i) => v && s.presence[i] === "online").length +
        "/" +
        n +
        "</span><div>" +
        [0, 1, 2, 3]
          .map(
            (i) =>
              '<i class="' +
              (i <
              s.ready.filter((v, i) => v && s.presence[i] === "online").length
                ? "filled"
                : "") +
              '"></i>',
          )
          .join("") +
        '</div></div><div class="squads' +
        (prev && !!prev.ffa !== !!s.ffa ? " switched" : "") +
        '">' +
        teams(prev) +
        "</div>" +
        swapControls(s) +
        '<div id="neterror" role="status"></div>' +
        leaveButton() +
        "</div>",
    );
    finishFX.lobby(prev,s);
    if (s.swap?.to === s.me) return incomingSwap(s);
    for (const spot of modal.querySelectorAll(".seatcard")) {
      const i = +spot.dataset.seat;
      if (i === s.me || s.swap || (s.players[i] && s.presence[i] !== "online"))
        continue;
      spot.setAttribute("role", "button");
      spot.tabIndex = 0;
      spot.setAttribute(
        "aria-label",
        s.players[i]
          ? text("Request swap with |请求换座 · |Pedir troca com ") + label(i)
          : text("Move to open seat|移到空位|Mudar para lugar livre") +
              " " +
              (i + 1),
      );
      spot.onclick = () => send("swap", i);
      spot.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          spot.click();
        }
      };
    }
    if (prev && n > prev.players.filter(Boolean).length) cue("flip");
  }
  async function share() {
    try {
      await navigator.share({ title: document.title, url: location.href });
    } catch (e) {
      if (e.name !== "AbortError") copy();
    }
  }
  async function copy() {
    const button = $(".copylink span");
    const invite = $(".inviteFriends span");
    try {
      await navigator.clipboard.writeText(location.href);
      if (!button) return;
      button.textContent = text("Copied!|已复制！|Copiado!");
      if (invite)
        invite.textContent = text("Link copied!|链接已复制！|Link copiado!");
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => {
        button.textContent = text("Copy link|复制链接|Copiar link");
        if (invite)
          invite.textContent = text("Invite Friends|邀请好友|Convidar amigos");
      }, 2400);
    } catch {
      const err = $("#neterror");
      if (err) {
        err.innerHTML = '<input readonly onclick="this.select()">';
        err.firstChild.value = location.href;
        err.firstChild.select();
      }
    }
  }
  function options() {
    popup(
      text("Settings|设置|Configurações"),
      '<div class="netmenu"><strong class="roomcode">' +
        code +
        (state.ffa
          ? "</strong><p>" +
            freeTitle() +
            " · " +
            goalText() +
            "<br>" +
            text(
              "Win two tricks. If tied, the earliest win counts. A fold ends your hand.|赢两墩获胜。平分时先赢墩者胜。弃牌则退出本局。|Vença duas rodadas. No empate, vale a primeira vitória. Correr tira você da mão.",
            ) +
            "</p><p>"
          : "</strong><p>") +
        text(
          "The game continues while this menu is open.|打开菜单时游戏继续。|O jogo continua com o menu aberto.",
        ) +
        "</p>" +
        languagePicker() +
        btn(
          muted
            ? text("Enable reactions|开启表情|Ativar reações")
            : text("Mute reactions|关闭表情|Silenciar reações"),
          "online.toggleChats()",
        ) +
        finishFX.hapticButton()+leaveButton() +
        '<div id="neterror"></div></div>',
      "modal.close()",
    );
  }
  function leave() {
    if (!state || modal.querySelector(".leavePrompt")) return;
    const box = document.createElement("dialog");
    box.className = "swapInvite leavePrompt";
    box.setAttribute("aria-labelledby", "leaveTitle");
    box.setAttribute("aria-describedby", "leaveDetail");
    const detail =
      state.phase === "lobby"
        ? text(
            "Your seat will open up for another player.|离开后，其他玩家可以加入你的座位。|Seu lugar ficará livre para outra pessoa.",
          )
        : state.phase === "done"
          ? text(
              "You’ll leave the rematch lobby.|你将离开再战大厅。|Você sairá da sala de revanche.",
            )
          : text(
              "A bot will take your seat.|电脑将代替你。|Um robô assumirá seu lugar.",
            );
    box.innerHTML =
      '<h2 id="leaveTitle">' +
      text("Leave the table?|离开牌桌？|Sair da mesa?") +
      "</h2>" +
      lookPic(state.me) +
      '<p id="leaveDetail">' +
      detail +
      '</p><div class="netmenu clubtools"><button class="secondary stay">' +
      text("Stay|留下|Ficar") +
      '</button><button class="exitTable confirmExit">' +
      text("Leave|离开|Sair") +
      "</button></div>";
    const dismiss = () => {
      box.close();
      box.remove();
    };
    box.oncancel = (e) => {
      e.preventDefault();
      dismiss();
    };
    box.querySelector(".stay").onclick = () => {
      cue("touch");
      dismiss();
    };
    box.querySelector(".confirmExit").onclick = () => {
      dismiss();
      cue("collect");
      swapSound(false, [392, 261.63]);
      send("leave");
    };
    modal.append(box);
    box.showModal();
    cue("flip");
  }
  let coveredCard;
  function draw(prev) {
    const s = state,
      phase = s.phase;
    if (coveredCard && phase === "trick" && coveredCard.isConnected &&
        prev?.number === s.number && prev.tricks.length === s.tricks.length) return;
    coveredCard = null;
    if (phase === "lobby") return lobby(prev);
    if(!prev||prev.phase==="lobby"||prev.phase==="done"&&phase!=="done")finishFX.reset()
    if(prev?.number!==s.number)finishFX.newHand()
    if(phase==="hand"||phase==="done")finishFX.tally(s)
    if (
      !prev ||
      prev.phase === "lobby" ||
      prev.phase === "done" ||
      s.number !== prev.number
    ) {
      modal.querySelector(".leavePrompt")?.remove();
      modal.close();
      scene = "table";
      syncMusic();
      unlock();
      if (ctx) warmVoices();
      teaching = false;
      clearTimeout(idleTrick);
    }
    root.classList.add("nettable");
    hands = Array.from({ length: 4 }, (_, i) =>
      i ? Array(s.counts[(i + s.me) % 4]).fill(null) : s.mine,
    );
    score = s.ffa
      ? [s.score[s.me], Math.max(...s.score.filter((_, i) => i !== s.me))]
      : [s.score[s.me % 2], s.score[1 - (s.me % 2)]];
    stake = s.stake;
    vira = s.vira;
    if(phase==="trick"&&prev?.phase!=="trick"){
     const best=s.played.filter(a=>s.played.every(b=>power(a.c)>=power(b.c)))
     const won=s.tricks.at(-1)
     if(best.length&&won!==(s.ffa?-1:2))finishFX.remember(s.played,best[0])
    }

    blind = s.blind;
    locked = !s.ffa && score.includes(11);
    tricks = s.ffa
      ? s.tricks.map((i) => (i < 0 ? 2 : i === s.me ? 0 : 1))
      : s.tricks.map(pair);
    played = s.played.map((x) => ({ p: local(x.p), c: x.c }));
    handNo = s.number;
    turn = local(s.turn);
    let fresh =
      !prev ||
      prev.phase === "lobby" ||
      prev.phase === "done" ||
      s.number !== prev.number;
    if (fresh) {
      root.innerHTML =
        '<div class="table"></div><div class="score">' +
        btn(icon("menu"), "online.options()", "circle", "Menu") +
        '<div class="board">US <b>' +
        score[0] +
        "</b> × <b>" +
        score[1] +
        "</b> THEM</div>" +
        mute() +
        '</div><div class="vira">' +
        card(vira) +
        'Upcard</div><div class="pot"></div><div class="pile"></div><div class="status" aria-live="polite"></div><div class="hand"></div><div class="actions"></div><span id="nettime"></span>';
      for (let p = 1; p < 4; p++)
        root.insertAdjacentHTML(
          "beforeend",
          '<div class="player p' +
            p +
            '">' +
            portrait(p) +
            '<span class="netname"></span><div class="mini"></div></div>',
        );
      setupTable();
      panel = "";
      root.insertAdjacentHTML(
        "beforeend",
        btn(
          "☻",
          "online.toggleEmotes()",
          "openEmotes",
          text("Reactions|表情|Reações"),
        ),
      );
      $(".openEmotes").hidden = muted;
      for (let p = 0; p < 4; p++) {
        let i = (p + s.me) % 4;
        const el = p ? $(".player.p" + p) : $(".your-seat");
        el.classList.add(...look(skin(i)).split(" "));
        if (s.players[i]) el.classList.add("dressed");
        else el.classList.remove("look");
      }
      $(".hand").classList.add("deck" + skin(s.me)[2]);
      if (s.number === 1 && phase === "deal") intro();
      $(".seal small").textContent =
        text("Hand|第|Mão") + " " + s.number + (lang === "zh" ? "局" : "");
      const gap =
        s.number === 1 && phase === "deal" && !quietMotion.matches
          ? Math.max(0, s.ms - 1700)
          : 0;
      cue("shuffle", gap);
      cue("deal", gap + 390);
    }
    for (let p = 1; p < 4; p++)
      $(".p" + p + " .netname").textContent = label((p + s.me) % 4, s);
    setMood(stake);
    document
      .querySelectorAll(".board b")
      .forEach((b, i) => (b.textContent = score[i]));
    let from;
    if (!fresh && s.played.length > prev.played.length) {
      let last = played.at(-1);
      from = (
        last.p
          ? $(".p" + last.p + " .mini .card")
          : $(".hand").children[Math.max(0, prev.mine.indexOf(last.c))]
      )?.getBoundingClientRect();
    }
    if (fresh || prev.mine.length !== s.mine.length) {
      renderHand();
      Array.from($(".hand").children).forEach((b, i) => {
        b.onclick = () => send("card", i);
      });
    }
    if (
      !fresh &&
      !played.length &&
      prev.played.length &&
      prev.phase === "trick"
    ) {
      const target =
        prev.tricks.at(-1) === (s.ffa ? -1 : 2)
          ? $(".vira")
          : turn
            ? $(".p" + turn)
            : $(".your-seat");
      const to = target.getBoundingClientRect(),
        base = root.getBoundingClientRect();
      cue("collect");
      if (!quietMotion.matches)
        for (const el of $(".pile").children) {
          const box = el.getBoundingClientRect(),
            copy = el.cloneNode(true);
          copy.className = copy.className.replace(/\bc[0-3]\b/g, "");
          copy.style.cssText =
            "position:absolute;z-index:3;pointer-events:none;left:" +
            (box.x - base.x) +
            "px;top:" +
            (box.y - base.y) +
            "px;--w:" +
            box.width +
            "px;width:" +
            box.width +
            "px;height:" +
            box.height +
            "px";
          root.append(copy);
          copy.animate(
            [
              { opacity: 1 },
              {
                opacity: 0,
                scale: 0.2,
                translate: to.x - box.x + "px " + (to.y - box.y) + "px",
              },
            ],
            { duration: 320, easing: "ease-in" },
          ).onfinish = () => copy.remove();
        }
    }
    if (fresh || !played.length || s.played.length !== prev.played.length) {
      $(".pile").innerHTML = played.map((x) => card(x.c, "c" + x.p)).join("");
      if(s.played.length===3-(s.folded?.length||0) && phase==="turn" && (stake>=3||tricks.length)){music?.hush();finishFX.tension()}
      if (from) {
        let last = played.at(-1);
        cue("play");
        const el = $(".c" + last.p);
        // Preserve the server deadline. Skip the hold on late snapshots.
        const revealDuration = Math.min(revealTime(s.tricks.length - 1), s.ms - 260);
        if (phase === "trick" && revealDuration >= 960 && !quietMotion.matches) {
          coveredCard = el;
          revealLastCard(el, from, revealDuration);
          tricks.pop();
          display("");
          if (s.ffa) soloBoard({...s, tricks:s.tricks.slice(0,-1)});
          for (const b of $(".hand").children) b.disabled = true;
          followCard(last.p);
          setTimeout(() => {
            if (coveredCard !== el || !el.isConnected || state?.phase !== "trick") return;
            coveredCard = null;
            draw(state);
          }, revealDuration);
          return;
        }
        fly(el, from, !!last.p, 0, 380);
        followCard(last.p);
      }
    }
    let message =
        phase === "deal"
          ? text("Dealing…|发牌中…|Distribuindo…")
          : label(s.turn) + text(" to play|出牌| vai jogar"),
      controls = "",
      active = turn;
    const mine = s.legal.includes("card"),
      respond = s.legal.includes("accept");
    if (mine) message = text("Your turn|轮到你了|Sua vez");
    if (phase === "offer" || phase === "eleven") {
      const special = phase === "eleven";
      message = special
        ? text("11-point hand|11分局|Mão de 11")
        : label(s.offer) + " · " + callName();
      active = special ? -1 : local(s.offer);
      if (s.ffa) {
        active = local(s.responder);
        message = respond
          ? label(s.offer) + " · " + callName()
          : callName() + " · " + label(s.responder) + "…";
      }
      if (respond)
        controls =
          action("Fold|放弃|Correr", "fold", "danger") +
          action(
            special ? "Play for 3|打3分|Jogar por 3" : "Accept|接受|Aceitar",
            "accept",
            "gold positive",
          );
      if (special && respond) {
        $(".pile").innerHTML =
          '<div class="netpartner">' +
          text("Partner’s cards|队友牌|Cartas da dupla") +
          "<div>" +
          s.partner.map((c) => card(c)).join("") +
          "</div></div>";
      }
      if (
        !special &&
        (!prev || prev.offer !== s.offer || prev.stake !== stake)
      ) {
        let caller = local(s.offer);
        raiseShow(raise(), caller);
        $(".raise-scene small").textContent = label(s.offer);
        if (s.players[s.offer])
          $(".raise-scene .shouter").classList.add(
            "dressed",
            ...look(skin(s.offer)).split(" "),
          );
        voice(amounts.indexOf(stake), caller);
      }
    }
    if (s.legal.includes("raise"))
      controls += action(
        mine
          ? callName() + "|" + callName() + "|" + callName()
          : "Raise " +
              amounts[amounts.indexOf(stake) + 2] +
              "|加到" +
              amounts[amounts.indexOf(stake) + 2] +
              "|Pedir " +
              amounts[amounts.indexOf(stake) + 2],
        "raise",
        (mine ? "gold" : "secondary") + " wager bet" + amounts[amounts.indexOf(stake) + (mine ? 1 : 2)],
      );
    if (phase === "accepted") {
      message = text("Accepted!|接受！|Aceito!") + " · " + stake;
      $(".netpartner")?.remove();
      cue("flip");
    }
    if (phase === "trick") {
      let team = tricks.at(-1);
      message = [
        text("Our trick!|我们赢墩！|Nossa rodada!"),
        text("Their trick|对手赢墩|Rodada deles"),
        text("Tie|平局|Empate"),
      ][team];
      if (s.ffa && team !== 2)
        message =
          label(s.tricks.at(-1)) +
          text(" wins the trick|赢得此墩| venceu a rodada");
      let top = Math.max(...played.map((x) => power(x.c)));
      for (let x of played)
        if (power(x.c) === top) finishFX.highlightCard($(".c" + x.p), team !== 2);
      if (team !== 2) {
        cue(team ? "lost" : "won");
        seatReaction(team ? "miss" : "cheer");
        voice(team ? 7 : 6, 0);
      }
    }
    if (phase === "hand" || phase === "done") {
      let t = s.ffa
        ? s.last.team < 0
          ? 2
          : s.last.team === s.me
            ? 0
            : 1
        : pair(s.last.team);
      message =
        t === 2
          ? text("Hand tied|本局平局|Mão empatada")
          : (t
              ? text("Rivals|对手|Rivais")
              : text("Our team|我方|Nossa dupla")) +
            " +" +
            stake;
      if (s.ffa && t !== 2) message = label(s.last.team) + " +" + stake;
      if(!t && s.last.reason==="fold" && prev?.phase==="offer")seatReaction("giggle")
      if (phase === "done") {
        if (prev?.phase !== "done") {
          hit(t ? "defeat" : "victory");
          if (!t) celebrate();
        }
        popup(
          t ? text("Defeat|惜败|Derrota") : text("Victory!|胜利！|Vitória!"),
          '<div class="netmenu lounge' + (t ? ' defeatRoom' : '') + '">' +
            (t ? defeatPortrait() : "") + '<div class="squads">' +
            teams() +
            '</div><strong class="roomcode">' +
            (s.ffa ? "★ " + label(s.last.team) : score.join(" × ")) +
            "</strong>" +
            finishFX.recap(s) + highlights(s) +
            "<p>" +
            text("Rematch|再来一局|Revanche") +
            " · " +
            s.votes.length +
            " / " +
            s.players.filter(Boolean).length +
            "</p>" +
            (!s.votes.includes(s.me)
              ? action("Rematch|再来一局|Revanche", "again", "gold")
              : "<div class=waiting>" +
                text("Waiting for votes…|等待其他玩家…|Aguardando votos…") +
                "</div>") +
            leaveButton() +
            "</div>",
        );
      }
    }
    if(phase==="done"&&prev?.phase!=="done"&&(s.ffa?s.last.team===s.me:s.last.team===s.me%2)) finishFX.victory()
    if (s.ffa && s.folded.includes(s.me) && phase === "turn")
      message = text("Folded|已弃牌|Fora") + " · " + message;
    if (s.timedOut?.length && s.number === prev?.number &&
        s.timedOut.length > (prev.timedOut?.length || 0)) {
      const who = s.timedOut.at(-1);
      const toast = document.createElement("span");
      toast.className = "foldNotice";
      toast.setAttribute("role","status");
      toast.textContent = (who === s.me ? tr("You","你","Você") : label(who)) +
        tr(" · Time up · Folded"," · 超时弃牌"," · Tempo esgotado · Fugiu");
      root.append(toast);
      setTimeout(() => toast.remove(), 2000);
    }
    display(message, controls, active);
    if (s.ffa) soloBoard(s);
    wait = mine;
    $(".hand").classList.toggle("ready", mine);
    for (let b of $(".hand").children) b.disabled = !mine;
    if (fresh && phase === "deal")
      for (let [i, b] of Array.from($(".hand").children).entries())
        fly(
          b,
          $(".vira .card").getBoundingClientRect(),
          !blind,
          470 + i * 235 + (s.number === 1 ? Math.max(0, s.ms - 1700) : 0),
          380,
        );
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state && !busy) send("poll");
  });
  window.addEventListener("online", () => {
    if (state && !busy) send("poll");
  });
  const invite = location.hash.match(/^#room=([A-Z2-9]{7})$/);
  if (invite) setTimeout(() => menu(invite[1]), 0);
  else if (localStorage.trucoRoom) setTimeout(() => menu(), 0);
  return {
    menu,
    openPanel,
    saveLook,
    option,
    toggleEmotes,
    emoji,
    toggleChats,
    join,
    close,
    send,
    tableAction,
    copy,
    share,
    options,
    leave,
    get state() {
      return state;
    },
  };
})();

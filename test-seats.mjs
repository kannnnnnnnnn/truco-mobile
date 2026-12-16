import { existsSync, unlinkSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const code = process.argv[2]?.toUpperCase(),
  url =
    process.env.TRUCO_URL ||
    "http://127.0.0.1:5191/api/room";
if (!/^[A-Z2-9]{7}$/.test(code)) throw Error("Expected room code");
const seats = ["Leo", "Nina", "Rafa"].map((name, i) => ({
  key: crypto.randomUUID(),
  side: i === 1 ? 0 : 1,
  name,
}));
async function api(seat, op, s, index) {
  const r = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(6500),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...seat, op, code, version: s?.version, index }),
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
let stop = false,
  joined = [],
  limit = Date.now() + 30 * 60000;
process.on("SIGINT", () => (stop = true));
try {
  for (let b of seats) {
    let s = await api(b, "join");
    if (s.error || s.phase !== "lobby") throw Error(s.error || s.phase);
    b.me = s.me;
    joined.push(b);
    console.log("Joined", b.name, s.me);
  }
  let requests = Number(process.argv[3] || 0),
    nextRequest = 0;
  let last = -1,
    doneAt = 0;
  const others = (s) =>
    s.players
      .map((x, i) => (x && !joined.some((b) => b.me === i) ? i : -1))
      .filter((i) => i >= 0);
  while (Date.now() < limit && !stop) {
    try {
      let s = await api(joined[0], "poll");
      if (
        !s.error &&
        (s.phase === "lobby" || Date.now() - (joined.last || 0) > 5000)
      ) {
        joined.last = Date.now();
        for (const bot of joined) {
          s = await api(bot, "poll");
          bot.me = s.me;
          if (s.swap?.to === bot.me)
            s = await api(bot, "exchange", s, s.swap.id);
          else if (s.phase === "lobby" && !s.swap && !s.ready[bot.me])
            s = await api(bot, "ready", s, true);
          bot.me = s.me;
        }
      }
      if (existsSync("swap-" + code + ".flag")) {
        unlinkSync("swap-" + code + ".flag");
        requests++;
      }
      if (
        requests &&
        s.phase === "lobby" &&
        !s.swap &&
        Date.now() > nextRequest
      ) {
        let b = joined[0];
        s = await api(b, "swap", s, s.host);
        if (s.swap) {
          requests--;
          nextRequest = Date.now() + 7000;
          console.log("Requested", s.swap.from, s.swap.to);
        }
      }
      if (s.error || s.left || !others(s).length) break;
      if (last !== s.version) {
        console.log(
          s.phase,
          s.version,
          s.score,
          s.players.filter(Boolean).length,
        );
        last = s.version;
      }
      if (s.phase === "done") {
        doneAt ||= Date.now();
        if (Date.now() - doneAt > 180000) break;
        for (const b of joined)
          if (!s.votes.includes(b.me)) s = await api(b, "again", s);
      } else doneAt = 0;
      if (s.phase === "turn" || s.phase === "offer" || s.phase === "eleven") {
        let seat =
          s.phase === "turn"
            ? s.turn
            : s.phase === "offer"
              ? s.ffa
                ? s.responder
                : 1 - (s.offer % 2)
              : s.score.indexOf(11);
        if (
          !s.ffa &&
          s.phase !== "turn" &&
          others(s).some((i) => i % 2 === seat)
        )
          seat = -1;
        let b = joined.find((x) => x.me === seat);
        if (b) {
          if (b !== joined[0]) s = await api(b, "poll");
          if (s.version !== last) continue;
          let op = "card",
            i = 0;
          if (s.phase === "eleven") op = "accept";
          else if (s.phase === "offer")
            op =
              s.legal.includes("raise") && s.stake === 1 ? "raise" : "accept";
          else if (
            s.legal.includes("raise") &&
            s.stake === 1 &&
            b.me % 2 &&
            s.mine.length >= 2
          )
            op = "raise";
          else if (!s.blind) {
            const weight = (c) =>
              c >> 2 === ((s.vira >> 2) + 1) % 10 ? 10 + (c % 4) : c >> 2;
            let order = s.mine
              .map((_, j) => j)
              .sort((a, b) => weight(s.mine[a]) - weight(s.mine[b]));
            let best = Math.max(-1, ...s.played.map((x) => weight(x.c)));
            i = order.find((j) => weight(s.mine[j]) > best) ?? order[0];
          }
          await sleep(1350 + Math.random() * 850);
          let after = await api(b, op, s, i);
          console.log(b.name, op, after.phase);
          continue;
        }
      }
      await sleep(s.phase === "lobby" ? 1700 : 850);
    } catch (e) {
      console.log(e.message);
      await sleep(2500);
    }
  }
} finally {
  await Promise.allSettled(joined.map((b) => api(b, "leave")));
}


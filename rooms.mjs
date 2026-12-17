// Authoritative multiplayer table. Persisted JSON is private to the Worker.
const levels = [1, 3, 6, 9, 12],
  random = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const room = () => ({
  players: [null, null, null, null],
  phase: "lobby",
  version: 0,
  host: 0,
  votes: [],
  score: [0, 0],
});
function event(s, phase, ms = 0) {
  s.phase = phase;
  s.until = ms ? Date.now() + ms : 0;
}
const connected = (x) => !!x && Date.now() - (x.seen || 0) < 14000;
const validStyle = (a) =>
  Array.isArray(a) &&
  a.length === 3 &&
  a.every((n) => Number.isInteger(n) && n >= 0 && n < 4);
function clearSeats(s) {
  s.swap = null;
  for (const x of s.players) if (x) x.ready = false;
}
function begin(s) {
  clearSeats(s);
  s.rec = { wins: [0, 0, 0, 0], bluff: null, card: null };
  s.reactions = [];
  s.lineup = s.players.map(
    (x, i) => x?.name || ["Rio", "Caio", "Bia", "Lia"][i],
  );
  s.score = s.ffa ? [0, 0, 0, 0] : [0, 0];
  s.number = 0;
  s.votes = [];
  deal(s);
}
function deal(s) {
  const d = Array.from({ length: 40 }, (_, i) => i);
  for (let i = 39; i; i--) {
    let j = random(i + 1);
    [d[i], d[j]] = [d[j], d[i]];
  }
  s.hands = [0, 1, 2, 3].map((i) => d.slice(i * 3, i * 3 + 3));
  s.turn = s.leader = s.number++ % 4;
  s.vira = d[12];
  s.played = [];
  s.tricks = [];
  s.stake = 1;
  s.right = -1;
  s.offer = null;
  s.last = null;
  s.timedOut = [];
  s.blind = s.score.every((x) => x == 11);
  s.eleven = s.score.indexOf(11);
  if (s.ffa) {
    s.eleven = -1;
    s.blind = false;
    s.folded = [];
    s.pending = [];
    s.trickCards = [];
    s.rec.card = null;
  }
  s.challenge = null;
  event(s, "deal", s.number === 1 ? 4800 : 1700);
}
function power(s, c) {
  return c >> 2 === ((s.vira >> 2) + 1) % 10 ? 10 + (c % 4) : c >> 2;
}
function winner(t) {
  if (t.length < 2) return null;
  const [a, b, c] = t;
  if (a === 2 && b !== 2) return b;
  if (a !== 2 && (a === b || b === 2)) return a;
  return t.length < 3 ? null : c === 2 ? a : c;
}
function award(s, team, reason) {
  if (s.ffa ? team >= 0 : team !== 2) s.score[team] += s.stake;
  s.last = { team, reason };
  if (s.rec) {
    if (
      reason === "fold" &&
      s.challenge?.weak &&
      s.offer != null &&
      (!s.rec.bluff || s.challenge.level > s.rec.bluff.level)
    )
      s.rec.bluff = { p: s.offer, level: s.challenge.level };
    if (s.score[team] >= 12) {
      const best = Math.max(...s.rec.wins);
      s.rec.mvps = s.rec.wins.flatMap((v, i) =>
        v === best && best ? [i] : [],
      );
      s.rec.final = reason === "fold" ? { p: s.offer, stake: s.stake } : null;
    }
  }
  event(s, s.score[team] >= 12 ? "done" : "hand", 2200);
  if (s.phase === "done") s.until = 0;
}
function teamActor(s, team) {
  return s.players[team] ? team : s.players[team + 2] ? team + 2 : team;
}
function actor(s) {
  if (s.ffa && s.phase === "offer") return s.pending[0];
  return s.phase === "offer"
    ? teamActor(s, 1 - (s.offer % 2))
    : s.phase === "eleven"
      ? teamActor(s, s.eleven)
      : s.turn;
}
function ready(s, phase = "turn") {
  event(
    s,
    phase,
    s.players[actor({ ...s, phase })] ? 45000 : phase === "offer" ? 1650 : 1100,
  );
}
function canRaise(s) {
  return (
    s.phase === "turn" &&
    s.eleven < 0 &&
    s.stake < 12 &&
    (s.ffa ? s.turn !== s.right : s.right === -1 || s.turn % 2 === s.right)
  );
}
function next(s) {
  return levels[levels.indexOf(s.stake) + 1];
}
function legal(s, p) {
  if (s.phase === "turn" && p === s.turn)
    return canRaise(s) ? ["card", "raise"] : ["card"];
  if (s.ffa && s.phase === "offer" && p !== actor(s)) return [];
  if (s.phase === "eleven" && p % 2 === s.eleven) return ["accept", "fold"];
  if (s.phase === "offer" && (s.ffa || p % 2 !== s.offer % 2))
    return next(s) < 12 ? ["accept", "fold", "raise"] : ["accept", "fold"];
  return [];
}
// Individual play uses absolute seat IDs. -1 means a tied trick.
function opponents(s, p) {
  return [1, 2, 3].map((n) => (p + n) % 4).filter((i) => !s.folded.includes(i));
}
function individualWinner(s) {
  const wins = s.tricks.filter((i) => i >= 0 && !s.folded.includes(i));
  const twice = wins.find((i) => wins.filter((w) => i === w).length >= 2);
  if (twice !== undefined) return twice;
  if (s.tricks.length < 3) return null;
  return wins[0] ?? -1;
}
function advanceIndividual(s) {
  const nextSeat = [s.turn, ...opponents(s, s.turn)].find(
    (i) => !s.folded.includes(i) && !s.played.some((x) => x.p === i),
  );
  if (nextSeat !== undefined) {
    s.turn = nextSeat;
    ready(s);
    return;
  }
  const best = Math.max(...s.played.map((x) => power(s, x.c)));
  const tops = s.played.filter((x) => power(s, x.c) === best);
  let win = -1;
  if (tops.length === 1) {
    win = s.leader = tops[0].p;
    s.rec.wins[win]++;
    s.trickCards.push({ ...tops[0], hand: s.number });
  } else if (s.folded.includes(s.leader)) s.leader = opponents(s, s.leader)[0];
  s.tricks.push(win);
  event(s, "trick", 1650);
}
function individualAction(s, p, op, i) {
  if (op === "card") {
    if (!Number.isInteger(i) || i < 0 || i >= s.hands[p].length) return false;
    s.played.push({ p, c: s.hands[p].splice(i, 1)[0] });
    s.turn = (p + 1) % 4;
    advanceIndividual(s);
    return true;
  }
  if (op === "raise") {
    if (s.phase === "offer") s.stake = next(s);
    s.offer = p;
    s.pending = opponents(s, p);
    s.challenge = {
      weak: s.hands[p].every((c) => power(s, c) < 7),
      level: next(s),
    };
    ready(s, "offer");
    return true;
  }
  s.pending.shift();
  if (op === "fold") {
    s.folded.push(p);
    s.played = s.played.filter((x) => x.p !== p);
    if (s.folded.length === 3) {
      award(s, s.offer, "fold");
      return true;
    }
  }
  if (s.pending.length) ready(s, "offer");
  else {
    s.stake = next(s);
    s.right = s.offer;
    s.offer = null;
    event(s, "accepted", 1000);
  }
  return true;
}
function act(s, p, op, i) {
  if (!legal(s, p).includes(op)) return false;
  if (s.ffa) return individualAction(s, p, op, i);
  if (op === "card") {
    if (!Number.isInteger(i) || i < 0 || i >= s.hands[p].length) return false;
    s.played.push({ p, c: s.hands[p].splice(i, 1)[0] });
    if (s.played.length === 4) {
      let best = Math.max(...s.played.map((x) => power(s, x.c))),
        tops = s.played.filter((x) => power(s, x.c) === best),
        team = tops[0].p % 2;
      if (tops.some((x) => x.p % 2 !== team)) team = 2;
      else {
        s.leader = tops[0].p;
        if (s.rec) {
          s.rec.wins[s.leader]++;
          s.rec.card = { ...tops[0], hand: s.number };
        }
      }
      s.tricks.push(team);
      event(s, "trick", 1650);
    } else {
      s.turn = (s.turn + 1) % 4;
      ready(s);
    }
  } else if (op === "raise") {
    if (s.phase === "offer") s.stake = next(s);
    s.offer = p;
    s.challenge = {
      weak: s.hands[p].every((c) => power(s, c) < 7),
      level: next(s),
    };
    ready(s, "offer");
  } else if (op === "accept") {
    s.stake = next(s);
    s.right = p % 2;
    s.offer = null;
    event(s, "accepted", 1000);
  } else award(s, 1 - (p % 2), "fold");
  return true;
}
// Only occupied seats have a human deadline. Bot pacing still uses the AI.
function expireDecision(s, p) {
  if (s.phase === "turn") {
    const hand = s.hands[p];
    const best = s.blind ? 0 : hand.reduce((i, c, j) =>
      power(s, c) > power(s, hand[i]) ? j : i, 0);
    return act(s, p, "card", best);
  }
  (s.timedOut ??= []).push(p);
  return act(s, p, "fold");
}
function tick(s) {
  if (!s.until || Date.now() < s.until) return false;
  switch (s.phase) {
    case "deal":
      ready(s, s.eleven >= 0 && !s.blind ? "eleven" : "turn");
      break;
    case "accepted":
      if (s.ffa) {
        advanceIndividual(s);
        break;
      }
      ready(s);
      break;
    case "trick": {
      const team = s.ffa ? individualWinner(s) : winner(s.tricks);
      if (s.ffa && team !== null)
        s.rec.card = s.trickCards.findLast((x) => x.p === team) ?? null;
      if (team !== null) award(s, team, "trick");
      else {
        s.played = [];
        s.turn = s.leader;
        ready(s);
      }
      break;
    }
    case "hand":
      deal(s);
      break;
    default: {
      if (s.players[actor(s)]) return expireDecision(s, actor(s));
      let p = actor(s),
        h = s.hands[p],
        strength = (i) =>
          s.hands[i].reduce((v, c) => v + Math.max(0, power(s, c) - 5), 0);
      if (s.phase === "eleven")
        return act(
          s,
          p,
          strength(p) + strength(p ^ 2) >= 7 ? "accept" : "fold",
        );
      if (s.phase === "offer")
        return act(s, p, strength(p) >= next(s) * 0.55 ? "accept" : "fold");
      if (!s.players[p] && canRaise(s) && strength(p) >= 6 && random(5) === 0)
        return act(s, p, "raise");
      let current = Math.max(-1, ...s.played.map((x) => power(s, x.c)));
      let order = h
        .map((c, i) => i)
        .sort((a, b) => power(s, h[a]) - power(s, h[b]));
      let ahead = s.played.some(
        (x) => power(s, x.c) === current && !s.ffa && x.p % 2 === p % 2,
      );
      return act(
        s,
        p,
        "card",
        s.blind
          ? 0
          : ahead
            ? order[0]
            : (order.find((i) => power(s, h[i]) > current) ?? order[0]),
      );
    }
  }
  return true;
}
export function update(
  s,
  key,
  { op, index, name, side, version, style, modeSeen },
) {
  let p = s.players.findIndex((x) => x?.key === key);
  if (op === "join" && p === -1 && s.phase === "lobby") {
    let seats = [0, 1, 2, 3].filter((i) => !s.players[i]);
    p = s.ffa
      ? seats[0]
      : (seats.find((i) => (i + (s.host || 0)) % 2 === side) ?? seats[0]);
    if (p == null) return "full";
    let label = String(name || "")
      .normalize()
      .replace(/[^\p{L}\p{M}\p{N} _-]/gu, "")
      .trim()
      .slice(0, 10);
    s.players[p] = {
      key,
      name: label || "P" + (p + 1),
      seen: Date.now(),
      ready: false,
      style: validStyle(style) ? style : [p, p, p],
    };
    clearSeats(s);
    return true;
  }
  if (p < 0) return op === "join" ? "started" : "gone";
  if (op === "leave") {
    s.players[p] = null;
    if (s.phase === "lobby") clearSeats(s);
    s.votes = s.votes.filter((i) => i !== p);
    if (s.host === p) s.host = s.players.findIndex(Boolean);
    if (s.host === -1) s.phase = "empty";
    else if (
      s.phase === "done" &&
      s.players.every((x, i) => !x || s.votes.includes(i))
    )
      begin(s);
    else if (s.ffa && s.phase === "offer" && actor(s) === p)
      s.until = Date.now() + 1200;
    else if (s.phase === "turn" && p === s.turn) s.until = Date.now() + 800;
    return true;
  }
  if (tick(s)) return true;
  if (s.phase === "lobby") {
    if (
      op === "mode" &&
      p === s.host &&
      !s.swap &&
      typeof index === "boolean" &&
      index !== !!s.ffa
    ) {
      s.ffa = index;
      clearSeats(s);
      return true;
    }
    const expired = s.swap && s.swap.until <= Date.now();
    if (expired) {
      s.swap = null;
      return true;
    }
    if (op === "ready" && modeSeen !== undefined && modeSeen !== !!s.ffa)
      return false;
    if (
      op === "ready" &&
      p !== s.host &&
      !s.swap &&
      typeof index === "boolean"
    ) {
      s.players[p].ready = index;
      return true;
    }
    if (op === "style" && validStyle(style)) {
      s.players[p].style = style;
      return true;
    }
    const swap = (a, b) => {
      [s.players[a], s.players[b]] = [s.players[b], s.players[a]];
      if (s.host === a) s.host = b;
      else if (s.host === b) s.host = a;
      clearSeats(s);
      return true;
    };
    if (
      op === "swap" &&
      version === s.version &&
      !s.swap &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < 4 &&
      index !== p
    ) {
      if (!s.players[index]) return swap(p, index);
      if (!connected(s.players[index])) return false;
      s.swap = {
        from: p,
        to: index,
        until: Date.now() + 20000,
        id: crypto.randomUUID(),
      };
      return true;
    }
    if (s.swap && s.swap.id === index) {
      let { from, to } = s.swap;
      if (op === "exchange" && p === to && connected(s.players[from]))
        return swap(from, to);
      if (op === "cancelSwap" && (p === from || p === to)) {
        s.swap = null;
        return true;
      }
    }
  }
  if (
    op === "emote" &&
    s.hands &&
    s.phase !== "done" &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < 6
  ) {
    let now = Date.now();
    s.reactions = (s.reactions || []).filter((x) => now - x.at < 3500);
    if (!s.reactions.some((x) => x.p === p)) {
      s.reactions.push({ p, index, at: now });
      return "social";
    }
    return false;
  }
  if (op === "poll" || op === "join") return false;
  if (version !== s.version) return false;
  if (
    op === "start" &&
    s.phase === "lobby" &&
    p === s.host &&
    s.players.filter(Boolean).length >= 2 &&
    !s.swap &&
    s.players.every((x, i) => !x || ((i === s.host || x.ready) && connected(x)))
  ) {
    begin(s);
    return true;
  }
  if (op === "again" && s.phase === "done" && !s.votes.includes(p)) {
    s.votes.push(p);
    if (s.players.every((x, i) => !x || s.votes.includes(i))) begin(s);
    return true;
  }
  return act(s, p, op, index);
}
export function view(s, key) {
  let me = s.players.findIndex((x) => x?.key === key);
  if (me < 0) return { left: true };
  const {
    phase,
    version,
    host,
    score,
    votes,
    number,
    turn,
    played,
    tricks,
    vira,
    stake,
    blind,
    last,
    offer,
  } = s;
  const result = {
    ffa: !!s.ffa,
    timedOut: s.timedOut || [],
    timed: ["turn", "offer", "eleven"].includes(phase) && !!s.players[actor(s)],
    folded: s.folded || [],
    responder: s.ffa && phase === "offer" ? actor(s) : null,
    phase,
    version,
    host,
    me,
    score,
    votes,
    number,
    turn,
    played,
    tricks,
    vira,
    stake,
    blind,
    last,
    offer,
    ready: s.players.map(
      (x, i) => !!x && ((phase === "lobby" && i === host) || !!x.ready),
    ),
    styles: s.players.map((x, i) => x?.style || [i, i, i]),
    presence: s.players.map((x) =>
      !x
        ? "bot"
        : connected(x)
          ? "online"
          : Date.now() - (x.seen || 0) < 30000
            ? "slow"
            : "away",
    ),
    swap: s.swap || null,
    reactions: (s.reactions || []).filter((x) => Date.now() - x.at < 3200),
    highlights:
      phase === "done" && s.rec ? { ...s.rec, lineup: s.lineup } : null,
    players: s.players.map((x) => x?.name || null),
    ms: Math.max(0, (s.until || 0) - Date.now()),
    legal: legal(s, me),
  };
  if (s.hands) {
    result.counts = s.hands.map((h) => h.length);
    result.mine = blind ? s.hands[me].map(() => null) : s.hands[me];
    if (phase === "eleven" && me % 2 === s.eleven)
      result.partner = s.hands[me ^ 2];
  }
  return result;
}
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function json(body) {
  return Response.json(body, { headers: { "cache-control": "no-store" } });
}
export default {
  async fetch(req, env) {
    let url = new URL(req.url);
    if (url.pathname != "/api/room")
      return env.ASSETS
        ? env.ASSETS.fetch(req)
        : new Response("Not found", { status: 404 });
    if (
      req.method !== "POST" ||
      !req.headers.get("content-type")?.includes("application/json") ||
      Number(req.headers.get("content-length")) > 1024
    )
      return new Response(null, { status: 400 });
    let data = await req.json().catch(() => null);
    if (!data || !/^[-a-f0-9]{36}$/.test(data.key))
      return json({ error: "invalid" });
    let { key, code } = data,
      db = env.DB,
      now = Date.now();
    if (data.op === "create") {
      await db.prepare("DELETE FROM rooms WHERE expires < ?").bind(now).run();
      let s = room();
      update(s, key, { ...data, op: "join", side: 0 });
      for (let tries = 0; tries < 4; tries++) {
        code = Array.from(
          { length: 7 },
          () => alphabet[random(alphabet.length)],
        ).join("");
        let r = await db
          .prepare(
            "INSERT OR IGNORE INTO rooms(code,state,rev,expires) VALUES(?,?,0,?)",
          )
          .bind(code, JSON.stringify(s), now + 7200000)
          .run();
        if (r.meta.changes) return json({ ...view(s, key), code });
      }
      return json({ error: "retry" });
    }
    if (!/^[A-Z2-9]{7}$/.test(code)) return json({ error: "missing" });
    for (let retry = 0; retry < 5; retry++) {
      let row = await db
        .prepare("SELECT state,rev FROM rooms WHERE code=? AND expires>?")
        .bind(code, now)
        .first();
      if (!row) return json({ error: "missing" });
      let s = JSON.parse(row.state);
      const user = s.players.find((x) => x?.key === key);
      const heartbeat = user && now - (user.seen || 0) > 4500;
      if (heartbeat) {
        if (!connected(user) && s.phase === "lobby" && user.ready) {
          user.ready = false;
          s.version++;
        }
        user.seen = now;
      }
      let result = update(s, key, data);
      if (typeof result === "string" && result !== "social")
        return json({ error: result });
      if (result || heartbeat) {
        if (result === true) s.version++;
        let q =
          s.phase === "empty"
            ? db
                .prepare("DELETE FROM rooms WHERE code=? AND rev=?")
                .bind(code, row.rev)
            : db
                .prepare(
                  "UPDATE rooms SET state=?,rev=?,expires=? WHERE code=? AND rev=?",
                )
                .bind(
                  JSON.stringify(s),
                  row.rev + 1,
                  now + 7200000,
                  code,
                  row.rev,
                );
        if (!(await q.run()).meta.changes) continue;
      }
      return json({ ...view(s, key), code });
    }
    return json({ error: "retry" });
  },
};

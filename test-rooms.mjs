import assert from "node:assert/strict";
import worker, { room, update, view } from "./rooms.mjs";
import { DB } from "./serve-online.mjs";
const keys = Array.from({ length: 5 }, () => crypto.randomUUID());
let code;
async function call(i, op, version, index) {
  let res = await worker.fetch(
    new Request("https://example.org/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        op,
        key: keys[i],
        name: "P" + i,
        code,
        version,
        index,
      }),
    }),
    { DB },
  );
  return res.json();
}
code = (await call(0, "create")).code;
for (let i = 1; i < 4; i++) await call(i, "join");
assert.equal((await call(4, "join")).error, "full");
assert.equal((await call(0, "start", 3)).phase, "lobby");
assert.equal((await call(0,"poll")).ready[0],true);
for (let i = 1; i < 4; i++) await call(i, "ready", undefined, true);
let first = await call(0, "start", 6);
assert(
  !first.hands && !first.partner && !JSON.stringify(first).includes(keys[1]),
);
assert.equal(first.mine.length, 3);
assert.equal((await call(4, "poll")).error, "gone");
let s = room();
function go(p, op, index) {
  return update(s, keys[p], { op, index, version: s.version });
}
go(0, "join");
assert(go(0, "swap", 3));
assert.equal(view(s, keys[0]).me, 3);
assert(go(0, "swap", 0));
for (let p = 1; p < 4; p++) go(p, "join");
assert(go(0, "swap", 1));
s.swap.until = 1;
assert(go(1, "poll"));
assert.equal(s.swap, null);
assert.equal(s.host, 0);
function tick() {
  s.until = 1;
  assert(go(0, "poll"));
}
assert(go(0, "swap", 1));
assert(!go(2, "exchange", s.swap.id));
assert(go(1, "cancelSwap", s.swap.id));
assert(go(0, "swap", 1));
assert(go(1, "exchange", s.swap.id));
assert.equal(s.host, 1);
assert(go(0, "swap", 0));
assert(go(1, "exchange", s.swap.id));
assert.equal(s.host, 0);
for (let i = 1; i < 4; i++) assert(go(i, "ready", true));
assert(go(0, "start"));
tick();
assert.equal(go(0, "emote", 3), "social");
assert(!go(0, "emote", 2));
assert(!go(0, "swap", 1));
assert.equal(view(s, keys[1]).highlights, null);
assert(!go(1, "card", 0));
assert(!go(0, "card", 3));
assert(!update(s, keys[0], { op: "card", index: 0, version: -1 }));
for (let p of [0, 1, 2, 3]) assert(go(p, "raise"));
assert(!go(0, "raise"));
assert(!go(1, "accept"));
assert(go(0, "fold"));
assert.deepEqual(s.score, [0, 9]);
s.score = [11, 8];
tick();
tick();
assert.equal(s.phase, "eleven");
assert.deepEqual(view(s, keys[2]).partner, s.hands[0]);
assert(!view(s, keys[1]).partner);
assert(go(0, "accept"));
tick();
assert.equal(s.stake, 3);
assert(!go(1, "raise"));
s.score = [11, 11];
s.phase = "hand";
tick();
tick();
for (let p = 0; p < 4; p++) {
  assert.deepEqual(view(s, keys[p]).mine, [null, null, null]);
  assert(!view(s, keys[p]).partner);
}
for (let n = 0; n < 40; n++) {
  go(0, "start");
  for (let j = 0; s.phase != "done"; j++) {
    assert(j < 1200);
    if (s.phase === "turn") assert(go(s.turn, "card", 0));
    else tick();
  }
  assert(Math.max(...s.score) >= 12);
  assert(view(s, keys[1]).highlights.mvps.length > 0);
  for (let i = 0; i < 4; i++) assert(go(i, "again"));
  assert.equal(s.phase, "deal");
}
console.log(
  "Room access, private hands, stale moves, escalation, 11/11, 40 full matches and rematches passed",
);

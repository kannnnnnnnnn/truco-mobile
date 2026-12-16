import assert from "node:assert/strict";
import { room, update, view } from "./rooms.mjs";
const keys = ["a", "b", "c", "d"];
let s;
function go(p, op, index) {
  return update(s, keys[p], { op, index, version: s.version });
}
function tick() {
  s.until = 1;
  assert(go(0, "poll"));
}
function start() {
  s = room();
  keys.forEach((_, i) => go(i, "join"));
  assert(!go(1, "mode", true));
  go(1, "ready", true);
  assert(go(0, "mode", true));
  assert(!s.players[1].ready);
  for (let i = 1; i < 4; i++) go(i, "ready", true);
  assert(go(0, "start"));
  tick();
  assert(!go(0, "mode", false));
  assert.equal(s.score.length, 4);
  assert(s.hands.every((h) => h.length === 3));
}
start();
assert(go(0, "raise"));
assert(!go(2, "accept"));
assert(go(1, "fold"));
assert(go(2, "accept"));
assert(go(3, "raise"));
assert(go(0, "fold"));
assert(go(2, "accept"));
tick();
assert.equal(s.turn, 2);
assert.equal(s.stake, 6);
assert(go(2, "card", 0));
assert(go(3, "card", 0));
assert.equal(s.phase, "trick");
start();
go(0, "raise");
for (let i = 1; i <= 3; i++) go(i, "fold");
assert.deepEqual(s.score, [1, 0, 0, 0]);
for (const [tricks, w] of [
  [[2, 2], 2],
  [[1, 3, 2], 1],
  [[3, 1, 1], 1],
  [[-1, 2, 3], 2],
  [[-1, -1, -1], -1],
]) {
  start();
  s.tricks = tricks;
  s.phase = "trick";
  tick();
  assert.equal(s.last.team, w);
}
for (let n = 0; n < 50; n++) {
  start();
  for (let step = 0; s.phase !== "done"; step++) {
    assert(step < 2000);
    let p = s.phase === "offer" ? s.pending[0] : s.turn;
    let v = view(s, keys[p]);
    assert(!v.partner && !v.hands);
    if (v.legal.includes("raise") && Math.random() < 0.2)
      assert(go(p, "raise"));
    else if (v.legal.includes("accept"))
      assert(go(p, Math.random() < 0.4 ? "fold" : "accept"));
    else if (v.legal.includes("card")) {
      assert(!s.folded.includes(p));
      assert(go(p, "card", 0));
    } else tick();
  }
  assert(s.score[s.last.team] >= 12);
  keys.forEach((_, i) => go(i, "again"));
  assert.deepEqual(s.score, [0, 0, 0, 0]);
}
start();
s.players[1] = s.players[2] = s.players[3] = null;
s.score = [11, 11, 11, 11];
s.phase = "hand";
tick();
tick();
assert(!s.blind && s.eleven === -1);
for (let step = 0; s.phase !== "done"; step++) {
  assert(step < 500);
  tick();
}
start();
for (const p of [0, 1, 2, 3]) assert(go(p, "raise"));
for (const p of [0, 1, 2]) assert(go(p, "accept"));
assert.equal(s.stake, 12);
tick();
assert(!go(0, "raise"));
console.log(
  "FFA passed 50 matches, folds, raises, ties, host controls and rematches",
);

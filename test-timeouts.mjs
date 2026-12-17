import assert from "node:assert/strict";
import { room, update, view } from "./rooms.mjs";
let s;
const go = (p, op, index) =>
  update(s, "p" + p, { op, index, version: s.version });
function tick() {
  s.until = 1;
  assert(go(0, "poll"));
}
function start(ffa = false) {
  s = room();
  for (let i = 0; i < 4; i++) go(i, "join");
  if (ffa) go(0, "mode", true);
  for (let i = 1; i < 4; i++) go(i, "ready", true);
  assert(go(0, "start"));
  tick();
  const v = view(s, "p0");
  assert(v.timed && v.ms > 44000 && v.ms <= 45000);
}
start();
s.vira = 8;
s.hands[0] = [36, 15, 12];
s.until = 1;
go(0, "card", 0);
assert.equal(s.phase, "turn");
assert.deepEqual(s.score, [0, 0]);
assert.deepEqual(s.played, [{ p: 0, c: 15 }]);
start();
go(0, "raise");
go(1, "raise");
tick();
assert.deepEqual(s.score, [0, 3]);
start();
s.eleven = 0;
s.phase = "eleven";
tick();
assert.deepEqual(s.score, [0, 1]);
start();
s.players[0] = null;
tick();
assert.equal(s.timedOut.length, 0);
start(true);
s.vira = 8;
s.hands[0] = [0, 4, 36];
tick();
assert.equal(s.played[0].c, 36);
assert.deepEqual(s.folded, []);
assert.equal(s.turn, 1);
tick();
tick();
assert.equal(s.played.length, 3);
start(true);
go(0, "raise");
tick();
assert.deepEqual(s.folded, [1]);
assert.equal(s.pending[0], 2);
tick();
tick();
assert.equal(s.score[0], 1);
start(true);
go(0, "card", 0);
go(1, "card", 0);
go(2, "card", 0);
tick();
assert.equal(s.phase, "trick");
assert.equal(s.played.length, 4);
console.log(
  "Human expiry, late input, bot, raise, eleven and individual timeouts passed",
);

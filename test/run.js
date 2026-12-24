const C = require('../js/core.js'), assert = require('assert');
const mk = n => { const s = C.fresh(); for (let i = 0; i < n; i++) s.players.push({ id: 'p' + i, name: 'P' + i, loss: 0 }); return s; };
// 置き方と負けの判定
assert.equal(C.judge([], 6, 4), 'tilt'); assert.equal(C.judge([], 4, 4), '');
assert.equal(C.judge([{ c: 1, k: 0 }, { c: 1, k: 0 }, { c: 1, k: 0 }], 1, 0), 'stack');
assert.equal(C.limit(0), 20); assert.equal(C.limit(10), 17); assert.equal(C.limit(99), 10);
// 抜けた人は飛ばす
let s = mk(3); C.start(s, 5); s.players[1].out = true; s.turn = 0; C.drop(s, 1); assert.equal(s.turn, 2);
assert.equal(C.drop(s, 0), false);
// 負けた人が次の先手、負け数は残る
s = mk(2); C.start(s, 5); while (s.phase === 'play') C.drop(s, 6);
assert.equal(s.players[s.loser].loss, 1); const l = s.loser; C.start(s, 6); assert.equal(s.turn, l); assert.equal(s.items.length, 0);
// クレーンは全部の列を通る
for (const n of [0, 20, 35]) { const set = new Set(); for (let t = 0; t < 6; t += .01) set.add(C.crane(t, n, 3)); assert.equal(set.size, 12); }
// 長さの目安
const len = (pick, N = 4000) => { const a = []; for (let i = 0; i < N; i++) { const s = mk(3); C.start(s, i * 7919 + 1); while (s.phase === 'play') C.drop(s, pick(s)); a.push(s.items.length); } a.sort((x, y) => x - y); return [a[N * .1 | 0], a[N / 2 | 0], a[N * .9 | 0], a[N - 1]]; };
console.log('CPU同士   10%/中央/90%/最大', len(s => C.think(s, Math.random)));
console.log('でたらめ', len(() => C.COLS[Math.random() * 12 | 0]));
console.log('ミスなし', len(s => { const k = C.kind(s.seed, s.items.length); return C.COLS.filter(c => !C.judge(s.items, c, k)).sort((a, b) => Math.abs(a) - Math.abs(b))[0] || 6; }));
console.log('OK');

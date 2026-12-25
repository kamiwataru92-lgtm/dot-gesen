const C = require('../js/core.js'), assert = require('assert');
const mk = n => { const s = C.fresh(); for (let i = 0; i < n; i++) s.players.push({ id: 'p' + i, name: 'P' + i, loss: 0 }); return s; };
const put = l => l.reduce((w, [x, k, r = 0]) => C.settle(w, { x, k, r, by: 0 }), C.world()), lean = l => Math.abs(C.lean(put(l)));
for (let a = -20; a < 20; a += .37) assert(Math.abs(C.sin(a) - Math.sin(a)) < 1e-7);
// 軸が固い：少しの偏りではほぼ動かず、いちばん重いものを端に置いても崩れない。重いものを寄せると崩れる
assert(lean([[60, 2]]) < .05); assert(lean([[150, 0]]) < .05); assert(!put([[150, 4]]).broken); assert(lean([[150, 4]]) > .2); assert.equal(put([[150, 4], [95, 4], [140, 4]]).broken !== '', true);
// まっすぐ積めば立ち、滑らない。端からはみ出すと落ちる
{ const w = put([[0, 4], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0]]); assert(!w.broken); w.b.slice(2).forEach(b => assert(Math.abs(b.x) < 3 && Math.abs(b.a) < .03)); }
{ const w = put([[150, 4]]); assert(Math.abs(w.b[2].x - 150) < 6); } assert.equal(put([[195, 2]]).broken, 'fall');
// 途中から作り直しても、続けて計算したものと同じになる
{ const l = [[-80, 3], [90, 2], [10, 1, 1], [-60, 4], [70, 4], [0, 2]].map(([x, k, r = 0]) => ({ x, k, r, by: 0 })), pos = w => w.b.map(b => [b.x, b.y, b.a]), a = pos(l.reduce((w, i) => C.settle(w, i), C.world())); l.forEach((_, i) => C.build(l.slice(0, i + 1))); assert.deepEqual(pos(C.build(l)), a); C.build([]); assert.deepEqual(pos(C.build(l)), a);
  let w = C.world(); l.forEach(i => { w = C.add(C.copy(w), i); while (!C.run(w)); }); assert.deepEqual(pos(w), a); }
// 抜けた人は飛ばす。変な手は受け取らない。負けた人が次の先手で、負け数は残る
let s = mk(3); C.start(s, 5); s.players[1].out = true; s.turn = 0; C.move(s, { x: 0, r: 0 }); assert.equal(s.turn, 2);
for (const c of [null, 3, { x: NaN }, { x: '1' }]) assert.equal(C.move(s, c), false); C.move(s, { x: 9999, r: 7 }); assert.deepEqual([s.items[1].x, s.items[1].r], [C.EDGE, 1]);
s = mk(2); C.start(s, 5); while (s.phase === 'play') C.move(s, { x: 150, r: 0 }); assert.equal(s.players[s.loser].loss, 1); const l = s.loser; C.start(s, 6); assert.equal(s.turn, l); assert.equal(s.items.length, 0); assert.equal(C.move(s, { x: 0 }), true);
// 長さの目安
const len = (pick, N) => { const a = []; for (let i = 0; i < N; i++) { const s = mk(3); C.start(s, i * 7919 + 1); while (s.phase === 'play' && s.items.length < 60) C.move(s, pick(s)); a.push(s.items.length); } a.sort((x, y) => x - y); return [.1, .5, .9].map(q => a[N * q | 0]).join('/') + ' 最大' + a[N - 1]; };
console.log('CPU同士 10%/中央/90%', len(s => C.think(s, Math.random), 12)); console.log('でたらめ', len(() => ({ x: Math.random() * 300 - 150, r: 0 }), 40)); console.log('OK');

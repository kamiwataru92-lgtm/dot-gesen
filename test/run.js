const C = require('../js/core.js'), assert = require('assert');
const mk = n => { const s = C.fresh(); for (let i = 0; i < n; i++) s.players.push({ id: 'p' + i, name: 'P' + i, win: 0 }); return s; };
const put = l => l.reduce((w, [x, k, a = 0, y]) => C.settle(w, { x, k, a, y, by: 0 }), C.world()), lean = l => Math.abs(C.lean(put(l)));
for (let a = -20; a < 20; a += .37) assert(Math.abs(C.sin(a) - Math.sin(a)) < 1e-7);
// 軸が固い：少しの偏りではほぼ動かず、いちばん重いものを端に置いても崩れない。重いものを寄せると崩れる
assert(lean([[60, 2]]) < .05); assert(lean([[150, 0]]) < .05); assert(!put([[150, 4]]).broken); assert(lean([[150, 4]]) > .2); assert.equal(put([[150, 4], [95, 4], [140, 4]]).broken !== '', true);
// 高い所から落としても、1個では崩れず、置いたときとほとんど変わらない
for (const k of [0, 1, 2, 3, 4]) for (const x of [60, 140]) { const a = lean([[x, k]]), b = lean([[x, k, 0, -190]]); assert(b < a + .08 && b < .6, [k, x, a, b].join()); }
// まっすぐ積めば立ち、滑らない。端からはみ出すと落ちる
{ const w = put([[0, 4], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0]]); assert(!w.broken); w.b.slice(2).forEach(b => assert(Math.abs(b.x) < 3 && Math.abs(b.a) < .03)); }
{ const w = put([[150, 4]]); assert(Math.abs(w.b[2].x - 150) < 6); } assert.equal(put([[195, 2, 0, -60]]).broken, 'fall');
// 途中から作り直しても、続けて計算したものと同じになる
{ const l = [[-80, 3], [90, 2], [10, 1, 157], [-60, 4], [70, 4], [0, 2]].map(([x, k, a = 0]) => ({ x, k, a, by: 0 })), pos = w => w.b.map(b => [b.x, b.y, b.a]), a = pos(l.reduce((w, i) => C.settle(w, i), C.world())); l.forEach((_, i) => C.build(l.slice(0, i + 1))); assert.deepEqual(pos(C.build(l)), a); C.build([]); assert.deepEqual(pos(C.build(l)), a);
  let w = C.world(); l.forEach(i => { w = C.add(C.copy(w), i); while (!C.run(w)); }); assert.deepEqual(pos(w), a); }
// 番が替わるときには止まっている。次の重りが触れるまで、前の分の傾きは進まない
{ let n = 0, moved = 0; for (let g = 0; g < 25; g++) { let w = C.world(); for (let i = 0; i < 14; i++) { const k = C.kind(g, i), l = C.lean(w), x = Math.round(-l * 180 / C.KINDS[k].w + (C.rnd(g + 99, i) - .5) * 230), it = Object.assign(C.fix(w, { x }, k), { k, by: 0 });
    const f = C.add(C.copy(w), it), a0 = f.b[0].a; while (f.fly) C.step(f); assert.equal(f.b[0].a, a0); assert(!f.broken);
    w = C.settle(w, it); if (w.broken) break; assert(w.b[0].w === 0); n++; const q = C.copy(w); for (let j = 0; j < 180 && !q.broken; j++) C.step(q); if (q.broken || Math.abs(q.b[0].a - w.b[0].a) > .01) moved++; } }
  assert(n > 100 && moved / n < .04, moved + '/' + n); }
// はなした勢いは残るが、大きすぎる値や変な値は受け取らない
{ const w = C.world(), f = C.fix(w, { x: 0, vx: 9999, w: -9999 }, 1); assert.deepEqual([f.vx, f.w], [110, -500]); const g = C.fix(w, { x: 0, vx: 'a', w: NaN }, 1); assert.deepEqual([g.vx, g.w], [0, 0]); const go = vx => C.settle(w, { x: 0, y: -120, a: 0, vx, w: 0, k: 1, by: 0 }).b[2].x; assert(go(80) > go(0) + 15); }
// 積んである重りの中や下には置けない
{ const w = put([[0, 4]]), y = C.limit(w, 0, 0, 0); assert(y < -45 && y > -62, y); assert.equal(C.fix(w, { x: 0, y: 30, a: 0 }, 0).y, y); assert(C.limit(w, 100, 0, 0) > y); }
// 抜けた人は飛ばす。変な手は受け取らない。負けた人が次の先手で、負け数は残る
let s = mk(3); C.start(s, 5); s.players[1].out = true; s.turn = 0; C.move(s, { x: 0 }); assert.equal(s.turn, 2);
for (const c of [null, 3, { x: NaN }, { x: '1' }]) assert.equal(C.move(s, c), false); { const w = C.build(s.items), low = C.limit(w, C.EDGE, 0, C.next(s)); C.move(s, { x: 9999, y: 999, a: 'x' }); const i = (s.prev || s.items)[1]; assert.deepEqual([i.x, i.y, i.a], [C.EDGE, low, 0]); }
s = mk(2); C.start(s, 5); while (s.phase === 'play') C.move(s, { x: 150 }); assert.equal(s.players[s.winner].win, 1); assert.notEqual(s.winner, s.loser); const l = s.loser; C.start(s, 6); assert.equal(s.turn, l); assert.equal(s.items.length, 0); assert.equal(C.move(s, { x: 0 }), true);
// 4人：1人ずつ脱落して、最後の1人が勝つ。崩れるたびに新しいシーソーになる
s = mk(4); C.start(s, 8); { let rounds = 0; while (s.phase === 'play') { const n = C.alive(s), who = s.turn; assert(!s.players[who].dead); C.move(s, { x: 150 }); if (C.alive(s) < n) { rounds++; assert.equal(s.players[who].dead, n); if (s.phase === 'play') { assert.equal(s.items.length, 0); assert(s.prev.length > 0); assert.notEqual(s.turn, who); } } } assert.equal(rounds, 3); assert.deepEqual(s.players.map(p => p.dead).sort(), [0, 2, 3, 4]); assert.equal(s.players[s.winner].dead, 0); C.start(s, 9); assert(s.players.every(p => !p.dead)); }
// CPU だけが残ったら終わる。残り1人になる退出では、残った人が勝つ
s = mk(3); s.players[1].cpu = s.players[2].cpu = 1; C.start(s, 5); s.turn = 0; while (s.phase === 'play' && !s.players[0].dead) { if (s.turn) { s.turn = 0; } C.move(s, { x: 150 }); } assert.deepEqual([s.phase, s.winner, s.players[0].dead], ['over', null, 3]);
s = mk(3); C.start(s, 5); s.players[0].dead = 2; s.players[1].out = true; assert.equal(C.alive(s), 1); C.close(s); assert.deepEqual([s.phase, s.winner, s.why], ['over', 2, 'left']);
// 長さの目安（崩れるまでの1回分）
const len = (pick, N) => { const a = []; for (let i = 0; i < N; i++) { const s = mk(3); C.start(s, i * 7919 + 1); while (s.phase === 'play' && !s.round && s.items.length < 60) C.move(s, pick(s)); a.push((s.prev || s.items).length); } a.sort((x, y) => x - y); return [.1, .5, .9].map(q => a[N * q | 0]).join('/') + ' 最大' + a[N - 1]; };
console.log('CPU同士 10%/中央/90%', len(s => C.think(s, Math.random), 12)); console.log('でたらめ', len(() => ({ x: Math.random() * 300 - 150 }), 40)); console.log('OK');

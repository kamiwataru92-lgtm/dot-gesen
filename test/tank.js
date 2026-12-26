const T = require('../js/tank.js'), assert = require('assert'), DT = 1 / 60;
const run = (w, sec, inp = []) => { const ev = []; for (let t = 0; t < sec && !w.over; t += DT) { T.step(w, DT, inp); ev.push(...w.ev); } return ev; };
// 迷路：同じ種なら同じ、全部のマスへ行ける、行き止まりは少ない、出発地点は離れていて互いに見えない
let dead = 0, cells = 0, close = 99, seen = 0;
for (let n = 2; n <= 8; n++) for (let s = 0; s < 60; s++) {
  const m = T.maze(s * 977 + n, n); if (s < 3) assert.deepEqual(m, T.maze(s * 977 + n, n)); assert(T.field(m, 0).every(d => d >= 0)); assert.equal(new Set(m.starts).size, n);
  m.open.forEach(o => { cells++; if ([1, 2, 4, 8].filter(b => o & b).length === 1) dead++; }); const p = m.starts.map(c => ({ x: c % m.N + .5, y: Math.floor(c / m.N) + .5 }));
  p.forEach((a, i) => p.forEach((b, j) => { if (j <= i) return; const d = Math.hypot(a.x - b.x, a.y - b.y); close = Math.min(close, d); if (d < 5 && T.sees(m, a, b)) seen++; }));
  m.rings.forEach((q, k) => { if (k) assert(Math.hypot(q.x - m.rings[k - 1].x, q.y - m.rings[k - 1].y) <= m.rings[k - 1].r - q.r + 1e-6); }); const e = m.rings[m.rings.length - 1]; assert(Math.hypot(e.x - m.yards[0].x, e.y - m.yards[0].y) < 1e-6);
}
console.log('行き止まり', (dead / cells * 100).toFixed(1) + '%', '出発地点の近さ', close.toFixed(1), '近くて見える組', seen); assert(dead / cells < .05 && close > 2.5);
// 弾：1回だけはね返り、壁を抜けない
for (let s = 0; s < 40; s++) { const m = T.maze(s, 4); for (let k = 0; k < 40; k++) { const c = (s * 31 + k * 7) % (m.N * m.N), q = T.path(m, c % m.N + .5, Math.floor(c / m.N) + .5, k * .397); assert(q.segs.length <= 2); for (let d = 0; d < q.len; d += .05) { const p = T.spot(q, d); assert(!m.walls.some(b => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1)); } } }
const field = () => { const w = T.make(5, [0, 0, 0]); w.t = 0; const q = w.m.yards[0]; Object.assign(w.p[0], { x: q.x - 1, y: q.y }); Object.assign(w.p[1], { x: q.x + 1, y: q.y }); return w; };
// 3回当たると脱落。当たった直後は続けて当たらない。自分の弾は、はね返ってからだけ当たる
let w = field(); T.fire(w, 0, 0); run(w, .7); assert.equal(w.p[1].hp, 2); assert.equal(w.p[0].hp, 3); T.fire(w, 0, 0); run(w, .5); assert.equal(w.p[1].hp, 2);
for (let i = 0; i < 2; i++) { run(w, 1.3); T.fire(w, 0, 0); run(w, .6); } assert(w.p[1].dead); assert.deepEqual([w.p[1].rank, w.p[0].kills, w.over], [3, 1, false]);
{ const m = field(); const far = m.m.N - .5; Object.assign(m.p[0], { x: .5, y: .5 }); Object.assign(m.p[1], { x: far, y: far }); Object.assign(m.p[2], { x: far, y: far - 1 }); T.fire(m, 0, Math.PI); const e = run(m, .8); assert(e.some(x => x.t === 'hit' && x.who === 0 && x.by === 0)); }
// 走っても壁や戦車を抜けない
w = T.make(8, [0, 0, 0, 0]); w.t = 0; for (let i = 0; i < 1500; i++) { T.step(w, DT, w.p.map((_, k) => ({ go: Math.floor(i / 40) * 1.7 + k, mag: 1 }))); w.p.forEach(p => assert(!w.m.walls.some(b => Math.hypot(p.x - Math.max(b.x0, Math.min(b.x1, p.x)), p.y - Math.max(b.y0, Math.min(b.y1, p.y))) < T.R - .06))); if (w.p.some(p => p.hp < 3)) break; }
// だれも動かず撃たなくても、円で必ず決着する
for (let s = 0; s < 6; s++) { w = T.make(s, [0, 0]); run(w, 400); assert(w.over && w.winner >= 0 && w.p[w.winner].hp > 0); if (!s) console.log('全員が止まったまま', Math.round(w.t) + '秒で決着'); assert(w.t < 180); }
// オンライン：遅れて見えている人は、その人の画面の時刻で当たりを決める
w = field(); w.p[1].see = -.2; T.fire(w, 0, 0); for (let i = 0; i < 24; i++) { w.p[1].see = w.t - .2; T.step(w, DT, []); } assert.equal(w.p[1].hp, 3); for (let i = 0; i < 24; i++) { w.p[1].see = w.t - .2; T.step(w, DT, []); } assert.equal(w.p[1].hp, 2);
{ w = T.make(3, Array(8).fill(true)); run(w, 12); const m = JSON.parse(JSON.stringify(T.pack(w, []))); assert(T.okPack(m, 8) && !T.okPack(m, 7) && !T.okPack({ T: 1, p: [], s: [], e: [] }, 8)); const u = T.unpack(T.make(3, Array(8).fill(false)), m); assert.deepEqual(u.p.map(p => p.hp), w.p.map(p => p.hp)); assert.equal(u.shots.length, w.shots.length); console.log('1回の通信', JSON.stringify(m).length + '文字'); }
{ const s = T.start(Object.assign(T.fresh(), { players: [{ id: 'a' }, { id: 'b' }], bots: 8 }), 3); assert.deepEqual(s.w.p.map(p => p.cpu), [false, false, true, true, true, true, true, true]); assert.equal(s.n, 8); }
// CPU 同士の長さ
for (const [n, k] of [[2, 30], [4, 24], [8, 12]]) { const L = [], win = Array(n).fill(0); for (let i = 0; i < k; i++) { const w = T.make(i * 7919 + 3, Array(n).fill(true)); run(w, 300); assert(w.over); assert(w.p.every(p => Number.isFinite(p.x + p.y))); L.push(w.t); win[w.winner]++; } L.sort((a, b) => a - b); console.log(n + '台', '秒 最短/中央/最長', [0, k >> 1, k - 1].map(i => Math.round(L[i])).join('/'), '勝ち', win.join('/')); }
console.log('OK');

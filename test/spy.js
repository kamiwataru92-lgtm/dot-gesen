const S = require('../js/spy.js'), assert = require('assert'), DT = 1 / 30;
const still = (w, sec, inp = []) => { for (let i = 0; i < sec / DT && !w.over; i++) S.step(w, DT, inp); };
const hold = cpus => { const w = S.make(3, cpus); w.a.forEach(a => { a.wait = 1e9; if (a.who < 0) { a.x = 40; a.y = 860; } }); return w; };
// 1種類にスパイは1匹ずつ。同じ種なら同じ結果
let w = S.make(1, [false, true, true, true]); assert.equal(w.a.length, 28); assert.equal(new Set(w.p.map(p => p.sp)).size, 4); w.p.forEach((p, i) => assert.equal(w.a[p.a].who, i));
{ const a = S.make(9, [true, true, true, true]), b = S.make(9, [true, true, true, true]); still(a, 40); still(b, 40); assert.deepEqual(a, b); }
// ミッション：場所で2秒止まれば弾が増え、間に合わなければ変装がはがれる
w = hold([false, false]); const [p, q] = w.p, A = S.body(w, 0), B = S.body(w, 1); still(w, 7.1); assert(p.ms && q.ms);
Object.assign(A, S.SPOTS[p.ms.s], { name: undefined }); Object.assign(B, { x: 450, y: 600 }); still(w, 2.2); assert.equal(p.ms, null); assert.equal(p.ammo, 3); still(w, 13.5); assert(S.bare(w, 1)); assert(!S.bare(w, 0)); still(w, 5.2); assert(!S.bare(w, 1));
// 本物を撃つと変装がはがれ、スパイを撃つと勝ち
w = hold([false, false]); const a = S.body(w, 0), b = S.body(w, 1), n = w.a.find(x => x.who < 0); Object.assign(a, { x: 300, y: 300, dir: 0 }); Object.assign(n, { x: 400, y: 305 }); Object.assign(b, { x: 300, y: 450 });
assert.equal(S.aim(w, 0), n); assert(S.fire(w, 0)); assert(!S.fire(w, 0)); still(w, 1.3); assert(n.gone && S.bare(w, 0) && !w.over); a.dir = Math.PI / 2; assert(S.fire(w, 0)); still(w, .6); assert.deepEqual([w.over, w.winner, w.p[1].rank, w.p[0].hits], [true, 0, 2, 1]);
// 知らせが、次のコマに持ちこされて消えたりしない
w = hold([false, false]); S.step(w, DT, [{ go: null, fire: true }]); assert.deepEqual(w.ev.map(e => e.t), ['shot']); { let n = 0; for (let i = 0; i < 300; i++) { S.step(w, DT, []); n += w.ev.filter(e => e.t === 'mission').length; } assert.equal(n, 1); }
// 送る内容に、ほかのスパイの正体が入らない（変装がはがれたときだけ見える）
w = S.make(5, [false, false, true, true]); w.p[2].ammo = 3; { const m = S.pack(w, 1, [{ n: 1, t: 'shot', x: 1, y: 2, by: 0, id: w.p[0].a }, { n: 2, t: 'done', by: 0 }]); assert(S.okPack(JSON.parse(JSON.stringify(m)))); assert.deepEqual(m.p.map(p => p[2]), [-1, w.p[1].a, -1, -1]); assert.equal(m.p[2][4], 0); assert.equal(m.e.length, 1); assert(m.e[0].by === undefined && m.e[0].id === undefined);
  const u = S.unpack(m); assert.equal(u.a.filter(a => a.who >= 0).length, 1); assert.equal(u.a[w.p[1].a].who, 1); w.p[0].bare = 3; assert.equal(S.pack(w, 1, []).p[0][2], w.p[0].a); }
assert(!S.okPack({ T: 1, N: 1, a: [], s: [], p: [], e: [] })); { const s = S.start(Object.assign(S.fresh(), { players: [{ id: 'a' }, { id: 'b' }] }), 3); assert.deepEqual(s.w.p.map(p => p.cpu), [false, false, true, true]); }
// 長さと公平さ（CPU 4人）
const len = [], win = [0, 0, 0, 0]; let draw = 0, wrong = 0, miss = 0, done = 0; const N = 80;
for (let i = 0; i < N; i++) { w = S.make(i * 7919, [true, true, true, true]); while (!w.over) { S.step(w, DT, []); w.ev.forEach(e => { if (e.t === 'wrong') wrong++; if (e.t === 'miss') miss++; if (e.t === 'done') done++; }); } assert(w.a.every(a => Number.isFinite(a.x + a.y))); len.push(w.t); if (w.winner == null) draw++; else win[w.winner]++; }
len.sort((x, y) => x - y); console.log('秒 10%/中央/90%', [.1, .5, .9].map(q => Math.round(len[N * q | 0])).join('/'), '引き分け', draw, '勝ち', win.join('/'), '1回あたり 誤射', (wrong / N).toFixed(1), '成功', (done / N).toFixed(1), '失敗', (miss / N).toFixed(1));
assert(draw / N < .1); console.log('OK');

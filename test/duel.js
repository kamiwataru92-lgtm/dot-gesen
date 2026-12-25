const D = require('../js/duel.js'), assert = require('assert'), DT = 1 / 60;
const run = (w, sec, inp = [], ev = []) => { for (let t = 0; t < sec && !w.over; t += DT) { D.step(w, DT, inp); ev.push(...w.ev); } return ev; };
const fresh = () => { const w = D.make(1, [0, 0]); run(w, D.READY + .05); return w; };
// 始まる前は撃てない。道の端より外へは行けない
let w = D.make(1, [0, 0]); assert(!D.fire(w, 0)); run(w, D.READY + 2, [{ mv: 1 }, { mv: -1 }]); assert.equal(w.p[0].x, D.EDGE); assert.equal(w.p[1].x, -D.EDGE);
// 止まっていれば当たる。撃たれてから少し遅れて横に走っても、よけられる
w = fresh(); D.fire(w, 0); let e = run(w, 1); assert.equal(w.p[1].hp, 2); assert(e.some(x => x.t === 'hit'));
w = fresh(); D.fire(w, 0); run(w, .35); e = run(w, .6, [{}, { mv: 1 }]); assert.equal(w.p[1].hp, 3); assert(e.some(x => x.t === 'near' && x.who === 1));
// 当たった直後は続けて当たらない
w = fresh(); D.fire(w, 0); run(w, .4); D.fire(w, 0); run(w, 1); assert.equal(w.p[1].hp, 2);
// 盾：防げる、撃てない、遅い、使いすぎると割れて、直る
w = fresh(); D.fire(w, 0); e = run(w, .8, [{}, { guard: true, fire: true }]); assert.equal(w.p[1].hp, 3); assert.equal(w.p[1].ammo, D.AMMO); assert(e.some(x => x.t === 'block')); w = fresh(); run(w, .5, [{ mv: 1 }, { mv: 1, guard: true }]); assert(w.p[1].x < w.p[0].x / 2);
w = fresh();
w = fresh(); e = run(w, 7, [{}, { guard: true }]); assert(e.some(x => x.t === 'break')); w = fresh(); w.p[1].plate = .1; run(w, .4, [{}, { guard: true }]); assert(!D.canGuard(w.p[1])); run(w, D.BROKEN); assert(D.canGuard(w.p[1]));
// 弾：5発で切れ、時間で戻る
w = fresh(); run(w, 1.7, [{ fire: true }, { x: 3 }]); assert(w.p[0].ammo < 2); run(w, 6); assert.equal(w.p[0].ammo, D.AMMO);
// 3回で勝ち、時間切れは体力の多い方
w = fresh(); for (let i = 0; i < 3; i++) { D.fire(w, 1); run(w, 2.2); } assert.deepEqual([w.over, w.winner, w.p[0].hp], [true, 1, 0]);
w = fresh(); w.p[0].hp = 2; w.t = D.END - .1; run(w, 1); assert.equal(w.winner, 1); w = fresh(); w.t = D.END - .1; run(w, 1); assert(w.over && w.winner === null);
// オンライン：相手の画面で届いた時の位置で決める。届かなくなっても待ちすぎない
w = fresh(); w.p[1].see = w.t - .2; D.fire(w, 0); const keep = () => { w.p[1].see = w.t - .2; }; for (let i = 0; i < 39; i++) { keep(); D.step(w, DT, []); } assert.equal(w.p[1].hp, 3); for (let i = 0; i < 24; i++) { keep(); D.step(w, DT, [{}, { mv: 1 }]); } assert.equal(w.p[1].hp, 3);
w = fresh(); w.p[1].see = w.t; D.fire(w, 0); run(w, 1.4); assert.equal(w.p[1].hp, 2);
{ const m = JSON.parse(JSON.stringify(D.pack(w, []))); assert(D.okPack(m)); assert.equal(D.unpack(m).p[1].hp, 2); assert(!D.okPack({ T: 1, p: [[1], [2]], s: [], e: [] })); }
// CPU：強さの順に勝ち、同じ強さなら五分。人が1人のときの長さも見る
const play = (a, b, n = 200) => { const W = [0, 0], L = []; let blocks = 0; for (let i = 0; i < n; i++) { const w = D.make(i * 7919 + 1, [a, b]); while (!w.over) { D.step(w, DT, []); w.ev.forEach(e => { if (e.t === 'block') blocks++; }); } assert(w.p.every(p => Number.isFinite(p.x))); if (w.winner != null) W[w.winner]++; L.push(w.t); } L.sort((x, y) => x - y); console.log(a + ' 対 ' + b, '勝ち', W.join('/'), '秒', Math.round(L[n / 2]), '盾', (blocks / n).toFixed(1)); return { r: W[0] / n, blocks }; };
[1, 2, 3].forEach(k => { const o = play(k, k); assert(Math.abs(o.r - .5) < .12); assert(o.blocks > 0); }); assert(play(2, 1).r > .7); assert(play(3, 2).r > .7); console.log('OK');

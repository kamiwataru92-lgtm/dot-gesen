const G = require('../js/gacha.js'), assert = require('assert');
let s = G.fresh(); assert.equal(G.pull(s, 1), null); assert.equal(s.coin, 0);
// 10連は必ずSR以上が1つ、支払いは1000枚
for (let i = 0; i < 3000; i++) { s = G.fresh(); s.coin = 1000; const o = G.pull(s, 10); assert(o.some(x => x.p.r !== 'R')); assert.equal(s.coin, o.reduce((a, x) => a + x.back, 0)); }
// 天井：SSRを引けない乱数でも50回目に出る
s = G.fresh(); let n = 0, r; do { s.coin = 100; r = G.pull(s, 1, () => .99)[0].p.r; n++; } while (r !== 'SSR'); assert.equal(n, 50); assert.equal(s.miss, 0);
// 単発の確率（天井の影響を除く）
const c = { R: 0, SR: 0, SSR: 0 }; for (let i = 0; i < 200000; i++) { s = G.fresh(); s.coin = 100; c[G.pull(s, 1)[0].p.r]++; }
assert(Math.abs(c.SSR / 2000 - 3) < .2 && Math.abs(c.SR / 2000 - 17) < .4); console.log('確率', c);
// 報酬は1試合に1回
s = G.fresh(); assert.equal(G.reward(s, 'a', false, 9), 30); assert.equal(G.reward(s, 'a', false, 9), null); assert.equal(G.reward(s, 'b', true, 9), 10); assert.equal(G.reward(s, 'c', false, 3), 0); assert.equal(s.coin, 40);
// 壊れた保存データ
assert.equal(G.fix({ coin: -5, eq: ['x', 4], own: { '1-4': 1, zz: 3 } }).coin, 0); assert.deepEqual(G.fix({ eq: [9, 4], own: { '1-4': 1 } }).eq, [0, 4, 0, 0, 0]); assert.deepEqual(G.fix(null), G.fresh());
console.log('OK');

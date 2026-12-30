const G = require('../js/gacha.js'), assert = require('assert');
let s = G.fresh(); assert.equal(G.pull(s, 1), null); assert.equal(s.coin, 0);
// 10連は必ずSR以上が1つ、支払いは1000枚
for (let i = 0; i < 3000; i++) { s = G.fresh(); s.coin = 1000; const o = G.pull(s, 10); assert(o.some(x => x.p.r !== 'R')); assert.equal(s.coin, o.reduce((a, x) => a + x.back, 0)); }
// 天井：SSRを引けない乱数でも50回目に出る
s = G.fresh(); let n = 0, r; do { s.coin = 100; r = G.pull(s, 1, () => .99)[0].p.r; n++; } while (r !== 'SSR'); assert.equal(n, 50); assert.equal(s.miss, 0);
// 単発の確率（天井の影響を除く）
const c = { R: 0, SR: 0, SSR: 0, UR: 0, EPIC: 0, LEGENDARY: 0, MYTHIC: 0, USSR: 0, GOAT: 0 }; for (let i = 0; i < 200000; i++) { s = G.fresh(); s.coin = 100; c[G.pull(s, 1)[0].p.r]++; }
assert(Math.abs(Object.values(G.RATE).reduce((a, b) => a + b) - 100) < 1e-9 && G.RATE.R / G.PRIZES.filter(p => p.r === 'R').length > G.EACH.SR); Object.entries(c).forEach(([r, n]) => assert(Math.abs(n / 2000 - G.RATE[r]) < .03 + Math.sqrt(G.RATE[r]) * .06, r)); console.log('確率', c);
// 報酬は1試合に1回
s = G.fresh(); assert.equal(G.reward(s, 'a', false, 9), 30); assert.equal(G.reward(s, 'a', false, 9), null); assert.equal(G.reward(s, 'b', true, 9), 10); assert.equal(G.reward(s, 'c', false, 3), 0); assert.equal(s.coin, 40);
// 壊れた保存データ
assert.equal(G.fix({ coin: -5, eq: ['x', 4], own: { '1-4': 1, zz: 3 } }).coin, 0); assert.deepEqual(G.fix({ eq: [9, 4], own: { '1-4': 1 } }), { ...G.fresh(), own: { '1-4': 1 } }); assert(G.PRIZES.every(p => p.k === 5));      // なくした重りの絵柄は使えないが、持っていた記録は消さない
 assert.deepEqual(G.fix(null), G.fresh());
// アカウントとの合わせ方：2台で別々に増減しても、消えず、二重にもならない
{
  const M = G.merge, mk = (coin, own = {}, eq = [0, 0, 0, 0, 0, 0], o = {}) => G.fix({ coin, own, eq, ...o });
  let acc = M(null, mk(500, { '5-24': 1 }, [0, 0, 0, 0, 0, 24], { gift: true, miss: 7 }), null); assert.deepEqual([acc.coin, acc.own, acc.eq[5], acc.gift, acc.miss], [500, { '5-24': 1 }, 24, true, 7]);
  const blank = M(acc, G.fresh(), null); assert.deepEqual(blank, acc);      // 入れ直した端末は、そのまま元に戻る
  const base = acc, a = mk(400, { '5-24': 1, '5-13': 1 }, [0, 0, 0, 0, 0, 13], { gift: true, miss: 8 }), b = mk(530, { '5-24': 2 }, [0, 0, 0, 0, 0, 24], { gift: true, miss: 7 });
  acc = M(acc, a, base); acc = M(acc, b, base); assert.deepEqual([acc.coin, acc.own, acc.eq, acc.miss], [430, { '5-24': 2, '5-13': 1 }, [0, 0, 0, 0, 0, 13], 8]);
  assert.deepEqual(M(acc, acc, acc), acc); assert.equal(M(mk(50), mk(0), mk(100)).coin, 0); assert.equal(M({ coin: 'x', own: 3 }, mk(5), null).coin, 5);
}
assert.deepEqual(G.fix({ own: { '5-99': 2, zz: 1 }, eq: [0, 0, 0, 0, 0, 99] }), { ...G.fresh(), own: { '5-99': 2 } });      // 古い画面でも、新しい景品は消えない
// アイコン：景品の数と絵の数が合い、画像ファイルもある
const I = require('../js/icons.js'); assert.deepEqual([...G.PRIZES.filter(p => p.k === 5).map(p => p.n), ...Object.values(G.FORM)].sort((a, b) => a - b), Array.from({ length: I.COUNT - 1 }, (_, i) => i + 1));
for (let i = 0; i < I.COUNT; i++) { assert(I.pixels(i).every(c => /^#[0-9a-f]{3,6}$/.test(c)), i); assert(require('fs').statSync(__dirname + '/../icons/' + i + '.png').size > 200); }
console.log('OK');
s = G.fresh(); s.coin = 100; s.miss = 20; assert.equal(G.pull(s, 1, () => (G.RATE.USSR + G.RATE.GOAT + G.RATE.MYTHIC + G.RATE.LEGENDARY + G.RATE.EPIC + .1) / 100)[0].p.r, 'UR'); assert.equal(s.miss, 0);      // UR でも天井の数え直し
// 境目ちょうどの前後で、レア度が正しく切りかわる。どのレア度にも景品がある
{ let sum = 0; for (const [r, v] of Object.entries(G.RATE)) { for (const x of [sum + .001, sum + v - .001]) { s = G.fresh(); s.coin = 100; assert.equal(G.pull(s, 1, () => x / 100)[0].p.r, r); s = G.fresh(); s.coin = 100; s.miss = 49; assert.equal(G.pull(s, 1, () => x / 100)[0].p.r, G.TOP.includes(r) ? r : 'SSR'); } sum += v; } }
// UR は1種ずつ、同じ0.5%で出る
{ const u = {}; for (let i = 0; i < 400000; i++) { s = G.fresh(); s.coin = 100; const { p } = G.pull(s, 1)[0]; if (p.r === 'UR') u[p.name] = (u[p.name] || 0) + 1; } console.log('UR 1種ずつ(%)', Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v / 4000]))); assert.equal(Object.keys(u).length, G.PRIZES.filter(p => p.r === 'UR').length); Object.values(u).forEach(v => assert(Math.abs(v / 4000 - .5) < .07)); }
// アプリのアイコン：分ける前の保存は同じ絵を引きつぐ。持っていない絵、写真、絵文字は使えない。2台で合わせても別々のまま
{
  const own = { '5-8': 1, '5-9': 1, '5-13': 1, '5-24': 1 }, f = (icon, app) => G.fix({ own, eq: [0, 0, 0, 0, 0, icon], ...(app === undefined ? {} : { app }) }).app;
  assert.deepEqual([f(8), f(13), f(24), f(8, 9), f(8, 0), f(8, 13), f(8, 24), f(8, 7), f(8, 'x')], [8, 0, 0, 9, 0, 0, 0, 0, 0]);
  assert.deepEqual([8, 13, 24].map(n => G.fix({ own, eq: [0, 0, 0, 0, 0, n] }).eq[5]), [0, 13, 24]);      // ドット絵はプレイヤー用には使えない
  for (let i = 0; i < I.COUNT; i++) assert.equal(G.canApp(i), !I.hidden(i), i);
  const base = G.fix({ own, eq: [0, 0, 0, 0, 0, 8] }), a = G.fix({ own, eq: [0, 0, 0, 0, 0, 13], app: 8 }), b = G.fix({ own, eq: [0, 0, 0, 0, 0, 8], app: 9 }), r = G.merge(G.merge(base, a, base), b, base); assert.deepEqual([r.eq[5], r.app], [13, 9]);
}
// 2回目で姿が変わる景品：1回目は凍ったまま、2回目で変わり、3回目からはそのまま。2台で1回ずつ引いて合わせても変わる
{
  const at = G.PRIZES.filter(p => p.r === 'EPIC').findIndex(p => p.id === '5-47'), x = (G.RATE.USSR + G.RATE.GOAT + G.RATE.MYTHIC + G.RATE.LEGENDARY + .1) / 100, got = []; s = G.fresh(); s.coin = 300;
  for (let i = 0; i < 3; i++) { let c = 0; const [o] = G.pull(s, 1, () => c++ ? (at + .5) / G.PRIZES.filter(p => p.r === 'EPIC').length : x); assert.equal(o.p.id, '5-47'); got.push([o.isNew, o.n, o.evo]); }
  assert.deepEqual(got, [[true, 47, false], [false, 48, true], [false, 48, false]]);
  const one = G.fix({ own: { '5-47': 1 }, eq: [0, 0, 0, 0, 0, 47] }), m = G.merge(one, one, G.fresh()); assert.equal(G.look(one, 5, 47), 47); assert.equal(G.look(m, 5, 47), 48); assert.equal(m.eq[5], 47); assert.equal(G.look({ own: { '5-8': 5 } }, 5, 8), 8);
}

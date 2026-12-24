const G = require('../js/gomoku.js'), assert = require('assert');
const mk = n => { const s = G.fresh(); for (let i = 0; i < n; i++) s.players.push({ id: 'p' + i, name: 'P' + i, win: 0 }); return s; };
const at = (s, x, y) => y * s.size + x;
// 人数ごとの盤と、打つ順の色
for (const [n, size, need] of [[2, 15, 5], [3, 13, 4], [4, 15, 4]]) { const s = G.start(mk(n), 1); assert.deepEqual([s.size, s.need], [size, need]); assert.equal(s.players[s.turn].k, 0); assert.equal(s.players[G.nextTurn(s, s.turn)].k, 1); }
// 4方向すべてと、最後に間を埋めた場合。端をまたいだ並びは数えない
const row = (cells, c, need = 5) => { const b = new Array(225).fill(-1); cells.forEach(i => { b[i] = 0; }); return G.lineAt(b, 15, need, c); };
for (const d of [1, 15, 16, 14]) { const l = [0, 1, 2, 3, 4].map(i => 37 + d * i); assert.equal(row(l, l[2]).length, 5); assert.equal(row(l.slice(1), l[2]), null); assert.equal(row(l.slice(1), l[2], 4).length, 4); }
assert.equal(row([13, 14, 15, 16, 17], 15), null); assert.equal(row([0, 1, 2, 3, 4, 5], 3).length, 6);
// 置けない場所と、終わったあと
let s = G.start(mk(2), 0); assert(G.move(s, 0)); const tk = s.tk;
for (const c of [0, -1, 225, 1.5, '3', null]) assert.equal(G.move(s, c), false); assert.equal(s.tk, tk);
// 勝ちと、次の先手（2人なら負けた人）
s = G.start(mk(2), 0); for (let i = 0; i < 4; i++) { G.move(s, at(s, i, 0)); G.move(s, at(s, i, 5)); } G.move(s, at(s, 4, 0));
assert.deepEqual([s.phase, s.why, s.winner, s.players[0].win, s.opener], ['over', 'line', 0, 1, 1]); assert.equal(G.move(s, 200), false);
G.start(s, 9); assert.deepEqual([s.turn, s.players[1].k, s.players[0].k, s.items.length, s.line], [1, 0, 1, 0, null]);
// 抜けた人は飛ばす
s = G.start(mk(3), 0); s.players[1].out = true; G.move(s, 0); assert.equal(s.turn, 2);
// 上限で引き分け
s = G.start(mk(3), 0); s.max = 2; G.move(s, 0); G.move(s, 1); assert.deepEqual([s.why, s.winner, s.opener], ['draw', null, 1]);
// CPU は勝てるときに勝ち、見落とさなければ止める
for (let i = 0; i < 50; i++) {
  s = G.start(mk(2), 0); [0, 1, 2, 3].forEach(x => { G.move(s, at(s, x, 0)); G.move(s, at(s, x, 7)); }); G.think(s, Math.random); assert.equal(G.think(s, Math.random), at(s, 4, 0));
  G.move(s, at(s, 14, 14)); G.move(s, at(s, 4, 9)); s.turn = 1; assert.equal(G.think(s, Math.random), at(s, 4, 7));
}
s = G.start(mk(2), 0); [0, 1, 2, 3].forEach(x => { G.move(s, at(s, x, 0)); if (x < 3) G.move(s, at(s, x * 4 + 1, 9)); }); assert.equal(G.think(s, Math.random, 0), at(s, 4, 0));
// 長さと公平さの目安
for (const [n, N] of [[2, 150], [3, 150], [4, 120]]) {
  const len = [], w = Array(n).fill(0); let d = 0;
  for (let i = 0; i < N; i++) { const s = G.start(mk(n), i); while (s.phase === 'play') { const c = G.think(s, Math.random); assert(G.move(s, c)); } len.push(s.items.length); if (s.why === 'draw') d++; else w[s.players[s.winner].k]++; }
  len.sort((a, b) => a - b); console.log(n + '人 手数 10%/中央/90%', [.1, .5, .9].map(p => len[N * p | 0]).join('/'), '引き分け' + Math.round(d / N * 100) + '%', '色ごとの勝ち', w.join('/'));
  assert(d / N < .4, '引き分けが多すぎる');
}
console.log('OK');

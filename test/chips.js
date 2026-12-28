const C = require('../js/chips.js'), assert = require('assert');
const game = (n, seed = 1) => C.start(Object.assign(C.fresh(), { players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, win: 0 })) }), seed);
// 塗る：次の番の人の皿に3枚。全員が塗ったら始まる
let s = game(2); assert.equal(s.plate.length, 2); assert(!C.move(s, 0)); assert(!C.put(s, 0, [1, 1, 2]) && !C.put(s, 0, [1, 2]) && !C.put(s, 0, [1, 2, 12]) && !C.put(s, 5, [1, 2, 3])); assert(C.put(s, 0, [0, 1, 2])); assert(!C.put(s, 0, [3, 4, 5])); assert.deepEqual(s.hide, [null, [0, 1, 2]]); assert.equal(s.stage, 'hide'); assert(C.put(s, 1, [9, 10, 11])); assert.equal(s.stage, 'eat');
// 決着するまで、送る内容に場所は入らない
assert.deepEqual(C.wire(s).hide, [1, 1]); assert(C.valid(JSON.parse(JSON.stringify(C.wire(s)))));
// 3つ食べたら負け
s.turn = 0; const eat = [[9, 5], [10, 0], [3, 1], [11]].flat(); eat.forEach(c => assert(C.move(s, c))); assert.deepEqual([s.phase, s.winner, s.hits, s.rank, s.players[1].win], ['over', 1, [3, 2], [2, 1], 1]); assert(!C.move(s, 4)); assert.deepEqual(C.wire(s).hide[0], [9, 10, 11]); assert(C.valid(C.wire(s)));
C.start(s, 9); assert.equal(s.turn, 1, '勝った人が先');
// 同じチップスは食べられない。番は、脱落した人と抜けた人を飛ばす
s = game(4, 2); [0, 1, 2, 3].forEach(i => C.put(s, i, [0, 1, 2])); s.turn = 0; C.move(s, 5); assert.equal(s.turn, 1); s.players[2].out = true; s.hits[3] = 3; C.move(s, 5); assert.equal(s.turn, 0); assert(!C.move(s, 5)); s.players[1].out = true; assert.equal(C.alive(s), 1); C.close(s); assert.deepEqual([s.phase, s.winner, s.why], ['over', 0, 'left']);
assert(!C.valid({ phase: 'play', ids: ['a'], players: [{}] })); assert.deepEqual(C.fill([4, 4, 7], () => .99), [4, 7, 11]);
// 必ず決着する。長さと公平さ
let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
for (const n of [2, 3, 4]) { const L = [], first = [0, 0]; for (let k = 0; k < 3000; k++) { s = game(n, k * 7919); s.players.forEach((_, i) => C.put(s, i, C.fill([], rnd))); const f = s.turn; while (s.phase === 'play') assert(C.move(s, C.pick(s, rnd))); assert.deepEqual(s.rank.slice().sort(), Array.from({ length: n }, (_, i) => i + 1)); L.push(s.items.length); first[s.winner === f ? 0 : 1]++; } L.sort((a, b) => a - b); console.log(n + '人', '食べた枚数 最少/中央/最多', [L[0], L[1500], L[2999]].join('/'), '先に食べる人の勝率', (first[0] / 30).toFixed(0) + '%'); }
console.log('OK');

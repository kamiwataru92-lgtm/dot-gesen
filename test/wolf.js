const W = require('../js/wolf.js'), assert = require('assert');
const game = (n, seed = 7) => W.start(Object.assign(W.fresh(), { players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, win: 0 })) }), seed);
// 言葉：5つずつで、同じ組の中に同じ言葉はない
W.WORDS.forEach(g => { assert.equal(g.length, 5, g.join()); assert.equal(new Set(g).size, 5, g.join()); g.forEach(w => assert(w && w.length < 13)); });
// 配り方：1人だけ違う。選択肢は4つで、市民の言葉が入り、ウルフの言葉は入らない。同じ組はしばらく出ない
{ const wolf = Array(6).fill(0); let s = game(6); const seen = []; for (let k = 0; k < 3000; k++) { W.start(s, k * 7919 + 1); wolf[s.wolf]++; const l = s.players.map((_, i) => W.word(s, i)); assert.equal(l.filter(x => x === s.words[1]).length, 1); assert.equal(l.filter(x => x === s.words[0]).length, 5); assert.equal(new Set(s.opts).size, 4); assert(s.opts.includes(s.words[0]) && !s.opts.includes(s.words[1])); const g = s.used[s.used.length - 1]; assert(!seen.slice(-49).includes(g)); seen.push(g); } console.log('ウルフの回数', wolf.join('/'), '組', W.WORDS.length); assert(wolf.every(x => x > 420 && x < 580)); }
const talk = s => { s.players.forEach((_, i) => assert(W.ready(s, i))); assert.equal(s.stage, 'talk'); };
const all = (s, f) => s.players.forEach((_, i) => assert(W.vote(s, i, f(i))));
// ウルフが選ばれて外す → 市民の勝ち。当てる → 逆転
for (const hit of [false, true]) { const s = game(4); talk(s); W.ready(s, 0); W.ready(s, 1); assert.equal(s.stage, 'talk'); W.ready(s, 2); assert.equal(s.stage, 'vote'); const o = (s.wolf + 1) % 4; assert(!W.vote(s, 0, 0)); all(s, i => i === s.wolf ? o : s.wolf); assert.equal(s.stage, 'count'); W.expire(s); assert.equal(s.stage, 'guess'); W.guess(s, hit ? s.words[0] : s.opts.find(x => x !== s.words[0])); assert.deepEqual([s.phase, s.side], ['over', hit ? 'wolf' : 'town']); assert.deepEqual(s.players.map(p => p.win), s.players.map((_, i) => (i === s.wolf) === hit ? 1 : 0)); }
// 同票や、ほかの人が選ばれたら、ウルフの勝ち
{ const s = game(4); talk(s); W.expire(s); all(s, i => (i + 1) % 4); assert.equal(W.tally(s).top, -1); W.expire(s); assert.equal(s.side, 'wolf'); }
{ const s = game(3); W.expire(s); W.expire(s); W.expire(s); assert.equal(s.stage, 'count'); W.expire(s); assert.deepEqual([s.phase, s.side], ['over', 'wolf'], 'だれも投票しない'); }
// 秘密：決着するまで言葉を送らない。票は開票まで、ウルフは開票が済むまで送らない
{ const s = game(5), txt = () => JSON.stringify(W.wire(s, 1)), v = () => assert(W.valid(JSON.parse(txt()))); v(); talk(s); W.say(s, 1, 'こんにちは', 1); v(); assert(!txt().includes(s.words[0]) && !txt().includes(s.words[1]) && JSON.parse(txt()).wolf === null); W.expire(s); W.vote(s, 0, 1); assert.equal(W.wire(s, 1).votes[0], -2); v(); for (let i = 1; i < 5; i++) W.vote(s, i, i === s.wolf ? 0 : s.wolf === 0 ? 0 : s.wolf); v(); assert.equal(W.wire(s, 1).wolf, null); if (W.tally(s).top === s.wolf) { W.expire(s); assert.equal(W.wire(s, 1).words, null); assert.equal(W.wire(s, 1).wolf, s.wolf); v(); } W.expire(s); assert.equal(s.phase, 'over'); v(); assert(txt().includes(s.words[0])); }
// チャット：同じ発言は1回だけ、長さと数の上限
{ const s = game(3); assert(!W.say(s, 0, 'まだ', 1)); talk(s); assert(W.say(s, 0, 'あ'.repeat(99), 1) && s.chat[0].x.length === 40); assert(!W.say(s, 0, 'また', 1) && !W.say(s, 0, '   ', 2) && !W.say(s, 0, {}, 2)); for (let i = 2; i < 40; i++) W.say(s, 0, 'x' + i, i); assert.equal(s.chat.length, 20); }
// 抜けたとき
{ const s = game(5); talk(s); s.players[(s.wolf + 1) % 5].out = true; assert.equal(W.alive(s), 4); s.players[s.wolf].out = true; assert.equal(W.alive(s), 0); W.close(s); assert(s.phase === 'over' && s.players.every(p => p.win === 0) && W.valid(JSON.parse(JSON.stringify(W.wire(s, 0))))); }
{ const s = game(4); talk(s); s.players[(s.wolf + 1) % 4].out = true; assert.equal(W.alive(s), 3); s.players[(s.wolf + 2) % 4].out = true; assert.equal(W.alive(s), 0); }
console.log('OK');

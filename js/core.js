// シーソーのルール（画面にも通信にも依存しない）
(function (root) {
  const KINDS = [
    { name: 'ひよこ', w: 1 }, { name: 'ねこ', w: 2 }, { name: 'テレビ', w: 3 },
    { name: 'れいぞうこ', w: 4 }, { name: 'だいぶつ', w: 5 }
  ];
  const SIDE = 6;      // 片側の列の数（列は -6..-1, 1..6。真ん中には置けない）
  const HIGH = 3;      // 1列に積める段数
  const COLS = []; for (let c = -SIDE; c <= SIDE; c++) if (c) COLS.push(c);

  // 同じ種と番号なら、どの端末でも同じ結果になる乱数
  function rnd(seed, n) {
    let t = (seed + n * 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // n個目の重り。進むほど重いものが出やすい
  const kind = (seed, n) => Math.min(4, Math.floor(Math.pow(rnd(seed, n), Math.max(.6, 1.5 - n * .06)) * 5));
  // 耐えられる傾き。10個ごとにネジがゆるむ
  const limit = n => Math.max(10, 20 - Math.floor(n / 10) * 3);
  const tilt = items => items.reduce((a, i) => a + i.c * KINDS[i.k].w, 0);
  const height = (items, c) => items.filter(i => i.c === c).length;

  // クレーンの位置。t はその番が始まってからの秒数
  function craneU(t, n, seed) {      // 0〜12 のなめらかな位置
    const span = COLS.length, sec = Math.max(1.5, 2.9 - n * .06);
    const p = (t / sec + rnd(seed + 99, n) * 2) % 2, u = (p < 1 ? p : 2 - p) * span;
    return u;
  }
  const crane = (t, n, seed) => COLS[Math.min(COLS.length - 1, Math.floor(craneU(t, n, seed)))];
  // 置くとどうなるか： '' 無事 / 'tilt' 傾きすぎ / 'stack' 積みすぎ
  function judge(items, c, k) {
    if (height(items, c) >= HIGH) return 'stack';
    return Math.abs(tilt(items) + c * KINDS[k].w) > limit(items.length) ? 'tilt' : '';
  }
  const alive = s => s.players.filter(p => !p.out).length;
  function nextTurn(s, from) {
    for (let i = 1; i <= s.players.length; i++) { const j = (from + i) % s.players.length; if (!s.players[j].out) return j; }
    return from;
  }
  function start(s, seed) {
    // 負けた人が次の先手
    const first = s.loser == null ? Math.floor(rnd(seed, 777) * s.players.length) : Math.min(s.loser, s.players.length - 1);
    return Object.assign(s, { phase: 'play', seed, items: [], last: null, loser: null, why: '', turn: s.players[first].out ? nextTurn(s, first) : first, tk: s.tk + 1 });
  }
  function drop(s, c) {
    if (s.phase !== 'play' || !COLS.includes(c)) return false;
    const n = s.items.length, k = kind(s.seed, n), why = judge(s.items, c, k);
    s.last = { c, k, by: s.turn }; s.items.push({ c, k, by: s.turn }); s.tk++;
    if (why) { s.phase = 'over'; s.why = why; s.loser = s.turn; s.players[s.turn].loss++; }
    else s.turn = nextTurn(s, s.turn);
    return true;
  }
  // CPU が狙う列
  function think(s, r) {
    const k = kind(s.seed, s.items.length), ok = COLS.filter(c => !judge(s.items, c, k));
    if (!ok.length) return COLS[Math.floor(r() * COLS.length)];
    ok.sort((a, b) => Math.abs(a) - Math.abs(b));
    let c = ok[Math.floor(r() * r() * ok.length)];
    if (r() < .22) c = COLS[Math.max(0, Math.min(COLS.length - 1, COLS.indexOf(c) + (r() < .5 ? -1 : 1)))];
    return c;
  }
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, loser: null, why: '', turn: 0, tk: 0, seed: 1 });
  root.Core = { KINDS, SIDE, HIGH, COLS, rnd, kind, limit, tilt, height, crane, craneU, judge, alive, nextTurn, start, drop, think, fresh, move: drop };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);

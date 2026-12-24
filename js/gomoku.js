// 五目並べのルール（画面にも通信にも依存しない）
(function (root) {
  const COLORS = ['黒', '白', '朱', '藍'];                  // 先に打つ人から順に
  // 人数ごとの盤の広さ・並べる数・石の上限。3人以上は止め合いになって終わらないことがあるので、上限で引き分けにする
  const RULE = { 2: { size: 15, need: 5, max: 225 }, 3: { size: 13, need: 4, max: 90 }, 4: { size: 15, need: 4, max: 100 } };
  const DIR = [[1, 0], [0, 1], [1, 1], [1, -1]];

  // 盤の上の石。色の番号か -1（空き）。位置は 段 × 盤の広さ + 列
  function grid(s) { const b = new Array(s.size * s.size).fill(-1); s.items.forEach(i => { b[i.c] = i.k; }); return b; }
  // c に置いた石を通る、いちばん長い並び（need 個以上なら勝ち）
  function lineAt(b, size, need, c) {
    const x = c % size, y = Math.floor(c / size), k = b[c]; let best = null;
    for (const [dx, dy] of DIR) {
      const l = [c];
      for (const d of [1, -1]) for (let i = d, u, v; u = x + dx * i, v = y + dy * i, u >= 0 && v >= 0 && u < size && v < size && b[v * size + u] === k; i += d) l.push(v * size + u);
      if (l.length >= need && (!best || l.length > best.length)) best = l;
    }
    return best;
  }
  const alive = s => s.players.filter(p => !p.out).length;
  function nextTurn(s, from) {
    for (let i = 1; i <= s.players.length; i++) { const j = (from + i) % s.players.length; if (!s.players[j].out) return j; }
    return from;
  }
  // opener は次の先手。最初はくじ引き、2回目からは勝った人の次の人（2人なら負けた人）
  function start(s, seed) {
    const n = s.players.length, first = s.opener == null ? seed % n : s.opener % n;
    s.players.forEach((p, i) => { p.k = (i - first + n) % n; });
    return Object.assign(s, { phase: 'play', seed, items: [], last: null, winner: null, line: null, why: '', turn: first, opener: first, tk: s.tk + 1 }, RULE[n]);
  }
  function move(s, c) {
    if (s.phase !== 'play' || !Number.isInteger(c) || c < 0 || c >= s.size * s.size || s.items.some(i => i.c === c)) return false;
    s.last = { c, k: s.players[s.turn].k }; s.items.push(s.last); s.tk++;
    s.line = lineAt(grid(s), s.size, s.need, c);
    if (s.line) { s.phase = 'over'; s.why = 'line'; s.winner = s.turn; s.players[s.turn].win++; s.opener = nextTurn(s, s.turn); }
    else if (s.items.length >= s.max) { s.phase = 'over'; s.why = 'draw'; s.opener = nextTurn(s, s.opener); }
    else s.turn = nextTurn(s, s.turn);
    return true;
  }
  // 石の近く（2マス以内）の空き。石がなければ真ん中
  function near(s, b, d = 2) {
    const z = s.size, out = [];
    if (!s.items.length) return [(z * z - 1) / 2];
    for (let c = 0; c < z * z; c++) if (b[c] < 0) {
      const x = c % z, y = Math.floor(c / z); let hit = false;
      for (let v = Math.max(0, y - d); v <= Math.min(z - 1, y + d) && !hit; v++) for (let u = Math.max(0, x - d); u <= Math.min(z - 1, x + d); u++) if (b[v * z + u] >= 0) { hit = true; break; }
      if (hit) out.push(c);
    }
    if (!out.length) b.forEach((k, c) => { if (k < 0) out.push(c); });
    return out;
  }
  // 残り何個で完成するかで点をつける。[完成, あと1, あと2, …]
  const ATK = [1e7, 900, 70, 9, 1], DEF = [1e5, 500, 45, 5, 0];
  function score(s, b, c, k, turns) {
    const z = s.size, x = c % z, y = Math.floor(c / z); let sum = 0;
    for (const [dx, dy] of DIR) for (let o = 1 - s.need; o <= 0; o++) {
      const ex = x + dx * (o + s.need - 1), ey = y + dy * (o + s.need - 1), sx = x + dx * o, sy = y + dy * o;
      if (sx < 0 || sx >= z || ex >= z || sy < 0 || sy >= z || ey < 0 || ey >= z) continue;
      let own = -1, n = 0;
      for (let i = 0; i < s.need && n >= 0; i++) { const q = b[(sy + dy * i) * z + sx + dx * i]; if (q < 0) continue; if (own >= 0 && q !== own) n = -1; else { own = q; n++; } }
      if (n < 0) continue;
      if (own < 0) sum += ATK[s.need - 1]; else if (own === k) sum += ATK[s.need - 1 - n]; else if (turns[own]) sum += DEF[s.need - 1 - n] * (1.1 - turns[own] * .1);
    }
    return sum;
  }
  // CPU が置く場所。miss の割合で、相手の並びを見落とす（全員が完璧に止めると決着しないため）
  const MISS = { 2: .05, 3: .12, 4: .15 };
  function think(s, r, miss = MISS[s.players.length]) {
    const b = grid(s), k = s.players[s.turn].k, turns = {};
    if (r() >= miss) for (let j = nextTurn(s, s.turn), i = 1; j !== s.turn; j = nextTurn(s, j), i++) turns[s.players[j].k] = i;      // 何人あとに打つか
    let best = -1, at = null;
    for (const c of near(s, b)) { const v = score(s, b, c, k, turns) * (1 - r() * .3); if (v > best) { best = v; at = c; } }
    return at;
  }
  // 時間切れの人の代わりに置く場所
  function hurry(s, r) { const l = near(s, grid(s), 1); return l[Math.floor(r() * l.length)]; }
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, winner: null, opener: null, line: null, why: '', turn: 0, tk: 0, seed: 1, size: 15, need: 5, max: 225 });
  root.Gomoku = { COLORS, RULE, grid, lineAt, alive, nextTurn, start, move, think, hurry, fresh };
  if (typeof module !== 'undefined') module.exports = root.Gomoku;
})(typeof window !== 'undefined' ? window : globalThis);

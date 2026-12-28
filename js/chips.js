// 爆弾チップスのルール（画面にも通信にも依存しない）。次の番の人の皿（12枚）に、デスソースを3つ塗る。順番に自分の皿から1枚ずつ食べ、3つ食べた人から脱落
(function (root) {
  const N = 12, HOT = 3;
  const rng = seed => { let r = seed | 0; return () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ (r >>> 15), r | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, winner: null, turn: 0, tk: 0, seed: 1, stage: 'hide', plate: [], hide: [], hits: [], rank: [], ids: [], why: '' });
  const live = (s, i) => !!s.players[i] && !s.players[i].out && (s.hits[i] || 0) < HOT, alive = s => s.players.filter((_, i) => live(s, i)).length;
  function nextTurn(s, from) { const n = s.players.length; for (let k = 1; k <= n; k++) if (live(s, (from + k) % n)) return (from + k) % n; return from; }
  const target = (s, i) => (i + 1) % s.players.length;      // i 番の人が塗る皿
  function start(s, seed) {
    const n = s.players.length, all = f => Array.from({ length: n }, f), first = s.winner != null && s.winner < n ? s.winner : Math.floor(rng(seed)() * n);      // 前の回で勝った人が先に食べる
    return Object.assign(s, { phase: 'play', stage: 'hide', seed, items: [], last: null, winner: null, why: '', tk: s.tk + 1, turn: first, plate: all(() => Array(N).fill(0)), hide: all(() => null), hits: all(() => 0), rank: all(() => 0), ids: s.players.map(p => p.id) });
  }
  const okHide = l => Array.isArray(l) && l.length === HOT && new Set(l).size === HOT && l.every(c => Number.isInteger(c) && c >= 0 && c < N);
  // 選んだ分に、足りなければランダムで足す
  function fill(l, rnd) { const out = [...new Set(l || [])].slice(0, HOT); while (out.length < HOT) { const c = Math.floor(rnd() * N); if (!out.includes(c)) out.push(c); } return out; }
  function put(s, i, l) {
    const t = target(s, i); if (s.phase !== 'play' || s.stage !== 'hide' || !s.players[i] || s.hide[t] || !okHide(l)) return false; s.hide[t] = l.slice();
    if (s.hide.every(Boolean)) { s.stage = 'eat'; if (!live(s, s.turn)) s.turn = nextTurn(s, s.turn); s.last = null; s.tk++; } return true;
  }
  function end(s) { s.phase = 'over'; s.winner = s.players.findIndex((_, i) => live(s, i)); if (s.winner < 0) s.winner = null; else { s.rank[s.winner] = 1; s.players[s.winner].win++; } }
  // 自分の皿の c 番を食べる。plate は 0 まだ / 1 セーフ / 2 激辛
  function move(s, c) {
    const i = s.turn; if (s.phase !== 'play' || s.stage !== 'eat' || !live(s, i) || !Number.isInteger(c) || s.plate[i][c] !== 0) return false;
    const hot = s.hide[i].includes(c); s.plate[i][c] = hot ? 2 : 1; if (hot && s.hits[i] === HOT - 1) s.rank[i] = alive(s); if (hot) s.hits[i]++; s.items.push({ p: i, c }); s.last = { p: i, c, hot, n: s.hits[i] }; s.tk++;
    if (alive(s) < 2) end(s); else s.turn = nextTurn(s, i); return true;
  }
  // 途中で人が抜けて、残りが1人になった
  function close(s) { s.last = null; s.why = 'left'; s.tk++; end(s); }
  const left = (s, i) => s.plate[i].map((x, c) => c).filter(c => s.plate[i][c] === 0), pick = (s, rnd) => { const l = left(s, s.turn); return l[Math.floor(rnd() * l.length)]; };
  // みんなに送る内容。デスソースの場所は、決着するまで入れない（塗り終わったかだけ送る）
  const wire = s => Object.assign({}, s, { hide: s.phase === 'over' ? s.hide : s.hide.map(h => h ? 1 : null) });
  const list = (a, n, f) => Array.isArray(a) && a.length === n && a.every(f);
  function valid(s) { if (s.phase === 'lobby') return true; const n = Array.isArray(s.ids) ? s.ids.length : 0; return n > 1 && n < 5 && list(s.plate, n, p => list(p, N, x => x === 0 || x === 1 || x === 2)) && list(s.hide, n, h => h === null || h === 1 || okHide(h)) && list(s.hits, n, Number.isInteger) && list(s.rank, n, Number.isInteger) && ['hide', 'eat'].includes(s.stage) && (s.phase !== 'play' || s.players.length === n) && (!s.last || (s.last.p >= 0 && s.last.p < n && s.last.c >= 0 && s.last.c < N)); }
  root.Chips = { N, HOT, fresh, alive, live, nextTurn, target, start, okHide, fill, put, move, close, left, pick, wire, valid };
  if (typeof module !== 'undefined') module.exports = root.Chips;
})(typeof window !== 'undefined' ? window : globalThis);

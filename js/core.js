// シーソーのルールと物理計算（画面にも通信にも依存しない）
// どの端末でも同じ結果になるように、四則と平方根だけで計算する（Math.sin などは端末で差が出ることがある）
(function (root) {
  // 長方形の重り。w: 重さ  bw・bh: 横と縦
  const KINDS = [
    { name: '豆', w: 1, bw: 26, bh: 18 }, { name: '小', w: 2, bw: 40, bh: 21 }, { name: '中', w: 3, bw: 52, bh: 24 },
    { name: '大', w: 4, bw: 62, bh: 27 }, { name: '特大', w: 5, bw: 72, bh: 29 }
  ];
  const HALF = 170, THICK = 5, FLOOR = 74, EDGE = 160;            // 板の半分の長さ・厚み、軸から地面まで、落とせる端
  const MAX = .3, DT = 1 / 60, G = 620;                             // 崩れる傾き（ラジアン）
  const LIMIT = 500, REST = 400, SLOW = 1500000;                    // 軸のばね、軸の摩擦（重さ×距離がこれ以下なら動かない）、ゆっくり動かす強さ。摩擦が強いので少しの偏りでは傾かない
  const HOLD = 1.15, STOP = .004, CALM = 1.5, KEEP = 4;                                   // 止まっている板は動き出しにくい。これより遅くなった板は止める（1秒あたりラジアン）
  const FAST = 200;                                                 // 落ちる速さの上限。高い所から落としても、勢いで崩れにくくする
  const GRIP = .95, SLIP = .12;                                     // 面の摩擦。強めなので、傾いてもほとんど滑らない

  // 同じ種と番号なら、どの端末でも同じ結果になる乱数
  function rnd(seed, n) {
    let t = (seed + n * 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // n個目の重り。進むほど重いものが出やすい（5つの境目を、順番が進むほど下げる）
  function kind(seed, n) { const u = rnd(seed, n), q = Math.min(1, n / 18), v = u * (1 - q) * u + u * q; return Math.min(4, Math.floor(v * 5)); }

  const PI = 3.141592653589793;
  function sin(a) { a -= Math.round(a / (2 * PI)) * 2 * PI; if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a; const s = a * a; return a * (1 - s / 6 * (1 - s / 20 * (1 - s / 42 * (1 - s / 72 * (1 - s / 110 * (1 - s / 156)))))); }
  const cos = a => sin(a + PI / 2);

  // ---- 剛体。b[0] は板、b[1] は地面、b[2] からが重り。軸が原点で、下が正 ----
  const body = (x, y, a, hw, hh, m, o) => Object.assign({ x, y, a, vx: 0, vy: 0, w: 0, hw, hh, im: m ? 1 / m : 0, ii: m ? 3 / (m * (hw * hw + hh * hh)) : 0, m }, o);
  const world = () => { const plank = body(0, 0, 0, HALF, THICK, 0); plank.ii = 1 / 250000; return { b: [plank, body(0, FLOOR + 40, 0, 2000, 40, 0)], c: [], broken: '', fell: -1, t: 0 }; };
  const copy = w => ({ b: w.b.map(b => Object.assign({}, b)), c: w.c.map(c => Object.assign({}, c)), broken: w.broken, fell: w.fell, t: 0 });

  // 箱と箱のぶつかり。a の面で b の角を切り取る方法
  function hit(A, B, out, ia, ib) {
    const dx = B.x - A.x, dy = B.y - A.y, far = A.hw + A.hh + B.hw + B.hh; if (dx * dx + dy * dy > far * far) return;
    const ca = A.c, sa = A.s, cb = B.c, sb = B.s; let best = -1e9, R = null, nx = 0, ny = 0;
    for (let k = 0; k < 4; k++) {
      const P = k < 2 ? A : B, Q = k < 2 ? B : A, c = P.c, s = P.s, ax = k % 2 ? -s : c, ay = k % 2 ? c : s, h = k % 2 ? P.hh : P.hw;
      const d = (Q.x - P.x) * ax + (Q.y - P.y) * ay, q = Q.hw * Math.abs(Q.c * ax + Q.s * ay) + Q.hh * Math.abs(-Q.s * ax + Q.c * ay), sep = Math.abs(d) - h - q; if (sep > 0) return;
      if (sep > best + .02 * h + .01 || !R) { best = sep; R = { P, Q, k: k % 2, flip: k > 1 }; nx = d < 0 ? -ax : ax; ny = d < 0 ? -ay : ay; }
    }
    const { P, Q } = R, h = R.k ? P.hh : P.hw, side = R.k ? P.hw : P.hh, tx = -ny, ty = nx;
    // 相手の面のうち、いちばん向き合っている辺
    const lx = -(nx * Q.c + ny * Q.s), ly = -(-nx * Q.s + ny * Q.c); let p;
    if (Math.abs(lx) > Math.abs(ly)) { const g = lx < 0 ? -1 : 1; p = [[g * Q.hw, -Q.hh], [g * Q.hw, Q.hh]]; } else { const g = ly < 0 ? -1 : 1; p = [[-Q.hw, g * Q.hh], [Q.hw, g * Q.hh]]; }
    p = p.map(([u, v]) => [Q.x + u * Q.c - v * Q.s, Q.y + u * Q.s + v * Q.c]);
    for (const g of [1, -1]) {      // 両わきで切る
      const f = p.map(([x, y]) => g * ((x - P.x) * tx + (y - P.y) * ty) - side); if (f[0] > 0 && f[1] > 0) return;
      if (f[0] > 0 || f[1] > 0) { const t = f[0] / (f[0] - f[1]), m = [p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t]; if (f[0] > 0) p[0] = m; else p[1] = m; }
    }
    p.forEach(([x, y]) => { const d = (x - P.x) * nx + (y - P.y) * ny - h; if (d <= 0) out.push({ a: ia, b: ib, x: x - nx * d / 2, y: y - ny * d / 2, nx: R.flip ? -nx : nx, ny: R.flip ? -ny : ny, d, pn: 0, pt: 0 }); });
  }

  // 落とした重りが何かに触れるまでは、ほかは動かさない（落ちている途中で、前の人の分の傾きが進まないように）
  function fall(w) {
    const B = w.b, n = B.length - 1, b = B[n], out = []; b.vy = Math.min(b.vy + G * DT, FAST); b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT; b.w *= .995;
    B.forEach(q => { q.c = cos(q.a); q.s = sin(q.a); }); for (let i = 0; i < n; i++) hit(B[i], b, out, i, n); if (out.length) w.fly = false;
  }
  function step(w) {
    w.t += DT; if (w.fly) return fall(w); const B = w.b, n = B.length;
    for (let i = 0; i < n; i++) { const b = B[i]; if (b.im) b.vy = w.broken ? b.vy + G * DT : Math.min(b.vy + G * DT, FAST); b.c = cos(b.a); b.s = sin(b.a); }
    const P = B[0], still = P.w === 0; if (!w.broken) P.w -= (P.a * LIMIT / MAX * G + P.w * SLOW) * P.ii * DT;       // 軸のばね
    const C = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (j > 1) hit(B[i], B[j], C, i, j);
    for (const c of C) {
      const a = B[c.a], b = B[c.b], o = w.c.find(q => q.a === c.a && q.b === c.b && Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 3);
      c.rax = c.x - a.x; c.ray = c.y - a.y; c.rbx = c.x - b.x; c.rby = c.y - b.y; const tx = -c.ny, ty = c.nx;
      const an = c.rax * c.ny - c.ray * c.nx, bn = c.rbx * c.ny - c.rby * c.nx, at = c.rax * ty - c.ray * tx, bt = c.rbx * ty - c.rby * tx;
      c.mn = 1 / (a.im + b.im + an * an * a.ii + bn * bn * b.ii); c.mt = 1 / (a.im + b.im + at * at * a.ii + bt * bt * b.ii); c.bias = -.2 / DT * Math.min(0, c.d + .4);
      c.mu = w.broken && c.a === 0 ? SLIP : GRIP; if (o) { c.pn = o.pn; c.pt = o.pt; push(a, b, c, c.pn * c.nx + c.pt * tx, c.pn * c.ny + c.pt * ty); }
      if (c.a === 1 && w.fell < 0) w.fell = c.b;
    }
    for (let k = 0; k < 14; k++) for (const c of C) {
      const a = B[c.a], b = B[c.b], tx = -c.ny, ty = c.nx; let vx = b.vx - b.w * c.rby - a.vx + a.w * c.ray, vy = b.vy + b.w * c.rbx - a.vy - a.w * c.rax;
      let q = c.pt; const m = c.mu * c.pn; c.pt = Math.max(-m, Math.min(m, q - (vx * tx + vy * ty) * c.mt)); q = c.pt - q; push(a, b, c, q * tx, q * ty);
      vx = b.vx - b.w * c.rby - a.vx + a.w * c.ray; vy = b.vy + b.w * c.rbx - a.vy - a.w * c.rax;
      q = c.pn; c.pn = Math.max(0, q + (c.bias - vx * c.nx - vy * c.ny) * c.mn); q = c.pn - q; push(a, b, c, q * c.nx, q * c.ny);
    }
    if (!w.broken) { const f = REST * G * P.ii * DT, h = still ? f * HOLD : f; P.w = P.w > h ? P.w - f : P.w < -h ? P.w + f : 0; if (!still && Math.abs(P.w) < STOP) P.w = 0; }       // 軸の摩擦
    // ゆっくりずれ続ける重りは、時間がたつほど止まりやすくする（板といっしょに動かす）。いつまでも番が回らないのを防ぐ
    const lim = (w.t - CALM) * 2;
    if (!w.broken) for (let i = 2; i < n; i++) { const b = B[i], vx = -P.w * b.y, vy = P.w * b.x; if (Math.abs(b.vx - vx) + Math.abs(b.vy - vy) + Math.abs(b.w - P.w) * 20 < Math.max(lim, i < n - 1 ? KEEP : 0)) { b.vx = vx; b.vy = vy; b.w = P.w; } }
    for (let i = 0; i < n; i++) { const b = B[i]; b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT; if (i) { b.w *= .995; } }
    if (P.a > .42 || P.a < -.42) { P.a = P.a > 0 ? .42 : -.42; P.w = 0; }       // 板の端が地面につく
    w.c = C; if (!w.broken && w.fell >= 0) w.broken = 'fall'; if (!w.broken && Math.abs(P.a) > MAX) w.broken = 'tilt';
  }
  function push(a, b, c, x, y) { a.vx -= x * a.im; a.vy -= y * a.im; a.w -= (c.rax * y - c.ray * x) * a.ii; b.vx += x * b.im; b.vy += y * b.im; b.w += (c.rbx * y - c.rby * x) * b.ii; }

  // 重りのてっぺんの高さ（上が負）と、落とし始める高さ
  const topOf = w => w.b.slice(2).reduce((m, b) => Math.min(m, b.y - b.hw * Math.abs(sin(b.a)) - b.hh * Math.abs(cos(b.a))), -THICK);
  const dropY = w => topOf(w) - 62;
  // つまんだ重りを、積んである重りにめり込まない所まで下げられる高さ（下が正）
  function limit(w, x, a, k) {
    const K = KINDS[k], b = body(x, 0, a, K.bw / 2, K.bh / 2, 1), out = []; w.b.concat(b).forEach(q => { q.c = cos(q.a); q.s = sin(q.a); });
    for (b.y = topOf(w) - b.hw - b.hh - 2; b.y < 40; b.y += 3) { for (let i = 0; i < w.b.length; i++) hit(w.b[i], b, out, i, 0); if (out.length) break; }
    return Math.floor(b.y) - 6;
  }
  // 落とす場所を整える。x・y は中心、a は傾き、w は回る速さ（1/100 ラジアン）、vx は横の勢い。y がなければ、置ける所の少し上
  function fix(w, c, k) {
    const n = (v, m) => Math.max(-m, Math.min(m, Math.round(Number.isFinite(v) ? v : 0))), x = n(c.x, EDGE), a = n(c.a, 628), low = limit(w, x, a / 100, k);
    return { x, y: Number.isFinite(c.y) ? Math.max(Math.floor(dropY(w)) - 60, Math.min(low, Math.round(c.y))) : low - 14, a, vx: n(c.vx, 110), w: n(c.w, 500) };
  }
  function add(w, it) { const k = KINDS[it.k], p = it.y == null ? fix(w, it, it.k) : it; w.b.push(body(p.x, p.y, (p.a || 0) / 100, k.bw / 2, k.bh / 2, k.w, { k: it.k, by: it.by, vx: p.vx || 0, w: (p.w || 0) / 100 })); w.calm = 0; w.t = 0; w.fly = true; return w; }
  // 1コマ進めて、落ち着いたら true。落ち着いたところで速さを 0 にして、次の人に渡す
  function run(w) {
    step(w); if (w.broken) return false; w.calm++; if (w.calm % 18) return false;
    // 細かな震えに惑わされないように、0.3秒ごとの位置を比べて、板が止まり、重りもほとんど動いていなければ落ち着いたとみなす
    const still = w.calm > 18 && !w.fly && w.b[0].w === 0 && w.b.every(b => Math.abs(b.x - b.ox) + Math.abs(b.y - b.oy) < .3 && Math.abs(b.a - b.oa) < .004); w.b.forEach(b => { b.ox = b.x; b.oy = b.y; b.oa = b.a; });
    if (!still && (w.t < (w.cap || 12) || (w.b[0].w !== 0 && w.t < 30 && !w.cap))) return false;      // 板が動いている間は、番を渡さない
    w.b.forEach(b => { b.vx = b.vy = b.w = 0; }); return true;
  }
  // 落とした結果。壊れたら broken に理由が入る
  function settle(w, it, cap) { w = add(copy(w), it); w.cap = cap; while (!run(w) && !w.broken); return w; }
  // 置いた順番から、今のシーソーを作る（途中から来た人の端末でも同じになる）
  const memo = { key: '', w: null }, keyOf = l => l.map(i => [i.x, i.y, i.a, i.vx, i.w, i.k].join()).join('/');
  function build(items) {
    const key = keyOf(items); if (memo.w && memo.key === key) return memo.w; let w, from = 0;
    if (memo.w && items.length && memo.key === keyOf(items.slice(0, -1))) { w = memo.w; from = items.length - 1; } else w = world();
    for (let i = from; i < items.length && !w.broken; i++) w = settle(w, items[i]); memo.key = key; memo.w = w; return w;
  }

  // dead: 崩して脱落した人。最後の1人になるまで続ける
  const inn = p => !p.out && !p.dead, alive = s => s.players.filter(inn).length;
  function nextTurn(s, from) {
    for (let i = 1; i <= s.players.length; i++) { const j = (from + i) % s.players.length; if (inn(s.players[j])) return j; }
    return from;
  }
  function start(s, seed) {
    // 最後に負けた人が次の先手
    s.players.forEach(p => { p.dead = 0; });
    const first = s.loser == null ? Math.floor(rnd(seed, 777) * s.players.length) : Math.min(s.loser, s.players.length - 1);
    return Object.assign(s, { phase: 'play', seed, items: [], prev: null, round: 0, total: 0, last: null, loser: null, winner: null, why: '', turn: s.players[first].out ? nextTurn(s, first) : first, tk: s.tk + 1 });
  }
  const next = s => kind(s.seed + (s.round || 0) * 1009, s.items.length);        // 次に落とす重り
  function close(s) {      // 残りが1人になった
    s.phase = 'over'; const i = s.players.findIndex(inn); s.winner = i < 0 ? null : i; if (i >= 0) s.players[i].win++;
  }
  function move(s, c) {
    if (s.phase !== 'play' || !c || !Number.isFinite(c.x)) return false;
    const k = next(s), it = Object.assign(fix(build(s.items), c, k), { k, by: s.turn }); s.last = it; s.prev = null; s.items.push(it); s.total++; s.tk++; const why = build(s.items).broken;
    if (!why) { s.turn = nextTurn(s, s.turn); return true; }
    s.why = why; s.loser = s.turn; s.players[s.turn].dead = alive(s);      // 順位
    // 残りが1人か、CPU だけになったら終わり。まだいれば、新しいシーソーで続ける（prev は崩れるところを見せるため）
    if (alive(s) < 2) close(s); else if (!s.players.some(p => inn(p) && !p.cpu)) { s.phase = 'over'; s.winner = null; }
    else { s.prev = s.items; s.items = []; s.round++; s.turn = nextTurn(s, s.turn); }
    return true;
  }
  const lean = w => w.b[0].a / MAX;      // -1〜1。±1 をこえると崩れる
  // CPU：いくつかの場所を実際に試して、傾きが小さくなるところをえらぶ。手元が少しずれる
  // 1回で全部計算すると画面が止まるので、next() で1か所ずつ試し、終わったら答えを返す
  function plan(s, r) {
    const w = build(s.items), k = next(s); let best = null, bv = 1e9;
    const l = lean(w), all = Array.from({ length: 9 }, (_, i) => ({ x: Math.round(-l * 90 / KINDS[k].w * 2 + (r() - .5) * 200), a: i % 5 === 4 ? 157 : 0 }));
    return { next() {
      if (!all.length) return fix(w, { x: best.x + (r() + r() - 1) * 26, a: best.a }, k);
      const c = fix(w, all.pop(), k), q = settle(w, Object.assign({ k, by: 0 }, c), 4), v = q.broken ? 50 : Math.abs(lean(q)) + -topOf(q) / 700 + r() * .25; if (v < bv) { bv = v; best = c; } return null;
    } };
  }
  function think(s, r) { const p = plan(s, r); let c; while (!(c = p.next())); return c; }
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, prev: null, round: 0, total: 0, loser: null, winner: null, why: '', turn: 0, tk: 0, seed: 1 });
  root.Core = { KINDS, HALF, FLOOR, EDGE, MAX, DT, rnd, kind, sin, cos, world, copy, step, run, add, settle, build, topOf, dropY, lean, limit, fix, next, close: s => { close(s); s.why = 'left'; s.prev = null; s.tk++; }, alive, nextTurn, start, move, plan, think, fresh };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);

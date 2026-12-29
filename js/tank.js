// ダンボール戦車のルール（画面にも通信にも依存しない）。迷路の中で撃ち合い、縮む円の中で最後の1台になれば勝ち。1マスの幅が1
(function (root) {
  const R = .25, THICK = .06, SPEED = 1.5, LIFE = 3, AMMO = 3, LOAD = 1.15, COOL = .28, SAFE = 1.2;      // 戦車の半径、壁の厚さの半分、速さ、体力、弾、1発込める秒数、連射の間隔、無敵
  const SHOT = 4.8, BR = .06, REACH = 13, BURN = 3, READY = 3, LATE = .4;                                 // 弾の速さ・半径・届く長さ、円の外で1減るまで、始まる前、通信の遅れを見る上限
  const SIZES = [0, 0, 9, 11, 12, 13, 14, 15, 16], RINGS = [.72, .4, .25, .13, 0], FIRST = 25, REST = 11, SHRINK = 13;      // 台数ごとの迷路の広さ、円の大きさ（広さとの比）、縮み始め・休み・縮む秒数
  const ITEMS = ['ammo', 'power', 'shield', 'fix', 'fast'], MOST = 5, POWER = 2, FAST = 8, QUICK = 1.45, GRAB = .42, DROP = 4;      // 補給物資の種類、弾の上限、ためられる強い弾、加速の秒数と倍率、拾える近さ、最初に届く時刻
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const rng = seed => { let r = seed | 0; return () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ (r >>> 15), r | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const rnd = w => w.rnd(), hyp = Math.hypot, turn = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---- 迷路。同じ種（seed）と台数からは、必ず同じ迷路ができる ----
  // open[マス] の d ビット目が 1 なら、d の向き（右・下・左・上）へ通れる
  function maze(seed, n) {
    const N = SIZES[n], r = rng(seed ^ 0x5bd1e995), open = new Uint8Array(N * N), at = (x, y) => y * N + x, inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N, pick = a => a[Math.floor(r() * a.length)];
    const dig = (c, d) => { const x = c % N + DX[d], y = Math.floor(c / N) + DY[d]; if (!inside(x, y)) return false; open[c] |= 1 << d; open[at(x, y)] |= 1 << (d + 2) % 4; return true; };
    // 1. 行き止まるまで掘り、戻って別の向きを掘る
    const seen = new Uint8Array(N * N), stack = [Math.floor(r() * N * N)]; seen[stack[0]] = 1;
    while (stack.length) {
      const c = stack[stack.length - 1], w = [0, 1, 2, 3].filter(d => { const x = c % N + DX[d], y = Math.floor(c / N) + DY[d]; return inside(x, y) && !seen[at(x, y)]; });
      if (!w.length) { stack.pop(); continue; } const d = pick(w), m = c + DX[d] + DY[d] * N; dig(c, d); seen[m] = 1; stack.push(m);
    }
    // 2. 行き止まりをほとんど壊し、ほかの壁も少し抜く
    for (let c = 0; c < N * N; c++) { const shut = [0, 1, 2, 3].filter(d => !(open[c] >> d & 1) && inside(c % N + DX[d], Math.floor(c / N) + DY[d])); if (4 - [0, 1, 2, 3].filter(d => !(open[c] >> d & 1)).length === 1 && shut.length && r() < .8) dig(c, pick(shut)); else if (shut.length && r() < .07) dig(c, pick(shut)); }
    // 3. 広場。最後に円が縮むのは1つ目
    const yards = [], many = 1 + Math.floor(N / 5);
    for (let k = 0, tries = 0; k < many && tries < 60; tries++) {
      const s = k ? 2 : 3, x = 1 + Math.floor(r() * (N - s - 1)), y = 1 + Math.floor(r() * (N - s - 1)); if (yards.some(q => Math.abs(q.x - x - s / 2) < 3.2 && Math.abs(q.y - y - s / 2) < 3.2)) continue;
      for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) { if (i < s - 1) dig(at(x + i, y + j), 0); if (j < s - 1) dig(at(x + i, y + j), 1); }
      yards.push({ x: x + s / 2, y: y + s / 2, s }); k++;
    }
    // 壁を、つながった長い板にまとめる
    const walls = [], wall = (x0, y0, x1, y1) => walls.push({ x0: x0 - THICK, y0: y0 - THICK, x1: x1 + THICK, y1: y1 + THICK });
    for (let k = 0; k <= N; k++) for (const down of [0, 1]) { let from = -1; for (let i = 0; i <= N; i++) { const shut = i < N && (k === 0 || k === N || !(open[down ? at(k, i) : at(i, k)] >> (down ? 2 : 3) & 1)); if (shut && from < 0) from = i; if (!shut && from >= 0) { if (down) wall(k, from, k, i); else wall(from, k, i, k); from = -1; } } }
    // 4. 出発地点：道のりがなるべく離れるように選ぶ
    const m = { N, open, walls, yards }, starts = [Math.floor(r() * N * N)], near = new Float64Array(N * N).fill(1e9);
    const mark = c => field(m, c).forEach((d, e) => { near[e] = Math.min(near[e], Math.min(d, 12) * .2 + hyp(e % N - c % N, Math.floor(e / N) - Math.floor(c / N))); }), best = () => near.reduce((b, d, c) => d > near[b] ? c : b, 0);
    mark(starts[0]); starts[0] = best(); near.fill(1e9); mark(starts[0]); while (starts.length < n) { starts.push(best()); mark(starts[starts.length - 1]); }
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [starts[i], starts[j]] = [starts[j], starts[i]]; } m.starts = starts;
    // 縮む円：次の円は今の円の中に入り、最後は1つ目の広場へ
    const z = [{ x: N / 2, y: N / 2, r: N * RINGS[0] }]; for (let k = 1; k < RINGS.length; k++) { const p = z[k - 1], q = yards[0], rr = N * RINGS[k], d = hyp(q.x - p.x, q.y - p.y), go = Math.min(d, p.r - rr, k === RINGS.length - 1 ? 1e9 : d * (.4 + r() * .4)); z.push({ x: d ? p.x + (q.x - p.x) / d * go : p.x, y: d ? p.y + (q.y - p.y) / d * go : p.y, r: rr }); } m.rings = z;
    return m;
  }
  // そのマスまでの道のり
  function field(m, from) { const f = new Int16Array(m.N * m.N).fill(-1), q = [from]; f[from] = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; for (let d = 0; d < 4; d++) if (m.open[c] >> d & 1) { const e = c + DX[d] + DY[d] * m.N; if (f[e] < 0) { f[e] = f[c] + 1; q.push(e); } } } return f; }
  function zone(m, t) {
    let a = FIRST, k = 0; while (k < m.rings.length - 1 && t >= a + SHRINK) { k++; a += SHRINK + REST; }
    const p = m.rings[k], q = m.rings[k + 1]; if (!q) return { x: p.x, y: p.y, r: p.r, next: p, moving: false, left: 0 };
    const f = Math.max(0, Math.min(1, (t - a) / SHRINK)); return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, r: p.r + (q.r - p.r) * f, next: q, moving: f > 0, left: f > 0 ? a + SHRINK - t : a - t };
  }

  // ---- 動きと弾 ----
  // まっすぐ進んで最初に当たる壁。rad は動くものの半径
  function ray(m, x, y, dx, dy, rad) {
    let best = { d: 1e9, side: 0 };
    for (const b of m.walls) {
      let t0 = 1e-6, t1 = best.d, side = -1; const X0 = b.x0 - rad, X1 = b.x1 + rad, Y0 = b.y0 - rad, Y1 = b.y1 + rad;
      if (Math.abs(dx) < 1e-9) { if (x <= X0 || x >= X1) continue; } else { let a = (X0 - x) / dx, c = (X1 - x) / dx; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; side = 0; } t1 = Math.min(t1, c); }
      if (Math.abs(dy) < 1e-9) { if (y <= Y0 || y >= Y1) continue; } else { let a = (Y0 - y) / dy, c = (Y1 - y) / dy; if (a > c) [a, c] = [c, a]; if (a > t0) { t0 = a; side = 1; } t1 = Math.min(t1, c); }
      if (side >= 0 && t0 < t1) best = { d: t0, side };
    }
    return best;
  }
  // 弾の通り道：1回だけはね返る
  function path(m, x, y, a) {
    let dx = Math.cos(a), dy = Math.sin(a), left = REACH; const segs = []; let from = 0;
    for (let k = 0; k < 2 && left > 0; k++) { const h = ray(m, x, y, dx, dy, BR), len = Math.min(left, h.d); segs.push({ x, y, dx, dy, len, from }); from += len; left -= len; x += dx * len; y += dy * len; if (h.side) dy = -dy; else dx = -dx; x += dx * 1e-4; y += dy * 1e-4; }
    return { segs, len: from };
  }
  const spot = (p, s) => { const g = p.segs[1] && s > p.segs[1].from ? p.segs[1] : p.segs[0], d = s - g.from; return { x: g.x + g.dx * d, y: g.y + g.dy * d, dx: g.dx, dy: g.dy, back: g !== p.segs[0] }; };
  const sees = (m, a, b) => { const d = hyp(b.x - a.x, b.y - a.y); return d < .01 || ray(m, a.x, a.y, (b.x - a.x) / d, (b.y - a.y) / d, .02).d > d; };
  // 壁とほかの戦車を避けて動かす
  function drive(w, i, go, mag, dt) {
    const p = w.p[i]; if (go == null || mag <= 0) { p.mv = false; return; }
    if (p.fast > 0) mag *= QUICK; p.mv = true; p.x += Math.cos(go) * SPEED * mag * dt; p.y += Math.sin(go) * SPEED * mag * dt; const d = turn(go - p.b), back = Math.abs(d) > Math.PI / 2; p.b = turn(p.b + Math.max(-9 * dt, Math.min(9 * dt, back ? turn(d + Math.PI) : d))); clear(w, i);
  }
  function clear(w, i) {
    const p = w.p[i];
    w.p.forEach((q, j) => { if (j === i || q.dead) return; const d = hyp(p.x - q.x, p.y - q.y), r = R * 1.9; if (d < r && d > 1e-6) { p.x += (p.x - q.x) / d * (r - d); p.y += (p.y - q.y) / d * (r - d); } });
    for (let k = 0; k < 2; k++) for (const b of w.m.walls) { const x = Math.max(b.x0, Math.min(b.x1, p.x)), y = Math.max(b.y0, Math.min(b.y1, p.y)), d = hyp(p.x - x, p.y - y); if (d < R && d > 1e-6) { p.x += (p.x - x) / d * (R - d); p.y += (p.y - y) / d * (R - d); } }
    const e = THICK + R; p.x = Math.max(e, Math.min(w.m.N - e, p.x)); p.y = Math.max(e, Math.min(w.m.N - e, p.y));
  }

  function make(seed, cpus) {
    const m = maze(seed, cpus.length), w = { m, rnd: rng(seed), t: -READY, p: [], shots: [], items: [], drop: DROP, ev: [], id: 0, over: false, winner: null };
    cpus.forEach((cpu, i) => { const c = m.starts[i], x = c % m.N + .5, y = Math.floor(c / m.N) + .5, d = [0, 1, 2, 3].find(d => m.open[c] >> d & 1); w.p.push({ x, y, b: d * Math.PI / 2, a: d * Math.PI / 2, hp: LIFE, ammo: AMMO, max: AMMO, pow: 0, shield: 0, fast: 0, load: 0, cool: 0, safe: 0, burn: 0, dead: false, rank: 0, kills: 0, mv: false, cpu: !!cpu, trig: 0, see: null, was: -READY, ai: { goal: -1, f: null, next: rnd(w), fire: 1 + rnd(w), seen: {}, err: 0, bank: 0 } }); });
    return w;
  }
  const ev = (w, t, o) => w.ev.push(Object.assign({ t }, o)), alive = w => w.p.filter(p => !p.dead);
  function fire(w, i, a) {
    const p = w.p[i]; if (w.over || w.t < 0 || p.dead || p.cool > 0 || p.ammo < 1) return false; p.ammo--; p.cool = COOL; p.a = a; const pow = p.pow > 0 ? 1 : 0; p.pow -= pow;
    w.shots.push({ id: ++w.id, by: i, x: p.x, y: p.y, a, pow, t0: w.t, path: path(w.m, p.x, p.y, a), end: null }); ev(w, 'shot', { by: i, x: p.x, y: p.y, a, pow }); return true;
  }
  // ---- 補給物資 ----
  // 拾って得をするか。得をしない物は、拾わずに残しておく
  const useful = (p, k) => [p.max < MOST, p.pow < POWER, !p.shield, p.hp < LIFE, p.fast < 1][k];
  function take(p, k) { if (k === 0) { p.max++; p.ammo = p.max; p.load = 0; } if (k === 1) p.pow++; if (k === 2) p.shield = 1; if (k === 3) p.hp++; if (k === 4) p.fast = FAST; }
  // 次の円の中で、戦車やほかの物資から離れたマスに落とす
  function supply(w) {
    const m = w.m, n = zone(m, w.t).next, c = []; if (n.r < .8) return;
    for (let i = 0; i < m.N * m.N; i++) { const x = i % m.N + .5, y = Math.floor(i / m.N) + .5; if (hyp(x - n.x, y - n.y) < n.r - .3 && !w.p.some(p => !p.dead && hyp(p.x - x, p.y - y) < 1.6) && !w.items.some(q => hyp(q.x - x, q.y - y) < 2.2)) c.push([x, y]); }
    if (!c.length) return; const [x, y] = c[Math.floor(rnd(w) * c.length)], k = [0, 0, 0, 1, 1, 2, 2, 3, 4, 4][Math.floor(rnd(w) * 10)]; w.items.push({ id: ++w.id, k, x, y }); ev(w, 'drop', { x, y, k });
  }
  function supplies(w, z) {
    const n = alive(w).length, most = Math.ceil(n / 2) + 1; if (w.t >= w.drop) { for (let k = w.drop === DROP ? most - 1 : 1; k > 0 && w.items.length < most; k--) supply(w); w.drop = w.t + 4 + 8 / n; }
    w.items = w.items.filter(q => { if (hyp(q.x - z.x, q.y - z.y) > z.r) return false; let b = -1, bd = GRAB; w.p.forEach((p, i) => { const d = hyp(p.x - q.x, p.y - q.y); if (!p.dead && d < bd && useful(p, q.k)) { b = i; bd = d; } }); if (b < 0) return true; take(w.p[b], q.k); ev(w, 'get', { who: b, k: q.k, x: q.x, y: q.y }); return false; });
  }
  function hurt(w, i, by, dmg = 1) {
    const p = w.p[i]; p.safe = SAFE; if (by >= 0 && p.shield) { p.shield = 0; return ev(w, 'block', { who: i, by, x: p.x, y: p.y }); } p.hp = Math.max(0, p.hp - dmg); ev(w, 'hit', { who: i, by, hp: p.hp, dmg, x: p.x, y: p.y }); if (p.hp > 0) return;
    p.rank = alive(w).length; p.dead = true; p.mv = false; if (by >= 0 && by !== i) w.p[by].kills++; ev(w, 'kill', { who: i, by, x: p.x, y: p.y });
  }

  // CPU。見える敵を撃ち、いなければ近くの敵を探す。飛んでくる弾はときどきよける
  function think(w, i, dt) {
    const p = w.p[i], a = p.ai, m = w.m, z = zone(m, w.t), N = m.N, cell = q => Math.min(N - 1, Math.max(0, Math.floor(q.x))) + Math.min(N - 1, Math.max(0, Math.floor(q.y))) * N, here = cell(p), o = { go: null, mag: 1 };
    let foe = null, fd = 1e9; w.p.forEach((q, j) => { if (j === i || q.dead) return; const d = hyp(q.x - p.x, q.y - p.y); if (d < fd && d < 4.8 && sees(m, p, q)) { foe = q; fd = d; } });
    a.next -= dt; a.fire -= dt; a.sight = foe ? (a.sight || 0) + dt : 0;
    // 当てられたら、しばらく離れた所へ逃げる
    if (p.hp > a.hp) a.hp = p.hp; if (p.hp < (a.hp || LIFE)) { a.hp = p.hp; a.run = 3 + rnd(w) * 2; a.next = 0; } if (a.run > 0) a.run -= dt;
    if (a.next <= 0) {
      a.next = .5 + rnd(w) * .6; a.grab = false; const n = z.next, dn = hyp(p.x - n.x, p.y - n.y), out = hyp(p.x - z.x, p.y - z.y) > z.r - .6 || ((z.moving || z.left < 7) && dn > Math.max(.4, n.r - .7));
      // 近くの補給物資を取りに行く。敵が目の前にいるときは、あまり行かない
      let box = null; if (!out && w.items.length && rnd(w) < (foe ? .35 : .85)) { const f = field(m, here); let bd = 7; w.items.forEach(q => { const d = f[cell(q)]; if (d < bd && useful(p, q.k)) { box = q; bd = d; } }); }
      if (out) a.goal = cell(n.r > 0 ? { x: n.x + (rnd(w) - .5) * n.r, y: n.y + (rnd(w) - .5) * n.r } : n);
      else if (box) { a.goal = cell(box); a.grab = true; }
      else if (a.run > 0) { if (a.next2 !== p.hp) { a.next2 = p.hp; const f = field(m, here), far = []; f.forEach((d, c) => { if (d > 4 && d < 9 && (!foe || hyp(c % N + .5 - foe.x, Math.floor(c / N) + .5 - foe.y) > fd + 1)) far.push(c); }); if (far.length) a.goal = far[Math.floor(rnd(w) * far.length)]; } }
      else { const f = field(m, here); let b = null, bd = 1e9; w.p.forEach((q, j) => { if (j !== i && !q.dead && f[cell(q)] < bd) { b = q; bd = f[cell(q)]; } }); if (b && bd < 6 && rnd(w) < .55) { const c = cell(b); a.goal = bd <= 2 ? here : c; if (bd <= 2) { const w4 = [0, 1, 2, 3].filter(d => m.open[here] >> d & 1), d = w4[Math.floor(rnd(w) * w4.length)]; a.goal = here + DX[d] + DY[d] * N; } } else if (a.goal < 0 || a.goal === here) a.goal = Math.floor(rnd(w) * N * N); }
      a.f = field(m, a.goal); a.err = (rnd(w) + rnd(w) - 1) * .6;
      a.bank = null; if (!foe && p.ammo === p.max && rnd(w) < .3) for (let k = 0; k < 8 && a.bank == null; k++) { const g = rnd(w) * 6.283, q = path(m, p.x, p.y, g), s = q.segs[1]; if (s && w.p.some((e, j) => j !== i && !e.dead && hyp(e.x - p.x, e.y - p.y) < 4.5 && close(s, e) < .3) && close(s, p) > .6) a.bank = g; }      // 壁にはね返して当たる向き
    }
    if (a.f && (a.goal !== here || a.grab || z.next.r === 0)) { let c = here; for (let d = 0; d < 4; d++) if (m.open[here] >> d & 1) { const e = here + DX[d] + DY[d] * N; if (a.f[e] < a.f[c]) c = e; } const x = c % N + .5, y = Math.floor(c / N) + .5; if (hyp(x - p.x, y - p.y) > .12) o.go = Math.atan2(y - p.y, x - p.x); }
    for (const s of w.shots) {
      if (s.end != null) continue; const at = (w.t - s.t0) * SHOT; if (at > s.path.len || hyp(s.x - p.x, s.y - p.y) > 9) continue; let near = null; for (let k = 1; k < 6; k++) { const q = spot(s.path, Math.min(s.path.len, at + k * .55)); if ((s.by !== i || q.back) && hyp(q.x - p.x, q.y - p.y) < .5) { near = q; break; } }
      if (!near) continue; if (a.seen[s.id] == null) a.seen[s.id] = rnd(w) < .7; if (!a.seen[s.id]) continue; const side = (p.x - near.x) * -near.dy + (p.y - near.y) * near.dx >= 0 ? 1 : -1, g = Math.atan2(near.dx * side, -near.dy * side); o.go = ray(m, p.x, p.y, Math.cos(g), Math.sin(g), R * .9).d > .3 ? g : g + Math.PI; break;
    }
    let want = o.go == null ? p.a : o.go; if (foe) { const lead = fd / SHOT, vx = foe.mv ? Math.cos(foe.dir || 0) * SPEED : 0, vy = foe.mv ? Math.sin(foe.dir || 0) * SPEED : 0; want = Math.atan2(foe.y + vy * lead * .7 - p.y, foe.x + vx * lead * .7 - p.x) + a.err; } else if (a.bank != null) want = a.bank;
    const d = turn(want - p.a); p.a = turn(p.a + Math.max(-4 * dt, Math.min(4 * dt, d))); if ((foe || a.bank != null) && Math.abs(d) < .06 && a.fire <= 0 && p.ammo > 0 && (!foe || a.sight > .55)) { o.fire = true; o.fa = p.a; a.fire = .9 + rnd(w) * 1.4; a.bank = null; a.err = (rnd(w) + rnd(w) - 1) * .6; }
    return o;
  }
  const close = (s, q) => { const t = Math.max(0, Math.min(s.len, (q.x - s.x) * s.dx + (q.y - s.y) * s.dy)); return hyp(s.x + s.dx * t - q.x, s.y + s.dy * t - q.y); };

  // dt 秒進める。input[i] = { go, mag, a, fire, fa }。オンラインの相手は { x, y, b, a, fire, fa }（自分の位置は自分で決める）
  function step(w, dt, input) {
    if (w.over) return; const was = w.t; w.t += dt; w.ev = []; if (was < 0 && w.t >= 0) ev(w, 'go', {}); const z = zone(w.m, w.t); if (z.moving && !zone(w.m, was).moving) ev(w, 'zone', {});
    w.p.forEach((p, i) => {
      if (p.dead) return; const x = p.x, y = p.y, o = (w.t < 0 ? !p.cpu && input[i] && { a: input[i].a } : p.cpu ? think(w, i, dt) : input[i]) || {};
      if (Number.isFinite(o.x)) { const dx = o.x - p.x, dy = o.y - p.y, d = hyp(dx, dy), k = d ? Math.min(1, SPEED * 3 * dt / d) : 0; p.x += dx * k; p.y += dy * k; p.mv = d > .005; p.b = o.b; } else drive(w, i, o.go, o.mag == null ? 1 : o.mag, dt);
      if (p.mv) p.dir = Math.atan2(p.y - y, p.x - x); if (Number.isFinite(o.a) && !p.cpu) p.a = o.a;
      p.cool -= dt; if (p.safe > 0) p.safe -= dt; if (p.fast > 0) p.fast -= dt; if (p.ammo < p.max) { p.load += dt; if (p.load >= LOAD) { p.load = 0; p.ammo++; } }
      if (o.fire) { p.trig = .3; p.fa = o.fa; } if (p.trig > 0) { p.trig -= dt; if (fire(w, i, p.fa)) p.trig = 0; }
    });
    if (w.t >= 0) supplies(w, z);
    // 弾が当たったか。オンラインの相手は、その人の画面で見えている時刻（see）で決める
    w.p.forEach((p, i) => {
      const now = p.see == null ? w.t : Math.max(w.t - LATE, Math.min(w.t, p.see)), from = Math.min(p.was, now); p.was = Math.max(p.was, now); if (p.dead || now <= from) return;
      for (const s of w.shots) { if (s.end != null || p.dead) continue; const a = Math.max(0, (from - s.t0) * SHOT), b = Math.min(s.path.len, (now - s.t0) * SHOT); for (let d = a + .06; d < b + .06; d += .06) { const q = spot(s.path, Math.min(d, b)); if ((s.by === i && !q.back) || hyp(q.x - p.x, q.y - p.y) > R + BR) continue; s.end = s.t0 + Math.min(d, b) / SHOT; if (p.safe <= 0) hurt(w, i, s.by, s.pow ? 2 : 1); break; } }
    });
    w.shots = w.shots.filter(s => w.t < (s.end != null ? s.end : s.t0 + s.path.len / SHOT) + LATE + .2);
    // 円の外。残り全員が同時に倒れるときは、1台だけ残す
    const die = []; w.p.forEach((p, i) => { if (p.dead) return; if (hyp(p.x - z.x, p.y - z.y) > z.r) p.burn += dt; else p.burn = Math.max(0, p.burn - dt * 2); if (p.burn >= BURN) { p.burn = 0; die.push(i); } });
    const last = die.filter(i => w.p[i].hp === 1); if (last.length && last.length === alive(w).length) die.splice(die.indexOf(last[Math.floor(rnd(w) * last.length)]), 1); die.forEach(i => hurt(w, i, -1));
    const l = alive(w); if (l.length < 2) { w.over = true; if (l[0]) l[0].rank = 1; w.winner = w.p.findIndex(p => p.rank === 1); }
  }

  // ---- オンライン：部屋を作った人が計算し、今の様子を送る。迷路は種から同じものを作るので送らない ----
  const r2 = (x, n = 100) => Math.round(x * n) / n;
  const pack = (w, log) => ({ T: r2(w.t, 1000), o: w.over ? 1 : 0, p: w.p.map(p => [r2(p.x), r2(p.y), r2(p.b), r2(p.a), p.hp, p.ammo, r2(Math.max(0, p.safe)), r2(p.burn), p.kills, p.rank, p.mv ? 1 : 0, p.max, p.pow, p.shield, r2(Math.max(0, p.fast))]), i: w.items.map(q => [q.id, q.k, q.x, q.y]), s: w.shots.map(s => [s.id, s.by, r2(s.x, 1000), r2(s.y, 1000), r2(s.a, 1000), r2(s.t0, 1000), s.end == null ? 0 : r2(s.end, 1000), s.pow]), e: log });
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  const okPack = (m, n) => Number.isFinite(m.T) && Array.isArray(m.p) && m.p.length === n && m.p.every(p => nums(p, 15)) && Array.isArray(m.i) && m.i.length < 20 && m.i.every(q => nums(q, 4) && !!ITEMS[q[1]]) && Array.isArray(m.s) && m.s.length < 99 && m.s.every(s => nums(s, 8) && s[1] >= 0 && s[1] < n) && Array.isArray(m.e);
  function unpack(w, m) {
    w.t = m.T; w.over = !!m.o; m.p.forEach((a, i) => { const [x, y, b, t, hp, ammo, safe, burn, kills, rank, mv, max, pow, shield, fast] = a; Object.assign(w.p[i], { x, y, b, a: t, hp, ammo, safe, burn, kills, rank, mv: !!mv, max, pow, shield, fast, dead: hp <= 0 }); }); w.items = m.i.map(([id, k, x, y]) => ({ id, k, x, y }));
    const old = new Map(w.shots.map(s => [s.id, s])); w.shots = m.s.map(([id, by, x, y, a, t0, end, pow]) => { const s = old.get(id) || { id, by, x, y, a, t0, pow, path: path(w.m, x, y, a) }; s.end = end || null; return s; }); return w;
  }

  // ほかのゲームと同じ形の入口。bots: 足りない分を CPU で埋めて、この台数にする
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, winner: null, turn: 0, tk: 0, seed: 1, bots: 0 });
  function start(s, seed) { const ids = s.players.slice(0, 8).map(p => p.id), n = Math.max(2, ids.length, Math.min(8, s.bots || 0)); return Object.assign(s, { phase: 'play', seed, items: [], winner: null, turn: 0, tk: s.tk + 1, res: null, ids, n, w: make(seed, Array.from({ length: n }, (_, i) => !s.players[i] || !!s.players[i].cpu)) }); }
  root.Tank = { ITEMS, MOST, FAST, GRAB, useful, take, R, THICK, SPEED, LIFE, AMMO, SHOT, BURN, READY, COOL, FIRST, SIZES, maze, field, zone, ray, path, spot, sees, drive, make, step, fire, pack, unpack, okPack, turn, alive: () => 8, nextTurn: s => s.turn, move: () => false, start, fresh };
  if (typeof module !== 'undefined') module.exports = root.Tank;
})(typeof window !== 'undefined' ? window : globalThis);

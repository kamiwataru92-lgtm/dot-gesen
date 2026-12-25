// 荒野の決闘の絵。手前に自分の後ろ姿、奥に相手。沈む夕日に向かって撃つ
(function () {
  const D = Duel, INK = '#3b1526', BACK = 7, still = matchMedia('(prefers-reduced-motion: reduce)');
  let g, W, H, u, cx, hor, cam, up;
  // 場所（横 x、高さ y、奥行き z）を画面の位置に直す
  const P = (x, y, z) => { const k = u * BACK / (z + BACK); return [cx + (x - cam) * k, hor + (up - y) * k, k]; };
  const poly = (c, ...a) => { g.fillStyle = c; g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  const oval = (c, x, y, a, b) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const quad = (c, x, z1, z2, y1, y2) => poly(c, P(x, y1, z1), P(x, y2, z1), P(x, y2, z2), P(x, y1, z2));

  // 通りの両側の建物：[左右, 手前, 奥, 高さ, 壁, 正面, 看板]
  const TOWN = [[-1, 30, 36, 3.2, '#8f4638', '#6f3034'], [1, 29, 36, 4, '#a4553c', '#7a3636'], [-1, 22, 28, 4.6, '#a85a3e', '#7d3a37'], [1, 21, 27, 3.4, '#8f4638', '#6b2d33'], [-1, 14.5, 20.5, 3.8, '#96493a', '#6f3034'], [1, 13.5, 19.5, 5, '#b2643f', '#843e38'], [-1, 6.5, 13, 5.2, '#b2643f', '#843e38'], [1, 5.5, 12, 4.1, '#9c4f3b', '#742f35'], [-1, -2, 5, 4, '#96493a', '#6f3034'], [1, -2.5, 4, 4.8, '#a85a3e', '#7d3a37']];
  function house([s, a, b, h, wall, face]) {
    const x = s * 4.7, X = s * 11; quad(wall, x, a, b, 0, h);
    poly(face, P(x, 0, a), P(x, h + .5, a), P(X, h + .5, a), P(X, 0, a));
    const n = 3, w = (b - a) / n; for (let i = 0; i < n; i++) { const c = a + w * (i + .25), d = a + w * (i + .75); if (i === 1) quad('#4a1c2a', x, c, d, 0, 1.9); else quad('#ffcf6b', x, c, d, 1, 1.9); if (h > 4) quad('#5c2530', x, c, d, 2.7, 3.5); }
    poly('#5c2530', P(x, 2.3, a), P(x, 2.3, b), P(x - s * .8, 2.05, b), P(x - s * .8, 2.05, a)); quad('#d98a4a', x, a, b, h - .35, h);
  }
  function scenery(t) {
    const sky = g.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, '#d2483a'); sky.addColorStop(.55, '#f08a3c'); sky.addColorStop(1, '#ffc65c'); g.fillStyle = sky; g.fillRect(0, 0, W, hor + 2);
    const sx = cx - cam * u * .1, r = Math.min(W * .3, H * .15); oval('#ffdf8a60', sx, hor - r * .45, r * 1.22, r * 1.22); oval('#fff0b8', sx, hor - r * .45, r, r);
    const far = cx - cam * u * .16, m = (x, w, h) => { const z = u * .5; poly('#a33f42', [far + (x - w) * z, hor + 1], [far + (x - w * .72) * z, hor - h * z], [far + (x + w * .66) * z, hor - h * z], [far + (x + w) * z, hor + 1]); }; m(-3.4, 1.7, 1.5); m(3.8, 1.3, 1.9); m(8.5, 2.6, 1.3); m(-9, 2.8, 1.8);
    const land = g.createLinearGradient(0, hor, 0, H); land.addColorStop(0, '#f0a552'); land.addColorStop(.5, '#dc8748'); land.addColorStop(1, '#b9603f'); g.fillStyle = land; g.fillRect(0, hor, W, H - hor);
    for (const x of [-1.5, 1.4]) poly('#c4703f55', P(x - .1, 0, -5), P(x + .16, 0, -5), P(x + .1, 0, 45), P(x - .06, 0, 45));      // わだち
    for (let i = 0; i < 26; i++) { const x = Math.sin(i * 12.99) * 4.2, z = (i * 7.3) % 26 - 4.5, [a, b, k] = P(x, 0, z); oval('#a9553a', a, b, k * .07, k * .025); }
    TOWN.forEach(house);
    if (!still.matches) { const z = 15, x = ((t * 1.7) % 16) - 8, [a, b, k] = P(x, .35 + Math.abs(Math.sin(t * 4)) * .3, z); g.save(); g.translate(a, b); g.rotate(t * 5); g.strokeStyle = '#7a3a2c'; g.lineWidth = k * .05; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(0, 0, k * .36, k * .16, i * .8, 0, 7); g.stroke(); } g.restore(); }
  }

  const F = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? (p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)); g.closePath(); g.fill(); g.stroke(); };
  // ガンマン。1 が約1メートル。back は後ろ姿
  function gunman(x, z, o) {
    const [px, py, k] = P(x, 0, z), run = Math.abs(o.vx) > .4 && !o.down, ph = o.time * 15, a = run ? Math.sin(ph) : 0;
    g.save(); g.translate(px, py);
    poly('#5a223366', [-k * .34, 0], [k * .34, 0], [k * .62, k * .62], [-k * .1, k * .62]); oval('#5a223388', 0, 0, k * .46, k * .12);      // 夕日でのびる影
    if (o.down) { g.translate(0, -k * .16); g.rotate((o.back ? 1 : -1) * Math.min(1, o.down * 3) * 1.45); } else g.rotate(Math.max(-.16, Math.min(.16, o.vx * .035)));
    if (o.safe > 0 && !o.down && Math.sin(o.time * 34) > .2) g.globalAlpha = .45;
    g.scale(k, k); g.strokeStyle = INK; g.lineWidth = .055; g.lineJoin = g.lineCap = 'round'; const bob = run ? Math.abs(a) * -.05 : 0, dark = o.dark, main = o.color;
    [[-.17, a], [.17, -a]].forEach(([lx, q]) => { const f = q * .16; F('#54404a', [[lx - .13, -.8], [lx + .13, -.8], [lx + .11 + f, -.16], [lx - .11 + f, -.16]]); F('#6b3324', [[lx - .13 + f, -.28 - Math.max(0, q) * .1], [lx + .12 + f, -.28 - Math.max(0, q) * .1], [lx + .16 + f, -Math.max(0, q) * .12], [lx - .15 + f, -Math.max(0, q) * .12]]); });
    g.translate(0, bob);
    const kick = Math.max(0, 1 - o.shot / .16), arm = o.guard ? 0 : 1;
    const gun = () => { if (!arm) return; g.save();
      if (o.back) { g.translate(.38, -1.3 + kick * .12); g.rotate(kick * -.25); F(main, [[-.1, .06], [.1, .04], [.05, -.42], [-.09, -.4]]); oval('#e8b48a', -.02, -.45, .08, .08); g.fillStyle = '#39414e'; g.fillRect(-.055, -.78, .07, .32); g.fillRect(-.075, -.56, .11, .12); if (o.shot < .07) flash(-.02, -.9, .3); }
      else { g.translate(-.36, -1.2 - kick * .1); F(main, [[-.02, -.12], [.2, -.1], [.16, .14], [-.08, .12]]); oval('#e8b48a', -.08, 0, .1, .1); oval('#39414e', -.09, -.06, .085, .085); oval('#0e0a10', -.09, -.06, .04, .04); if (o.shot < .07) flash(-.09, -.06, .34); }
      g.restore(); };
    const flash = (x, y, r) => { g.fillStyle = '#fff6c9'; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, d = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.fill(); };
    if (o.back) gun();
    const sw = a * .05; F(main, [[-.26, -1.48], [.26, -1.48], [.5, -1.2, .52 + sw, -.7], [0, -.52, -.52 + sw, -.7], [-.5, -1.2, -.26, -1.48]]);      // ポンチョ
    g.save(); g.clip(); g.fillStyle = dark; g.fillRect(-1, -.95, 2, .1); g.fillStyle = '#ffe3a6'; g.fillRect(-1, -.83, 2, .06); g.restore();
    if (o.back) { oval('#4a2b22', 0, -1.62, .2, .2); F(dark, [[-.22, -1.5], [.22, -1.5], [0, -1.24]]); }
    else { g.fillStyle = '#e8b48a'; g.beginPath(); g.ellipse(0, -1.64, .21, .22, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.fillRect(-.12, -1.7, .06, .07); g.fillRect(.06, -1.7, .06, .07); F(dark, [[-.21, -1.62], [.21, -1.62], [.16, -1.42], [0, -1.32], [-.16, -1.42]]); }
    F(o.hat, [[-.24, -1.78], [-.22, -2.12], [-.1, -2.2, 0, -2.1], [.1, -2.2, .22, -2.12], [.24, -1.78]]); g.fillStyle = dark; g.fillRect(-.235, -1.88, .47, .08);
    g.fillStyle = o.hat; g.beginPath(); g.ellipse(0, -1.78, .5, .1, 0, 0, 7); g.fill(); g.stroke();
    if (!o.back) gun();
    if (o.guard) { const y = o.back ? -1.28 : -1.12; g.globalAlpha = o.back ? .82 : 1; for (let i = -2; i < 3; i++) { F(i % 2 ? '#a9683d' : '#bd7b48', [[i * .24 - .12, y - .58 + Math.abs(i) * .03], [i * .24 + .12, y - .58 + Math.abs(i) * .03], [i * .24 + .12, y + .55], [i * .24 - .12, y + .55]]); } g.fillStyle = '#39414e'; g.fillRect(-.62, y - .32, 1.24, .1); g.fillRect(-.62, y + .24, 1.24, .1); if (o.plate < 2) { g.beginPath(); g.moveTo(-.3, y - .5); g.lineTo(-.1, y - .1); g.lineTo(-.24, y + .12); g.stroke(); } if (o.plate < 1) { g.beginPath(); g.moveTo(.4, y - .4); g.lineTo(.12, y); g.lineTo(.3, y + .4); g.stroke(); } }
    g.restore();
  }
  function bullet(x, k, mine, me) {      // k は 0（撃った人）〜1（相手）
    const at = q => (mine ? q : 1 - q) * D.FAR, tail = Math.max(0, k - .13), z = Math.max(-5.5, at(k)), y = 1.25, [a, b, s] = P(x, y, z), [c, d, e] = P(x, y, Math.max(-5.5, at(tail))), [, f, q] = P(x, 0, z);
    oval('#3b152690', a, f, q * .13, q * .04); poly(mine ? '#fff3cf90' : '#ff5a2c', [c - e * .02, d], [c + e * .02, d], [a + s * .11, b], [a - s * .11, b]); oval(INK, a, b, s * .15, s * .15); oval(mine ? '#ffe3a6' : '#fff6c9', a, b, s * .11, s * .11);
  }

  // v: { w, me（手前の人）, t（見せる時刻）, time, fx, cam }
  function draw(cv, v) {
    const r = Math.min(devicePixelRatio || 1, 2), box = v.fixed ? null : cv.getBoundingClientRect(); W = v.fixed ? cv.width : box.width; H = v.fixed ? cv.height : box.height; if (!W || !H) return;
    if (!v.fixed && (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r))) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    g = cv.getContext('2d'); g.setTransform(v.fixed ? 1 : r, 0, 0, v.fixed ? 1 : r, 0, 0);
    const w = v.w, i = v.me, S = i ? -1 : 1, me = w.p[i], foe = w.p[1 - i], tall = H > W * 1.2;
    u = Math.min(W / 4.7, H * (tall ? .105 : .17)); cx = W / 2; cam = me.x * S * .4; const foot = H * (tall ? .68 : .85), drop = H * (tall ? .26 : .4); up = drop / (u * (1 - BACK / (BACK + D.FAR))); hor = foot - up * u;
    const hurt = v.fx.find(e => e.t === 'hit' && e.who === i && v.time - e.at < .3); g.save(); if (hurt && !still.matches) g.translate(Math.sin(v.time * 90) * 7, Math.cos(v.time * 70) * 5);
    scenery(v.time);
    const inc = w.shots.filter(s => s.by !== i), out = w.shots.filter(s => s.by === i), K = s => (v.t - s.t0) / D.FLIGHT, on = s => K(s) >= 0 && K(s) < 1 + D.PAST / D.FLIGHT, shot = j => { const e = v.fx.filter(e => e.t === 'shot' && e.by === j).pop(); return e ? v.time - e.at : 9; };
    const man = (p, j) => ({ vx: p.vx * S, time: v.time, safe: p.safe, guard: p.guard, plate: p.plate, shot: shot(j), down: p.hp <= 0 ? .01 + Math.max(0, v.time - (v.downAt || v.time)) : 0 });
    inc.filter(s => K(s) < 1).forEach(s => { const [a, b, k] = P(s.x * S, 0, 0), q = Math.max(0, K(s)); g.lineWidth = 4; g.strokeStyle = '#e0261c'; g.fillStyle = '#e0261c' + (q > .5 ? '80' : '50'); g.beginPath(); g.ellipse(a, b, k * D.HIT, k * D.HIT * .34, 0, 0, 7); g.fill(); g.stroke(); });
    gunman(foe.x * S, D.FAR, Object.assign(man(foe, 1 - i), { color: '#8e2f6b', dark: '#4d1743', hat: '#2f2a3c' }));
    out.filter(on).forEach(s => bullet(s.x * S, K(s), true)); inc.filter(s => on(s) && K(s) < 1).forEach(s => bullet(s.x * S, K(s), false));
    gunman(me.x * S, 0, Object.assign(man(me, i), { back: true, color: '#1f7f86', dark: '#124e57', hat: '#e2b065' }));
    inc.filter(s => on(s) && K(s) >= 1).forEach(s => bullet(s.x * S, K(s), false));
    v.fx.forEach(e => {
      const q = v.time - e.at; if (!['hit', 'block', 'break'].includes(e.t) || q > .5) return; const [a, b, k] = P((e.t === 'break' ? w.p[e.who].x : e.x) * S, 1.2, e.who === i ? 0 : D.FAR), n = e.t === 'break' ? 14 : 9;
      if (e.t === 'hit' && q < .16) { g.fillStyle = '#fff6c9'; g.beginPath(); for (let j = 0; j < 20; j++) { const c = j * Math.PI / 10, d = k * (j % 2 ? .3 : .75); g.lineTo(a + Math.cos(c) * d, b + Math.sin(c) * d); } g.fill(); }
      g.fillStyle = e.t === 'hit' ? '#e0261c' : '#bd7b48'; for (let j = 0; j < n; j++) { const c = j * 2.4 + e.at, d = k * q * (2 + j % 3), z = k * .16 * (1 - q * 2); g.save(); g.translate(a + Math.cos(c) * d, b + Math.sin(c) * d + k * q * q * 5); g.rotate(c + q * 9); g.fillRect(-z / 2, -z / 4, z, z / 2); g.restore(); }
    });
    g.restore();
    if (hurt) { const q = 1 - (v.time - hurt.at) / .3, z = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .65); z.addColorStop(0, '#c8201800'); z.addColorStop(1, '#c82018'); g.globalAlpha = q; g.fillStyle = z; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  window.Desert = { draw };
  const pv = document.getElementById('pvDuel'); if (pv) { const w = D.make(1, [0, 0]); w.p[0].x = -.9; w.p[1].x = .7; w.shots = [{ id: 1, by: 1, x: .5, t0: -.3 }]; draw(pv, { w, me: 0, t: 0, time: 1, fixed: true, fx: [{ t: 'shot', by: 0, at: .98 }] }); }
})();

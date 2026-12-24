// シーソー本編の描画（なめらかなイラスト）
(function () {
  const C = Core, S = 400, MID = 200, PIV = 292, CW = 27, IW = 27, IH = 25, FLOOR = 366, MAXA = 13 * Math.PI / 180;
  const INK = '#24405a', TEAM = ['#ff7a96', '#4aa8f0', '#ffc928', '#5cc46a'];
  let g;
  const off = c => (c > 0 ? c - .5 : c + .5) * CW + Math.sign(c) * 7;            // 支点から列の中心まで
  const ux = u => { const d = u - 6; return MID + d * CW + Math.sign(d) * 7 * Math.min(1, Math.abs(d) * 2); };
  const rr = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const el = (c, x, y, a, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill(); };
  const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); };
  // 重り。原点は底の中央、幅27・高さ25
  const DRAW = [
    () => { el('#f28a2e', -5, -1.2, 3.4, 1.6); el('#f28a2e', 5, -1.2, 3.4, 1.6); el('#ffd23f', 0, -12, 11.5, 11); el('#f5b91f', -11, -10, 3, 5); el('#f5b91f', 11, -10, 3, 5); el(INK, -4, -15, 1.5); el(INK, 4, -15, 1.5); poly('#f28a2e', [-3, -12], [3, -12], [0, -8.5]); el('#ff9d8a', -7.5, -11.5, 1.9, 1.3); el('#ff9d8a', 7.5, -11.5, 1.9, 1.3); },
    () => { poly('#fff', [-12, -13], [-10.5, -25], [-3, -19]); poly('#e59a4c', [12, -13], [10.5, -25], [3, -19]); rr('#fff', -13, -20.5, 26, 20.5, 9); g.save(); g.beginPath(); g.roundRect(-13, -20.5, 26, 20.5, 9); g.clip(); el('#e59a4c', 10, -20, 8, 7); el('#5b5160', -13, -3, 7, 6); g.restore(); el(INK, -5, -11.5, 1.6); el(INK, 5, -11.5, 1.6); el('#ff8ba6', 0, -8.6, 1.5, 1.1); line(INK, 1, [-3, -6], [-1.5, -5], [0, -6.4], [1.5, -5], [3, -6]); },
    () => { line(INK, 1.6, [-6, -25], [0, -19], [6, -25]); rr('#e8503f', -13, -20, 26, 20, 4); rr('#3a2f45', -10.5, -17, 16, 14, 4); rr('#8fd8ef', -9, -15.5, 13, 11, 3); poly('#d8f4fb', [-6, -15.5], [-2, -15.5], [-7, -4.5], [-9, -4.5], [-9, -9]); el('#fff', 9.2, -13, 1.9); el('#fff', 9.2, -7.5, 1.9); },
    () => { rr('#dff3ea', -10.5, -25, 21, 25, 3.5); rr('#b9ddd0', 6, -25, 4.5, 25, [0, 3.5, 3.5, 0]); rr('#8fbcae', -10.5, -16.2, 21, 1.4, 0); rr('#6d8f86', -7.5, -22.5, 2, 4.5, 1); rr('#6d8f86', -7.5, -13, 2, 7, 1); rr('#ff7a96', 0, -11, 3.5, 3.5, 1); },
    () => { el('#5f9180', 0, -2.6, 13.5, 3.4); rr('#7fb09c', -10.5, -13.5, 21, 12, 7); el('#5f9180', 0, -4.6, 4.5, 2.6); poly('#a7cdbd', [-3.5, -13], [3.5, -13], [0, -7]); el('#7fb09c', 0, -16.5, 6.6, 6.2); el('#4c7768', 0, -20, 6.9, 3.6); el('#4c7768', 0, -23.2, 3, 2.2); line(INK, 1, [-4, -16], [-1.6, -16]); line(INK, 1, [1.6, -16], [4, -16]); el('#f3d27a', 0, -18.3, .9); line(INK, .9, [-1.4, -12.6], [1.4, -12.6]); }
  ];
  function item(k, x, y, rot, by, alpha) {
    g.save(); g.translate(x, y); g.rotate(rot || 0); if (alpha) g.globalAlpha = alpha; DRAW[k]();
    if (by != null) { el('#fff', 10, -3, 4.4); el(TEAM[by], 10, -3, 3.2); } g.restore();
  }
  function scene(t) {
    g.fillStyle = '#cdeefa'; g.fillRect(-300, -20, S + 600, S + 40); el('#fff3c4', 330, 88, 30); el('#ffe07a', 330, 88, 23);
    const cloud = (x, y, z) => { x = x % 520 - 60; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, 70 * z, 18 * z, 9 * z); g.fill(); el('#fff', x + 25 * z, y, 15 * z); el('#fff', x + 45 * z, y + 2, 11 * z); };
    cloud(60 + t * 5, 128, 1); cloud(300 + t * 3.4, 170, .7); cloud(470 + t * 4, 98, .8);
    el('#c1e6c6', -90, 392, 150, 70); el('#b5e0c0', 500, 392, 150, 70); el('#b5e0c0', 70, 380, 150, 90); el('#a5d8ae', 320, 390, 170, 84); el('#c1e6c6', 210, 384, 120, 50);
    for (const [x, z] of [[28, 1], [62, .7], [352, .9], [382, 1.15]]) { rr('#a4734d', x - 2.5 * z, FLOOR - 16 * z, 5 * z, 18 * z, 1); el('#5fb567', x, FLOOR - 28 * z, 14 * z, 17 * z); el('#79c77c', x - 3 * z, FLOOR - 33 * z, 8 * z, 9 * z); }
    g.fillStyle = '#7cc576'; g.fillRect(-300, FLOOR, S + 600, 70); g.fillStyle = '#93d38a'; g.fillRect(-300, FLOOR, S + 600, 5);
  }
  function draw(cv, v) {
    const r = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); const z = v.cover ? w / S : h / S, q = v.shake ? 6 : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#cdeefa'; g.fillRect(0, 0, w, h);
    g.setTransform(z, 0, 0, z, (w - S * z) / 2 + (Math.random() - .5) * q * z, (v.cover ? h - 392 * z : 0) + (Math.random() - .5) * q * z);
    scene(v.time);
    const rot = v.ang * MAXA, n = {};
    const at = (c, hi) => { const x = off(c), y = -8 - hi * IH; return [MID + x * Math.cos(rot) - y * Math.sin(rot), PIV + x * Math.sin(rot) + y * Math.cos(rot)]; };
    // 落ちる場所
    if (v.craneCol != null && !v.fall && !v.wait) {
      const hi = C.height(v.items, v.craneCol), full = hi >= C.HIGH, p = at(v.craneCol, Math.min(hi, C.HIGH)), x = MID + off(v.craneCol) * Math.cos(rot);
      rr(full ? '#ff6b5733' : '#ffffff80', x - 13.5, 92, 27, Math.max(0, p[1] - 92), 8); item(v.k, p[0], p[1], rot, null, .45);
    }
    // 台と板
    poly('#d94f3d', [MID - 9, PIV + 2], [MID + 9, PIV + 2], [MID + 34, FLOOR + 3], [MID - 34, FLOOR + 3]); poly('#ff6b57', [MID - 9, PIV + 2], [MID + 2, PIV + 2], [MID + 12, FLOOR + 3], [MID - 34, FLOOR + 3]);
    rr('#b8402f', MID - 42, FLOOR, 84, 8, 4);
    g.save(); g.translate(MID, PIV); g.rotate(rot);
    rr('#c98a3e', -181, -5, 362, 13, 6.5); rr('#f0b559', -181, -8, 362, 12, 6);
    for (const c of C.COLS) rr('#d99a45', off(c) - 10, -4, 20, 3, 1.5);
    rr('#fff', -5, -30, 10, 26, 5); g.restore();
    const loose = v.lim < 20; el(INK, MID, PIV, 9); el(loose ? '#ff6b57' : '#dfe8ea', MID, PIV, 6.5); g.save(); g.translate(MID, PIV); g.rotate((20 - v.lim) * .35); rr(INK, -4.5, -1, 9, 2, 1); g.restore();
    v.items.forEach((it, i) => {
      const hi = n[it.c] = (n[it.c] || 0) + 1, p = at(it.c, hi - 1);
      if (!v.boom) return item(it.k, p[0], p[1], rot, it.by);
      const t = Math.max(0, v.boom.t - i % 5 * .04), vx = v.boom.side * (50 + i * 23 % 90) + it.c * 9, end = 1.15, u = Math.min(t, end), gy = FLOOR + 6 + i % 4 * 6;
      let y = p[1] - (90 + i * 37 % 90) * t + 420 * t * t; if (y > gy) y = gy;
      item(it.k, Math.max(16, Math.min(S - 16, p[0] + vx * u)), y, (i % 2 ? 1 : -1) * Math.min(t, end) * (i % 3) * 1.37, it.by);
    });
    if (v.fall) { const p = at(v.fall.c, C.height(v.items, v.fall.c)), e = v.fall.p * v.fall.p; item(v.fall.k, p[0], 84 + (p[1] - 84) * e, rot * e, v.fall.by); }
    // クレーン
    if (v.cover) return;
    rr('#8fa6b5', -300, 14, S + 600, 9, 0); rr('#b9cad4', -300, 14, S + 600, 4, 0);
    if (v.u != null) {
      const x = ux(v.u), o = v.fall ? 5 : 0; rr(INK, x - 1.5, 26, 3, 24, 0); rr('#ff6b57', x - 17, 8, 34, 21, 7); rr('#ff9382', x - 17, 8, 34, 7, [7, 7, 0, 0]);
      line(INK, 3, [x - 9, 51], [x + 9, 51]); line(INK, 3, [x - 9, 51], [x - 17 - o, 60], [x - 15 - o, 74]); line(INK, 3, [x + 9, 51], [x + 17 + o, 60], [x + 15 + o, 74]);
      if (v.k != null) { item(v.k, x, 82, 0); const lx = x > 340 ? x - 37 : x + 37; rr('#fff', lx - 18, 56, 36, 20, 10); g.fillStyle = INK; g.font = '700 13px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'center'; g.fillText('重' + C.KINDS[v.k].w, lx, 70.5); }
    }
    // メーター（振り切れると崩れる）
    if (v.boom || v.bare) return;
    const mw = 240, x0 = MID - mw / 2; rr('#fff', x0 - 4, 381, mw + 8, 14, 7); rr('#ff6b57', x0, 385, mw, 6, 3); rr('#ffc928', x0 + 28, 385, mw - 56, 6, 0); rr('#cfeee0', x0 + 72, 385, mw - 144, 6, 0);
    const px = MID + Math.max(-1.03, Math.min(1.03, v.val / v.lim)) * mw / 2; rr(INK, px - 4, 377, 8, 20, 4);
  }
  // あそびかたの一覧用
  function icon(cv, k) { cv.width = 96; cv.height = 90; g = cv.getContext('2d'); g.setTransform(3, 0, 0, 3, 48, 84); DRAW[k](); }
  window.Seesaw = { draw, icon, TEAM };
})();

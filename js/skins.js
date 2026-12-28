// 重りの絵柄。重りは長方形で、ガチャの絵柄をえらぶと、その絵が貼られる。原点は底の中央、幅27・高さ25くらい。SKINS[k][n] が js/gacha.js の k と n に対応する
(function () {
  const INK = '#24405a'; let g;
  const rr = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const el = (c, x, y, a, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill(); };
  const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); };
  const star = (x, y, r) => { poly('#fff', [x, y - r], [x + r * .25, y - r * .25], [x + r, y], [x + r * .25, y + r * .25], [x, y + r], [x - r * .25, y + r * .25], [x - r, y], [x - r * .25, y - r * .25]); };
  const eyes = (y, d, r = 1.5) => { el(INK, -d, y, r); el(INK, d, y, r); };

  const chick = (a, b, cheek = '#ff9d8a') => () => { el('#f28a2e', -5, -1.2, 3.4, 1.6); el('#f28a2e', 5, -1.2, 3.4, 1.6); el(a, 0, -12, 11.5, 11); el(b, -11, -10, 3, 5); el(b, 11, -10, 3, 5); eyes(-15, 4); poly('#f28a2e', [-3, -12], [3, -12], [0, -8.5]); el(cheek, -7.5, -11.5, 1.9, 1.3); el(cheek, 7.5, -11.5, 1.9, 1.3); };
  const cat = (a, e1, e2, p1, p2, eye = INK) => () => {
    poly(e1, [-12, -13], [-10.5, -25], [-3, -19]); poly(e2, [12, -13], [10.5, -25], [3, -19]); rr(a, -13, -20.5, 26, 20.5, 9);
    g.save(); g.beginPath(); g.roundRect(-13, -20.5, 26, 20.5, 9); g.clip(); if (p1) el(p1, 10, -20, 8, 7); if (p2) el(p2, -13, -3, 7, 6); g.restore();
    el(eye, -5, -11.5, 1.7); el(eye, 5, -11.5, 1.7); el('#ff8ba6', 0, -8.6, 1.5, 1.1); line(eye, 1, [-3, -6], [-1.5, -5], [0, -6.4], [1.5, -5], [3, -6]);
  };
  const tv = c => () => { line(INK, 1.6, [-6, -25], [0, -19], [6, -25]); rr(c, -13, -20, 26, 20, 4); rr('#3a2f45', -10.5, -17, 16, 14, 4); rr('#8fd8ef', -9, -15.5, 13, 11, 3); poly('#d8f4fb', [-6, -15.5], [-2, -15.5], [-7, -4.5], [-9, -4.5], [-9, -9]); el('#fff', 9.2, -13, 1.9); el('#fff', 9.2, -7.5, 1.9); };
  const fridge = (a, b, c) => () => { rr(a, -10.5, -25, 21, 25, 3.5); rr(b, 6, -25, 4.5, 25, [0, 3.5, 3.5, 0]); rr(c, -10.5, -16.2, 21, 1.4, 0); rr(c, -7.5, -22.5, 2, 4.5, 1); rr(c, -7.5, -13, 2, 7, 1); rr('#fff', 0, -11, 3.5, 3.5, 1); };
  const buddha = (s, d, h, gem = '#f3d27a') => () => { el(d, 0, -2.6, 13.5, 3.4); rr(s, -10.5, -13.5, 21, 12, 7); el(d, 0, -4.6, 4.5, 2.6); g.globalAlpha *= .4; poly('#fff', [-3.5, -13], [3.5, -13], [0, -7]); g.globalAlpha /= .4; el(s, 0, -16.5, 6.6, 6.2); el(h, 0, -20, 6.9, 3.6); el(h, 0, -23.2, 3, 2.2); line(INK, 1, [-4, -16], [-1.6, -16]); line(INK, 1, [1.6, -16], [4, -16]); el(gem, 0, -18.3, .9); line(INK, .9, [-1.4, -12.6], [1.4, -12.6]); };

  const SKINS = [
    [chick('#ffd23f', '#f5b91f'), chick('#6cc3f2', '#3f9fd8'), chick('#a5d867', '#7dbb45'),
      () => { el('#f28a2e', -5, -1.2, 4, 1.7); el('#f28a2e', 5, -1.2, 4, 1.7); el('#2f4a6b', -11, -10, 3, 6); el('#2f4a6b', 11, -10, 3, 6); el('#2f4a6b', 0, -12.5, 11, 11.7); el('#fff', 0, -9, 8, 7.6); el('#fff', -4, -15, 4, 4.2); el('#fff', 4, -15, 4, 4.2); eyes(-14.6, 3.8); poly('#f9a72b', [-2.8, -12.4], [2.8, -12.4], [0, -9.4]); rr('#ff6b57', -9.5, -8.2, 19, 2.8, 1.4); rr('#ff6b57', 3.5, -7.5, 3.4, 6, 1.4); },
      () => { chick('#ffc21a', '#e59a00')(); g.globalAlpha *= .45; el('#fff6c9', -4.5, -18, 3.6, 2.4); g.globalAlpha /= .45; poly('#ff4f6d', [-6.5, -20.5], [-7.5, -27], [-3.4, -23.6], [0, -28.5], [3.4, -23.6], [7.5, -27], [6.5, -20.5]); rr('#fff1a8', -6.5, -21.8, 13, 2.2, 1); star(11, -20, 3.6); star(-12, -4, 2.6); }],
    [cat('#fff', '#fff', '#e59a4c', '#e59a4c', '#5b5160'), cat('#3d3a4a', '#3d3a4a', '#3d3a4a', null, null, '#ffd23f'), cat('#a9b3bd', '#8a959f', '#8a959f', '#8a959f', '#8a959f'),
      () => { el('#e8782a', 11, -5, 4.5, 6); el('#fff', 13, -9, 2.4, 3); poly('#e8782a', [-12.5, -12], [-11, -26], [-2, -19]); poly('#e8782a', [12.5, -12], [11, -26], [2, -19]); poly('#5a3324', [-10.6, -20], [-10.5, -24.6], [-6.8, -20.8]); poly('#5a3324', [10.6, -20], [10.5, -24.6], [6.8, -20.8]); rr('#f08a3a', -12.5, -20.5, 25, 20.5, 9); el('#fff', -7, -6, 5.4, 5); el('#fff', 7, -6, 5.4, 5); el('#fff', 0, -4.4, 5, 4); line(INK, 1.5, [-7.4, -12], [-5.4, -13.2], [-3.4, -12]); line(INK, 1.5, [3.4, -12], [5.4, -13.2], [7.4, -12]); el(INK, 0, -8, 1.7, 1.2); },
      () => { cat('#fff8ec', '#fff8ec', '#fff8ec')(); poly('#ff8ba6', [-10.4, -17.5], [-9.8, -22.5], [-6, -19.6]); rr('#fff8ec', 8, -27, 7, 14, 3.5); el('#ff8ba6', 11.5, -24, 1.9, 1.7); rr('#e8375f', -10, -4.8, 20, 2.4, 1.2); el('#ffc21a', 0, -2.8, 2.6); el(INK, 0, -2.2, .7); g.save(); g.translate(-8.5, -4); g.rotate(-.25); el('#f0a800', 0, 0, 4, 5.4); el('#ffd84a', 0, 0, 3, 4.4); line('#b87900', .9, [0, -2.4], [0, 2.4]); g.restore(); star(-13, -21, 3); star(14, -5, 2.4); }],
    [tv('#e8503f'), tv('#4fae6d'), tv('#f2b62c'),
      () => { rr('#2b1d4a', -11, -26, 22, 26, 3); rr('#ff3d9a', -9.5, -24.8, 19, 4.4, 1.5); rr('#0b0b18', -8.6, -19.4, 17.2, 10, 1.5); line('#2ee6ff', 1.1, [-6.5, -11.2], [-6.5, -17.5], [0, -17.5], [0, -13.6], [6.5, -13.6]); el('#ffe14a', 5.5, -17, 1.2); poly('#4a3a78', [-12.5, -5.6], [-10.5, -9], [10.5, -9], [12.5, -5.6]); line('#fff', 1.2, [-6, -7], [-6, -10]); el('#ff4f79', -6, -10.4, 1.6); el('#ffe14a', 2, -7.2, 1.3); el('#2ee6ff', 6, -7.2, 1.3); },
      () => { line('#f0a800', 1.6, [0, -21], [0, -25]); el('#ff4f6d', 0, -26, 2); rr('#f0a800', -15, -14, 4, 9, 2); rr('#f0a800', 11, -14, 4, 9, 2); rr('#3fc1c9', -8, -4, 5, 4, 1); rr('#3fc1c9', 3, -4, 5, 4, 1); rr('#3fc1c9', -12, -21.5, 24, 18.5, 5); rr('#8be9ea', -12, -21.5, 24, 4, [5, 5, 0, 0]); rr('#123047', -9.3, -17.5, 18.6, 11.5, 3.5); el('#8dffb0', -4.2, -12.6, 1.9, 2.5); el('#8dffb0', 4.2, -12.6, 1.9, 2.5); line('#8dffb0', 1.2, [-2.2, -8.6], [0, -7.7], [2.2, -8.6]); star(12, -23, 3.2); star(-13, -20, 2.4); }],
    [fridge('#dff3ea', '#b9ddd0', '#6d8f86'), fridge('#ec5a50', '#c9423a', '#8c2620'), fridge('#ffc4d6', '#f29db8', '#c25f82'),
      () => { rr('#d8342b', -11.5, -26, 23, 26, 2.5); rr('#a8241d', 7.5, -26, 4, 26, [0, 2.5, 2.5, 0]); rr('#eaf8ff', -9.5, -23.8, 15.6, 13, 1.2); ['#4aa8f0', '#5cc46a', '#ffb400', '#ff7a96', '#7b5bd6', '#ec5a50', '#ffb400', '#4aa8f0'].forEach((c, i) => rr(c, -8.4 + i % 4 * 3.6, -22.6 + (i >> 2) * 6, 2.5, 4.6, .8)); rr('#5c120d', -9, -7, 13, 4.4, 1); rr('#fff', 8.4, -17, 2.2, 4, .6); },
      () => { poly('#ffb400', [-4.5, -4], [4.5, -4], [0, 2.4]); poly('#ff6b57', [-2.5, -4], [2.5, -4], [0, .6]); poly('#e8375f', [-6, -13], [-13, -3], [-6, -4]); poly('#e8375f', [6, -13], [13, -3], [6, -4]); g.fillStyle = '#f7fafc'; g.beginPath(); g.moveTo(0, -28); g.bezierCurveTo(9.5, -20, 8.5, -9, 6, -3.6); g.lineTo(-6, -3.6); g.bezierCurveTo(-8.5, -9, -9.5, -20, 0, -28); g.fill(); g.fillStyle = '#e8375f'; g.beginPath(); g.moveTo(0, -28); g.bezierCurveTo(3.8, -24.8, 5.6, -22, 6.3, -19.6); g.lineTo(-6.3, -19.6); g.bezierCurveTo(-5.6, -22, -3.8, -24.8, 0, -28); g.fill(); el('#f0a800', 0, -13.4, 4.2); el('#4aa8f0', 0, -13.4, 3); el('#d3f0ff', -1, -14.4, 1); star(11, -22, 3.4); star(-11.5, -18, 2.4); }],
    [buddha('#7fb09c', '#5f9180', '#4c7768'), buddha('#b4b8bf', '#8d929b', '#747a85', '#e8e8ee'), buddha('#ffb9cc', '#ee8dab', '#d76a8c'),
      () => { el('#dfeaf5', 0, -6.5, 12.5, 7); el('#fff', -1, -7.2, 11.5, 6.6); el('#dfeaf5', 0, -16.5, 8.2, 7); el('#fff', -.7, -17, 7.6, 6.5); eyes(-17.6, 3, 1.2); poly('#f28a2e', [-.8, -16], [-.8, -14], [5.4, -14.4]); rr('#e8375f', -8, -12.4, 16, 3, 1.5); rr('#c92a4f', 3.4, -11.5, 3.4, 7, 1.4); poly('#2f6fb8', [-6.5, -21], [6.5, -21], [3.4, -27.5]); el('#fff', 3.6, -27.4, 1.8); rr('#fff', -7.4, -22.4, 14.8, 2.8, 1.4); el(INK, 0, -7.4, 1); el(INK, 0, -4, 1); },
      () => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; line('#ffb400', 1.6, [Math.cos(a) * 9.4, -17.5 + Math.sin(a) * 9.4], [Math.cos(a) * 11.6, -17.5 + Math.sin(a) * 11.6]); } el('#ffb400', 0, -17.5, 9.4); el('#fff1a8', 0, -17.5, 7.9); buddha('#ffcf3a', '#e59a00', '#d98c00', '#ff4f6d')(); star(12, -8, 3.2); star(-12.5, -12, 2.6); }]
  ];
  const draw = (ctx, k, n) => { if (k === 5) return Icons.draw(ctx, n, -13, -26.5, 26); g = ctx; (SKINS[k][n] || SKINS[k][0])(); };
  // 長方形の重り。原点は真ん中。n が 0 なら無地、team は持ち主の色
  const FACE = [['#ffe08a', '#e3b440'], ['#a8dcf5', '#64aed6'], ['#b7e3a1', '#79b862'], ['#ffb59a', '#e27d5c'], ['#c9b6f0', '#9378cf']];
  function block(k, n, team) {
    const { bw, bh } = Core.KINDS[k], x = -bw / 2, y = -bh / 2, [a, b] = FACE[k]; rr(INK, x, y, bw, bh, 2.5); rr(b, x + 1.5, y + 1.5, bw - 3, bh - 3, 1.5); rr(a, x + 1.5, y + 1.5, bw - 3, bh - 6, 1.5); label(k, n, team);
  }
  // 箱を除いた、印刷だけ（立体の重りには、これを貼る）
  function label(k, n, team) {
    const { bw, bh, w } = Core.KINDS[k], x = -bw / 2, y = -bh / 2;
    const cx = n ? bw / 2 - 10 : 0; if (team) rr(team, x + 1.5, y + 1.5, 4, bh - 3, [1.5, 0, 0, 1.5]);
    if (n) { const z = (bh - 4) / 28; g.save(); g.translate(k ? -bw * .12 : -3, bh / 2 - 2.5); g.scale(z, z); SKINS[k][n](); g.restore(); }
    g.fillStyle = INK; g.font = `900 ${n ? 12 : 14}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.fillText(w, n && !k ? 8 : cx, n ? 4.5 : 5);
  }
  // 1つだけの絵。shadow: 未入手の影絵  dot: ドット絵のように粗く描く（表示は CSS の pixelated で大きくする）
  function icon(cv, k, n, shadow, dot) {
    if (k === 5 && shadow) n = 0;      // 持っていないアイコンは、透明な絵でも形がわからないように、どれも同じ四角い影にする
    if (k === 5 && !shadow && Icons.fine(n)) { cv.width = 216; cv.height = 204; cv.style.imageRendering = 'auto'; return Icons.show(cv, n, 12, 6, 192); }
    const z = dot ? n || k === 5 ? 1 / 3 : 2 / 3 : 1, w = cv.width = 108 * z, h = cv.height = 102 * z, c = cv.getContext('2d');
    if (dot && k === 5) Icons.draw(c, n, 2, 1, 32); else if (n || k === 5) { c.setTransform(3 * z, 0, 0, 3 * z, 54 * z, 92 * z); draw(c, k, n); } else { g = c; c.setTransform(1.4 * z, 0, 0, 1.4 * z, 54 * z, 58 * z); block(k, 0); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (shadow) { c.globalCompositeOperation = 'source-in'; c.fillStyle = dot ? '#5b5396' : '#c3cbd6'; c.fillRect(0, 0, w, h); }
    if (dot) { const d = c.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; c.putImageData(d, 0, 0); }      // ふちのぼかしをなくす
  }
  window.Skins = { FACE, use: c => { g = c; }, draw, block, label, icon, rr, el, poly, line };
})();

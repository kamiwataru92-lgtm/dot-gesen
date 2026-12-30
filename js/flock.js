// ワードウルフの絵。月夜の草原に、1人1匹の羊。開票が済むと、ウルフの羊の毛皮がはがれる
(function () {
  const INK = '#1c2440', COLORS = ['#e8566a', '#4f9be8', '#f2b632', '#57b36a', '#a77be0', '#f08a3c', '#3fb8b0', '#e87fb4'], still = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
  let g, back = null, bk = '';
  const o = (c, x, y, a, b = a, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  const text = (t, x, y, size, c, w, edge = INK) => { g.font = `700 ${size}px "Kaisei Decol","Hiragino Mincho ProN","Noto Serif JP",serif`; g.textAlign = 'center'; g.lineJoin = 'round'; if (w) { g.strokeStyle = edge; g.lineWidth = w; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); };
  // 背景は大きさが変わったときだけ描く。下をそろえ、縦に長いときは空が広がる
  function night(W, H, z, x0, y0) {
    const k = [W, H].join(); if (k === bk) return back; bk = k; back = document.createElement('canvas'); back.width = W; back.height = H; const old = g; g = back.getContext('2d'); const L = -x0 / z, R = (W - x0) / z, T = -y0 / z;
    g.setTransform(z, 0, 0, z, x0, y0); const s = g.createLinearGradient(0, T, 0, 170); s.addColorStop(0, '#141b3c'); s.addColorStop(.6, '#2c3a6e'); s.addColorStop(1, '#6a6fa8'); g.fillStyle = s; g.fillRect(L, T, R - L, 260 - T);
    for (let i = 0; i < 70; i++) o(i % 6 ? '#ffffffb0' : '#ffe9a8', L + rand(i) * (R - L), T + rand(i + 99) * (150 - T), .5 + rand(i + 7) * .9);
    const mx = 320, my = Math.max(T + 44, 34); for (let i = 5; i > 0; i--) o('#ffeeb80c', mx, my, 26 + i * 11); o('#ffeeb8', mx, my, 27); o('#efd68f', mx - 9, my - 6, 5); o('#efd68f', mx + 8, my + 9, 7); o('#efd68f', mx + 10, my - 11, 3);
    const hill = (c, y, h, f, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(L, 300); for (let x = L; x <= R + 8; x += 8) g.lineTo(x, y - Math.sin(x * f + p) * h); g.lineTo(R + 8, 300); g.fill(); };
    hill('#38477c', 118, 13, .014, 1); for (let i = 0; i < 26; i++) { const x = L + i * (R - L) / 25, y = 116 - Math.sin(x * .014 + 1) * 13, h = 14 + rand(i) * 14; g.fillStyle = '#2b3868'; g.beginPath(); g.moveTo(x - 6, y + 4); g.lineTo(x, y - h); g.lineTo(x + 6, y + 4); g.fill(); }
    hill('#2f5a5c', 138, 7, .017, 3); g.strokeStyle = '#c9b48a'; g.lineCap = 'round'; for (let x = Math.floor(L / 34) * 34; x < R; x += 34) { const y = 134 - Math.sin(x * .017 + 3) * 7; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y - 13); g.stroke(); g.lineWidth = 2.6; for (const d of [-8, -1]) { g.beginPath(); g.moveTo(x, y + d); g.lineTo(x + 34, 134 - Math.sin((x + 34) * .017 + 3) * 7 + d); g.stroke(); } }
    hill('#2c6a56', 152, 3, .02, 0); for (let i = 0; i < 70; i++) { const x = L + rand(i + 300) * (R - L), y = 160 + rand(i + 400) * 90; g.strokeStyle = i % 3 ? '#3d8468' : '#235646'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 3, y - 4); g.lineTo(x, y); g.lineTo(x + 2, y - 5); g.stroke(); } g = old; return back;
  }
  // 足元が (0,0)。wolf: 0 羊 〜 1 毛皮がはがれたウルフ
  function sheep(c, t, i, wolf, talk) {
    const b = still.matches ? 0 : Math.sin(t * 2.2 + i * 1.7) * 1.1, hop = talk && !still.matches ? Math.abs(Math.sin(t * 9)) * 4 : 0, W = wolf > .5; o('#10203a55', 0, 1, 24, 6); g.save(); g.translate(0, -hop);
    if (W) { g.strokeStyle = '#6b7189'; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(17, -15); g.quadraticCurveTo(32, -18, 33 + b * 2, -34); g.stroke(); g.strokeStyle = '#d5d8e6'; g.lineWidth = 5; g.beginPath(); g.moveTo(33 + b * 2, -33); g.lineTo(33 + b * 2, -36); g.stroke(); }
    for (const x of [-9, 9]) { g.fillStyle = W ? '#6b7189' : '#3a3550'; g.beginPath(); g.roundRect(x - 3.5, -12, 7, 13, 3); g.fill(); }
    const puff = (cc, d) => { for (let k = 0; k < 9; k++) { const a = k * Math.PI * 2 / 9; o(cc, Math.cos(a) * 14, -22 + Math.sin(a) * 9 + b * .4, 9 + d); } o(cc, 0, -22, 17 + d, 13 + d); };
    if (W) { o(INK, 0, -21, 20.5, 15.5); o('#7d839c', 0, -21, 18.5, 13.5); o('#c4c8da', 0, -17, 11, 9); } else { puff(INK, 2); puff('#fdf6e6', 0); o('#e9dcc6', 4, -15, 13, 6); }
    // 首に巻いた布が、その人の色
    g.fillStyle = INK; g.beginPath(); g.roundRect(-15, -33.5, 30, 10, 5); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-13.3, -32, 26.6, 7, 3.5); g.fill(); g.beginPath(); g.moveTo(5, -27); g.lineTo(14, -15); g.lineTo(3, -18); g.fill();
    g.translate(0, -43 + b);
    if (W) {
      for (const s of [-1, 1]) { g.fillStyle = INK; g.beginPath(); g.moveTo(s * 2.5, -9); g.lineTo(s * 13.5, -27); g.lineTo(s * 17.5, -2); g.fill(); g.fillStyle = '#7d839c'; g.beginPath(); g.moveTo(s * 5, -9); g.lineTo(s * 12.7, -22); g.lineTo(s * 15, -3); g.fill(); g.fillStyle = '#e59aa6'; g.beginPath(); g.moveTo(s * 8, -9); g.lineTo(s * 12, -16.5); g.lineTo(s * 13, -6); g.fill(); }
      o(INK, 0, 0, 17, 15); o('#7d839c', 0, 0, 15.2, 13.2); o('#d5d8e6', 0, 6, 10, 7); for (const s of [-1, 1]) { o('#ffe14a', s * 6.6, -2, 3.6, 3.2); o(INK, s * 6, -1.8, 1.5, 2.4); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(s * 3, -7.5); g.lineTo(s * 10.5, -9.5); g.stroke(); }
      o(INK, 0, 2.4, 2.8, 2); g.fillStyle = '#7a1f38'; g.beginPath(); g.moveTo(-7.5, 6); g.quadraticCurveTo(0, 14, 7.5, 6); g.quadraticCurveTo(0, 8.5, -7.5, 6); g.fill(); g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5.6, 6.6); g.lineTo(s * 4.2, 10); g.lineTo(s * 2.8, 7.4); g.fill(); }
    } else {
      for (const s of [-1, 1]) { o(INK, s * 15.5, -1, 7.4, 4.8, s * .45); o('#54486a', s * 15.5, -1, 5.6, 3.1, s * .45); }
      o(INK, 0, 1, 13, 14); o('#54486a', 0, 1, 11.3, 12.3); for (const s of [-1, 1]) { o('#fff', s * 4.8, .5, 3, 3.6); o(INK, s * 4.5, 1.1, 1.7, 2.3); o('#fff', s * 4.5 - .6, .2, .7); o('#f0869a80', s * 7.4, 6, 2.3, 1.5); } g.strokeStyle = '#f7d5dc'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-2.4, 6.8); g.quadraticCurveTo(0, 9, 2.4, 6.8); g.stroke();
      for (const [x, y, r] of [[-7, -11, 6], [0, -13.5, 7], [7, -11, 6]]) o(INK, x, y, r + 1.8); for (const [x, y, r] of [[-7, -11, 6], [0, -13.5, 7], [7, -11, 6]]) o('#fdf6e6', x, y, r);
    } g.restore();
  }
  // v: { list: [{ name, color, out, ok, votes, wolf, talk, mark }], time, top: 上に出す字, small, hot, reveal: ウルフが分かってからの秒数 }
  function draw(cv, v) {
    const r = Quality.dpr(), w = v.fixed ? cv.width : Math.round(cv.clientWidth * r), h = v.fixed ? cv.height : Math.round(cv.clientHeight * r); if (!w || !h) return; if (!v.fixed && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); const z = Math.min(w / 400, h / 236) * (v.near || 1), x0 = (w - 400 * z) / 2, y0 = h - 250 * z, n = v.list.length; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(night(w, h, z, x0, y0), 0, 0); g.setTransform(z, 0, 0, z, x0, y0);
    const rows = n > 4 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n]; let i = 0;
    rows.forEach((m, k) => { for (let j = 0; j < m; j++, i++) {
      const q = v.list[i], two = rows.length > 1, s = two ? .8 : 1.12, gap = Math.min(400 / m, two ? 98 : 120), x = 200 + (j - (m - 1) / 2) * gap, y = two ? (k ? 230 : 157) : 208; g.save(); g.translate(x, y); g.globalAlpha = q.out ? .3 : 1;
      const p = q.wolf && v.reveal != null ? Math.min(1, v.reveal / .5) : 0, sh = p > 0 && p < 1 && !still.matches ? Math.sin(v.time * 60) * 3 : 0; g.save(); g.scale(s, s); g.translate(sh, 0); sheep(q.color, v.time, i, p, q.talk); g.restore();
      if (p > .5 && v.reveal < 1.1) for (let e = 0; e < 14; e++) { const a = e * .449, d = 16 + (v.reveal - .25) * 60; o('#fdf6e6', Math.cos(a) * d * s, (-26 + Math.sin(a) * d) * s, Math.max(0, 6 - v.reveal * 5)); }
      text(q.name, 0, 14, Math.min(two ? 11.5 : 14, (gap - 4) / Math.max(1, q.name.length)), q.me ? '#ffe9a8' : '#fff', 3.6); const ty = -72 * s;
      if (q.votes != null) { if (q.votes > 0) { o(INK, 0, ty, 12.5); o('#ffcf4d', 0, ty, 10.6); text(q.votes, 0, ty + 5.4, 15, INK); } }
      else if (q.ok) { o(INK, 19 * s, -58 * s, 9); o('#6fd08a', 19 * s, -58 * s, 7.4); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(19 * s - 3.4, -58 * s); g.lineTo(19 * s - .8, -58 * s + 2.8); g.lineTo(19 * s + 3.6, -58 * s - 2.8); g.stroke(); }
      else if (q.talk || q.first) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-17, ty - 9, 34, 17, 8); g.fill(); g.beginPath(); g.moveTo(-4, ty + 6); g.lineTo(5, ty + 6); g.lineTo(0, ty + 13); g.fill(); if (q.talk) for (const d of [-8, 0, 8]) o(INK, d, ty, 1.9 + (still.matches ? 0 : Math.sin(v.time * 8 + d) * .5)); else text('先に', 0, ty + 4, 10.5, INK); }
      g.restore(); } });
    if (v.top) { const y = Math.max(-y0 / z, 0) + (v.small ? 26 : 33); text(v.top, 200, y, v.small ? 17 : 27, v.hot ? '#ff9a8a' : '#ffe9a8', 5); }
  }
  window.Flock = { draw, COLORS };
  const pv = document.getElementById('pvWolf'); if (pv) { draw(pv, { fixed: true, near: 1.28, time: 1, reveal: 9, list: [0, 1, 2].map(i => ({ name: '', color: COLORS[i], wolf: i === 1 })) }); }
})();

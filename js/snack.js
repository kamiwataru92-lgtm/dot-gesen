// 爆弾チップスの絵。夜中のお菓子パーティーで、じゃがいもがチップスを食べる。400×400 の中に描く
(function () {
  const INK = '#2b1836', COLORS = ['#ff5a4f', '#37b6ff', '#ffd23f', '#5fd068'], still = matchMedia('(prefers-reduced-motion: reduce)');
  let g; const TAU = Math.PI * 2, rand = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
  const oval = (c, x, y, a, b, r = 0, line) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
  const pos = c => [200 + (c % 4 - 1.5) * 84, 222 + Math.floor(c / 4) * 58];
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function room(t) {
    g.fillStyle = '#2d2160'; g.fillRect(-400, -200, 1200, 420); g.fillStyle = '#372a73'; for (let x = -400; x < 800; x += 50) g.fillRect(x, -200, 25, 420);
    g.fillStyle = '#141036'; g.beginPath(); g.roundRect(292, 28, 84, 84, 6); g.fill(); oval('#fff1b8', 346, 60, 17, 17); oval('#141036', 339, 55, 15, 15); g.strokeStyle = '#6a58b8'; g.lineWidth = 5; g.beginPath(); g.roundRect(292, 28, 84, 84, 6); g.moveTo(334, 28); g.lineTo(334, 112); g.stroke();
    g.strokeStyle = '#120c2c'; g.lineWidth = 2; g.beginPath(); for (let k = -4; k < 8; k++) { g.moveTo(k * 100, 8); g.quadraticCurveTo(k * 100 + 50, 34, k * 100 + 100, 8); } g.stroke();
    for (let i = -20; i < 40; i++) { const u = (((i + .5) % 5) + 5) % 5 / 5, x = (i + .5) * 20, on = still.matches || Math.sin(t * 2.4 + i * 1.9) > -.4; oval(on ? ['#ffd23f', '#ff6f91', '#4fe0d2'][((i % 3) + 3) % 3] : '#5a4c94', x, 13 + 26 * 2 * u * (1 - u), 4.5, 6); }
    g.fillStyle = '#d8443c'; g.fillRect(-400, 158, 1200, 700); g.fillStyle = '#f3e6d2'; for (let y = 0; y < 12; y++) for (let x = -10; x < 20; x++) if ((x + y) % 2) g.fillRect(x * 40, 158 + y * 40, 40, 40); g.fillStyle = '#d8443c99'; for (let y = 0; y < 12; y += 1) if (y % 2) g.fillRect(-400, 158 + y * 40, 1200, 40);
    g.fillStyle = INK; g.fillRect(-400, 156, 1200, 4);
  }
  function chip(c, x, y, k, a) {
    g.save(); g.translate(x, y); g.rotate((a == null ? (rand(c + 3) - .5) * .7 : a)); g.scale(k, k); oval('#e9a92f', 0, 0, 35, 23, 0, 3); g.save(); g.beginPath(); g.ellipse(0, 0, 34, 22, 0, 0, TAU); g.clip(); g.strokeStyle = '#ffd368'; g.lineWidth = 4; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * 11 - 4, -26); g.quadraticCurveTo(i * 11 + 6, 0, i * 11 - 4, 26); g.stroke(); }
    for (let i = 0; i < 4; i++) oval('#b9711a', (rand(c * 9 + i) - .5) * 46, (rand(c * 5 + i) - .5) * 28, 2, 1.6); g.restore(); g.restore();
  }
  function sauce(x, y, k = 1) { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#d4101f'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -15); g.bezierCurveTo(5, -5, 12, 0, 12, 6); g.arc(0, 6, 12, 0, Math.PI); g.bezierCurveTo(-12, 0, -5, -5, 0, -15); g.fill(); g.stroke(); oval('#ff8f8f', -4, 6, 2.6, 4, .4); g.restore(); }
  function bottle(x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = INK; g.lineWidth = 3; g.fillStyle = '#c4121f'; g.beginPath(); g.roundRect(-13, -30, 26, 46, 6); g.fill(); g.stroke(); g.fillStyle = '#1d1226'; g.beginPath(); g.moveTo(-8, 16); g.lineTo(8, 16); g.lineTo(3, 32); g.lineTo(-3, 32); g.closePath(); g.fill(); oval('#fff', 0, -8, 8, 7.5); g.fillStyle = '#fff'; g.fillRect(-4, -3, 8, 6); oval(INK, -3, -8, 2, 2.4); oval(INK, 3, -8, 2, 2.4); g.restore(); }

  // mood: idle / sleep / chew / safe / hot。heat: これまでに食べたデスソースの数
  function potato(v, t) {
    const m = v.mood, k = v.k || 0, move = !still.matches, sh = m === 'hot' && move ? Math.sin(t * 70) * 3 : 0, bob = !move ? 0 : m === 'chew' ? Math.abs(Math.sin(k * 11)) * 4 : m === 'safe' ? -Math.abs(Math.sin(k * 7)) * 9 : Math.sin(t * 2) * 1.5, red = m === 'hot' ? Math.min(1, .35 + k * 1.8) : v.heat * .26, skin = mix('#d59a58', '#ee2f1f', Math.min(1, red));
    g.save(); g.translate(200 + sh, 104 + bob); g.lineJoin = g.lineCap = 'round';
    if (m === 'hot') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; g.globalAlpha = 1 - q; oval('#fff', s * (62 + q * 32), -34 - q * 44 + i * 5, 6 + q * 9, 6 + q * 8); g.globalAlpha = 1; }
    g.fillStyle = skin; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(-60, 66); g.bezierCurveTo(-88, 24, -70, -62, -14, -70); g.bezierCurveTo(44, -80, 82, -24, 70, 26); g.bezierCurveTo(68, 44, 66, 56, 60, 66); g.closePath(); g.fill(); g.stroke();
    [[-46, 28], [48, -14], [30, 48], [-52, -8]].forEach(([x, y]) => oval('#8d582a66', x, y, 4, 2.6, .5));
    g.save(); g.beginPath(); g.moveTo(-60, 66); g.bezierCurveTo(-88, 24, -70, -62, -14, -70); g.bezierCurveTo(44, -80, 82, -24, 70, 26); g.lineTo(60, 66); g.clip(); g.fillStyle = v.color; g.fillRect(-90, -48, 180, 17); g.fillStyle = '#ffffff70'; g.fillRect(-90, -43, 180, 4); g.restore(); g.fillStyle = v.color; g.lineWidth = 3; g.beginPath(); g.moveTo(-68, -34); g.lineTo(-90, -50); g.lineTo(-84, -34); g.lineTo(-92, -20); g.closePath(); g.fill(); g.stroke();
    if (m === 'sleep') { g.fillStyle = '#5b4bb5'; g.lineWidth = 3.5; g.beginPath(); g.roundRect(-46, -22, 94, 27, 13); g.fill(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; for (const x of [-22, 24]) { g.beginPath(); g.arc(x, -11, 9, .3, Math.PI - .3); g.stroke(); } g.fillStyle = '#fff'; g.font = '700 20px sans-serif'; for (let i = 0; i < 3; i++) { const q = (t * .45 + i / 3) % 1; g.globalAlpha = 1 - q; g.fillText('z', 66 + q * 26, -30 - q * 34); } g.globalAlpha = 1; g.strokeStyle = INK; g.beginPath(); g.arc(2, 24, 6, 0, Math.PI); g.stroke(); }
    else if (m === 'hot') { g.strokeStyle = INK; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 34, -20); g.lineTo(s * 14, -10); g.lineTo(s * 34, 0); g.stroke(); } oval('#5a0c12', 0, 30, 24, 19, 0, 4); oval('#ff8a94', 0, 39, 13, 8); for (const s of [-1, 1]) oval('#9fe8ff', s * 52, -2 + (t * 60) % 34, 4, 7); if (k > .15) fire(t, Math.min(1, (k - .15) * 3)); }
    else {
      const wide = m === 'eye' || (m === 'idle' && v.scared), up = m === 'safe'; for (const s of [-1, 1]) { if (up) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(s * 23, -4, 10, Math.PI + .25, -.25); g.stroke(); } else { oval('#fff', s * 23, -9, wide ? 14 : 11, wide ? 15 : 12, 0, 3); oval(INK, s * 23 + (m === 'chew' ? Math.sin(k * 3) * 4 : 0), -8 + (m === 'idle' ? 4 : 0), 5, 6); } }
      if (m === 'chew') { oval(mix(skin, '#ffffff', .12), -30, 24, 15, 12); oval(mix(skin, '#ffffff', .12), 30, 24, 15, 12); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); const q = Math.sin(k * 11) * 4; g.moveTo(-13, 24 + q); g.quadraticCurveTo(-5, 31 - q, 0, 24 + q); g.quadraticCurveTo(6, 18 + q, 13, 25 - q); g.stroke(); if (k > .5) for (const s of [-1, 1]) oval('#9fe8ff', s * 56, -22 + ((k * 40) % 30), 3.5, 6); }
      else if (m === 'open') oval('#5a0c12', 0, 27, 17, 14, 0, 4);
      else if (up) { g.fillStyle = '#5a0c12'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(-20, 16); g.quadraticCurveTo(0, 50, 20, 16); g.closePath(); g.fill(); g.stroke(); oval('#ff9aa8', -42, 12, 9, 6); oval('#ff9aa8', 44, 12, 9, 6); }
      else { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); if (v.scared) { g.moveTo(-14, 26); g.lineTo(-7, 21); g.lineTo(0, 26); g.lineTo(7, 21); g.lineTo(14, 26); } else g.arc(0, 18, 10, .2, Math.PI - .2); g.stroke(); }
    }
    g.restore();
  }
  function fire(t, k) {
    for (const [c, s] of [['#ff3b1f', 1], ['#ff9a1f', .72], ['#fff0a0', .42]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-15 * s, 30); const n = 7; for (let i = 0; i <= n; i++) { const u = i / n, w = (22 + 50 * u) * s * k, f = still.matches ? 0 : Math.sin(t * 26 + i * 2) * 7; g.lineTo(-w + f, 34 + u * 92 * k * s); } for (let i = 0; i <= 8; i++) { const w = 72 * s * k, x = -w + i / 8 * w * 2; g.lineTo(x, 34 + 92 * k * s + (i % 2 ? 24 : 0) * k * s + (still.matches ? 0 : Math.sin(t * 30 + i) * 5)); } for (let i = n; i >= 0; i--) { const u = i / n, w = (22 + 50 * u) * s * k, f = still.matches ? 0 : Math.sin(t * 24 + i * 2 + 1) * 7; g.lineTo(w + f, 34 + u * 92 * k * s); } g.lineTo(15 * s, 30); g.fill(); }
  }
  const word = (s, x, y, px, c) => { g.font = `400 ${px}px "RocknRoll One","Hiragino Maru Gothic ProN",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = px * .28; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };

  // v: { plate, marks: 見えているデスソース, aim, sel: 塗る場所, eat: { c, k: 0〜1 で口へ }, mood, k, heat, color, name, text, shake }
  function draw(cv, v) {
    const r = Math.min(devicePixelRatio || 1, 2), w = v.fixed ? cv.width : Math.round(cv.clientWidth * r), h = v.fixed ? cv.height : Math.round(cv.clientHeight * r); if (!w || !h) return; if (!v.fixed && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); const z = v.fixed ? Math.max(w, h) / 400 : Math.min(w, h) / 400, t = v.time, q = v.mood === 'hot' && !still.matches ? Math.max(0, 1 - v.k * 1.3) * 7 : 0; g.setTransform(z, 0, 0, z, (w - 400 * z) / 2 + Math.sin(t * 80) * q * z, (h - 400 * z) / 2 + Math.cos(t * 67) * q * z);
    room(t); potato(v, t); g.fillStyle = '#1d102b55'; g.beginPath(); g.ellipse(200, 290, 192, 106, 0, 0, TAU); g.fill(); oval('#f8f4ff', 200, 281, 190, 104, 0, 4); g.strokeStyle = v.color; g.lineWidth = 6; g.beginPath(); g.ellipse(200, 281, 176, 93, 0, 0, TAU); g.stroke();
    for (let c = 0; c < 12; c++) {
      const [x, y] = pos(c), x0 = v.plate[c], fly = v.eat && v.eat.c === c, up = v.aim === c || (v.sel && v.sel.includes(c)) ? 5 : 0;
      if (x0 && !(fly && v.eat.k < 1)) { if (x0 === 2 && !fly) { oval('#d4101f', x, y, 17, 9, .1); oval('#d4101f', x + 17, y + 6, 4, 3); oval('#d4101f', x - 16, y - 7, 3, 2.5); } else for (let i = 0; i < 6; i++) oval('#d3922a', x + (rand(c * 7 + i) - .5) * 40, y + (rand(c * 3 + i) - .5) * 18, 2.6, 2); continue; }
      if (fly) continue; oval('#1d102b40', x + 2, y + 9, 33, 17); if (v.aim === c) { g.strokeStyle = '#ff2f5f'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - up, 42, 29, 0, 0, TAU); g.stroke(); } chip(c, x, y - up, 1); if ((v.marks && v.marks.includes(c)) || (v.sel && v.sel.includes(c))) sauce(x, y - up, 1.05);
    }
    if (v.sel) { const c = v.sel[v.sel.length - 1], [x, y] = c == null ? [350, 150] : pos(c); bottle(c == null ? x : x + 14, c == null ? y : y - 52, c == null ? Math.PI : .35); }
    if (v.eat && v.eat.k < 1) { const [x, y] = pos(v.eat.c), k = v.eat.k, e = k * k * (3 - 2 * k); chip(v.eat.c, x + (200 - x) * e, y + (131 - y) * e - Math.sin(k * Math.PI) * 24, 1.15 - e * .6, k * 5); }
    if (v.text) { const k = Math.min(1, v.k * 6), s = still.matches ? 1 : 1.6 - k * .6; word(v.text, 200, 262, 58 * s, v.mood === 'hot' ? '#ffe14a' : '#8dffb0'); }
  }
  function pick(cv, x, y) { const r = cv.getBoundingClientRect(), z = Math.min(r.width, r.height) / 400, X = (x - r.left - r.width / 2) / z + 200, Y = (y - r.top - r.height / 2) / z + 200, a = Math.floor((X - 32) / 84), b = Math.floor((Y - 193) / 58); return a >= 0 && a < 4 && b >= 0 && b < 3 ? b * 4 + a : null; }
  const spot = (cv, c) => { const r = cv.getBoundingClientRect(), z = Math.min(r.width, r.height) / 400, [x, y] = pos(c); return [r.left + r.width / 2 + (x - 200) * z, r.top + r.height / 2 + (y - 200) * z]; };
  window.Snack = { draw, pick, spot, COLORS };
  const pv = document.getElementById('pvChips'); if (pv) draw(pv, { plate: [0, 1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0], mood: 'hot', k: .5, heat: 1, color: COLORS[0], time: 1.2, fixed: true });
})();

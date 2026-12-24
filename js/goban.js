// 碁盤と石の絵
(function () {
  const INK = ['#1d1d20', '#fffaf0', '#d63a26', '#2c62b4'];                 // 黒・白・朱・藍
  const LIT = ['#6a6a70', '#ffffff', '#ff8a6c', '#7fb0ee'], EDGE = ['#000', '#b9ab90', '#8f1d10', '#173b75'];
  let wood, woodKey = '';
  const PAD = .75;                                                            // 盤のふち（マス単位）
  const cell = (w, size) => w / (size - 1 + PAD * 2);
  function board(w, size) {
    wood = document.createElement('canvas'); wood.width = wood.height = w; const g = wood.getContext('2d'), u = cell(w, size), o = PAD * u, e = o + (size - 1) * u;
    g.fillStyle = '#e2b066'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 46; i++) { const x = (i * 73 % 100) / 100 * w, a = w * .012 * (1 + i % 3); g.strokeStyle = i % 4 ? '#c98f4540' : '#a86f2c45'; g.lineWidth = w * (.0015 + i % 5 * .0011); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + a, w * .3, x - a, w * .7, x + a * .6, w); g.stroke(); }
    g.strokeStyle = '#4a2c0f'; g.lineCap = 'square';
    for (let i = 0; i < size; i++) { const p = Math.round(o + i * u) + .5; g.lineWidth = i && i < size - 1 ? Math.max(1, u * .035) : Math.max(2, u * .08); g.beginPath(); g.moveTo(p, o); g.lineTo(p, e); g.moveTo(o, p); g.lineTo(e, p); g.stroke(); }
    const q = 3, m = (size - 1) / 2; g.fillStyle = '#4a2c0f';
    for (const y of [q, m, size - 1 - q]) for (const x of [q, m, size - 1 - q]) { if ((x === m) !== (y === m)) continue; g.beginPath(); g.arc(o + x * u, o + y * u, u * .11, 0, 7); g.fill(); }
  }
  function stone(g, x, y, r, k, alpha = 1) {
    g.globalAlpha = alpha * .3; g.fillStyle = '#3a1f05'; g.beginPath(); g.arc(x + r * .1, y + r * .18, r, 0, 7); g.fill(); g.globalAlpha = alpha;
    const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); f.addColorStop(0, LIT[k]); f.addColorStop(k === 1 ? .7 : .6, INK[k]); f.addColorStop(1, k === 1 ? '#ddd0b6' : EDGE[k]);
    g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = EDGE[k]; g.lineWidth = Math.max(1, r * .06); g.stroke(); g.globalAlpha = 1;
  }
  function draw(cv, v) {
    const r = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const b = Math.min(w, h), key = b + '/' + v.size; if (key !== woodKey) { woodKey = key; board(b, v.size); }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.translate((w - b) / 2, (h - b) / 2); g.drawImage(wood, 0, 0);
    const u = cell(b, v.size), xy = c => [(PAD + c % v.size) * u, (PAD + Math.floor(c / v.size)) * u];
    if (v.aim != null) {      // 指で隠れてもわかるように、縦横の線を光らせる
      const [x, y] = xy(v.aim), a = PAD * u, e = b - a; g.strokeStyle = '#fff'; g.lineWidth = u * .12; g.beginPath(); g.moveTo(x, a); g.lineTo(x, e); g.moveTo(a, y); g.lineTo(e, y); g.stroke();
    }
    v.items.forEach((s, i) => { const [x, y] = xy(s.c), p = i === v.items.length - 1 && v.pop < .16 ? 1 + (1 - v.pop / .16) * .45 : 1; stone(g, x, y, u * .45 * p, s.k); });
    if (v.last != null && !v.line && v.items.length) { const s = v.items[v.items.length - 1], [x, y] = xy(s.c); g.fillStyle = s.k === 1 ? '#1d1d20' : '#fff'; g.beginPath(); g.arc(x, y, u * .13, 0, 7); g.fill(); }
    if (v.aim != null) { const [x, y] = xy(v.aim); stone(g, x, y, u * .45, v.k, .6); g.strokeStyle = '#fff'; g.lineWidth = u * .1; g.beginPath(); g.arc(x, y, u * .56, 0, 7); g.stroke(); }
    if (v.line) v.line.forEach(c => { const [x, y] = xy(c); g.strokeStyle = '#7a4a00'; g.lineWidth = u * .2; g.beginPath(); g.arc(x, y, u * .47, 0, 7); g.stroke(); g.strokeStyle = Math.sin(v.time * 8) > -.3 ? '#ffe14a' : '#fff'; g.lineWidth = u * .13; g.stroke(); });
  }
  // 画面の位置から、いちばん近い交点
  function pick(cv, px, py, size) {
    const r = cv.getBoundingClientRect(), b = Math.min(r.width, r.height), u = cell(b, size), x = Math.round((px - r.left - (r.width - b) / 2) / u - PAD), y = Math.round((py - r.top - (r.height - b) / 2) / u - PAD);
    return x < 0 || y < 0 || x >= size || y >= size ? null : y * size + x;
  }
  window.Goban = { INK, draw, pick };
})();

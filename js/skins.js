// シーソーの重り（長方形）と、ガチャのアイコンの絵
(function () {
  const INK = '#24405a'; let g;
  const rr = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const el = (c, x, y, a, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill(); };
  const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); };
  const draw = (ctx, k, n) => Icons.draw(ctx, n, -13, -26.5, 26);      // 原点は底の中央
  // 長方形の重り。原点は真ん中。team は持ち主の色
  const FACE = [['#ffe08a', '#e3b440'], ['#a8dcf5', '#64aed6'], ['#b7e3a1', '#79b862'], ['#ffb59a', '#e27d5c'], ['#c9b6f0', '#9378cf']];
  function block(k, team) {
    const { bw, bh, w } = Core.KINDS[k], x = -bw / 2, y = -bh / 2, [a, b] = FACE[k]; rr(INK, x, y, bw, bh, 2.5); rr(b, x + 1.5, y + 1.5, bw - 3, bh - 3, 1.5); rr(a, x + 1.5, y + 1.5, bw - 3, bh - 6, 1.5);
    if (team) rr(team, x + 1.5, y + 1.5, 4, bh - 3, [1.5, 0, 0, 1.5]);
    g.fillStyle = INK; g.font = `900 14px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.fillText(w, 0, 5);
  }
  // 1つだけの絵。shadow: 未入手の影絵  dot: ドット絵のように粗く描く（表示は CSS の pixelated で大きくする）
  function icon(cv, k, n, shadow, dot) {
    if (k === 5 && shadow) n = 0;      // 持っていないアイコンは、透明な絵でも形がわからないように、どれも同じ四角い影にする
    if (k === 5 && !shadow && Icons.fine(n)) { cv.width = 216; cv.height = 204; cv.style.imageRendering = 'auto'; return Icons.show(cv, n, 12, 6, 192); }
    const z = dot ? 1 / 3 : 1, w = cv.width = 108 * z, h = cv.height = 102 * z, c = cv.getContext('2d');
    if (dot && k === 5) Icons.draw(c, n, 2, 1, 32); else if (k === 5) { c.setTransform(3 * z, 0, 0, 3 * z, 54 * z, 92 * z); draw(c, k, n); } else { g = c; c.setTransform(1.4 * z, 0, 0, 1.4 * z, 54 * z, 58 * z); block(k); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (shadow) { c.globalCompositeOperation = 'source-in'; c.fillStyle = dot ? '#5b5396' : '#c3cbd6'; c.fillRect(0, 0, w, h); }
    if (dot) { const d = c.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; c.putImageData(d, 0, 0); }      // ふちのぼかしをなくす
  }
  window.Skins = { use: c => { g = c; }, draw, block, icon, rr, el, poly, line };
})();

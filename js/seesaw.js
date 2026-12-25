// シーソーの描画（なめらかなイラスト）
(function () {
  const C = Core, S = 400, MID = 200, PIV = 292, FLOOR = 366;
  const INK = '#24405a', TEAM = ['#ff7a96', '#4aa8f0', '#ffc928', '#5cc46a'], { rr, el, poly, line, block } = Skins; let g;
  function scene(t) {
    g.fillStyle = '#cdeefa'; g.fillRect(-300, -20, S + 600, S + 40); el('#fff3c4', 330, 88, 30); el('#ffe07a', 330, 88, 23);
    const cloud = (x, y, z) => { x = x % 520 - 60; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, 70 * z, 18 * z, 9 * z); g.fill(); el('#fff', x + 25 * z, y, 15 * z); el('#fff', x + 45 * z, y + 2, 11 * z); };
    cloud(60 + t * 5, 128, 1); cloud(300 + t * 3.4, 170, .7); cloud(470 + t * 4, 98, .8);
    el('#c1e6c6', -90, 392, 150, 70); el('#b5e0c0', 500, 392, 150, 70); el('#b5e0c0', 70, 380, 150, 90); el('#a5d8ae', 320, 390, 170, 84); el('#c1e6c6', 210, 384, 120, 50);
    for (const [x, z] of [[28, 1], [62, .7], [352, .9], [382, 1.15]]) { rr('#a4734d', x - 2.5 * z, FLOOR - 16 * z, 5 * z, 18 * z, 1); el('#5fb567', x, FLOOR - 28 * z, 14 * z, 17 * z); el('#79c77c', x - 3 * z, FLOOR - 33 * z, 8 * z, 9 * z); }
    g.fillStyle = '#7cc576'; g.fillRect(-300, FLOOR, S + 600, 70); g.fillStyle = '#93d38a'; g.fillRect(-300, FLOOR, S + 600, 5);
  }
  // v: { w: 物理の世界, aim: { x, y, a, k, by, gx, gy, al } つまんでいる重り（gx・gy はつまんだ所）, look: 自分の番か, zoom, skins, bare, cover, shake }
  function draw(cv, v) {
    const r = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); Skins.use(g); const z = v.cover ? w / S : h / S, q = v.shake ? 6 : 0, k = v.zoom || 1, W = v.w, X = x => MID + x * k, Y = y => FLOOR + (y - C.FLOOR) * k, eq = v.skins || [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#cdeefa'; g.fillRect(0, 0, w, h);
    g.setTransform(z, 0, 0, z, (w - S * z) / 2 + (Math.random() - .5) * q * z, (v.cover ? h - 392 * z : 0) + (Math.random() - .5) * q * z);
    scene(v.time);
    // 高く積むと、全体が入るように引いて見る
    g.save(); g.translate(MID, FLOOR); g.scale(k, k); g.translate(0, -C.FLOOR);
    const plank = W.b[0], put = (b, al) => { g.save(); g.translate(b.x, b.y); g.rotate(b.a); if (al) g.globalAlpha = al; block(b.k, (eq[b.by] || [])[b.k] | 0, TEAM[b.by]); g.restore(); };
    if (v.aim && v.look) {
      const { x, y, a, k: q } = v.aim, K = C.KINDS[q], e = Math.abs(Math.cos(a)) * K.bw / 2 + Math.abs(Math.sin(a)) * K.bh / 2; rr('#ffffff70', x - e, y, e * 2, Math.max(0, C.FLOOR - y), 4);
    }
    poly('#d94f3d', [-9, 2], [9, 2], [36, 77], [-36, 77]); poly('#ff6b57', [-9, 2], [2, 2], [12, 77], [-36, 77]); rr('#b8402f', -44, 74, 88, 8, 4);
    g.save(); g.rotate(plank.a); rr('#c98a3e', -C.HALF, -5, C.HALF * 2, 11, 3); rr('#f0b559', -C.HALF, -5, C.HALF * 2, 6, 3); for (let i = -4; i <= 4; i++) if (i) rr('#d99a45', i * 36 - 1, -4, 2, 9, 1); g.restore();
    el(INK, 0, 0, 13); el('#8fa6b5', 0, 0, 10.5); el('#dfe8ea', 0, 0, 7); g.save(); g.rotate(plank.a); rr(INK, -5.5, -1.3, 11, 2.6, 1); g.restore();      // 固い関節
    W.b.slice(2).forEach(b => put(b));
    if (v.aim) {
      const m = v.aim, c = Math.cos(m.a), s = Math.sin(m.a), px = m.x + m.gx * c - m.gy * s, py = m.y + m.gx * s + m.gy * c; g.globalAlpha = m.al || 1;
      put(m, m.al); line(INK, 5, [px - 5, py + 2], [px - 9, py - 12], [px, py - 22], [px + 9, py - 12], [px + 5, py + 2]); line('#ff6b57', 2.4, [px - 5, py + 2], [px - 9, py - 12], [px, py - 22], [px + 9, py - 12], [px + 5, py + 2]); g.globalAlpha = 1;
    }
    g.restore();
    // 傾きのメーター（両はしまで行くと崩れる）
    if (v.cover || v.bare) return;
    const mw = 240, x0 = MID - mw / 2, px = MID + Math.max(-1.03, Math.min(1.03, C.lean(W))) * mw / 2; rr('#fff', x0 - 4, 381, mw + 8, 14, 7); rr('#ff6b57', x0, 385, mw, 6, 3); rr('#ffc928', x0 + 28, 385, mw - 56, 6, 0); rr('#cfeee0', x0 + 72, 385, mw - 144, 6, 0); rr(INK, px - 4, 377, 8, 20, 4);
  }
  // 画面の位置を、軸からの位置にする
  function pick(cv, px, py, zoom) { const r = cv.getBoundingClientRect(), u = r.height / S; return { x: (px - r.left - r.width / 2) / u / zoom, y: ((py - r.top) / u - FLOOR) / zoom + C.FLOOR }; }
  // 手元の重り。指でつまみやすい大きさで見せる
  const big = k => Math.min(3.2, 170 / C.KINDS[k].bw);
  function tray(cv, k, n, by, dim) {
    const r = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); Skins.use(g); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (k == null) return;
    const z = big(k) * r; g.setTransform(z, 0, 0, z, w / 2, h / 2); g.globalAlpha = dim ? .45 : 1; block(k, n, TEAM[by]); g.globalAlpha = 1;
  }
  // 全体が入る大きさ
  const fit = w => Math.min(1, (FLOOR - 62) / (C.FLOOR - C.dropY(w)));
  window.Seesaw = { draw, pick, tray, big, fit, TEAM };
})();

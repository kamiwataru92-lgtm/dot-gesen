// シーソーの描画（実験室のイラスト）
(function () {
  const C = Core, S = 400, MID = 200, PIV = 292, FLOOR = 366;
  const INK = '#24405a', TEAM = ['#ff7a96', '#4aa8f0', '#ffc928', '#5cc46a'], { rr, el, poly, line } = Skins, solid = CG.view(Seesaw3D({ TEAM })); let g, deep = false;
  // 重り1個。立体が使えるときは、立体で描いた絵を貼る
  function block(k, n, team) { const by = TEAM.indexOf(team); if (!deep || !CG.ready || by < 0) return Skins.block(k, n, team); const { bw, bh } = C.KINDS[k], c = Seesaw3D.sprite(k, n, by); Skins.use(g); g.drawImage(c, -bw / 2, -bh / 2, bw, bh); }
  // 実験室：タイルの壁、黒板、薬品の棚、つり下げ電灯、実験机
  function scene(t) {
    const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; box('#b4c8c4', -300, -20, S + 600, S + 40);
    box('#a3bab6', -300, 246, S + 600, 130); for (let x = -300; x < S + 300; x += 34) box('#b9ccc8', x, 246, 2, 120); for (let y = 246; y < FLOOR; y += 24) box('#b9ccc8', -300, y, S + 600, 2); box('#7f9995', -300, 240, S + 600, 7);
    // 黒板
    rr('#9a7349', 74, 92, 252, 146, 4); rr('#2f5148', 81, 99, 238, 132, 2); rr('#7d5a37', 92, 232, 216, 7, 2); rr('#f4f1e6', 112, 229, 18, 4, 2); rr('#ff9d8a', 136, 229, 12, 4, 2);
    g.save(); g.globalAlpha = .5; const ch = '#dfeee6'; line(ch, 1.6, [98, 186], [182, 166]); line(ch, 1.6, [140, 177], [132, 196], [149, 196], [140, 177]); rr(ch, 100, 171, 13, 12, 1); rr(ch, 166, 158, 9, 9, 1); line(ch, 1.4, [106, 192], [106, 208], [102, 203]); line(ch, 1.4, [106, 208], [110, 203]);
    g.fillStyle = ch; g.textAlign = 'left'; g.font = 'italic 700 17px Georgia,serif'; g.fillText('m₁·x₁ = m₂·x₂', 192, 128); g.font = 'italic 700 14px Georgia,serif'; g.fillText('F = μN', 236, 152); g.fillText('θ < 17°', 98, 128);
    line(ch, 1.4, [226, 214], [226, 170]); line(ch, 1.4, [222, 210], [300, 210]); line(ch, 1.6, [228, 206], [246, 202], [262, 190], [276, 176], [290, 172]); g.restore();
    // 時計
    el('#5d7470', 40, 122, 22); el('#fbfdfb', 40, 122, 18.5); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; el(INK, 40 + Math.cos(a) * 14.5, 122 + Math.sin(a) * 14.5, i % 3 ? .8 : 1.6); } line(INK, 2.4, [40, 122], [48, 115]); line(INK, 1.8, [40, 122], [36, 109]); const sec = Math.floor(t) * Math.PI / 30; line('#e8503f', 1, [40, 122], [40 + Math.sin(sec) * 14, 122 - Math.cos(sec) * 14]);
    // 棚と薬品
    const jar = (x, y, c, z = 1) => { rr('#eaf5f4', x - 7 * z, y - 22 * z, 14 * z, 22 * z, 3); rr(c, x - 5.5 * z, y - 14 * z, 11 * z, 12.5 * z, 2); rr('#5d7470', x - 5 * z, y - 26 * z, 10 * z, 5 * z, 1.5); rr('#fff', x - 4 * z, y - 11 * z, 8 * z, 6 * z, 1); };
    for (const [x, y, a, b, c] of [[336, 138, '#ff8fa8', '#6cc3f2', '#ffd23f'], [336, 196, '#8fd07a', '#b99cf0', '#ff9d5c'], [-84, 176, '#6cc3f2', '#ffd23f', '#8fd07a'], [426, 164, '#b99cf0', '#ff8fa8', '#6cc3f2']]) { jar(x + 12, y, a); jar(x + 32, y, b, .8); jar(x + 51, y, c, 1.05); rr('#8a6a47', x - 2, y, 68, 6, 2); }
    // つり下げ電灯
    const beam = g.createLinearGradient(0, 40, 0, FLOOR); beam.addColorStop(0, '#fff6c98c'); beam.addColorStop(1, '#fff6c900'); poly(beam, [176, 40], [224, 40], [352, FLOOR], [48, FLOOR]); rr(INK, 198.7, -20, 2.6, 36, 0); poly('#3f5a63', [190, 14], [210, 14], [232, 40], [168, 40]); el('#fff3b8', 200, 40, 25, 5);
    // 実験机と器具
    box('#33434a', -300, FLOOR, S + 600, 70); box('#5b6e76', -300, FLOOR, S + 600, 5);
    const flask = (x, z, c, k) => { const y = FLOOR; poly('#eaf5f4', [x - 4 * z, y - 36 * z], [x + 4 * z, y - 36 * z], [x + 4 * z, y - 22 * z], [x + 15 * z, y], [x - 15 * z, y], [x - 4 * z, y - 22 * z]); poly(c, [x - 7.5 * z, y - 14 * z], [x + 7.5 * z, y - 14 * z], [x + 13 * z, y - 2], [x - 13 * z, y - 2]); rr('#fff', x - 5.5 * z, y - 39 * z, 11 * z, 4 * z, 2); for (let i = 0; i < 3; i++) { const q = (t * .45 + i / 3 + k) % 1; g.globalAlpha = 1 - q * .7; el('#ffffffc0', x + Math.sin(i * 2.4 + k * 5) * 5 * z, y - 3 - q * 11 * z, 1.5 * z); } g.globalAlpha = 1; };
    flask(28, 1, '#6cc3f2', .1); flask(60, .72, '#ff8fa8', .5); flask(340, .8, '#8fd07a', .3);
    // 顕微鏡
    rr('#3f5a63', 358, FLOOR - 5, 34, 6, 2); line('#3f5a63', 5, [384, FLOOR - 5], [388, FLOOR - 22], [378, FLOOR - 34]); rr('#5d7780', 362, FLOOR - 16, 22, 3.5, 1); line('#e7eef0', 8, [371, FLOOR - 22], [379, FLOOR - 42]); line('#3f5a63', 5, [380, FLOOR - 44], [382, FLOOR - 49]);
  }
  // v: { w: 物理の世界, aim: { x, y, a, k, by, gx, gy, hand } つまんでいる重り（gx・gy はつまんだ所、hand: 本体は carry で描く）, look: 自分の番か, zoom, skins, bare, cover, shake }
  function draw(cv, v) {
    const r = CG.dpr(3), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); Skins.use(g); const z = v.cover ? Math.max(w / S, Math.min(w / S * 1.2, h / 300)) : h / S, q = v.shake ? 6 : 0, k = v.zoom || 1, W = v.w, X = x => MID + x * k, Y = y => FLOOR + (y - C.FLOOR) * k, eq = v.skins || [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#b4c8c4'; g.fillRect(0, 0, w, h);
    g.setTransform(z, 0, 0, z, (w - S * z) / 2 + (Math.random() - .5) * q * z, (v.cover ? h - 392 * z : 0) + (Math.random() - .5) * q * z);
    const ox = (w - S * z) / 2, oy = v.cover ? h - 392 * z : 0, pic = solid(w, h, r, { w: W, skins: eq, zoom: k, time: v.time, rect: [(-ox / z - MID) / k, ((w - ox) / z - MID) / k, -((-oy / z - FLOOR) / k + C.FLOOR), -(((h - oy) / z - FLOOR) / k + C.FLOOR)] });
    if (!v.cover || pic) deep = !!pic; Skins.use(g); if (pic) { g.save(); g.translate(-ox / z, -oy / z); g.drawImage(pic, 0, 0, w / z, h / z); g.restore(); } else scene(v.time);
    // 高く積むと、全体が入るように引いて見る
    g.save(); g.translate(MID, FLOOR); g.scale(k, k); g.translate(0, -C.FLOOR);
    const plank = W.b[0], put = (b, al) => { g.save(); g.translate(b.x, b.y); g.rotate(b.a); if (al) g.globalAlpha = al; block(b.k, (eq[b.by] || [])[b.k] | 0, TEAM[b.by]); g.restore(); };
    if (v.aim && v.look) {
      const { x, y, a, k: q } = v.aim, K = C.KINDS[q], e = Math.abs(Math.cos(a)) * K.bw / 2 + Math.abs(Math.sin(a)) * K.bh / 2; rr(pic ? '#fff6c948' : '#ffffff70', x - e, y, e * 2, Math.max(0, C.FLOOR - y), 4);
    }
    // 鉄の台と、目盛りのついた板
    if (!pic) {
    poly('#5f747d', [-10, 2], [10, 2], [34, 74], [-34, 74]); poly('#839aa3', [-10, 2], [1, 2], [8, 74], [-34, 74]); rr('#24343b', -46, 68, 92, 7, 2); rr('#ffc928', -26, 56, 52, 8, 1); for (let i = 0; i < 5; i++) poly(INK, [-24 + i * 11, 56], [-19 + i * 11, 56], [-24 + i * 11, 64], [-29 + i * 11 + (i ? 0 : 3), 64]);
    g.save(); g.rotate(plank.a); rr('#7f949d', -C.HALF, -5, C.HALF * 2, 11, 2); rr('#e6edef', -C.HALF, -5, C.HALF * 2, 7, 2); for (let i = -16; i <= 16; i++) rr(i % 4 ? '#7f949d' : INK, i * 10 - .6, -4, 1.2, i % 4 ? 3 : 5.5, 0); g.restore();
    el(INK, 0, 0, 13); el('#c58f2c', 0, 0, 10.5); el('#f0c35c', 0, 0, 7.5); g.save(); g.rotate(plank.a); rr(INK, -5.5, -1.3, 11, 2.6, 1); g.restore();      // 固い関節
    W.b.slice(2).forEach(b => put(b));
    }
    if (v.aim) {
      const m = v.aim, c = Math.cos(m.a), s = Math.sin(m.a), px = m.x + m.gx * c - m.gy * s, py = m.y + m.gx * s + m.gy * c;
      if (!m.hand) { finger(px, py, .7, 1); put(m); finger(px, py, .7, 0); }
    }
    g.restore();
    // 傾きのメーター（両はしまで行くと崩れる）
    if (v.cover || v.bare) return;
    const mw = 240, x0 = MID - mw / 2, px = MID + Math.max(-1.03, Math.min(1.03, C.lean(W))) * mw / 2; rr('#fff', x0 - 4, 381, mw + 8, 14, 7); rr('#ff6b57', x0, 385, mw, 6, 3); rr('#ffc928', x0 + 28, 385, mw - 56, 6, 0); rr('#cfeee0', x0 + 72, 385, mw - 144, 6, 0); rr(INK, px - 6, 374, 12, 25, 5); rr('#ffc928', px - 3.5, 376.5, 7, 20, 3);
  }
  // つまんでいる指。back: 重りの後ろ側の指
  function finger(x, y, z, back) { const d = back ? 1 : -1, p = [[x + d * 17 * z, y - 25 * z], [x + d * 11 * z, y - 11 * z], [x + d * 2.5 * z, y + (back ? -1 : 2) * z]]; line('#4a5a66', 13.4 * z, ...p); line(back ? '#c9d3da' : '#dfe6eb', 12 * z, ...p); const q = p.map(([a, b]) => [a - 1.6 * z, b - 1.2 * z]); line(back ? '#dde5ea' : '#f6f9fb', 8 * z, ...q); line('#ffffff', 3 * z, ...q.map(([a, b]) => [a - 1.2 * z, b - .8 * z])); }
  // 画面全体に重ねて描く、手に持った重り。X・Y は画面での中心、z は大きさ。m がなければ消す
  function carry(cv, m) {
    if (!m) { if (cv.width > 1) cv.width = cv.height = 1; return; }
    const r = CG.dpr(3), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); Skins.use(g); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(r, 0, 0, r, 0, 0);
    const fz = Math.min(1.1, .45 + m.z * .25); if (m.fx != null) finger(m.fx, m.fy, fz, 1);
    g.save(); g.translate(m.X, m.Y); g.rotate(m.a); g.scale(m.z, m.z); block(m.k, m.n, TEAM[m.by]); g.restore(); if (m.fx != null) finger(m.fx, m.fy, fz, 0);
  }
  // 軸からの位置を、画面の位置にする
  function spot(cv, x, y, zoom) { const r = cv.getBoundingClientRect(), u = r.height / S; return { x: r.left + r.width / 2 + x * u * zoom, y: r.top + ((y - C.FLOOR) * zoom + FLOOR) * u, z: u * zoom }; }
  // 画面の位置を、軸からの位置にする
  function pick(cv, px, py, zoom) { const r = cv.getBoundingClientRect(), u = r.height / S; return { x: (px - r.left - r.width / 2) / u / zoom, y: ((py - r.top) / u - FLOOR) / zoom + C.FLOOR }; }
  // 手元の重り。指でつまみやすい大きさで見せる
  const big = k => Math.min(3.2, 170 / C.KINDS[k].bw);
  function tray(cv, k, n, by, dim) {
    const r = CG.dpr(3), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); Skins.use(g); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (k == null) return;
    const z = big(k) * r; g.setTransform(z, 0, 0, z, w / 2, h / 2); g.globalAlpha = dim ? .45 : 1; block(k, n, TEAM[by]); g.globalAlpha = 1;
  }
  // 全体が入る大きさ
  const fit = w => Math.min(1, (FLOOR - 62) / (C.FLOOR - C.dropY(w)));
  CG.picture('pv', 'icons/pv-seesaw.jpg?v=22');
  window.Seesaw = { draw, pick, spot, carry, tray, big, fit, TEAM };
})();

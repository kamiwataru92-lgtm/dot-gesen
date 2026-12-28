// ダンボール戦車の絵。カッターマットの上のダンボール迷路を、真上から見る
(function () {
  const T = Tank, INK = '#26242e', COLORS = ['#e5433a', '#3f7fe8', '#f6c62f', '#f4f1ea', '#a05fd6', '#f58a2a', '#474c5c', '#f58fbf'], DARK = ['#a32a25', '#2857ad', '#bd9210', '#bdb7a8', '#6f3c9c', '#b35c10', '#24283a', '#c05c8d'];
  let g, z = 60, ox = 0, oy = 0, W = 0, H = 0;
  const rect = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r || 0); g.fill(); };
  const still = CG.still, solid = CG.view(Carton3D({ COLORS, DARK }));
  function mat(m) {
    const N = m.N; rect('#17463f', -1.4, -1.4, N + 2.8, N + 2.8, .3); rect('#23675c', -.9, -.9, N + 1.8, N + 1.8, .15);
    const x0 = Math.max(0, Math.floor(ox)), x1 = Math.min(N, Math.ceil(ox + W / z)), y0 = Math.max(0, Math.floor(oy)), y1 = Math.min(N, Math.ceil(oy + H / z));
    g.strokeStyle = '#3a8274'; g.lineWidth = .018; g.beginPath(); for (let x = x0; x <= x1; x += .5) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0; y <= y1; y += .5) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
    m.yards.forEach((q, i) => { g.strokeStyle = '#64a898'; g.lineWidth = .035; g.beginPath(); g.arc(q.x, q.y, q.s * .32, 0, 7); g.stroke(); if (!i) { g.beginPath(); g.moveTo(q.x - .25, q.y); g.lineTo(q.x + .25, q.y); g.moveTo(q.x, q.y - .25); g.lineTo(q.x, q.y + .25); g.stroke(); } });
  }
  const UP = .17;      // 壁の高さ（見た目だけ）
  function walls(m, part) {
    const X0 = ox - 1, X1 = ox + W / z + 1, Y0 = oy - 1, Y1 = oy + H / z + 1;
    for (const b of m.walls) {
      if (b.x1 < X0 || b.x0 > X1 || b.y1 < Y0 || b.y0 > Y1) continue; const w = b.x1 - b.x0, h = b.y1 - b.y0;
      if (!part) { g.fillStyle = '#0f2f2a66'; g.fillRect(b.x0 + .07, b.y0 + .05, w + .05, h + .07); continue; }
      if (part === 1) { g.fillStyle = '#9a6b3a'; g.fillRect(b.x0, b.y1 - UP, w, UP); if (w > .5) { g.strokeStyle = '#6f4a24'; g.lineWidth = .018; g.beginPath(); const a = Math.max(b.x0, X0), c = Math.min(b.x1, X1); for (let x = a, k = 0; x < c; x += .055, k++) g.lineTo(x, b.y1 - (k % 2 ? .035 : UP - .035)); g.stroke(); } continue; }
      g.fillStyle = '#d9aa6e'; g.fillRect(b.x0, b.y0 - UP, w, h); g.fillStyle = '#edc58d'; g.fillRect(b.x0, b.y0 - UP, w, .025);
    }
  }
  function tank(p, i, v) {
    const c = COLORS[i], d = DARK[i], r = T.R; g.save(); g.translate(p.x, p.y);
    if (p.safe > 0 && Math.sin(v.time * 32) > .1) g.globalAlpha = .4;
    g.fillStyle = '#0f2f2a77'; g.beginPath(); g.arc(.05, .07, r * 1.05, 0, 7); g.fill();
    g.save(); g.rotate(p.b); g.strokeStyle = INK; g.lineWidth = .035;
    for (const s of [-1, 1]) { rect(INK, -r * 1.05, s * r * .74 - r * .27, r * 2.1, r * .54, .05); g.strokeStyle = '#6b6775'; g.lineWidth = .025; g.beginPath(); const roll = p.mv && !still.matches ? (v.time * 1.5) % .11 : 0; for (let x = -r + roll; x < r; x += .11) { g.moveTo(x, s * r * .74 - r * .2); g.lineTo(x, s * r * .74 + r * .2); } g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = .035; g.fillStyle = c; g.beginPath(); g.roundRect(-r * .92, -r * .62, r * 1.84, r * 1.24, .06); g.fill(); g.stroke(); rect(d, -r * .8, -r * .4, r * .26, r * .8, .02); rect('#ffffff59', r * .5, -r * .5, r * .2, r, .02); g.restore();
    const shot = v.fx.filter(e => e.t === 'shot' && e.by === i).pop(), kick = shot ? Math.max(0, 1 - (v.time - shot.at) / .15) * .07 : 0;
    g.rotate(p.a); g.translate(-kick, -.02); g.fillStyle = d; g.strokeStyle = INK; g.lineWidth = .035; g.beginPath(); g.roundRect(0, -.048, .4, .096, .02); g.fill(); g.stroke(); g.beginPath(); g.roundRect(.36, -.065, .09, .13, .02); g.fill(); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * .52, 0, 7); g.fill(); g.stroke(); g.fillStyle = d; g.beginPath(); g.arc(-.02, 0, r * .22, 0, 7); g.fill();
    if (kick > .02) { g.fillStyle = '#fff3b0'; g.beginPath(); for (let k = 0; k < 14; k++) { const q = k * Math.PI / 7, e = k % 2 ? .07 : .17; g.lineTo(.55 + Math.cos(q) * e, Math.sin(q) * e); } g.fill(); }
    g.restore();
  }
  function label(p, i, name, mine) {
    const x = p.x, y = p.y - .47; g.font = '400 .2px "Potta One","Hiragino Maru Gothic ProN",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; if (!mine) { g.strokeStyle = INK; g.lineWidth = .07; g.strokeText(name, x, y - .1); g.fillStyle = '#fff'; g.fillText(name, x, y - .1); }
    for (let k = 0; k < T.LIFE; k++) { rect(INK, x - .24 + k * .165, y - .045, .15, .085, .02); if (k < p.hp) rect(mine ? '#8df06b' : '#ff6a55', x - .222 + k * .165, y - .027, .114, .049, .01); }
  }
  function circle(m, v) {
    const c = T.zone(m, v.t), n = c.next; g.save(); g.beginPath(); g.rect(-9, -9, m.N + 18, m.N + 18); if (c.r > 0) { g.moveTo(c.x + c.r, c.y); g.arc(c.x, c.y, c.r, 0, Math.PI * 2); } g.fillStyle = '#d61f5f4d'; g.fill('evenodd');
    if (c.r > 0) { g.strokeStyle = '#ff2f78'; g.lineWidth = .1; g.beginPath(); g.arc(c.x, c.y, c.r, 0, 7); g.stroke(); g.strokeStyle = '#ffd0e0'; g.lineWidth = .03; g.stroke(); }
    if (n.r > 0 && n.r < c.r - .05) { g.setLineDash([.22, .16]); g.strokeStyle = '#fff'; g.lineWidth = .04; g.beginPath(); g.arc(n.x, n.y, n.r, 0, 7); g.stroke(); } g.restore();
  }

  function aimLine(v, w, m) {
    if (v.aim != null) { const p = w.p[v.me], a = T.path(m, p.x, p.y, v.aim); g.setLineDash([.1, .11]); g.lineCap = 'round'; a.segs.forEach((s, k) => { const n = Math.min(s.len, k ? 2.2 : 6); g.strokeStyle = k ? '#ffffff8c' : '#ffffffe0'; g.lineWidth = .05; g.beginPath(); g.moveTo(s.x + s.dx * (k ? 0 : .5), s.y + s.dy * (k ? 0 : .5)); g.lineTo(s.x + s.dx * n, s.y + s.dy * n); g.stroke(); }); g.setLineDash([]); }
  }
  // 立体のときの、弾の光と爆発。高い所の物は、カメラから見て少し外へずれる
  function boom(v, balls) {
    const cx = ox + W / z / 2, cy = oy + H / z + .7, at = (x, y, h) => [cx + (x - cx) * 15 / (15 - h), cy + (y - cy) * 15 / (15 - h)], glow = (img, x, y, s, a) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(img, x - s, y - s, s * 2, s * 2); };
    g.globalCompositeOperation = 'lighter'; balls.forEach(p => { for (let k = 5; k >= 0; k--) { const [x, y] = at(p.x - p.dx * k * .07, p.y - p.dy * k * .07, .245); glow(CG.fire, x, y, .22 - k * .025, .5 - k * .07); } });
    v.fx.forEach(e => { const k = v.time - e.at; if (e.t === 'shot' && k < .16 && e.x != null) { const [x, y] = at(e.x + Math.cos(e.a) * .5, e.y + Math.sin(e.a) * .5, .245); glow(CG.fire, x, y, .42 - k, 1 - k / .16); } }); g.globalCompositeOperation = 'source-over';
    v.fx.forEach(e => {
      const k = v.time - e.at, big = e.t === 'kill'; if (!(big || e.t === 'hit') || k > 1.5) return; const n = big ? 16 : 7, life = big ? 1.4 : .6; if (k > life) return;
      for (let j = 0; j < n; j++) { const a = j * 2.4 + e.x, d = (big ? .55 : .3) * Math.sqrt(k / life) * (.4 + CG.rand(j) * .8), [x, y] = at(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - k * .35, .3); glow(CG.smoke, x, y, (big ? .34 : .18) * (.6 + k), .8 * (1 - k / life)); }
      g.globalCompositeOperation = 'lighter'; for (let j = 0; j < n; j++) { const a = j * 2.4 + e.y, d = (big ? .5 : .24) * Math.min(1, k * 5) * CG.rand(j + 9), [x, y] = at(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - k * .2, .3); glow(CG.fire, x, y, (big ? .5 : .28) * (1 - k * .6), 1 - k / (big ? .55 : .3)); } g.globalCompositeOperation = 'source-over';
      if (k < .7) for (let j = 0; j < n; j++) { const a = j * 2.4 + e.x, d = k * (.7 + j % 4 * .5) * (1.3 - k), s = .1 * (1 - k / .7), [x, y] = at(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, .2 + k); g.save(); g.globalAlpha = 1; g.translate(x, y); g.rotate(a + k * 8); g.fillStyle = j % 3 ? COLORS[e.who] : '#d9aa6e'; g.fillRect(-s / 2, -s / 2, s, s * .7); g.fillStyle = '#00000040'; g.fillRect(-s / 2, s * .1, s, s * .25); g.restore(); }
    }); g.globalAlpha = 1;
  }
  // 迷路の外を映しすぎない。下は指で隠れるので、少し余分に見せる
  const edge = (c, see, N, a, b) => see > N + a + b ? (N + b - a - see) / 2 : Math.max(-a, Math.min(N + b - see, c - see / 2));
  // v: { w, me, t, time, fx, cam:{x,y}, aim: 狙っている角度, names, map: 地図を出すか, top: 地図の上端 }
  function draw(cv, v) {
    const r = CG.dpr(2), box = v.fixed ? null : cv.getBoundingClientRect(); W = v.fixed ? cv.width : box.width; H = v.fixed ? cv.height : box.height; if (!W || !H) return; const q = v.fixed ? 1 : r;
    if (!v.fixed && (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r))) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    g = cv.getContext('2d'); z = v.zoom || Math.max(46, Math.min(112, Math.sqrt(W * H) / 7.5)); const w = v.w, m = w.m; const wide = H < 500 && W > H ? 3 : 1.1; ox = edge(v.cam.x, W / z, m.N, wide, wide); oy = edge(v.cam.y, H / z, m.N, 2.6, H > W ? 3.4 : 1.8);
    const hurt = v.fx.find(e => e.t === 'hit' && e.who === v.me && v.time - e.at < .25), sh = hurt && !still.matches ? Math.sin(v.time * 95) * .06 : 0;
    const balls = w.shots.map(s => { const d = (v.t - s.t0) * T.SHOT, end = s.end == null ? s.path.len : (s.end - s.t0) * T.SHOT; return d < .35 || d > end ? null : T.spot(s.path, d); }).filter(Boolean);
    const pic = v.fixed ? null : solid(cv.width, cv.height, r, { w, fx: v.fx, time: v.time, ox: ox - sh, oy, see: [W / z, H / z], balls });
    if (pic) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pic, 0, 0, cv.width, cv.height); g.setTransform(q * z, 0, 0, q * z, (-ox + sh) * z * q, -oy * z * q); aimLine(v, w, m); boom(v, balls); } else {
    g.setTransform(q, 0, 0, q, 0, 0); g.fillStyle = '#7a5532'; g.fillRect(0, 0, W, H); g.fillStyle = '#6b4a2b'; for (let y = -(oy * z % 90) - 90; y < H; y += 90) g.fillRect(0, y, W, 3);
    g.setTransform(q * z, 0, 0, q * z, (-ox + sh) * z * q, -oy * z * q); mat(m); walls(m, 0);
    v.fx.forEach(e => { if (e.t === 'kill') { g.fillStyle = '#17171c88'; g.beginPath(); for (let k = 0; k < 12; k++) { const a = k * .5236, d = k % 2 ? .3 : .46; g.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); } g.fill(); } });
    aimLine(v, w, m);
    walls(m, 1); w.p.forEach((p, i) => { if (!p.dead) tank(p, i, v); }); walls(m, 2);
    w.shots.forEach(s => { const d = (v.t - s.t0) * T.SHOT, end = s.end == null ? s.path.len : (s.end - s.t0) * T.SHOT; if (d < .35 || d > end) { if (s.end == null && d > end && d < end + .7) { const p = T.spot(s.path, end); g.strokeStyle = '#fff3b0'; g.lineWidth = .05 * (1 - (d - end) / .7); g.beginPath(); g.arc(p.x, p.y, (d - end) * .35, 0, 7); g.stroke(); } return; }
      const p = T.spot(s.path, d), b = s.path.segs[1], tail = b && p.back ? Math.min(.35, d - b.from) : Math.min(.35, d); g.strokeStyle = COLORS[s.by] + '90'; g.lineCap = 'round'; g.lineWidth = .1; g.beginPath(); g.moveTo(p.x - p.dx * tail, p.y - p.dy * tail); g.lineTo(p.x, p.y); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(p.x, p.y, .1, 0, 7); g.fill(); g.fillStyle = p.back ? '#ffb03a' : '#fff3b0'; g.beginPath(); g.arc(p.x, p.y, .066, 0, 7); g.fill(); if (b && Math.abs(d - b.from) < .25) { g.strokeStyle = '#fff'; g.lineWidth = .03; g.beginPath(); g.arc(b.x, b.y, .08 + Math.abs(d - b.from) * .6, 0, 7); g.stroke(); } });
    v.fx.forEach(e => { const k = v.time - e.at; if (!['hit', 'kill'].includes(e.t) || k > .7) return; const n = e.t === 'kill' ? 22 : 8; if (k < .14) { g.fillStyle = '#fff3b0'; g.beginPath(); for (let j = 0; j < 18; j++) { const a = j * .349, d = (j % 2 ? .18 : .42) * (e.t === 'kill' ? 1.7 : 1); g.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); } g.fill(); } for (let j = 0; j < n; j++) { const a = j * 2.4 + e.x, d = k * (.7 + j % 4 * .5) * (1.3 - k), s = .11 * (1 - k / .7); g.save(); g.translate(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); g.rotate(a + k * 8); g.fillStyle = j % 3 ? COLORS[e.who] : '#d9aa6e'; g.fillRect(-s / 2, -s / 2, s, s); g.restore(); } });
    }
    circle(m, v); if (v.names) w.p.forEach((p, i) => { if (!p.dead) label(p, i, v.names[i], i === v.me); });
    g.setTransform(q, 0, 0, q, 0, 0); if (hurt) { g.fillStyle = '#d61f5f'; g.globalAlpha = .35 * (1 - (v.time - hurt.at) / .25); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (v.map) map(m, w, v, q);
  }
  // 右上の地図。撃った戦車は少しの間だけ見える
  function map(m, w, v, q) {
    const S = Math.min(128, Math.max(92, Math.min(W, H) * .27)), k = S / m.N, x = W - S - 10, y = v.top; g.setTransform(q, 0, 0, q, x * q, y * q); g.fillStyle = '#26242ee0'; g.beginPath(); g.roundRect(-5, -5, S + 10, S + 10, 6); g.fill(); g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.scale(k, k);
    g.fillStyle = '#b8875099'; m.walls.forEach(b => g.fillRect(b.x0 - .06, b.y0 - .06, b.x1 - b.x0 + .12, b.y1 - b.y0 + .12)); circle(m, v); const dot = (p, i, r) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, r + .14, 0, 7); g.fill(); g.fillStyle = COLORS[i]; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); };
    const mine = w.p[v.me]; w.p.forEach((p, i) => { if (p.dead || i === v.me) return; if ((mine && mine.dead) || v.fx.some(e => e.t === 'shot' && e.by === i && v.time - e.at < 1.3)) dot(p, i, .3); }); if (mine && !mine.dead) dot(mine, v.me, .5); g.restore();
  }
  // 画面の場所が、戦車から見てどの向きか（マウス用）
  const toward = (cv, px, py, p) => { const b = cv.getBoundingClientRect(); return Math.atan2((py - b.top) / z + oy - p.y, (px - b.left) / z + ox - p.x); };
  window.Carton = { draw, toward, COLORS };
  CG.picture('pvTank', 'icons/pv-tank.jpg?v=22');
})();

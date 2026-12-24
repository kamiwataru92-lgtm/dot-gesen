// ドット絵と、シーソーの場面の描画
(function () {
  const C = Core;
  const PAL = { k: '#2b1d3a', y: '#ffd23f', o: '#f0812a', w: '#ffffff', g: '#a99db0', p: '#ff8ba6', r: '#e8375f', b: '#d9f2e4', B: '#58b9dd', c: '#d9853b', t: '#6fa58c', T: '#3f7566' };
  const SPR = [[
    '....kkkkkk....', '...kyyyyyyk...', '..kyyyyyyyyk..', '..kykyyyykyk..', '..kyyyooyyyk..', '..kpyyooyypk..',
    '.kkyyyyyyyykk.', 'kyykyyyyyykyyk', '.kkyyyyyyyykk.', '..kyyyyyyyyk..', '...kkkkkkkk...', '....oo..oo....'
  ], [
    '.kk........kk.', '.kwk......kwk.', '.kwwkkkkkkwwk.', '.kccwwwwwwcwk.', '.kccwwwwwwwwk.', '.kcwkwwwwkwwk.',
    '.kwwkwwwwkwwk.', '.kwpwwppwwpwk.', '.kwwwwwwwwwwk.', '..kwwwwwwccwkk', '..kwwwwwwccwkk', '..kkkkkkkkkkk.'
  ], [
    '...k......k...', '....k....k....', '.....k..k.....', 'kkkkkkkkkkkkkk', 'krrrrrrrrrrrrk', 'krkkkkkkkkrwrk',
    'krkBBBBwBkrrrk', 'krkBBBwBBkrwrk', 'krkBBwBBBkrrrk', 'krkkkkkkkkrgrk', 'krrrrrrrrrrrrk', 'kkkkkkkkkkkkkk'
  ], [
    '..kkkkkkkkkk..', '..kbbbbbbbbk..', '..kbwbbbbbbk..', '..kbwbbbbkbk..', '..kbbbbbbkbk..', '..kkkkkkkkkk..',
    '..kbbbbbbkbk..', '..kbwbbbbkbk..', '..kbwbbbbbbk..', '..kbbbbbbbbk..', '..kBBBBBBBBk..', '..kkkkkkkkkk..'
  ], [
    '.....kkkk.....', '....kTTTTk....', '...kTTTTTTk...', '...kttttttk...', '...ktkttktk...', '..kkttttttkk..',
    '...kttkkttk...', '.kkkkttttkkkk.', 'kttTktttkTtttk', 'ktttTkkkkTtttk', 'kTttttttttttTk', 'kkkkkkkkkkkkkk'
  ]];
  const TEAM = ['#ff7a96', '#7cc8ff', '#ffd23f', '#8be08b'];
  const W = 208, H = 208, MID = 104, PIV = 150, CW = 14, IH = 12, FLOOR = 192;
  const sheet = SPR.map(rows => { const c = document.createElement('canvas'); c.width = 14; c.height = 12; const g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } })); return c; });
  const colX = c => MID + (c > 0 ? c - .5 : c + .5) * CW + (c > 0 ? 3 : -3);   // 列の中心
  const MAXA = 24;                                                              // 限界のときの端の高低差
  let g;
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const beamY = (x, a) => PIV + Math.round((x - MID) / 87 * a);

  function back(time) {
    R('#8fdcf0', 0, 0, W, H); R('#b9ecf5', 0, 96, W, 60); R('#dcf6f2', 0, 132, W, 40);
    const cloud = (x, y) => { x = (x % 260) - 40; R('#fff', x, y, 30, 6); R('#fff', x + 6, y - 5, 14, 5); R('#fff', x + 20, y - 3, 6, 3); };
    cloud(30 + time * 3, 62); cloud(150 + time * 2, 84); cloud(230 + time * 2.4, 48);
    for (let i = 0; i < 14; i++) { const h = [22, 34, 16, 40, 26, 18, 30][i % 7]; R(i % 2 ? '#79c3cf' : '#8bd0d8', i * 16 - 4, FLOOR - h, 16, h); for (let y = 5; y < h - 4; y += 7) { R('#c8eef0', i * 16, FLOOR - h + y, 3, 3); R('#c8eef0', i * 16 + 6, FLOOR - h + y, 3, 3); } }
    R('#58b368', 0, FLOOR, W, 16); R('#2b1d3a', 0, FLOOR - 1, W, 1); R('#8be08b', 0, FLOOR, W, 3);
    for (let i = 0; i < 13; i++) R('#3f9150', i * 17 + 4, FLOOR + 7 + i % 3 * 2, 5, 2);
  }
  function stand(a, loose) {
    for (let i = 0; i < 40; i++) { const w = 8 + i * .7; R('#2b1d3a', MID - w / 2 - 1, PIV + 3 + i, w + 2, 1); R(i < 3 ? '#ff8ba6' : '#e8375f', MID - w / 2, PIV + 3 + i, w, 1); if (i > 8 && i < 14) R('#fff', MID - w / 2, PIV + 3 + i, w, 1); }
    for (let x = MID - 91; x < MID + 91; x++) { const y = beamY(x, a); R('#2b1d3a', x, y - 1, 1, 7); R((x >> 3) % 2 ? '#ffd23f' : '#ffb020', x, y, 1, 5); }
    for (const c of C.COLS) R('#2b1d3a', colX(c) + (c > 0 ? 6 : -7), beamY(colX(c), a), 1, 2);
    R('#2b1d3a', MID - 3, PIV - 9, 6, 16); R('#fff', MID - 2, PIV - 8, 4, 8);
    R('#2b1d3a', MID - 4, PIV - 1, 8, 8); R(loose ? '#ff4f79' : '#a99db0', MID - 3, PIV, 6, 6); R('#2b1d3a', MID - 2, PIV + 2 + loose, 4, 2);
  }
  function item(i, x, y, by) { g.drawImage(sheet[i], Math.round(x - 7), Math.round(y)); if (by != null) { R('#2b1d3a', x + 3, y + 8, 5, 5); R(TEAM[by], x + 4, y + 9, 3, 3); } }
  function meter(v, lim) {
    // v: 今の傾き, lim: 限界
    const x = 34, w = 140, y = 198; R('#2b1d3a', x - 2, y - 2, w + 4, 9); R('#e8375f', x, y, w, 5); R('#ffd23f', x + 14, y, w - 28, 5); R('#fff', x + 42, y, w - 84, 5);
    const p = x + w / 2 + Math.max(-1.08, Math.min(1.08, v / lim)) * (w / 2); R('#2b1d3a', p - 2, y - 5, 5, 11); R('#ff4f79', p - 1, y - 4, 3, 9);
  }
  function craneArm(c, k, open, next, wait) {
    R('#2b1d3a', 0, 8, W, 5); R('#cfc6d2', 0, 9, W, 3); for (let i = 0; i < 26; i++) R('#a99db0', i * 8, 10, 4, 1);
    const x = colX(c); R('#2b1d3a', x - 8, 5, 16, 11); R('#ff4f79', x - 7, 6, 14, 9); R('#ff8ba6', x - 7, 6, 14, 2);
    R('#2b1d3a', x - 1, 16, 2, 5); R('#2b1d3a', x - 9, 21, 18, 2); R('#2b1d3a', x - 9, 21, 2, open ? 4 : 9); R('#2b1d3a', x + 7, 21, 2, open ? 4 : 9);
    if (k != null) { item(k, x, 24); for (let i = 0; i <= k; i++) { R('#2b1d3a', x - (k + 1) * 2 + i * 4, 38, 4, 5); R('#ff4f79', x - (k + 1) * 2 + i * 4 + 1, 39, 2, 3); } }
    if (k != null && !wait) { for (let y = 46; y < PIV - 40; y += 8) R('#2b1d3a55', x - 1, y, 2, 4); }
  }
  // v = { items, ang(-1..1が安全圏), lim, val, craneCol, k, fall:{k,c,p}, boom:{t}, time, shake }
  function draw(cv, v) {
    g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, v.shake ? Math.round(Math.random() * 4 - 2) : 0, v.shake ? Math.round(Math.random() * 4 - 2) : 0);
    back(v.time);
    const a = v.ang * MAXA; stand(a, C.limit(v.items.length) < 20 ? 1 : 0);
    const n = {};
    v.items.forEach((it, i) => {
      const h = n[it.c] = (n[it.c] || 0) + 1, x = colX(it.c), y = beamY(x, v.boom ? v.boom.side * MAXA : a) - 1 - h * IH;
      if (!v.boom) return item(it.k, x, y, it.by);
      const t = Math.max(0, v.boom.t - i % 5 * .05), vx = v.boom.side * (30 + i * 13 % 50) + (it.c * 5), vy = -60 - i * 29 % 60, gy = FLOOR + 2 - IH;
      let yy = y + vy * t + 210 * t * t; if (yy > gy) { const b = Math.max(0, 14 - (t - .7) * 30); yy = gy - Math.abs(Math.sin(t * 9)) * b; }
      item(it.k, Math.max(9, Math.min(W - 9, x + vx * Math.min(t, .9))), yy, it.by);
    });
    if (v.fall) { const x = colX(v.fall.c), h = C.height(v.items, v.fall.c) + 1, to = beamY(x, a) - 1 - h * IH; item(v.fall.k, x, 24 + (to - 24) * v.fall.p * v.fall.p, v.fall.by); }
    if (v.craneCol != null) craneArm(v.craneCol, v.k, !!v.fall, null, v.wait);
    meter(v.val, v.lim);
  }
  // ゲーセンの店内。まんなかの台がシーソー、両どなりは準備中
  function room(cv, t) {
    g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    R('#0f6b70', 0, 0, W, H); for (let i = 0; i < 9; i++) R('#0c5a5f', i * 24, 0, 12, 140);
    R('#2b1d3a', 0, 138, W, 3); R('#e8375f', 0, 141, W, H); for (let y = 0; y < 6; y++) for (let x = 0; x < 14; x++) if ((x + y) % 2) R('#ff6f8f', x * 16 - 8, 141 + y * 12, 16, 12);
    for (let i = 0; i < 21; i++) { const on = (i + Math.floor(t * 3)) % 3 === 0; R('#2b1d3a', i * 10 + 1, 6, 6, 6); R(on ? '#fff' : ['#ffd23f', '#ff7a96', '#7cc8ff'][i % 3], i * 10 + 2, 7, 4, 4); }
    const cab = (x, y, body, side, lit) => {
      R('#2b1d3a', x - 1, y - 1, 58, 122); R(body, x, y, 56, 120); R(side, x + 50, y, 6, 120);
      R('#2b1d3a', x + 3, y + 4, 46, 15); R(lit ? '#ffd23f' : '#6b5f73', x + 4, y + 5, 44, 13);
      R('#2b1d3a', x + 3, y + 23, 46, 43); R(lit ? '#8fdcf0' : '#443455', x + 6, y + 26, 40, 37);
      R('#2b1d3a', x - 3, y + 70, 62, 14); R(side, x - 2, y + 71, 60, 12); R('#2b1d3a', x + 11, y + 66, 2, 8); R(lit ? '#ff4f79' : '#6b5f73', x + 9, y + 62, 6, 6);
      R(lit ? '#ff4f79' : '#6b5f73', x + 28, y + 74, 6, 4); R(lit ? '#ffd23f' : '#6b5f73', x + 38, y + 74, 6, 4);
      R('#2b1d3a', x + 18, y + 94, 20, 16); R('#a99db0', x + 20, y + 96, 16, 12); R('#2b1d3a', x + 27, y + 98, 2, 7);
    };
    cab(-2, 56, '#a99db0', '#7d7088', false); cab(154, 56, '#a99db0', '#7d7088', false);
    for (const x of [15, 171]) { const q = ['.###.', '#...#', '...#.', '..#..', '.....', '..#..']; q.forEach((r, j) => [...r].forEach((c, i) => c === '#' && R('#8d8095', x + i * 4, 86 + j * 4, 4, 4))); }
    cab(76, 44, '#f6f4f2', '#cfc6d2', true);
    // 台の中のシーソー
    const a = Math.sin(t * 1.6) * 5; for (let i = 0; i < 34; i++) { const y = 95 + Math.round((i - 17) / 17 * a); R('#2b1d3a', 85 + i, y, 1, 3); }
    for (let i = 0; i < 6; i++) R('#e8375f', 101 - i, 98 + i, 3 + i * 2, 1);
    g.drawImage(sheet[1], 86, Math.round(83 - a * .7)); g.drawImage(sheet[0], 106, Math.round(83 + a * .7));
    for (let i = 0; i < 5; i++) R('#e8375f', 84 + i * 8, 52, 5, 5);
    // 遊びに来たねことひよこ
    g.drawImage(sheet[0], 58, 176 - (Math.floor(t * 3) % 2)); g.drawImage(sheet[1], 138, 172 - (Math.floor(t * 3 + 1) % 2));
  }
  window.Art = { draw, room, sheet, TEAM };
})();

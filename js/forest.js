// どうぶつスパイの絵：上から見た森と動物
(function () {
  const Z = Spy.SIZE, M = 130, INK = '#26324a';            // M: 森のふちの広さ
  const FUR = [['#fff7ee', '#ffc7cf'], ['#a9713f', '#e9c79a'], ['#f08a35', '#fff3e0'], ['#3f5f96', '#ffffff']];     // うさぎ・くま・きつね・ペンギン
  let g; const o = (c, x, y, a, b = a, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const tri = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  // 足元が (0,0)。step: 歩きの動き（止まっていれば 0）。頭が体の倍ある、ぬいぐるみのような2頭身。先に全部の形をふちの色で太く描き、その上に色をのせる
  const LINE = '#4b3226', SHADE = ['#f1dccb', '#8a5830', '#d8702a', '#2f4a7c'];
  function animal(sp, step = 0, spy = false) {
    const [f, s] = FUR[sp], sw = Math.sin(step), hop = Math.abs(sw) * 4, sq = step ? 1 + (.5 - Math.abs(sw)) * .1 : 1, foot = sp === 3 ? '#f5a623' : f;
    const O = (c, x, y, a, b = a, r = 0) => [c, () => g.ellipse(x, y, a, b, r, 0, 7)], P = (c, ...p) => [c, () => { g.moveTo(...p[0]); for (let i = 1; i < p.length; i += 2) g.quadraticCurveTo(...p[i], ...p[i + 1]); g.closePath(); }];
    const put = list => { g.strokeStyle = LINE; g.lineWidth = 3; g.lineJoin = 'round'; for (const [, d] of list) { g.beginPath(); d(); g.stroke(); } for (const [c, d] of list) { g.fillStyle = c; g.beginPath(); d(); g.fill(); } };
    o('#1f3d2a45', 0, 1, 15 - hop * .6, 5.2 - hop * .2); g.save(); g.translate(0, -hop); g.scale(2 - sq, sq);
    put([O(foot, -5, -1.2 - Math.max(0, sw * 3), 4.4, 3), O(foot, 5, -1.2 - Math.max(0, -sw * 3), 4.4, 3)]);
    if (sp === 2) { put([O(f, 14, -10 + sw, 9.5, 6.4, -.8)]); o(s, 18, -14.5 + sw, 4.6, 4, -.8); }
    put([O(f, 0, -8.5, 9, 8), O(f, -8.6, -9.5 + sw * 1.6, 3, 4.6, .7 + sw * .3), O(f, 8.6, -9.5 - sw * 1.6, 3, 4.6, -.7 + sw * .3)]); o(s, 0, -7.4, 5.6, 5.6);
    g.save(); g.rotate(sw * .05); const Y = -28, ears = [];
    if (sp === 0) for (const x of [-1, 1]) ears.push(O(f, x * 7, -47 + hop * .4, 4.6, 10.5, x * (.12 + hop * .03)));
    if (sp === 1) for (const x of [-1, 1]) ears.push(O(f, x * 13, Y - 11.5, 6.2));
    if (sp === 2) for (const x of [-1, 1]) ears.push(P(f, [x * 17, Y - 1], [x * 19.5, Y - 13], [x * 14.5, Y - 20], [x * 8, Y - 18], [x * 3, Y - 11]));
    if (sp === 3) ears.push(P(f, [-3, Y - 13], [-5, Y - 19], [-1, Y - 20], [0, Y - 17], [0, Y - 17], [2, Y - 21], [5, Y - 18], [3, Y - 14], [3, Y - 13]));
    put([...ears, O(f, 0, Y, 18.5, 15.5)]);
    if (sp === 0) for (const x of [-1, 1]) o(s, x * 7, -46.5 + hop * .4, 2.3, 7, x * (.12 + hop * .03)); if (sp === 1) for (const x of [-1, 1]) o(s, x * 13, Y - 11, 3.3); if (sp === 2) for (const x of [-1, 1]) tri('#5a3324', [x * 15.6, Y - 9], [x * 14.2, Y - 17.5], [x * 8.6, Y - 13.5]);
    g.save(); g.beginPath(); g.ellipse(0, Y, 18.5, 15.5, 0, 0, 7); g.clip(); g.fillStyle = SHADE[sp]; g.globalAlpha = .55; g.beginPath(); g.ellipse(0, Y, 18.5, 15.5, 0, 0, 7); g.ellipse(-1.5, Y - 3.4, 19, 15.5, 0, 0, 7); g.fill('evenodd'); g.globalAlpha = 1;
    if (sp === 1) o(s, 0, Y + 7, 8, 6.2); if (sp === 2) { o(s, -10, Y + 9.5, 10.5, 9); o(s, 10, Y + 9.5, 10.5, 9); } if (sp === 3) { o(s, -7.4, Y + 3, 8.4, 10.5); o(s, 7.4, Y + 3, 8.4, 10.5); o(s, 0, Y + 9, 8, 6); }
    o('#ffffff60', -7.5, Y - 10, 5, 2.4, -.45); g.restore();
    for (const x of [-1, 1]) o('#ff8f9f90', x * 12.6, Y + 6.4, 3.2, 2);
    if (spy) { line('#111827', 2.4, [-17, Y - 1], [17, Y - 1]); g.fillStyle = '#111827'; g.beginPath(); g.roundRect(-14.5, Y - 4, 13, 10, [2, 2, 5, 5]); g.roundRect(1.5, Y - 4, 13, 10, [2, 2, 5, 5]); g.fill(); for (const x of [-11.5, 4.5]) { line('#ffffffc0', 1.8, [x, Y + 1.5], [x + 3.4, Y - 1.6]); line('#ffffff70', 1.1, [x + 3.4, Y + 2], [x + 6, Y - .6]); } }
    else for (const x of [-1, 1]) { o('#2b1d22', x * 7.6, Y + 1.6, 3.3, 4.5); o('#fff', x * 7.6 - 1.1, Y - .4, 1.5, 1.8); o('#ffffffb0', x * 7.6 + 1.2, Y + 3.8, .9, 1); }
    if (sp === 3) put([P('#f9ab2b', [-3.6, Y + 5.4], [0, Y + 3.2], [3.6, Y + 5.4], [0, Y + 11.4], [-3.6, Y + 5.4])].map(([c, d]) => [c, d])); else { o(sp === 0 ? '#ff7f97' : '#2b1d22', 0, Y + 5.6, 2, 1.4); g.strokeStyle = '#2b1d22'; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.arc(-1.9, Y + 7.4, 1.9, .2, 2.7); g.stroke(); g.beginPath(); g.arc(1.9, Y + 7.4, 1.9, .4, 2.9); g.stroke(); }
    g.restore(); g.restore();
  }
  const rand = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  // 木は、ふちどりのある丸いかたまり
  function tree(x, y, z) {
    o('#1f3d2a40', x, y + 1, 19 * z, 7 * z); const L = [[0, -34, 21, 19], [-13, -25, 12, 11], [13, -25, 12, 11]]; g.strokeStyle = '#1f4d36'; g.lineWidth = 3.4; g.fillStyle = '#93623d'; g.beginPath(); g.roundRect(x - 4.5 * z, y - 17 * z, 9 * z, 18 * z, 3 * z); g.stroke(); g.fill();
    for (const [a, b, c, d] of L) { g.beginPath(); g.ellipse(x + a * z, y + b * z, c * z, d * z, 0, 0, 7); g.stroke(); } for (const [a, b, c, d] of L) o('#2f8a56', x + a * z, y + b * z, c * z, d * z); o('#4bab6c', x - 3 * z, y - 39 * z, 15 * z, 12 * z); o('#4bab6c', x - 13 * z, y - 28 * z, 8 * z, 6 * z); o('#8ed592', x - 9 * z, y - 45 * z, 5 * z, 3 * z, -.5); o('#8ed592', x - 1.5 * z, y - 48 * z, 1.8 * z);
  }
  function flower(x, y, c) { for (let i = 0; i < 5; i++) o(c, x + Math.cos(i * 1.257) * 3, y + Math.sin(i * 1.257) * 3, 2.3); o('#ffd84a', x, y, 1.8); }
  function mush(x, y, z) {
    o('#1f3d2a40', x, y + 1, 10 * z, 3.6 * z); g.strokeStyle = '#6b2f26'; g.lineWidth = 2.6; const a = () => { g.beginPath(); g.roundRect(x - 5 * z, y - 10 * z, 10 * z, 11 * z, 4 * z); }, b = () => { g.beginPath(); g.ellipse(x, y - 9 * z, 14 * z, 12 * z, 0, Math.PI, 0); g.quadraticCurveTo(x, y - 4 * z, x - 14 * z, y - 9 * z); }; a(); g.stroke(); b(); g.stroke(); g.fillStyle = '#fff3dc'; a(); g.fill(); g.fillStyle = '#ee5346'; b(); g.fill(); o('#fff', x - 6 * z, y - 13 * z, 2.6 * z); o('#fff', x + 4 * z, y - 16 * z, 3 * z); o('#fff', x + 9 * z, y - 10.5 * z, 1.6 * z); o('#4b3226', x - 2 * z, y - 4.4 * z, .8 * z, 1.1 * z); o('#4b3226', x + 2 * z, y - 4.4 * z, .8 * z, 1.1 * z);
  }
  let land, scale = 0;
  function ground(z) {
    scale = z; land = document.createElement('canvas'); land.width = land.height = Math.ceil((Z + M * 2) * z); const old = g; g = land.getContext('2d'); g.scale(z, z); g.translate(M, M);
    g.fillStyle = '#4f9a62'; g.fillRect(-M, -M, Z + M * 2, Z + M * 2); g.fillStyle = '#a9d977'; g.beginPath(); g.roundRect(-14, -14, Z + 28, Z + 28, 60); g.fill();
    for (let i = 0; i < 60; i++) o('#9bce6b', rand(i) * Z, rand(i + 99) * Z, 18 + rand(i + 7) * 34, 10 + rand(i + 8) * 16);
    const S = Spy.SPOTS; g.strokeStyle = '#e6d59b'; g.lineWidth = 26; g.lineCap = g.lineJoin = 'round'; for (const [a, b] of [[0, 2], [1, 2], [2, 3], [2, 4], [2, 5], [0, 3], [1, 4], [3, 5], [4, 5]]) { g.beginPath(); g.moveTo(S[a].x, S[a].y); g.quadraticCurveTo((S[a].x + S[b].x) / 2 + 30, (S[a].y + S[b].y) / 2 - 25, S[b].x, S[b].y); g.stroke(); }
    S.forEach(s => o('#e6d59b', s.x, s.y, Spy.SPOT_R + 6)); for (let i = 0; i < 150; i++) { const x = rand(i + 300) * Z, y = rand(i + 500) * Z; line('#7db653', 1.6, [x - 3, y - 5], [x, y], [x + 3, y - 5]); }
    const [p, f, k, m, c, b] = S; o('#c9b87d', p.x, p.y, 44, 38); o('#5bbce4', p.x, p.y, 40, 34); o('#8fd7f2', p.x - 8, p.y - 8, 22, 14); o('#4f9a62', p.x + 20, p.y + 14, 7, 5); o('#ff9ec0', p.x + 20, p.y + 12, 3);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 8 * Math.sqrt(i); flower(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, ['#ff7da0', '#fff', '#b184f0'][i % 3]); }
    o('#1f3d2a35', k.x, k.y + 12, 28, 10); g.fillStyle = '#8b5e3c'; g.fillRect(k.x - 24, k.y - 6, 48, 16); o('#8b5e3c', k.x, k.y + 10, 24, 9); o('#edcb95', k.x, k.y - 6, 24, 10); o('#cfa267', k.x, k.y - 6, 15, 6); o('#edcb95', k.x, k.y - 6, 9, 3.6);
    mush(m.x - 16, m.y + 6, 1.4); mush(m.x + 14, m.y - 6, 1.1); mush(m.x + 10, m.y + 24, .9);
    for (let i = 0; i < 9; i++) o('#8d949e', c.x + Math.cos(i * .7) * 19, c.y + Math.sin(i * .7) * 14, 5.5, 4.5); line('#7b5236', 6, [c.x - 11, c.y + 5], [c.x + 11, c.y - 3]); line('#7b5236', 6, [c.x + 11, c.y + 5], [c.x - 11, c.y - 3]);
    o('#1f3d2a35', b.x, b.y + 12, 36, 7); g.fillStyle = '#9a6a43'; for (const y of [-14, -5, 6]) { g.beginPath(); g.roundRect(b.x - 32, b.y + y, 64, 7, 2); g.fill(); } g.fillStyle = '#5b3f2a'; g.fillRect(b.x - 26, b.y - 14, 4, 28); g.fillRect(b.x + 22, b.y - 14, 4, 28);
    const T = []; for (let i = 0; i < 64; i++) { const e = i % 4, u = -M + (Z + M * 2) * ((i >> 2) + rand(i) * .6) / 16, d = 34 + rand(i + 40) * 60; T.push(e === 0 ? [u, -d + 12] : e === 1 ? [u, Z + d + 34] : e === 2 ? [-d, u] : [Z + d, u]); } T.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => tree(x, y, 1.1 + rand(i + 70) * .7));
    g = old;
  }
  const mark = (t, x, y, c, size = 13) => { g.font = `400 ${size}px "Yusei Magic","Hiragino Maru Gothic ProN",sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  // 動物は線が多いので、歩きの16コマを一度だけ描いて使い回す
  const pics = new Map(), STEPS = 16, TAU = Math.PI * 2; let size = 0;
  function stamp(sp, step, spy, z) {
    if (size !== z) { size = z; pics.clear(); } const n = step ? 1 + Math.round(step % TAU / TAU * STEPS) % STEPS : 0, k = n + STEPS * 2 * (sp * 2 + (spy ? 1 : 0)); let c = pics.get(k);
    if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(64 * z); c.height = Math.ceil(80 * z); const old = g; g = c.getContext('2d'); g.scale(z, z); g.translate(32, 68); animal(sp, n && ((n - 1) / STEPS * TAU || TAU), spy); g = old; pics.set(k, c); }
    g.drawImage(c, -32, -68, c.width / z, c.height / z);
  }
  /* v: { w, me, time, fx, aim, camera:{x,y} } me が null なら見るだけ */
  function draw(cv, v) {
    const r = Quality.dpr(), W = Math.round(cv.clientWidth * r), H = Math.round(cv.clientHeight * r); if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g = cv.getContext('2d'); const z = Math.max(Math.sqrt(W * H / (v.area || 300000)), Math.max(W, H) / (Z + M * 2 - 20)), w = v.w; if (!land || Math.abs(scale - Math.min(z, 2.4)) > .01) ground(Math.min(z, 2.4));
    const half = [W / z / 2, H / z / 2], lim = (c, h) => Math.max(h - M + 6, Math.min(Z + M - 6 - h, c)), cx = lim(v.camera.x, half[0]), cy = lim(v.camera.y, half[1]);
    g.setTransform(z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z); g.drawImage(land, -M, -M, Z + M * 2, Z + M * 2);
    const c = Spy.SPOTS[4], fl = Math.sin(v.time * 9) * 2; tri('#ff7a2f', [c.x - 9, c.y], [c.x + 9, c.y], [c.x + fl, c.y - 26]); tri('#ffd84a', [c.x - 5, c.y], [c.x + 5, c.y], [c.x - fl * .6, c.y - 15]);
    const me = v.me == null ? null : w.p[v.me], my = me && w.a[me.a], s = me && me.ms && Spy.SPOTS[me.ms.s];
    if (s) { g.setLineDash([10, 8]); g.lineDashOffset = -v.time * 20; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(s.x, s.y, Spy.SPOT_R, 0, 7); g.stroke(); g.strokeStyle = '#e63950'; g.lineWidth = 4; g.stroke(); g.setLineDash([]); }
    if (my && !me.out) { g.fillStyle = '#ffffff70'; g.save(); g.translate(my.x, my.y - 4); g.rotate(my.dir); g.beginPath(); g.moveTo(18, -7); g.lineTo(34, 0); g.lineTo(18, 7); g.fill(); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(my.x, my.y, 17, 8, 0, 0, 7); g.stroke(); }
    w.a.filter(a => !a.gone && Math.abs(a.x - cx) < half[0] + 40 && a.y > cy - half[1] - 20 && a.y < cy + half[1] + 80).sort((a, b) => a.y - b.y).forEach(a => {
      const bare = a.who >= 0 && Spy.bare(w, a.who); g.save(); g.translate(a.x, a.y); if (Math.cos(a.dir) > 0) g.scale(-1, 1); stamp(a.sp, a.mv ? v.time * 11 + a.id : 0, bare, z); g.restore();
      if (bare) mark('スパイ！', a.x, a.y - 60 - Math.abs(Math.sin(v.time * 6)) * 4, '#e63950');
    });
    if (v.aim) { const a = v.aim; g.strokeStyle = '#e63950'; g.lineWidth = 2.5; g.beginPath(); g.arc(a.x, a.y - 16, 25, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; line('#e63950', 2.5, [a.x + Math.cos(q) * 19, a.y - 16 + Math.sin(q) * 19], [a.x + Math.cos(q) * 30, a.y - 16 + Math.sin(q) * 30]); } }
    w.shots.forEach(b => { line('#fff', 7, [b.x, b.y - 12], [b.x - b.dx * 16, b.y - 12 - b.dy * 16]); line('#ff9d2e', 4, [b.x, b.y - 12], [b.x - b.dx * 16, b.y - 12 - b.dy * 16]); });
    if (my && !me.out && me.ms && me.ms.hold > 0) { g.strokeStyle = '#ffffffc0'; g.lineWidth = 8; g.beginPath(); g.arc(my.x, my.y - 18, 31, 0, 7); g.stroke(); g.strokeStyle = '#1f9d63'; g.lineWidth = 6; g.beginPath(); g.arc(my.x, my.y - 18, 31, -1.57, -1.57 + 6.283 * me.ms.hold / Spy.HOLD); g.stroke(); }
    (v.fx || []).forEach(e => {
      const p = v.time - e.at; if (e.t === 'shot') { g.globalAlpha = Math.max(0, 1 - p * 1.6); for (let i = 0; i < 6; i++) o(i % 2 ? '#fff' : '#ffd84a', e.x + Math.cos(i) * p * 40, e.y - 14 + Math.sin(i) * p * 30, 6 - p * 4 > 0 ? 6 - p * 4 : 0); }
      else { g.globalAlpha = Math.max(0, 1 - p / 1.6); for (let i = 0; i < 8; i++) o('#fff', e.x + Math.cos(i * .8) * (8 + p * 26), e.y - 14 + Math.sin(i * .8) * (6 + p * 18), Math.max(0, 12 - p * 7)); mark(e.t === 'kill' ? 'スパイだった！' : '本物だった…', e.x, e.y - 44 - p * 14, e.t === 'kill' ? '#e63950' : INK, 15); }
      g.globalAlpha = 1;
    });
    // ここから画面のふち：目的地と銃声の方向
    g.setTransform(r, 0, 0, r, 0, 0); const w2 = W / r / 2, h2 = H / r / 2;
    const edge = (x, y, top, bot) => { const dx = (x - cx) * z / r, dy = (y - cy) * z / r, a = w2 - 34, t = h2 - top, b = h2 - bot, k = Math.min(1, a / Math.abs(dx || 1), (dy < 0 ? t : b) / Math.abs(dy || 1)); return { x: w2 + dx * k, y: h2 + dy * k, off: k < 1, dir: Math.atan2(dy, dx) }; };
    if (s) { const e = edge(s.x, s.y, 170, 200); if (e.off) { o('#fff', e.x, e.y, 25); o('#e63950', e.x, e.y, 22); g.save(); g.translate(e.x, e.y); g.rotate(e.dir); tri('#fff', [28, 0], [17, -8], [17, 8]); tri('#e63950', [33, 0], [22, -8], [22, 8]); g.restore(); g.fillStyle = '#fff'; g.font = '400 12px "Yusei Magic",sans-serif'; g.textAlign = 'center'; g.fillText(s.name, e.x, e.y + 4); } }
    (v.fx || []).forEach(e => { const p = v.time - e.at; if (e.t !== 'shot' || p > 1.4 || e.by === v.me) return; const q = edge(e.x, e.y, 20, 20); if (q.off) { g.globalAlpha = 1 - p / 1.4; o('#fff', q.x, q.y, 24); g.globalAlpha = 1; mark('バン！', q.x, q.y + 5, '#e06a00', 16); } });
  }
  function face(cv, sp, out) { cv.width = 84; cv.height = 84; const old = g; g = cv.getContext('2d'); g.scale(2.1, 2.1); g.translate(20, 38.5); g.scale(.7, .7); if (out) g.globalAlpha = .3; animal(sp, 0, !out); g.globalAlpha = 1; g = old; }
  window.Forest = { draw, face, animal: (ctx, sp, st, spy) => { g = ctx; animal(sp, st, spy); } };
})();
// 一覧の札
(function () {
  const g = document.getElementById('pvSpy').getContext('2d'); g.fillStyle = '#a9d977'; g.fillRect(0, 0, 560, 300); g.fillStyle = '#4f9a62'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(i * 70, 20, 52, 62, 0, 0, 7); g.fill(); }
  [[0, 90, 190], [1, 190, 165], [3, 385, 165], [2, 480, 195], [1, 60, 285], [3, 170, 290], [2, 290, 262, 1], [0, 400, 288], [1, 510, 295]].forEach(([sp, x, y, spy]) => { g.save(); g.translate(x, y); g.scale(spy ? 3.6 : 2.3, spy ? 3.6 : 2.3); Forest.animal(g, sp, 0, !!spy); g.restore(); });
})();

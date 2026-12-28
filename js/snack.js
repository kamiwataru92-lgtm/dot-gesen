// 爆弾チップスの絵。木のテーブルに置いた皿を、真上から見る。五目並べの石と同じく、左上から光を当てる。400×400 の中に描く
(function () {
  const INK = '#2a1409', COLORS = ['#e2513f', '#3d8fd6', '#eab52c', '#4fae5b'], TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = k => k * k * (3 - 2 * k);
  // 内側に3枚、外側に9枚。丸い皿にいちばん大きく並ぶ置き方
  const SPOTS = [...[20, 140, 260].map(a => [a, 51]), ...Array.from({ length: 9 }, (_, i) => [i * 40, 134])].map(([a, d]) => [200 + Math.cos(a * Math.PI / 180) * d, 200 + Math.sin(a * Math.PI / 180) * d]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const HALF = 48, PX = 176;      // チップス1枚の絵の大きさ（400 の中での半分の幅と、実際の画素）
  const canvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };

  // ---- チップス：反り・気泡・焼き色を1点ずつ計算する ----
  const grid = (x, y, s) => rand(x * 1.37 + y * 57.31 + s * 13.7), noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = ease(x - a), v = ease(y - b); return (grid(a, b, s) * (1 - u) + grid(a + 1, b, s) * u) * (1 - v) + (grid(a, b + 1, s) * (1 - u) + grid(a + 1, b + 1, s) * u) * v; };
  const chips = [];
  function chip(i) {
    if (chips[i]) return chips[i]; const cv = canvas(PX), g = cv.getContext('2d'), im = g.createImageData(PX, PX), D = im.data, a = rand(i + 5) * TAU, ca = Math.cos(a), sa = Math.sin(a), p = [1, 2, 3].map(k => rand(i * 7 + k) * TAU);
    const H = (x, y) => { const X = x * ca + y * sa, Y = y * ca - x * sa; return .3 * (X * X - Y * Y * .8) + .045 * noise(x * 3.2 + 9, y * 3.2 + 9, i) + .014 * noise(x * 11 + 20, y * 11 + 20, i + 3); };
    for (let py = 0; py < PX; py++) for (let px = 0; px < PX; px++) {
      const x = (px + .5) / PX * 2 - 1, y = (py + .5) / PX * 2 - 1, r = Math.hypot(x, y); if (r > .98) continue; const t = Math.atan2(y, x), R = .87 + .045 * Math.sin(2 * t + p[0]) + .025 * Math.sin(3 * t + p[1]) + .012 * Math.sin(7 * t + p[2]), d = r / R, A = clamp((1 - d) * PX * .42); if (!A) continue;
      const e = .012, h = H(x, y), nx = -(H(x + e, y) - h) / e, ny = -(H(x, y + e) - h) / e, l = Math.hypot(nx, ny, 1), lit = (nx * -.5 + ny * -.62 + .62) / l, gloss = Math.pow(clamp((nx * -.3 + ny * -.38 + .87) / l), 26);
      const toast = clamp((d - .8) * 4.2) * (.55 + .7 * noise(x * 5 + 40, y * 5 + 40, i)) + clamp((noise(x * 4 + 70, y * 4 + 70, i) - .74) * 3) * .7, sh = clamp(.42 + lit * .82, .3, 1.2), o = (py * PX + px) * 4;
      [[252, 186], [212, 116], [104, 38]].forEach(([c, b], k) => { D[o + k] = clamp((c + (b - c) * clamp(toast)) * sh + gloss * [70, 66, 48][k], 0, 255); }); D[o + 3] = A * 255;
    }
    g.putImageData(im, 0, 0); g.scale(PX / 2, PX / 2); g.translate(1, 1);
    for (let k = 0; k < 16; k++) { const q = rand(i * 31 + k) * TAU, d = Math.sqrt(rand(i * 17 + k)) * .7, x = Math.cos(q) * d, y = Math.sin(q) * d; g.fillStyle = '#7a430d70'; g.beginPath(); g.arc(x + .008, y + .012, .017, 0, TAU); g.fill(); g.fillStyle = k % 4 ? '#fff6dc' : '#a8431c'; g.beginPath(); g.arc(x, y, .014, 0, TAU); g.fill(); }      // 塩と粉
    return (chips[i] = cv);
  }

  // ---- 木のテーブルと皿（大きさと持ち主が変わったときだけ描く） ----
  let table = null, key = '';
  function back(w, h, z, color) {
    const k = [w, h, color].join(); if (k === key) return table; key = k; table = document.createElement('canvas'); table.width = w; table.height = h; const g = table.getContext('2d');
    g.fillStyle = '#6d4022'; g.fillRect(0, 0, w, h); const n = Math.max(w, h);
    for (let i = 0; i < 90; i++) { const y = (i * 73 % 100) / 100 * n + i, a = n * .014 * (1 + i % 3); g.strokeStyle = i % 4 ? '#4a271240' : '#94603850'; g.lineWidth = n * (.0015 + i % 5 * .0014); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(n * .3, y + a, n * .7, y - a, n, y + a * .6); g.stroke(); }
    for (const y of [.25, .5, .75]) { g.fillStyle = '#2f160a'; g.fillRect(0, h * y, w, Math.max(1, n * .004)); g.fillStyle = '#a1714455'; g.fillRect(0, h * y + n * .004, w, Math.max(1, n * .002)); }
    g.translate((w - 400 * z) / 2, (h - 400 * z) / 2); g.scale(z, z); const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(200, 200, r, 0, TAU); g.fill(); };
    const s = g.createRadialGradient(207, 213, 165, 207, 213, 205); s.addColorStop(0, '#1a0a02c0'); s.addColorStop(1, '#1a0a0200'); g.fillStyle = s; g.fillRect(-200, -200, 800, 800);
    let f = g.createLinearGradient(70, 50, 330, 350); f.addColorStop(0, '#ffffff'); f.addColorStop(.55, '#f1ece2'); f.addColorStop(1, '#c4baa8'); disc(192, f); g.strokeStyle = '#a89c88'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = color; g.lineWidth = 5; g.beginPath(); g.arc(200, 200, 185, 0, TAU); g.stroke();
    f = g.createLinearGradient(80, 60, 320, 340); f.addColorStop(0, '#d3cabb'); f.addColorStop(.3, '#f0ebe1'); f.addColorStop(1, '#ffffff'); disc(178, f); f = g.createRadialGradient(170, 160, 20, 200, 200, 172); f.addColorStop(0, '#fffefb'); f.addColorStop(1, '#ebe4d8'); disc(171, f); return table;
  }

  let g;
  const blob = (x, y, r, i) => { g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU, d = r * (1 + .13 * Math.sin(3 * a + i) + .1 * Math.sin(5 * a + i * 2)); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); };
  // つやのあるデスソース。碁石と同じ光の当て方
  function sauce(x, y, r, i = 0) {
    g.fillStyle = '#4a0a0055'; blob(x + r * .08, y + r * .16, r, i); g.fill(); const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.2); f.addColorStop(0, '#ff7a5c'); f.addColorStop(.35, '#dc1f14'); f.addColorStop(1, '#7d0806'); g.fillStyle = f; blob(x, y, r, i); g.fill(); g.strokeStyle = '#650503'; g.lineWidth = Math.max(.6, r * .05); g.stroke();
    g.fillStyle = '#ffe9e0d8'; g.beginPath(); g.ellipse(x - r * .38, y - r * .42, r * .2, r * .11, -.7, 0, TAU); g.fill();
  }
  function stain(x, y, i) { g.globalAlpha = .85; for (let k = 0; k < 5; k++) { const a = rand(i * 3 + k) * TAU, d = k ? 13 + rand(i + k) * 15 : 0; sauce(x + Math.cos(a) * d, y + Math.sin(a) * d, k ? 2.5 + rand(i * 5 + k) * 3 : 11, i + k); } g.globalAlpha = 1; }
  function crumbs(x, y, i, n = 9, far = 30) { for (let k = 0; k < n; k++) { const a = rand(i * 11 + k) * TAU, d = rand(i * 7 + k) * far, r = 1.2 + rand(i + k * 3) * 2.2, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; g.fillStyle = '#6b451c50'; g.beginPath(); g.arc(X + .7, Y + 1.2, r, 0, TAU); g.fill(); g.fillStyle = k % 3 ? '#e6ac45' : '#b9742a'; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); } }
  function shadow(x, y, s, up) { g.fillStyle = `rgba(58,31,5,${.32 - up * .12})`; g.beginPath(); g.ellipse(x + 4 + up * 16, y + 7 + up * 30, 40 * s, 39 * s, 0, 0, TAU); g.fill(); }
  const word = (s, x, y, px, c) => { g.font = `400 ${px}px "RocknRoll One","Hiragino Maru Gothic ProN",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = px * .26; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };

  // ---- 食べているチップス：持ち上げて、3口かじり、裏返して結果を見せる ----
  const LIFT = .45, BITES = [.75, 1.1, 1.45], part = canvas(PX);
  function eating(e, end) {
    const n = BITES.filter(b => e.t >= b).length, p = part.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, PX, PX); p.drawImage(chip(e.c), 0, 0);
    p.globalCompositeOperation = 'destination-out'; [[.98, .2], [.62, .06], [.86, .52]].slice(0, n).forEach(([x, y]) => { for (let k = 0; k < 5; k++) { const a = -1.1 + k * .55; p.beginPath(); p.arc(PX * (x + .1 - Math.cos(a) * .2), PX * (y + Math.sin(a) * .24), PX * .1, 0, TAU); p.fill(); } p.beginPath(); p.arc(PX * (x + .1), PX * y, PX * .24, 0, TAU); p.fill(); });
    const [x0, y0] = SPOTS[e.c], k = ease(clamp(e.t / LIFT)), after = Math.max(0, e.t - end), last = BITES[n - 1], jolt = last && e.t - last < .12 && !still.matches ? Math.sin((e.t - last) * 90) * 5 : 0, x = x0 + (200 - x0) * k + jolt, y = y0 + (e.done ? 150 : 200) * k - y0 * k, s = 1 + k * 1.25, turn = e.done && !still.matches ? Math.max(.06, Math.abs(Math.cos(Math.PI * clamp(after / .22)))) : 1;
    shadow(x, y, s * .9, k); BITES.forEach((b, i) => { const q = e.t - b; if (q > 0 && q < .8) { g.globalAlpha = 1 - q / .8; crumbs(x + 40, y + 20 + q * q * 160, i + e.c, 12, 30 + q * 130); g.globalAlpha = 1; } });
    g.save(); g.translate(x, y); g.scale(s * turn, s); g.rotate(-.1 * k); g.drawImage(part, -HALF, -HALF, HALF * 2, HALF * 2); if (e.done === 'hot' && after > .11) { sauce(-12, 9, 17, e.c); sauce(-27, -8, 5, 2); sauce(8, 27, 4, 3); } g.restore();
  }
  // 炎：やわらかい光の粒を重ねる
  const puff = canvas(64); { const p = puff.getContext('2d'), f = p.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,190,80,.95)'); f.addColorStop(.3, 'rgba(255,96,16,.6)'); f.addColorStop(.7, 'rgba(190,20,0,.18)'); f.addColorStop(1, 'rgba(120,0,0,0)'); p.fillStyle = f; p.fillRect(0, 0, 64, 64); }
  function flames(t, k) { g.globalCompositeOperation = 'lighter'; const o = still.matches ? 3 : t; for (let i = 0; i < 90; i++) { const q = (o * (.7 + rand(i) * .6) + rand(i * 3)) % 1, x = -20 + rand(i * 7) * 440 + Math.sin(o * 4 + i) * 9 * q, y = 415 - q * (90 + rand(i * 5) * 90) * k, r = (46 - q * 34) * (.6 + rand(i * 2) * .6); g.globalAlpha = k * (1 - q) * .75; g.drawImage(puff, x - r, y - r * 1.5, r * 2, r * 3); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // 立体の部品は大きいので、このゲームを開いてから読み込む。使えない端末では、このファイルの絵のまま遊べる
  let solid = null, asked = false;
  // 動きが重い端末では画質を下げ、それでも重ければ平らな絵に戻す
  const FINE = [1, .7, .45]; let level = 0, prev = 0, gaps = [];
  function pace(moving) {
    const t = performance.now(), d = t - prev; prev = moving ? t : 0; if (!moving || d > 3000) return; gaps.push(d); if (gaps.length < 7) return;
    const mid = gaps.sort((a, b) => a - b)[3]; gaps = []; if (mid > 300 || (mid > 90 && level === FINE.length - 1)) { solid = null; console.info('3D: 重いので平らな絵にします'); } else if (mid > 45 && level < FINE.length - 1) level++;
  }
  function load() { if (asked) return; asked = true; const s = document.createElement('script'); s.src = 'js/vendor/three.min.js?v=188'; s.onload = () => { try { solid = Snack3D({ SPOTS, rand, noise, ease, clamp, BITES, LIFT, still }); } catch (e) { console.warn('3D', e); } }; document.head.append(s); }

  // v: { plate, marks: 見えているデスソース, aim, sel: 塗る場所, eat: { c, t: 経った秒, done: null / 'hot' / 'safe' }, end: 結果が出る秒, text, color, time }
  function draw(cv, v) {
    const r = Math.min(devicePixelRatio || 1, 3), w = v.fixed ? cv.width : Math.round(cv.clientWidth * r), h = v.fixed ? cv.height : Math.round(cv.clientHeight * r); if (!w || !h) return; if (!v.fixed && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
    g = cv.getContext('2d'); const z = Math.min(w, h) / 400, t = v.time, e = v.eat, after = e && e.done ? e.t - v.end : 0, hot = e && e.done === 'hot', q = hot && !still.matches ? Math.max(0, 1 - after * 1.4) * 7 * z : 0, dx = Math.sin(t * 80) * q, dy = Math.cos(t * 67) * q;
    if (!v.fixed) load(); if (solid && !v.fixed) pace(!!e); const u = FINE[level] * Math.min(1, 2 / r), pic = solid && solid(Math.round(w * u), Math.round(h * u), v);
    if (pic) { g.setTransform(1, 0, 0, 1, 0, 0); const m = q ? 1.04 : 1; g.drawImage(pic, dx - w * (m - 1) / 2, dy - h * (m - 1) / 2, w * m, h * m); g.setTransform(z, 0, 0, z, (w - 400 * z) / 2, (h - 400 * z) / 2); if (hot) flames(t, clamp(after * 4)); }
    else flat(w, h, z, v, dx, dy, q, hot, after);
    if (v.text) { const k = clamp(after * 6), s = still.matches ? 1 : 1.6 - k * .6; word(v.text, 200, 332, 60 * s, hot ? '#ffe14a' : '#b9f29a'); }
  }
  function flat(w, h, z, v, dx, dy, q, hot, after) {
    const e = v.eat, t = v.time; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back(w, h, z, v.color), dx, dy); if (q) { const m = 8 * z; g.drawImage(table, 0, 0, w, 2, 0, 0, w, m); g.drawImage(table, 0, h - 2, w, 2, 0, h - m, w, m); g.drawImage(table, dx, dy); }
    g.setTransform(z, 0, 0, z, (w - 400 * z) / 2 + dx, (h - 400 * z) / 2 + dy);
    SPOTS.forEach(([x, y], c) => {
      const now = e && e.c === c; if (now) return; if (v.plate[c]) return v.plate[c] === 2 ? stain(x, y, c) : crumbs(x, y, c); const sel = v.sel && v.sel.includes(c), up = v.aim === c || sel ? 1 : 0;
      shadow(x, y, 1, up * .2); if (v.aim === c) { g.strokeStyle = '#7d0806'; g.lineWidth = 7; g.beginPath(); g.arc(x, y - 3, 45, 0, TAU); g.stroke(); g.strokeStyle = '#ffe14a'; g.lineWidth = 4; g.stroke(); } const k = HALF * (1 + up * .05); g.drawImage(chip(c), x - k, y - k - up * 3, k * 2, k * 2); if (sel || (v.marks && v.marks.includes(c))) sauce(x, y - up * 3, 17, c);
    });
    if (e) { g.fillStyle = `rgba(30,12,2,${.5 * clamp(e.t / LIFT)})`; g.fillRect(-400, -400, 1200, 1200); if (hot) { g.fillStyle = `rgba(190,16,6,${.45 * clamp(after * 5)})`; g.fillRect(-400, -400, 1200, 1200); flames(t, clamp(after * 4)); } eating(e, v.end); }
  }
  const at = cv => { const r = cv.getBoundingClientRect(), z = Math.min(r.width, r.height) / 400; return { z, x: r.left + r.width / 2 - 200 * z, y: r.top + r.height / 2 - 200 * z }; };
  function pick(cv, x, y) { const o = at(cv), d = SPOTS.map(([a, b]) => Math.hypot((x - o.x) / o.z - a, (y - o.y) / o.z - b)), m = Math.min(...d); return m < 50 ? d.indexOf(m) : null; }
  const spot = (cv, c) => { const o = at(cv); return [o.x + SPOTS[c][0] * o.z, o.y + SPOTS[c][1] * o.z]; };
  // 矢印キー：その向きでいちばん近い1枚。なければ反対の端へ回る
  function step(c, dx, dy, ok) {
    const l = SPOTS.map((_, i) => i).filter(i => i !== c && ok(i)); if (c == null || !l.length) return c == null && l.length ? l[0] : c; const [x, y] = SPOTS[c], f = i => (SPOTS[i][0] - x) * dx + (SPOTS[i][1] - y) * dy, s = i => Math.abs((SPOTS[i][0] - x) * dy) + Math.abs((SPOTS[i][1] - y) * dx), fw = l.filter(i => f(i) > 8);
    return fw.length ? fw.reduce((a, b) => f(a) + s(a) * 2 <= f(b) + s(b) * 2 ? a : b) : l.reduce((a, b) => f(a) + s(a) * 2 <= f(b) + s(b) * 2 ? a : b);
  }
  window.Snack = { draw, pick, spot, step, COLORS, BITES };
  const pv = document.getElementById('pvChips'); if (pv) { const i = new Image(); i.onload = () => pv.getContext('2d').drawImage(i, 0, 0, pv.width, pv.height); i.src = 'icons/pv-chips.jpg?v=22'; }
})();

// 入口（ネオンの画面）。画面のふちを、ひよこがドットを食べながら走り、ねこが追いかける
(function () {
  const PAL = { k: '#000', y: '#ffe14a', o: '#ff8a2a', w: '#fff', p: '#ff8ba6', c: '#ff9d3c' };
  const SPR = [[
    '....kkkkkk....', '...kyyyyyyk...', '..kyyyyyyyyk..', '..kykyyyykyk..', '..kyyyooyyyk..', '..kpyyooyypk..',
    '.kkyyyyyyyykk.', 'kyykyyyyyykyyk', '.kkyyyyyyyykk.', '..kyyyyyyyyk..', '...kkkkkkkk...', '....oo..oo....'
  ], [
    '.kk........kk.', '.kwk......kwk.', '.kwwkkkkkkwwk.', '.kccwwwwwwcwk.', '.kccwwwwwwwwk.', '.kcwkwwwwkwwk.',
    '.kwwkwwwwkwwk.', '.kwpwwppwwpwk.', '.kwwwwwwwwwwk.', '..kwwwwwwccwkk', '..kwwwwwwccwkk', '..kkkkkkkkkkk.'
  ]].map(rows => { const c = document.createElement('canvas'); c.width = 14; c.height = 12; const g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } })); return c; });
  const IN = 8, WIDE = 34;       // ふちからの距離と、通路の幅
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let wall, size = '';
  function walls(w, h, r) {
    wall = document.createElement('canvas'); wall.width = w * r; wall.height = h * r; const g = wall.getContext('2d'); g.scale(r, r);
    for (const [d, rad] of [[IN, 16], [IN + WIDE, 10]]) for (const [col, lw, bl] of [['#2b4dff', 4, 16], ['#5f7bff', 2.5, 6], ['#dfe6ff', 1, 0]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.shadowColor = '#2b4dff'; g.shadowBlur = bl * r; g.beginPath(); g.roundRect(d, d, w - d * 2, h - d * 2, rad); g.stroke();
    }
  }
  function draw(cv, t) {
    const r = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight, key = [w, h, r].join();
    if (key !== size) { size = key; cv.width = w * r; cv.height = h * r; walls(w, h, r); }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(wall, 0, 0); g.scale(r, r); g.imageSmoothingEnabled = false;
    const m = IN + WIDE / 2, a = w - m * 2, b = h - m * 2, L = 2 * (a + b);
    const at = d => { d = (d % L + L) % L; return d < a ? [m + d, m] : d < a + b ? [m + a, m + d - a] : d < 2 * a + b ? [m + a - (d - a - b), m + b] : [m, m + b - (d - 2 * a - b)]; };
    const run = still.matches ? a * .7 : t * 95, n = Math.floor(L / 24);
    for (let i = 0; i < n; i++) {
      const d = i * L / n, ahead = ((d - run) % L + L) % L; if (ahead > L - 190) continue;      // 食べたあとは、しばらく消える
      const [x, y] = at(d), big = i % 12 === 6, s = big ? (Math.sin(t * 6) > -.3 ? 9 : 5) : 4; g.fillStyle = big ? '#ff3d9a' : '#ffd9b8'; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    }
    [[0, 0], [1, 72]].forEach(([k, gap]) => { const [x, y] = at(run - gap); g.drawImage(SPR[k], Math.round(x - 14), Math.round(y - 12 - (Math.floor(t * 8 + k) % 2) * 2), 28, 24); });
  }
  const P = [[56, 112], [84, 116], [112, 114], [140, 117], [165, 112], [70, 90], [98, 92], [126, 91], [153, 90], [84, 67], [112, 68], [140, 66], [104, 44]], CC = ['#ff3d9a', '#2ee6ff', '#ffe14a', '#7dff6b', '#ff8a2a'];
  document.getElementById('caps').innerHTML = P.map(([x, y], i) => `<g stroke="${CC[i * 3 % 5]}" transform="rotate(${i * 47} ${x} ${y})"><circle cx="${x}" cy="${y}" r="11" fill="#000"/><path d="M${x - 11} ${y}h22"/></g>`).join('');
  window.Hub = { draw };
})();

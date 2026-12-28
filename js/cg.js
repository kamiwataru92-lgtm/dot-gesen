// 立体（CG）を描くための土台。three.js を必要になってから読み込み、描く道具を1つだけ作って、どのゲームでも使い回す
// 使えない・重い端末では null を返すので、呼んだ側はいつもの平らな絵を描く
(function () {
  const rand = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = k => k * k * (3 - 2 * k), still = matchMedia('(prefers-reduced-motion: reduce)');
  const grid = (x, y, s) => rand(x * 1.37 + y * 57.31 + s * 13.7), noise = (x, y, s = 0) => { const a = Math.floor(x), b = Math.floor(y), u = ease(x - a), v = ease(y - b); return (grid(a, b, s) * (1 - u) + grid(a + 1, b, s) * u) * (1 - v) + (grid(a, b + 1, s) * (1 - u) + grid(a + 1, b + 1, s) * u) * v; };
  const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // 画質の設定。auto: 立体で描き、重ければ自動で下げる / high: いつも一番きれい / light: 平らな絵・粗めの解像度・1秒30コマ（three.js も読み込まない）
  const MODES = ['auto', 'high', 'light']; let mode = 'auto'; try { const m = localStorage.getItem('dg-cg'); if (MODES.includes(m)) mode = m; } catch { /* 保存できない端末では、いつも自動 */ }
  let asked = false, H = null, lost = false;
  function load() { if (asked) return; asked = true; const s = document.createElement('script'); s.src = 'js/vendor/three.min.js?v=188b'; s.onload = () => { try { H = setup(); } catch (e) { console.warn('3D', e); } }; document.head.append(s); }
  function setup() {
    const T = THREE, R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setClearColor(0, 0);
    R.domElement.addEventListener('webglcontextlost', () => { lost = true; }); const pm = new T.PMREMGenerator(R), env = pm.fromScene(new T.RoomEnvironment(), .04).texture; pm.dispose(); let W = 0, Hh = 0;
    const paint = (w, f, o = {}) => { const c = canvas(w, o.h || w); f(c.getContext('2d'), c.width, c.height); const t = new T.CanvasTexture(c); if (!o.raw) t.colorSpace = T.SRGBColorSpace; if (o.wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
    // 木の板。base: 板ごとの色
    const planks = (g, n, base, dark, light) => { const N = base.length; for (let b = 0; b < N; b++) { const y0 = b * n / N, h = n / N; g.save(); g.beginPath(); g.rect(0, y0, n, h); g.clip(); g.fillStyle = base[b]; g.fillRect(0, y0, n, h); const s = rand(b + 2) * n, k0 = y0 + h * (.3 + rand(b) * .4); for (let i = -40; i < 70; i++) { const y = y0 + i * h / 30; g.strokeStyle = i % 3 ? dark : light; g.globalAlpha = .1 + rand(i + b * 90) * .3; g.lineWidth = .6 + rand(i * 3 + b) * 2.6; g.beginPath(); for (let x = -10; x <= n + 10; x += 16) { const d = (x - s) / (n * .13), bump = Math.exp(-d * d) * (y > k0 ? 1 : -1) * h * .16 * Math.exp(-Math.abs(y - k0) / (h * .3)); g.lineTo(x, y + bump + noise(x / 90, i * .35 + b * 9, b) * 13); } g.stroke(); } g.globalAlpha = 1; g.restore(); g.fillStyle = '#120702'; g.fillRect(0, y0 - 2, n, 4); } };
    const mesh = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); to.add(m); return m; };
    const sun = (to, box, o = {}) => { const s = new T.DirectionalLight(o.color || '#fff0d8', o.power || 2.9); s.castShadow = true; s.shadow.mapSize.set(o.map || 2048, o.map || 2048); Object.assign(s.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: .1, far: o.far || 30 }); s.shadow.radius = o.soft || 4; s.shadow.bias = -.0006; s.shadow.normalBias = o.nb || .012; to.add(s, s.target); return s; };
    // z = 0 の面の、決めた四角がちょうど画面に入るカメラ。目の位置をずらしても、その面はゆがまない
    const shift = (cam, x, y, D, l, r, t, b) => { cam.position.set(x, y, D); cam.rotation.set(0, 0, 0); const n = D * .05, k = n / D; cam.near = n; cam.projectionMatrix.makePerspective((l - x) * k, (r - x) * k, (t - y) * k, (b - y) * k, n, D * 4); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
    const render = (w, h, scene, cam) => { if (w !== W || h !== Hh) { R.setSize(w, h, false); W = w; Hh = h; } R.render(scene, cam); return R.domElement; };
    return { T, env, paint, planks, mesh, sun, shift, render };
  }
  // 動きが重い端末では画質を下げ、それでも重ければやめる
  const FINE = [1, .7, .45];
  /* make(H) は { render(w, h, v), key(v) } を返す。key が前と同じなら描き直さない（null なら毎回描く） */
  function view(make) {
    let f = null, was = mode, dead = false, level = 0, prev = 0, gaps = [], last = '', copy = null;
    const pace = moving => { if (mode === 'high') return; const t = performance.now(), d = t - prev; prev = moving ? t : 0; if (!moving || d > 3000) return; gaps.push(d); if (gaps.length < 7) return; const mid = gaps.sort((a, b) => a - b)[3]; gaps = []; if (mid > 300 || (mid > 90 && level === FINE.length - 1)) { dead = true; console.info('3D: 重いので平らな絵にします'); } else if (mid > 45 && level < FINE.length - 1) level++; };
    return (cw, ch, dpr, v) => {
      if (was !== mode) { was = mode; dead = false; level = 0; gaps = []; prev = 0; last = ''; } if (mode === 'light') return null; load(); if (!H || lost || dead) return null; if (!f) try { f = make(H); } catch (e) { console.warn('3D', e); dead = true; return null; }
      const u = FINE[level] * Math.min(1, 2 / dpr), w = Math.max(1, Math.round(cw * u)), h = Math.max(1, Math.round(ch * u)), k = f.key ? f.key(v) : null, id = k == null ? '' : [w, h, k].join(); if (id && id === last) { pace(false); return copy; }
      pace(true); if (dead) return null; const c = f.render(w, h, v); last = id; if (!id) return c; copy = copy || canvas(1); if (copy.width !== w || copy.height !== h) { copy.width = w; copy.height = h; } const g = copy.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(c, 0, 0); return copy;
    };
  }
  // 炎や煙に使う、やわらかい光の粒
  const puff = (...stops) => { const c = canvas(64), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([k, s]) => f.addColorStop(k, s)); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return c; };
  const fire = puff([0, 'rgba(255,190,80,.95)'], [.3, 'rgba(255,96,16,.6)'], [.7, 'rgba(190,20,0,.18)'], [1, 'rgba(120,0,0,0)']), smoke = puff([0, 'rgba(60,54,50,.7)'], [.5, 'rgba(60,54,50,.35)'], [1, 'rgba(60,54,50,0)']);
  const picture = (id, src) => { const p = document.getElementById(id); if (!p) return; const i = new Image(); i.onload = () => { p.width = i.width; p.height = i.height; p.getContext('2d').drawImage(i, 0, 0); }; i.src = src; };
  window.CG = {
    get mode() { return mode; }, set mode(m) { if (!MODES.includes(m)) return; mode = m; try { localStorage.setItem('dg-cg', m); } catch { /* この場だけの設定になる */ } },
    // 画面1点を何画素で描くか。max: そのゲームでの上限
    dpr: max => Math.min(mode === 'light' ? 1.3 : max, devicePixelRatio || 1),
    rand, clamp, ease, noise, canvas, still, view, fire, smoke, picture, get ready() { return !!H && !lost; }, get tools() { return lost ? null : H; } };
})();

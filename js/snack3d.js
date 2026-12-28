// 爆弾チップスの立体（three.js）。上から見下ろした皿を、光の反射と影つきで描く。1 = 画面の 100（全体が 4×4）
window.Snack3D = function (K) {
  const T = THREE, { SPOTS, rand, noise, ease, clamp, BITES, LIFT, FIT } = K, TAU = Math.PI * 2, at = c => [SPOTS[c][0] / 100 - 2, 2 - SPOTS[c][1] / 100];
  const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  let lost = false; R.domElement.addEventListener('webglcontextlost', () => { lost = true; });
  const scene = new T.Scene(), DIST = 11, cam = new T.PerspectiveCamera(Math.atan(2 / DIST) * 360 / Math.PI, 1, .5, 40); cam.position.set(0, 0, DIST);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .3; pm.dispose();
  const sun = new T.DirectionalLight('#fff0d8', 2.9); sun.position.set(-4.2, 4.6, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 18 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; scene.add(sun);
  const glow = new T.PointLight('#ff4a10', 0, 12); glow.position.set(0, -2, 2.5); scene.add(glow);
  const mesh = (geo, mat, o = {}) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (o.to) o.to.add(m); else scene.add(m); return m; }, paint = (n, f, srgb = true) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---- 木のテーブル ----
  const planks = (g, n, base, dark, light) => { for (let b = 0; b < 5; b++) { const y0 = b * n / 5, h = n / 5; g.save(); g.beginPath(); g.rect(0, y0, n, h); g.clip(); g.fillStyle = base[b]; g.fillRect(0, y0, n, h); const s = rand(b + 2) * n, k0 = y0 + h * (.3 + rand(b) * .4); for (let i = -40; i < 70; i++) { const y = y0 + i * h / 30; g.strokeStyle = i % 3 ? dark : light; g.globalAlpha = .1 + rand(i + b * 90) * .3; g.lineWidth = .6 + rand(i * 3 + b) * 2.6; g.beginPath(); for (let x = -10; x <= n + 10; x += 16) { const d = (x - s) / (n * .13), bump = Math.exp(-d * d) * (y > k0 ? 1 : -1) * h * .16 * Math.exp(-Math.abs(y - k0) / (h * .3)); g.lineTo(x, y + bump + noise(x / 90, i * .35 + b * 9, b) * 13); } g.stroke(); } g.globalAlpha = 1; g.restore(); g.fillStyle = '#120702'; g.fillRect(0, y0 - 2, n, 4); } };
  const wood = paint(1024, (g, n) => planks(g, n, ['#6b3d1f', '#7a4826', '#633719', '#744323', '#6d3f20'], '#32180a', '#a06a3c')), grain = paint(512, (g, n) => planks(g, n, Array(5).fill('#a0a0a0'), '#404040', '#e0e0e0'), false);
  mesh(new T.PlaneGeometry(9, 9), new T.MeshPhysicalMaterial({ map: wood, bumpMap: grain, bumpScale: 1.4, roughness: .5, clearcoat: .15, clearcoatRoughness: .4 })).position.z = -.12;

  // ---- 皿 ----
  const lathe = (pts, n = 128) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n).rotateX(Math.PI / 2), china = new T.MeshPhysicalMaterial({ color: '#f3eee4', roughness: .28, clearcoat: 1, clearcoatRoughness: .08, side: T.DoubleSide });
  const curve = []; for (let i = 0; i <= 20; i++) { const r = i / 20 * 1.64; curve.push([r + .0001, 0]); } for (let i = 1; i <= 16; i++) { const k = i / 16; curve.push([1.64 + k * .25, .2 * k * k * (3 - 2 * k)]); } [[1.915, .2], [1.925, .18], [1.915, .155], [1.7, -.04], [1.3, -.1]].forEach(p => curve.push(p)); mesh(lathe(curve), china);
  const band = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .3, clearcoat: 1, clearcoatRoughness: .08, side: T.DoubleSide }), arc = []; for (let i = 0; i <= 8; i++) { const k = .56 + i / 8 * .2; arc.push([1.64 + k * .25, .2 * k * k * (3 - 2 * k) + .006]); } mesh(lathe(arc), band).castShadow = false;

  // ---- チップス：鞍のように反らせ、細かい気泡と焼き色をつける ----
  const RING = 30, SEG = 84;
  function crisp(i) {
    const a = rand(i + 5) * TAU, ca = Math.cos(a), sa = Math.sin(a), q = [1, 2, 3].map(k => rand(i * 7 + k) * TAU), pos = [], uv = [], ix = [], rim = t => .4 * (1 + .05 * Math.sin(2 * t + q[0]) + .028 * Math.sin(3 * t + q[1]) + .012 * Math.sin(7 * t + q[2]));
    const z = (x, y) => { const X = (x * ca + y * sa) / .4, Y = (y * ca - x * sa) / .4; return .15 * (X * X * 1.1 - Y * Y * .6) + .075 * (noise(X * 1.7 + 9, Y * 1.7 + 9, i) - .5) + .026 * (noise(X * 5 + 30, Y * 5 + 30, i) - .5); };
    for (const s of [1, -1]) for (let r = 0; r <= RING; r++) for (let k = 0; k <= SEG; k++) { const t = k / SEG * TAU, d = r / RING, m = rim(t) * d, x = Math.cos(t) * m, y = Math.sin(t) * m; pos.push(x, y, z(x, y) + s * .011 * Math.sqrt(1 - d * d * .96)); uv.push(.5 + x / .96, .5 + y / .96); }
    const n = (RING + 1) * (SEG + 1); for (let s = 0; s < 2; s++) for (let r = 0; r < RING; r++) for (let k = 0; k < SEG; k++) { const p = s * n + r * (SEG + 1) + k, u = p + SEG + 1; if (s) ix.push(p, u + 1, u, p, p + 1, u + 1); else ix.push(p, u, u + 1, p, u + 1, p + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals();
    let low = 9; for (let k = 0; k < pos.length; k += 3) low = Math.min(low, pos[k + 2]); const PX = 192, bump = document.createElement('canvas'); bump.width = bump.height = PX; const bg = bump.getContext('2d'), bi = bg.createImageData(PX, PX);
    const map = paint(PX, h => { const im = h.createImageData(PX, PX); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const X = (x + .5) / PX * 2 - 1, Y = 1 - (y + .5) / PX * 2, d = Math.hypot(X, Y) * .48 / rim(Math.atan2(Y, X)), fine = noise(X * 13 + 40, Y * 13 + 40, i), big = noise(X * 3 + 70, Y * 3 + 70, i + 4), toast = clamp(clamp((d - .82) * 4.6) * (.35 + .9 * noise(X * 4 + 20, Y * 4 + 20, i)) + clamp((big - .72) * 2.6) * .55 + (fine - .5) * .16), o = (y * PX + x) * 4;
      [[246, 158], [180, 82], [48, 14]].forEach(([c, b], k) => { im.data[o + k] = c + (b - c) * toast; }); im.data[o + 3] = 255; bi.data[o] = bi.data[o + 1] = bi.data[o + 2] = 255 * (.55 * fine + .45 * noise(X * 26 + 90, Y * 26 + 90, i)); bi.data[o + 3] = 255; } h.putImageData(im, 0, 0);
      for (let k = 0; k < 26; k++) { const t = rand(i * 31 + k) * TAU, d = Math.sqrt(rand(i * 17 + k)) * PX * .36; h.fillStyle = k % 5 ? '#fffaf0' : '#a4481f'; h.fillRect(PX / 2 + Math.cos(t) * d, PX / 2 + Math.sin(t) * d, 1.8, 1.8); } });
    bg.putImageData(bi, 0, 0); const mat = new T.MeshPhysicalMaterial({ map, bumpMap: new T.CanvasTexture(bump), bumpScale: 2.2, roughness: .5, clearcoat: .15, clearcoatRoughness: .4, emissive: '#ffb02e', emissiveMap: map, emissiveIntensity: .1, side: T.DoubleSide });
    const box = new T.Group(), m = mesh(g, mat, { to: box }); scene.add(box); const [x, y] = at(i); box.scale.setScalar(FIT); box.position.set(x, y, .012 - low * FIT); return { box, m, mat, home: box.position.clone(), top: z(0, 0) };
  }
  const chips = SPOTS.map((_, i) => crisp(i));

  // ---- デスソース・食べかす ----
  const red = new T.MeshPhysicalMaterial({ color: '#c40a06', roughness: .13, clearcoat: 1, clearcoatRoughness: .04, emissive: '#5a0000', emissiveIntensity: .35 });
  function blob(i, r, h) { const g = new T.SphereGeometry(1, 48, 24), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(y, x), f = 1 + .15 * Math.sin(3 * a + i) + .1 * Math.sin(5 * a + i * 2); p.setXYZ(k, x * r * f, y * r * f, z * h * (z > 0 ? 1 + .25 * Math.sin(x * 3 + i) : .5)); } g.computeVertexNormals(); return new T.Mesh(g, red); }
  const drip = (i, list) => { const g = new T.Group(); list.forEach(([x, y, r, h], k) => { const b = blob(i + k * 2, r, h); b.position.set(x, y, 0); b.castShadow = b.receiveShadow = true; g.add(b); }); return g; };
  const marks = chips.map((c, i) => { const g = drip(i, [[0, 0, .17, .055], [.19, -.1, .035, .025], [-.15, .16, .028, .02]]); g.position.z = c.top + .008; c.box.add(g); return g; });
  const stains = chips.map((c, i) => { const g = drip(i, [[0, 0, .13, .018], ...[1, 2, 3, 4, 5].map(k => { const a = rand(i * 3 + k) * TAU, d = .18 + rand(i + k) * .13; return [Math.cos(a) * d, Math.sin(a) * d, .018 + rand(i * 5 + k) * .03, .014]; })]); g.position.set(...at(i), .012); scene.add(g); return g; });
  const bit = new T.MeshPhysicalMaterial({ color: '#e0a03a', roughness: .6 }), dust = new T.IcosahedronGeometry(1, 0), D = new T.Object3D();
  const heap = (n, f) => { const m = new T.InstancedMesh(dust, bit, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let k = 0; k < n; k++) { f(k); D.updateMatrix(); m.setMatrixAt(k, D.matrix); } return m; };
  const crumbs = chips.map((c, i) => { const [x, y] = at(i), m = heap(13, k => { const a = rand(i * 11 + k) * TAU, d = rand(i * 7 + k) * .3, s = .012 + rand(i + k * 3) * .026; D.position.set(x + Math.cos(a) * d, y + Math.sin(a) * d, s * .4); D.rotation.set(k, k * 2, k * 3); D.scale.set(s, s * .8, s * .45); }); scene.add(m); return m; });
  const fly = heap(36, () => D.scale.setScalar(0)); scene.add(fly);
  const veil = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshBasicMaterial({ color: '#1a0903', transparent: true, depthWrite: false })); veil.position.z = 1.1; scene.add(veil);
  const halo = new T.Mesh(new T.TorusGeometry(.445, .016, 12, 72), new T.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false })); scene.add(halo);

  // ---- かじった形：アルファで切り抜く ----
  const cut = document.createElement('canvas'); cut.width = cut.height = 256; const cg = cut.getContext('2d'), mask = new T.CanvasTexture(cut); let bitten = -1;
  function bite(n) { if (n === bitten) return; bitten = n; cg.fillStyle = '#fff'; cg.fillRect(0, 0, 256, 256); cg.fillStyle = '#000'; [[.95, .24], [.63, .05], [.9, .6]].slice(0, n).forEach(([x, y]) => { cg.beginPath(); cg.arc(256 * x, 256 * y, 50, 0, TAU); cg.fill(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; cg.beginPath(); cg.arc(256 * x + Math.cos(a) * 48, 256 * y + Math.sin(a) * 48, 15, 0, TAU); cg.fill(); } }); mask.needsUpdate = true; }
  const held = drip(4, [[-.1, -.02, .15, .06], [-.25, .1, .04, .03], [-.03, -.24, .04, .03], [.06, .1, .03, .02]]), still = K.still; let had = null, last = '';

  function render(w, h, v) {
    if (lost) return null; const e = v.eat, k = e ? ease(clamp(e.t / LIFT)) : 0, after = e && e.done ? e.t - v.end : 0, hot = e && e.done === 'hot', key = e ? '' : JSON.stringify([w, h, v.plate, v.marks, v.aim, v.sel, v.color]); if (key && key === last) return R.domElement; last = key;
    const s = R.getSize(new T.Vector2()); if (s.x !== w || s.y !== h) { R.setSize(w, h, false); const a = w / h; cam.aspect = a; cam.fov = Math.atan(2 / DIST * (a < 1 ? 1 / a : 1)) * 360 / Math.PI; cam.updateProjectionMatrix(); }
    band.color.set(v.color); halo.visible = false; halo.scale.setScalar(FIT); held.removeFromParent(); if (had && (!e || had !== chips[e.c])) { had.mat.alphaMap = null; had.mat.alphaTest = 0; had.mat.needsUpdate = true; had = null; }
    chips.forEach((c, i) => {
      const now = !!e && e.c === i, sel = !!v.sel && v.sel.includes(i), up = v.aim === i || sel; c.box.visible = now || !v.plate[i]; crumbs[i].visible = !now && !!v.plate[i]; stains[i].visible = !now && v.plate[i] === 2; marks[i].visible = !now && (sel || !!(v.marks && v.marks.includes(i)));
      if (!now) { c.box.position.copy(c.home); c.box.position.z += up ? .12 : 0; c.box.rotation.set(0, 0, 0); c.box.scale.setScalar(FIT); if (v.aim === i) { halo.visible = true; halo.position.set(c.home.x, c.home.y, c.box.position.z + .1); } return; }
      c.box.scale.setScalar(FIT + (1 - FIT) * k); const n = BITES.filter(b => e.t >= b).length; bite(n); if (had !== c) { had = c; c.mat.alphaMap = mask; c.mat.alphaTest = .5; c.mat.needsUpdate = true; }
      const b = BITES[n - 1], jolt = b && e.t - b < .16 && !still.matches ? Math.sin((e.t - b) * 60) * (1 - (e.t - b) / .16) : 0, turn = e.done ? ease(clamp(after / (still.matches ? .01 : .28))) : 0, sway = still.matches ? 0 : Math.sin(e.t * 2.6);
      c.box.position.set(c.home.x * (1 - k) + jolt * .05, c.home.y * (1 - k) + turn * .42, c.home.z + k * 5.1); c.box.rotation.set((-.32 + sway * .07) * k + turn * .2, (sway * .12 - .2) * k + jolt * .15 + turn * Math.PI, -.1 * k); if (hot) { c.box.add(held); held.position.set(0, 0, c.top - .012); held.rotation.y = Math.PI; }
    });
    let any = false; for (let j = 0; j < 36; j++) { const b = Math.floor(j / 12), q = e ? e.t - BITES[b] : -1, a = rand(j * 3) * TAU; if (q > 0 && q < .7) { any = true; const s = (.012 + rand(j) * .025) * (1 - q / .7 * .4); D.position.set(.3 + Math.cos(a) * q * 1.1, .2 + Math.sin(a) * q * 1.1 - q * .3, 5.2 + q * .8 - q * q * 9); D.rotation.set(q * 9 + j, q * 7, j); D.scale.set(s, s, s * .5); } else { D.scale.setScalar(0); } D.updateMatrix(); fly.setMatrixAt(j, D.matrix); } fly.visible = any; fly.instanceMatrix.needsUpdate = true;
    veil.visible = k > 0; veil.material.opacity = .62 * k; veil.material.color.set(hot ? '#3a0200' : '#1a0903'); glow.intensity = hot ? 60 * clamp(after * 5) * (still.matches ? 1 : .8 + .2 * Math.sin(v.time * 23) * Math.sin(v.time * 37)) : 0;
    R.render(scene, cam); return R.domElement;
  }
  render(64, 64, { plate: Array(12).fill(0), color: '#fff', time: 0 }); last = ''; return render;
};

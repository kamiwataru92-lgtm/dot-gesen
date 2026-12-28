// ダンボール戦車の立体（three.js）。迷路の1マスを 1 とし、上（y）は画面の上
window.Carton3D = K => H => {
  const { T, paint, planks, mesh } = H, { rand, noise, clamp, still } = CG, { COLORS, DARK } = K, TALL = .42, D = 15;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(), sun = H.sun(scene, 9, { map: 2048, soft: 3, nb: .02 }); scene.environment = H.env; scene.environmentIntensity = .3; scene.environmentRotation.set(Math.PI / 2, 0, 0);
  // ---- 机・カッターマット ----
  const wood = paint(1024, (g, n) => planks(g, n, ['#8a5a34', '#94623a', '#83532f', '#8f5e37'], '#4a2a13', '#b98755'), { wrap: true }); wood.repeat.set(5, 5); mesh(scene, new T.PlaneGeometry(50, 50), new T.MeshPhysicalMaterial({ map: wood, roughness: .55, clearcoat: .2, clearcoatRoughness: .4 }), 8, -8, -.09);
  const cell = paint(256, (g, n) => { g.fillStyle = '#1a6f5e'; g.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? '#ffffff08' : '#0000000c'; g.fillRect(rand(i) * n, rand(i + 5000) * n, 2, 2); } g.strokeStyle = '#8fd0ba'; g.globalAlpha = .55; g.lineWidth = 2.4; g.strokeRect(0, 0, n, n); g.globalAlpha = .28; g.lineWidth = 1.6; g.beginPath(); g.moveTo(n / 2, 0); g.lineTo(n / 2, n); g.moveTo(0, n / 2); g.lineTo(n, n / 2); g.stroke(); }, { wrap: true });
  const matM = new T.MeshPhysicalMaterial({ map: cell, roughness: .95 }), rimM = new T.MeshPhysicalMaterial({ color: '#14564a', roughness: .6 }), ink = new T.MeshStandardMaterial({ color: '#a8dcc8', roughness: .7 });
  // ---- ダンボール：横は紙の面、上は切り口の波 ----
  const kraft = paint(256, (g, n) => { g.fillStyle = '#c4935a'; g.fillRect(0, 0, n, n); for (let x = 0; x < n; x += 8) { g.fillStyle = '#7a4f2414'; g.fillRect(x, 0, 3, n); } for (let i = 0; i < 1500; i++) { g.strokeStyle = i % 3 ? '#8a5c2c2c' : '#f0cb9430'; g.lineWidth = 1; const x = rand(i) * n, y = rand(i + 3000) * n, a = rand(i + 7000) * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); } }, { wrap: true });
  const wave = paint(256, (g, n, h) => { g.fillStyle = '#8c5d2e'; g.fillRect(0, 0, n, h); g.strokeStyle = '#e8bd84'; g.lineWidth = 13; g.beginPath(); for (let x = -4; x <= n + 4; x += 4) g.lineTo(x, h / 2 + Math.sin(x / n * Math.PI * 8) * h * .27); g.stroke(); g.fillStyle = '#e2b47a'; g.fillRect(0, 0, n, h * .15); g.fillRect(0, h * .85, n, h * .15); }, { h: 96, wrap: true });
  const sideM = new T.MeshStandardMaterial({ map: kraft, roughness: .86 }), topM = new T.MeshStandardMaterial({ map: wave, roughness: .8 });
  function box(list) {
    const S = { p: [], n: [], u: [], i: [] }, P = { p: [], n: [], u: [], i: [] }, quad = (o, a, n, u) => { const b = o.p.length / 3; a.forEach(q => { o.p.push(...q); o.n.push(...n); }); o.u.push(...u.flat()); o.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    list.forEach((b, k) => {
      const { x0, x1 } = b, y0 = -b.y1, y1 = -b.y0, z = TALL + k % 9 * .0016, w = x1 - x0, h = y1 - y0, r = rand(k), U = (l, t) => [[r, 0], [r + l * .9, 0], [r + l * .9, t * .9], [r, t * .9]];
      quad(S, [[x0, y0, 0], [x1, y0, 0], [x1, y0, z], [x0, y0, z]], [0, -1, 0], U(w, z)); quad(S, [[x1, y1, 0], [x0, y1, 0], [x0, y1, z], [x1, y1, z]], [0, 1, 0], U(w, z)); quad(S, [[x1, y0, 0], [x1, y1, 0], [x1, y1, z], [x1, y0, z]], [1, 0, 0], U(h, z)); quad(S, [[x0, y1, 0], [x0, y0, 0], [x0, y0, z], [x0, y1, z]], [-1, 0, 0], U(h, z));
      const a = w >= h, L = (a ? w : h) * 3; quad(P, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], a ? [[0, 0], [L, 0], [L, 1], [0, 1]] : [[0, 1], [0, 0], [L, 0], [L, 1]]);
    });
    return [S, P].map(o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(o.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(o.n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(o.u), 2)); g.setIndex(o.i); return g; });
  }
  let maze = null, room = null;
  function build(m) {
    if (maze === m) return; maze = m; if (room) { room.traverse(o => o.geometry && o.geometry.dispose()); room.removeFromParent(); } room = new T.Group(); scene.add(room); const N = m.N;
    mesh(room, new T.RoundedBoxGeometry(N + 1.7, N + 1.7, .08, 3, .035), rimM, N / 2, -N / 2, -.045); const p = new T.PlaneGeometry(N, N), u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * N, u.getY(i) * N); mesh(room, p, matM, N / 2, -N / 2, 0);
    m.yards.forEach((q, i) => { mesh(room, new T.RingGeometry(q.s * .32 - .02, q.s * .32 + .02, 56), ink, q.x, -q.y, .004); if (!i) for (const s of [[.5, .035], [.035, .5]]) mesh(room, new T.PlaneGeometry(...s), ink, q.x, -q.y, .004); }); const [s, t] = box(m.walls); mesh(room, s, sideM); mesh(room, t, topM);
  }
  // ---- おもちゃの戦車 ----
  const G = { track: new T.RoundedBoxGeometry(.54, .135, .15, 3, .055), hull: new T.RoundedBoxGeometry(.47, .29, .12, 4, .04), nose: new T.RoundedBoxGeometry(.13, .24, .06, 3, .025), vent: new T.RoundedBoxGeometry(.075, .2, .03, 2, .012), dome: new T.LatheGeometry([[0, .105], [.07, .104], [.105, .092], [.128, .06], [.138, 0]].map(p => new T.Vector2(...p)), 40).rotateX(Math.PI / 2), tube: new T.CylinderGeometry(.034, .04, .32, 20).rotateZ(Math.PI / 2), tip: new T.CylinderGeometry(.053, .053, .085, 20).rotateZ(Math.PI / 2), hole: new T.CylinderGeometry(.03, .03, .01, 16).rotateZ(Math.PI / 2), hatch: new T.CylinderGeometry(.05, .056, .03, 24).rotateX(Math.PI / 2), lamp: new T.SphereGeometry(.022, 12, 10), ball: new T.SphereGeometry(.075, 20, 14) };
  const tread = paint(128, (g, n) => { g.fillStyle = '#34333c'; g.fillRect(0, 0, n, n); for (let i = 0; i < 4; i++) { g.fillStyle = '#17161c'; g.fillRect(i * 32, 0, 12, n); g.fillStyle = '#5b5966'; g.fillRect(i * 32 + 12, 0, 3, n); } }, { wrap: true }), black = new T.MeshStandardMaterial({ color: '#0c0b10', roughness: .8 }), lampM = new T.MeshPhysicalMaterial({ color: '#fff6cf', emissive: '#ffdf7a', emissiveIntensity: .8, roughness: .2 });
  const paintOf = c => new T.MeshPhysicalMaterial({ color: c, roughness: .42, clearcoat: .45, clearcoatRoughness: .2 }), tanks = COLORS.map((c, i) => {
    const o = new T.Group(), b = new T.Group(), a = new T.Group(), gun = new T.Group(), m = paintOf(c), d = paintOf(DARK[i]), tr = tread.clone(); tr.repeat.set(2, 1); const rub = new T.MeshStandardMaterial({ map: tr, bumpMap: tr, bumpScale: 2, roughness: .75 });
    for (const s of [-1, 1]) mesh(b, G.track, rub, 0, s * .185, .078); mesh(b, G.hull, m, 0, 0, .145); mesh(b, G.nose, m, .19, 0, .175); mesh(b, G.vent, d, -.17, 0, .205); for (const s of [-1, 1]) mesh(b, G.lamp, lampM, .235, s * .095, .17); mesh(a, G.dome, m, 0, 0, .2); mesh(a, G.hatch, d, -.025, 0, .31); mesh(gun, G.tube, d, .25, 0, .245); mesh(gun, G.tip, d, .4, 0, .245); mesh(gun, G.hole, black, .44, 0, .245); a.add(gun); o.add(b, a); o.visible = false; scene.add(o); return { o, b, a, gun, tr };
  });
  const balls = Array.from({ length: 24 }, () => { const m = mesh(scene, G.ball, new T.MeshPhysicalMaterial({ color: '#ffd76a', emissive: '#ff9a1f', emissiveIntensity: .9, roughness: .25, clearcoat: 1 })); m.visible = false; return m; });
  const soot = paint(128, (g, n) => { g.clearRect(0, 0, n, n); for (let i = 0; i < 90; i++) { const a = rand(i) * 6.3, d = Math.pow(rand(i + 90), 1.6) * n * .42, r = n * (.03 + rand(i + 200) * .1); g.fillStyle = '#120d0a26'; g.beginPath(); g.arc(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, r, 0, 7); g.fill(); } }), burnt = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshStandardMaterial({ map: soot, transparent: true, depthWrite: false, roughness: .9 })); m.receiveShadow = true; m.visible = false; scene.add(m); return m; });
  // v: carton.js と同じ。ox・oy: 画面の左上のマス、z: 1マスの画素
  let foot = [0, 0];
  function render(w, h, v) {
    build(v.w.m); const a = v.ox, b = v.oy, W = v.see[0], Hh = v.see[1], cx = a + W / 2, S = b + Hh + .7; foot = [cx, S]; H.shift(cam, cx, -S, D, a, a + W, -b, -b - Hh); sun.position.set(cx - 6, -(b + Hh / 2) - 4.5, 10); sun.target.position.set(cx, -(b + Hh / 2), 0); const R = Math.hypot(W, Hh) / 2 + .6, c = sun.shadow.camera; if (Math.abs(c.right - R) > .2) { c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); }
    tanks.forEach((t, i) => { const p = v.w.p[i]; t.o.visible = !!p && !p.dead && !(p.safe > 0 && Math.sin(v.time * 28) < -.35); if (!t.o.visible) return; t.o.position.set(p.x, -p.y, 0); t.b.rotation.z = -p.b; t.a.rotation.z = -p.a; const s = v.fx.filter(e => e.t === 'shot' && e.by === i).pop(); t.gun.position.x = s ? -Math.max(0, 1 - (v.time - s.at) / .15) * .08 : 0; if (p.mv && !still.matches) t.tr.offset.x = -(v.time * 3) % 1; });
    balls.forEach((m, i) => { const q = v.balls[i]; m.visible = !!q; if (q) m.position.set(q.x, -q.y, .245); }); const dead = v.fx.filter(e => e.t === 'kill'); burnt.forEach((m, i) => { const e = dead[i]; m.visible = !!e; if (e) { m.position.set(e.x, -e.y, .006 + i * .0004); m.rotation.z = e.x * 9; } });
    return H.render(w, h, scene, cam);
  }
  return { render };
};

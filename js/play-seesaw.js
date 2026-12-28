// シーソーの進行と見せ方。落とした場所だけを送り合い、動きは全員の端末で同じ計算をする
(window.Games = window.Games || {}).seesaw = A => {
  const C = Core, { $, el, now, beep } = A, TURN = 25, SPEED = 170;
  // w: 今見えているシーソー  n: 乗せ終えた数  sim: 動いている途中か  hold: つまんでいる重り  cpu: CPU がつまんでいる重り
  const blank = () => ({ tk: 0, n: 0, w: C.world(), sim: false, acc: 0, last: now(), t0: now(), end: 0, hold: null, back: null, cpu: null, goal: null, plan: null, zoom: 1, tall: 0 });
  let v = blank(), lastSec = 0, keys = {};
  C.KINDS.forEach((k, i) => { const d = el('div'), c = el('canvas'); Skins.icon(c, i, 0); d.append(c, el('div', '', '重さ' + k.w)); $('book').append(d); });
  const busy = () => v.tk !== A.s.tk, live = () => A.mode !== 'menu' && A.s.phase === 'play' && !busy(), open = () => live() && A.mine() && A.pressed == null && !$('how').open;
  const DEMO = [[-95, 3], [88, 4], [-100, 1], [92, 2], [-20, 2], [30, 0], [-92, 0]].reduce((w, [x, k], i) => C.settle(w, { x, k, by: i % 4 }), C.world());
  const kindNow = () => C.next(A.s);

  const caption = left => { const p = A.cur(); return A.note || (A.mine() && !p.here ? 'あなたの番！' : p.name + 'の番') + '　重さ' + C.KINDS[kindNow()].w + (left <= 5 ? '　あと' + Math.max(0, left) : ''); };
  function hand() {
    if ($('tray')) return; A.say(''); const c = el('p', '', ''), t = el('canvas'), h = el('p', 'tip', ''); c.id = 'cap'; t.id = 'tray'; h.id = 'tip'; t.onpointerdown = grab; A.panel(c, t, h);
  }
  function turn() {
    hand(); if (busy() || A.s.phase !== 'play') A.say(''); else { const c = caption(99); if ($('cap').textContent !== c) $('cap').textContent = c; }
    $('tip').textContent = open() ? 'つまんで持ち上げ、はなすと落ちます。\n端をつまむと、ぶら下がって縦向きになります' : ''; $('tray').classList.toggle('on', open());
  }
  // ---- 重りをつまむ。つまんだ所を軸に、重力でぶら下がって揺れる ----
  const cv = $('cg'), on = () => $('tray') && open();
  // f: つまんだ所（-1 左端 〜 1 右端）。真ん中は上の辺をつまむので横向きのまま、端は下に垂れて縦向きになる
  function take(f) { const K = C.KINDS[kindNow()], mid = Math.abs(f) < .4; return { k: kindNow(), gx: mid ? 0 : Math.max(-1, Math.min(1, f)) * (K.bw / 2 - 2), gy: mid ? -K.bh / 2 : 0, a: 0, va: 0, px: null, py: 0, vx: 0, vy: 0 }; }
  // 指は1本でも2本でもよい。2本のときは真ん中を持っていることにして、片方をはなすか、指を開くと落ちる
  const pts = new Map(), mid = () => { const l = [...pts.values()]; return { x: (l[0].x + l[l.length - 1].x) / 2, y: (l[0].y + l[l.length - 1].y) / 2, d: Math.hypot(l[0].x - l[l.length - 1].x, l[0].y - l[l.length - 1].y) }; };
  const layer = el('canvas'); layer.id = 'hand'; document.body.append(layer);
  function grab(e) {
    if (!on() || e.button || pts.size > 1 || (v.hold && v.hold.id == null)) return; e.preventDefault(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = mid(), h = v.hold; if (h && now() - h.t0 > .3) { h.gap = m.d; return; }
    const r = $('tray').getBoundingClientRect(), k = kindNow(), z = Seesaw.big(k), K = C.KINDS[k], dx = m.x - r.left - r.width / 2, dy = m.y - r.top - r.height / 2;
    if (Math.abs(dx) > K.bw / 2 * z + 28 || Math.abs(dy) > K.bh / 2 * z + 28) return;
    // 置いてある場所から、そのまま持ち上がるように始める
    const n = v.hold = Object.assign(take(dx / (K.bw / 2 * z)), { id: e.pointerId, t0: h ? h.t0 : now(), gap: m.d, lift: e.pointerType === 'touch' ? 46 : 0, cx: m.x, cy: m.y, home: true });
    const q = Seesaw.pick(cv, r.left + r.width / 2 + n.gx * z, r.top + r.height / 2 + n.gy * z, v.zoom); n.px = q.x; n.py = q.y; v.back = null; if (!h) { beep(600, .06, 900); try { navigator.vibrate && navigator.vibrate(12); } catch { /* 震えなくてもよい */ } }
  }
  function moved(e) { const p = pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; const h = v.hold; if (!h || h.id == null || !on()) return; const m = mid(); h.cx = m.x; h.cy = m.y; if (pts.size > 1 && m.d > h.gap + 70) letGo(); }
  function letGo() { const h = v.hold; if (!h || h.id == null) return; pts.clear(); if (!on()) { v.hold = null; return; } swing(h, 0); if (h.home) giveBack(); else release(); }
  function giveBack() { const h = v.hold; v.hold = null; if (h && h.see) v.back = Object.assign({ t0: now(), k: h.k }, h.see); }      // 手元に戻る
  addEventListener('pointermove', moved);
  addEventListener('pointerup', e => { if (!pts.has(e.pointerId)) return; if (pts.size < 2) moved(e); if (v.hold) letGo(); pts.delete(e.pointerId); });
  addEventListener('pointercancel', e => { if (pts.delete(e.pointerId) && v.hold && v.hold.id != null) { pts.clear(); giveBack(); } });
  function release() {
    if (!on()) return; const h = v.hold, u = h ? h.vx + h.va * (h.gx * Math.sin(h.a) + h.gy * Math.cos(h.a)) : 0;
    // 揺れや横の勢いも残したまま落ちる。指の細かなぶれは無視する
    const c = C.fix(v.w, h && h.x != null && !h.home ? { x: h.x, y: h.y, a: h.a * 100, vx: Math.abs(u) > 90 ? (u - Math.sign(u) * 90) * .5 : 0, w: Math.abs(h.va) > .5 ? h.va * 100 : 0 } : { x: 0 }, kindNow());
    v.sent = Object.assign({ gx: h ? h.gx : 0, gy: h ? h.gy : 0 }, c); v.hold = null; pts.clear(); beep(880, .07, 440); A.choose(c);
  }
  function swing(h, dt) {
    const K = C.KINDS[h.k], I = (K.bw * K.bw + K.bh * K.bh) / 12 + h.gx * h.gx + h.gy * h.gy; let to;
    if (h.id == null) { h.kx = Math.max(-C.EDGE, Math.min(C.EDGE, h.kx + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * SPEED * dt)); to = { x: h.kx, y: C.dropY(v.w) }; } else {
      // 指が板より下にある間は手元（t: 0〜1）。上がるほど、シーソーの大きさに近づき、指に隠れないように少し上へ出る
      const top = Seesaw.spot(cv, 0, 0, v.zoom).y, r = $('tray').getBoundingClientRect(); h.t = Math.max(0, Math.min(1, (h.cy - top) / (r.top + r.height / 2 - top))); h.home = h.t > 0; to = Seesaw.pick(cv, h.cx, h.cy - h.lift * (1 - h.t), v.zoom);
    }
    if (h.px == null) { h.px = to.x; h.py = Math.min(to.y, 0); }
    const n = 4, d = Math.max(.001, dt / n), cap = (x, m) => Math.max(-m, Math.min(m, x));
    if (dt) for (let i = 0; i < n; i++) {
      const q = 1 - Math.exp(-22 * d), nx = h.px + (to.x - h.px) * q, ny = h.py + (to.y - h.py) * q, ux = (nx - h.px) / d, uy = (ny - h.py) / d, ax = cap((ux - h.vx) / d, 5000), ay = cap((uy - h.vy) / d, 1500);
      h.px = nx; h.py = ny; h.vx = ux; h.vy = uy; const c = Math.cos(h.a), s = Math.sin(h.a), rx = -h.gx * c + h.gy * s, ry = -h.gx * s - h.gy * c;
      h.va = cap((h.va + (rx * (2600 - ay) + ry * ax) / I * d) * Math.exp(-(h.gx ? 5 : 11) * d), 14); h.a += h.va * d;
    }
    if (Math.abs(h.a) > Math.PI) h.a -= Math.sign(h.a) * Math.PI * 2;
    const c = Math.cos(h.a), s = Math.sin(h.a), rx = -h.gx * c + h.gy * s, ry = -h.gx * s - h.gy * c;
    if (h.home) { h.x = h.px + rx; h.y = h.py + ry; return; }
    h.x = cap(h.px + rx, C.EDGE); const y = h.py + ry; h.y = Math.max(C.dropY(v.w) - 60, Math.min(C.limit(v.w, h.x, h.a, h.k), y)); if (h.y !== y) { h.py = h.y - ry; h.vy = 0; } if (Math.abs(h.x - h.px - rx) > .01) { h.px = h.x - rx; h.vx = 0; }
  }
  // 手に持った重りを、画面の上に描く
  function carry(dt) {
    const h = v.hold, b = v.back, k = h ? h.k : b ? b.k : 0, by = A.s.turn, n = ((A.s.players[by] || {}).eq || [])[k] | 0;
    if (h && h.x != null) {
      const c = Math.cos(h.a), s = Math.sin(h.a), o = Seesaw.spot(cv, h.px, h.py, v.zoom), t = h.id == null ? 0 : h.t, z = o.z + (Seesaw.big(k) - o.z) * t, q = Math.min(1, dt * 30);
      h.dy = h.dy == null ? o.y : h.dy + (o.y - h.dy) * q; h.see = { X: o.x - (h.gx * c - h.gy * s) * z, Y: h.dy - (h.gx * s + h.gy * c) * z, a: h.a, z }; Seesaw.carry(layer, Object.assign({ k, n, by, fx: o.x, fy: h.dy }, h.see));
    } else if (b && live() && now() - b.t0 < .2) {
      const r = $('tray').getBoundingClientRect(), p = (now() - b.t0) / .2, e = p * (2 - p), m = (x, y) => x + (y - x) * e; Seesaw.carry(layer, { k, n, by, X: m(b.X, r.left + r.width / 2), Y: m(b.Y, r.top + r.height / 2), a: b.a * (1 - e), z: m(b.z, Seesaw.big(k)) });
    } else { v.back = null; Seesaw.carry(layer, null); }
  }
  addEventListener('keydown', e => {
    if (!on() || /INPUT|BUTTON/.test(e.target.tagName) || !/^(Arrow(Left|Right|Up)|Space|Enter)$/.test(e.code)) return; e.preventDefault(); if (e.repeat) return;
    if (/Left|Right/.test(e.code)) keys[e.code] = 1; const h = v.hold; if (h && h.id != null) return;
    if (!h) v.hold = Object.assign(take(0), { kx: 0 }); else if (e.code === 'ArrowUp') { v.hold = Object.assign(take(h.gx ? 0 : 1), { kx: h.kx, a: h.a }); beep(600, .06, 900); }
    if (h && /Space|Enter/.test(e.code)) release();
  });
  addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { keys = {}; });

  function ready(t) { v.tk = A.s.tk; v.t0 = t; v.hold = v.back = v.cpu = v.goal = v.plan = null; A.refresh(); if (A.s.phase === 'play' && A.mine()) beep(660, .08, 990); }
  function frame(t) {
    const s = A.s, dt = Math.min(.1, t - v.last); v.last = t;
    // 新しい重りが来たら、落ちて落ち着くまでを見せてから次の番へ
    if (s.phase !== 'lobby' && busy() && !v.sim) {
      A.pressed = null;
      const l = s.phase === 'play' && s.prev && s.prev.length === v.n + 1 ? s.prev : s.items;      // prev: 崩れた回の最後の1個
      if (s.last && l.length === v.n + 1 && !v.w.broken) { v.w = C.add(C.copy(v.w), l[v.n]); v.n++; v.sim = true; v.acc = 0; v.end = 0; v.hit = false; A.refresh(); }
      else { v.w = C.copy(C.build(s.items)); v.n = s.items.length; if (v.w.broken) for (let i = 0; i < 110; i++) C.step(v.w); ready(t); }
    }
    if (v.sim) {
      v.acc += dt; let done = false;
      while (v.acc >= C.DT && !done) {
        v.acc -= C.DT; const b = v.w.b[v.w.b.length - 1], was = v.w.broken, vy = b.vy; done = C.run(v.w);
        if (!v.hit && vy > 60 && b.vy < vy * .6) { v.hit = true; beep(210 - b.k * 28, .13, 60, 'square', 0, .09); }
        if (v.w.broken && !was) { v.end = t + 1.8; if (s.phase === 'play' && s.prev) { const p = s.players[s.loser]; v.end = t + 2.6; A.say((p ? p.name : '？') + 'が脱落！\n残り' + C.alive(s) + '人'); } beep(300, .9, 40, 'sawtooth', 0, .08); beep(120, .5, 30, 'square', .2, .08); }
      }
      if (done || (v.end && t > v.end)) { v.sim = false; if (v.w.broken && s.phase === 'play') { v.w = C.world(); v.n = 0; } if (s.items.length === v.n || s.phase === 'lobby') ready(t); }
    }
    const menu = A.mode === 'menu' || s.phase === 'lobby', L = live(); let mark = null;
    if (L) {
      const p = A.cur(), past = t - v.t0, left = Math.ceil(TURN - past);
      if (A.host && p.cpu) {
        if (!v.goal) { v.plan = v.plan || C.plan(s, Math.random); v.goal = v.plan.next(); }
        else {
          const c = v.cpu = v.cpu || { x: 0, y: C.dropY(v.w), a: 0 }, m = SPEED * dt, go = (a, b, m) => a + Math.max(-m, Math.min(m, b - a)), K = C.KINDS[kindNow()], up = v.goal.a !== 0;
          c.gx = up ? -K.bw / 2 + 2 : 0; c.gy = up ? 0 : -K.bh / 2; c.a = go(c.a, v.goal.a / 100, dt * 4); c.x = go(c.x, v.goal.x, m); if (Math.abs(c.x - v.goal.x) < 1) c.y = go(c.y, v.goal.y, m);
          if (past > 1 && Math.abs(c.x - v.goal.x) + Math.abs(c.y - v.goal.y) < 1 && Math.abs(c.a - v.goal.a / 100) < .01) A.act(v.goal);
        }
      } else if (open()) {
        if (v.hold) swing(v.hold, dt);
        if (left !== lastSec) { if (left <= 5 && left > 0) beep(500, .05); if ($('cap')) $('cap').textContent = caption(left); } if (past > TURN) release();
      } else if (A.online && A.host && past > TURN + 4) A.act({ x: 0 });      // 反応がない人の分は審判が落とす
      lastSec = left; const c = v.hold || v.cpu || (A.pressed && v.sent && Object.assign({}, v.sent, { a: v.sent.a / 100 })); if (c && c.x != null) mark = Object.assign({}, c, { k: kindNow(), by: s.turn, hand: !!v.hold });
    }
    if ($('tray')) Seesaw.tray($('tray'), L && !mark && !v.back ? kindNow() : null, L ? ((s.players[s.turn].eq || [])[kindNow()] | 0) : 0, s.turn, !open());
    const w = menu ? DEMO : v.w, want = v.w.broken ? v.zoom : Seesaw.fit(w); v.zoom += (want - v.zoom) * Math.min(1, dt * 5);
    Seesaw.draw(cv, { w, time: t, zoom: menu ? 1 : v.zoom, aim: mark, look: L && A.mine() && !(v.hold && v.hold.home), bare: menu, skins: menu ? [] : s.players.map(p => p.eq || []), shake: v.sim && v.end && v.end - t > (s.phase === 'play' ? 2.2 : 1.4) });
    carry(dt);
  }
  return {
    id: 'seesaw', title: 'シーソー', lead: '崩したら脱落！', look: 'sw', core: C, cpus: [2], soloText: 'CPU 2人と対戦', rule: () => '',
    color: (p, i) => Seesaw.TEAM[i], stat: p => p.dead && !busy() && A.s.phase !== 'lobby' ? '脱落' : '勝ち ' + (p.win - (busy() && A.s.phase === 'over' && A.s.players[A.s.winner] === p ? 1 : 0)), down: p => !!p.dead && !busy() && A.s.phase !== 'lobby',
    valid: s => s.items.length < 300 && s.items.concat(Array.isArray(s.prev) ? s.prev : []).every(i => i && [i.x, i.y, i.a, i.vx, i.w].every(Number.isFinite) && C.KINDS[i.k]),
    reset: () => { v = blank(); keys = {}; pts.clear(); Seesaw.carry(layer, null); }, busy, sig: () => '', shown: () => busy() && A.s.last && v.n >= A.s.items.length - 1 && { phase: 'play', turn: A.s.last.by },
    arrived: () => { if (A.s.tk < v.tk) v.tk = -1; },
    idle: () => { if (busy()) { const tk = A.s.tk; v = blank(); v.tk = tk; } },
    turn, frame, preview: (c, t) => Seesaw.draw(c, { w: DEMO, time: t, cover: true }),
    result: () => {
      const s = A.s, w = s.players[s.winner], p = s.players[s.loser], me = s.players.find(q => !q.cpu);      // w がいないのは、ひとりで遊んでいて自分が先に脱落したとき
      return { msg: (s.why === 'left' ? '' : (s.why === 'fall' ? '重りが落ちた！\n' : '傾きすぎた！\n')) + (w ? w.name + 'の勝ち！' : me.name + 'は' + me.dead + '位'), text: '全部で' + s.total + '個落としました', next: p ? p.name + 'から始まります' : '', long: s.total >= Gacha.MIN, won: i => i === s.winner };
    }
  };
};

// シーソーの進行と見せ方。落とした場所だけを送り合い、動きは全員の端末で同じ計算をする
(window.Games = window.Games || {}).seesaw = A => {
  const C = Core, { $, el, now, beep } = A, TURN = 20, SPEED = 170;
  // w: 今見えているシーソー  n: 乗せ終えた数  sim: 動いている途中か  x・r: 落とす場所と向き
  const blank = () => ({ tk: 0, n: 0, w: C.world(), sim: false, acc: 0, last: now(), t0: now(), hold: 0, end: 0, x: 0, r: 0, goal: null, plan: null, zoom: 1, tall: 0 });
  let v = blank(), lastSec = 0, keys = {}, drag = null;
  C.KINDS.forEach((k, i) => { const d = el('div'), c = el('canvas'); Skins.icon(c, i, 0); d.append(c, el('div', '', '重さ' + k.w)); $('book').append(d); });
  const busy = () => v.tk !== A.s.tk, live = () => A.mode !== 'menu' && A.s.phase === 'play' && !busy(), open = () => live() && A.mine() && A.pressed == null && !$('how').open;
  const DEMO = [[-95, 3], [88, 4], [-100, 1], [92, 2], [-20, 2], [30, 0], [-92, 0]].reduce((w, [x, k], i) => C.settle(w, { x, k, r: 0, by: i % 4 }), C.world());
  const kindNow = () => C.kind(A.s.seed, A.s.items.length);

  const caption = left => { const p = A.cur(); return A.note || (A.mine() && !p.here ? 'あなたの番！' : p.name + 'の番') + '　重さ' + C.KINDS[kindNow()].w + (left <= 5 ? '　あと' + Math.max(0, left) : ''); };
  function button() {
    if ($('btn')) return; A.say(''); const b = el('button', 'big', 'おとす'), c = el('p', '', ''), t = el('button', 'key', '回す'), d = el('div', 'drop'); b.id = 'btn'; t.id = 'spin'; b.type = t.type = 'button'; c.id = 'cap';
    b.onclick = press; t.onclick = spin; d.append(t, b); A.panel(c, d);
  }
  function turn() {
    if (!busy() && A.s.phase === 'play') { button(); const c = caption(99); if ($('cap').textContent !== c) $('cap').textContent = c; } else { A.say(''); if (!$('btn')) button(); }
    $('btn').disabled = $('spin').disabled = !open();
  }
  function spin() { if (open()) { v.r = v.r ? 0 : 1; beep(600, .06, 900); } }
  function press() { if (!$('btn') || !open()) return; beep(880, .07, 440); A.choose(C.fix({ x: v.x, r: v.r })); }
  // 指でなぞった場所に動かす
  const cv = $('cg'), aim = e => { v.x = Math.max(-C.EDGE, Math.min(C.EDGE, Seesaw.pick(cv, e.clientX, v.zoom))); };
  const on = () => $('btn') && open();
  cv.addEventListener('pointerdown', e => { if (!on() || e.button) return; drag = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* なくても動かせる */ } aim(e); });
  cv.addEventListener('pointermove', e => { if (on() && drag === e.pointerId) aim(e); });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = null; }));
  addEventListener('keydown', e => {
    if (!on() || /INPUT/.test(e.target.tagName)) return;
    if (/^Arrow(Left|Right)$/.test(e.code)) { keys[e.code] = 1; e.preventDefault(); }
    if (e.code === 'ArrowUp' && !e.repeat) { e.preventDefault(); spin(); }
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && e.target.id !== 'spin') { e.preventDefault(); press(); }
  });
  addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { keys = {}; });

  function ready(t) { v.tk = A.s.tk; v.t0 = t; v.x = v.r = 0; v.goal = v.plan = null; drag = null; A.refresh(); if (A.s.phase === 'play' && A.mine()) beep(660, .08, 990); }
  function frame(t) {
    const s = A.s, dt = Math.min(.1, t - v.last); v.last = t;
    // 新しい重りが来たら、落ちて落ち着くまでを見せてから次の番へ
    if (s.phase !== 'lobby' && busy() && !v.sim) {
      A.pressed = null;
      if (s.last && s.items.length === v.n + 1) { v.w = C.add(C.copy(v.w), s.items[v.n]); v.n++; v.sim = true; v.acc = 0; v.end = 0; v.hit = false; A.refresh(); }
      else { v.w = C.copy(C.build(s.items)); v.n = s.items.length; if (v.w.broken) for (let i = 0; i < 110; i++) C.step(v.w); ready(t); }
    }
    if (v.sim) {
      v.acc += dt; let done = false;
      while (v.acc >= C.DT && !done) {
        v.acc -= C.DT; const b = v.w.b[v.w.b.length - 1], was = v.w.broken, vy = b.vy; done = C.run(v.w);
        if (!v.hit && vy > 60 && b.vy < vy * .6) { v.hit = true; beep(210 - b.k * 28, .13, 60, 'square', 0, .09); }
        if (v.w.broken && !was) { v.end = t + 1.8; beep(300, .9, 40, 'sawtooth', 0, .08); beep(120, .5, 30, 'square', .2, .08); }
      }
      if (done || (v.end && t > v.end)) { v.sim = false; if (s.items.length === v.n || s.phase === 'lobby') ready(t); }
    }
    const menu = A.mode === 'menu' || s.phase === 'lobby', L = live(); let mark = null;
    if (L) {
      const p = A.cur(), past = t - v.t0, left = Math.ceil(TURN - past);
      if (A.host && p.cpu) {
        if (!v.goal) { v.plan = v.plan || C.plan(s, Math.random); v.goal = v.plan.next(); }
        else { const d = v.goal.x - v.x, m = SPEED * dt; v.x += Math.max(-m, Math.min(m, d)); if (past > .5) v.r = v.goal.r; if (Math.abs(d) < 1 && past > 1) A.act(v.goal); }
      } else if (open()) {
        const d = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (d) v.x = Math.max(-C.EDGE, Math.min(C.EDGE, v.x + d * SPEED * dt));
        if (left !== lastSec) { if (left <= 5 && left > 0) beep(500, .05); if ($('cap')) $('cap').textContent = caption(left); } if (past > TURN) press();
      } else if (A.online && A.host && past > TURN + 4) A.act({ x: 0, r: 0 });      // 反応がない人の分は審判が落とす
      lastSec = left; const c = A.pressed || v; mark = { x: c.x, r: c.r, k: kindNow(), by: s.turn };
    }
    const w = menu ? DEMO : v.w, want = v.w.broken ? v.zoom : Seesaw.fit(w); v.zoom += (want - v.zoom) * Math.min(1, dt * 5);
    Seesaw.draw(cv, { w, time: t, zoom: menu ? 1 : v.zoom, aim: mark, look: L && A.mine(), bare: menu, skins: menu ? [] : s.players.map(p => p.eq || []), shake: v.sim && v.end && v.end - t > 1.4 });
  }
  return {
    id: 'seesaw', title: 'シーソー', lead: '崩したら負け！', look: 'sw', core: C, cpus: [2], soloText: 'CPU 2人と対戦', rule: () => '',
    color: (p, i) => Seesaw.TEAM[i], stat: p => '負け ' + p.loss,
    valid: s => s.items.length < 300 && s.items.every(i => i && Number.isFinite(i.x) && C.KINDS[i.k]),
    reset: () => { v = blank(); keys = {}; drag = null; }, busy, sig: () => '', shown: () => busy() && A.s.last && v.n >= A.s.items.length - 1 && { phase: 'play', turn: A.s.last.by },
    arrived: () => { if (A.s.tk < v.tk) v.tk = -1; },
    idle: () => { if (busy()) { const tk = A.s.tk; v = blank(); v.tk = tk; } },
    turn, frame, preview: (c, t) => Seesaw.draw(c, { w: DEMO, time: t, cover: true }),
    result: () => { const s = A.s, p = s.players[s.loser] || { name: '？' }; return { msg: (s.why === 'fall' ? '重りが落ちた！\n' : '傾きすぎた！\n') + p.name + 'の負け', text: s.items.length - 1 + '個まで乗りました', next: p.name + 'から始まります', won: i => i !== s.loser }; }
  };
};

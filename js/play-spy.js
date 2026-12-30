// どうぶつスパイの進行と操作（スティックと射撃ボタン）
(window.Games = window.Games || {}).spy = A => {
  const C = Spy, { $, el, now, beep } = A, DT = 1 / 60;
  const show = { w: C.make(5, []), t: 0 };                          // メニューの後ろで歩いている動物
  let v = {}, stick = null, keys = {}, acc = 0, last = 0, net = null, shots = 0, tickAt = 0;
  // fx: 光や煙  log: ゲストに送る最近のできごと  inp: ゲストの操作  buf: 届いた森の記録（ゲスト）
  const blank = () => ({ g: null, fx: [], note: '', noteT: 0, end: 0, cam: null, hud: '', log: [], en: 0, inp: {}, sentP: 0, sentR: 0, seq: 0, gw: null, buf: [], off: null, seen: 0, lastN: -1, own: null, inAt: 0, inKey: '' });
  // 自分が何番目のスパイか。途中から来て待っている人は -1
  const w = () => A.host ? A.s.w : v.gw, meI = () => (A.s.ids || []).indexOf(A.me), playing = () => A.mode !== 'menu' && A.s.phase === 'play' && !!w() && meI() >= 0;
  const tell = (t, sec = 2.6) => { v.note = t; v.noteT = now() + sec; };

  // ---- 操作 ----
  function dir() {      // 進む向き。スティックを少しだけ倒すと、向きだけ変わる
    const x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    if (x || y) return Math.atan2(y, x); if (!stick) return null; const d = Math.hypot(stick.dx, stick.dy), g = Math.atan2(stick.dy, stick.dx); return d < 7 ? null : d < 22 ? { face: g } : g;
  }
  function shoot() { if (!playing() || $('how').open) return; const p = w().p[meI()]; if (p.out) return; if (p.ammo < 1) { beep(180, .08, 120); return tell('弾がない！ミッションで増やそう', 1.6); } shots++; }
  const target = () => { const a = C.aim(w(), meI()); return a ? a.id : -1; };
  function controls() {
    if ($('stick')) return; const s = el('div', 'ctl'), base = el('div'), nub = el('i'), f = el('button'), h = el('div'), row = el('ul'), m = el('p'), n = el('p');
    s.id = 'stick'; base.append(nub); s.append(base); f.id = 'fire'; f.type = 'button'; f.setAttribute('aria-label', '撃つ'); f.append(el('b', '', '撃つ'), el('span')); h.id = 'hud'; h.className = 'ctl'; row.id = 'left'; m.id = 'ms'; n.id = 'tell'; n.setAttribute('aria-live', 'polite'); h.append(row, m, n);
    const move = e => { const r = base.getBoundingClientRect(); let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), k = d > 46 ? 46 / d : 1; stick.dx = dx * k; stick.dy = dy * k; nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
    const drop = e => { if (stick && stick.id === e.pointerId) { stick = null; nub.style.transform = ''; base.style.cssText = ''; } };
    s.addEventListener('pointerdown', e => { if (stick) return; e.preventDefault(); s.setPointerCapture(e.pointerId); const r = s.getBoundingClientRect(); stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; base.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;bottom:auto`; });
    s.addEventListener('pointermove', e => { if (stick && stick.id === e.pointerId) move(e); }); s.addEventListener('pointerup', drop); s.addEventListener('pointercancel', drop); s.addEventListener('lostpointercapture', drop);
    f.addEventListener('pointerdown', e => { e.preventDefault(); shoot(); }); f.onclick = e => { if (!e.detail) shoot(); };
    s.oncontextmenu = f.oncontextmenu = e => e.preventDefault(); A.say(''); A.panel(h, s, f);
  }
  addEventListener('keydown', e => { if (!playing() || $('how').open || /INPUT/.test(e.target.tagName)) return; if (/^Arrow|^Key[WASD]$/.test(e.code)) { keys[e.code] = 1; e.preventDefault(); } if (e.code === 'Space' && !e.repeat) { e.preventDefault(); shoot(); } });
  addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { keys = {}; });

  function event(e, t) {
    const i = meI(), mine = e.by === i, W = w(), me = W.p[i], my = W.a[me.a] || { x: 450, y: 450 };
    if (['shot', 'kill', 'wrong'].includes(e.t)) v.fx.push(Object.assign({ at: t }, e));
    if (e.t === 'shot') { const far = Math.min(1, C.dist(e, my) / 700); beep(700, .18, 60, 'sawtooth', 0, .12 * (1 - far * .7)); }
    if (e.t === 'mission' && !me.out) { beep(880, .1); beep(1175, .2, 1175, 'square', .12); if (e.all) tell('全員が同じ場所に集まる！'); }
    if (e.t === 'done' && mine) { beep(784, .1); beep(1046, .2, 1046, 'square', .1); tell('成功！弾が1発増えた'); }
    if (e.t === 'miss' && mine) tell('間に合わなかった！変装がはがれた');
    if (e.t === 'bare' && mine) beep(400, .4, 150, 'sawtooth');
    if (e.t === 'wrong' && mine) tell('本物だった！変装がはがれた');
    if (e.t === 'kill') { beep(500, .3, 90); if (e.who !== i) tell(C.SPECIES[e.sp] + 'のスパイが脱落' + (mine ? '！お見事' : '')); else tell((W.p[e.by] ? C.SPECIES[W.p[e.by].sp] + 'の' : '') + 'スパイに見つかった…', 4); }
  }
  function hud() {
    const W = w(), i = meI(), me = W.p[i], ms = me.ms, k = [W.p.map(p => p.out), me.ammo].join();
    if (k !== v.hud) {
      v.hud = k; $('left').replaceChildren(...W.p.map((p, j) => { const l = el('li', (p.out ? 'out ' : '') + (j === i ? 'me' : '')), c = el('canvas'); Forest.face(c, p.sp, p.out); l.append(c, el('span', '', j === i ? 'あなた' : p.out ? '脱落' : C.SPECIES[p.sp])); return l; }));
      const f = $('fire'); f.classList.toggle('empty', !me.ammo); f.lastChild.textContent = '●'.repeat(me.ammo) + '○'.repeat(C.AMMO_MAX - me.ammo); f.setAttribute('aria-label', '撃つ　弾 ' + me.ammo + '発');
    }
    const next = Math.ceil(W.next - W.t), t = me.out ? '観戦中　スティックで見て回れます' : W.t >= C.FINAL ? '最終決戦！全員の変装がはがれた' : ms ? (ms.all ? '全員集合：' : 'ミッション：') + C.SPOTS[ms.s].name + 'で' + C.HOLD + '秒止まる　あと' + Math.max(0, Math.ceil(ms.end - W.t)) : '次のミッションまで ' + Math.max(0, next);
    if ($('ms').textContent !== t) $('ms').textContent = t; $('ms').className = ms || W.t >= C.FINAL ? 'on' : ''; const n = A.note || (now() < v.noteT ? v.note : W.t < 6 ? 'あなたは' + C.SPECIES[me.sp] + '。本物のふりをして歩こう' : ''); if ($('tell').textContent !== n) $('tell').textContent = n;
  }
  // ---- オンライン ----
  const mesh = () => net || (net = P2P.make(A.me, A.send, (id, m) => receive(m, id)));
  const human = (p, i) => !!A.s.players[i] && !p.cpu;
  function receive(m, direct) {
    if (m.t === 'rtc') { if (A.host ? A.s.players.some(p => p.id === m.from) : A.s.players[0] && A.s.players[0].id === m.from) mesh().signal(m, A.host); return; }
    if (A.host) {
      if (m.t !== 'in' || A.s.phase !== 'play' || m.g !== A.s.seed) return; const id = direct || m.id, o = v.inp[id], num = x => Number.isFinite(x) ? x : null; if (o && !(m.n > o.n)) return;
      v.inp[id] = { n: num(m.n) || 0, go: num(m.go), face: num(m.face), f: num(m.f) || 0, want: num(m.want), at: now(), done: o ? o.done : 0 }; return;
    }
    // 直接つながっている間は、中継で来た分は使わない
    if (m.t !== 'w' || m.g !== A.s.seed || A.s.phase !== 'play' || v.g !== m.g || !(m.n > v.lastN) || !C.okPack(m) || (!direct && net && A.s.players[0] && net.up(A.s.players[0].id))) return;
    const t = now(); v.lastN = m.n; const o = t - m.T; v.off = v.off == null || o < v.off || o > v.off + 1 ? o : v.off + (o - v.off) * .03; v.lag = direct ? .09 : .3;
    v.buf.push(m); if (v.buf.length > 30) v.buf.shift(); v.last = C.unpack(m); if (!v.gw) v.gw = C.unpack(m);
    m.e.forEach(e => { if (e && e.n > v.seen) { v.seen = e.n; if (meI() >= 0) event(e, t); } });
  }
  function hostSend(W, t) {
    if (!A.online) return; const others = A.s.players.filter(p => p.id !== A.me && !p.out && A.s.ids.includes(p.id)), log = v.log.filter(e => W.t - e.T < 1.6), M = i => Object.assign({ t: 'w', g: A.s.seed, n: ++v.seq }, C.pack(W, i, log));
    if (t - v.sentP > .048) { v.sentP = t; others.forEach(p => { if (mesh().up(p.id)) net.to(p.id, M(A.s.ids.indexOf(p.id))); }); }
    if (t - v.sentR > .25 && others.some(p => !mesh().up(p.id))) { v.sentR = t; A.send(M(null)); }
  }
  function guestSend(t) {
    const d = dir(), h = A.s.players[0], up = h && net && net.up(h.id), o = { go: typeof d === 'number' ? +d.toFixed(2) : null, face: d && typeof d === 'object' ? +d.face.toFixed(2) : null, f: shots }, k = JSON.stringify(o);
    if (t - v.inAt < (up ? .048 : .2) || (!up && k === v.inKey && t - v.inAt < .6)) return; v.inAt = t; v.inKey = k;
    const m = Object.assign({ t: 'in', id: A.me, g: A.s.seed, n: ++v.seq, want: v.want }, o); if (!(up && net.to(h.id, m))) A.send(m);
  }
  // 届いた記録の間をつないで、なめらかに動かす。自分の動物だけは先に動かして、あとで合わせる
  function smooth(t, dt) {
    const W = v.gw, i = meI(), L = v.last, at = t - v.off - v.lag; let k = v.buf.length - 1; while (k > 0 && v.buf[k].T > at) k--; const p = v.buf[k], q = v.buf[k + 1] || p, f = q.T > p.T ? Math.max(0, Math.min(1, (at - p.T) / (q.T - p.T))) : 0;
    W.p = L.p; W.next = L.next; W.t = Math.max(L.t, Math.min(L.t + 1, t - v.off)); const age = Math.min(.3, Math.max(0, t - v.off - L.t)); W.shots = L.shots.map(s => ({ x: s.x + s.dx * C.SHOT * age, y: s.y + s.dy * C.SHOT * age, dx: s.dx, dy: s.dy }));
    W.a.forEach((a, n) => { const x = p.a[n], y = q.a[n] || x; a.who = L.a[n].who; a.gone = !x; if (!x) return; a.x = x[0] + (y[0] - x[0]) * f; a.y = x[1] + (y[1] - x[1]) * f; a.dir = y[2]; a.mv = !!y[3]; });
    const me = L.p[i], my = W.a[me.a]; if (!my || me.out) { v.own = null; return; } const real = L.a[me.a], d = dir(); let o = v.own; if (!o || Math.hypot(o.x - real.x, o.y - real.y) > 70) o = v.own = { x: real.x, y: real.y, dir: real.dir };
    if (typeof d === 'number') { o.dir = d; o.x += Math.cos(d) * C.SPEED * dt; o.y += Math.sin(d) * C.SPEED * dt; } else if (d) o.dir = d.face; const c = Math.min(1, dt * (d == null ? 7 : 2)); o.x += (real.x - o.x) * c; o.y += (real.y - o.y) * c; const z = C.SIZE - 25; o.x = Math.max(25, Math.min(z, o.x)); o.y = Math.max(25, Math.min(z, o.y));
    Object.assign(my, { x: o.x, y: o.y, dir: o.dir, mv: typeof d === 'number' });
  }
  function finish(W) {
    const s = A.s, id = s.ids[W.winner], p = s.players.find(p => p.id === id); s.res = { win: W.over ? W.winner : null, end: W.over, t: W.t, p: W.p.map(p => ({ sp: p.sp, out: p.out, rank: p.rank, hits: p.hits })) };
    if (p) p.win++; s.phase = 'over'; A.push();
  }
  function run(W, dt, t) {
    acc += dt; const i = meI();
    while (acc >= DT && !W.over) {
      acc -= DT; const inp = W.p.map((p, j) => {
        const q = A.s.players[j]; p.cpu = !q || !!q.cpu || !!q.out;      // 抜けた人の動物は CPU が引き継ぐ
        if (j === i) { const d = dir(), o = d && typeof d === 'object' ? { go: null, face: d.face } : { go: d }; if (shots) { shots = 0; o.fire = true; o.want = v.want; } return o; }
        const o = q && v.inp[q.id]; if (!o || t - o.at > 1.2) return null; const f = o.f > o.done; if (f) o.done = o.f; return { go: o.go, face: o.face, fire: f, want: o.want };
      });
      C.step(W, DT, inp); W.ev.forEach(e => { event(e, t); v.log.push(Object.assign({}, e, { n: ++v.en, T: W.t })); }); if (v.log.length > 60) v.log.splice(0, 30);
    }
    hostSend(W, t); const left = W.p.some((p, j) => !p.out && human(p, j)); if (!v.end && (W.over || !left)) v.end = t + 1.9; if (v.end && t > v.end) finish(W);
  }

  function frame(t) {
    const dt = Math.min(.1, t - last); last = t;
    if (A.online && t - tickAt > .5) { tickAt = t; if (A.host) mesh().want(A.s.players.filter(p => p.id !== A.me && !p.out).map(p => p.id)); if (net) net.ping(); }
    if (!playing() && !(A.s.phase === 'over' && w() && meI() >= 0 && v.cam)) { show.t += dt; if (show.w.t > 40) show.w = C.make(Math.random() * 1e9, []); show.w.over = false; C.step(show.w, dt, []); show.w.over = false; return Forest.draw($('cg'), { w: show.w, me: null, time: t, area: 420000, camera: { x: 450, y: 420 } }); }
    const W = w(), i = meI(), play = playing(), stop = !A.online && $('how').open;
    if (play && !stop) { if (A.host) run(W, dt, t); else { smooth(t, dt); guestSend(t); } }
    const me = W.p[i], my = W.a[me.a], alive = !me.out && my && !my.gone; if (play && A.s.phase === 'play' && $('hud')) hud();
    v.want = play && alive && me.ammo > 0 ? target() : -1; v.fx = v.fx.filter(e => t - e.at < 1.6); v.cam = v.cam || { x: my ? my.x : 450, y: my ? my.y : 450 };
    if (alive) { const k = Math.min(1, dt * 6); v.cam.x += (my.x - v.cam.x) * k; v.cam.y += (my.y - v.cam.y) * k; } else if (play) { const d = dir(); if (typeof d === 'number') { v.cam.x = Math.max(0, Math.min(C.SIZE, v.cam.x + Math.cos(d) * 300 * dt)); v.cam.y = Math.max(0, Math.min(C.SIZE, v.cam.y + Math.sin(d) * 300 * dt)); } }
    Forest.draw($('cg'), { w: W, me: i, time: t, fx: v.fx, camera: v.cam, aim: v.want >= 0 ? W.a[v.want] : null });
  }
  return {
    id: 'spy', title: 'どうぶつスパイ', lead: '紛れて、見つけて、撃て！', look: 'sp', core: C, fills: () => true, cpus: [3], soloText: 'CPUのスパイ3人と対戦', noLocal: true, rule: n => n < 4 ? 'CPU ' + (4 - n) + '人が参加' : '',
    color: () => '#26324a', stat: p => '勝ち ' + p.win, valid: s => s.phase === 'lobby' || (Array.isArray(s.ids) && Number.isFinite(s.seed) && (s.phase !== 'over' || !!(s.res && Array.isArray(s.res.p)))),
    wire: s => Object.assign({}, s, { w: undefined }), receive, reset: () => { v = blank(); stick = null; keys = {}; acc = 0; shots = 0; if (net) net.close(); net = null; }, busy: () => false, sig: () => A.s.seed, shown: () => null, arrived() {}, idle() {},
    turn: () => {
      if (v.g !== A.s.seed) { v = blank(); v.g = A.s.seed; shots = 0; acc = 0; stick = null; }      // 新しい回
      if (meI() < 0) { A.say(''); A.panel(el('p', '', '対戦中です。\n次の回から参加します')); } else controls();
    }, frame,
    result: () => {
      const { ids, res } = A.s, i = meI(), p = res.p[i], who = res.win == null ? null : A.s.players.find(q => q.id === ids[res.win]), cpu = res.win != null && !who ? C.SPECIES[res.p[res.win].sp] + 'のスパイ' : '';
      if (!p) return { head: (who ? who.name : cpu || 'スパイ') + 'の勝ち！', text: '', won: () => false, long: false };
      const win = res.win === i, head = win ? 'あなたの勝ち！' : p.out ? p.rank + '位' : '引き分け', by = !win && (who ? who.name : cpu); if (win) [523, 659, 784, 1046].forEach((f, n) => beep(f, .2, f, 'triangle', n * .13, .12));
      return { head, text: (win ? '最後の1匹まで隠れきった' : by ? by + 'の勝ち' : p.out ? 'あと' + (p.rank - 1) + '人だった' : '時間切れ') + '\n見つけたスパイ ' + p.hits + '人', long: res.t >= 20, few: 'コインは20秒以上の対戦でもらえます', won: j => !!who && A.s.players[j] === who };
    }
  };
};

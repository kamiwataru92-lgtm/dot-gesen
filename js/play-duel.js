// 荒野の決闘の進行と操作（左で横に走る、右で撃つ・盾）
(window.Games = window.Games || {}).duel = A => {
  const C = Duel, { $, el, now, beep } = A, DT = 1 / 60, RUN = 30;      // RUN: 全力で走るまでに指を動かす幅
  const show = { w: C.make(7, [2, 2]), fx: [] };                          // メニューの後ろで戦っている2人
  let v = {}, pad = null, keys = {}, hold = false, acc = 0, last = 0, net = null, shots = 0, tickAt = 0;
  const blank = () => ({ g: null, fx: [], note: '', small: true, noteT: 0, end: 0, downAt: 0, log: [], en: 0, inp: {}, sentP: 0, sentR: 0, seq: 0, gw: null, last: null, off: null, seen: 0, lastN: -1, x: 0, vx: 0, foe: null, inAt: 0, inKey: '', coolT: 0, hud: '' });
  const w = () => A.host ? A.s.w : v.gw, meI = () => (A.s.ids || []).indexOf(A.me), playing = () => A.mode !== 'menu' && A.s.phase === 'play' && !!w() && meI() >= 0;
  const tell = (t, sec, big) => { v.note = t; v.small = !big; v.noteT = now() + sec; };

  // ---- 操作 ----
  // 自分の画面での向き。奥の人（部屋に入った人）は、左右が逆の世界を見ている
  const side = () => meI() ? -1 : 1, run = () => { const k = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); return (k || (pad ? Math.max(-1, Math.min(1, pad.dx / RUN)) : 0)) * side(); };
  const guard = () => hold || !!(keys.ArrowDown || keys.KeyS);
  function shoot() {
    if (!playing() || $('how').open) return; const W = w(), p = W.p[meI()], t = now(); if (W.t < 0 || W.over || p.guard || guard()) return;
    if (p.ammo < 1) { beep(180, .06, 120); return tell('弾切れ！', .7); } if (t < v.coolT) return; v.coolT = t + C.COOL * .6; shots++;
    if (!A.host) { v.fx.push({ t: 'shot', by: meI(), at: t }); bang(1); }      // 自分の銃は、返事を待たずに鳴らす
  }
  const bang = vol => { beep(320, .16, 45, 'sawtooth', 0, .11 * vol); beep(1500, .04, 200, 'square', 0, .04 * vol); };
  function controls() {
    if ($('dctl')) return; const box = el('div', 'ctl'), s = el('div'), base = el('div'), nub = el('i'), f = el('button'), d = el('button'), h = el('div', 'ctl'), n = el('p');
    box.id = 'dctl'; s.id = 'dpad'; base.append(nub); s.append(base); f.id = 'dfire'; d.id = 'dguard'; f.type = d.type = 'button'; f.append(el('b', '', '撃つ'), el('span')); d.append(el('b', '', '盾')); h.id = 'dhud'; n.id = 'dtell'; n.setAttribute('aria-live', 'polite'); v.hud = '';
    const left = e => { if (pad && pad.id === e.pointerId) { pad = null; nub.style.transform = ''; base.style.cssText = ''; } };
    s.addEventListener('pointerdown', e => { if (pad) return; e.preventDefault(); s.setPointerCapture(e.pointerId); const r = s.getBoundingClientRect(); pad = { id: e.pointerId, x: e.clientX, dx: 0, l: r.left }; base.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top - 36}px;bottom:auto`; });
    // 指が行きすぎたら中心がついてくる。だから切り返しがすぐ効く
    s.addEventListener('pointermove', e => { if (!pad || pad.id !== e.pointerId) return; let dx = e.clientX - pad.x; const m = RUN + 6; if (Math.abs(dx) > m) { pad.x = e.clientX - Math.sign(dx) * m; dx = Math.sign(dx) * m; base.style.left = pad.x - pad.l + 'px'; } pad.dx = Math.abs(dx) < 5 ? 0 : dx; nub.style.transform = `translateX(${dx}px)`; });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => s.addEventListener(t, left));
    f.addEventListener('pointerdown', e => { e.preventDefault(); shoot(); }); f.onclick = e => { if (!e.detail) shoot(); };
    d.addEventListener('pointerdown', e => { e.preventDefault(); d.setPointerCapture(e.pointerId); hold = true; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => d.addEventListener(t, () => { hold = false; }));
    [s, f, d].forEach(b => { b.oncontextmenu = e => e.preventDefault(); }); box.append(s, d, f); A.say(''); A.panel(h, n, box);
  }
  addEventListener('keydown', e => { if (!playing() || $('how').open || /INPUT/.test(e.target.tagName)) return; if (/^Arrow|^Key[WASD]$/.test(e.code)) { keys[e.code] = 1; e.preventDefault(); } if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) shoot(); } });
  addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { keys = {}; hold = false; });

  function event(e, t) {
    const i = meI(), mine = e.who === i; if (e.t === 'shot' && e.by === i && !A.host) return;
    v.fx.push(Object.assign({}, e, { at: t }));
    if (e.t === 'go') { tell('撃て！', .9, true); beep(880, .35, 880, 'square', 0, .07); }
    if (e.t === 'shot') bang(e.by === i ? 1 : .55);
    if (e.t === 'near' && mine) { beep(1500, .13, 500, 'sine', 0, .06); if (now() > v.noteT || v.small) tell('よけた！', .6); }
    if (e.t === 'block') { beep(240, .09, 130, 'square', 0, .08); beep(900, .05, 600, 'triangle', 0, .06); }
    if (e.t === 'break') { beep(300, .35, 60, 'sawtooth', 0, .1); if (mine) tell('盾が割れた！', 1.2); }
    if (e.t === 'hit') { beep(mine ? 200 : 660, .25, mine ? 60 : 1100, mine ? 'sawtooth' : 'square', 0, .09); tell(mine ? '当てられた' : '命中！', .9); if (!e.hp) v.downAt = t; if (mine && navigator.vibrate) try { navigator.vibrate(80); } catch { /* ふるえなくても遊べる */ } }
  }
  function hud(W, i) {
    const me = W.p[i], left = Math.max(0, Math.ceil(C.END - Math.max(0, W.t))), broke = me.broke > 0, k = [W.p.map(p => p.hp), me.ammo, left, broke].join();
    if (k !== v.hud) {
      v.hud = k; const side = (j, c) => { const q = A.s.players[j] || { name: '相手' }, d = el('div', c), n = Math.max(0, W.p[j].hp), l = el('span', '', '♥'.repeat(n)); l.append(el('s', '', '♥'.repeat(C.LIFE - n))); l.setAttribute('role', 'img'); l.setAttribute('aria-label', '体力 ' + n); if (Number.isInteger(q.ic)) { const cv = el('canvas'); cv.width = cv.height = 96; Icons.show(cv, q.ic, 0, 0, 96); d.append(cv); } d.append(el('b', '', j === i ? 'あなた' : q.name), l); return d; };
      $('dhud').replaceChildren(side(i, ''), el('p', '', left), side(1 - i, 'r')); const f = $('dfire'), g = $('dguard'); f.classList.toggle('empty', !me.ammo); f.lastChild.textContent = '●'.repeat(me.ammo) + '○'.repeat(C.AMMO - me.ammo); f.setAttribute('aria-label', '撃つ　弾 ' + me.ammo + '発'); g.classList.toggle('broke', broke); g.firstChild.textContent = broke ? '修理' : '盾';
    }
    $('dguard').style.setProperty('--p', Math.round(me.plate / C.PLATE * 100) + '%'); $('dguard').classList.toggle('on', me.guard);
    const big = W.t < 0 && !W.over, n = A.note || (big ? 'かまえ…' : now() < v.noteT ? v.note : ''), z = $('dtell'); z.classList.toggle('sm', !!A.note || (!big && v.small)); if (z.textContent !== n) z.textContent = n;
  }

  // ---- オンライン ----
  const mesh = () => net || (net = P2P.make(A.me, A.send, (id, m) => receive(m, id))), other = () => A.s.players.find(p => p.id !== A.me && !p.out && A.s.ids.includes(p.id));
  function receive(m, direct) {
    if (m.t === 'rtc') { if (A.host ? A.s.players.some(p => p.id === m.from) : A.s.players[0] && A.s.players[0].id === m.from) mesh().signal(m, A.host); return; }
    if (A.host) {
      if (m.t !== 'in' || A.s.phase !== 'play' || m.g !== A.s.seed) return; const id = direct || m.id, o = v.inp[id]; if (![m.n, m.x, m.f, m.T].every(Number.isFinite) || (o && !(m.n > o.n))) return;
      v.inp[id] = { n: m.n, x: m.x, f: m.f, gd: !!m.gd, T: m.T, at: now(), done: o ? o.done : 0 }; return;
    }
    // 直接つながっている間は、中継で来た分は使わない
    if (m.t !== 'w' || m.g !== A.s.seed || A.s.phase !== 'play' || v.g !== m.g || !(m.n > v.lastN) || !C.okPack(m) || (!direct && net && A.s.players[0] && net.up(A.s.players[0].id))) return;
    const t = now(), o = t - m.T; v.lastN = m.n; v.off = v.off == null || o < v.off || o > v.off + 1 ? o : v.off + (o - v.off) * .02; v.last = m; if (!v.gw) v.gw = C.unpack(m);
    m.e.forEach(e => { if (e && e.n > v.seen) { v.seen = e.n; if (meI() >= 0) event(e, t); } });
  }
  function hostSend(W, t, now_) {
    const q = A.online && other(); if (!q) return; const M = () => Object.assign({ t: 'w', g: A.s.seed, n: ++v.seq }, C.pack(W, v.log.filter(e => W.t - e.T < 1.2)));
    if (mesh().up(q.id)) { if (now_ || t - v.sentP > .032) { v.sentP = t; net.to(q.id, M()); } } else if (t - v.sentR > (now_ ? .09 : .22)) { v.sentR = t; A.send(M()); }      // 撃った・当たったは、すぐに知らせる
  }
  function guestSend(t, T) {
    const h = A.s.players[0], up = h && net && net.up(h.id), o = { x: +v.x.toFixed(2), gd: guard() ? 1 : 0, f: shots }, k = JSON.stringify(o);
    if (t - v.inAt < (up ? .032 : k === v.inKey ? .3 : .12)) return; v.inAt = t; v.inKey = k; const m = Object.assign({ t: 'in', id: A.me, g: A.s.seed, n: ++v.seq, T: +T.toFixed(3) }, o); if (!(up && net.to(h.id, m))) A.send(m);
  }
  // ゲスト：自分の位置は自分で決めて送る。相手は届いた位置へなめらかに寄せる
  function follow(t, dt) {
    const i = meI(), W = v.gw = C.unpack(v.last), T = Math.max(W.t, Math.min(W.t + .7, t - v.off)), p = W.p[i], q = W.p[1 - i];
    p.guard = guard() && C.canGuard(p) && !W.over; const old = v.x; if (!W.over) v.x = C.clamp(v.x + run() * C.speed(p) * dt); v.vx += ((v.x - old) / Math.max(dt, .001) - v.vx) * Math.min(1, dt * 12); p.x = v.x; p.vx = v.vx;
    const to = C.clamp(q.x + q.vx * Math.min(.15, T - W.t)); v.foe = v.foe == null || Math.abs(v.foe - to) > 2 ? to : v.foe + (to - v.foe) * Math.min(1, dt * 16); q.x = v.foe; W.t = T; guestSend(t, T);
  }
  function finish(W) {
    const s = A.s, p = s.players[W.winner]; s.res = { win: W.winner, t: W.t, hp: W.p.map(p => p.hp) }; if (p) p.win++; s.phase = 'over'; A.push();
  }
  function step(W, dt, t) {
    acc += dt; const i = meI(), q = A.online && other(), o = q && v.inp[q.id]; let quick = false;
    while (acc >= DT && !W.over) {
      acc -= DT; const inp = [{}, {}]; inp[i] = { mv: run(), guard: guard(), fire: shots > 0 }; shots = 0;
      if (o) { const fresh = t - o.at < 1.2; W.p[1 - i].see = fresh ? o.T : null; inp[1 - i] = { x: o.x, guard: fresh && o.gd, fire: o.f > o.done }; o.done = Math.max(o.done, o.f); }
      C.step(W, DT, inp); W.ev.forEach(e => { quick = true; event(e, t); v.log.push(Object.assign({}, e, { n: ++v.en, T: W.t })); }); if (v.log.length > 60) v.log.splice(0, 30);
    }
    hostSend(W, t, quick); if (W.over && !v.end) v.end = t + 1.8; if (v.end && t > v.end) finish(W);
  }

  function frame(t) {
    const dt = Math.min(.1, t - last); last = t; const cv = $('cg');
    if (A.online && t - tickAt > .5) { tickAt = t; if (A.host) mesh().want(A.s.players.filter(p => p.id !== A.me && !p.out).map(p => p.id)); if (net) net.ping(); }
    const play = playing(), after = A.mode !== 'menu' && A.s.phase === 'over' && w() && meI() >= 0;
    if (!play && !after) {
      const W = show.w; C.step(W, Math.min(dt, .05), []); W.ev.forEach(e => show.fx.push(Object.assign({}, e, { at: t }))); show.fx = show.fx.filter(e => t - e.at < 1); if (W.over || W.t > 40) { show.w = C.make(Math.random() * 1e9, [2, 2]); show.w.t = -.5; }
      return Desert.draw(cv, { w: show.w, me: 0, t: show.w.t, time: t, fx: show.fx });
    }
    if (play && !(!A.online && $('how').open)) { if (A.host) step(w(), dt, t); else if (v.last) follow(t, dt); }
    v.fx = v.fx.filter(e => t - e.at < 1); if (play && A.s.phase === 'play' && $('dhud')) hud(w(), meI()); const W = w(); Desert.draw(cv, { w: W, me: meI(), t: W.t, time: t, fx: v.fx, downAt: v.downAt });
  }
  const clear = () => { v = blank(); pad = null; hold = false; keys = {}; acc = 0; shots = 0; };
  return {
    id: 'duel', title: '荒野の決闘', lead: 'よけて、撃て！', look: 'ws', core: C, max: 2, cpus: [1], levels: ['よわい', 'ふつう', 'つよい'], soloText: 'CPUと1対1', noLocal: true, rule: () => '',
    color: (p, i) => i ? '#8e2f6b' : '#1f7f86', stat: p => '勝ち ' + p.win, valid: s => s.phase === 'lobby' || (Array.isArray(s.ids) && Number.isFinite(s.seed) && (s.phase !== 'over' || !!(s.res && Array.isArray(s.res.hp) && Number.isFinite(s.res.t)))),
    wire: s => Object.assign({}, s, { w: undefined }), receive, reset: () => { clear(); if (net) net.close(); net = null; }, busy: () => false, sig: () => A.s.seed, shown: () => null, arrived() {}, idle() {},
    turn: () => { if (v.g !== A.s.seed) { clear(); v.g = A.s.seed; $('panel').replaceChildren(); } if (meI() < 0) { A.say(''); A.panel(el('p', '', '対戦中です。\n次の回から参加します')); } else controls(); }, frame,
    result: () => {
      const { res } = A.s, i = meI(), win = res.win === i, hp = res.hp, by = res.win == null ? '' : hp[1 - res.win] > 0 ? '時間切れ。残りの体力で決着' : ''; if (win) [523, 659, 784, 1046].forEach((f, n) => beep(f, .2, f, 'triangle', n * .13, .12));
      return { head: win ? 'あなたの勝ち！' : res.win == null ? '引き分け' : A.s.players[res.win].name + 'の勝ち', text: (by ? by + '\n' : '') + '当てた ' + (C.LIFE - hp[1 - i]) + '回　当てられた ' + (C.LIFE - hp[i]) + '回', long: res.t >= 8, few: 'コインは8秒以上の対戦でもらえます', won: j => res.win === j };
    }
  };
};

// ダンボール戦車の進行と操作（左で走る、右で狙って指をはなすと撃つ）
(window.Games = window.Games || {}).tank = A => {
  const C = Tank, { $, el, now, beep } = A, DT = 1 / 60, FULL = 34, GOT = ['弾が1発ふえた！', '強い弾！ 次の1発は2ダメージ', 'シールド！ 弾を1回ふせぐ', '修理！ 体力が1もどった', 'スピードアップ！'], NAMES = ['CPUポチ', 'CPUタマ', 'CPUハナ', 'CPUミケ', 'CPUクロ', 'CPUモモ', 'CPUココ', 'CPUソラ'];
  const show = { w: C.make(4, Array(6).fill(true)), fx: [], cam: null };      // メニューの後ろの対戦
  let v = {}, L = null, Rr = null, keys = {}, mouse = null, acc = 0, last = 0, net = null, shots = 0, shotA = 0, tickAt = 0;
  const blank = () => ({ g: null, fx: [], note: '', noteT: 0, end: 0, cam: null, log: [], en: 0, inp: {}, sentP: 0, sentR: 0, seq: 0, gw: null, buf: [], last: null, off: null, lag: .09, seen: 0, lastN: -1, own: null, inAt: 0, inKey: '', coolT: 0, hud: '', a: null, aimT: 0, eye: -1 });
  const w = () => A.host ? A.s.w : v.gw, meI = () => (A.s.ids || []).indexOf(A.me), playing = () => A.mode !== 'menu' && A.s.phase === 'play' && !!w() && meI() >= 0;
  const tell = (t, sec = 1.6) => { v.note = t; v.noteT = now() + sec; }, who = i => { const id = A.s.ids[i], p = id && A.s.players.find(q => q.id === id); return i === meI() ? 'あなた' : p ? p.name : NAMES[i]; };

  // ---- 操作 ----
  function drive() {
    const x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); if (x || y) return { go: Math.atan2(y, x), mag: 1 };
    if (!L) return { go: null }; const d = Math.hypot(L.dx, L.dy); return d < 6 ? { go: null } : { go: Math.atan2(L.dy, L.dx), mag: Math.min(1, d / FULL) };
  }
  const aiming = () => Rr && Math.hypot(Rr.dx, Rr.dy) > 14 ? Math.atan2(Rr.dy, Rr.dx) : mouse && playing() ? Carton.toward($('cg'), mouse.x, mouse.y, w().p[meI()]) : null;
  // 砲塔の向き。狙っていないときは、少したつと進む向きに戻る
  function turret(p) { const a = aiming(); if (a != null) { v.a = a; v.aimT = now(); } else if (v.a == null || now() - v.aimT > 1.2) { const d = drive(); if (d.go != null || v.a == null) v.a = d.go == null ? p.a : d.go; } return v.a; }
  // 狙わずに押したときは、見えているいちばん近い敵を撃つ
  function auto() { const W = w(), i = meI(), p = W.p[i]; let b = null, bd = 6; W.p.forEach((q, j) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (j !== i && !q.dead && d < bd && C.sees(W.m, p, q)) { b = q; bd = d; } }); return b ? Math.atan2(b.y - p.y, b.x - p.x) : v.a == null ? p.a : v.a; }
  function shoot(a) {
    if (!playing() || $('how').open) return; const W = w(), p = W.p[meI()], t = now(); if (W.t < 0 || W.over || p.dead) return; if (p.ammo < 1) { beep(180, .06, 120); return tell('弾切れ！', .7); } if (t < v.coolT) return; v.coolT = t + C.COOL * .7;
    shotA = a; v.a = a; v.aimT = t; shots++; if (!A.host) { v.fx.push({ t: 'shot', by: meI(), at: t }); bang(1); }
  }
  const bang = k => { beep(240, .13, 55, 'square', 0, .09 * k); beep(900, .03, 200, 'square', 0, .04 * k); };
  function controls() {
    if ($('tctl')) return; const box = el('div', 'ctl'), h = el('div', 'ctl'), n = el('p'); box.id = 'tctl'; h.id = 'thud'; n.id = 'ttell'; n.setAttribute('aria-live', 'polite'); v.hud = '';
    const pad = (id, label, get, set, up) => {
      const s = el('div'), base = el('div'), nub = el('i'); s.id = id; base.append(nub, el('b', '', label)); s.append(base);
      const reset = e => { const q = get(); if (!q || q.id !== e.pointerId) return null; set(null); nub.style.transform = ''; base.style.cssText = ''; return q; };
      s.addEventListener('pointerdown', e => { if (w() && playing() && w().p[meI()].dead) { v.eye++; v.eyeSet = true; return; } if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; shoot(aiming()); return; } mouse = null; if (get()) return; e.preventDefault(); s.setPointerCapture(e.pointerId); const r = s.getBoundingClientRect(); set({ id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); base.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;right:auto;bottom:auto`; });
      s.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; return; } const q = get(); if (!q || q.id !== e.pointerId) return; const dx = e.clientX - q.x, dy = e.clientY - q.y, d = Math.hypot(dx, dy), k = d > 44 ? 44 / d : 1; q.dx = dx * k; q.dy = dy * k; nub.style.transform = `translate(${q.dx}px,${q.dy}px)`; });
      s.addEventListener('pointerup', e => { const a = up && get() && get().id === e.pointerId ? aiming() : null, q = reset(e); if (q && up) up(q, a); }); ['pointercancel', 'lostpointercapture'].forEach(t => s.addEventListener(t, reset)); s.oncontextmenu = e => e.preventDefault(); return s;
    };
    // いったん狙ってから真ん中へ戻してはなすと、撃たない
    const right = pad('taim', '撃つ', () => Rr, q => { Rr = q; }, (q, a) => { if (a != null) shoot(a); else if (!q.far) shoot(auto()); }); right.addEventListener('pointermove', () => { if (Rr && Math.hypot(Rr.dx, Rr.dy) > 20) Rr.far = true; });
    box.append(pad('tmove', '', () => L, q => { L = q; }), right); A.say(''); A.panel(h, n, box);
  }
  addEventListener('keydown', e => { if (!playing() || $('how').open || /INPUT/.test(e.target.tagName)) return; if (/^Arrow|^Key[WASD]$/.test(e.code)) { keys[e.code] = 1; e.preventDefault(); } if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { const a = aiming(); shoot(a == null ? auto() : a); } } });
  addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { keys = {}; L = Rr = null; });

  function event(e, t) {
    const i = meI(), W = w(), me = W.p[i]; if (e.t === 'shot' && e.by === i && !A.host) return; v.fx.push(Object.assign({}, e, { at: t })); const near = q => Math.max(0, 1 - Math.hypot(q.x - (v.cam || me).x, q.y - (v.cam || me).y) / 7);
    if (e.t === 'go') { tell('スタート！', 1.1); beep(880, .3, 880, 'square', 0, .07); }
    if (e.t === 'zone') { tell('円が縮む！'); beep(520, .16, 520, 'square', 0, .07); beep(390, .3, 390, 'square', .18, .07); }
    if (e.t === 'shot') { const k = near(e); if (k > .05) bang(e.by === i ? 1 : k * .6); }
    if (e.t === 'hit') { if (e.who === i) { beep(200, .28, 60, 'sawtooth', 0, .1); if (e.hp > 0) tell(e.by < 0 ? '円の中へ逃げて！' : e.by === i ? '自分の弾に当たった！' : e.dmg > 1 ? '強い弾に当てられた！' : '当てられた！', 1.2); if (navigator.vibrate) try { navigator.vibrate(80); } catch { /* ふるえなくても遊べる */ } } else if (e.by === i) { beep(700, .14, 1200, 'square', 0, .08); if (e.hp > 0) tell(e.dmg > 1 ? '命中！ 2ダメージ' : '命中！', .8); } }
    if (e.t === 'get') { if (e.who === i) { [660, 880, 1175].forEach((f, n) => beep(f, .1, f, 'triangle', n * .06, .1)); tell(GOT[e.k], 1.5); } else if (near(e) > .3) beep(660, .08, 880, 'triangle', 0, .04); }
    if (e.t === 'block' && (near(e) > .1 || e.by === i)) { beep(1500, .16, 700, 'triangle', 0, .1); if (e.who === i) tell('シールドでふせいだ！', 1.1); else if (e.by === i) tell('シールドでふせがれた！', 1); }
    if (e.t === 'kill') { if (near(e) > .1 || e.who === i || e.by === i) { beep(420, .4, 45, 'sawtooth', 0, .12); beep(120, .3, 40, 'square', .05, .08); } const by = e.by < 0 ? '円' : e.by === e.who ? '自分の弾' : who(e.by); tell(e.who === i ? 'やられた… ' + me.rank + '位' : e.by === i ? who(e.who) + 'を倒した！' : by + ' → ' + who(e.who), e.who === i ? 3 : 1.8); if (e.who === i) v.eye = e.by >= 0 && e.by !== i ? e.by : 0; }
  }
  function hud(W, i, t) {
    const me = W.p[i], z = C.zone(W.m, W.t), left = W.p.filter(p => !p.dead).length, sec = Math.ceil(z.left), k = [left, me.kills, me.ammo, me.max, me.pow, me.dead, z.moving, sec, W.t < 0].join();
    if (k !== v.hud) {
      v.hud = k; const b = (n, x) => { const p = el('p'); p.append(el('b', '', n), x); return p; }, c = el('p', z.moving ? 'hot' : '', W.t < 0 ? '円はあとで縮みます' : !z.left ? '円がなくなった！' : z.moving ? '円が縮んでいる　' + sec : '円が縮むまで　' + sec);
      $('thud').replaceChildren(b(left, '台 残り'), b(me.kills, '台 倒した'), c); const a = $('taim'); a.classList.toggle('empty', !me.ammo); $('tctl').classList.toggle('out', me.dead); const st = Math.min(me.pow, me.ammo); a.querySelector('b').dataset.n = '★'.repeat(st) + '●'.repeat(me.ammo - st) + '○'.repeat(Math.max(0, me.max - me.ammo));
    }
    const out = !me.dead && W.t > 0 && Math.hypot(me.x - z.x, me.y - z.y) > z.r, n = A.note || (W.t < 0 ? 'よーい ' + Math.ceil(-W.t) : now() < v.noteT ? v.note : out ? '円の外！　あと' + Math.max(1, Math.ceil(C.BURN - me.burn)) : me.dead && v.eye >= 0 ? who(watch(W)) + 'を観戦中　タップで切りかえ' : '');
    $('ttell').className = out ? 'hot' : me.dead ? 'sm' : ''; if ($('ttell').textContent !== n) $('ttell').textContent = n;
  }
  // 脱落したあとに見る戦車
  const watch = W => { const l = W.p.map((p, j) => j).filter(j => !W.p[j].dead); if (!l.length) return Math.max(0, meI()); if (v.eyeSet) { v.eyeSet = false; v.eye = l[(l.findIndex(j => j >= v.eye) + l.length) % l.length]; } if (!l.includes(v.eye)) v.eye = l[0]; return v.eye; };

  // ---- オンライン ----
  const mesh = () => net || (net = P2P.make(A.me, A.send, (id, m) => receive(m, id)));
  function receive(m, direct) {
    if (m.t === 'rtc') { if (A.host ? A.s.players.some(p => p.id === m.from) : A.s.players[0] && A.s.players[0].id === m.from) mesh().signal(m, A.host); return; }
    if (A.host) {
      if (m.t !== 'in' || A.s.phase !== 'play' || m.g !== A.s.seed) return; const id = direct || m.id, o = v.inp[id]; if (![m.n, m.x, m.y, m.b, m.a, m.f, m.fa, m.T].every(Number.isFinite) || (o && !(m.n > o.n))) return;
      v.inp[id] = { n: m.n, x: m.x, y: m.y, b: m.b, a: m.a, f: m.f, fa: m.fa, T: m.T, at: now(), done: o ? o.done : 0 }; return;
    }
    // 直接つながっている間は、中継で来た分は使わない
    if (m.t !== 'w' || m.g !== A.s.seed || A.s.phase !== 'play' || v.g !== m.g || !v.gw || !(m.n > v.lastN) || !C.okPack(m, v.gw.p.length) || (!direct && net && A.s.players[0] && net.up(A.s.players[0].id))) return;
    const t = now(), o = t - m.T; v.lastN = m.n; v.off = v.off == null || o < v.off || o > v.off + 1 ? o : v.off + (o - v.off) * .02; v.lag = direct ? .08 : .3; v.last = m; v.buf.push(m); if (v.buf.length > 24) v.buf.shift();
    const mine = v.own && { x: v.own.x, y: v.own.y }; C.unpack(v.gw, m); if (mine && meI() >= 0 && !v.gw.p[meI()].dead) Object.assign(v.gw.p[meI()], mine); m.e.forEach(e => { if (e && e.n > v.seen) { v.seen = e.n; if (meI() >= 0) event(e, t); } });
  }
  function hostSend(W, t, quick) {
    if (!A.online) return; const others = A.s.players.filter(p => p.id !== A.me && !p.out && A.s.ids.includes(p.id)); if (!others.length) return; let M; const msg = () => M || (M = Object.assign({ t: 'w', g: A.s.seed, n: ++v.seq }, C.pack(W, v.log.filter(e => W.t - e.T < 1.3))));
    if (t - v.sentP > .045) { v.sentP = t; others.forEach(p => { if (mesh().up(p.id)) net.to(p.id, msg()); }); } if (t - v.sentR > (quick ? .12 : .24) && others.some(p => !mesh().up(p.id))) { v.sentR = t; A.send(msg()); }
  }
  function guestSend(t, T, p) {
    const h = A.s.players[0], up = h && net && net.up(h.id), r = x => +x.toFixed(3), o = { x: r(p.x), y: r(p.y), b: r(p.b), a: r(p.a), f: shots, fa: r(shotA) }, k = JSON.stringify(o); if (t - v.inAt < (up ? .04 : k === v.inKey ? .5 : .2)) return; v.inAt = t; v.inKey = k;
    const m = Object.assign({ t: 'in', id: A.me, g: A.s.seed, n: ++v.seq, T: r(T) }, o); if (!(up && net.to(h.id, m))) A.send(m);
  }
  // ゲスト：自分の戦車は自分で動かして送る。ほかの戦車は、届いた記録の間をつないでなめらかに動かす
  function follow(t, dt) {
    const W = v.gw, i = meI(), m = v.last; W.t = Math.max(m.T, Math.min(m.T + .8, t - v.off)); const at = t - v.off - v.lag; let k = v.buf.length - 1; while (k > 0 && v.buf[k].T > at) k--; const p = v.buf[k], q = v.buf[k + 1] || p, f = q.T > p.T ? Math.max(0, Math.min(1, (at - p.T) / (q.T - p.T))) : 0;
    W.p.forEach((a, j) => { if (j === i && !a.dead) return; const x = p.p[j], y = q.p[j]; a.x = x[0] + (y[0] - x[0]) * f; a.y = x[1] + (y[1] - x[1]) * f; a.b = x[2] + C.turn(y[2] - x[2]) * f; a.a = x[3] + C.turn(y[3] - x[3]) * f; });
    const me = W.p[i]; if (!me.dead) { if (W.t >= 0 && !W.over) { const d = drive(); C.drive(W, i, d.go, d.mag, dt); } me.a = turret(me); v.own = me; } guestSend(t, W.t, me);
  }
  function finish(W) {
    const s = A.s, id = s.ids[W.winner], p = s.players.find(q => q.id === id); s.res = { win: W.winner, t: W.t, p: W.p.map(q => ({ rank: q.rank, kills: q.kills })) }; if (p) p.win++; s.phase = 'over'; A.push();
  }
  function run(W, dt, t) {
    acc += dt; const i = meI(); let quick = false;
    while (acc >= DT && !W.over) {
      acc -= DT; const inp = W.p.map((p, j) => {
        const q = A.s.players.find(x => x.id === A.s.ids[j]); p.cpu = !q || !!q.cpu || !!q.out;      // 抜けた人の戦車は CPU が引き継ぐ
        if (p.cpu) { p.see = null; return null; } if (j === i) { const d = drive(), o = { go: d.go, mag: d.mag, a: turret(p) }; if (shots) { shots = 0; o.fire = true; o.fa = shotA; } return o; }
        const o = v.inp[q.id]; if (!o) return null; p.see = t - o.at < 1.2 ? o.T : null; const f = o.f > o.done; o.done = Math.max(o.done, o.f); return { x: o.x, y: o.y, b: o.b, a: o.a, fire: f, fa: o.fa };
      });
      C.step(W, DT, inp); W.ev.forEach(e => { quick = true; event(e, t); v.log.push(Object.assign({}, e, { n: ++v.en, T: W.t })); }); if (v.log.length > 80) v.log.splice(0, 40);
    }
    hostSend(W, t, quick); const human = W.p.some((p, j) => !p.dead && !p.cpu); if (W.over && !v.end) v.end = t + 1.8;
    // 人が全員やられたら、残りの CPU は早送りで決着させる
    if (!human && !W.over) { v.alone = v.alone || t + 4; if (t > v.alone) { for (let k = 0; k < 24000 && !W.over; k++) C.step(W, 1 / 30, []); v.end = t + .3; } } if (v.end && t > v.end) finish(W);
  }

  function frame(t) {
    const dt = Math.min(.1, t - last); last = t; const cv = $('cg');
    if (A.online && t - tickAt > .5) { tickAt = t; if (A.host) mesh().want(A.s.players.filter(p => p.id !== A.me && !p.out).map(p => p.id)); if (net) net.ping(); }
    const play = playing(), after = A.mode !== 'menu' && A.s.phase === 'over' && w() && meI() >= 0;
    if (!play && !after) {
      let W = show.w; if (W.over) { W = show.w = C.make(Math.random() * 1e9, Array(6).fill(true)); show.cam = null; } C.step(W, Math.min(dt, .05), []); W.ev.forEach(e => show.fx.push(Object.assign({}, e, { at: t }))); show.fx = show.fx.filter(e => t - e.at < 3);
      const f = W.p.find(p => !p.dead) || W.p[0]; show.cam = show.cam || { x: f.x, y: f.y }; const k = Math.min(1, dt * 2.5); show.cam.x += (f.x - show.cam.x) * k; show.cam.y += (f.y - show.cam.y) * k; return Carton.draw(cv, { w: W, me: -1, t: W.t, time: t, fx: show.fx, cam: show.cam });
    }
    if (play && !(!A.online && $('how').open)) { if (A.host) run(w(), dt, t); else if (v.last) follow(t, dt); }
    const W = w(), i = meI(), me = W.p[i]; v.fx = v.fx.filter(e => t - e.at < (e.t === 'kill' ? 20 : 1.5)); if (play && A.s.phase === 'play' && $('thud')) hud(W, i, t);
    const f = me.dead && v.eye >= 0 ? W.p[watch(W)] : me; v.cam = v.cam || { x: f.x, y: f.y }; const k = Math.min(1, dt * (me.dead ? 4 : 9)); v.cam.x += (f.x - v.cam.x) * k; v.cam.y += (f.y - v.cam.y) * k;
    Carton.draw(cv, { w: W, me: i, t: W.t, time: t, fx: v.fx, cam: v.cam, aim: play && !me.dead && !W.over ? aiming() : null, names: W.p.map((p, j) => who(j)), map: play, top: 52 });
  }
  const clear = () => { v = blank(); L = Rr = null; keys = {}; mouse = null; acc = 0; shots = 0; };
  return {
    id: 'tank', title: 'ダンボール戦車', lead: '円の中で、最後の1台になれ！', look: 'tk', core: C, max: 8, fills: () => !!A.s.bots, cpus: [3, 7], soloText: 'CPU 3台か7台と対戦', noLocal: true, rule: () => '',
    color: (p, i) => Carton.COLORS[i], stat: p => '勝ち ' + p.win, valid: s => s.phase === 'lobby' || (Array.isArray(s.ids) && Number.isFinite(s.seed) && Number.isInteger(s.n) && s.n > 1 && s.n < 9 && (s.phase !== 'over' || !!(s.res && Array.isArray(s.res.p) && Number.isFinite(s.res.t)))),
    // 部屋を作った人だけが決める：足りない分を CPU で埋めるか
    option: () => ({ text: 'CPU：' + (A.s.bots ? A.s.bots + '台になるまで入れる' : '入れない'), small: '押すと切りかわります', next: () => { A.s.bots = { 0: 4, 4: 8, 8: 0 }[A.s.bots || 0]; } }),
    wire: s => Object.assign({}, s, { w: undefined }), receive, reset: () => { clear(); if (net) net.close(); net = null; }, busy: () => false, sig: () => [A.s.seed, A.s.bots].join(), shown: () => null, arrived() {}, idle() {}, get world() { return w(); },
    turn: () => {
      if (v.g !== A.s.seed) { clear(); v.g = A.s.seed; $('panel').replaceChildren(); if (!A.host) v.gw = C.make(A.s.seed, Array(A.s.n).fill(false)); }
      if (meI() < 0) { A.say(''); A.panel(el('p', '', '対戦中です。\n次の回から参加します')); } else controls();
    }, frame,
    result: () => {
      const { res, ids } = A.s, i = meI(), p = res.p[i], win = res.win === i, idx = A.s.players.map(q => ids.indexOf(q.id)); if (!p) return { head: who(res.win) + 'の勝ち！', text: '', won: () => false, long: false }; if (win) [523, 659, 784, 1046].forEach((f, n) => beep(f, .2, f, 'triangle', n * .13, .12));
      return { head: win ? 'あなたの勝ち！' : p.rank + '位', text: (win ? '最後の1台まで生き残った' : who(res.win) + 'の勝ち') + '\n倒した戦車 ' + p.kills + '台', long: res.t >= 15, few: 'コインは15秒以上の対戦でもらえます', won: j => idx[j] === res.win };
    }
  };
};

// どうぶつスパイの進行と操作（スティックと射撃ボタン）
(window.Games = window.Games || {}).spy = A => {
  const C = Spy, { $, el, now, beep } = A, DT = 1 / 60;
  const show = { w: C.make(5, []), t: 0 };                          // メニューの後ろで歩いている動物
  let v = {}, stick = null, keys = {}, acc = 0, last = 0;
  const blank = () => ({ fx: [], note: '', noteT: 0, end: 0, cam: null, hud: '' });
  const w = () => A.s.w, meI = () => A.s.players.findIndex(p => p.id === A.me), playing = () => A.mode !== 'menu' && A.s.phase === 'play' && !!w();
  const tell = (t, sec = 2.6) => { v.note = t; v.noteT = now() + sec; };

  // ---- 操作 ----
  function dir() {      // 進む向き。スティックを少しだけ倒すと、向きだけ変わる
    const x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    if (x || y) return Math.atan2(y, x); if (!stick) return null; const d = Math.hypot(stick.dx, stick.dy), g = Math.atan2(stick.dy, stick.dx); return d < 7 ? null : d < 22 ? { face: g } : g;
  }
  function shoot() { if (!playing() || $('how').open) return; const p = w().p[meI()]; if (p.out) return; if (p.ammo < 1) { beep(180, .08, 120); return tell('弾がない！ミッションで増やそう', 1.6); } C.fire(w(), meI()); }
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
    const i = meI(), mine = e.by === i, W = w(), me = W.p[i];
    if (['shot', 'kill', 'wrong'].includes(e.t)) v.fx.push(Object.assign({ at: t }, e));
    if (e.t === 'shot') { const far = Math.min(1, C.dist(e, W.a[me.a]) / 700); beep(700, .18, 60, 'sawtooth', 0, .12 * (1 - far * .7)); }
    if (e.t === 'mission' && !me.out) { beep(880, .1); beep(1175, .2, 1175, 'square', .12); if (e.all) tell('全員が同じ場所に集まる！'); }
    if (e.t === 'done' && mine) { beep(784, .1); beep(1046, .2, 1046, 'square', .1); tell('成功！弾が1発増えた'); }
    if (e.t === 'miss' && mine) tell('間に合わなかった！変装がはがれた');
    if (e.t === 'bare' && mine) beep(400, .4, 150, 'sawtooth');
    if (e.t === 'wrong' && mine) tell('本物だった！変装がはがれた');
    if (e.t === 'kill') { beep(500, .3, 90); if (e.who !== i) tell(C.SPECIES[e.sp] + 'のスパイが脱落' + (mine ? '！お見事' : '')); else tell(C.SPECIES[W.p[e.by].sp] + 'のスパイに見つかった…', 4); }
  }
  function hud() {
    const W = w(), i = meI(), me = W.p[i], ms = me.ms, k = [W.p.map(p => p.out), me.ammo].join();
    if (k !== v.hud) {
      v.hud = k; $('left').replaceChildren(...W.p.map((p, j) => { const l = el('li', (p.out ? 'out ' : '') + (j === i ? 'me' : '')), c = el('canvas'); Forest.face(c, p.sp, p.out); l.append(c, el('span', '', j === i ? 'あなた' : p.out ? '脱落' : C.SPECIES[p.sp])); return l; }));
      const f = $('fire'); f.classList.toggle('empty', !me.ammo); f.lastChild.textContent = '●'.repeat(me.ammo) + '○'.repeat(C.AMMO_MAX - me.ammo); f.setAttribute('aria-label', '撃つ　弾 ' + me.ammo + '発');
    }
    const next = Math.ceil(W.next - W.t), t = me.out ? '' : W.t >= C.FINAL ? '最終決戦！全員の変装がはがれた' : ms ? (ms.all ? '全員集合：' : 'ミッション：') + C.SPOTS[ms.s].name + 'で' + C.HOLD + '秒止まる　あと' + Math.max(0, Math.ceil(ms.end - W.t)) : '次のミッションまで ' + Math.max(0, next);
    if ($('ms').textContent !== t) $('ms').textContent = t; $('ms').className = ms || W.t >= C.FINAL ? 'on' : ''; const n = now() < v.noteT ? v.note : W.t < 6 ? 'あなたは' + C.SPECIES[me.sp] + '。本物のふりをして歩こう' : ''; if ($('tell').textContent !== n) $('tell').textContent = n;
  }
  function frame(t) {
    const dt = Math.min(.1, t - last); last = t;
    if (!playing() && !(A.s.phase === 'over' && w())) { show.t += dt; if (show.w.t > 40) show.w = C.make(Math.random() * 1e9, []); show.w.over = false; C.step(show.w, dt, []); show.w.over = false; return Forest.draw($('cg'), { w: show.w, me: null, time: t, area: 420000, camera: { x: 450, y: 420 } }); }
    const W = w(), i = meI(), me = W.p[i], my = W.a[me.a];
    if (playing() && !$('how').open) {
      acc += dt; while (acc >= DT) { acc -= DT; const inp = []; inp[i] = dir(); C.step(W, DT, inp); const ev = W.ev; W.ev = []; ev.forEach(e => event(e, t)); W.ev = ev.filter(e => e.t === 'shot'); }
      if (!v.end && (W.over || me.out)) { v.end = t + 1.9; stick = null; keys = {}; }
      if (v.end && t > v.end) { A.s.winner = W.over ? W.winner : null; if (W.winner === i) { A.s.players[i].win++;[523, 659, 784, 1046].forEach((f, n) => beep(f, .2, f, 'triangle', n * .13, .12)); } A.s.phase = 'over'; A.view(); }
      else hud();
    }
    v.fx = v.fx.filter(e => t - e.at < 1.6); v.cam = v.cam || { x: my.x, y: my.y }; v.cam.x += (my.x - v.cam.x) * Math.min(1, dt * 6); v.cam.y += (my.y - v.cam.y) * Math.min(1, dt * 6);
    Forest.draw($('cg'), { w: W, me: i, time: t, fx: v.fx, camera: v.cam, aim: playing() && !me.out && me.ammo > 0 ? C.aim(W, i) : null });
  }
  return {
    id: 'spy', title: 'どうぶつスパイ', lead: '紛れて、見つけて、撃て！', look: 'sp', core: C, cpus: [3], soloText: 'CPUのスパイ3人と対戦', soloOnly: true, rule: () => '',
    color: () => '#26324a', stat: p => '勝ち ' + p.win, valid: () => true, reset: () => { v = blank(); stick = null; keys = {}; acc = 0; }, busy: () => false, sig: () => '', shown: () => null, arrived() {}, idle() {},
    turn: () => { v = blank(); controls(); }, frame,
    result: () => { const W = w(), i = meI(), p = W.p[i], win = W.winner === i; return { head: win ? 'あなたの勝ち！' : p.out ? p.rank + '位' : '引き分け', text: (win ? '最後の1匹まで隠れきった' : p.out ? 'あと' + (p.rank - 1) + '人だった' : '時間切れ') + '\n見つけたスパイ ' + p.hits + '人', won: j => j === W.winner }; }
  };
};

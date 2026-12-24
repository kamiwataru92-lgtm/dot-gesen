// シーソーの進行と見せ方
(window.Games = window.Games || {}).seesaw = A => {
  const C = Core, { $, el, now, beep } = A, TURN = 12, FALL = .34, SETTLE = .75;
  // 見た目の状態。items は今シーソーに乗って見えている分
  const blank = () => ({ tk: 0, items: [], ang: 0, t0: now(), fall: null, boom: null, over: false });
  let v = blank(), cpuGoal = null, lastSec = 0;
  C.KINDS.forEach((k, i) => { const d = el('div'), c = el('canvas'); Skins.icon(c, i, 0); d.append(c, el('div', '', k.name), el('div', '', '重さ' + k.w)); $('book').append(d); });
  const busy = () => v.tk !== A.s.tk;
  const DEMO = [{ c: -5, k: 1, by: 0 }, { c: -3, k: 0, by: 2 }, { c: -2, k: 2, by: 1 }, { c: 2, k: 4, by: 3 }, { c: 5, k: 0, by: 1 }, { c: -5, k: 0, by: 3 }];

  function button() {
    if ($('btn')) return; A.say(''); const b = el('button', 'big', 'おとす'), c = el('p', '', ''); b.id = 'btn'; b.type = 'button'; c.id = 'cap';
    b.addEventListener('pointerdown', e => { e.preventDefault(); press(); }); b.onclick = press; A.panel(c, b);
  }
  function turn() {
    if (busy()) { A.say(''); if (!$('btn')) button(); $('btn').disabled = true; return; }
    button(); const p = A.cur(); $('btn').disabled = !A.mine() || A.pressed != null;
    $('cap').textContent = A.note || (A.mine() && !p.here ? 'あなたの番！' : p.name + 'の番');
  }
  function press() {
    const s = A.s; if (!$('btn') || busy() || s.phase !== 'play' || !A.mine() || A.pressed != null || $('how').open) return;
    beep(880, .07, 440); A.choose(C.crane(now() - v.t0, s.items.length, s.seed));
  }
  addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !/INPUT/.test(e.target.tagName) && $('btn') && !$('btn').disabled) { e.preventDefault(); press(); } });

  function frame(t) {
    const s = A.s, { mode, host, online } = A;
    // 新しい状態が来たら、落ちる動きを見せてから追いつく
    if (s.phase !== 'lobby' && busy() && !v.fall && !v.hold) {
      A.pressed = cpuGoal = null;
      if (s.last && s.items.length === v.items.length + 1) { v.fall = { k: s.last.k, c: s.last.c, by: s.last.by, t0: t, p: 0 }; v.shown = { phase: 'play', turn: s.last.by }; }
      else { const o = s.phase === 'over'; v.items = s.items.slice(); v.boom = null; v.over = o; if (o) v.boom = { t0: t - 2, side: Math.sign(C.tilt(s.items)) || 1 }; v.tk = s.tk; v.t0 = t; v.shown = null; }
      A.refresh();
    }
    if (v.fall) {
      v.fall.p = Math.min(1, (t - v.fall.t0) / FALL);
      if (v.fall.p === 1) {
        const f = v.fall; v.items = v.items.concat({ k: f.k, c: f.c, by: f.by }); v.fall = null; v.hold = t + SETTLE; v.bump = t;
        if (s.phase === 'over' && s.items.length === v.items.length) { v.boom = { t0: t + .3, side: Math.sign(C.tilt(v.items)) || Math.sign(f.c) }; v.hold = t + 1.7; beep(300, .9, 40, 'sawtooth', .3, .08); beep(120, .5, 30, 'square', .5, .08); }
        else { beep(200 - f.k * 25, .12, 70, 'square', 0, .08); if (C.limit(v.items.length) < C.limit(v.items.length - 1)) { A.say('ネジがゆるんだ！'); beep(900, .1, 500, 'square', .2); beep(700, .1, 300, 'square', .35); v.hold = t + 1.3; } }
      }
    }
    if (v.hold && t >= v.hold) { v.hold = 0; if (s.items.length <= v.items.length || s.phase === 'lobby') { v.tk = s.tk; v.shown = null; v.t0 = t; } A.refresh(); if (s.phase === 'play' && !busy() && A.mine()) beep(660, .08, 990); }
    const lim = C.limit(v.items.length), val = C.tilt(v.items), go = v.boom && t > v.boom.t0;
    v.ang += ((go ? v.boom.side * 1.5 : Math.max(-1.2, Math.min(1.2, val / lim))) - v.ang) * .16;
    const live = mode !== 'menu' && s.phase === 'play' && !busy(); let col = null, k = null, u = null;
    if (live) {
      const p = A.cur(), el_ = t - v.t0; u = A.pressed != null ? C.COLS.indexOf(A.pressed) + .5 : C.craneU(el_, s.items.length, s.seed); col = C.COLS[Math.min(11, Math.floor(u))]; k = C.kind(s.seed, s.items.length);
      if (host && p.cpu) { if (cpuGoal == null) cpuGoal = C.think(s, Math.random); if (el_ > 1 && col === cpuGoal) A.act(col); }
      const left = Math.ceil(TURN - el_);
      if (A.mine() && A.pressed == null) { if (left <= 5 && left !== lastSec && left > 0) beep(500, .05); if ($('cap')) $('cap').textContent = A.note || (p.here ? p.name + 'の番' : 'あなたの番！') + (left <= 5 ? ' あと' + Math.max(0, left) : ''); if (el_ > TURN) press(); }
      else if (online && host && el_ > TURN + 4) A.act(col);      // 反応がない人の分は審判が落とす
      lastSec = left;
    } else if (v.fall) { col = v.fall.c; u = C.COLS.indexOf(col) + .5; }
    else if (mode === 'menu') { col = C.crane(t, 0, 7); k = Math.floor(t / 3) % 5; }
    const m = mode === 'menu' || s.phase === 'lobby', sway = Math.sin(t * 1.4);
    Seesaw.draw($('cg'), { skins: m ? [] : s.players.map(p => p.eq || []), who: v.fall ? v.fall.by : s.turn, time: t, bare: m, u: m && mode !== 'menu' ? null : u, items: m ? DEMO : v.items, ang: m ? sway * .35 : v.ang + (v.bump && t - v.bump < .5 ? Math.sin((t - v.bump) * 30) * .12 * (1 - (t - v.bump) * 2) : 0), val: m ? sway * 7 : val, lim: m ? 20 : lim,
      craneCol: m && mode !== 'menu' ? null : col, k, wait: !live || !A.mine(), fall: v.fall, boom: go && !m ? { t: t - v.boom.t0, side: v.boom.side } : null, shake: go && !m && t - v.boom.t0 < .4 });
  }
  return {
    id: 'seesaw', title: 'シーソー', lead: '崩したら負け！', look: 'sw', core: C, cpus: [2], soloText: 'CPU 2人と対戦', rule: () => '',
    color: (p, i) => Seesaw.TEAM[i], stat: p => '負け ' + p.loss, valid: () => true,
    reset: () => { v = blank(); cpuGoal = null; }, busy, sig: () => '', shown: () => busy() && v.shown,
    arrived: () => { if (A.s.tk < v.tk) v.tk = -1; },
    idle: () => { if (busy()) { v.tk = A.s.tk; v.items = []; v.boom = v.fall = null; v.over = false; } },
    turn, frame,
    preview: (cv, t) => Seesaw.draw(cv, { time: t, items: DEMO, ang: Math.sin(t * 1.4) * .35, val: 0, lim: 20, craneCol: null, cover: true }),
    result: () => { const s = A.s, p = s.players[s.loser] || { name: '？' }; return { msg: (s.why === 'stack' ? '積みすぎ！\n' : '崩れた！\n') + p.name + 'の負け', text: s.items.length - 1 + '個まで乗りました', next: p.name + 'から始まります', won: i => i !== s.loser }; }
  };
};

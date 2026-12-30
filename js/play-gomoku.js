// 五目並べの進行と見せ方
(window.Games = window.Games || {}).gomoku = A => {
  const C = Gomoku, { $, el, now, beep } = A, TURN = 30, HURRY = 10;      // 時間制限はオンラインだけ
  // n: 見えている石の数  aim: 置こうとしている場所
  const blank = () => ({ tk: 0, n: 0, t0: now(), pop: -9, hold: 0, aim: null, sec: 0 });
  let v = blank(), down = null;
  const busy = () => v.tk !== A.s.tk, live = () => A.mode !== 'menu' && A.s.phase === 'play' && !busy();
  const open = () => live() && A.mine() && A.pressed == null && !$('how').open;
  const free = c => c != null && !A.s.items.some(i => i.c === c);
  const DEMO = [[112, 0], [113, 1], [98, 2], [126, 3], [96, 0], [127, 1], [111, 2], [128, 0], [97, 1], [125, 2], [84, 3], [80, 0], [141, 3], [142, 2], [95, 1], [83, 3]].map(([c, k]) => ({ c, k }));

  function caption() {
    const s = A.s, p = A.cur(), left = Math.max(0, Math.ceil(TURN - (now() - v.t0)));
    return A.note || (A.mine() && !p.here ? 'あなたの番！' : p.name + 'の番') + '（' + C.COLORS[p.k] + '）' + (A.online && live() && left <= HURRY ? ' あと' + left : '') + '\n' + s.need + 'つ並べたら勝ち';
  }
  function button() {
    A.say(''); if ($('put')) return; const b = el('button', 'key main', ''), c = el('p', 'cap', ''); b.id = 'put'; b.type = 'button'; c.id = 'cap'; b.onclick = put; A.panel(c, b);
  }
  function turn() {
    button(); const s = A.s, b = $('put'), ok = open(), c = caption();
    if (s.phase === 'play' && $('cap').textContent !== c) $('cap').textContent = c;
    b.disabled = !ok || !free(v.aim); b.textContent = A.pressed != null ? '置いています…' : !ok ? '待っています' : free(v.aim) ? 'ここに置く' : '盤をタッチして場所を選ぶ';
  }
  function aim(c) { if (c === v.aim) return; v.aim = c; if (c != null) beep(900, .02, 900, 'triangle', 0, .04); A.view(); }
  function put() { if (open() && free(v.aim)) { const c = v.aim; v.aim = null; A.choose(c); } }

  // 指は「えらぶ→もう一度タッチかボタン」、マウスはそのままクリックで置く
  const cv = $('cg'), at = e => Goban.pick(cv, e.clientX, e.clientY, A.s.size), on = () => $('put') && open();
  cv.addEventListener('pointerdown', e => { if (!on() || e.button) return; const c = at(e); down = { id: e.pointerId, same: e.pointerType === 'mouse' || c === v.aim, c }; aim(c); });
  cv.addEventListener('pointermove', e => { if (!on() || (e.pointerType !== 'mouse' && !down)) return; const c = at(e); if (down && c !== down.c) down.same = false; aim(c); });
  cv.addEventListener('pointerup', e => { if (down && down.id === e.pointerId && down.same && on()) put(); down = null; });
  cv.addEventListener('pointercancel', () => { down = null; });
  addEventListener('keydown', e => {
    if (!on() || e.target.tagName === 'INPUT') return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], z = A.s.size;
    if (d) { e.preventDefault(); const c = v.aim == null ? (z * z - 1) / 2 : v.aim, lim = x => Math.max(0, Math.min(z - 1, x)); aim(v.aim == null ? c : lim(Math.floor(c / z) + d[1]) * z + lim(c % z + d[0])); }
    else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); put(); }
  });

  function frame(t) {
    const s = A.s;
    // 新しい石が来たら、置く動きを見せてから次の番へ進む
    if (s.phase !== 'lobby' && busy() && !v.hold) {
      A.pressed = null; v.aim = null; const one = s.last && s.items.length === v.n + 1; v.n = s.items.length; v.hold = t;
      if (one) { v.pop = t; v.hold = t + (s.line ? 1.7 : .35); beep(1500, .035, 500, 'triangle', 0, .22); beep(240, .05, 120, 'square', 0, .05); if (s.line) [523, 659, 784, 1046].forEach((f, i) => beep(f, .16, f, 'triangle', .35 + i * .13, .12)); }
      A.refresh();
    }
    if (v.hold && t >= v.hold) { v.hold = 0; if (s.items.length === v.n) { v.tk = s.tk; v.t0 = t; } A.refresh(); if (open()) beep(660, .08, 990); }
    if (live()) {
      const p = A.cur(), past = t - v.t0;
      if (A.host && p.cpu) { if (past > .6) A.act(C.think(s, Math.random)); }
      else if (A.online) {
        const left = Math.ceil(TURN - past); if (left !== v.sec) { v.sec = left; if (left <= HURRY && $('put')) { turn(); if (left > 0 && left <= 5 && A.mine()) beep(500, .05); } }
        if (past > TURN && open()) A.choose(C.hurry(s, Math.random));
        else if (A.host && past > TURN + 4) A.act(C.hurry(s, Math.random));      // 反応がない人の分は審判が置く
      }
    }
    if (A.mode === 'menu' || s.phase === 'lobby') return Goban.draw(cv, { size: 15, items: DEMO, time: t });
    const p = A.cur();
    Goban.draw(cv, { size: s.size, items: s.items.slice(0, v.n), time: t, pop: t - v.pop, last: s.last && s.last.c, line: s.line && s.items.length === v.n ? s.line : null, aim: open() && free(v.aim) ? v.aim : A.pressed, k: p && p.k });
  }
  const rule = n => (n > 1 ? C.RULE[n].need + 'つで勝ち' : '');
  return {
    id: 'gomoku', title: '五目並べ', lead: '先に並べたら勝ち！', look: 'go', core: C, bots: true, cpus: [1, 2, 3], soloText: 'CPU 1〜3人と対戦', rule,
    color: (p, i) => Goban.INK[A.s.phase === 'lobby' || p.k == null ? i : p.k], stat: p => '勝ち ' + p.win,
    valid: s => Object.values(C.RULE).some(r => r.size === s.size && r.need === s.need) && s.items.every(i => i && Number.isInteger(i.c) && C.COLORS[i.k]),
    reset: () => { v = blank(); down = null; }, busy, sig: () => v.aim, shown: () => null,
    arrived: () => { if (A.s.tk < v.tk) v.tk = -1; },
    idle: () => { if (busy()) { v = blank(); v.tk = A.s.tk; } },
    turn, frame,
    result: () => {
      const s = A.s, w = s.players[s.winner], f = s.players[s.opener];
      return { head: s.why === 'draw' ? '引き分け' : (w ? w.name : '？') + 'の勝ち！', text: s.items.length + '手で' + (s.why === 'draw' ? '終わりました' : '決まりました'), next: f && f.name + 'が黒で始まります', won: i => s.why !== 'draw' && i === s.winner };
    }
  };
};

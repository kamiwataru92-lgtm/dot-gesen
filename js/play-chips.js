// 爆弾チップスの進行と見せ方。塗る（全員同時）→ 順番に食べる
(window.Games = window.Games || {}).chips = A => {
  const C = Chips, { $, el, now, beep } = A, HIDE = 40, TURN = 20, HURRY = 8, FLY = .45, BITE = 1.75;      // 時間制限はオンラインだけ。BITE: 食べてから結果が出るまで
  // mine: 自分が塗った場所  sel: 塗ろうとしている場所  pass: 1台で遊ぶとき、画面を見てよい人が替わる前
  const blank = () => ({ tk: 0, n: 0, g: null, t0: now(), hold: 0, eat: null, told: false, aim: null, sel: [], mine: null, pass: true, sentAt: 0, sec: 0 });
  let v = blank(), down = null, demo = 0;
  const cv = $('cg'), meI = () => A.s.players.findIndex(p => p.id === A.me && !p.out), busy = () => v.tk !== A.s.tk, name = i => A.s.players[i] ? A.s.players[i].name : '？';
  // 今、この画面で塗る人（いなければ -1）
  function painter() { const s = A.s; if (A.mode === 'menu' || s.phase !== 'play' || s.stage !== 'hide') return -1; const l = s.players.findIndex((p, i) => p.here && !s.hide[C.target(s, i)]); if (l >= 0) return l; const i = meI(); return i >= 0 && i < s.hide.length && !s.hide[C.target(s, i)] && !v.mine ? i : -1; }
  const local = () => !!(A.s.players[0] && A.s.players[0].here), painting = () => painter() >= 0 && !(local() && v.pass) && !$('how').open;
  const live = () => A.mode !== 'menu' && A.s.phase === 'play' && A.s.stage === 'eat' && !busy(), open = () => live() && A.mine() && A.pressed == null && !$('how').open;
  const free = c => c != null && A.s.plate[A.s.turn] && A.s.plate[A.s.turn][c] === 0, revealed = () => !v.eat || now() - v.eat.at >= BITE;
  const hits = i => (A.s.hits[i] || 0) - (busy() && A.s.last && A.s.last.p === i && A.s.last.hot && !revealed() ? 1 : 0);      // 結果が出るまでは数を増やさない

  function submit() {
    const i = painter(), l = v.sel.slice(); if (i < 0 || !C.okHide(l)) return; beep(180, .16, 420, 'triangle', 0, .15); v.sel = []; v.aim = null; if (!local()) v.mine = l; else v.pass = true;
    if (A.host) { C.put(A.s, i, l); A.push(); } else { v.sentAt = 0; A.refresh(); }
  }
  function eat() { if (open() && free(v.aim)) { const c = v.aim; v.aim = null; A.choose(c); } }
  const eating = () => { const l = A.s.last; return !l ? '…' : name(l.p) + (!v.told ? 'が食べています…' : !l.hot ? 'はセーフ' : l.n >= C.HOT ? 'は脱落！' : 'に激辛' + l.n + 'つ目！'); };
  function turn() {
    const s = A.s; A.say(''); if (!$('bite')) { const c = el('p', 'cap', ''), b = el('button', 'key main', ''); b.id = 'bite'; b.type = 'button'; c.id = 'ccap'; b.onclick = () => { if (local() && v.pass && painter() >= 0) { v.pass = false; v.sel = []; beep(520, .06, 780); A.refresh(); } else if (painting()) submit(); else eat(); }; A.panel(c, b); }
    const left = Math.max(0, Math.ceil((s.stage === 'hide' ? HIDE : TURN) - (now() - v.t0))), hurry = A.online && left <= HURRY && !busy() ? '　あと' + left : ''; let c, t, on = false;
    if (s.phase !== 'play') { c = eating(); t = '待っています'; }
    else if (s.stage === 'hide') {
      const i = painter(), n = C.HOT - v.sel.length;
      if (i < 0) { c = 'ほかの人が塗っています…' + hurry; t = '待っています'; }
      else if (local() && v.pass) { c = name(i) + 'の番\nほかの人は画面を見ないでください'; t = name(i) + 'が見ている'; on = true; }
      else { c = name(C.target(s, i)) + 'の皿に、デスソースを3つ塗る' + hurry + '\nタッチで選ぶ。もう一度タッチで取り消し'; t = n ? 'あと' + n + 'つ選ぶ' : 'この3枚に塗る'; on = !n; }
    } else if (busy() && s.last) { c = eating(); t = '待っています'; }
    else { const p = A.cur() || {}; c = A.mine() && !p.here ? 'あなたの番！' + hurry + '\n自分の皿から1枚食べる' : p.name + 'の番' + hurry + (!p.here && v.mine && s.turn === C.target(s, meI()) ? '\n赤いしずくは、あなたが塗った所' : '\n' + p.name + 'の皿'); on = open() && free(v.aim); t = A.pressed != null ? '食べています…' : !open() ? '待っています' : on ? 'これを食べる' : 'チップスを選ぶ'; }
    if (A.note) c = A.note; if ($('ccap').textContent !== c) $('ccap').textContent = c; const b = $('bite'); b.disabled = !on; b.textContent = t;
  }
  function tap(c) {
    if (c == null) return; if (painting()) { const k = v.sel.indexOf(c); if (k >= 0) { v.sel.splice(k, 1); beep(300, .05, 200, 'triangle', 0, .08); } else if (v.sel.length < C.HOT) { v.sel.push(c); beep(420, .09, 240, 'triangle', 0, .12); } A.refresh(); return; }
    if (open() && free(c) && c !== v.aim) { v.aim = c; beep(900, .03, 900, 'triangle', 0, .05); A.refresh(); }
  }
  const on = () => $('bite') && (painting() || open());
  cv.addEventListener('pointerdown', e => { if (!on() || e.button) return; const c = Snack.pick(cv, e.clientX, e.clientY), same = !painting() && c != null && c === v.aim; tap(c); down = { id: e.pointerId, c, same }; });
  cv.addEventListener('pointerup', e => { if (down && down.id === e.pointerId && down.same && open() && Snack.pick(cv, e.clientX, e.clientY) === down.c) eat(); down = null; }); cv.addEventListener('pointercancel', () => { down = null; });
  addEventListener('keydown', e => {
    if (!on() || /INPUT|BUTTON/.test(e.target.tagName)) return; const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.code];
    if (d) { e.preventDefault(); let c = v.aim == null ? (d > 0 ? -d : 12 - d - (d === -1 ? 1 : 4)) : v.aim; for (let k = 0; k < 12; k++) { c = (c + d + 24) % 12; if (painting() || free(c)) break; } v.aim = c; A.refresh(); }
    else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); if (painting()) { if (v.sel.length === C.HOT && !v.sel.includes(v.aim)) submit(); else tap(v.aim); } else eat(); }
  });
  // 塗った場所は、状態と一緒には配らず、部屋を作った人だけに届ける
  function receive(m) { if (A.host && m.t === 'in' && m.g === A.s.seed && A.s.phase === 'play') { const i = A.s.players.findIndex(p => p.id === m.id && !p.out); if (i >= 0 && C.put(A.s, i, m.h)) A.push(); } }

  function flow(t) {
    const s = A.s; if (v.g !== s.seed && s.phase === 'play' && s.stage === 'hide') { const tk = s.tk; v = blank(); v.g = s.seed; v.tk = tk; A.pressed = null; A.refresh(); }
    if (busy() && !v.hold) {
      A.pressed = null; v.aim = null; const one = s.last && s.items.length === v.n + 1; v.n = s.items.length; v.hold = t;
      if (one) { v.eat = Object.assign({ at: t }, s.last); v.told = false; v.hold = t + BITE + (s.last.hot ? (s.last.n >= C.HOT ? 3 : 1.9) : 1.1); for (let k = 0; k < 6; k++) beep(150 + k % 2 * 30, .05, 90, 'square', FLY + .08 + k * .2, .05); }
      A.refresh();
    }
    if (v.eat && !v.told && t - v.eat.at >= BITE) { v.told = true; if (v.eat.hot) { beep(260, .7, 1100, 'sawtooth', 0, .1); beep(90, .8, 45, 'square', 0, .1); if (navigator.vibrate && v.eat.p === meI()) try { navigator.vibrate(200); } catch { /* ふるえなくても遊べる */ } } else { beep(784, .1, 784, 'triangle', 0, .12); beep(1046, .2, 1046, 'triangle', .1, .12); } A.refresh(); }
    if (v.hold && t >= v.hold) { v.hold = 0; if (s.items.length === v.n) { v.tk = s.tk; v.t0 = t; v.eat = null; } A.refresh(); if (open()) beep(660, .08, 990); }
    if (s.phase !== 'play' || A.mode === 'menu') return; const past = t - v.t0;
    if (s.stage === 'hide') {
      if (!A.online && $('how').open) return; if (A.host) s.players.forEach((p, i) => { if (!s.hide[C.target(s, i)] && ((p.cpu && past > .8 + i * .7) || p.out || (A.online && past > HIDE + 4)) && C.put(s, i, C.fill([], Math.random))) A.push(); });
      if (A.online && past > HIDE && painter() >= 0) { v.sel = C.fill(v.sel, Math.random); submit(); }
      const i = meI(); if (!A.host && v.mine && i >= 0 && s.hide[C.target(s, i)] == null && t - v.sentAt > 1) { v.sentAt = t; A.send({ t: 'in', id: A.me, g: s.seed, h: v.mine }); }      // 届くまで送り直す
    } else if (live()) { const p = A.cur(); if (A.host && p.cpu) { if (past > .9 && !$('how').open) A.act(C.pick(s, Math.random)); } else if (A.online) { if (past > TURN && open()) A.choose(free(v.aim) ? v.aim : C.pick(s, Math.random)); else if (A.host && past > TURN + 4) A.act(C.pick(s, Math.random)); } }
    if (A.online) { const left = Math.ceil((s.stage === 'hide' ? HIDE : TURN) - past); if (left !== v.sec) { v.sec = left; if (left <= HURRY && $('bite') && !busy()) { turn(); if (left > 0 && left <= 5 && on()) beep(500, .05); } } }
  }
  function frame(t) {
    const s = A.s; if (A.mode === 'menu' || s.phase === 'lobby' || !s.plate.length) {
      const k = (t - demo) % 4.2, hot = Math.floor(t / 4.2) % 2, c = Math.floor(t / 4.2) % 12; return Snack.draw(cv, { plate: Array.from({ length: 12 }, (_, i) => i < c || (i === c && k > FLY) ? (i % 2 ? 2 : 1) : 0), eat: { c, k: Math.min(1, k / FLY) }, mood: k < FLY ? 'open' : k < BITE ? 'chew' : c % 2 ? 'hot' : 'safe', k: k < BITE ? k : k - BITE, heat: 0, color: Snack.COLORS[c % 4], time: t, hot });
    }
    flow(t); const e = v.eat, k = e ? t - e.at : 0; let who, o = { time: t, aim: null };
    if (s.stage === 'hide' && s.phase === 'play') { const i = painter(), m = meI(), shut = local() && v.pass; who = i >= 0 ? C.target(s, i) : m >= 0 ? C.target(s, m) : 0; Object.assign(o, { plate: s.plate[who], mood: 'sleep', sel: i >= 0 && !shut ? v.sel : null, aim: i >= 0 && !shut ? v.aim : null, marks: i < 0 ? v.mine : null }); }
    else if (e) { who = e.p; Object.assign(o, { plate: s.plate[who], eat: { c: e.c, k: Math.min(1, k / FLY) }, mood: k < FLY ? 'open' : k < BITE ? 'chew' : e.hot ? 'hot' : 'safe', k: k < BITE ? k : k - BITE, text: k >= BITE ? (e.hot ? (e.n >= C.HOT ? 'アウト！！' : '激辛！！') : 'セーフ') : '' }); }
    else { who = s.phase === 'over' && s.winner != null ? s.winner : s.turn; o.plate = s.plate[who]; o.mood = s.phase === 'over' ? 'safe' : 'idle'; o.k = t; o.scared = hits(who) === C.HOT - 1; o.aim = open() ? v.aim : A.pressed; }
    if (!o.plate) return; const m = meI(); if (s.phase === 'over' && !e) o.marks = Array.isArray(s.hide[who]) ? s.hide[who] : null; else if (s.stage === 'eat' && v.mine && m >= 0 && who === C.target(s, m)) o.marks = v.mine;
    o.heat = e && who === e.p && e.hot ? e.n - 1 : Math.min(3, hits(who)); o.color = Snack.COLORS[who]; Snack.draw(cv, o);
  }
  return {
    id: 'chips', title: '爆弾チップス', lead: 'デスソースを3つ食べたら負け！', look: 'bc', core: C, cpus: [1, 2, 3], soloText: 'CPU 1〜3人と対戦', rule: n => n === 2 ? 'おすすめ' : '',
    color: (p, i) => Snack.COLORS[i], stat: p => { const s = A.s, i = s.players.indexOf(p); return s.phase === 'lobby' || !s.hits.length ? '勝ち ' + p.win : s.phase === 'play' && s.stage === 'hide' ? (s.hide[C.target(s, i)] ? '塗った' : '準備中') : '激辛 ' + '●'.repeat(hits(i)) + '○'.repeat(Math.max(0, C.HOT - hits(i))); },
    down: p => { const i = A.s.players.indexOf(p); return A.s.phase !== 'lobby' && hits(i) >= C.HOT; },
    valid: C.valid, wire: C.wire, receive, busy, sig: () => [v.aim, v.sel.join('.'), v.pass, !!v.mine, v.told, A.s.stage, (A.s.hide || []).map(h => h ? 1 : 0).join('')].join(),
    reset: () => { v = blank(); down = null; }, shown: () => A.s.phase === 'play' && A.s.stage === 'hide' ? { phase: 'play', turn: -1 } : busy() && v.eat ? { phase: 'play', turn: v.eat.p } : null,
    arrived: () => { if (A.s.tk < v.tk) v.tk = -1; }, idle: () => { if (busy()) { v = blank(); v.tk = A.s.tk; } }, turn, frame,
    result: () => { const s = A.s, w = s.ids[s.winner], p = s.players.find(q => q.id === w), i = s.players.indexOf(p), me = p && p.id === A.me && !p.here; return { head: (me ? 'あなた' : p ? p.name : '？') + 'の勝ち！', text: s.why === 'left' ? 'ほかの人が抜けました' : s.items.length + '枚目で決着', next: p && p.name + 'が先に食べます', long: s.items.length >= 5 && s.why !== 'left', few: s.why === 'left' ? '人が抜けて終わったときは、コインは出ません' : 'コインは5枚以上食べてからの決着でもらえます', won: j => j === i }; }
  };
};

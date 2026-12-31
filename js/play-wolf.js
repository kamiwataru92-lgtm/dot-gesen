// ワードウルフの進行と見せ方。言葉を見る → 話し合い → 投票 → 開票 →（ウルフが当てられたら）逆転のチャンス
(window.Games = window.Games || {}).wolf = A => {
  const C = Wolf, { $, el, now, beep } = A;
  // t0・len: 今の場面の始まりと長さ（部屋を作った人）  dead: 終わる時刻（ほかの人）  pass: 1台で遊ぶとき、画面を見てよい人が替わる前  req: 届くまで送り直す知らせ
  const blank = () => ({ g: null, key: '', dom: '', t0: now(), len: 0, dead: 0, pass: true, sel: null, word: '', askAt: 0, req: null, reqAt: 0, sec: -1, said: [], n: 0, talk: {}, chatN: 0, openAt: null });
  let v = blank(); const meI = () => A.s.players.findIndex(p => p.id === A.me && !p.out), name = i => A.s.phase === 'over' && A.s.names ? A.s.names[i] : A.s.players[i] ? A.s.players[i].name : '？', local = () => !!(A.s.players[0] && A.s.players[0].here), playing = () => A.mode !== 'menu' && A.s.phase === 'play';
  // 1台で遊ぶとき、今この画面を使う人
  const holder = () => { const s = A.s; return s.stage === 'see' ? s.ready.indexOf(0) : s.stage === 'vote' ? s.votes.indexOf(null) : s.stage === 'guess' ? s.wolf : -1; };
  const left = () => { const l = A.host ? (v.len ? v.t0 + v.len - now() : 0) : v.dead ? v.dead - now() : 0; return Math.max(0, l); }, timed = () => A.host ? v.len > 0 : v.dead > 0;
  const word = () => A.host ? C.word(A.s, meI()) : v.word, done = q => { const s = A.s, i = meI(); return i < 0 || s.stage !== q.st || (q.q === 'ready' ? !!s.ready[i] : q.q === 'vote' ? s.votes[i] != null : s.phase !== 'play'); };
  // 自分のしたことを伝える
  function tell(q, c) { const s = A.s, i = meI(); if (A.host) { const ok = q === 'ready' ? C.ready(s, i) : q === 'vote' ? C.vote(s, i, c) : i === s.wolf && C.guess(s, c); if (ok) A.push(); return; } v.req = { q, c, st: s.stage }; v.reqAt = 0; A.refresh(); }
  function receive(m) {
    const s = A.s; if (m.g !== s.seed) return;
    if (!A.host) { if (m.t === 'w' && m.id === A.me && typeof m.word === 'string') { v.word = m.word.slice(0, 20); A.refresh(); } return; }
    if (m.t !== 'in' || s.phase !== 'play') return; const i = s.players.findIndex(p => p.id === m.id && !p.out); if (i < 0) return;
    if (m.q === 'word') return A.send({ t: 'w', g: s.seed, id: m.id, word: C.word(s, i) });      // 言葉は、その人あてに別に送る
    if (m.q === 'say' ? Number.isInteger(m.n) && C.say(s, i, m.x, m.n) : m.st === s.stage && (m.q === 'ready' ? C.ready(s, i) : m.q === 'vote' ? C.vote(s, i, m.c) : m.q === 'guess' && i === s.wolf && C.guess(s, String(m.c)))) A.push();
  }
  const btn = (t, fn, main, small) => { const b = el('button', 'key' + (main ? ' main' : ''), t); b.type = 'button'; if (small) b.append(el('small', '', small)); b.onclick = () => { beep(520, .06, 780); fn(b); }; return b; };
  const card = (w, small) => { const c = el('div', 'word' + (small ? ' sm' : '')); c.append(el('span', '', 'あなたの言葉'), el('b', '', w || '…')); return c; }, dead = (t, x) => { const b = btn(t, () => {}, true, x); b.disabled = true; return b; };

  // 場面ごとに画面を組み立てる。同じ場面のあいだは作り直さない（文字を打っている途中で消えないように）
  function turn() {
    const s = A.s, i = local() ? holder() : meI(); A.say(''); const sent = v.req && !done(v.req), mine = i >= 0 && (s.stage === 'see' || s.stage === 'talk' ? !!s.ready[i] : s.votes[i] != null) || !!sent, inn = s.players.filter(p => !p.out).length, got = s.ready.filter((x, k) => x && C.inn(s, k)).length;
    const dom = [s.seed, s.stage, i, mine, v.pass, local() ? '' : word(), A.note, s.stage === 'vote' ? s.players.map(p => p.out ? 1 : 0).join('') : ''].join('|'); if (dom !== v.dom) { v.dom = dom; build(s, i, mine); }
    const c = $('wcnt'); if (c) c.textContent = s.stage === 'talk' ? (mine ? '投票へ進みたい人　' : '') + got + '/' + inn + '人（半分をこえたら投票）' : (s.stage === 'see' ? got : s.votes.filter((x, k) => x != null && C.inn(s, k)).length) + '/' + inn + '人';
    document.querySelectorAll('[data-vote]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.vote === v.sel)); const go = $('wgo'); if (go) { go.disabled = v.sel == null; go.firstChild.data = v.sel == null ? 'だれかを選ぶ' : name(v.sel) + 'に投票する'; } chat();
  }
  function build(s, i, mine) {
    if (A.note) return A.panel(el('p', '', A.note)); if (!local() && i < 0) return A.panel(el('p', '', '対戦中です。\n次の回から参加します')); const cnt = () => { const p = el('p', 'cnt'); p.id = 'wcnt'; return p; };
    if (local() && v.pass && i >= 0 && s.stage !== 'guess') {
      const named = s.stage === 'see' && !s.players[i].win && s.tk < 2, f = named && el('label', '', '名前（なくてもよい）'); if (f) { const n = el('input'); n.id = 'wnm'; n.maxLength = 8; n.placeholder = s.players[i].name; n.autocomplete = 'off'; f.append(n); }
      return A.panel(el('p', 'head', s.players[i].name + 'の番'), el('p', '', 'スマホを受け取ったら、\nほかの人に見えないようにしてください'), f, btn(s.stage === 'see' ? '言葉を見る' : '投票する', () => { const n = f && $('wnm').value.trim().slice(0, 8); if (n) s.players[i].name = n; v.pass = false; v.sel = null; A.view(); A.refresh(); }, true));
    }
    if (s.stage === 'see') return A.panel(card(local() ? C.word(s, i) : word()), el('p', '', '1人だけ、少し違う言葉を持っています。\nそれは自分かもしれません'), mine ? dead('みんなを待っています') : btn('覚えた', () => { if (local()) { v.pass = true; C.ready(s, i); A.push(); A.refresh(); } else tell('ready'); }, true), !local() && cnt());
    if (s.stage === 'talk') {
      const hint = el('p', 'hint'); hint.id = 'whint'; const more = A.host && btn('＋1分', () => { v.len += 60; v.sec = -1; A.push(); });
      if (local()) return A.panel(el('p', 'head', '話し合い'), el('p', '', name(s.first) + 'から順に、自分の言葉について\nひとことずつ話しましょう'), hint, more, btn('投票へ進む', () => { v.len = 0; C.expire(s); v.pass = true; A.push(); A.refresh(); }, true));
      const log = el('ol', 'log'), f = el('form', 'say'), x = el('input'); log.id = 'wlog'; log.setAttribute('aria-live', 'polite'); x.id = 'wsay'; x.maxLength = 40; x.placeholder = 'メッセージ'; x.setAttribute('aria-label', 'メッセージ'); x.autocomplete = 'off'; x.enterKeyHint = 'send'; const b = el('button', 'key', '送る'); f.append(x, b); f.onsubmit = e => { e.preventDefault(); const t = x.value.trim(); if (!t) return; x.value = ''; say(t); }; v.chatN = -1;
      const old = $('wsay'), keep = old && old.value, had = old && document.activeElement === old, r = el('div', 'row'); r.append(...[more, mine ? dead('投票待ち') : btn('投票へ進む', () => tell('ready'), true)].filter(Boolean)); A.panel(card(word(), true), hint, log, f, r, cnt()); if (keep) x.value = keep; if (had) x.focus(); return;
    }
    if (s.stage === 'vote') {
      if (mine) return A.panel(el('p', 'head', '投票しました'), el('p', '', '全員の投票を待っています'), cnt());
      const b = el('div', 'vote'); s.players.forEach((p, k) => { if (k === i || p.out) return; const q = btn(p.name, () => { v.sel = k; turn(); }); q.dataset.vote = k; q.style.setProperty('--c', Flock.COLORS[k]); b.append(q); }); const go = btn('だれかを選ぶ', () => { if (v.sel == null) return; const c = v.sel; v.sel = null; if (local()) { v.pass = true; C.vote(s, i, c); A.push(); A.refresh(); } else tell('vote', c); }, true); go.id = 'wgo';
      return A.panel(el('p', 'head', 'ウルフはだれ？'), b, go, !local() && cnt());
    }
    if (s.stage === 'count') return A.panel(el('p', 'head', '開票'), el('p', '', 'いちばん票の多い人は…'));
    if (!local() && i !== s.wolf) return A.panel(el('p', 'head', 'ウルフは' + name(s.wolf) + '！'), el('p', '', '市民の言葉を当てられたら、逆転されます。\n答えを待っています…'));
    const b = el('div', 'vote'); (s.opts || []).forEach(w => b.append(btn(w, () => { if (local()) { C.guess(s, w); A.push(); } else tell('guess', w); }))); if (sent()) b.querySelectorAll('button').forEach(q => { q.disabled = true; });
    A.panel(el('p', 'head', local() ? 'ウルフは' + name(s.wolf) + '！' : 'ウルフはあなた！'), el('p', '', '市民の言葉はどれ？\n当てれば逆転勝ち'), b);
  }
  const sent = () => !!v.req && !done(v.req);
  function say(x) { const n = ++v.n; if (A.host) { if (C.say(A.s, meI(), x, n)) A.push(); } else { v.said.push({ x, n, k: 0, at: 0 }); chat(); } }
  function chat() {
    const l = $('wlog'); if (!l) return; const s = A.s, i = meI(), all = s.chat.concat(v.said.map(m => ({ p: i, x: m.x, w: 1 }))), k = all.length + ':' + (all.length ? all[all.length - 1].x : '') + v.said.length; if (k === v.chatN) return; const first = v.chatN === -1; v.chatN = k;
    l.replaceChildren(...all.map(m => { const q = el('li', (m.p === i ? 'me' : '') + (m.w ? ' w' : '')); q.style.setProperty('--c', Flock.COLORS[m.p]); q.append(el('b', '', name(m.p)), el('span', '', m.x)); return q; })); if (!all.length) l.append(el('li', 'none', name(s.first) + 'から順に、ひとことずつどうぞ')); l.scrollTop = 1e6; const e = s.chat[s.chat.length - 1]; if (e && !first && e.p !== i) beep(740, .06, 880, 'triangle', 0, .06);
  }

  function flow(t) {
    const s = A.s; if (v.g !== s.seed && s.phase === 'play') { v = blank(); v.g = s.seed; if (!A.host) v.dead = s.left ? t + s.left : 0; A.refresh(); }
    const k = [s.seed, s.stage, s.phase].join(); if (k !== v.key) {
      const was = v.key.split(',')[1]; v.key = k; v.t0 = t; v.sel = null; v.sec = -1; v.req = null;
      if (s.stage === 'talk') s.names = s.players.map(p => p.name); if (s.stage === 'vote') v.pass = true; v.len = s.phase !== 'play' ? 0 : s.stage === 'talk' ? s.mins * 60 : s.stage === 'count' || A.online ? C.SEC[s.stage] : 0;
      if (s.phase === 'play' && was != null) { if (s.stage === 'talk') [523, 659, 784].forEach((f, n) => beep(f, .18, f, 'triangle', n * .11, .1)); if (s.stage === 'vote') { beep(392, .3, 392, 'triangle', 0, .12); beep(330, .5, 330, 'triangle', .25, .12); } if (s.stage === 'count') for (let n = 0; n < 12; n++) beep(150 + n * 9, .07, 120, 'triangle', n * .3, .1); }
      if ((s.stage === 'guess' || s.phase === 'over') && v.openAt == null) { v.openAt = t; beep(300, .9, 620, 'sawtooth', 0, .06); beep(620, .7, 260, 'sawtooth', .9, .06); } if (A.host && A.online) A.push(); A.refresh();
    }
    if (s.phase !== 'play') return;
    if (A.host) { if (s.stage === 'talk') s.talked = Math.round(t - v.t0); if (C.check(s)) return A.push(); if (v.len && t > v.t0 + v.len) { C.expire(s); A.push(); return A.refresh(); } }
    else {
      const i = meI(); if (i >= 0 && !v.word && t - v.askAt > 1) { v.askAt = t; A.send({ t: 'in', q: 'word', id: A.me, g: s.seed }); }
      if (v.req) { if (done(v.req)) { v.req = null; A.refresh(); } else if (t - v.reqAt > 1.2) { v.reqAt = t; A.send(Object.assign({ t: 'in', id: A.me, g: s.seed }, v.req)); } }
      if (v.said.length) { const n = v.said.length; v.said = v.said.filter(m => !s.chat.some(q => q.p === i && q.n >= m.n) && m.k < 6 && s.stage === 'talk'); const m = v.said[0]; if (n !== v.said.length) chat(); if (m && t - m.at > 1) { m.at = t; m.k++; A.send({ t: 'in', q: 'say', id: A.me, g: s.seed, x: m.x, n: m.n }); } }
    }
    const e = s.chat[s.chat.length - 1]; if (e && v.talk.k !== e.p + ':' + e.n) v.talk = { k: e.p + ':' + e.n, p: e.p, at: t };
    const sec = Math.ceil(left()); if (sec !== v.sec) { v.sec = sec; if (timed() && s.stage !== 'count' && sec > 0 && sec <= 5) beep(500, .05); const h = $('whint'); if (h) { const x = '話のたね：' + C.HINTS[(s.seed + Math.floor(Math.max(0, s.mins * 60 - sec) / 25) + 600) % C.HINTS.length]; if (h.textContent !== x) h.textContent = x; } }
  }
  function frame(t) {
    const s = A.s, cv = $('cg'); if (A.mode === 'menu' || s.phase === 'lobby') { const n = Math.floor(t / 5) % 3, k = t % 5; return Flock.draw(cv, { time: t, reveal: k > 2.5 ? k - 2.5 : null, list: [0, 1, 2].map(i => ({ name: '', color: Flock.COLORS[i], wolf: i === n, talk: k < 2.2 && Math.floor(k / .75) === i })) }); }
    flow(t); const c = s.stage === 'count' || s.stage === 'guess' || s.phase === 'over' ? C.tally({ votes: s.votes, players: s.phase === 'over' ? s.votes.map(() => ({})) : s.players }) : null, i = meI(), sec = Math.ceil(left()), hold = local() && playing() ? holder() : -1, show = c && (s.stage !== 'count' ? 99 : (t - v.t0 - .6) / 3.2 * Math.max(1, ...c.n));
    Flock.draw(cv, { time: t, reveal: v.openAt != null && s.wolf != null && !(s.phase === 'over' && s.why === 'left' && !s.words) ? t - v.openAt : null, small: s.stage !== 'talk', hot: timed() && sec <= 10 && s.stage !== 'count',
      top: s.phase !== 'play' ? '' : s.stage === 'talk' ? Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : s.stage === 'count' ? '開票中' : (s.stage === 'see' ? '言葉を確かめよう' : s.stage === 'vote' ? '投票' : '逆転のチャンス') + (timed() ? '　あと' + sec : ''),
      list: s.ids.map((id, k) => { const p = s.phase === 'play' ? s.players[k] : null; return { name: name(k), color: Flock.COLORS[k], me: k === i && !local() && s.phase === 'play' || k === hold, out: p && p.out, wolf: k === s.wolf, votes: c && !s.why ? Math.min(c.n[k], Math.max(0, Math.floor(show))) : null, ok: s.phase === 'play' && (s.stage === 'vote' ? s.votes[k] != null : !!s.ready[k]), first: s.stage === 'talk' && k === s.first, talk: s.stage === 'talk' && v.talk.p === k && t - v.talk.at < 2.5 }; }) });
  }
  return {
    id: 'wolf', title: 'ワードウルフ', lead: 'ひとりだけ、言葉が違う', look: 'ww', core: C, max: C.MAX, min: C.MIN, noSolo: true, sizes: [3, 4, 5, 6, 7, 8], localText: '3〜8人。スマホを回して遊ぶ', cpus: [], rule: () => '',
    color: (p, i) => Flock.COLORS[i], stat: p => '勝ち ' + p.win, valid: C.valid, wire: s => C.wire(s, left()), receive, busy: () => false, reset: () => { v = blank(); }, shown: () => null, idle() {},
    option: () => ({ text: '話し合い：' + A.s.mins + '分', small: '押すと切りかわります', next: () => { A.s.mins = { 2: 3, 3: 5, 5: 2 }[A.s.mins] || 3; } }),
    ownChat: true,
    sig: () => { const s = A.s; return [s.stage, s.mins, (s.ready || []).join(''), (s.votes || []).join('.'), s.chat ? s.chat.map(m => m.p + '.' + m.n).join() : '', v.word, v.pass, sent()].join('|'); },
    arrived: () => { const s = A.s; v.dead = s.phase === 'play' && s.left > 0 ? now() + s.left : 0; }, turn, frame,
    result: () => {
      const s = A.s; if (!s.side) return { head: '中止', text: '人が抜けたので、終わりました', won: () => false, long: false, few: '人が抜けて終わったときは、コインは出ません' };
      const w = s.ids[s.wolf], nm = s.names && s.names[s.wolf] || name(s.wolf), t = C.tally({ votes: s.votes, players: s.votes.map(() => ({})) }), town = s.side === 'town';
      return { head: town ? '市民の勝ち！' : 'ウルフの勝ち！', text: 'ウルフ　' + nm + '「' + s.words[1] + '」\n市民「' + s.words[0] + '」\n' + (t.top !== s.wolf ? (t.top < 0 ? '票が割れて、逃げきった' : 'ほかの人が選ばれた') : town ? (s.guess ? '逆転の答え「' + s.guess + '」は外れ' : '逆転の答えは時間切れ') : '市民の言葉を当てて、逆転！'), long: s.talked >= C.LONG, few: 'コインは' + C.LONG + '秒以上話し合うともらえます', won: j => s.players[j] && s.ids.includes(s.players[j].id) && (s.players[j].id === w) === !town };
    }
  };
};

// どのゲームにも共通の、画面・部屋・進行。ゲームごとの部分は play-*.js にある。オンラインでは部屋を作った人の端末が審判になり、全員に今の状態を配る。
(function () {
  const $ = i => document.getElementById(i), GONE = 11000;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const mem = { get: k => { try { return localStorage.getItem('dg-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('dg-' + k, v); } catch { /* 保存できなくても遊べる */ } } };
  const now = () => performance.now() / 1000, seed = () => Math.floor(Math.random() * 1e9), clean = t => String(t || '').trim().slice(0, 8);
  let me; try { me = sessionStorage.getItem('dg-id'); if (!me) sessionStorage.setItem('dg-id', me = Math.random().toString(36).slice(2, 10)); } catch { me = Math.random().toString(36).slice(2, 10); }

  let G, C, s = {}, mode = 'menu', host = true, link = null, code = '', online = false, note = '';
  let seen = {}, wait = [], pressed = null, hostAt = 0, joinAt = 0, sig = '';

  // ---- 音 ----
  let snd = mem.get('snd') !== '0', ac;
  function beep(f, d = .08, to = f, type = 'square', at = 0, vol = .05) {
    if (!snd) return; try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
    } catch { /* 音が出なくても遊べる */ }
  }
  const sb = document.querySelectorAll('.snd'), sLabel = () => sb.forEach(b => { b.textContent = snd ? '音 オン' : '音 オフ'; });
  sb.forEach(b => { b.onclick = () => { snd = !snd; mem.set('snd', snd ? '1' : '0'); sLabel(); beep(660); }; }); sLabel();
  // 画質の設定。選んだその場で切り替わる
  const gfx = $('gfx'), gName = { normal: 'ふつう', light: '軽い' }, gLabel = () => document.querySelectorAll('.gfxB').forEach(b => { b.textContent = '画質 ' + gName[Quality.mode]; });
  document.querySelectorAll('.gfxB').forEach(b => { b.onclick = () => { gfx.querySelector(`[value=${Quality.mode}]`).checked = true; gfx.showModal(); }; }); gfx.onchange = e => { Quality.mode = e.target.value; gLabel(); beep(660); }; gLabel();
  $('help').onclick = () => $('how').showModal();

  // ---- パネルの部品 ----
  function key(t, fn, main, small) { const b = el('button', 'key' + (main ? ' main' : ''), t); b.type = 'button'; if (small) b.append(el('small', '', small)); b.onclick = () => { beep(520, .06, 780); fn(b); }; return b; }
  const row = (...a) => { const r = el('div', 'row'); r.append(...a); return r; };
  function field(id, label, val, max) { const l = el('label', '', label), i = el('input'); i.id = id; i.value = val; i.maxLength = max; i.autocomplete = 'off'; l.append(i); return l; }
  const panel = (...a) => $('panel').replaceChildren(...a.filter(Boolean));
  const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };

  // ---- メニュー ----
  function reset() { if (link) { if (!host) link.send({ t: 'bye', id: me }); link.close(); } link = null; s = C.fresh(); pressed = null; G.reset(); seen = {}; wait = []; host = true; online = false; sig = ''; code = ''; }
  // place: 今いる場所。home / list / friends / gacha はネオンの入口、game はえらんだゲームの世界
  let place = 'home', listY = 0;
  // ゲーム一覧：続きがある側の端をぼかす。戻ってきたときは、見ていた位置のまま
  const shelf = $('games'), edge = () => { if (place !== 'list') return; listY = shelf.scrollTop; [['--a', listY], ['--b', shelf.scrollHeight - shelf.clientHeight - listY]].forEach(([k, y]) => shelf.style.setProperty(k, Math.max(0, Math.min(44, y)) + 'px')); };
  shelf.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge);
  function go(to) {
    place = to; const game = to === 'game';
    $('hub').hidden = game || to === 'gacha'; $('cab').hidden = !game; $('gacha').hidden = to !== 'gacha'; document.body.className = game ? G.look : to === 'gacha' ? 'gc' : 'neon';
    if (to === 'gacha') { GachaUI.open(); Wallet.open(); } GachaUI.coins();
    ['home', 'list', 'friends'].forEach(i => { $(i).hidden = i !== to; }); if (to === 'friends') Friends.open(); else Friends.close(); scrollTo(0, 0); if (to === 'list') { shelf.scrollTop = listY; edge(); }
  }
  document.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { beep(520, .06, 780); go(b.dataset.go); }; });
  function pick(id) {
    G = games[id]; C = G.core; $('cg').setAttribute('aria-label', G.title);
    document.querySelectorAll('[data-how]').forEach(e => { e.hidden = e.dataset.how !== id; });
  }
  [['goSeesaw', 'seesaw'], ['goGomoku', 'gomoku'], ['goSpy', 'spy'], ['goDuel', 'duel'], ['goTank', 'tank'], ['goChips', 'chips'], ['goWolf', 'wolf']].forEach(([b, id]) => { $(b).onclick = () => { beep(520, .1, 1040); pick(id); menu(); }; });
  // ゲームの最初の画面
  function menu(text) {
    reset(); mode = 'menu'; go('game'); view(); $('quit').hidden = true; $('who').hidden = true; say(G.title + '\n' + G.lead);
    if (location.search.includes('room=')) history.replaceState(null, '', location.pathname + Gate.hash);
    const out = key('ゲーム一覧へ', () => go('list')); out.classList.add('sub');
    panel(text && el('p', '', text), !G.noSolo && key('ひとりで遊ぶ', solo, true, G.soloText), key('友達とオンライン', () => lobbyForm(), !!G.noSolo, cap() < 3 ? 'リンクを送って1対1' : 'リンクで集まる ' + least() + '〜' + cap() + '人'), !G.noLocal && key('1台で交代しながら', local, false, G.localText || '2〜4人'), out);
  }
  const cap = () => G.max || 4, least = () => G.min || 2;      // 部屋に入れる人数と、始められる人数
  const player = (id, name, x) => Object.assign({ id, name, loss: 0, win: 0 }, x);
  const CPU = ['CPUポチ', 'CPUタマ', 'CPUハナ', 'CPUミケ', 'CPUクロ', 'CPUモモ', 'CPUココ'];
  function solo() {
    const go = n => { s.players = [player(me, clean(mem.get('name')) || 'あなた', { eq: GachaUI.eq(), ic: GachaUI.icon() }), ...CPU.slice(0, n).map((c, i) => player('c' + (i + 1), c, { cpu: 1 }))]; play(); };
    if (G.levels) {      // 相手の強さをえらぶゲーム
      say('相手の強さは？'); return panel(...G.levels.map((l, i) => key(l, () => { s.players = [player(me, clean(mem.get('name')) || 'あなた', { eq: GachaUI.eq(), ic: GachaUI.icon() }), player('c1', 'CPU ' + l, { cpu: i + 1 })]; play(); }, true)), key('もどる', () => menu()));
    }
    if (G.cpus.length === 1) return go(G.cpus[0]);
    say('相手は何人？'); panel(...G.cpus.map(n => key('CPU ' + n + '人', () => go(n), true, G.rule(n + 1))), key('もどる', () => menu()));
  }
  function local() {
    say('何人で遊ぶ？');
    const go = n => { s.players = Array.from({ length: n }, (_, i) => player('l' + i, (i + 1) + 'P', { here: 1 })); play(); };
    panel(row(...(G.sizes || [2, 3, 4]).map(n => key(n + '人', () => go(n), true, G.rule(n)))), key('もどる', () => menu()));
  }
  function play() { mode = 'play'; $('quit').hidden = false; C.start(s, seed()); push(); }

  // ---- オンライン ----
  function lobbyForm(room) {
    say(room ? '部屋 ' + room + '\nに参加' : 'オンライン');
    if (Net.blocked) return panel(el('p', '', 'オンライン対戦は、GitHubで公開したページで遊べます。ここではCPU戦と1台での交代プレイを試せます。'), key('もどる', () => menu(), true));
    const err = el('p', '', ''), name = () => { const n = clean($('nm').value); if (!n) { err.textContent = '名前を入れてください'; $('nm').focus(); } else mem.set('name', n); return n; };
    const enter = c => { const n = name(); if (!n) return; c = c.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { err.textContent = '部屋の番号はアルファベット4文字です'; return; } connect(c, n, false); };
    const nm = field('nm', '名前（8文字まで）', mem.get('name') || '', 8);
    if (room) return panel(nm, err, key('参加する', () => enter(room), true), key('もどる', () => menu()));
    panel(nm, err, key('部屋をつくる', () => { const n = name(); if (n) connect(Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join(''), n, true); }, true),
      row(field('rm', '部屋の番号', '', 4), key('入る', () => enter($('rm').value))), key('もどる', () => menu()));
  }
  let myName = '';
  async function connect(c, n, asHost) {
    reset(); mode = 'online'; online = true; host = asHost; code = c; myName = n; joinAt = hostAt = Date.now(); note = 'つないでいます…'; $('quit').hidden = false;
    if (host) { s.players = [player(me, n, { eq: GachaUI.eq(), ic: GachaUI.icon() })]; s.open = mem.get('open') !== '0'; }
    view();
    try {
      const l = await Net.open(G.id + '-' + c, receive, ok => { note = ok ? '' : 'つなぎ直しています…'; if (ok) hello(); sig = ''; view(); });
      if (code !== c) return l.close(); link = l;
    } catch { menu('オンラインにつながりませんでした。電波を確かめて、もう一度試してください。'); }
  }
  const hello = () => { if (!link) return; if (host) link.send({ t: 'st', s: G.wire ? G.wire(s) : s, code }); else link.send({ t: 'hi', id: me, name: myName, eq: GachaUI.eq(), ic: GachaUI.icon() }); };
  // 状態を変えたら必ず呼ぶ
  function push() { if (online && host) hello(); view(); }

  const skin = e => Array.isArray(e) ? e.slice(0, 5).map(x => x | 0) : [];
  function receive(m) {
    if (['rtc', 'w', 'in'].includes(m.t)) { if (G.receive) G.receive(m); return; }
    if (!host) {
      if (m.t === 'st' && m.s && Array.isArray(m.s.players) && Array.isArray(m.s.items) && G.valid(m.s)) { hostAt = Date.now(); s = m.s; G.arrived(); view(); }
      if (m.t === 'full' && m.id === me) menu('この部屋は満員です（' + cap() + '人まで）。');
      if (m.t === 'end') menu('部屋を作った人が抜けたので、終了しました。');
      return;
    }
    if (m.t === 'st') return;                       // 番号がたまたま同じ部屋
    const id = String(m.id || ''); if (!id || id === me) return;
    const i = s.players.findIndex(p => p.id === id);
    if (m.t === 'bye') { delete seen[id]; wait = wait.filter(p => p.id !== id); if (i >= 0) leave(i); return; }
    seen[id] = Date.now();
    if (m.t === 'hi') {
      if (i >= 0) { if (s.players[i].out) { delete s.players[i].out; push(); } else hello(); return; }
      if (s.players.length + wait.length >= cap() && !wait.some(p => p.id === id)) return link.send({ t: 'full', id });
      if (s.phase === 'lobby') { s.players.push(player(id, clean(m.name) || 'ゲスト', { eq: skin(m.eq), ic: m.ic | 0 })); beep(700, .1, 1100); return push(); }
      if (!wait.some(p => p.id === id)) wait.push(player(id, clean(m.name) || 'ゲスト', { eq: skin(m.eq), ic: m.ic | 0 })); hello();
    }
    if (m.t === 'drop' && i === s.turn && m.tk === s.tk) act(m.c);
  }
  // 次の先手を決めるために覚えている人の番号（loser はシーソー、opener は五目並べ）。人が抜けたらずらす
  const REF = ['loser', 'winner', 'opener'];
  const remap = f => { const old = s.players.slice(); f(); REF.forEach(r => { if (s[r] != null) { const i = s.players.indexOf(old[s[r]]); s[r] = i < 0 ? null : i; } }); };
  const gather = () => { s.players = s.players.filter(p => !p.out).concat(wait).slice(0, cap()); wait = []; };
  function leave(i) {
    if (s.phase !== 'play') { remap(() => s.players.splice(i, 1)); if (s.players.length < least()) toLobby(); }
    else { s.players[i].out = true; if (C.alive(s) < 2) { if (C.close && s.players.filter(p => !p.out).length > 1) C.close(s); else toLobby(); } else if (s.turn === i) { s.turn = C.nextTurn(s, i); s.last = null; s.tk++; } }
    push();
  }
  function toLobby() { gather(); s.phase = 'lobby'; s.items = []; s.last = null; REF.forEach(r => { s[r] = null; }); s.tk++; }
  function again() {
    if (!host) return;
    if (online) { remap(gather); if (s.players.length < least()) { toLobby(); return push(); } }
    C.start(s, seed()); push();
  }
  function act(c) { if (host && C.move(s, c)) push(); }
  // 自分の番の手を決める。審判でなければ、届くまで送り直す
  function choose(c) { pressed = c; if (host) act(c); else { link.send({ t: 'drop', id: me, tk: s.tk, c }); view(); } }
  setInterval(() => {
    if (!online || !link) return; hello();
    if (host) { const t = Date.now(); s.players.forEach((p, i) => { if (p.id !== me && !p.out && t - (seen[p.id] || 0) > GONE) leave(i); }); wait = wait.filter(p => t - (seen[p.id] || 0) < GONE); }
    else { if (pressed != null && s.phase === 'play' && mine()) link.send({ t: 'drop', id: me, tk: s.tk, c: pressed }); const lost = Date.now() - hostAt > 9000; const n = lost ? (s.tk ? '部屋を作った人を待っています…' : '部屋が見つかりません。番号を確かめてください') : ''; if (n !== note) { note = n; view(); } }
  }, 2000);

  // ---- 表示 ----
  const cur = () => s.players[s.turn];
  const mine = () => { const p = cur(); return !!p && (p.id === me || !!p.here); };
  // フレンドに見せる部屋。見せるかどうかは部屋を作った人が決め、全員がそれに合わせる
  const shared = () => { const n = s.players.filter(p => !p.out).length + wait.length; return online && link && s.open === true && s.players.some(p => p.id === me && !p.out) ? { st: s.phase === 'lobby' ? 'room' : 'play', game: G.id, code, n: Math.min(4, n) } : null; };
  function view() {
    Friends.room(shared());
    document.body.classList.toggle('play', mode !== 'menu' && s.phase !== 'lobby');
    if (s.phase === 'lobby') G.idle();
    const w = $('who'), shown = G.shown() || s; w.hidden = mode === 'menu' || !s.players.length;
    w.classList.toggle('many', s.players.length > 2); w.classList.toggle('lots', s.players.length > 4);
    w.replaceChildren(...s.players.map((p, i) => { const l = el('li', (shown.phase === 'play' && shown.turn === i ? 'now' : '') + (p.out || (G.down && G.down(p)) ? ' out' : '')); l.style.setProperty('--c', G.color(p, i)); if (Number.isInteger(p.ic)) { const c = el('canvas'); c.width = c.height = 96; Icons.show(c, p.ic, 0, 0, 96); l.append(c); l.classList.add('ic'); } l.append(el('b', '', p.name + (p.id === me && online ? '（あなた）' : '')), el('span', '', p.out ? '退出' : G.stat(p))); return l; }));
    const g = [mode, s.phase, G.busy(), s.players.length, mine(), note, pressed, host, s.open, Friends.on(), G.sig()].join(); if (g === sig || mode === 'menu') return; sig = g;
    if (s.phase === 'lobby') return lobby();
    if (s.phase === 'over' && !G.busy()) return over();
    G.turn();
  }
  function lobby() {
    say(host ? '友達を呼ぼう' : note ? note : s.players.length ? '始まるのを\n待っています' : '部屋を探しています…');
    if (!host) return panel(el('p', '', '部屋の番号'), el('p', 'code', code), el('p', '', note || (s.players.length ? '部屋を作った人がスタートします' : '')));
    const url = location.origin + location.pathname + '?game=' + G.id + '&room=' + code + (location.search.includes('net=local') ? '&net=local' : '') + Gate.hash;
    const share = key('リンクを送る', async b => {
      try { if (navigator.share) await navigator.share({ title: G.title, text: G.title + 'で対戦しよう', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'コピーしました'; } }
      catch (e) { if (e.name !== 'AbortError') b.textContent = '番号 ' + code + ' を伝えてください'; }
    });
    const st = key('スタート', () => { C.start(s, seed()); push(); }, true, s.players.length < least() ? 'あと' + (least() - s.players.length) + '人で始められます' : s.players.length + '人で始める' + (G.rule(s.players.length) ? '（' + G.rule(s.players.length) + '）' : '')); st.disabled = s.players.length < least();
    const opt = G.option && G.option();
    const pub = Friends.on() && key('フレンドに見せる：' + (s.open ? 'オン' : 'オフ'), () => { s.open = !s.open; mem.set('open', s.open ? '1' : '0'); push(); }, false, s.open ? 'フレンドは一覧から入れます' : 'リンクか番号を知っている人だけ');
    panel(el('p', '', note || '部屋の番号'), el('p', 'code', code), share, pub, opt && key(opt.text, () => { opt.next(); push(); }, false, opt.small), st);
  }
  let gain = {};
  function over() {
    const r = G.result(); say(r.msg || '');
    // オンライン対戦だけコインがもらえる
    if (online && gain.g !== s.seed) { const i = s.players.findIndex(q => q.id === me && !q.out); gain = { g: s.seed, c: i < 0 ? null : GachaUI.reward(code + s.seed, !r.won(i), r.long == null ? s.items.length : r.long ? Gacha.MIN : 0) }; if (gain.c) { beep(990, .08, 990, 'square', .1); beep(1320, .3, 1320, 'square', .18); } }
    const coin = online && gain.c != null && el('p', 'gain', gain.c ? 'コイン +' + gain.c : r.few || 'コインは' + Gacha.MIN + '個以上落としてからの決着でもらえます');
    panel(r.head && el('p', 'head', r.head), r.text && el('p', '', r.text), coin, host ? key('もう一回', again, true, r.next || '') : el('p', '', note || '部屋を作った人が次を始めます'), key('やめる', quit));
  }
  function quit() { if (online && host && link) link.send({ t: 'end' }); const l = link; if (host && l) { link = null; setTimeout(() => l.close(), 300); } menu(); }
  $('quit').onclick = quit;

  // ---- ゲームに渡す道具 ----
  const A = {
    $, el, me, now, beep, push, send: m => { if (link) link.send(m); }, panel, say, view, act, choose, cur, mine,
    refresh: () => { sig = ''; if (mode !== 'menu') view(); },
    get s() { return s; }, get mode() { return mode; }, get host() { return host; }, get online() { return online; }, get note() { return note; },
    get pressed() { return pressed; }, set pressed(x) { pressed = x; }
  };
  const games = Object.fromEntries(Object.entries(Games).map(([id, make]) => [id, make(A)]));

  addEventListener('dg-photo', () => { if (mode !== 'menu') view(); });
  function frame() {
    requestAnimationFrame(frame); const t = now(); if (!Quality.due(t)) return;
    if (place === 'gacha') return GachaUI.frame(t);
    if (place === 'game') return G.frame(t);
    if (place === 'list') games.seesaw.preview($('pv'), t);
    Hub.draw($('maze'), t);
  }
  window.SFX = beep; window.App = {
    go, title: id => Object.hasOwn(games, id) ? games[id].title : '', max: id => Object.hasOwn(games, id) && games[id].max || 4,
    join(id, c) { pick(id); menu(); connect(c, clean(mem.get('name')) || 'ゲスト', false); }      // フレンドの部屋に入る
  };
  const q = new URLSearchParams(location.search); pick(Object.hasOwn(games, q.get('game')) ? q.get('game') : 'seesaw');      // game がない古いリンクはシーソー
  const room = (q.get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (room.length === 4) { menu(); history.replaceState(null, '', location.pathname + '?game=' + G.id + '&room=' + room + Gate.hash); lobbyForm(room); }
  else if (q.get('friend') || Friends.pending()) { const t = q.get('friend'); if (t) history.replaceState(null, '', location.pathname + Gate.hash); go('friends'); if (t) Friends.open(/^\w{20,40}$/.test(t) ? t : 'none'); }
  else go('home');
  frame();
  window.__dg = { get s() { return s; }, get G() { return G; }, get C() { return C; } };
})();

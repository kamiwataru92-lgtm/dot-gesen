// どのゲームにも共通の、画面・部屋・進行。ゲームごとの部分は play-*.js にある。オンラインでは部屋を作った人の端末が審判になり、全員に今の状態を配る。
(function () {
  const $ = i => document.getElementById(i), GONE = 11000;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const mem = { get: k => { try { return localStorage.getItem('dg-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('dg-' + k, v); } catch { /* 保存できなくても遊べる */ } } };
  const now = () => performance.now() / 1000, seed = () => Math.floor(Math.random() * 1e9), clean = t => String(t || '').trim().slice(0, 8);
  let me; try { me = sessionStorage.getItem('dg-id'); if (!me) sessionStorage.setItem('dg-id', me = Math.random().toString(36).slice(2, 10)); } catch { me = Math.random().toString(36).slice(2, 10); }

  const ROOM = 8;      // 1つの部屋に入れる人数
  let G, C, s = {}, mode = 'menu', host = true, link = null, code = '', online = false, note = '';
  let seen = {}, wait = [], pressed = null, hostAt = 0, joinAt = 0, sig = '', rsig = '';
  let chosen = null;      // 部屋でえらばれているゲーム。まだなら null（そのあいだも G には何かのゲームが入っている）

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
  // 直接つなぐ通信は部屋で1つ。ゲームを替えてもつないだままにする
  let net = null;
  const direct = () => net || (net = P2P.make(me, m => { if (link) link.send(m); }, (id, m) => { if (G.receive && m.game === G.id) G.receive(m, id); }));
  let chat = null;
  function reset() { if (chat) chat.clear(); if (net) net.close(); net = null; if (link) { if (!host) link.send({ t: 'bye', id: me }); link.close(); } link = null; s = C.fresh(); pressed = null; G.reset(); seen = {}; wait = []; host = true; online = false; sig = rsig = ''; code = ''; chosen = null; }
  // place: 今いる場所。home / list / multi / room / friends / gacha はネオンの入口、game はえらんだゲームの世界
  let place = 'home', listY = 0;
  // ゲーム一覧：続きがある側の端をぼかす。戻ってきたときは、見ていた位置のまま
  const shelf = $('games'), edge = () => { if (place !== 'list') return; listY = shelf.scrollTop; [['--a', listY], ['--b', shelf.scrollHeight - shelf.clientHeight - listY]].forEach(([k, y]) => shelf.style.setProperty(k, Math.max(0, Math.min(44, y)) + 'px')); };
  shelf.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge);
  function go(to) {
    place = to; const game = to === 'game';
    $('hub').hidden = game || to === 'gacha'; $('cab').hidden = !game; $('gacha').hidden = to !== 'gacha'; document.body.className = game ? G.look : to === 'gacha' ? 'gc' : 'neon';
    if (to === 'gacha') { GachaUI.open(); Wallet.open(); } GachaUI.coins();
    rsig = ''; ['home', 'list', 'multi', 'room', 'friends'].forEach(i => { $(i).hidden = i !== to; }); if (to === 'friends') Friends.open(); else Friends.close(); scrollTo(0, 0); if (to === 'list') { shelf.scrollTop = listY; edge(); }
  }
  document.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { beep(520, .06, 780); if (b.dataset.go === 'multi') multi(); else go(b.dataset.go); }; });
  function pick(id) {
    G = games[id]; C = G.core; $('cg').setAttribute('aria-label', G.title);
    document.querySelectorAll('[data-how]').forEach(e => { e.hidden = e.dataset.how !== id; });
  }
  const order = ['seesaw', 'gomoku', 'spy', 'duel', 'tank', 'chips', 'wolf'];      // 部屋でえらぶときの並び
  [['goSeesaw', 'seesaw'], ['goGomoku', 'gomoku'], ['goSpy', 'spy'], ['goDuel', 'duel'], ['goTank', 'tank'], ['goChips', 'chips'], ['goWolf', 'wolf']].forEach(([b, id]) => { $(b).onclick = () => { beep(520, .1, 1040); pick(id); menu(); }; });
  // ゲームの最初の画面
  function menu(text) {
    reset(); mode = 'menu'; go('game'); view(); $('quit').hidden = true; $('who').hidden = true; say(G.title + '\n' + G.lead);
    const out = key('ゲーム一覧へ', () => go('list')); out.classList.add('sub');
    panel(text && el('p', '', text), !G.noSolo && key('ひとりで遊ぶ', solo, true, G.soloText), !G.noLocal && key('1台で交代しながら', local, !!G.noSolo, G.localText || '2〜4人'), out);
  }
  const cap = () => G.max || 4, least = () => G.min || (G.fills && G.fills() ? 1 : 2);      // そのゲームで遊べる人数と、始められる人数（足りない分を CPU で埋めるゲームは、1人から）
  const people = () => s.players.filter(p => !p.cpu && !p.out).length;
  const player = (id, name, x) => Object.assign({ id, name, loss: 0, win: 0 }, x);
  const CPU = ['CPUポチ', 'CPUタマ', 'CPUハナ', 'CPUミケ', 'CPUクロ', 'CPUモモ', 'CPUココ'];
  function solo() {
    const go = n => { s.players = [player(me, clean(mem.get('name')) || 'あなた', { ic: GachaUI.icon() }), ...CPU.slice(0, n).map((c, i) => player('c' + (i + 1), c, { cpu: 1 }))]; play(); };
    if (G.levels) {      // 相手の強さをえらぶゲーム
      say('相手の強さは？'); return panel(...G.levels.map((l, i) => key(l, () => { s.players = [player(me, clean(mem.get('name')) || 'あなた', { ic: GachaUI.icon() }), player('c1', 'CPU ' + l, { cpu: i + 1 })]; play(); }, true)), key('もどる', () => menu()));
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
  // MULTI PLAY の画面。room: リンクで受け取った部屋の番号
  const nkey = (t, fn, small, c) => { const b = key(t, fn, false, small); b.className = c || 'fbtn'; return b; };
  function multi(text, room) {
    reset(); mode = 'menu'; go('multi'); const out = (...a) => $('mbody').replaceChildren(...a.filter(Boolean));
    if (!room && location.search.includes('room=')) history.replaceState(null, '', location.pathname + Gate.hash);
    if (Net.blocked) return out(el('p', '', 'マルチプレイは、GitHubで公開したページで遊べます。ここではPLAYから、CPU戦と1台での交代プレイを試せます。'));
    const err = el('p', 'ferr', text || ''), name = () => { const n = clean($('nm').value); if (!n) { err.textContent = '名前を入れてください'; $('nm').focus(); } else mem.set('name', n); return n; };
    const enter = c => { const n = name(); if (!n) return; c = c.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { err.textContent = '部屋の番号はアルファベット4文字です'; return; } connect(c, n, false); };
    const nm = field('nm', '名前（8文字まで）', mem.get('name') || '', 8);
    if (room) return out(el('p', '', '部屋 ' + room + ' に参加します'), nm, err, nkey('参加する', () => enter(room)));
    const f = el('div', 'enter'); f.append(field('rm', '部屋の番号', '', 4), nkey('入る', () => enter($('rm').value)));
    out(nm, err, nkey('部屋をつくる', () => { const n = name(); if (n) connect(Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join(''), n, true); }, '友達を呼んでから、ゲームを選びます'), el('p', 'or', '友達の部屋に入る'), f, nkey('フレンドの部屋を見る', () => go('friends'), '', 'flink'));
  }
  let myName = '';
  async function connect(c, n, asHost) {
    reset(); mode = 'online'; online = true; host = asHost; code = c; myName = n; joinAt = hostAt = Date.now(); note = 'つないでいます…'; $('quit').hidden = false;
    if (host) { s.players = [player(me, n, { ic: GachaUI.icon() })]; s.open = mem.get('open') !== '0'; }
    view();
    try {
      const l = await Net.open('room-' + c, receive, ok => { note = ok ? '' : 'つなぎ直しています…'; if (ok) hello(); sig = ''; view(); });
      if (code !== c) return l.close(); link = l;
    } catch { multi('オンラインにつながりませんでした。電波を確かめて、もう一度試してください。'); }
  }
  const hello = () => { if (!link) return; if (host) link.send({ t: 'st', s: G.wire ? G.wire(s) : s, code, g: G.id, on: !!chosen, c: chat.share() }); else link.send({ t: 'hi', id: me, name: myName, ic: GachaUI.icon() }); };
  // 状態を変えたら必ず呼ぶ
  function push() { if (online && host) hello(); view(); }

  function receive(m) {
    if (m.t === 'rtc') { if (host ? s.players.some(p => p.id === m.from) : s.players[0] && s.players[0].id === m.from) direct().signal(m, host); return; }
    if (m.t === 'chat') return chat.got(m);
    if (['w', 'in'].includes(m.t)) { if (G.receive && m.game === G.id) G.receive(m); return; }      // 前のゲームの知らせは捨てる
    if (!host) {
      if (m.t === 'st' && m.s && Array.isArray(m.s.players) && m.s.players.length <= ROOM && Array.isArray(m.s.items) && Object.hasOwn(games, m.g)) {
        if (m.g !== G.id) { G.reset(); pick(m.g); s = C.fresh(); pressed = null; G.reset(); }
        if (m.s.phase === 'lobby' || G.valid(m.s)) { hostAt = Date.now(); chosen = m.on ? m.g : null; s = m.s; chat.merge(m.c); G.arrived(); view(); }
      }
      if (m.t === 'full' && m.id === me) multi('この部屋は満員です（' + ROOM + '人まで）。');
      if (m.t === 'end') multi('部屋を作った人が抜けたので、終了しました。');
      return;
    }
    if (m.t === 'st') return;                       // 番号がたまたま同じ部屋
    const id = String(m.id || ''); if (!id || id === me) return;
    const i = s.players.findIndex(p => p.id === id);
    if (m.t === 'bye') { delete seen[id]; wait = wait.filter(p => p.id !== id); if (i >= 0) leave(i); return; }
    seen[id] = Date.now();
    if (m.t === 'hi') {
      if (i >= 0) { if (s.players[i].out) { delete s.players[i].out; push(); } else hello(); return; }
      if (s.players.filter(p => !p.cpu).length + wait.length >= ROOM && !wait.some(p => p.id === id)) return link.send({ t: 'full', id });
      if (s.phase === 'lobby') { s.players.push(player(id, clean(m.name) || 'ゲスト', { ic: m.ic | 0 })); trim(); beep(700, .1, 1100); return push(); }
      if (!wait.some(p => p.id === id)) wait.push(player(id, clean(m.name) || 'ゲスト', { ic: m.ic | 0 })); hello();
    }
    if (m.t === 'drop' && i === s.turn && m.tk === s.tk) act(m.c);
  }
  // 次の先手を決めるために覚えている人の番号（loser はシーソー、opener は五目並べ）。人が抜けたらずらす
  const REF = ['loser', 'winner', 'opener'];
  const remap = f => { const old = s.players.slice(); f(); REF.forEach(r => { if (s[r] != null) { const i = s.players.indexOf(old[s[r]]); s[r] = i < 0 ? null : i; } }); };
  // bot は、人が入って場所が足りなくなったら抜ける
  const trim = () => { while (s.players.length > cap() && s.players.some(p => p.cpu)) s.players.splice(s.players.findLastIndex(p => p.cpu), 1); };
  const gather = () => { s.players = s.players.filter(p => !p.out).concat(wait); wait = []; trim(); };
  function leave(i) {
    if (s.phase !== 'play') { remap(() => s.players.splice(i, 1)); if (s.players.length < least()) toLobby(); }
    else { s.players[i].out = true; if (C.alive(s) < 2) { if (C.close && s.players.filter(p => !p.out).length > 1) C.close(s); else toLobby(); } else if (s.turn === i) { s.turn = C.nextTurn(s, i); s.last = null; s.tk++; } }
    push();
  }
  function toLobby() { gather(); s.phase = 'lobby'; s.items = []; s.last = null; REF.forEach(r => { s[r] = null; }); s.tk++; }
  function again() {
    if (!host) return;
    if (online) { remap(gather); if (s.players.length < least() || s.players.length > cap()) { toLobby(); return push(); } }
    C.start(s, seed()); push();
  }
  function act(c) { if (host && C.move(s, c)) push(); }
  // 自分の番の手を決める。審判でなければ、届くまで送り直す
  function choose(c) { pressed = c; if (host) act(c); else { link.send({ t: 'drop', id: me, tk: s.tk, c }); view(); } }
  let beat = 0;
  setInterval(() => { if (!online || !link) return; if (host) direct().want(s.players.filter(p => p.id !== me && !p.cpu && !p.out).map(p => p.id)); if (net) net.ping(); links(); }, 500);
  setInterval(() => {
    if (!online || !link) return; beat++; if (s.phase !== 'play' || G.receive || beat % 2) hello();      // 順番に進むゲームの間は、確認の知らせを半分にして通信を空ける
    if (host) { const t = Date.now(); s.players.forEach((p, i) => { if (p.id !== me && !p.cpu && !p.out && t - (seen[p.id] || 0) > GONE) leave(i); }); wait = wait.filter(p => t - (seen[p.id] || 0) < GONE); }
    else { chat.retry(); if (pressed != null && s.phase === 'play' && mine()) link.send({ t: 'drop', id: me, tk: s.tk, c: pressed }); const lost = Date.now() - hostAt > 9000; const n = lost ? (s.players.length ? '部屋を作った人を待っています…' : '部屋が見つかりません。番号を確かめてください') : ''; if (n !== note) { note = n; view(); } }
  }, 2000);

  // ---- 表示 ----
  const cur = () => s.players[s.turn];
  const mine = () => { const p = cur(); return !!p && (p.id === me || !!p.here); };
  // フレンドに見せる部屋。見せるかどうかは部屋を作った人が決め、全員がそれに合わせる
  const shared = () => { const n = people() + wait.length; return online && link && s.open === true && s.players.some(p => p.id === me && !p.out) ? { st: s.phase === 'lobby' ? 'room' : 'play', game: chosen || 'room', code, n: Math.min(4, n) } : null; };
  function view() {
    chat.sync();
    Friends.room(shared());
    if (online) { const to = s.phase === 'lobby' ? 'room' : 'game'; if (place !== to || (to === 'game' && !document.body.classList.contains(G.look))) go(to); }
    document.body.classList.toggle('play', mode !== 'menu' && s.phase !== 'lobby');
    if (s.phase === 'lobby') G.idle();
    if (online && s.phase === 'lobby') { sig = ''; return room(); }
    const w = $('who'), shown = G.shown() || s; w.hidden = mode === 'menu' || !s.players.length;
    w.classList.toggle('many', s.players.length > 2); w.classList.toggle('lots', s.players.length > 4);
    w.replaceChildren(...s.players.map((p, i) => { const l = el('li', (shown.phase === 'play' && shown.turn === i ? 'now' : '') + (p.out || (G.down && G.down(p)) ? ' out' : '')); l.style.setProperty('--c', G.color(p, i)); if (Number.isInteger(p.ic)) { const c = el('canvas'); c.width = c.height = 96; Icons.show(c, p.ic, 0, 0, 96); l.append(c); l.classList.add('ic'); } l.append(el('b', '', p.name + (p.id === me && online ? '（あなた）' : '')), el('span', '', p.out ? '退出' : G.stat(p))); return l; }));
    const g = [mode, s.phase, G.busy(), s.players.length, mine(), note, pressed, host, G.sig()].join(); if (g === sig || mode === 'menu') return; sig = g;
    if (s.phase === 'over' && !G.busy()) return over();
    G.turn();
  }
  // ---- 部屋 ----
  const NEED = g => g.min || 2, range = g => { const a = NEED(g), b = g.max || 4; return a === b ? '1対1' : a + '〜' + b + '人'; };
  // ゲームをえらぶ。人はそのまま、勝ち数は数え直す
  function choice(id) {
    if (chosen === id) return; const old = s; chosen = id;
    if (G.id !== id) { G.reset(); pick(id); s = Object.assign(C.fresh(), { tk: old.tk + 1, open: old.open, players: old.players.map(p => player(p.id, p.name, { ic: p.ic, cpu: p.cpu })) }); pressed = null; G.reset(); }
    if (!G.bots) s.players = s.players.filter(p => !p.cpu); trim(); push();
  }
  function bot() { const c = CPU.find(n => !s.players.some(p => p.name === n)); if (!c || s.players.length >= cap()) return; s.players.push(player('b' + seed(), c, { cpu: 1 })); push(); }
  // つながり方の表示。ボタンを作り直さないように、文字だけ書きかえる
  function links() {
    document.querySelectorAll('#rbody [data-net]').forEach(e => { const q = direct().state(e.dataset.net), t = q === 'try' ? '接続中…' : q === 'no' ? 'サーバー経由' : '直接 ' + Math.max(1, Math.round(q * 1000)) + 'ms'; e.classList.toggle('far', q === 'no'); if (e.textContent !== t) e.textContent = t; });
  }
  function room() {
    const opt = chosen && host && G.option && G.option(), k = JSON.stringify([s.players.map(p => [p.id, p.name, p.ic, p.cpu]), chosen, note, host, s.open, Friends.on(), opt && opt.text, Icons.isPhoto(13)]); if (k === rsig) return; rsig = k;
    const n = s.players.length, on = people(), out = [], add = (...a) => out.push(...a.filter(Boolean)), first = host ? me : (s.players.find(p => !p.cpu) || {}).id;
    add(el('p', '', '部屋の番号'), el('p', 'code', code)); if (note) add(el('p', 'ferr', note)); else if (!n) add(el('p', '', '部屋を探しています…'));
    if (host) {
      const url = location.origin + location.pathname + '?room=' + code + (location.search.includes('net=local') ? '&net=local' : '') + Gate.hash;
      add(nkey('友達にリンクを送る', async b => {
        try { if (navigator.share) await navigator.share({ title: 'GAME CENTER', text: 'いっしょに遊ぼう', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'コピーしました'; } }
        catch (e) { if (e.name !== 'AbortError') b.textContent = '番号 ' + code + ' を伝えてください'; }
      }), Friends.on() && nkey('フレンドに見せる：' + (s.open ? 'オン' : 'オフ'), () => { s.open = !s.open; mem.set('open', s.open ? '1' : '0'); push(); }, s.open ? 'フレンドは一覧から入れます' : 'リンクか番号を知っている人だけ', 'fbtn low'));
    }
    if (n) {
      const ul = el('ul', 'mates'); s.players.forEach(p => {
        const li = el('li', p.cpu ? 'bot' : ''), c = el('canvas'); if (Number.isInteger(p.ic)) { c.width = c.height = 96; Icons.show(c, p.ic, 0, 0, 96); li.append(c); } else li.append(el('i', '', p.cpu ? 'BOT' : ''));
        const tag = el('small', '', p.id === first ? 'オーナー' : p.id === me ? 'あなた' : ''); if (host && !p.cpu && p.id !== me) tag.dataset.net = p.id;
        li.append(el('b', '', p.cpu ? p.name.replace('CPU', '') : p.name), tag);
        if (host && p.cpu) { const x = nkey('×', () => { s.players = s.players.filter(q => q !== p); push(); }, '', 'fx'); x.setAttribute('aria-label', p.name + 'を外す'); li.append(x); } ul.append(li);
      }); add(el('h3', '', 'メンバー ' + on + '人' + (n > on ? '＋bot ' + (n - on) : '')), ul); if (!host && first && first !== me) { const p = el('p', 'link', 'オーナーとの通信：'), b = el('span'); b.dataset.net = first; p.append(b); add(p); }
      if (host && chosen && G.bots) { const b = nkey('＋ botを追加', bot, n >= cap() ? 'これ以上は入れません（' + cap() + '人まで）' : '', 'fbtn low'); b.disabled = n >= cap(); add(b); }
    }
    if (host) {
      const g = el('div', 'picks'); order.forEach(id => { const q = games[id], b = nkey(q.title, () => choice(id), range(q), 'pickg ' + id); b.disabled = on > (q.max || 4); b.setAttribute('aria-pressed', chosen === id); g.append(b); });
      add(el('h3', '', 'ゲームを選ぶ'), g);
      if (opt) add(nkey(opt.text, () => { opt.next(); push(); }, opt.small, 'fbtn low'));
      const lack = least() - n, why = !chosen ? 'ゲームを選んでください' : on > cap() ? G.title + 'は' + cap() + '人までです' : lack > 0 ? 'あと' + lack + '人で始められます' + (G.bots ? '（botでもOK）' : '') : n + '人で始める' + (G.rule(n) ? '（' + G.rule(n) + '）' : '');
      const st = nkey('スタート', () => { C.start(s, seed()); push(); }, why, 'fbtn start'); st.disabled = !chosen || on > cap() || lack > 0; $('rfoot').replaceChildren(st);
    } else $('rfoot').replaceChildren();
    if (!host && n) add(el('h3', '', 'ゲーム'), el('p', 'picked', chosen ? G.title : 'オーナーが選んでいます'), el('p', '', chosen ? 'オーナーがスタートします' : ''));
    const b = $('rbody'), y = b.scrollTop; b.replaceChildren(...out); b.scrollTop = y; links();
  }
  let gain = {};
  function over() {
    const r = G.result(); say(r.msg || '');
    // オンラインの、人どうしの対戦だけコインがもらえる
    if (online && gain.g !== s.seed) { const i = s.players.findIndex(q => q.id === me && !q.out); gain = { g: s.seed, duo: people() > 1, c: i < 0 ? null : people() < 2 ? 0 : GachaUI.reward(code + s.seed, !r.won(i), r.long == null ? s.items.length : r.long ? Gacha.MIN : 0) }; if (gain.c) { beep(990, .08, 990, 'square', .1); beep(1320, .3, 1320, 'square', .18); } }
    const coin = online && gain.c != null && el('p', 'gain', gain.c ? 'コイン +' + gain.c : !gain.duo ? 'コインは、友達が1人以上いるともらえます' : r.few || 'コインは' + Gacha.MIN + '個以上落としてからの決着でもらえます');
    panel(r.head && el('p', 'head', r.head), r.text && el('p', '', r.text), coin, host ? key('もう一回', again, true, r.next || '') : el('p', '', note || 'オーナーが次を始めます'), online && host && key('ほかのゲームを選ぶ', () => { toLobby(); push(); }), key(online ? '部屋を出る' : 'やめる', quit));
  }
  function quit() { if (online && host && link) link.send({ t: 'end' }); const l = link; if (host && l) { link = null; setTimeout(() => l.close(), 300); } if (online) multi(); else menu(); }
  $('quit').onclick = $('roomOut').onclick = quit;

  // ---- ゲームに渡す道具 ----
  const A = {
    $, el, me, now, beep, push, send: m => { if (link) link.send(Object.assign({ game: G.id }, m)); },
    net: { up: id => !!net && net.up(id), to: (id, m) => !!net && net.to(id, Object.assign({ game: G.id }, m)) }, panel, say, view, act, choose, cur, mine,
    refresh: () => { sig = ''; if (mode !== 'menu') view(); },
    get s() { return s; }, get mode() { return mode; }, get host() { return host; }, get online() { return online; }, get note() { return note; },
    get pressed() { return pressed; }, set pressed(x) { pressed = x; }
  };
  const games = Object.fromEntries(Object.entries(Games).map(([id, make]) => [id, make(A)]));

  // ワードウルフの対戦中は、ゲームの中のメッセージ欄を使う
  const member = id => s.players.concat(wait).find(p => p.id === id);
  chat = Chat({ me, el, beep, mem, send: m => { if (link) link.send(m); }, host: () => host, name: id => { const p = member(id); return p ? p.name : id === me ? myName : ''; },
    color: id => ['#ff7ab8', '#5fe3ff', '#ffd23f', '#7dffa0', '#ff9a5c', '#b9a2ff', '#ff6b6b', '#8fd0ff'][Math.max(0, s.players.findIndex(p => p.id === id)) % 8], can: () => online && !!link && !(G.ownChat && s.phase === 'play'), quick: () => place === 'game' && s.phase === 'play' });
  addEventListener('dg-photo', () => { rsig = ''; if (mode !== 'menu') view(); });
  function frame() {
    requestAnimationFrame(frame); const t = now(); if (!Quality.due(t)) return;
    if (place === 'gacha') return GachaUI.frame(t);
    if (place === 'game') return G.frame(t);
    if (place === 'list') games.seesaw.preview($('pv'), t);
    Hub.draw($('maze'), t);
  }
  window.SFX = beep; window.App = {
    go, title: id => id === 'room' ? 'マルチプレイ' : Object.hasOwn(games, id) ? games[id].title : '', max: ROOM,
    join(c) { connect(c, clean(mem.get('name')) || 'ゲスト', false); }      // フレンドの部屋に入る
  };
  const q = new URLSearchParams(location.search); pick(Object.hasOwn(games, q.get('game')) ? q.get('game') : 'seesaw');      // game がない古いリンクはシーソー
  const code4 = (q.get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (code4.length === 4) { history.replaceState(null, '', location.pathname + '?room=' + code4 + Gate.hash); multi('', code4); }
  else if (q.get('friend') || Friends.pending()) { const t = q.get('friend'); if (t) history.replaceState(null, '', location.pathname + Gate.hash); go('friends'); if (t) Friends.open(/^\w{20,40}$/.test(t) ? t : 'none'); }
  else go('home');
  frame();
  window.__dg = { get s() { return s; }, get G() { return G; }, get C() { return C; } };
})();

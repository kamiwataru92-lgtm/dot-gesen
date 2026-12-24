// 画面・進行。オンラインでは部屋を作った人の端末が審判になり、全員に今の状態を配る。
(function () {
  const C = Core, $ = i => document.getElementById(i), cg = $('cg');
  const TURN = 12, FALL = .34, SETTLE = .75, GONE = 11000;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const mem = { get: k => { try { return localStorage.getItem('dg-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('dg-' + k, v); } catch { /* 保存できなくても遊べる */ } } };
  const now = () => performance.now() / 1000, seed = () => Math.floor(Math.random() * 1e9), clean = t => String(t || '').trim().slice(0, 8);
  let me; try { me = sessionStorage.getItem('dg-id'); if (!me) sessionStorage.setItem('dg-id', me = Math.random().toString(36).slice(2, 10)); } catch { me = Math.random().toString(36).slice(2, 10); }

  let s = C.fresh(), mode = 'menu', host = true, link = null, code = '', online = false, note = '';
  let seen = {}, wait = [], pressed = null, cpuGoal = null, hostAt = 0, joinAt = 0, sig = '';
  // 見た目の状態。items は今シーソーに乗って見えている分
  let v = { tk: 0, items: [], ang: 0, t0: 0, fall: null, boom: null, over: false };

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
  $('help').onclick = () => $('how').showModal();
  C.KINDS.forEach((k, i) => { const d = el('div'), c = el('canvas'); Skins.icon(c, i, 0); d.append(c, el('div', '', k.name), el('div', '', '重さ' + k.w)); $('book').append(d); });

  // ---- パネルの部品 ----
  function key(t, fn, main, small) { const b = el('button', 'key' + (main ? ' main' : ''), t); b.type = 'button'; if (small) b.append(el('small', '', small)); b.onclick = () => { beep(520, .06, 780); fn(b); }; return b; }
  const row = (...a) => { const r = el('div', 'row'); r.append(...a); return r; };
  function field(id, label, val, max) { const l = el('label', '', label), i = el('input'); i.id = id; i.value = val; i.maxLength = max; i.autocomplete = 'off'; l.append(i); return l; }
  const panel = (...a) => $('panel').replaceChildren(...a.filter(Boolean));
  const say = t => { if ($('msg').textContent !== t) $('msg').textContent = t; };

  // ---- メニュー ----
  function reset() { if (link) { if (!host) link.send({ t: 'bye', id: me }); link.close(); } link = null; s = C.fresh(); v = { tk: 0, items: [], ang: 0, t0: now(), fall: null, boom: null, over: false }; seen = {}; wait = []; pressed = cpuGoal = null; host = true; online = false; sig = ''; code = ''; }
  // place: 今いる場所。home / list / gacha はネオンの入口、seesaw はシーソーの世界
  let place = 'home';
  function go(to) {
    place = to; const game = to === 'seesaw';
    $('hub').hidden = game || to === 'gacha'; $('cab').hidden = !game; $('gacha').hidden = to !== 'gacha'; document.body.className = game ? 'sw' : to === 'gacha' ? 'gc' : 'neon';
    if (to === 'gacha') GachaUI.open(); GachaUI.coins();
    ['home', 'list'].forEach(i => { $(i).hidden = i !== to; }); scrollTo(0, 0);
  }
  document.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { beep(520, .06, 780); go(b.dataset.go); }; });
  $('goSeesaw').onclick = () => { beep(520, .1, 1040); menu(); };
  // シーソーの最初の画面
  function menu(text) {
    reset(); mode = 'menu'; go('seesaw'); view(); $('quit').hidden = true; $('who').hidden = true; say('シーソー\n崩したら負け！');
    if (location.search.includes('room=')) history.replaceState(null, '', location.pathname);
    const out = key('ゲーム一覧へ', () => go('list')); out.classList.add('sub');
    panel(text && el('p', '', text), key('ひとりで遊ぶ', solo, true, 'CPU 2人と対戦'), key('友達とオンライン', () => lobbyForm(), false, 'リンクで集まる 2〜4人'), key('1台で交代しながら', local, false, '2〜4人'), out);
  }
  const player = (id, name, x) => Object.assign({ id, name, loss: 0 }, x);
  function solo() { s.players = [player(me, clean(mem.get('name')) || 'あなた', { eq: GachaUI.eq() }), player('c1', 'CPUポチ', { cpu: 1 }), player('c2', 'CPUタマ', { cpu: 1 })]; play(); }
  function local() {
    say('何人で遊ぶ？');
    const go = n => { s.players = Array.from({ length: n }, (_, i) => player('l' + i, 'プレイヤー' + (i + 1), { here: 1 })); play(); };
    panel(row(...[2, 3, 4].map(n => key(n + '人', () => go(n), true))), key('もどる', () => menu()));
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
    if (host) s.players = [player(me, n, { eq: GachaUI.eq() })];
    view();
    try {
      const l = await Net.open(c, receive, ok => { note = ok ? '' : 'つなぎ直しています…'; if (ok) hello(); sig = ''; view(); });
      if (code !== c) return l.close(); link = l;
    } catch { menu('オンラインにつながりませんでした。電波を確かめて、もう一度試してください。'); }
  }
  const hello = () => { if (!link) return; if (host) link.send({ t: 'st', s, code }); else link.send({ t: 'hi', id: me, name: myName, eq: GachaUI.eq() }); };
  // 状態を変えたら必ず呼ぶ
  function push() { if (online && host) hello(); view(); }

  const skin = e => Array.isArray(e) ? e.slice(0, 5).map(x => x | 0) : [];
  function receive(m) {
    if (!host) {
      if (m.t === 'st' && m.s && Array.isArray(m.s.players) && Array.isArray(m.s.items)) { hostAt = Date.now(); s = m.s; if (s.tk < v.tk) v.tk = -1; view(); }
      if (m.t === 'full' && m.id === me) menu('この部屋は満員です（4人まで）。');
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
      if (s.players.length + wait.length >= 4 && !wait.some(p => p.id === id)) return link.send({ t: 'full', id });
      if (s.phase === 'lobby') { s.players.push(player(id, clean(m.name) || 'ゲスト', { eq: skin(m.eq) })); beep(700, .1, 1100); return push(); }
      if (!wait.some(p => p.id === id)) wait.push(player(id, clean(m.name) || 'ゲスト', { eq: skin(m.eq) })); hello();
    }
    if (m.t === 'drop' && i === s.turn && m.tk === s.tk) act(m.c);
  }
  function leave(i) {
    if (s.phase !== 'play') { if (s.loser != null) s.loser = s.loser === i ? null : s.loser > i ? s.loser - 1 : s.loser; s.players.splice(i, 1); if (s.players.length < 2) { s.phase = 'lobby'; s.items = []; s.last = null; s.tk++; } }
    else { s.players[i].out = true; if (C.alive(s) < 2) toLobby(); else if (s.turn === i) { s.turn = C.nextTurn(s, i); s.last = null; s.tk++; } }
    push();
  }
  function toLobby() { s.players = s.players.filter(p => !p.out).concat(wait).slice(0, 4); wait = []; s.phase = 'lobby'; s.items = []; s.last = null; s.loser = null; s.tk++; }
  function again() {
    if (!host) return;
    if (online) { const keep = s.players[s.loser]; s.players = s.players.filter(p => !p.out).concat(wait).slice(0, 4); wait = []; const i = s.players.indexOf(keep); s.loser = i < 0 ? null : i; if (s.players.length < 2) { toLobby(); return push(); } }
    C.start(s, seed()); push();
  }
  function act(c) { if (host && C.drop(s, c)) push(); }
  setInterval(() => {
    if (!online || !link) return; hello();
    if (host) { const t = Date.now(); s.players.forEach((p, i) => { if (p.id !== me && !p.out && t - (seen[p.id] || 0) > GONE) leave(i); }); wait = wait.filter(p => t - (seen[p.id] || 0) < GONE); }
    else { if (pressed != null && s.phase === 'play' && mine()) link.send({ t: 'drop', id: me, tk: s.tk, c: pressed }); const lost = Date.now() - hostAt > 9000; const n = lost ? (s.tk ? '部屋を作った人を待っています…' : '部屋が見つかりません。番号を確かめてください') : ''; if (n !== note) { note = n; view(); } }
  }, 2000);

  // ---- 表示 ----
  const cur = () => s.players[s.turn];
  const mine = () => { const p = cur(); return !!p && (p.id === me || !!p.here); };
  const busy = () => v.tk !== s.tk;
  function view() {
    document.body.classList.toggle('play', mode !== 'menu' && s.phase !== 'lobby');
    if (s.phase === 'lobby' && v.tk !== s.tk) { v.tk = s.tk; v.items = []; v.boom = v.fall = null; v.over = false; }
    const w = $('who'); w.hidden = mode === 'menu' || (s.phase === 'lobby' && !s.players.length);
    const shown = busy() && v.shown ? v.shown : s;
    w.replaceChildren(...s.players.map((p, i) => { const l = el('li', (shown.phase === 'play' && shown.turn === i ? 'now' : '') + (p.out ? ' out' : '')); l.style.setProperty('--c', Seesaw.TEAM[i]); l.append(el('b', '', p.name + (p.id === me && online ? '（あなた）' : '')), el('span', '', p.out ? '退出' : '負け ' + p.loss)); return l; }));
    const g = [mode, s.phase, busy(), s.players.length, mine(), note, pressed, host].join(); if (g === sig || mode === 'menu') return; sig = g;
    if (s.phase === 'lobby') return lobby();
    if (busy()) { say(''); if (!$('btn')) button(); $('btn').disabled = true; return; }
    if (s.phase === 'over') return over();
    button(); const p = cur(); $('btn').disabled = !mine() || pressed != null;
    $('cap').textContent = note || (mine() ? (p.here ? p.name + 'の番' : 'あなたの番！') : p.name + 'の番');
  }
  function button() {
    if ($('btn')) return; say(''); const b = el('button', 'big', 'おとす'), c = el('p', '', ''); b.id = 'btn'; b.type = 'button'; c.id = 'cap';
    b.addEventListener('pointerdown', e => { e.preventDefault(); press(); }); b.onclick = press; panel(c, b);
  }
  function lobby() {
    say(host ? '友達を呼ぼう' : note ? note : s.players.length ? '始まるのを\n待っています' : '部屋を探しています…');
    if (!host) return panel(el('p', '', '部屋の番号'), el('p', 'code', code), el('p', '', note || (s.players.length ? '部屋を作った人がスタートします' : '')));
    const url = location.origin + location.pathname + '?room=' + code + (location.search.includes('net=local') ? '&net=local' : '');
    const share = key('リンクを送る', async b => {
      try { if (navigator.share) await navigator.share({ title: 'シーソー', text: 'シーソーで対戦しよう', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'コピーしました'; } }
      catch (e) { if (e.name !== 'AbortError') b.textContent = '番号 ' + code + ' を伝えてください'; }
    });
    const st = key('スタート', () => { C.start(s, seed()); push(); }, true, s.players.length < 2 ? 'あと1人で始められます' : s.players.length + '人で始める'); st.disabled = s.players.length < 2;
    panel(el('p', '', note || '部屋の番号'), el('p', 'code', code), share, st);
  }
  let gain = {};
  function over() {
    const p = s.players[s.loser] || { name: '？' };
    say((s.why === 'stack' ? '積みすぎ！\n' : '崩れた！\n') + p.name + 'の負け');
    // オンライン対戦だけコインがもらえる
    if (online && gain.g !== s.seed) { const i = s.players.findIndex(q => q.id === me && !q.out); gain = { g: s.seed, c: i < 0 ? null : GachaUI.reward(code + s.seed, i === s.loser, s.items.length) }; if (gain.c) { beep(990, .08, 990, 'square', .1); beep(1320, .3, 1320, 'square', .18); } }
    const coin = online && gain.c != null && el('p', 'gain', gain.c ? 'コイン +' + gain.c : 'コインは' + Gacha.MIN + '個以上落としてからの決着でもらえます');
    panel(el('p', '', s.items.length - 1 + '個まで乗りました'), coin, host ? key('もう一回', again, true, p.name + 'から始まります') : el('p', '', note || '部屋を作った人が次を始めます'), key('やめる', quit));
  }
  function quit() { if (online && host && link) link.send({ t: 'end' }); const l = link; if (host && l) { link = null; setTimeout(() => l.close(), 300); } menu(); }
  $('quit').onclick = quit;

  // ---- 1コマごとの動き ----
  function press() {
    if (busy() || s.phase !== 'play' || !mine() || pressed != null || $('how').open) return;
    pressed = C.crane(now() - v.t0, s.items.length, s.seed); beep(880, .07, 440);
    const c = pressed; if (host) act(c); else { link.send({ t: 'drop', id: me, tk: s.tk, c }); view(); }
  }
  addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !/INPUT/.test(e.target.tagName) && $('btn') && !$('btn').disabled) { e.preventDefault(); press(); } });

  let cap = 0, lastSec = 0;
  function frame() {
    requestAnimationFrame(frame); const t = now();
    // 新しい状態が来たら、落ちる動きを見せてから追いつく
    if (s.phase !== 'lobby' && busy() && !v.fall && !v.hold) {
      pressed = cpuGoal = null;
      if (s.last && s.items.length === v.items.length + 1) { v.fall = { k: s.last.k, c: s.last.c, by: s.last.by, t0: t, p: 0 }; v.shown = { phase: 'play', turn: s.last.by }; }
      else { const o = s.phase === 'over'; v.items = s.items.slice(); v.boom = null; v.over = o; if (o) v.boom = { t0: t - 2, side: Math.sign(C.tilt(s.items)) || 1 }; v.tk = s.tk; v.t0 = t; v.shown = null; }
      sig = ''; view();
    }
    if (v.fall) {
      v.fall.p = Math.min(1, (t - v.fall.t0) / FALL);
      if (v.fall.p === 1) {
        const f = v.fall; v.items = v.items.concat({ k: f.k, c: f.c, by: f.by }); v.fall = null; v.hold = t + SETTLE; v.bump = t;
        if (s.phase === 'over' && s.items.length === v.items.length) { v.boom = { t0: t + .3, side: Math.sign(C.tilt(v.items)) || Math.sign(f.c) }; v.hold = t + 1.7; beep(300, .9, 40, 'sawtooth', .3, .08); beep(120, .5, 30, 'square', .5, .08); }
        else { beep(200 - f.k * 25, .12, 70, 'square', 0, .08); if (C.limit(v.items.length) < C.limit(v.items.length - 1)) { say('ネジがゆるんだ！'); beep(900, .1, 500, 'square', .2); beep(700, .1, 300, 'square', .35); v.hold = t + 1.3; } }
      }
    }
    if (v.hold && t >= v.hold) { v.hold = 0; if (s.items.length <= v.items.length || s.phase === 'lobby') { v.tk = s.tk; v.shown = null; v.t0 = t; } sig = ''; if (mode !== 'menu') view(); if (s.phase === 'play' && !busy() && mine()) beep(660, .08, 990); }
    const lim = C.limit(v.items.length), val = C.tilt(v.items), go = v.boom && t > v.boom.t0;
    v.ang += ((go ? v.boom.side * 1.5 : Math.max(-1.2, Math.min(1.2, val / lim))) - v.ang) * .16;
    const live = mode !== 'menu' && s.phase === 'play' && !busy(); let col = null, k = null, u = null;
    if (live) {
      const p = cur(), el_ = t - v.t0; u = pressed != null ? C.COLS.indexOf(pressed) + .5 : C.craneU(el_, s.items.length, s.seed); col = C.COLS[Math.min(11, Math.floor(u))]; k = C.kind(s.seed, s.items.length);
      if (host && p.cpu) { if (cpuGoal == null) cpuGoal = C.think(s, Math.random); if (el_ > 1 && col === cpuGoal) act(col); }
      const left = Math.ceil(TURN - el_);
      if (mine() && pressed == null) { if (left <= 5 && left !== lastSec && left > 0) beep(500, .05); if ($('cap')) $('cap').textContent = note || (p.here ? p.name + 'の番' : 'あなたの番！') + (left <= 5 ? ' あと' + Math.max(0, left) : ''); if (el_ > TURN) press(); }
      else if (online && host && el_ > TURN + 4) act(col);      // 反応がない人の分は審判が落とす
      lastSec = left;
    } else if (v.fall) { col = v.fall.c; u = C.COLS.indexOf(col) + .5; }
    else if (mode === 'menu') { col = C.crane(t, 0, 7); k = Math.floor(t / 3) % 5; }
    const demo = [{ c: -5, k: 1, by: 0 }, { c: -3, k: 0, by: 2 }, { c: -2, k: 2, by: 1 }, { c: 2, k: 4, by: 3 }, { c: 5, k: 0, by: 1 }, { c: -5, k: 0, by: 3 }];
    const m = mode === 'menu' || s.phase === 'lobby';
    if (place === 'gacha') return GachaUI.frame(t);
    if (place !== 'seesaw') { if (place === 'list') Seesaw.draw($('pv'), { time: t, items: demo, ang: Math.sin(t * 1.4) * .35, val: 0, lim: 20, craneCol: null, cover: true }); return Hub.draw($('maze'), t); }
    Seesaw.draw(cg, { skins: m ? [] : s.players.map(p => p.eq || []), who: v.fall ? v.fall.by : s.turn, time: t, bare: m, u: m && mode !== 'menu' ? null : u, items: m ? demo : v.items, ang: m ? Math.sin(t * 1.4) * .35 : v.ang + (v.bump && t - v.bump < .5 ? Math.sin((t - v.bump) * 30) * .12 * (1 - (t - v.bump) * 2) : 0), val: m ? Math.sin(t * 1.4) * 7 : val, lim: m ? 20 : lim,
      craneCol: m && mode !== 'menu' ? null : col, k, wait: !live || !mine(), fall: v.fall, boom: go && !m ? { t: t - v.boom.t0, side: v.boom.side } : null, shake: go && !m && t - v.boom.t0 < .4 });
  }
  window.SFX = beep; window.App = { go };
  const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (room.length === 4) { menu(); history.replaceState(null, '', location.pathname + '?room=' + room); lobbyForm(room); } else go('home');
  frame();
  window.__dg = { get s() { return s; }, get v() { return v; }, C, press };
})();

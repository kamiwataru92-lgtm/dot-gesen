// ガチャの画面と演出
(function () {
  const G = Gacha, $ = i => document.getElementById(i), KEY = Admin.on ? 'dg-gacha-admin' : 'dg-gacha';
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const read = o => { if (Admin.on) { o = Object.assign({}, o, { coin: 1e9, gift: true, own: Object.assign(Object.fromEntries(G.PRIZES.map(p => [p.id, 1])), o && o.own) }); Object.keys(G.FORM).forEach(id => { o.own[id] = Math.max(2, o.own[id]); }); } return G.fix(o); };      // 管理者は、いつも全部持っている
  let S; try { S = read(JSON.parse(localStorage.getItem(KEY))); } catch { S = read(null); }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 保存できなくても遊べる */ } }, save = () => { keep(); if (window.Wallet) Wallet.touch(); };
  // ほかのタブで増減したら合わせる
  const load = () => { try { const o = localStorage.getItem(KEY); if (o) S = read(JSON.parse(o)); } catch { /* 今の値のまま */ } };
  const coins = () => document.querySelectorAll('.coins').forEach(e => { e.textContent = Admin.on ? '∞' : S.coin.toLocaleString('ja-JP'); });
  const BASE = [...Core.KINDS.map(() => '無地'), 'G'], RC = { R: '#2ee6ff', SR: '#ffe14a', SSR: '#ff3d9a', UR: '#fff', EPIC: '#ff5a3c', LEGENDARY: '#8ff4ff', MYTHIC: '#fff', USSR: '#ff2a1f', GOAT: '#ffd23f' }, top2 = r => G.TOP.includes(r);
  // UR より上の演出：[光の色, ふるえる長さ, 音の数, 紙ふぶき]
  const FX = { GOAT: [['#ffd23f', '#ffffff'], 3.2, 28, 170], USSR: [['#e01010', '#ffe14a'], 3.6, 31, 180], UR: [['#fff', '#ffe14a'], 1.9, 16, 70], EPIC: [['#ff5a3c', '#ffd23f'], 2.3, 19, 90], LEGENDARY: [['#8ff4ff', '#4a7dff'], 2.7, 23, 120], MYTHIC: [['#ff3d9a', '#ffe14a', '#2ee6ff', '#5cf59a', '#c77bff'], 3.6, 31, 180] };
  const hue = (t, i = 0) => `hsl(${(t * 90 + i * 40) % 360} 95% 62%)`;

  // シークレットは、引いた人にだけ見せる
  const known = p => !G.SECRET.includes(p.r) || !!S.own[p.id], label = r => G.SECRET.includes(r) && !G.PRIZES.some(p => p.r === r && S.own[p.id]) ? 'シークレット' : r;

  function top() {
    coins(); $('gift').hidden = S.gift; const left = G.CEIL - S.miss;
    $('ceilT').textContent = left === 1 ? '次の1回でSSR以上確定！' : `あと${left}回以内にSSR以上確定`; $('ceilB').style.width = S.miss / G.CEIL * 100 + '%';
    $('p1').disabled = S.coin < G.COST; $('p10').disabled = S.coin < G.COST * 10;
  }
  function open() { load(); $('gTop').hidden = false; $('gBook').hidden = true; $('pull').hidden = true; run = null; top(); }
  $('gift').onclick = () => { load(); if (!S.gift) { S.gift = true; S.coin += G.GIFT; save(); SFX(990, .08); SFX(1320, .3, 1320, 'square', .08); } top(); };

  // ---- コレクション ----
  function card(p, o = {}) {
    const has = o.has !== false, b = mk(o.tap ? 'button' : 'div', 'it ' + (p.r || '')); if (o.tap) b.type = 'button';
    const c = mk('canvas'); Skins.icon(c, p.k, o.n == null ? p.n : o.n, false, true); if (!has) b.setAttribute('aria-label', (p.r || '基本') + ' ' + p.name + '（まだ持っていない）'); b.append(mk('u', '', p.r || '基本'), c, mk('div', '', p.name)); return b;
  }
  const redraw = () => { const y = scrollY; book(); scrollTo(0, y); };
  function book() {
    load(); $('gTop').hidden = true; $('gBook').hidden = false; scrollTo(0, 0); $('gotN').textContent = G.PRIZES.filter(p => S.own[p.id]).length + ' / ' + G.PRIZES.filter(known).length;
    $('shelf').replaceChildren(...[5, 'app', 0, 1, 2, 3, 4].map(sec => {
      const w = mk('section'), d = mk('div'), app = sec === 'app', k = app ? 5 : sec, on = app ? S.app : S.eq[k];
      [{ k, n: 0, name: BASE[k] }, ...G.PRIZES.filter(p => p.k === k && known(p) && (k !== 5 || G.canApp(p.n) === app))].forEach(p => {
        const has = p.n === 0 || !!S.own[p.id], b = card(p, { has, tap: true, n: G.look(S, k, p.n) }); b.disabled = !has; if (on === p.n) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }
        b.onclick = () => { load(); if (app) S.app = p.n; else S.eq[k] = p.n; save(); if (k === 5) Icons.apply(G.look(S, 5, S.eq[5]), S.app); SFX(660, .07, 990); redraw(); }; d.append(b);
      });
      w.append(mk('h3', '', app ? 'アプリアイコン' : k === 5 ? 'プレイヤーアイコン' : '重さ' + (k + 1) + 'の重り'));
      if (k === 5) w.append(mk('p', '', app ? 'ホーム画面に追加したときのアイコンです。変えたあとに追加し直すと変わります。先にガチャの画面でログインして、コインと景品を保存してください。' : 'トップ画面と、オンライン対戦の名前の横に出ます。'));
      d.className = 'cards'; w.append(d); return w;
    }));
  }
  $('toBook').onclick = book; $('bookBack').onclick = open;
  $('toRate').onclick = () => {
    load(); $('rateT').replaceChildren(); Object.entries(G.RATE).forEach(([r, x]) => { const n = G.PRIZES.filter(p => p.r === r).length, p = mk('p'); p.append(mk('b', '', label(r) === r ? `${r}（${n}種）` : label(r)), mk('span', '', `1種 ${+(x / n).toFixed(2)}%　計 ${+x.toFixed(2)}%`)); $('rateT').append(p); });
    $('rateT').append(mk('small', '', `10回引くと、SR以上が必ず1つ出ます。SSR以上が出ないまま${G.CEIL}回目になると、必ずSSR以上が出ます。確率は1種ごとに決まっていて、種類が増えた分はRから引きます。かぶったときは、${Object.entries(G.BACK).map(([r, c]) => label(r) + ' ' + c + '枚').join('・')}のコインが戻ります。`));
    $('rate').showModal();
  };

  // ---- 引く ----
  const MELT = 1;      // 2回目に引いたとき、姿が変わる時刻（秒）
  let run = null;       // { list, i, t0, phase: drop | shake | show }
  const now = () => performance.now() / 1000, calm = matchMedia('(prefers-reduced-motion: reduce)');
  function pull(n) {
    load(); const list = G.pull(S, n); if (!list) return top(); save(); coins();       // 演出の途中で閉じても、引いた分は残る
    run = { list, n, i: 0, t0: now(), phase: 'drop' }; $('pull').hidden = false; $('res').hidden = true; $('skip').hidden = false; $('cap1').replaceChildren(); $('skip').focus({ preventScroll: true });
    if (calm.matches) return result();
    list.forEach((_, i) => SFX(300 + i * 30, .1, 120, 'square', .45 + i * .07));
  }
  function shake() { run.phase = 'shake'; run.t0 = now(); $('cap1').replaceChildren(); const r = run.list[run.i].p.r; if (top2(r)) for (let i = 0; i < (FX[r] ? FX[r][2] : 9); i++) SFX(400 + i * 110, .1, 500 + i * 110, 'square', i * .1); else SFX(300, .2, 600); }
  function show() {
    run.phase = 'show'; run.t0 = now(); const o = run.list[run.i], r = o.p.r;
    $('cap1').replaceChildren(mk('b', r, r), mk('strong', '', o.p.name), mk('span', o.isNew ? '' : 'dup', o.isNew ? 'NEW' : 'かぶり　コイン +' + o.back));
    (FX[r] ? [784, 988, 1175, 1568, 1976, 2349] : r === 'SSR' ? [784, 988, 1175, 1568] : r === 'SR' ? [784, 1046] : [784]).forEach((f, i) => SFX(f, .22, f, 'square', i * .1));
  }
  function next() { if (!run || run.phase === 'end') return; if (run.phase === 'drop') return shake(); if (run.phase === 'shake') return show(); if (now() - run.t0 < (run.list[run.i].evo ? MELT + .1 : .25)) return; if (++run.i >= run.list.length) return result(); shake(); }
  function result() {
    run.phase = 'end'; run.t0 = now(); $('skip').hidden = true; $('cap1').replaceChildren(); $('res').hidden = false;
    $('grid').replaceChildren(...run.list.map(o => { const c = card(o.p, { n: o.n }); c.append(mk('s', '', o.isNew ? 'NEW' : (o.evo ? '氷がとけた ' : '') + '+' + o.back + '枚')); return c; }));
    $('again').textContent = `もう${run.n}回（${G.COST * run.n}枚）`; $('again').disabled = S.coin < G.COST * run.n; coins(); $('done').focus({ preventScroll: true });
  }
  $('p1').onclick = () => pull(1); $('p10').onclick = () => pull(10); $('again').onclick = () => pull(run.n);
  $('done').onclick = open; $('wear').onclick = () => { open(); book(); };
  $('pull').onclick = e => { if (!e.target.closest('button')) next(); };
  $('skip').onclick = () => { if (run && run.phase !== 'end') result(); };
  addEventListener('keydown', e => { if (run && run.phase !== 'end' && (e.code === 'Space' || e.code === 'Enter') && e.target.id !== 'skip') { e.preventDefault(); next(); } if (run && e.code === 'Escape' && run.phase !== 'end') result(); });

  // ---- 描画 ----
  // 画面の3ピクセルを1ドットとして粗く描き、CSS の pixelated で大きく見せる
  function fit(cv) { const r = 1 / 3, w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.globalAlpha = 1; return [g, w, h]; }
  function rays(g, x, y, R, n, t, col) { for (let i = 0; i < n; i++) { const a = t + i / n * Math.PI * 2; g.fillStyle = typeof col === 'function' ? col(i) : col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(a + Math.PI / n) * R, y + Math.sin(a + Math.PI / n) * R); g.fill(); } }
  const thing = (g, k, n, x, y, z, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z); Skins.draw(g, k, n); g.restore(); };
  // 上が透明、下に色がついたカプセル。SSRは虹色のしま
  function capsule(g, x, y, r, rare, rot) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = '#e9f6ff3d'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#ffffff40'; g.beginPath(); g.arc(0, 0, r * .5, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, r, -.12, Math.PI + .12); g.closePath(); g.clip();
    if (top2(rare)) for (let i = 0; i < 7; i++) { g.fillStyle = FX[rare] ? FX[rare][0][i % FX[rare][0].length] : `hsl(${i * 51} 90% 62%)`; g.fillRect(-r + i * r * 2 / 7, -r, r * 2 / 7 + 1, r * 2); } else { g.fillStyle = RC[rare]; g.fillRect(-r, -r, r * 2, r * 2); g.fillStyle = '#ffffff38'; g.fillRect(-r, -r, r * .7, r * 2); }
    g.restore(); g.strokeStyle = '#ffffffd0'; g.lineWidth = Math.max(1.5, r * .05); g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, r * .1); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * .74, Math.PI * 1.12, Math.PI * 1.36); g.stroke(); g.restore();
  }
  // 看板：ネオンの床と、ドット絵のガチャマシン
  function banner(t) {
    if (calm.matches) t = 0; const [g, w, h] = fit($('bn')); if (!w) return; const cx = w / 2, z = Math.min(w / 100, h / 62), fl = h * .7, box = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(Math.round(cx + x * z), Math.round(h + y * z), Math.round(a * z), Math.round(b * z)); };
    g.fillStyle = '#07041a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { g.fillStyle = Math.sin(t * 2 + i * 1.7) > .5 ? '#fff' : i % 3 ? '#4a3fa8' : '#2ee6ff'; g.fillRect(i * 137 % w, i * 71 % fl, 3, 3); }
    g.fillStyle = '#12083a'; g.fillRect(0, fl, w, h - fl); g.strokeStyle = '#7a2bd6'; g.lineWidth = 3; g.beginPath(); for (let i = -9; i <= 9; i++) { g.moveTo(cx + i * w * .07, fl); g.lineTo(cx + i * w * .24, h); } for (let i = 0; i < 6; i++) { const y = fl + (h - fl) * ((i + t * .5 % 1) / 6) ** 2; g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); g.fillStyle = '#ff3d9a'; g.fillRect(0, fl - 3, w, 3);
    // マシン：[色, 左, 下から, 幅, 高さ]
    box('#ff3d9a', -14, -47, 28, 2); box('#ff3d9a', -16, -45, 32, 38); box('#2ee6ff', -14, -44, 28, 21); box('#14104a', -13, -43, 26, 19);
    [[-9, 0], [-3.5, 1], [2.5, 2], [8.5, 0], [-6.5, 2], [0, 0], [6, 1]].forEach(([x, c], i) => { const y = (i > 3 ? -32.5 : -27.5) - Math.max(0, Math.sin(t * 4 + i * 2)) * 1.6; box(['#2ee6ff', '#ffe14a', '#ff3d9a'][c], x - 2.5, y - 2, 5, 2); box('#fff', x - 2.5, y, 5, 2); box(['#2ee6ff', '#ffe14a', '#ff3d9a'][c], x - 1.5, y - 3, 3, 1); });
    box('#a3105a', -14, -21, 28, 13); box('#ffe14a', -10, -19, 8, 8); box('#a86b00', Math.floor(t * 1.5) % 2 ? -10 : -7, Math.floor(t * 1.5) % 2 ? -16 : -19, Math.floor(t * 1.5) % 2 ? 8 : 2, Math.floor(t * 1.5) % 2 ? 2 : 8); box('#07041a', 2, -18, 10, 8); box('#2ee6ff', 2, -10, 10, 1); box('#ff3d9a', -18, -7, 36, 2);
    const b = i => Math.floor(Math.abs(Math.sin(t * 2.4 + i)) * 3) * .7 * z;
    thing(g, 3, 4, cx - 40 * z, h - 20 * z - b(1), z * .62); thing(g, 2, 4, cx + 40 * z, h - 20 * z - b(2), z * .62); thing(g, 0, 4, cx - 28 * z, h - 8 * z - b(3), z * .72); thing(g, 1, 4, cx + 28 * z, h - 8 * z - b(4), z * .72);
    Icons.draw(g, 0, cx - 36 * z, h - 43 * z + b(5), 48); Icons.draw(g, 11, cx + 36 * z - 48, h - 43 * z + b(6), 48);
  }
  const bounce = p => { if (p < .55) return (p / .55) ** 2; p = (p - .775) / .225; return 1 - (p < 1 ? (1 - p * p) * .16 : 0); };
  function stage(t) {
    const [g, w, h] = fit($('pc')); if (!w) return; const e = t - run.t0, cx = w / 2, cy = h * .42, u = Math.min(w, h * .7), col = r => top2(r) ? hue(t) : RC[r];
    g.fillStyle = '#07041a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = i % 5 ? '#6f66a8' : '#fff'; const s = i % 7 ? 3 : 6; g.fillRect(i * 137 % w, (i * 211 + t * (8 + i % 5 * 6)) % h, s, s); }
    if (run.phase === 'end') return;
    if (run.phase === 'drop') {
      const n = run.list.length, cols = n > 1 ? 5 : 1, R = n > 1 ? u / 15 : u / 6;
      run.list.forEach((o, i) => { const p = Math.min(1, Math.max(0, e - i * .07) / .9), x = cx + (i % cols - (cols - 1) / 2) * R * 2.6, y = h * .45 + Math.floor(i / cols) * R * 2.8 - (n > 1 ? R : 0); if (p > .5) { g.globalAlpha = .35; g.fillStyle = col(o.p.r); g.beginPath(); g.arc(x, y, R * (1.35 + Math.sin(t * 6 + i) * .1), 0, 7); g.fill(); g.globalAlpha = 1; } capsule(g, x, -R + (y + R) * bounce(p), R, o.p.r, (1 - p) * 5); });
      if (e > 1.9 + n * .07) shake(); return;
    }
    const o = run.list[run.i], r = o.p.r, len = FX[r] ? FX[r][1] : r === 'SSR' ? 1.15 : .5;
    if (run.phase === 'shake') {
      const p = Math.min(1, e / len), q = p * (top2(r) ? 9 : 5); g.globalAlpha = p * .8; rays(g, cx, cy, w + h, 12, t * .8, FX[r] ? i => i % 2 ? '#07041a' : FX[r][0][(i >> 1) % FX[r][0].length] : r === 'SSR' ? i => i % 2 ? '#07041a' : hue(t, i) : RC[r] + '66'); g.globalAlpha = 1;
      capsule(g, cx + Math.sin(t * 60) * q, cy, u / 5 * (1 + p * .12), r, Math.sin(t * 45) * .12 * p); if (p === 1) show(); return;
    }
    rays(g, cx, cy, w + h, 14, t * .25, FX[r] ? i => i % 2 ? '#1a1030' : r === 'UR' || r === 'MYTHIC' ? hue(t, i) : FX[r][0][(i >> 1) % 2] : r === 'SSR' ? i => `hsl(${(i * 26 + t * 60) % 360} 85% 58%)` : r === 'SR' ? '#5a4200' : '#0d3f5c');
    g.fillStyle = '#3a3190'; g.strokeStyle = top2(r) ? hue(t) : RC[r]; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, u * .3, 0, 7); g.fill(); g.stroke();
    const p = Math.min(1, e / .35), z = u / 62 * (p < 1 ? 1.25 * p * (2 - p) : 1 + .25 * Math.max(0, 1 - (e - .35) * 6));
    if (r !== 'R') for (let i = 0; i < (FX[r] ? FX[r][3] : r === 'SSR' ? 40 : 16); i++) { const a = i * 2.4, d = u * (.2 + Math.min(1, e * 1.3) * (.2 + i % 5 * .09)), y = cy + Math.sin(a) * d + e * e * 26; g.save(); g.translate(cx + Math.cos(a) * d, y); g.rotate(e * 5 + i); g.fillStyle = top2(r) ? hue(t, i) : '#ffd23f'; g.fillRect(-5, -3, 10, 6); g.restore(); }
    let n = o.n, sx = 0, white = e < .3 ? 1 - e / .3 : 0;
    if (o.evo) {
      if (e < MELT) { n = o.p.n; sx = Math.sin(t * 70) * e * 7; } else {
        white = Math.max(0, 1 - (e - MELT) / .3); const c = $('cap1').lastChild;
        if (!o.melted) { o.melted = true; [1047, 1319, 1568, 2093].forEach((f, i) => SFX(f, .25, f, 'square', i * .1)); c.textContent = '氷がとけた！　コイン +' + o.back; c.className = ''; }
      }
    }
    thing(g, o.p.k, n, cx + sx, cy + 12.5 * z + Math.sin(t * 2.4) * 3, z); if (white) { g.globalAlpha = white; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  }
  Icons.apply(G.look(S, 5, S.eq[5]), S.app); addEventListener('dg-photo', () => { Icons.apply(G.look(S, 5, S.eq[5]), S.app); if (!run && !$('gacha').hidden && !$('gBook').hidden) { const y = scrollY; book(); scrollTo(0, y); } });
  window.GachaUI = {
    open, book: () => { open(); book(); }, coins, eq: () => S.eq.slice(0, 5), icon: () => G.look(S, 5, S.eq[5]),
    reward: (game, lost, drops) => { load(); const c = G.reward(S, game, lost, drops); save(); coins(); return c; },
    data: () => { load(); return G.fix(S); },
    // アカウントと合わせた中身を入れる（演出の途中なら、画面は終わってから変わる）
    put(o) { S = G.fix(o); keep(); coins(); Icons.apply(G.look(S, 5, S.eq[5]), S.app); if ($('gacha').hidden || run) return; if (!$('gBook').hidden) { const y = scrollY; book(); scrollTo(0, y); } else top(); },
    frame: t => { if (run) stage(t); else if (!$('gTop').hidden) banner(t); }
  };
})();

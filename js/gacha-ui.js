// ガチャの画面と演出
(function () {
  const G = Gacha, $ = i => document.getElementById(i), KEY = 'dg-gacha';
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let S; try { S = G.fix(JSON.parse(localStorage.getItem(KEY))); } catch { S = G.fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 保存できなくても遊べる */ } };
  // ほかのタブで増減したら合わせる
  const load = () => { try { const o = localStorage.getItem(KEY); if (o) S = G.fix(JSON.parse(o)); } catch { /* 今の値のまま */ } };
  const coins = () => document.querySelectorAll('.coins').forEach(e => { e.textContent = S.coin.toLocaleString('ja-JP'); });
  const BASE = [...Core.KINDS.map(() => '無地'), 'G'], RC = { R: '#4aa8f0', SR: '#ffb400', SSR: '#ff5f9e' };
  const hue = (t, i = 0) => `hsl(${(t * 90 + i * 40) % 360} 95% 62%)`;

  function top() {
    coins(); $('gift').hidden = S.gift; const left = G.CEIL - S.miss;
    $('ceilT').textContent = left === 1 ? '次の1回でSSR確定！' : `あと${left}回以内にSSR確定`; $('ceilB').style.width = S.miss / G.CEIL * 100 + '%';
    $('p1').disabled = S.coin < G.COST; $('p10').disabled = S.coin < G.COST * 10;
  }
  function open() { load(); $('gTop').hidden = false; $('gBook').hidden = true; $('pull').hidden = true; run = null; top(); }
  $('gift').onclick = () => { load(); if (!S.gift) { S.gift = true; S.coin += G.GIFT; save(); SFX(990, .08); SFX(1320, .3, 1320, 'square', .08); } top(); };

  // ---- コレクション ----
  function card(p, o = {}) {
    const has = o.has !== false, b = mk(o.tap ? 'button' : 'div', 'it ' + (p.r || '')); if (o.tap) b.type = 'button';
    const c = mk('canvas'); Skins.icon(c, p.k, p.n, !has); b.append(mk('u', '', p.r || '基本'), c, mk('div', '', has ? p.name : '？？？')); return b;
  }
  function book() {
    load(); $('gTop').hidden = true; $('gBook').hidden = false; scrollTo(0, 0); $('gotN').textContent = Object.keys(S.own).length + ' / ' + G.PRIZES.length;
    $('shelf').replaceChildren(...[5, 0, 1, 2, 3, 4].map(k => {
      const w = mk('section'), d = mk('div');
      [{ k, n: 0, name: BASE[k] }, ...G.PRIZES.filter(p => p.k === k)].forEach(p => {
        const has = p.n === 0 || !!S.own[p.id], b = card(p, { has, tap: true }); b.disabled = !has; if (S.eq[k] === p.n) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); }
        b.onclick = () => { load(); S.eq[k] = p.n; save(); if (k === 5) Icons.apply(p.n); SFX(660, .07, 990); const y = scrollY; book(); scrollTo(0, y); }; d.append(b);
      });
      w.append(mk('h3', '', k === 5 ? 'アイコン' : '重さ' + (k + 1) + 'の重り'), d); return w;
    }));
  }
  $('toBook').onclick = book; $('bookBack').onclick = open;
  $('toRate').onclick = () => $('rate').showModal();
  Object.entries(G.RATE).forEach(([r, x]) => { const n = G.PRIZES.filter(p => p.r === r).length, p = mk('p'); p.append(mk('b', '', `${r}（${n}種）`), mk('span', '', `${x}%　1種あたり ${+(x / n).toFixed(2)}%`)); $('rateT').append(p); });
  $('rateT').append(mk('small', '', `10回引くと、SR以上が必ず1つ出ます。SSRが出ないまま${G.CEIL}回目になると、必ずSSRが出ます。かぶったときは、R ${G.BACK.R}枚・SR ${G.BACK.SR}枚・SSR ${G.BACK.SSR}枚のコインが戻ります。`));

  // ---- 引く ----
  let run = null;       // { list, i, t0, phase: drop | shake | show }
  const now = () => performance.now() / 1000, calm = matchMedia('(prefers-reduced-motion: reduce)');
  function pull(n) {
    load(); const list = G.pull(S, n); if (!list) return top(); save(); coins();       // 演出の途中で閉じても、引いた分は残る
    run = { list, n, i: 0, t0: now(), phase: 'drop' }; $('pull').hidden = false; $('res').hidden = true; $('skip').hidden = false; $('cap1').replaceChildren(); $('skip').focus({ preventScroll: true });
    if (calm.matches) return result();
    list.forEach((_, i) => SFX(300 + i * 30, .1, 120, 'square', .45 + i * .07));
  }
  function shake() { run.phase = 'shake'; run.t0 = now(); $('cap1').replaceChildren(); const r = run.list[run.i].p.r; if (r === 'SSR') for (let i = 0; i < 9; i++) SFX(400 + i * 110, .1, 500 + i * 110, 'square', i * .1); else SFX(300, .2, 600); }
  function show() {
    run.phase = 'show'; run.t0 = now(); const o = run.list[run.i], r = o.p.r;
    $('cap1').replaceChildren(mk('b', r, r), mk('strong', '', o.p.name), mk('span', o.isNew ? '' : 'dup', o.isNew ? 'NEW' : 'かぶり　コイン +' + o.back));
    (r === 'SSR' ? [784, 988, 1175, 1568] : r === 'SR' ? [784, 1046] : [784]).forEach((f, i) => SFX(f, .22, f, 'square', i * .1));
  }
  function next() { if (!run || run.phase === 'end') return; if (run.phase === 'drop') return shake(); if (run.phase === 'shake') return show(); if (now() - run.t0 < .25) return; if (++run.i >= run.list.length) return result(); shake(); }
  function result() {
    run.phase = 'end'; run.t0 = now(); $('skip').hidden = true; $('cap1').replaceChildren(); $('res').hidden = false;
    $('grid').replaceChildren(...run.list.map(o => { const c = card(o.p); c.append(mk('s', '', o.isNew ? 'NEW' : '+' + o.back + '枚')); return c; }));
    $('again').textContent = `もう${run.n}回（${G.COST * run.n}枚）`; $('again').disabled = S.coin < G.COST * run.n; coins(); $('done').focus({ preventScroll: true });
  }
  $('p1').onclick = () => pull(1); $('p10').onclick = () => pull(10); $('again').onclick = () => pull(run.n);
  $('done').onclick = open; $('wear').onclick = () => { open(); book(); };
  $('pull').onclick = e => { if (!e.target.closest('button')) next(); };
  $('skip').onclick = () => { if (run && run.phase !== 'end') result(); };
  addEventListener('keydown', e => { if (run && run.phase !== 'end' && (e.code === 'Space' || e.code === 'Enter') && e.target.id !== 'skip') { e.preventDefault(); next(); } if (run && e.code === 'Escape' && run.phase !== 'end') result(); });

  // ---- 描画 ----
  function fit(cv) { const r = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.globalAlpha = 1; return [g, w, h]; }
  function rays(g, x, y, R, n, t, col) { for (let i = 0; i < n; i++) { const a = t + i / n * Math.PI * 2; g.fillStyle = typeof col === 'function' ? col(i) : col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(a + Math.PI / n) * R, y + Math.sin(a + Math.PI / n) * R); g.fill(); } }
  const thing = (g, k, n, x, y, z, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z); Skins.draw(g, k, n); g.restore(); };
  // 上が透明、下に色がついたカプセル。SSRは虹色のしま
  function capsule(g, x, y, r, rare, rot) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = '#e9f6ff3d'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#ffffff40'; g.beginPath(); g.arc(0, 0, r * .5, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, r, -.12, Math.PI + .12); g.closePath(); g.clip();
    if (rare === 'SSR') for (let i = 0; i < 7; i++) { g.fillStyle = `hsl(${i * 51} 90% 62%)`; g.fillRect(-r + i * r * 2 / 7, -r, r * 2 / 7 + 1, r * 2); } else { g.fillStyle = RC[rare]; g.fillRect(-r, -r, r * 2, r * 2); g.fillStyle = '#ffffff38'; g.fillRect(-r, -r, r * .7, r * 2); }
    g.restore(); g.strokeStyle = '#ffffffd0'; g.lineWidth = Math.max(1.5, r * .05); g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, r * .1); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * .74, Math.PI * 1.12, Math.PI * 1.36); g.stroke(); g.restore();
  }
  function banner(t) {
    if (calm.matches) t = 0; const [g, w, h] = fit($('bn')); if (!w) return; const cx = w / 2, cy = h * .62, z = Math.min(w / 100, h / 62);
    g.fillStyle = '#ff5a4e'; g.fillRect(0, 0, w, h); rays(g, cx, cy, w + h, 14, t * .12, '#ff7a55'); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(cx, cy - 4 * z, 21 * z, 0, 7); g.fill(); g.fillStyle = '#ffe99a'; g.beginPath(); g.arc(cx, cy - 4 * z, 18 * z, 0, 7); g.fill();
    for (let i = 0; i < 22; i++) { const y = (i * 53 + t * 34) % (h + 20) - 10, x = (i * 97 + Math.sin(t + i) * 12) % w; g.save(); g.translate(x, y); g.rotate(t * 2 + i); g.fillStyle = ['#fff', '#ffe14a', '#2ec4b6', '#ff9ec0'][i % 4]; g.fillRect(-4, -2.5, 8, 5); g.restore(); }
    const b = i => Math.abs(Math.sin(t * 2.4 + i)) * 1.6 * z;
    thing(g, 3, 4, cx - 34 * z, h - 11 * z - b(1), z * .82, -.12); thing(g, 2, 4, cx + 34 * z, h - 11 * z - b(2), z * .82, .1); thing(g, 0, 4, cx - 21 * z, h - 8 * z - b(3), z * .8); thing(g, 1, 4, cx + 21 * z, h - 8 * z - b(4), z * .8); thing(g, 4, 4, cx, cy + 9 * z, z * 1.15);
  }
  const bounce = p => { if (p < .55) return (p / .55) ** 2; p = (p - .775) / .225; return 1 - (p < 1 ? (1 - p * p) * .16 : 0); };
  function stage(t) {
    const [g, w, h] = fit($('pc')); if (!w) return; const e = t - run.t0, cx = w / 2, cy = h * .42, u = Math.min(w, h * .7), col = r => r === 'SSR' ? hue(t) : RC[r];
    g.fillStyle = '#14102e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = i % 5 ? '#6f66a8' : '#fff'; const s = i % 7 ? 2 : 3; g.fillRect(i * 137 % w, (i * 211 + t * (8 + i % 5 * 6)) % h, s, s); }
    if (run.phase === 'end') return;
    if (run.phase === 'drop') {
      const n = run.list.length, cols = n > 1 ? 5 : 1, R = n > 1 ? u / 15 : u / 6;
      run.list.forEach((o, i) => { const p = Math.min(1, Math.max(0, e - i * .07) / .9), x = cx + (i % cols - (cols - 1) / 2) * R * 2.6, y = h * .45 + Math.floor(i / cols) * R * 2.8 - (n > 1 ? R : 0); if (p > .5) { g.globalAlpha = .35; g.fillStyle = col(o.p.r); g.beginPath(); g.arc(x, y, R * (1.35 + Math.sin(t * 6 + i) * .1), 0, 7); g.fill(); g.globalAlpha = 1; } capsule(g, x, -R + (y + R) * bounce(p), R, o.p.r, (1 - p) * 5); });
      if (e > 1.9 + n * .07) shake(); return;
    }
    const o = run.list[run.i], r = o.p.r, len = r === 'SSR' ? 1.15 : .5;
    if (run.phase === 'shake') {
      const p = Math.min(1, e / len), q = p * (r === 'SSR' ? 9 : 5); g.globalAlpha = p * .8; rays(g, cx, cy, w + h, 12, t * .8, r === 'SSR' ? i => i % 2 ? '#14102e' : hue(t, i) : RC[r] + '66'); g.globalAlpha = 1;
      capsule(g, cx + Math.sin(t * 60) * q, cy, u / 5 * (1 + p * .12), r, Math.sin(t * 45) * .12 * p); if (p === 1) show(); return;
    }
    rays(g, cx, cy, w + h, 14, t * .25, r === 'SSR' ? i => `hsl(${(i * 26 + t * 60) % 360} 85% 58%)` : r === 'SR' ? '#8a5a00' : '#23457a');
    g.fillStyle = r === 'SSR' ? '#fff6cf' : r === 'SR' ? '#ffe08a' : '#cfe9ff'; g.beginPath(); g.arc(cx, cy, u * .29, 0, 7); g.fill();
    const p = Math.min(1, e / .35), z = u / 62 * (p < 1 ? 1.25 * p * (2 - p) : 1 + .25 * Math.max(0, 1 - (e - .35) * 6));
    if (r !== 'R') for (let i = 0; i < (r === 'SSR' ? 40 : 16); i++) { const a = i * 2.4, d = u * (.2 + Math.min(1, e * 1.3) * (.2 + i % 5 * .09)), y = cy + Math.sin(a) * d + e * e * 26; g.save(); g.translate(cx + Math.cos(a) * d, y); g.rotate(e * 5 + i); g.fillStyle = r === 'SSR' ? hue(t, i) : '#ffd23f'; g.fillRect(-5, -3, 10, 6); g.restore(); }
    thing(g, o.p.k, o.p.n, cx, cy + 12.5 * z + Math.sin(t * 2.4) * 3, z); if (e < .3) { g.globalAlpha = 1 - e / .3; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  }
  Icons.apply(S.eq[5]);
  window.GachaUI = {
    open, book: () => { open(); book(); }, coins, eq: () => S.eq.slice(0, 5),
    reward: (game, lost, drops) => { load(); const c = G.reward(S, game, lost, drops); save(); coins(); return c; },
    frame: t => { if (run) stage(t); else if (!$('gTop').hidden) banner(t); }
  };
})();

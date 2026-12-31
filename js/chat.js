// 部屋のチャット。部屋の中継（net.js）でみんなに同時に送り、オーナーの端末が控えを持つ。
// 届かなかった分や、あとから来た人の分は、オーナーが配る部屋の状態（st）に付けた控えで埋める。どこにも保存しない
(function () {
  const LEN = 40, KEEP = 60, SHARE = 12;      // 1通の長さ、画面に残す数、控えとして配る数
  const QUICK = ['よろしく！', 'ナイス！', 'やられた〜', 'ちょっと待って', 'もう一回！', 'おつかれ！', '👍', '😂', '😭', '🔥', '😡', '👀'];
  const tidy = x => typeof x === 'string' ? Array.from(x.replace(/[\s\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, m => /\u200d/.test(m) ? m : ' ').trim()).slice(0, LEN).join('') : '';
  // A: { me, el, beep, mem, send(m), host(), name(id), color(id), can(), quick() }
  window.Chat = A => {
    const $ = i => document.getElementById(i), box = $('chat'), log = $('chatLog'), f = $('chatForm'), x = $('chatIn'), pops = $('pops'), bs = document.querySelectorAll('.chatB');
    let all = [], mine = [], unread = 0, first = true, last = 0, pop = A.mem.get('pop') !== '0';
    const k = m => m.id + ':' + m.n, open = () => !box.hidden;
    const row = m => { const li = A.el('li', m.id === A.me ? 'me' : ''); li.style.setProperty('--c', A.color(m.id)); li.append(A.el('b', '', m.id === A.me ? 'あなた' : m.w), A.el('span', '', m.x)); return li; };
    function badge() { bs.forEach(b => { const t = 'チャット' + (unread ? ' ' + Math.min(99, unread) : ''); if (b.textContent !== t) b.textContent = t; b.classList.toggle('new', unread > 0); }); }
    function draw() { log.replaceChildren(...(all.length ? all.map(row) : [A.el('li', 'none', 'まだメッセージはありません')])); log.scrollTop = 1e6; }
    function put(m, quiet) {
      if (all.some(q => k(q) === k(m))) return false; all.push(m); if (all.length > KEEP) all.shift();
      if (open()) draw(); else if (m.id !== A.me && !quiet) { unread++; badge(); }
      if (m.id !== A.me && !quiet) { A.beep(880, .07, 1180); if (pop && !open()) { const p = row(m); pops.append(p); while (pops.children.length > 3) pops.firstChild.remove(); setTimeout(() => p.remove(), 5000); } }
      return true;
    }
    function show(on) { box.hidden = !on; if (on) { unread = 0; pops.replaceChildren(); badge(); draw(); } else x.blur(); }
    function say(t) {
      t = tidy(t); const n = Date.now(); if (!t || !A.can() || n - last < 500) return false; last = n;
      const m = { id: A.me, n, x: t, w: A.name(A.me) || '' }; put(m); if (!A.host()) mine.push({ m, c: 0 }); A.send({ t: 'chat', id: m.id, n, x: t }); return true;
    }
    bs.forEach(b => { b.onclick = () => { A.beep(520, .06, 780); show(!open()); }; });
    $('chatX').onclick = () => show(false);
    f.onsubmit = e => { e.preventDefault(); if (say(x.value)) x.value = ''; };
    QUICK.forEach(t => { const b = A.el('button', '', t); b.type = 'button'; b.onclick = () => { if (say(t) && A.quick()) show(false); }; $('chatQ').append(b); });
    const pl = () => { $('chatP').textContent = '吹き出し ' + (pop ? 'オン' : 'オフ'); }; $('chatP').onclick = () => { pop = !pop; A.mem.set('pop', pop ? '1' : '0'); if (!pop) pops.replaceChildren(); pl(); }; pl();
    // 文字を打つ間、ゲームの操作に伝えない
    ['keydown', 'pointerdown', 'mousedown', 'touchstart'].forEach(t => box.addEventListener(t, e => { if (t === 'keydown' && e.key === 'Escape') show(false); e.stopPropagation(); }, { passive: true }));
    badge();
    return {
      // 使えるときだけボタンを出す
      sync() { const on = A.can(); bs.forEach(b => { b.hidden = !on; }); if (!on && open()) show(false); },
      clear() { all = []; mine = []; unread = 0; first = true; pops.replaceChildren(); show(false); badge(); },
      got(m) { const w = A.name(m.id), t = tidy(m.x); if (w && t && m.id !== A.me && Number.isSafeInteger(m.n)) put({ id: m.id, n: m.n, x: t, w }); },
      share: () => all.slice(-SHARE),
      // オーナーの控えと合わせる。自分の分が控えにあれば、届いている
      merge(l) {
        if (!Array.isArray(l)) return; const ok = l.slice(-SHARE).filter(m => m && typeof m.id === 'string' && Number.isSafeInteger(m.n) && tidy(m.x)).map(m => ({ id: m.id, n: m.n, x: tidy(m.x), w: tidy(m.w).slice(0, 8) }));
        ok.forEach(m => put(m, first)); first = false; mine = mine.filter(p => !ok.some(m => k(m) === k(p.m)));
      },
      retry() { mine = mine.filter(p => p.c++ < 6); mine.forEach(p => { if (p.c > 1) A.send({ t: 'chat', id: p.m.id, n: p.m.n, x: p.m.x }); }); }
    };
  };
})();

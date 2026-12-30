// コイン・景品・えらんだアイコンを、ログインしたアカウントに保存する（users/{自分}/gamecenter/wallet。本人だけが読み書きできる）
// 端末の中の保存がいつも手元の正本で、アカウントには「前回合わせてから増減した分」だけを足す。だから電波がなくても遊べて、複数の端末で遊んでも消えない
(function () {
  const G = Gacha, $ = i => document.getElementById(i), KEY = 'dg-gacha-link';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => localStorage.setItem(k, JSON.stringify(v));      // 書けないときは合わせるのをやめる（二重に足さないため）
  let user = null, state = 'off', timer = 0, again = false, busy = false;      // state: off / load / login / sync / ok / err

  // link: { uid, dev: この端末の印, base: 前回合わせたときの中身, out: 送ったが返事を確かめていない分 }
  function link(uid) {
    let l = read(KEY); if (l && l.uid === uid) return l;
    // 別の人のアカウントに替わったら、前の人の分をしまって、混ざらないようにする
    if (l && l.uid) { write(KEY + '-' + l.uid, { l, s: GachaUI.data() }); const o = read(KEY + '-' + uid); if (o) { GachaUI.put(o.s); write(KEY, o.l); return o.l; } GachaUI.put(G.fresh()); }
    l = { uid, dev: Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join(''), base: null, out: null }; write(KEY, l); return l;
  }
  async function once() {
    const who = user, { F, db } = Friends.account.tools(), doc = F.doc(db, 'users', who.uid, 'gamecenter', 'wallet'); link(who.uid); let snap, sum;
    await F.runTransaction(db, async tx => {
      const d = await tx.get(doc), r = d.exists() ? d.data() : null, seen = Object.assign({}, r && r.seen), l = link(who.uid); if (user !== who) throw new Error('changed');
      if (l.out && r && seen[l.dev] === l.out.n) l.base = l.out.snap;      // 前回、届いていたのに返事を受け取れなかった
      snap = GachaUI.data(); sum = G.merge(r, snap, r ? l.base : null); seen[l.dev] = (seen[l.dev] || 0) + 1; l.out = { n: seen[l.dev], snap }; write(KEY, l);
      tx.set(doc, Object.assign({}, sum, { seen, at: F.serverTimestamp() }));
    });
    if (user !== who) return; const l = link(who.uid), cur = GachaUI.data(); GachaUI.put(G.merge(sum, cur, snap)); l.base = sum; l.out = null; write(KEY, l);
    if (JSON.stringify(cur) !== JSON.stringify(snap)) again = true;      // 送っている間に増減した分は、もう一度
  }
  const lock = f => navigator.locks ? navigator.locks.request('dg-wallet', f) : f();      // 2つのタブで同時に合わせない
  async function sync() {
    clearTimeout(timer); if (!user || Admin.on) return; if (busy) { again = true; return; } busy = true; show('sync');
    try { do { again = false; await lock(once); } while (again && user); if (user) show('ok'); }
    catch (e) { if (user) { console.warn(e); show('err'); timer = setTimeout(sync, 60000); } }
    busy = false; if (again && user && state !== 'err') sync();
  }
  function show(s) {
    if (Admin.on) { $('acT').textContent = '管理者モード：景品は全部使えて、コインは減りません。ふだんのコインと景品は、別に残っています'; $('acct').className = 'ok'; $('acBtn').hidden = false; $('acBtn').textContent = '管理者モードをやめる'; $('acBtn').onclick = Admin.leave; return; }
    state = s; const b = $('acBtn'), T = {
      off: ['コインと景品は、このスマホの中だけにあります', 'つなぐ'], load: ['アカウントを確かめています…'], login: ['ログインすると、コインと景品をアカウントに保存します。追加し直しても、機種を変えても消えません', 'Googleでログインして保存'],
      sync: ['アカウントに保存中…'], ok: ['アカウントに保存しました'], err: ['アカウントに保存できませんでした。コインと景品は、このスマホに残っています', 'もう一度保存する']
    }[s];
    const e = s === 'login' && (Friends.account.inApp ? 'このアプリの中ではログインできません。メニューから「ブラウザで開く」を選んでください。' : Friends.account.err());
    $('acT').textContent = e || T[0]; $('acct').className = s; b.hidden = !T[1] || (s === 'login' && Friends.account.inApp); b.textContent = T[1] || ''; b.disabled = false;
  }
  $('acBtn').onclick = async () => { SFX(520, .06, 780); $('acBtn').disabled = true; if (state === 'login') { await Friends.account.login(); if (!user) show('login'); } else if (state === 'err') sync(); else open(); };
  function open() { if (Admin.on) return; if (user) sync(); else { show('load'); Friends.account.start().then(() => { if (state === 'load' && Friends.account.failed()) show('off'); }); } }
  Friends.account.watch(u => { const was = user; user = u; if (!u) { clearTimeout(timer); show('login'); } else if (!was || was.uid !== u.uid) sync(); });
  document.addEventListener('visibilitychange', () => { if (user && state !== 'sync') { clearTimeout(timer); if (!document.hidden) sync(); } });
  addEventListener('online', () => { if (state === 'err') sync(); });
  window.Wallet = { open, touch: () => { if (user) { clearTimeout(timer); timer = setTimeout(sync, 1200); } } };
  show('off');
})();

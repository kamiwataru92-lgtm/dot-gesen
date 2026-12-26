// フレンド。Kalender と同じ Firebase アカウント（Google ログイン）を使う。
// 同じログインで、コインと景品もアカウントに保存する（js/wallet.js）。
// 置き場所： users/{自分}/gamecenter/me ＝名前とリンクの控え、gcInvites ＝フレンドリンク、gcFriends ＝フレンドの組、gcStatus ＝今いる部屋
// 読み書きできる人は firestore.rules で決めている。
(function () {
  // Kalender の firebase-config.js と同じ値。公開してよい種類のもの
  const CONFIG = { apiKey: 'AIzaSyDYHcUl6q-uPhQ8Agxb712erH9F3gV0GSQ', authDomain: 'kalender-abab5.firebaseapp.com', projectId: 'kalender-abab5', storageBucket: 'kalender-abab5.firebasestorage.app', messagingSenderId: '260875711244', appId: '1:260875711244:web:c0cc4a8eafc3db86e94f29' };
  const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-', BEAT = 60000, FRESH = 180000, MAX = 50;
  const $ = i => document.getElementById(i), mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const q = new URLSearchParams(location.search), emu = q.get('fb') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? q.get('fb') : null;      // 動作確認用：手元のエミュレータに、この名前の人としてつなぐ
  const mem = { get: k => { try { return localStorage.getItem('dg-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('dg-' + k, v); } catch { /* 保存できなくても遊べる */ } } };
  const inApp = /Line\/|Instagram|FBAN|FBAV|MicroMessenger/.test(navigator.userAgent);      // アプリの中のブラウザでは Google ログインが使えない

  let A, F, auth, db, boot, user, my = null, state = 'off', err = '', shown = false, adding = false;      // state: off / load / login / ready
  let friends = [], st = {}, subs = {}, offList = null, offInvite = null, token = '', invite = null, asking = null;
  let room = null, sent = '', beat = 0, tell = () => {};

  const mine = () => F.doc(db, 'users', user.uid, 'gamecenter', 'me'), inv = t => F.doc(db, 'gcInvites', t), stat = u => F.doc(db, 'gcStatus', u);
  const fail = e => { console.warn(e); err = e && e.code === 'permission-denied' ? 'フレンド機能の準備がまだ終わっていません（データベースのルールが未設定です）。' : 'つながりませんでした。電波を確かめて、もう一度試してください。'; draw(); };

  function load() {
    if (boot) return boot; state = 'load'; draw();
    return boot = (async () => {
      const [a, b, c] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(SDK + n + '.js')));
      const app = a.initializeApp(CONFIG); A = b; F = c; auth = A.getAuth(app); auth.languageCode = 'ja'; db = F.getFirestore(app);
      if (emu) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
      A.onAuthStateChanged(auth, u => { signed(u).catch(fail); });
    })().catch(e => { boot = null; state = 'off'; fail(e); });
  }
  async function login() {
    err = '';
    try {
      if (emu) return await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: emu, email: emu + '@example.com', email_verified: true })));
      const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      try { await A.signInWithPopup(auth, p); }
      catch (e) {
        if (/popup-closed|cancelled-popup/.test(e.code)) return;
        if (!/popup-blocked|operation-not-supported/.test(e.code)) throw e;
        if (token) try { sessionStorage.setItem('dg-friend', token); } catch { /* 戻ってきたらリンクを開き直してもらう */ }
        await A.signInWithRedirect(auth, p);
      }
    } catch (e) { console.warn(e); err = 'ログインできませんでした。もう一度試してください。'; draw(); }
  }
  function clear() { if (offList) offList(); offList = null; offInvite = null; Object.values(subs).forEach(f => f()); subs = {}; st = {}; friends = []; my = null; invite = null; sent = ''; }
  async function signed(u) {
    clear(); user = u; tell(u); if (u) mem.set('fr', '1'); if (!u) { state = 'login'; return draw(); }
    state = 'load'; draw(); const d = await F.getDoc(mine()); if (user !== u) return;
    my = Object.assign({ name: '', token: '' }, d.data()); state = 'ready'; err = '';
    if (my.name) await ready(); draw(); await lookup();
  }
  // 名前が決まったら、フレンドの一覧と自分の状態を動かし始める
  async function ready() {
    mem.set('fr', '1'); if (!mem.get('name')) mem.set('name', my.name);
    if (!offList) offList = F.onSnapshot(F.query(F.collection(db, 'gcFriends'), F.where('users', 'array-contains', user.uid)), snap => {
      friends = snap.docs.map(d => { const x = d.data(), id = x.users.find(i => i !== user.uid); return { doc: d.id, id, ok: x.at != null, name: String(x.names[id] || '？').slice(0, 8) }; }).sort((a, b) => a.name.localeCompare(b.name, 'ja')); watch(); draw();
    }, fail);
    if (!my.token) await renew(); push(true);
  }
  async function setName(n) {
    const old = my.name, was = my.token; my.name = n; mem.set('name', n); await F.setDoc(mine(), my); await ready();
    if (old && old !== n) { const b = F.writeBatch(db); if (was) b.set(inv(was), { uid: user.uid, name: n }); friends.forEach(f => b.update(F.doc(db, 'gcFriends', f.doc), new F.FieldPath('names', user.uid), n)); await b.commit(); }
    draw();
  }
  // フレンドリンクを作り直す。前のリンクは使えなくなる
  async function renew() {
    const t = Array.from(crypto.getRandomValues(new Uint8Array(24)), x => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'[x % 55]).join(''), b = F.writeBatch(db), old = my.token;
    b.set(inv(t), { uid: user.uid, name: my.name }); if (old) b.delete(inv(old)); b.set(mine(), { name: my.name, token: t }); await b.commit(); my.token = t;
  }
  const link = () => location.origin + location.pathname + '?friend=' + my.token + '&openExternalBrowser=1' + Gate.hash;      // 後ろの印は、LINE に外のブラウザで開いてもらうため
  // 受け取ったリンク
  async function lookup() {
    if (!token || invite || !my || !my.name) return; const t = token, d = await F.getDoc(inv(t)); if (t !== token) return;
    invite = d.exists() ? { id: d.data().uid, name: String(d.data().name).slice(0, 8) } : { bad: 'このフレンドリンクは使えません。新しいリンクを送ってもらってください。' };
    if (invite.id === user.uid) invite = { bad: 'これは自分のフレンドリンクです。友達に送ってください。' };
    draw();
  }
  async function add() {
    if (adding) return; const o = invite; if (friends.length >= MAX) { invite = { bad: 'フレンドは' + MAX + '人までです。' }; return draw(); }
    adding = true;
    try {
      const users = [user.uid, o.id].sort(); if (!friends.some(f => f.id === o.id)) await F.setDoc(F.doc(db, 'gcFriends', users.join('_')), { users, names: { [user.uid]: my.name, [o.id]: o.name }, token, at: F.serverTimestamp() });
      token = ''; invite = null; SFX(784, .1); SFX(1175, .25, 1175, 'square', .1);
    } finally { adding = false; draw(); }
  }
  // 消したら、前のリンクでまた登録されないようにリンクも作り直す
  async function remove(f) { asking = null; await F.deleteDoc(F.doc(db, 'gcFriends', f.doc)); await renew(); draw(); }

  // フレンドの状態は、フレンド画面を開いている間だけ見る
  function watch() {
    const want = shown && user ? friends.filter(f => f.ok).map(f => f.id) : [];      // ok: 登録がサーバーに届いた組。届く前に読むと拒否される
    Object.keys(subs).forEach(id => { if (!want.includes(id)) { subs[id](); delete subs[id]; delete st[id]; } });
    want.forEach(id => { if (!subs[id]) subs[id] = F.onSnapshot(stat(id), d => { st[id] = d.data({ serverTimestamps: 'estimate' }); draw(); }, () => { if (subs[id]) { subs[id](); delete subs[id]; } delete st[id]; }); });
  }
  // 自分の状態を知らせる。変わったときと、1分ごと
  function push(force) {
    if (state !== 'ready' || !my || !my.name) return; const o = room || { st: 'on' }, k = JSON.stringify(o); if (!force && k === sent) return; sent = k; beat = Date.now();
    F.setDoc(stat(user.uid), Object.assign({ at: F.serverTimestamp() }, o)).catch(e => console.warn(e));
  }
  setInterval(() => { if (Date.now() - beat >= BEAT) push(true); if (shown) { watch(); draw(); } }, 15000);
  addEventListener('pagehide', () => { if (state === 'ready' && my && my.name) { sent = ''; F.deleteDoc(stat(user.uid)).catch(() => {}); } });
  addEventListener('pageshow', e => { if (e.persisted) push(true); });

  // ---- 画面 ----
  const btn = (t, fn, c) => { const b = mk('button', c || 'fbtn', t); b.type = 'button'; b.onclick = async () => { SFX(520, .06, 780); b.disabled = true; try { await fn(b); } catch (e) { fail(e); } b.disabled = false; }; return b; };
  function info(f) {
    const s = st[f.id], at = s && s.at && s.at.toMillis ? s.at.toMillis() : 0; if (!s || Date.now() - at > FRESH) return { t: 'オフライン', o: 0 };
    const g = s.st !== 'on' && App.title(s.game); if (!g || !/^[A-Z]{4}$/.test(s.code)) return { t: 'オンライン', o: 1 };
    const max = App.max(s.game), full = s.n >= max; return { t: g + ' ' + (max > 4 && s.n >= 4 ? '4人以上　' : s.n + '/' + max + '人　') + (full ? '満員' : s.st === 'room' ? '待機中' : '対戦中'), o: 2, join: full ? null : s, later: s.st === 'play' };
  }
  function nameForm() {
    const w = mk('div', 'fbox'), l = mk('label', '', 'ゲームで使う名前（8文字まで）'), i = mk('input'), e = mk('p'); i.id = 'fnm'; i.maxLength = 8; i.autocomplete = 'off'; i.value = my.name || mem.get('name') || ''; l.append(i);
    w.append(l, e, btn('決定', async () => { const n = i.value.trim().slice(0, 8); if (!n) { e.textContent = '名前を入れてください'; return; } naming = false; await setName(n); await lookup(); })); return w;
  }
  let naming = false, last = '', tip = '';
  function draw() {
    if (!shown) return;
    const list = friends.map(f => Object.assign({ f }, info(f))).sort((a, b) => b.o - a.o);
    const form = state === 'ready' && (!my.name || naming), key = JSON.stringify(form ? [state, err, 'form'] : [state, err, tip, my, invite, asking, token, list.map(x => [x.f, x.t, x.join])]);      // 入力の途中で作り直さない
    if (key === last) return; last = key;
    const out = [], p = (t, c) => out.push(mk('p', c, t)); if (err) p(err, 'ferr');
    if (state === 'off') out.push(btn('もう一度つなぐ', () => { err = ''; return load(); }));
    else if (state === 'load') p('読み込み中…');
    else if (state === 'login') {
      if (token) p('フレンドのリンクを受け取りました'); p('Kalenderと同じGoogleアカウントでログインします。コインと景品も、アカウントに保存されます。');
      if (inApp && !emu) p('このアプリの中ではログインできません。メニューから「ブラウザで開く」を選んでください。', 'ferr'); else out.push(btn('Googleでログイン', login));
    } else if (form) out.push(nameForm());
    else {
      if (invite) { const w = mk('div', 'fbox'); w.append(mk('p', '', invite.bad || invite.name + ' さんとフレンドになりますか？')); if (!invite.bad) w.append(btn('フレンドになる', add)); w.append(btn('とじる', () => { token = ''; invite = null; draw(); }, 'flink')); out.push(w); }
      const ul = mk('ul', 'flist');
      list.forEach(x => {
        const li = mk('li', 'o' + x.o), d = mk('div'); d.append(mk('b', '', x.f.name), mk('small', '', asking === x.f.id ? '消しますか？' : x.t)); li.append(d);
        if (asking === x.f.id) li.append(btn('消す', () => remove(x.f), 'fmini'), btn('やめる', () => { asking = null; draw(); }, 'fmini'));
        else { if (x.join) li.append(btn(x.later ? '次から入る' : '入る', () => App.join(x.join.game, x.join.code), 'fmini join')); const r = btn('×', () => { asking = x.f.id; draw(); }, 'fx'); r.setAttribute('aria-label', x.f.name + 'をフレンドから消す'); li.append(r); }
        ul.append(li);
      });
      if (list.length) out.push(ul); else if (!invite) p('まだフレンドがいません。リンクを送って、友達に開いてもらいましょう。');
      if (!my.token) p('フレンドリンクを準備しています…'); else out.push(btn('フレンドリンクを送る', async b => {
        try { if (navigator.share) await navigator.share({ title: 'GAME CENTER', text: my.name + 'とフレンドになろう', url: link() }); else { await navigator.clipboard.writeText(link()); b.textContent = 'コピーしました'; } }
        catch (e) { if (e.name !== 'AbortError') { const i = mk('input'); i.readOnly = true; i.value = link(); b.after(i); i.select(); } }
      }));
      const w = mk('div', 'fsub'); w.append(btn('名前：' + my.name, () => { naming = true; draw(); }, 'flink'), btn('リンクを作り直す', async b => { await renew(); tip = '新しいリンクになりました。前のリンクは使えません。'; draw(); }, 'flink'), btn('ログアウト', logout, 'flink')); out.push(w); if (tip) p(tip);
    }
    $('fbody').replaceChildren(...out);
  }
  async function logout() {
    if (!confirm('Kalenderも同時にログアウトします。よいですか？')) return;
    await F.deleteDoc(stat(user.uid)).catch(() => {}); mem.set('fr', '0'); await A.signOut(auth);
  }

  window.Friends = {
    // コインと景品の保存（js/wallet.js）が使う、ログインの窓口
    account: { inApp: inApp && !emu, start: () => { if (!boot) err = ''; return load(); }, login, err: () => err, failed: () => state === 'off', watch: f => { tell = f; }, tools: () => ({ F, db }) },
    on: () => state === 'ready' && !!(my && my.name),
    open(t) { if (t) { token = t; invite = null; } shown = true; last = ''; asking = null; naming = false; tip = ''; draw(); load().then(() => { watch(); return lookup(); }).catch(fail); },
    close() { if (shown) { shown = false; watch(); } },
    // 今いる部屋（いなければ null）
    room(r) { room = r; push(); }
  };
  try { const t = sessionStorage.getItem('dg-friend'); if (t) { token = t; sessionStorage.removeItem('dg-friend'); } } catch { /* なくてもよい */ }
  window.Friends.pending = () => !!token;
  if (mem.get('fr') === '1') load();      // 一度使った人は、開いただけでフレンドからオンラインに見える
})();

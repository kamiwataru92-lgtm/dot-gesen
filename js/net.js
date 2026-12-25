// オンラインの通信。Supabase Realtime の「中継」だけを使い、データベースには何も保存しない。
// 下のキーはブラウザに公開してよい種類のもの。
(function () {
  const URL_ = 'https://hxryoadlvsgkleyocaei.supabase.co', KEY = 'sb_publishable_gr9g_9hX6CEkWWwgLXNl2g_ULcJaJ7N';
  const test = new URLSearchParams(location.search).get('net') === 'local';   // 動作確認用：同じブラウザのタブ同士でつなぐ
  let lib, client;
  const load = () => lib || (lib = new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = ok; s.onerror = () => { lib = null; ng(new Error('load')); }; document.head.append(s); }));

  // code は「ゲーム名-部屋の番号」。on(メッセージ) / status(true|false)
  async function open(code, on, status) {
    const got = m => { if (m && typeof m === 'object') on(m); };
    if (test) {
      const bc = new BroadcastChannel('dot-gesen-' + Gate.tag + code); bc.onmessage = e => got(e.data); setTimeout(() => status(true));
      return { send: m => bc.postMessage(m), close: () => bc.close() };
    }
    await load();
    client = client || supabase.createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    let ch, up = false, dead = false, timer;
    const join = () => {
      if (dead) return; clearTimeout(timer);
      if (ch) client.removeChannel(ch);
      const me = ch = client.channel('dot-gesen-' + Gate.tag + code, { config: { broadcast: { self: false } } });
      me.on('broadcast', { event: 'm' }, e => { if (me === ch) got(e.payload); }).subscribe(st => {
        if (me !== ch || dead) return;
        up = st === 'SUBSCRIBED'; status(up);
        if (!up) { clearTimeout(timer); timer = setTimeout(join, 2500); }
      });
    };
    const wake = () => { if (!document.hidden && !up) join(); };
    document.addEventListener('visibilitychange', wake); join();
    return {
      send: m => { if (up) ch.send({ type: 'broadcast', event: 'm', payload: m }); },
      close: () => { dead = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); if (ch) client.removeChannel(ch); }
    };
  }
  // Claude のプレビュー内では外部と通信できない
  window.Net = { open, blocked: /claudeusercontent|claude\.(ai|com|site)/.test(location.hostname) };
})();

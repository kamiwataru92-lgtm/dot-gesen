// 入口の鍵。招待リンク（#k=合言葉）を開いた人か、合言葉を入れた人だけがゲームを読み込める
// 合言葉そのものはここには書かず、確かめるための値だけを置く。作り直すときは tools/gate.js
// 画面の鍵だけでなく、オンラインの部屋の通り道（js/net.js）の名前にも合言葉から作った値を混ぜるので、合言葉がない人は部屋にも入れない
(function () {
  const HASH = 'c97ab34235d176b8f29e1af44b16b0227288164d78e0bf44c96cc88719f8744d';
  const KEY = 'dg-gate', local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !new URLSearchParams(location.search).has('lock');      // 手元の動作確認では鍵をかけない
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, tidy = t => String(t || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
  let key = '', lockKey = null, tag = '', opened = false;
  async function check(k) {
    const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(k), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('dot-gesen-gate'), iterations: 300000 }, m, 384);
    const h = Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''); return h.slice(0, 64) === HASH ? h.slice(64) : '';
  }
  function start(k, t) {
    if (opened) return; opened = true; key = k; tag = t; document.getElementById('lock').hidden = true;
    // ゲームの画面は、全部読み込んでから js/main.js が出す（読み込み中に押したボタンが無視されないように）
    const w = document.createElement('p'); w.id = 'wait'; w.setAttribute('role', 'status'); w.textContent = '読み込み中…'; document.body.append(w);
    if (k) history.replaceState(null, '', location.pathname + location.search + '#k=' + k);      // アドレスに残しておくと、ホーム画面に追加したものでもそのまま開ける
    let bad = false; const all = [...document.querySelectorAll('script[type="text/game"]')]; all.forEach((s, i) => { const n = document.createElement('script'); n.async = false; n.src = s.dataset.src; if (i === all.length - 1) n.onload = () => { if (!bad) w.remove(); }; n.onerror = () => { bad = true; w.textContent = '読み込めませんでした。電波を確かめて、開き直してください。'; }; document.body.append(n); });
  }
  async function enter(k) {
    k = tidy(k); if (!k) return false; const o = get(); if (o.h === HASH && o.k === k && o.t) { start(k, o.t); return true; }
    const t = await check(k); if (!t) return false; try { localStorage.setItem(KEY, JSON.stringify({ k, t, h: HASH })); } catch { /* 次も合言葉を入れてもらう */ } start(k, t); return true;
  }
  const fromUrl = () => tidy((/[#&]k=([^&]*)/.exec(location.hash) || [])[1]);
  async function boot() {
    if (local) return start('', 'local-'); const o = get();
    if (o.h === HASH && o.t) return start(o.k, o.t); if (await enter(fromUrl())) return;
    const f = document.getElementById('lock'), i = document.getElementById('lkey'), e = document.getElementById('lerr'); f.hidden = false; if (fromUrl()) e.textContent = 'このリンクは使えません。新しい招待リンクを送ってもらってください。';
    f.onsubmit = async ev => { ev.preventDefault(); e.textContent = '確かめています…'; let ok = false; try { ok = await enter(i.value); } catch (x) { console.warn(x); } if (!ok) { e.textContent = '合言葉が違います'; i.select(); } };
    addEventListener('hashchange', () => { if (!opened) enter(fromUrl()); });
  }
  // 合言葉で暗号化したファイルを開く（作るのは tools/photo.js）。合言葉がなければ null
  async function unseal(url) {
    if (!key) return null; const r = await fetch(url); if (!r.ok) throw new Error('load'); const d = new Uint8Array(await r.arrayBuffer()), e = new TextEncoder();
    lockKey = lockKey || crypto.subtle.importKey('raw', e.encode(key), 'PBKDF2', false, ['deriveKey']).then(m => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('dot-gesen-photo'), iterations: 300000 }, m, { name: 'AES-GCM', length: 256 }, false, ['decrypt']));
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.subarray(0, 12) }, await lockKey, d.subarray(12));
  }
  window.Gate = { unseal, get tag() { return tag; }, get hash() { return key ? '#k=' + key : ''; } };
  boot();
})();

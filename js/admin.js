// 管理者モード。トップ画面のアイコンを続けて50回押すとパスワードを聞く。入ると景品が全部使えて、コインも減らない
// 管理者のコインと景品は別の場所に保存し、ふだんの分とアカウントの保存には触らない（js/gacha-ui.js, js/wallet.js）
// パスワードそのものは書かず、確かめるための値だけを置く。作り直すときは tools/admin.js。画面の中だけの仕組みなので、守りとしては弱い
(function () {
  const HASH = '294babb3d36f9706eb2222bfb99d10755d9d14decef623f06c99963932b1f69c';
  const KEY = 'dg-admin', TAPS = 50, $ = i => document.getElementById(i); let on = false, n = 0, last = 0, timer = 0;
  try { on = localStorage.getItem(KEY) === HASH; } catch { /* 使えない端末では、ふつうのモードのまま */ }
  async function check(t) {
    const e = new TextEncoder(), k = t.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g, ''); if (!k) return false;
    const m = await crypto.subtle.importKey('raw', e.encode(k), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('dot-gesen-admin'), iterations: 300000 }, m, 256);
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('') === HASH;
  }
  function ask() { $('admK').value = ''; $('admE').textContent = ''; $('adm').showModal(); $('admK').focus(); }
  $('admF').onsubmit = async ev => {
    ev.preventDefault(); $('admE').textContent = '確かめています…'; let ok = false; try { ok = await check($('admK').value); } catch (x) { console.warn(x); }
    if (!ok) { $('admE').textContent = 'パスワードが違います'; $('admK').select(); return; }
    try { localStorage.setItem(KEY, HASH); } catch { $('admE').textContent = 'この端末では使えません'; return; } location.reload();      // 開き直すと、ふだんの分とは完全に分かれる
  };
  $('admX').onclick = () => $('adm').close();
  window.Admin = {
    on, leave() { localStorage.removeItem(KEY); location.reload(); },
    // 1回だけ押したときは、少し待ってからふつうに開く。続けて押している間は数える
    tap(open) {
      const t = performance.now(); if (t - last > 2000) n = 0; last = t; n++; clearTimeout(timer);
      if (n >= TAPS && !on) { n = 0; ask(); } else if (n < 5) timer = setTimeout(() => { n = 0; open(); }, 350);
    }
  };
})();

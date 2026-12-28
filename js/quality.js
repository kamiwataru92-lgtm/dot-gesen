// 画質の設定。normal: ふつう（1秒60コマまで） / light: 軽い（粗めの解像度・1秒30コマまで）
(function () {
  const MODES = ['normal', 'light']; let mode = 'normal', due = 0; try { if (localStorage.getItem('dg-cg') === 'light') mode = 'light'; } catch { /* 保存できない端末では、いつもふつう */ }
  window.Quality = {
    get mode() { return mode; }, set mode(m) { if (!MODES.includes(m)) return; mode = m; try { localStorage.setItem('dg-cg', m); } catch { /* この場だけの設定になる */ } },
    // 画面1点を何画素で描くか
    dpr: () => Math.min(mode === 'light' ? 1.3 : 2, devicePixelRatio || 1),
    // 今の画面更新で描くか。t: 秒。90Hz や 120Hz の画面でも、決めたコマ数を超えない
    due(t) { const step = mode === 'light' ? 1 / 30 : 1 / 60; if (t < due - .002 && due - t < 1) return false; due = Math.abs(t - due) > step ? t + step : due + step; return true; }
  };
})();

// ガチャの中身と確率、コインの保存（画面には依存しない）
(function (root) {
  // k: どの重りの着せかえか（0〜4 は重さ1〜5の重り、5 はアイコン） n: 絵の番号（0は最初から使える絵）
  const L = [
    ['R', 0, 1, 'あおいことり'], ['R', 0, 2, 'わかばひよこ'], ['SR', 0, 3, 'ペンギン'], ['SSR', 0, 4, 'きんのひよこ'],
    ['R', 1, 1, 'くろねこ'], ['R', 1, 2, 'はいいろねこ'], ['SR', 1, 3, 'きつね'], ['SSR', 1, 4, 'まねきねこ'],
    ['R', 2, 1, 'みどりのテレビ'], ['R', 2, 2, 'きいろいテレビ'], ['SR', 2, 3, 'ゲームきょうたい'], ['SSR', 2, 4, 'テレビロボ'],
    ['R', 3, 1, 'あかいれいぞうこ'], ['R', 3, 2, 'ももいろれいぞうこ'], ['SR', 3, 3, 'じはんき'], ['SSR', 3, 4, 'ロケット'],
    ['R', 4, 1, 'いしのだいぶつ'], ['R', 4, 2, 'さくらだいぶつ'], ['SR', 4, 3, 'ゆきだるま'], ['SSR', 4, 4, 'きんのだいぶつ'],
    ['R', 5, 1, 'あかいG'], ['R', 5, 2, 'みどりのG'], ['R', 5, 3, 'きいろいG'], ['R', 5, 4, 'ハート'], ['R', 5, 5, 'コイン'], ['R', 5, 6, 'サイコロ'], ['R', 5, 42, 'GAME CENTER'],
    ['R', 5, 24, 'なきわらい'], ['R', 5, 25, 'ぴえん'], ['R', 5, 26, 'サングラス'], ['R', 5, 27, 'ドクロ'], ['R', 5, 28, 'おばけ'], ['R', 5, 29, 'ピエロ'], ['R', 5, 31, 'ほのお'], ['R', 5, 32, 'おすし'], ['R', 5, 33, 'いぬ'], ['R', 5, 34, 'ユニコーン'], ['R', 5, 35, 'うちゅうじん'],
    ['SR', 5, 7, 'コントローラー'], ['SR', 5, 8, 'ひよこ'], ['SR', 5, 9, 'ねこ'], ['SR', 5, 30, 'うんち'], ['SR', 5, 36, 'なかゆび'], ['SR', 5, 37, 'ちょっとだけ'], ['SR', 5, 38, 'おなかぽっこり'], ['SSR', 5, 10, 'きんのG'], ['SSR', 5, 11, 'にじいろのG'], ['SSR', 5, 12, 'おうかん'], ['SSR', 5, 39, 'Montjoie Saint Denis'], ['UR', 5, 13, '夜間の男'], ['UR', 5, 17, 'ライバル会社の社長'], ['UR', 5, 18, 'ロケットマン'], ['UR', 5, 40, '仲直り'], ['UR', 5, 41, 'VRの人'],
    ['EPIC', 5, 14, 'こくりゅう'], ['EPIC', 5, 23, 'レモン'], ['EPIC', 5, 47, 'マライア・キャリー'], ['EPIC', 5, 49, '王様'], ['LEGENDARY', 5, 15, 'げんそうダイヤ'], ['LEGENDARY', 5, 20, '偉大なお方'], ['LEGENDARY', 5, 46, '中国の独裁者'], ['MYTHIC', 5, 16, 'うちゅうのぬし'], ['MYTHIC', 5, 43, 'GAME CENTRE'], ['MYTHIC', 5, 19, 'ツーショット'], ['MYTHIC', 5, 50, '高市早苗'], ['MYTHIC', 5, 22, 'インドの宗教のシンボル'],
    ['GOAT', 5, 44, 'アルゼンチンの方の史上最高'], ['GOAT', 5, 45, 'ポルトガルの方の史上最高'], ['USSR', 5, 21, '平等']      // シークレット。引くまで画面に名前を出さない
  ];
  const PRIZES = L.map(([r, k, n, name]) => ({ id: k + '-' + n, r, k, n, name }));
  // 1種ごとの確率（%、珍しい順）。レア度の合計は 種類の数×これ で、残りを R で等分する
  const EACH = { USSR: .5, GOAT: .1, MYTHIC: .05, LEGENDARY: .1, EPIC: .5, UR: .5, SSR: 1, SR: 2 }, RATE = {};
  Object.keys(EACH).forEach(r => { RATE[r] = +(EACH[r] * PRIZES.filter(p => p.r === r).length).toFixed(4); }); RATE.R = +(100 - Object.values(RATE).reduce((a, b) => a + b)).toFixed(4);
  const BACK = { R: 10, SR: 30, SSR: 100, UR: 300, EPIC: 500, LEGENDARY: 2000, MYTHIC: 5000, USSR: 500, GOAT: 2000 }, SECRET = ['USSR', 'GOAT'], TOP = Object.keys(EACH).filter(r => r !== 'SR');      // TOP: SSR以上
  // 2回目を引くと姿が変わる景品と、変わったあとの絵
  const FORM = { '5-47': 48 }, look = (s, k, n) => { const f = FORM[k + '-' + n]; return f && s.own[k + '-' + n] > 1 ? f : n; };
  const COST = 100, CEIL = 50, GIFT = 1000, WIN = 30, LOSE = 10, MIN = 6;
  const fresh = () => ({ v: 1, coin: 0, own: {}, eq: [0, 0, 0, 0, 0, 0], app: 0, miss: 0, gift: false, last: null });
  // k=5 のアイコンは2種類に分かれる。ドット絵はアプリ用（トップ画面・ホーム画面・タブ）、写真・イラスト・シンボル・絵文字はプレイヤー用（名前の横）。0 の G は両方の基本
  const canApp = n => Number.isInteger(n) && (n >= 0 && n < 17 && n !== 13 || n === 42 || n === 43);
  const int = (x, d = 0) => Number.isFinite(x) && x >= 0 ? Math.floor(x) : d;
  function fix(o) {      // 保存データが壊れていても遊べるように整える
    const s = fresh(); if (!o || typeof o !== 'object') return s;
    s.coin = int(o.coin); s.miss = Math.min(CEIL - 1, int(o.miss)); s.gift = !!o.gift; s.last = o.last == null ? null : o.last;
    Object.keys(o.own || {}).forEach(id => { const c = /^\d-\d{1,2}$/.test(id) ? int(o.own[id]) : 0; if (c) s.own[id] = c; });      // 知らない番号も残す（新しい版で増えた景品を、開いたままの古い画面が消さないように）
    if (Array.isArray(o.eq)) s.eq = s.eq.map((_, k) => s.own[k + '-' + o.eq[k]] && PRIZES.some(p => p.k === k && p.n === o.eq[k]) ? o.eq[k] : 0);
    if (s.eq[5] && canApp(s.eq[5])) s.eq[5] = 0;
    const app = o.app === undefined && Array.isArray(o.eq) ? o.eq[5] : o.app; s.app = canApp(app) && s.own['5-' + app] ? app : 0;      // 分ける前の保存では、1つのアイコンを両方に使っていた
    return s;
  }
  // アカウントの中身 a に、端末 s が前回（base）から増減した分を足す。着せかえなどは、端末で変えていればそちらを使う
  function merge(a, s, base) {
    a = fix(a); s = fix(s); const b = fix(base), r = fresh(), pick = k => JSON.stringify(s[k]) !== JSON.stringify(b[k]) ? s[k] : a[k];
    r.coin = Math.max(0, a.coin + s.coin - b.coin); r.gift = a.gift || s.gift; r.miss = pick('miss'); r.last = pick('last'); r.app = pick('app');
    Object.keys({ ...a.own, ...s.own }).forEach(id => { const c = Math.max(0, (a.own[id] || 0) + (s.own[id] || 0) - (b.own[id] || 0)); if (c) r.own[id] = c; });
    r.eq = a.eq.map((n, k) => s.eq[k] !== b.eq[k] ? s.eq[k] : n); return fix(r);
  }
  function one(s, rnd, sr) {
    let x = rnd() * 100, r = Object.keys(RATE).find(k => (x -= RATE[k]) < 0) || 'R'; if (sr && r === 'R') r = 'SR';
    if (s.miss >= CEIL - 1 && !TOP.includes(r)) r = 'SSR';
    s.miss = TOP.includes(r) ? 0 : s.miss + 1;
    const pool = PRIZES.filter(p => p.r === r), p = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))], isNew = !s.own[p.id];
    s.own[p.id] = (s.own[p.id] || 0) + 1; const back = isNew ? 0 : BACK[r]; s.coin += back;
    return { p, isNew, back, n: look(s, p.k, p.n), evo: !!FORM[p.id] && s.own[p.id] === 2 };
  }
  // n連。10連は最後の1つがSR以上になる（それまでに出ていれば通常どおり）
  function pull(s, n, rnd = Math.random) {
    if (s.coin < COST * n) return null;
    s.coin -= COST * n; const out = [];
    for (let i = 0; i < n; i++) out.push(one(s, rnd, n === 10 && i === 9 && out.every(o => o.p.r === 'R')));
    return out;
  }
  // オンライン対戦の報酬。同じ試合では一度だけ
  function reward(s, game, lost, drops) {
    if (s.last === game) return null; s.last = game;
    const c = drops < MIN ? 0 : lost ? LOSE : WIN; s.coin += c; return c;
  }
  root.Gacha = { PRIZES, EACH, RATE, BACK, TOP, SECRET, COST, CEIL, GIFT, WIN, LOSE, MIN, FORM, look, canApp, fresh, fix, merge, pull, reward };
  if (typeof module !== 'undefined') module.exports = root.Gacha;
})(typeof window !== 'undefined' ? window : globalThis);

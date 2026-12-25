// アイコンの絵（16×16のドット絵）。番号は js/gacha.js の k=5 の n に対応する。0 が最初から使える G
(function (root) {
  const G = ['..XXXXXX..', '.XXXXXXXX.', 'XXX....XXX', 'XX........', 'XX...XXXXX', 'XX...XXXXX', 'XX......XX', 'XXX....XXX', '.XXXXXXXX.', '..XXXXXX..'];
  const HEART = ['..XXX.XXX..', '.XWWXXXXXX.', 'XXWXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXXXXXXS', '.XXXXXXXXS.', '..XXXXXXS..', '...XXXXS...', '....XXS....', '.....S.....'];
  const COIN = ['...XXXXXX...', '..XWWXXXXX..', '.XWOOOOOOXX.', 'XWOXXXXXXOXX', 'XXOXXOOXXOXX', 'XXOXXOOXXOXX', 'XXOXXOOXXOXX', 'XXOXXOOXXOXX', 'XXOXXXXXXOXS', '.XXOOOOOOXS.', '..XXXXXXSS..', '...SSSSSS...'];
  const DICE = ['.WWWWWWWWWW.', 'WWWWWWWWWWWW', 'WWKKWWWWKKWW', 'WWKKWWWWKKWW', 'WWWWWWWWWWWW', 'WWWWWRRWWWWW', 'WWWWWRRWWWWW', 'WWWWWWWWWWWW', 'WWKKWWWWKKWW', 'WWKKWWWWKKWW', 'WWWWWWWWWWWS', '.SSSSSSSSSS.'];
  const PAD = ['.WWWWWWWWWWWW.', 'WWWKWWWWWWRWWW', 'WWKKKWWWWYWBWW', 'WWWKWWWWWWGWWW', 'WWWWWKWKWWWWWW', 'WWWWWWWWWWWWWW', 'WWWWSSSSSSWWWW', 'WWWS......SWWW', '.WS........SW.'];
  const CHICK = ['.....YY.....', '...YYYYYY...', '..YYYYYYYY..', '.YYYYYYYYYY.', '.YKYYYYYYKY.', '.YKYYOOYYKY.', 'YPYYYOOYYYPY', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', '.SYYYYYYYYS.', '..SSSSSSSS..', '...OO..OO...'];
  const CAT = ['WW........WW', 'WPW......WPW', 'WPWWWWWWWWPW', 'WWWWWWOOWWWW', 'WWWWWWOOOWWW', 'WWKWWWWWWKWW', 'WWKWWWWWWKWW', 'WPWWWPPWWWPW', 'WWWWKWWKWWWW', '.WWWWKKWWWW.', '..SSSSSSSS..'];
  const CROWN = ['.....RR.....', 'B....YY....B', 'Y...YYYY...Y', 'YY..YYYY..YY', 'YYYYYWWYYYYY', 'YYYYWYYYYYYY', 'YYYYYYYYYYYY', 'YRYYBYYBYYRY', 'YYYYYYYYYYYY', 'SSSSSSSSSSSS'];
  const Q = ['..XXXXXX..', '.XXXXXXXX.', 'XXX....XXX', 'XX......XX', '.......XXX', '.....XXXX.', '....XXX...', '....XX....', '..........', '....XX....', '....XX....'];
  const DRAGON = ['Y..........Y', 'YY..GGGG..YY', '.YYGGGGGGYY.', '..GGGLLGGG..', '.GGGGLLGGGG.', 'GGRRGGGGRRGG', 'GGKRGGGGRKGG', '.GGGGLLGGGG.', '..GLLLLLLG..', '..GLKLLKLG..', '...WLWWLW...', '....LLLL....'];
  const DIA = ['..XXXXXXXX..', '.XWWXWWXXSX.', 'XWWXWWWWXXSX', 'KKKKKKKKKKKK', '.XWWXWWXXSX.', '..XWWXWXSX..', '...XWXWSX...', '....XWSX....', '.....XX.....'];
  const COSMO = ['....XXXX...R', '..XXXXXXXXRR', '.XWWXXXXXRR.', '.XWXXXXXRRX.', 'XXKXXXXKRXXX', 'XXKXXXRKXXXX', 'XXXXXRRXXXXX', 'XXXXRRXXXXXX', '.XXRRKKXXXX.', '.RRRXXXXXXX.', 'RRXXXXXXXX..', 'R...XXXX....'];
  const RB = ['#ff4f6d', '#ff4f6d', '#ff9a3d', '#ff9a3d', '#ffe14a', '#5ce07a', '#5ce07a', '#2ee6ff', '#6a8cff', '#c77bff'];
  // [絵, 背景, ふち, 色, 影の色, きらきら]
  const g = (c, sh, bg = '#0b0820', rim = c) => [G, bg, rim, { X: c }, sh];
  const HIDE = [Q, '#14104a', '#ff3d9a', { X: '#ffe14a' }, '#a3105a', '#fff'];      // 写真のアイコン。写真を開けるまでの絵
  // 絵文字のアイコン（24番から）。文字として描くので、見る人の端末の絵文字になる（iPhoneならiPhoneの絵文字）
  const EMOJI = ['😂', '🥺', '😎', '💀', '👻', '🤡', '💩', '🔥', '🍣', '🐶', '🦄', '👽', '🖕', '🤏', '🫃', '⚜️'], FIRST = 24;
  const ICONS = [
    [G, '#0b0820', '#2ee6ff', { X: '#ffffff' }, '#ff3d9a'], g('#ff6b7d', '#7d1230'), g('#6fe08a', '#17603a'), g('#ffe14a', '#8a5a00'),
    [HEART, '#ffd9e6', '#ff8fb4', { X: '#ff4f79', W: '#fff', S: '#c92a55' }], [COIN, '#23457a', '#4aa8f0', { X: '#ffd23f', W: '#fff6c9', O: '#d98c00', S: '#b87400' }], [DICE, '#1f8f7d', '#6fe0cc', { W: '#fff', K: '#24304a', R: '#ff4f5e', S: '#b9c6cc' }],
    [PAD, '#5a3fc0', '#a58bff', { W: '#f4f1ff', K: '#2a2050', R: '#ff4f79', Y: '#ffc928', B: '#4aa8f0', G: '#5cc46a', S: '#b7abdf' }], [CHICK, '#8fdcf5', '#fff', { Y: '#ffd84a', K: '#24304a', O: '#f28a2e', P: '#ff9d8a', S: '#e8b020' }], [CAT, '#ff9fbc', '#fff', { W: '#fff', K: '#3a3048', P: '#ff8ba6', O: '#f0a04c', S: '#d9cfe0' }],
    [G, '#a3101f', '#ffd23f', { X: '#ffd23f' }, '#5c0610', '#fff6c9'], [G, '#0b0820', '#fff', { X: (x, y) => RB[y] }, '#3a2f6b', '#fff'], [CROWN, '#4a1d8a', '#ffd23f', { Y: '#ffd23f', W: '#fff6c9', R: '#ff4f6d', B: '#2ee6ff', S: '#d98c00' }, null, '#fff'],
    HIDE,
    [DRAGON, '#3a0610', '#ff5a3c', { Y: '#ffd23f', G: '#2a2438', L: '#5b4f78', R: '#ff3b2e', K: '#fff', W: '#fff' }, null, '#ff9a3d'], [DIA, '#0c2b52', '#8ff4ff', { X: '#5fdcff', W: '#e8fdff', S: '#2c93d6', K: '#bff6ff' }, null, '#fff'],
    [COSMO, '#05030f', '#fff', { X: (x, y) => ['#ff6bd6', '#e05cf0', '#b45cff', '#8a5cff', '#6a6cff', '#4a8cff', '#2eb4ff', '#2ed6ff', '#2ee6e0', '#3df0b8', '#5cf59a', '#8cff8a'][y], W: '#fff', R: '#ffe14a', K: '#12083a' }, null, '#ffe14a'],
    HIDE, HIDE, HIDE, HIDE, HIDE, HIDE, HIDE, ...EMOJI.map(() => HIDE), HIDE, HIDE
  ], PHOTOS = [13, 17, 18, 19, 20, 21, 22, 23, 40, 41];
  // 16×16の色の並び
  function pixels(n) {
    const [art, bg, rim, pal, shadow, star] = ICONS[n] || ICONS[0], p = Array(256).fill(bg), h = art.length, w = art[0].length, ox = (16 - w) >> 1, oy = (16 - h) >> 1;
    for (let i = 0; i < 16; i++) p[i] = p[240 + i] = p[i * 16] = p[i * 16 + 15] = rim;
    const put = (dx, dy, f) => art.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') p[(y + oy + dy) * 16 + x + ox + dx] = f(c, x, y); }));
    if (shadow) put(1, 1, () => shadow); put(0, 0, (c, x, y) => typeof pal[c] === 'function' ? pal[c](x, y) : pal[c]);
    if (star) for (const [x, y] of [[2, 2], [13, 3], [2, 13]]) p[y * 16 + x] = star;
    return p;
  }
  const made = {}, photo = {};
  function tile(n) {
    if (made[n]) return made[n]; const c = document.createElement('canvas'); c.width = c.height = 16; const q = c.getContext('2d');
    pixels(n).forEach((v, i) => { q.fillStyle = v; q.fillRect(i % 16, i >> 4, 1, 1); }); return made[n] = c;
  }
  // 左上が x, y で、1辺が size
  function draw(ctx, n, x, y, size) { ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, size, size, size * .19); ctx.clip(); ctx.imageSmoothingEnabled = !!photo[n]; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tile(n), x, y, size, size); ctx.restore(); }
  // player はトップ画面のアイコン。app はタブとホーム画面用（ホーム画面には、追加したときの絵が使われる）
  function apply(player, app) {
    for (const i of ['ico', 'touch']) document.getElementById(i).setAttribute('href', 'icons/' + app + '.png');
    const c = document.getElementById('myicon').firstElementChild; c.width = c.height = 160; draw(c.getContext('2d'), player, 0, 0, 160);
  }
  // 写真は暗号化して置いてある。合言葉で入った人の画面でだけ開ける
  async function open(n) {
    const b = await Gate.unseal('icons/secret-' + n + '.bin?v=16'); if (!b) return; const u = URL.createObjectURL(new Blob([b], { type: new Uint8Array(b)[0] === 0x89 ? 'image/png' : 'image/jpeg' })), i = new Image(); i.src = u; await i.decode();
    const c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(i, 0, 0, 192, 192); URL.revokeObjectURL(u); made[n] = c; photo[n] = true; dispatchEvent(new Event('dg-photo'));
  }
  function emoji(e) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = n => { g.font = n + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; return g.measureText(e); }; c.width = c.height = 192;
    let m = font(100); m = font(100 * 172 / Math.max(m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, 60));
    g.fillStyle = '#fff'; g.fillText(e, 96 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 96 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); return c;
  }
  if (typeof document !== 'undefined') EMOJI.forEach((e, i) => { made[FIRST + i] = emoji(e); photo[FIRST + i] = true; });
  if (root.Gate) PHOTOS.forEach(n => open(n).catch(e => console.warn(e)));
  root.Icons = { COUNT: ICONS.length, pixels, draw, apply, hidden: n => ICONS[n] === HIDE, isPhoto: n => !!photo[n] };
  if (typeof module !== 'undefined') module.exports = root.Icons;
})(typeof window !== 'undefined' ? window : globalThis);

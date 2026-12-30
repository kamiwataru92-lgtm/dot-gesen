// ワードウルフのルール（画面にも通信にも依存しない）。1人だけ少し違う言葉を渡される。話し合いと投票でその1人（ウルフ）を当てる
(function (root) {
  const MIN = 3, MAX = 8, SEC = { see: 25, talk: 0, vote: 40, count: 4.5, guess: 25 }, CHAT = 20, LONG = 40;
  // 似た言葉の組。2つを選んで、市民とウルフに渡す。残りは、ウルフの逆転の選択肢になる
  const WORDS = ['ラーメン/うどん/そば/パスタ/焼きそば', 'カレー/シチュー/ハヤシライス/ビーフストロガノフ/麻婆豆腐', 'ショートケーキ/チーズケーキ/プリン/シュークリーム/モンブラン', 'おにぎり/サンドイッチ/のり巻き/いなりずし/ハンバーガー', 'たこ焼き/お好み焼き/もんじゃ焼き/焼きそば/明石焼き', 'アイスクリーム/かき氷/ソフトクリーム/シャーベット/ゼリー', 'りんご/なし/もも/ぶどう/みかん', 'スイカ/メロン/パイナップル/マンゴー/かぼちゃ', 'コーラ/サイダー/ジンジャーエール/メロンソーダ/オレンジジュース', 'コーヒー/紅茶/緑茶/ココア/麦茶', 'からあげ/フライドチキン/とんかつ/天ぷら/コロッケ', '焼肉/すき焼き/しゃぶしゃぶ/ステーキ/焼き鳥', 'おでん/キムチ鍋/寄せ鍋/もつ鍋/湯豆腐', 'チョコレート/クッキー/キャラメル/グミ/キャンディ', 'ポテトチップス/フライドポテト/ポップコーン/せんべい/えびせん', '目玉焼き/ゆでたまご/たまご焼き/オムレツ/スクランブルエッグ', 'みそ汁/とん汁/コーンスープ/ミネストローネ/お吸い物', 'たい焼き/どら焼き/大福/みたらし団子/ようかん', 'トマト/いちご/さくらんぼ/パプリカ/赤とうがらし', 'マヨネーズ/ケチャップ/しょうゆ/ソース/ドレッシング',
    '犬/猫/うさぎ/ハムスター/インコ', 'ライオン/トラ/ヒョウ/チーター/クマ', 'イルカ/クジラ/シャチ/サメ/アザラシ', 'ペンギン/アヒル/カモメ/ハト/ニワトリ', 'カブトムシ/クワガタ/セミ/バッタ/カマキリ', 'カエル/カメ/ヘビ/トカゲ/ワニ', '桜/ひまわり/チューリップ/バラ/あじさい', '動物園/水族館/植物園/牧場/サファリパーク', '海/川/プール/湖/温泉', '遊園地/お祭り/ゲームセンター/サーカス/テーマパーク',
    '学校/塾/図書館/会社/自動車教習所', 'コンビニ/スーパー/ドラッグストア/百円ショップ/ホームセンター', '映画館/美術館/ライブ会場/劇場/プラネタリウム', '病院/歯医者/美容院/薬局/整体', 'ホテル/旅館/キャンプ場/ネットカフェ/民宿', '飛行機/新幹線/夜行バス/フェリー/ヘリコプター', '自転車/バイク/キックボード/スケートボード/一輪車', 'タクシー/バス/電車/パトカー/救急車', '東京タワー/スカイツリー/富士山/大阪城/金閣寺', '北海道/沖縄/京都/大阪/福岡',
    'サッカー/野球/バスケットボール/バレーボール/ラグビー', 'テニス/卓球/バドミントン/ゴルフ/ビリヤード', 'スキー/スノーボード/スケート/サーフィン/そり', '柔道/空手/剣道/相撲/ボクシング', 'マラソン/リレー/ハイキング/水泳/なわとび', 'かくれんぼ/鬼ごっこ/缶けり/だるまさんがころんだ/かけっこ', 'トランプ/UNO/オセロ/将棋/すごろく', 'カラオケ/ボウリング/ダーツ/ビリヤード/バッティングセンター', 'ピアノ/ギター/ドラム/バイオリン/リコーダー', '漫画/アニメ/映画/小説/ドラマ',
    'スマホ/パソコン/タブレット/テレビ/ゲーム機', 'イヤホン/ヘッドホン/スピーカー/マイク/補聴器', '冷蔵庫/電子レンジ/洗濯機/炊飯器/食洗機', 'エアコン/扇風機/こたつ/ストーブ/うちわ', '鉛筆/ボールペン/消しゴム/マーカー/筆', 'めがね/コンタクトレンズ/サングラス/望遠鏡/虫めがね', '傘/レインコート/長ぐつ/日傘/帽子', 'シャンプー/石けん/入浴剤/歯みがき粉/ハンドクリーム', 'ベッド/布団/ソファ/ハンモック/座布団', 'リュック/財布/手さげ袋/スーツケース/ポーチ', '指輪/ネックレス/ピアス/腕時計/ブレスレット', 'Tシャツ/パーカー/セーター/スーツ/浴衣',
    'クリスマス/お正月/ハロウィン/誕生日/バレンタインデー', '花火/たき火/ろうそく/イルミネーション/星空', '運動会/文化祭/修学旅行/遠足/卒業式', '夏休み/冬休み/ゴールデンウィーク/日曜日/有給休暇', 'サンタクロース/魔法使い/忍者/海賊/侍', 'おばけ/ゾンビ/吸血鬼/宇宙人/妖怪', '警察官/消防士/自衛隊/警備員/探偵', '医者/看護師/先生/保育士/薬剤師', '雨/雪/雷/台風/霧', '初恋/片思い/失恋/結婚/デート', '早起き/夜ふかし/昼寝/二度寝/徹夜', 'LINE/メール/電話/手紙/ビデオ通話', 'おみくじ/宝くじ/ガチャガチャ/じゃんけん/占い', 'お年玉/お小遣い/給料/貯金/へそくり', 'ダイエット/筋トレ/ヨガ/ストレッチ/散歩', '宿題/テスト/掃除/部活/自由研究'].map(l => l.split('/'));
  const HINTS = ['最近ふれたのは、いつ？', '好き？ きらい？', 'どこで出会うことが多い？', '子どものころの思い出は？', 'お金はどれくらいかかる？', 'だれと一緒のことが多い？', '1日のうちで、いつが似合う？', '色でいうと何色？', 'ないと困る？', '季節でいうといつ？', '人にすすめるなら何と言う？', 'ひと言で気持ちを表すと？'];
  const rng = seed => { let r = seed | 0; return () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ (r >>> 15), r | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, winner: null, turn: -1, tk: 0, seed: 1, stage: 'see', mins: 3, used: [], ids: [], ready: [], votes: [], chat: [], wolf: null, words: null, opts: null, side: '', why: '', first: 0, talked: 0, left: 0 });
  const inn = (s, i) => !!s.players[i] && !s.players[i].out, count = s => s.players.filter(p => !p.out).length;
  // ウルフが抜けたか、3人より少なくなったら続けられない
  const alive = s => (s.wolf != null && !inn(s, s.wolf)) || count(s) < MIN ? 0 : count(s);
  function start(s, seed) {
    const r = rng(seed), n = s.players.length, all = x => Array(n).fill(x), pool = WORDS.map((_, i) => i).filter(i => !s.used.includes(i)), g = pool[Math.floor(r() * pool.length)], w = WORDS[g].slice();
    for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [w[i], w[j]] = [w[j], w[i]]; } const opts = [w[0], w[2], w[3], w[4]]; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    return Object.assign(s, { phase: 'play', stage: 'see', seed, items: [], last: null, winner: null, turn: -1, tk: s.tk + 1, used: s.used.concat(g).slice(-50), ids: s.players.map(p => p.id), ready: all(0), votes: all(null), chat: [], wolf: Math.floor(r() * n), words: [w[0], w[1]], opts, side: '', why: '', first: Math.floor(r() * n), talked: 0, guess: null });
  }
  const word = (s, i) => s.words && s.wolf != null && i >= 0 && i < s.ids.length ? s.words[i === s.wolf ? 1 : 0] : '';
  function to(s, stage) { s.stage = stage; s.ready = s.ready.map(() => 0); s.tk++; }
  // 票の数。いちばん多い人が1人だけなら top、同票なら -1
  function tally(s) { const n = s.votes.map(() => 0); s.votes.forEach((c, i) => { if (Number.isInteger(c) && c >= 0 && inn(s, i)) n[c]++; }); const m = Math.max(...n), t = n.indexOf(m); return { n, top: m > 0 && n.lastIndexOf(m) === t ? t : -1 }; }
  function end(s, side) { s.phase = 'over'; s.side = side; s.tk++; if (side) s.players.forEach((p, i) => { if (!p.out && (i === s.wolf) === (side === 'wolf')) p.win++; }); }
  // 全員がそろったら次へ。話し合いは、半分より多い人が望んだら終わる
  function check(s) {
    if (s.phase !== 'play') return false; const l = s.players.map((_, i) => i).filter(i => inn(s, i)), r = l.filter(i => s.ready[i]).length;
    if (s.stage === 'see' && r === l.length) { to(s, 'talk'); return true; } if (s.stage === 'talk' && r > l.length / 2) { to(s, 'vote'); return true; } if (s.stage === 'vote' && l.every(i => s.votes[i] != null)) { to(s, 'count'); return true; } return false;
  }
  function ready(s, i) { if (s.phase !== 'play' || !['see', 'talk'].includes(s.stage) || !inn(s, i) || s.ready[i]) return false; s.ready[i] = 1; check(s); return true; }
  function vote(s, i, c) { if (s.phase !== 'play' || s.stage !== 'vote' || !inn(s, i) || s.votes[i] != null || !Number.isInteger(c) || c === i || !inn(s, c)) return false; s.votes[i] = c; check(s); return true; }
  function guess(s, x) { if (s.phase !== 'play' || s.stage !== 'guess') return false; s.guess = s.opts.includes(x) ? x : ''; end(s, x === s.words[0] ? 'wolf' : 'town'); return true; }
  function say(s, i, x, n) { x = typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 40) : ''; if (s.phase !== 'play' || s.stage !== 'talk' || !inn(s, i) || !x || s.chat.some(m => m.p === i && m.n >= n)) return false; s.chat.push({ p: i, x, n }); if (s.chat.length > CHAT) s.chat.shift(); return true; }
  // 時間切れ
  function expire(s) {
    if (s.phase !== 'play') return; if (s.stage === 'see') to(s, 'talk'); else if (s.stage === 'talk') to(s, 'vote'); else if (s.stage === 'vote') { s.votes = s.votes.map(c => c == null ? -1 : c); to(s, 'count'); }
    else if (s.stage === 'count') { if (tally(s).top === s.wolf) to(s, 'guess'); else end(s, 'wolf'); } else guess(s, null);
  }
  function close(s) { s.why = 'left'; end(s, ''); }
  // みんなに送る内容。言葉は決着するまで、ウルフと票の中身は開票が済むまで入れない
  const wire = (s, left) => Object.assign({}, s, { left, used: [] }, s.phase === 'play' ? { words: null, wolf: s.stage === 'guess' ? s.wolf : null, opts: s.stage === 'guess' ? s.opts : null, votes: ['count', 'guess'].includes(s.stage) ? s.votes : s.votes.map(c => c == null ? null : -2) } : {});
  const list = (a, n, f) => Array.isArray(a) && a.length === n && a.every(f), str = x => typeof x === 'string' && x.length < 30;
  function valid(s) {
    if (s.phase === 'lobby') return true; const n = Array.isArray(s.ids) ? s.ids.length : 0, idx = x => Number.isInteger(x) && x >= 0 && x < n;
    return n >= MIN && n <= MAX && ['play', 'over'].includes(s.phase) && s.stage in SEC && (s.phase !== 'play' || s.players.length === n) && list(s.ready, n, x => x === 0 || x === 1) && list(s.votes, n, x => x === null || Number.isInteger(x) && x < n) && Array.isArray(s.chat) && s.chat.length <= CHAT && s.chat.every(m => m && idx(m.p) && typeof m.x === 'string') && idx(s.first) && Number.isFinite(s.left)
      && (s.stage !== 'guess' && s.phase !== 'over' || idx(s.wolf)) && (s.stage !== 'guess' || list(s.opts, 4, str)) && (s.phase !== 'over' || list(s.words, 2, str));
  }
  root.Wolf = { MIN, MAX, SEC, LONG, WORDS, HINTS, fresh, alive, count, inn, start, word, tally, check, ready, vote, guess, say, expire, close, wire, valid, nextTurn: () => -1, move: () => false };
  if (typeof module !== 'undefined') module.exports = root.Wolf;
})(typeof window !== 'undefined' ? window : globalThis);

// どうぶつスパイのルール（画面にも通信にも依存しない）。全員がスパイで、本物の動物に紛れて最後の1人をめざす
(function (root) {
  const SPECIES = ['うさぎ', 'くま', 'きつね', 'ペンギン'], EACH = 7;       // 動物の種類と、1種類の数（そのうち1匹がスパイ）
  const SIZE = 900, SPEED = 80, SPOT_R = 46, VIEW = 280;                  // 広さ、歩く速さ（全員同じ）、場所の広さ、CPU に見える距離
  const RANGE = 230, SHOT = 620, HIT = 17, COOL = 1.2, AMMO = 2, AMMO_MAX = 3;
  const FIRST = 7, EVERY = 21, LIMIT = 15, HOLD = 2, BARE = 5;            // ミッションの始まり・間隔・制限時間・止まる秒数、変装がはがれる秒数
  const HOME = 45, HOME_EVERY = 6, FINAL = 200, END = 260;                // 本物が帰り始める時間と間隔、全員の変装がはがれる時間、引き分け
  let SUS = .5; const SKIP = .1;                                          // CPU のあやしみやすさと、ミッションを忘れる割合
  const SPOTS = [['池', 190, 200], ['花畑', 690, 170], ['切り株', 450, 440], ['きのこ', 170, 640], ['たき火', 720, 560], ['ベンチ', 460, 760]].map(([name, x, y]) => ({ name, x, y }));

  const rnd = w => { w.r = (w.r + 0x6D2B79F5) | 0; let t = Math.imul(w.r ^ (w.r >>> 15), w.r | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = x => Math.max(25, Math.min(SIZE - 25, x));
  const turnTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  // cpus[i] が true の人は CPU が動かす
  function make(seed, cpus) {
    const w = { r: seed | 0, t: 0, a: [], p: [], shots: [], ev: [], round: 0, next: FIRST, home: HOME, over: false, winner: null }, sp = SPECIES.map((_, i) => i);
    for (let i = sp.length - 1; i > 0; i--) { const j = Math.floor(rnd(w) * (i + 1)); [sp[i], sp[j]] = [sp[j], sp[i]]; }
    for (let i = 0; i < SPECIES.length * EACH; i++) w.a.push({ id: i, sp: i % SPECIES.length, x: 60 + rnd(w) * (SIZE - 120), y: 60 + rnd(w) * (SIZE - 120), dir: rnd(w) * 6.28, mv: false, still: 0, who: -1, gone: false, wait: rnd(w) * 3, to: null });
    cpus.forEach((cpu, i) => {
      const mine = w.a.filter(a => a.sp === sp[i]), a = mine[Math.floor(rnd(w) * mine.length)]; a.who = i;
      w.p.push({ a: a.id, sp: sp[i], cpu, ammo: AMMO, cool: 0, bare: 0, ms: null, out: false, rank: 0, hits: 0, sus: {}, lag: 0, look: 0 });
    });
    return w;
  }
  const alive = w => w.p.filter(p => !p.out), body = (w, i) => w.a[w.p[i].a], live = a => !a.gone;
  const ev = (w, t, o) => w.ev.push(Object.assign({ t }, o));
  // 変装がはがれているか
  const bare = (w, i) => w.p[i].bare > 0 || w.t >= FINAL;

  // 動物のふつうの動き。ミッションの場所にもよく立ち寄るので、スパイと見分けにくい
  function wander(w, a) {
    if (a.wait > 0) return null;
    if (!a.to) {
      if (rnd(w) < .5) { const s = SPOTS[Math.floor(rnd(w) * SPOTS.length)], d = rnd(w) * 34, g = rnd(w) * 6.28; a.to = { x: s.x + Math.cos(g) * d, y: s.y + Math.sin(g) * d }; }
      else { const d = 80 + rnd(w) * 240, g = rnd(w) * 6.28; a.to = { x: clamp(a.x + Math.cos(g) * d), y: clamp(a.y + Math.sin(g) * d) }; }
    }
    if (dist(a, a.to) < 5) { a.to = null; a.wait = .6 + rnd(w) * 3.6; return null; }
    return turnTo(a, a.to);
  }
  // 今撃ったら当たる相手。向きが少しずれていても、いちばん近い相手をねらう
  function aim(w, i) {
    const me = body(w, i); let best = null, bd = RANGE;
    w.a.forEach(a => { if (a === me || a.gone) return; const d = dist(me, a); if (d < bd && gap(turnTo(me, a), me.dir) < .2 + 12 / Math.max(20, d)) { best = a; bd = d; } });
    return best;
  }
  // want: 撃つ人の画面でねらっていた動物。通信の遅れで少しずれていても、近ければその相手に撃つ
  function fire(w, i, want) {
    const p = w.p[i], me = body(w, i); if (w.over || p.out || p.cool > 0 || p.ammo < 1) return false;
    const q = w.a[want], near = q && q !== me && !q.gone && dist(me, q) < RANGE * 1.1 && gap(turnTo(me, q), me.dir) < .8, t = near ? q : aim(w, i), g = t ? turnTo(me, t) : me.dir; me.dir = g; p.ammo--; p.cool = COOL;
    w.shots.push({ x: me.x, y: me.y, dx: Math.cos(g), dy: Math.sin(g), left: RANGE, by: i }); ev(w, 'shot', { x: me.x, y: me.y, by: i, id: me.id }); return true;
  }
  function strip(w, i) { w.p[i].bare = BARE; ev(w, 'bare', { by: i }); }
  function missions(w) {
    if (w.t < w.next || w.t >= FINAL) return; w.next += EVERY; w.round++;
    const all = w.round % 3 === 0, one = Math.floor(rnd(w) * SPOTS.length);        // 3回に1回は、全員が同じ場所
    alive(w).forEach(p => { const me = w.a[p.a], l = SPOTS.map((_, i) => i).filter(i => dist(me, SPOTS[i]) > 90 && dist(me, SPOTS[i]) < 560); p.ms = { s: all ? one : l[Math.floor(rnd(w) * l.length)], all, end: w.t + LIMIT, hold: 0 }; p.lag = rnd(w) * 4; p.skip = p.cpu && rnd(w) < SKIP; });
    ev(w, 'mission', { all });
  }

  // CPU のスパイ。画面で見えることだけを手がかりにする
  function think(w, i, dt) {
    const p = w.p[i], me = body(w, i), foe = a => !a.gone && a.sp !== p.sp && w.p.some(q => !q.out && q.sp === a.sp);
    w.ev.forEach(e => { if (e.t === 'shot' && e.by !== i && dist(me, e) < VIEW) p.sus[e.id] = Math.max(p.sus[e.id] || 0, .75 + rnd(w) * .3); });
    w.p.forEach((q, j) => { if (j !== i && !q.out && bare(w, j) && dist(me, w.a[q.a]) < VIEW * 1.2) p.sus[q.a] = 1.2; });
    p.look -= dt;
    if (p.look <= 0) {      // ミッションの間に、場所でじっとしている動物をあやしむ
      p.look = 1; for (const k in p.sus) p.sus[k] *= .985;
      if (w.round > 1 && (p.ms || w.next - w.t > EVERY - LIMIT)) w.a.forEach(a => { if (foe(a) && a.still >= 1 && a.still < 2 && dist(me, a) < VIEW && SPOTS.some(s => dist(a, s) < SPOT_R)) p.sus[a.id] = (p.sus[a.id] || 0) + SUS * rnd(w); });
    }
    let mark = null, top = .78; if (p.ammo > 0) w.a.forEach(a => { const v = p.sus[a.id] || 0; if (v > top && foe(a) && dist(me, a) < VIEW * 1.3) { top = v; mark = a; } });
    if (mark) {
      const d = dist(me, mark), g = turnTo(me, mark);
      if (d < 165) { me.dir = g; p.lag -= dt; if (p.lag <= 0 && p.cool <= 0) { me.dir += (rnd(w) - .5) * .25; if (aim(w, i) === mark) { fire(w, i); p.sus[mark.id] = .5; } p.lag = .5 + rnd(w) * .8; } return null; }
      p.lag = Math.min(p.lag, .7); return g;
    }
    if (p.ms && !p.skip) {
      const s = SPOTS[p.ms.s]; if (p.lag > 0 && p.ms.end - w.t > dist(me, s) / SPEED + HOLD + 1.5) { p.lag -= dt; return wander(w, me); }
      me.to = null; me.wait = 0; return dist(me, s) < 24 ? null : turnTo(me, s);
    }
    return wander(w, me);
  }

  // dt 秒進める。input[i] = 進む向き（止まるなら null）か、{ go: 進む向き, face: 向きだけ, fire: 撃つ, want: ねらった動物 }
  function step(w, dt, input) {
    if (w.over) return; w.t += dt;
    const last = w.ev; w.ev = []; missions(w); const go = w.a.map(() => null);
    w.a.forEach(a => {
      if (a.gone) return; a.wait -= dt; if (a.who >= 0) return;
      if (a.home) { go[a.id] = turnTo({ x: SIZE / 2, y: SIZE / 2 }, a); return; } go[a.id] = wander(w, a);
    });
    const now = w.ev; w.ev = last.concat(now);
    w.p.forEach((p, i) => { if (p.out) return; let g = p.cpu ? think(w, i, dt) : input[i]; if (g && typeof g === 'object') { const o = g; if (o.go != null) body(w, i).dir = o.go; else if (o.face != null) body(w, i).dir = o.face; if (o.fire) fire(w, i, o.want); g = o.go; } go[p.a] = g == null ? null : g; });
    w.ev = w.ev.filter(e => !last.includes(e));
    w.a.forEach(a => {
      if (a.gone) return; const g = go[a.id]; a.mv = g != null; a.still = a.mv ? 0 : a.still + dt; if (!a.mv) return;
      a.dir = g; a.x += Math.cos(g) * SPEED * dt; a.y += Math.sin(g) * SPEED * dt;
      if (a.home) { if (Math.max(Math.abs(a.x - SIZE / 2), Math.abs(a.y - SIZE / 2)) > SIZE / 2 + 30) a.gone = true; } else { a.x = clamp(a.x); a.y = clamp(a.y); }
    });
    w.p.forEach((p, i) => {
      if (p.out) return; p.cool -= dt; if (p.bare > 0) p.bare -= dt; const m = p.ms; if (!m) return; const me = body(w, i);
      m.hold = !me.mv && dist(me, SPOTS[m.s]) < SPOT_R ? m.hold + dt : 0;
      if (m.hold >= HOLD) { p.ms = null; p.ammo = Math.min(AMMO_MAX, p.ammo + 1); ev(w, 'done', { by: i }); }
      else if (w.t >= m.end) { p.ms = null; strip(w, i); ev(w, 'miss', { by: i }); }
    });
    w.shots = w.shots.filter(s => {
      for (let left = Math.min(s.left, SHOT * dt); left > 0; left -= 6) {
        s.x += s.dx * 6; s.y += s.dy * 6; s.left -= 6;
        if (alive(w).length < 2) return false;       // 相打ちは、先に当てたほうの勝ち
        const a = w.a.find(a => !a.gone && a.id !== w.p[s.by].a && dist(a, s) < HIT); if (!a) continue;
        a.gone = true; if (a.who < 0) { ev(w, 'wrong', { x: a.x, y: a.y, sp: a.sp, by: s.by }); if (!w.p[s.by].out) strip(w, s.by); }
        else { const p = w.p[a.who]; p.out = true; p.ms = null; p.rank = alive(w).length + 1; w.p[s.by].hits++; ev(w, 'kill', { x: a.x, y: a.y, sp: a.sp, by: s.by, who: a.who }); }
        return false;
      }
      return s.left > 0;
    });
    if (w.t >= w.home) { w.home += HOME_EVERY; const l = w.a.filter(a => !a.gone && !a.home && a.who < 0), n = sp => l.filter(a => a.sp === sp).length; if (l.length) l.sort((a, b) => n(b.sp) - n(a.sp) || a.id - b.id)[0].home = true; }
    const l = alive(w); if (l.length < 2 || w.t >= END) { w.over = true; if (l.length === 1) { w.winner = w.p.indexOf(l[0]); l[0].rank = 1; } }
  }

  // ---- オンライン：部屋を作った人が全員分を計算し、見えてよいことだけを送る ----
  const R = (x, n = 1) => Math.round(x * n) / n;
  // to 番の人に送る内容。ほかのスパイがどの動物かは、変装がはがれている間しか入れない。to が null なら全部入り（中継用）
  function pack(w, to, log) {
    const all = to == null, open = i => all || i === to || w.p[i].out || bare(w, i);
    return {
      T: R(w.t, 1000), N: R(w.next - w.t, 10), a: w.a.map(a => a.gone ? 0 : [R(a.x, 10), R(a.y, 10), R(a.dir, 100), a.mv ? 1 : 0]), s: w.shots.map(s => [R(s.x), R(s.y), R(s.dx, 100), R(s.dy, 100)]),
      p: w.p.map((p, i) => [p.sp, p.out ? 1 : 0, open(i) ? p.a : -1, open(i) ? Math.max(0, R(p.bare, 10)) : 0, all || i === to ? p.ammo : 0, (all || i === to) && p.ms ? [p.ms.s, p.ms.all ? 1 : 0, R(p.ms.end - w.t, 10), R(p.ms.hold, 100)] : 0]),
      e: log.filter(e => all || e.by === to || ['shot', 'wrong', 'mission', 'kill'].includes(e.t)).map(e => all || e.by === to || e.who === to ? e : { n: e.n, t: e.t, x: e.x, y: e.y, sp: e.sp, all: e.all, who: e.who })
    };
  }
  // 届いた内容から、描ける形の森を作る
  function unpack(m) {
    const w = { t: m.T, next: m.T + m.N, over: false, ev: [], shots: m.s.map(([x, y, dx, dy]) => ({ x, y, dx, dy })) };
    w.a = m.a.map((a, id) => a ? { id, sp: id % SPECIES.length, x: a[0], y: a[1], dir: a[2], mv: !!a[3], gone: false, who: -1 } : { id, sp: id % SPECIES.length, x: 0, y: 0, dir: 0, mv: false, gone: true, who: -1 });
    w.p = m.p.map(([sp, out, a, b, ammo, ms], i) => { if (w.a[a]) w.a[a].who = i; return { sp, out: !!out, a, bare: b, ammo, ms: ms ? { s: ms[0], all: !!ms[1], end: m.T + ms[2], hold: ms[3] } : null }; });
    return w;
  }
  const okPack = m => Number.isFinite(m.T) && Number.isFinite(m.N) && [m.a, m.s, m.p, m.e].every(Array.isArray) && m.a.length === SPECIES.length * EACH && m.p.length === 4 && m.p.every(p => Array.isArray(p) && SPECIES[p[0]] && (!p[5] || SPOTS[p[5][0]])) && m.a.every(a => a === 0 || (Array.isArray(a) && a.every(Number.isFinite)));

  // ほかのゲームと同じ形の入口。4人に足りない分は CPU
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, winner: null, turn: 0, tk: 0, seed: 1 });
  const start = (s, seed) => Object.assign(s, { phase: 'play', seed, items: [], winner: null, turn: 0, tk: s.tk + 1, res: null, ids: s.players.map(p => p.id), w: make(seed, SPECIES.map((_, i) => !s.players[i] || !!s.players[i].cpu)) });
  root.Spy = { set SUS(x) { SUS = x; }, SPECIES, SIZE, SPOTS, SPOT_R, RANGE, AMMO_MAX, HOLD, LIMIT, FINAL, HOME, BARE, make, step, fire, aim, bare, body, pack, unpack, okPack, SPEED, SHOT, alive: () => 4, nextTurn: s => s.turn, move: () => false, start, fresh, dist, turnTo };
  if (typeof module !== 'undefined') module.exports = root.Spy;
})(typeof window !== 'undefined' ? window : globalThis);

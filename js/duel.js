// 荒野の決闘のルール（画面にも通信にも依存しない）。1対1で向かい合い、横に動いて撃ち合う。3回当てたら勝ち
(function (root) {
  // 道の幅（真ん中から端まで）、相手までの距離、弾が届くまでの秒数、当たる幅、歩く速さ、構えているときの速さの割合、外れた弾が消えるまで、通信の遅れを待つ上限
  const EDGE = 3, FAR = 8, FLIGHT = .62, HIT = .5, SPEED = 4.4, SLOW = .4, PAST = .15, WAIT = .6;
  const LIFE = 3, AMMO = 5, COOL = .32, LOAD = .95, SAFE = 1.4;            // 体力、弾の数、連射の間隔、1発込める秒数、当たったあとの無敵
  const PLATE = 3, WEAR = .45, MEND = .55, REST = .5, BROKEN = 3;          // 盾：防げる回数、構えている間に減る量、直る量、直り始めるまで、割れている秒数
  const READY = 2.6, END = 90;                                             // 始まる前の構え、時間切れ
  // CPU の強さ：反応の遅さ、よける割合、ねらいのずれ、撃つ間隔
  const LEVEL = [null, { react: .4, dodge: .42, miss: 1.3, every: 1.25 }, { react: .29, dodge: .68, miss: .8, every: .75 }, { react: .2, dodge: .87, miss: .45, every: .45 }];

  const rnd = w => { w.r = (w.r + 0x6D2B79F5) | 0; let t = Math.imul(w.r ^ (w.r >>> 15), w.r | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (x, a = -EDGE, b = EDGE) => Math.max(a, Math.min(b, x));
  // cpus[i] は CPU の強さ（1〜3）。人なら 0
  function make(seed, cpus) {
    const w = { r: seed | 0, t: -READY, p: [], shots: [], ev: [], id: 0, over: false, winner: null };
    [0, 1].forEach(i => w.p.push({ x: 0, vx: 0, hp: LIFE, ammo: AMMO, load: 0, cool: 0, guard: false, plate: PLATE, rest: 0, broke: 0, safe: 0, hits: 0, trig: 0, see: null, cpu: cpus[i] || 0, ai: { goal: 0, turn: 0, fire: .4 + rnd(w), seen: {} } }));
    return w;
  }
  const ev = (w, t, o) => w.ev.push(Object.assign({ t }, o));
  const canGuard = p => p.broke <= 0 && p.plate > 0, speed = p => SPEED * (p.guard ? SLOW : 1);
  const arrive = s => s.t0 + FLIGHT;
  function fire(w, i) {
    const p = w.p[i]; if (w.over || w.t < 0 || p.guard || p.cool > 0 || p.ammo < 1) return false;
    p.ammo--; p.cool = COOL; w.shots.push({ id: ++w.id, by: i, x: p.x, t0: w.t }); ev(w, 'shot', { by: i, x: p.x }); return true;
  }
  // CPU。人と同じで、弾が見えてから少し遅れて反応する
  function think(w, i, dt) {
    const p = w.p[i], q = w.p[1 - i], a = p.ai, L = LEVEL[p.cpu], o = { mv: 0, guard: false, fire: false };
    let danger = null; w.shots.forEach(s => {
      if (s.by === i) return; if (!a.seen[s.id]) a.seen[s.id] = { at: s.t0 + L.react * (.8 + rnd(w) * .5), do: rnd(w) < L.dodge, wall: rnd(w) < .22 };
      const e = a.seen[s.id]; if (e.do && w.t >= e.at && !s.done && arrive(s) > w.t - .05 && Math.abs(p.x - s.x) < HIT + .2 && (!danger || s.t0 < danger.t0)) danger = s;
    });
    a.turn -= dt; a.fire -= dt;
    if (danger && p.safe <= Math.max(0, arrive(danger) - w.t)) {
      const left = arrive(danger) - w.t, need = HIT + .12, side = p.x >= danger.x ? 1 : -1, ways = [side, -side].map(d => ({ d, far: Math.abs(danger.x + d * need - p.x), ok: Math.abs(danger.x + d * need) < EDGE && !w.shots.some(s => s !== danger && s.by !== i && Math.abs(danger.x + d * need - s.x) < HIT) }));
      const go = ways.find(m => m.ok && m.far < SPEED * left * .95); if (a.seen[danger.id].wall && canGuard(p)) o.guard = true; else if (go) o.mv = go.d; else if (canGuard(p)) o.guard = true; else o.mv = side; return o;
    }
    const lead = clamp(q.x + q.vx * FLIGHT * .8);
    if (a.turn <= 0) { a.turn = .3 + rnd(w) * .7; a.goal = clamp(rnd(w) < .72 ? lead + (rnd(w) - .5) * 2 * L.miss : (rnd(w) - .5) * 2 * EDGE); }
    const d = a.goal - p.x; o.mv = Math.abs(d) < .12 ? 0 : Math.max(-1, Math.min(1, d * 3));
    if (a.fire <= 0 && p.ammo > 0 && Math.abs(p.x - lead) < .35 + L.miss * .6) { o.fire = true; a.fire = L.every * (.5 + rnd(w)); }
    return o;
  }
  // dt 秒進める。input[i] = { mv: 横の向き（-1〜1）か x: 行き先, guard, fire }
  function step(w, dt, input) {
    if (w.over) return; const was = w.t; w.t += dt; w.ev = []; if (was < 0 && w.t >= 0) ev(w, 'go', {});
    w.p.forEach((p, i) => {
      const o = (p.cpu ? think(w, i, dt) : input[i]) || {}, old = p.x;
      p.guard = !!o.guard && canGuard(p);
      const go = Number.isFinite(o.x) ? clamp(o.x - p.x, -speed(p) * 1.6 * dt, speed(p) * 1.6 * dt) : (o.mv || 0) * speed(p) * dt; p.x = clamp(p.x + go); p.vx += ((p.x - old) / dt - p.vx) * Math.min(1, dt * 12);
      p.cool -= dt; if (p.safe > 0) p.safe -= dt;
      if (p.ammo < AMMO) { p.load += dt; if (p.load >= LOAD) { p.load = 0; p.ammo++; } } else p.load = 0;
      if (p.broke > 0) { p.broke -= dt; if (p.broke <= 0) { p.broke = 0; p.plate = PLATE; } }
      else if (p.guard) { p.plate -= WEAR * dt; p.rest = REST; if (p.plate <= 0) crack(w, i); }
      else if (p.rest > 0) p.rest -= dt; else p.plate = Math.min(PLATE, p.plate + MEND * dt);
      if (o.fire) p.trig = .3; if (p.trig > 0) { p.trig -= dt; if (fire(w, i)) p.trig = 0; }      // 少し早く押した分は、撃てるようになったら撃つ
    });
    w.shots = w.shots.filter(s => {
      if (s.done) return w.t < arrive(s) + PAST; const i = 1 - s.by, p = w.p[i];
      // オンラインの相手には弾が遅れて見えるので、相手の画面で届いた時（see）に当たりを決める
      if (w.t < arrive(s) || (p.see != null && p.see < arrive(s) && w.t < arrive(s) + WAIT)) return true; const d = Math.abs(p.x - s.x);
      if (w.over) return false; if (d >= HIT) { if (d < HIT + .9) ev(w, 'near', { who: i, x: s.x }); s.done = true; return true; }
      if (p.guard) { p.plate -= 1; ev(w, 'block', { who: i, x: s.x }); if (p.plate <= 0) crack(w, i); return false; }
      if (p.safe > 0) { s.done = true; return true; } p.hp--; p.safe = SAFE; w.p[s.by].hits++; ev(w, 'hit', { who: i, x: s.x, hp: p.hp });
      if (p.hp <= 0) { w.over = true; w.winner = s.by; } return false;
    });
    if (!w.over && w.t >= END) { w.over = true; const [a, b] = w.p; w.winner = a.hp === b.hp ? null : a.hp > b.hp ? 0 : 1; }
  }
  function crack(w, i) { const p = w.p[i]; p.plate = 0; p.broke = BROKEN; p.guard = false; ev(w, 'break', { who: i }); }

  // ---- オンライン：部屋を作った人が計算し、今の様子を送る ----
  const R = (x, n) => Math.round(x * n) / n;
  const pack = (w, log) => ({ T: R(w.t, 1000), p: w.p.map(p => [R(p.x, 100), R(p.vx, 10), p.hp, p.ammo, R(p.plate, 100), p.guard ? 1 : 0, R(Math.max(0, p.broke), 100), R(Math.max(0, p.safe), 100)]), s: w.shots.map(s => [s.id, s.by, R(s.x, 100), R(s.t0, 1000)]), e: log, o: w.over ? 1 : 0, v: w.winner });
  const unpack = m => ({ t: m.T, over: !!m.o, winner: m.v, ev: [], p: m.p.map(([x, vx, hp, ammo, plate, guard, broke, safe]) => ({ x, vx, hp, ammo, plate, guard: !!guard, broke, safe })), shots: m.s.map(([id, by, x, t0]) => ({ id, by, x, t0 })) });
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  const okPack = m => Number.isFinite(m.T) && Array.isArray(m.p) && m.p.length === 2 && m.p.every(p => nums(p, 8)) && Array.isArray(m.s) && m.s.length < 40 && m.s.every(s => nums(s, 4) && (s[1] === 0 || s[1] === 1)) && Array.isArray(m.e);

  // ほかのゲームと同じ形の入口
  const fresh = () => ({ phase: 'lobby', players: [], items: [], last: null, winner: null, turn: 0, tk: 0, seed: 1 });
  const start = (s, seed) => Object.assign(s, { phase: 'play', seed, items: [], winner: null, turn: 0, tk: s.tk + 1, res: null, ids: s.players.slice(0, 2).map(p => p.id), w: make(seed, [0, 1].map(i => s.players[i] && s.players[i].cpu || 0)) });
  root.Duel = { EDGE, FAR, FLIGHT, PAST, HIT, SPEED, SLOW, LIFE, AMMO, PLATE, BROKEN, COOL, READY, END, LEVEL, make, step, fire, canGuard, speed, clamp, pack, unpack, okPack, alive: s => s.players.filter(p => !p.out).length, nextTurn: s => s.turn, move: () => false, start, fresh };
  if (typeof module !== 'undefined') module.exports = root.Duel;
})(typeof window !== 'undefined' ? window : globalThis);

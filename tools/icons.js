// js/icons.js の絵から icons/*.png（192×192）を作る：node tools/icons.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), I = require('../js/icons.js'), N = 192;
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
const part = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
const rgb = c => { const h = c.length === 4 ? [...c.slice(1)].map(x => x + x).join('') : c.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
for (let n = 0; n < I.COUNT; n++) {
  const p = I.pixels(n).map(rgb), W = Math.sqrt(p.length), Z = N / W, raw = Buffer.alloc(N * (N * 3 + 1)), head = Buffer.alloc(13); head.writeUInt32BE(N); head.writeUInt32BE(N, 4); head[8] = 8; head[9] = 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) raw.set(p[Math.floor(y / Z) * W + Math.floor(x / Z)], y * (N * 3 + 1) + 1 + x * 3);
  fs.writeFileSync(path.join(__dirname, '../icons', n + '.png'), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(raw, { level: 9 })), part('IEND', Buffer.alloc(0))]));
}

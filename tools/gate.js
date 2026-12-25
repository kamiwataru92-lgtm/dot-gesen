// 合言葉を作り直す：node tools/gate.js 　出てきた HASH を js/gate.js に貼る。合言葉そのものは、このリポジトリに書かないこと（だれでも見られるため）
const c = require('crypto'), AB = 'abcdefghjkmnpqrstuvwxyz23456789'; let k = ''; while (k.length < 10) { const x = c.randomBytes(1)[0]; if (x < 248) k += AB[x % 31]; }
console.log('合言葉', k.slice(0, 5) + '-' + k.slice(5)); console.log('HASH', c.pbkdf2Sync(k, 'dot-gesen-gate', 300000, 48, 'sha256').subarray(0, 32).toString('hex'));

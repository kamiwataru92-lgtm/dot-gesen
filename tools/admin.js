// 管理者のパスワードを作り直す：node tools/admin.js 　出てきた HASH を js/admin.js に貼る。パスワードそのものは、このリポジトリに書かないこと（だれでも見られるため）
const c = require('crypto'), AB = 'abcdefghjkmnpqrstuvwxyz23456789'; let k = ''; while (k.length < 10) { const x = c.randomBytes(1)[0]; if (x < 248) k += AB[x % 31]; }
console.log('パスワード', k.slice(0, 5) + '-' + k.slice(5)); console.log('HASH', c.pbkdf2Sync(k, 'dot-gesen-admin', 300000, 32, 'sha256').toString('hex'));

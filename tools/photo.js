// 写真のアイコンを、合言葉で暗号化して icons/secret-番号.bin にする：KEY=合言葉 node tools/photo.js 写真.jpg（背景を透明にするなら .png） 番号（番号は js/icons.js の PHOTOS）
// 動く写真は、コマを左上から並べた1枚の画像にして渡し、js/icons.js の MOVE にコマの数・横の列・1コマの大きさ・1コマの時間を書く
// 写真は192×192で、撮影場所などの情報を消しておく。元の写真と合言葉は、このリポジトリに入れないこと（だれでも見られるため）。合言葉を変えたら、これも作り直す
const c = require('crypto'), fs = require('fs'), path = require('path'), k = String(process.env.KEY || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const gate = fs.readFileSync(path.join(__dirname, '../js/gate.js'), 'utf8').match(/HASH = '(\w+)'/)[1];
if (c.pbkdf2Sync(k, 'dot-gesen-gate', 300000, 48, 'sha256').subarray(0, 32).toString('hex') !== gate) { console.error('合言葉が js/gate.js と合いません'); process.exit(1); }
const iv = c.randomBytes(12), e = c.createCipheriv('aes-256-gcm', c.pbkdf2Sync(k, 'dot-gesen-photo', 300000, 32, 'sha256'), iv);
fs.writeFileSync(path.join(__dirname, '../icons/secret-' + Number(process.argv[3]) + '.bin'), Buffer.concat([iv, e.update(fs.readFileSync(process.argv[2])), e.final(), e.getAuthTag()]));

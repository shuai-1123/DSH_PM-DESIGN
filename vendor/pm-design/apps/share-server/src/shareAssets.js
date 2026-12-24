"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readShareAsset = readShareAsset;
exports.validateShareAssets = validateShareAssets;
exports.collectUnusedShareAssets = collectUnusedShareAssets;
exports.registerShareAssets = registerShareAssets;
var node_crypto_1 = require("node:crypto");
var publishAuth_js_1 = require("./publishAuth.js");
var initialized = new WeakSet();
function init(db) { if (initialized.has(db))
    return; db.exec('CREATE TABLE IF NOT EXISTS share_assets(owner TEXT NOT NULL,asset_key TEXT NOT NULL,filename TEXT NOT NULL,mime TEXT NOT NULL,bytes BLOB NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(owner,asset_key))'); initialized.add(db); }
function readShareAsset(db, owner, key) { init(db); return db.prepare('SELECT filename,mime,bytes FROM share_assets WHERE owner=? AND asset_key=?').get(owner, key); }
function validateShareAssets(db, owner, attachments) { init(db); for (var _i = 0, _a = Object.entries(attachments); _i < _a.length; _i++) {
    var _b = _a[_i], id = _b[0], blob = _b[1];
    if (blob.assetKey && !db.prepare('SELECT 1 FROM share_assets WHERE owner=? AND asset_key=?').get(owner, blob.assetKey))
        return "\u9644\u4EF6 ".concat(id, " \u5C1A\u672A\u4E0A\u4F20\u6216\u4E0D\u5C5E\u4E8E\u5F53\u524D\u8D26\u53F7");
} return ''; }
/** Grace period protects in-flight publications. Keep references even in disabled snapshots. */
function collectUnusedShareAssets(db, owner, now) {
    if (now === void 0) { now = Date.now(); }
    init(db);
    return db.transaction(function () {
        var referenced = new Set();
        var available = new Set(db.prepare('PRAGMA table_info(share_snapshots)').all().map(function (c) { return c.name; }));
        var columns = ['payload_json', 'baseline_payload_json', 'previous_payload_json'].filter(function (c) { return available.has(c); });
        var rows = db.prepare("SELECT ".concat(columns.join(','), " FROM share_snapshots WHERE owner_user_id=?")).all(owner);
        for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
            var row = rows_1[_i];
            for (var _a = 0, columns_1 = columns; _a < columns_1.length; _a++) {
                var column = columns_1[_a];
                if (!row[column])
                    continue;
                var payload = void 0;
                try {
                    payload = JSON.parse(row[column]);
                }
                catch (_b) {
                    return 0;
                }
                for (var _c = 0, _d = Object.values((payload === null || payload === void 0 ? void 0 : payload.attachments) || {}); _c < _d.length; _c++) {
                    var attachment = _d[_c];
                    if (attachment === null || attachment === void 0 ? void 0 : attachment.assetKey)
                        referenced.add(attachment.assetKey);
                    if (attachment === null || attachment === void 0 ? void 0 : attachment.thumbnailAssetKey)
                        referenced.add(attachment.thumbnailAssetKey);
                }
            }
        }
        var candidates = db.prepare('SELECT asset_key FROM share_assets WHERE owner=? AND created_at<?').all(owner, now - 7 * 86400000);
        var deleted = 0;
        for (var _e = 0, candidates_1 = candidates; _e < candidates_1.length; _e++) {
            var candidate = candidates_1[_e];
            if (!referenced.has(candidate.asset_key))
                deleted += db.prepare('DELETE FROM share_assets WHERE owner=? AND asset_key=?').run(owner, candidate.asset_key).changes;
        }
        return deleted;
    })();
}
function registerShareAssets(router, getDb, checkKey) {
    router.get('/asset-capabilities', function (_req, res) { return res.json({ independentAttachments: true, maxBytes: 32 * 1024 * 1024 }); });
    router.post('/assets', publishAuth_js_1.requireShareOwner, function (req, res) {
        var _a, _b, _c;
        var error = checkKey(req);
        if (error)
            return res.status(401).json({ error: error });
        var owner = String(res.locals.shareOwner), filename = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.filename) || 'attachment').slice(0, 200), mime = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.mime) || 'application/octet-stream').slice(0, 120), data = (_c = req.body) === null || _c === void 0 ? void 0 : _c.contentBase64;
        if (typeof data !== 'string' || !data.length || data.length > 45 * 1024 * 1024 || data.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(data))
            return res.status(400).json({ error: '附件编码无效或超过 32 MB' });
        var bytes = Buffer.from(data, 'base64');
        if (!bytes.length || bytes.length > 32 * 1024 * 1024 || bytes.toString('base64') !== data)
            return res.status(400).json({ error: '附件编码无效或超过 32 MB' });
        var assetKey = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify([filename, mime])).update(bytes).digest('hex'), db = getDb();
        init(db);
        collectUnusedShareAssets(db, owner);
        if (!db.prepare('SELECT 1 FROM share_assets WHERE owner=? AND asset_key=?').get(owner, assetKey)) {
            var used = db.prepare('SELECT COALESCE(SUM(length(bytes)),0) size FROM share_assets WHERE owner=?').get(owner).size;
            if (used + bytes.length > 1024 * 1024 * 1024)
                return res.status(413).json({ error: '分享附件存储已达 1 GB，请联系管理员清理旧资源' });
            db.prepare('INSERT OR IGNORE INTO share_assets VALUES(?,?,?,?,?,?)').run(owner, assetKey, filename, mime, bytes, Date.now());
        }
        db.prepare('UPDATE share_assets SET created_at=? WHERE owner=? AND asset_key=?').run(Date.now(), owner, assetKey);
        res.setHeader('Cache-Control', 'no-store');
        return res.json({ assetKey: assetKey, filename: filename, mime: mime, size: bytes.length });
    });
}

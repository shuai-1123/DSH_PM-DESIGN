"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.shareExpiry = shareExpiry;
exports.shareHasPassword = shareHasPassword;
exports.shareDownloadAllowed = shareDownloadAllowed;
exports.shareFileDenied = shareFileDenied;
exports.registerShareAccess = registerShareAccess;
var node_crypto_1 = require("node:crypto");
var node_util_1 = require("node:util");
var publishAuth_js_1 = require("./publishAuth.js");
var derive = (0, node_util_1.promisify)(node_crypto_1.scrypt);
var initialized = new WeakSet();
function policy(db, token) {
    if (!initialized.has(db)) {
        db.exec('CREATE TABLE IF NOT EXISTS share_access (token TEXT PRIMARY KEY, expires_at TEXT)');
        var columns = new Set(db.prepare('PRAGMA table_info(share_access)').all().map(function (c) { return c.name; }));
        if (!columns.has('allow_download'))
            db.exec('ALTER TABLE share_access ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 1');
        if (!columns.has('password_hash'))
            db.exec('ALTER TABLE share_access ADD COLUMN password_hash TEXT');
        if (!columns.has('password_version'))
            db.exec('ALTER TABLE share_access ADD COLUMN password_version INTEGER NOT NULL DEFAULT 0');
        db.exec('CREATE TABLE IF NOT EXISTS share_access_sessions (session_hash TEXT PRIMARY KEY,token TEXT NOT NULL,version INTEGER NOT NULL,expires_at INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS share_sessions_token ON share_access_sessions(token)');
        initialized.add(db);
    }
    return db.prepare('SELECT expires_at,password_hash,password_version,allow_download FROM share_access WHERE token=?').get(token) || { expires_at: null, password_hash: null, password_version: 0, allow_download: 1 };
}
function shareExpiry(db, token) { return policy(db, token).expires_at; }
function shareHasPassword(db, token) { return Boolean(policy(db, token).password_hash); }
function shareDownloadAllowed(db, token) { return policy(db, token).allow_download !== 0; }
function shareFileDenied(db, token, file, download) { return !shareDownloadAllowed(db, token) && (download || !(/^image\//i.test(file.mime) || /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(file.filename))); }
var digest = function (value) { return (0, node_crypto_1.createHash)('sha256').update(value).digest('hex'); };
var cookieName = function (token) { return "pm_share_".concat(digest(token).slice(0, 16)); };
var expired = function (p) { return Boolean(p.expires_at && Date.parse(p.expires_at) <= Date.now()); };
function hashPassword(password) {
    return __awaiter(this, void 0, void 0, function () { var salt, key; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                salt = (0, node_crypto_1.randomBytes)(16).toString('hex');
                return [4 /*yield*/, derive(password, salt, 32)];
            case 1:
                key = _a.sent();
                return [2 /*return*/, "".concat(salt, ":").concat(key.toString('hex'))];
        }
    }); });
}
function verify(password, stored) {
    return __awaiter(this, void 0, void 0, function () { var _a, salt, key, _b; return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _a = stored.split(':'), salt = _a[0], key = _a[1];
                if (!/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{64}$/.test(key || ''))
                    return [2 /*return*/, false];
                _b = node_crypto_1.timingSafeEqual;
                return [4 /*yield*/, derive(password, salt, 32)];
            case 1: return [2 /*return*/, _b.apply(void 0, [_c.sent(), Buffer.from(key, 'hex')])];
        }
    }); });
}
function hasSession(db, req, token, p) {
    var _a;
    var name = cookieName(token) + '=';
    var value = ((_a = (req.headers.cookie || '').split(';').map(function (v) { return v.trim(); }).find(function (v) { return v.startsWith(name); })) === null || _a === void 0 ? void 0 : _a.slice(name.length)) || '';
    if (!/^[a-f0-9]{64}$/.test(value))
        return false;
    return Boolean(db.prepare('SELECT 1 FROM share_access_sessions WHERE session_hash=? AND token=? AND version=? AND expires_at>?').get(digest(value), token, p.password_version, Date.now()));
}
function registerShareAccess(router, getDb, checkKey) {
    var _this = this;
    var owner = function (token, user) { return getDb().prepare('SELECT 1 FROM share_snapshots WHERE token=? AND owner_user_id=? AND enabled=1').get(token, user); };
    var active = function (token) { return getDb().prepare('SELECT 1 FROM share_snapshots WHERE token=? AND enabled=1').get(token); };
    var publicPolicy = function (p) { return ({ expiresAt: p.expires_at, passwordProtected: Boolean(p.password_hash), allowDownloads: p.allow_download !== 0 }); };
    var gone = function (res) { return res.status(410).json({ error: '分享链接已过期，请联系分享者更新有效期', code: 'SHARE_EXPIRED' }); };
    router.get('/:token/access', publishAuth_js_1.requireShareOwner, function (req, res) {
        res.setHeader('Cache-Control', 'no-store');
        var error = checkKey(req);
        if (error)
            return res.status(401).json({ error: error });
        if (!owner(req.params.token, res.locals.shareOwner))
            return res.status(404).json({ error: '分享不存在或无权管理' });
        return res.json(publicPolicy(policy(getDb(), req.params.token)));
    });
    router.patch('/:token/access', publishAuth_js_1.requireShareOwner, function (req, res, next) { return __awaiter(_this, void 0, void 0, function () {
        var error, token_1, value_1, password_1, downloads_1, hashed_1, _a, db_1, error_1;
        var _b, _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    _e.trys.push([0, 4, , 5]);
                    res.setHeader('Cache-Control', 'no-store');
                    error = checkKey(req);
                    if (error)
                        return [2 /*return*/, res.status(401).json({ error: error })];
                    token_1 = req.params.token;
                    if (!owner(token_1, res.locals.shareOwner))
                        return [2 /*return*/, res.status(404).json({ error: '分享不存在或无权管理' })];
                    value_1 = (_b = req.body) === null || _b === void 0 ? void 0 : _b.expiresAt, password_1 = (_c = req.body) === null || _c === void 0 ? void 0 : _c.password, downloads_1 = (_d = req.body) === null || _d === void 0 ? void 0 : _d.allowDownloads;
                    if (downloads_1 !== undefined && typeof downloads_1 !== 'boolean')
                        return [2 /*return*/, res.status(400).json({ error: "下载权限无效" })];
                    if (value_1 !== undefined && value_1 !== null && (typeof value_1 !== 'string' || !Number.isFinite(Date.parse(value_1)) || Date.parse(value_1) <= Date.now() || Date.parse(value_1) > Date.now() + 366 * 86400000))
                        return [2 /*return*/, res.status(400).json({ error: '请选择未来 366 天内的过期时间，或设为永久有效' })];
                    if (password_1 !== undefined && password_1 !== null && (typeof password_1 !== 'string' || password_1.length < 6 || password_1.length > 128))
                        return [2 /*return*/, res.status(400).json({ error: '访问密码需为 6～128 个字符' })];
                    if (value_1 === undefined && password_1 === undefined && downloads_1 === undefined)
                        return [2 /*return*/, res.status(400).json({ error: '未提供访问设置' })];
                    if (!(typeof password_1 === 'string')) return [3 /*break*/, 2];
                    return [4 /*yield*/, hashPassword(password_1)];
                case 1:
                    _a = _e.sent();
                    return [3 /*break*/, 3];
                case 2:
                    _a = null;
                    _e.label = 3;
                case 3:
                    hashed_1 = _a;
                    if (!owner(token_1, res.locals.shareOwner))
                        return [2 /*return*/, res.status(404).json({ error: '分享不存在或无权管理' })];
                    db_1 = getDb();
                    policy(db_1, token_1);
                    db_1.transaction(function () {
                        db_1.prepare('INSERT OR IGNORE INTO share_access(token) VALUES(?)').run(token_1);
                        if (value_1 !== undefined)
                            db_1.prepare('UPDATE share_access SET expires_at=? WHERE token=?').run(value_1 === null ? null : new Date(value_1).toISOString(), token_1);
                        if (downloads_1 !== undefined)
                            db_1.prepare('UPDATE share_access SET allow_download=? WHERE token=?').run(downloads_1 ? 1 : 0, token_1);
                        if (password_1 !== undefined) {
                            db_1.prepare('UPDATE share_access SET password_hash=?,password_version=password_version+1 WHERE token=?').run(hashed_1, token_1);
                            db_1.prepare('DELETE FROM share_access_sessions WHERE token=?').run(token_1);
                        }
                    })();
                    return [2 /*return*/, res.json(publicPolicy(policy(db_1, token_1)))];
                case 4:
                    error_1 = _e.sent();
                    next(error_1);
                    return [3 /*break*/, 5];
                case 5: return [2 /*return*/];
            }
        });
    }); });
    // Bounded, expiring attempt buckets; never trust arbitrary forwarded IP headers.
    var attempts = new Map();
    var hashing = 0;
    function allow(key, limit) { var now = Date.now(); for (var _i = 0, attempts_1 = attempts; _i < attempts_1.length; _i++) {
        var _a = attempts_1[_i], k = _a[0], v = _a[1];
        if (v.until <= now)
            attempts.delete(k);
    } var entry = attempts.get(key); if (!entry) {
        if (attempts.size >= 10000)
            return false;
        entry = { count: 0, until: now + 10 * 60000 };
        attempts.set(key, entry);
    } return ++entry.count <= limit; }
    router.post('/:token/unlock', function (req, res, next) { return __awaiter(_this, void 0, void 0, function () {
        var token, db, p, password, latest, session, until, error_2;
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    res.setHeader('Cache-Control', 'no-store');
                    token = req.params.token;
                    if (!active(token))
                        return [2 /*return*/, res.status(404).json({ error: '分享不存在或已关闭' })];
                    db = getDb(), p = policy(db, token);
                    if (expired(p))
                        return [2 /*return*/, gone(res)];
                    if (!p.password_hash)
                        return [2 /*return*/, res.json({ ok: true })];
                    if (!allow("link:".concat(token), 200) || !allow("peer:".concat(token, ":").concat(req.ip), 20) || hashing >= 4) {
                        res.setHeader('Retry-After', '600');
                        return [2 /*return*/, res.status(429).json({ error: '尝试次数过多，请 10 分钟后再试', code: 'SHARE_RATE_LIMITED' })];
                    }
                    password = (_a = req.body) === null || _a === void 0 ? void 0 : _a.password;
                    if (typeof password !== 'string' || password.length > 128)
                        return [2 /*return*/, res.status(400).json({ error: '请输入访问密码' })];
                    hashing++;
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 3, 4, 5]);
                    return [4 /*yield*/, verify(password, p.password_hash)];
                case 2:
                    if (!(_b.sent()))
                        return [2 /*return*/, res.status(401).json({ error: '访问密码不正确', code: 'SHARE_PASSWORD_REQUIRED' })];
                    latest = policy(db, token);
                    if (!active(token))
                        return [2 /*return*/, res.status(404).json({ error: '分享不存在或已关闭' })];
                    if (expired(latest))
                        return [2 /*return*/, gone(res)];
                    if (latest.password_version !== p.password_version)
                        return [2 /*return*/, res.status(409).json({ error: '分享密码已更新，请重新输入' })];
                    session = (0, node_crypto_1.randomBytes)(32).toString('hex'), until = Math.min(Date.now() + 8 * 3600000, latest.expires_at ? Date.parse(latest.expires_at) : Infinity);
                    db.prepare('DELETE FROM share_access_sessions WHERE expires_at<=?').run(Date.now());
                    db.prepare('INSERT INTO share_access_sessions(session_hash,token,version,expires_at) VALUES(?,?,?,?)').run(digest(session), token, p.password_version, until);
                    res.cookie(cookieName(token), session, { httpOnly: true, sameSite: 'lax', secure: req.secure || /^https:\/\//i.test(process.env.PUBLIC_SHARE_BASE_URL || ''), path: "/api/share/".concat(encodeURIComponent(token)), maxAge: until - Date.now() });
                    return [2 /*return*/, res.json({ ok: true })];
                case 3:
                    error_2 = _b.sent();
                    next(error_2);
                    return [3 /*break*/, 5];
                case 4:
                    hashing--;
                    return [7 /*endfinally*/];
                case 5: return [2 /*return*/];
            }
        });
    }); });
    router.use('/:token', function (req, res, next) {
        if (req.method !== 'GET' && req.method !== 'HEAD')
            return next();
        var token = req.params.token, p = policy(getDb(), token);
        if (expired(p)) {
            res.setHeader('Cache-Control', 'no-store');
            return gone(res);
        }
        if (p.password_hash && !active(token)) {
            res.setHeader('Cache-Control', 'no-store');
            return res.status(404).json({ error: '分享不存在或已关闭' });
        }
        if (p.password_hash && !hasSession(getDb(), req, token, p)) {
            res.setHeader('Cache-Control', 'no-store');
            return res.status(401).json({ error: '请输入访问密码', code: 'SHARE_PASSWORD_REQUIRED' });
        }
        next();
    });
}

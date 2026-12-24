"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeInviteCode = normalizeInviteCode;
exports.seedInviteCodesFromEnv = seedInviteCodesFromEnv;
exports.isValidLoginInviteCode = isValidLoginInviteCode;
exports.recordLoginInviteCodeUse = recordLoginInviteCodeUse;
exports.upsertLoginInviteCode = upsertLoginInviteCode;
var db_js_1 = require("./db.js");
/** 规范化邀请码：去空格、统一大写 */
function normalizeInviteCode(raw) {
    return String(raw || "")
        .trim()
        .replace(/\s+/g, "")
        .toUpperCase();
}
/** 从环境变量 PM_DESIGN_INVITE_CODES=CODE1,CODE2 同步到库（已存在则跳过） */
function seedInviteCodesFromEnv() {
    var raw = String(process.env.PM_DESIGN_INVITE_CODES || "").trim();
    if (!raw)
        return;
    var db = (0, db_js_1.getDb)();
    var insert = db.prepare("INSERT OR IGNORE INTO login_invite_codes (code, note, created_at)\n     VALUES (?, 'env', ?)");
    var createdAt = (0, db_js_1.nowIso)();
    for (var _i = 0, _a = raw.split(/[,;\n]+/); _i < _a.length; _i++) {
        var part = _a[_i];
        var code = normalizeInviteCode(part);
        if (!code)
            continue;
        insert.run(code, createdAt);
    }
}
function loadInviteRow(code) {
    return (0, db_js_1.getDb)()
        .prepare("SELECT code,\n              expires_at as expiresAt,\n              revoked_at as revokedAt,\n              max_uses as maxUses,\n              use_count as useCount\n       FROM login_invite_codes\n       WHERE code = ?")
        .get(code);
}
function isInviteRowActive(row) {
    if (row.revokedAt)
        return false;
    if (row.expiresAt) {
        var t = Date.parse(row.expiresAt);
        if (!Number.isNaN(t) && t < Date.now())
            return false;
    }
    if (row.maxUses != null && row.useCount >= row.maxUses)
        return false;
    return true;
}
/** 邀请码是否可用于登录 */
function isValidLoginInviteCode(raw) {
    var code = normalizeInviteCode(raw);
    if (!code)
        return false;
    var row = loadInviteRow(code);
    return !!row && isInviteRowActive(row);
}
/** 登录成功后记一次使用（有次数上限时才需要） */
function recordLoginInviteCodeUse(raw) {
    var code = normalizeInviteCode(raw);
    if (!code)
        return;
    (0, db_js_1.getDb)()
        .prepare("UPDATE login_invite_codes\n       SET use_count = use_count + 1\n       WHERE code = ?")
        .run(code);
}
/** 写入/更新一条邀请码（供脚本或后续管理端使用） */
function upsertLoginInviteCode(raw, opts) {
    var _a, _b, _c;
    var code = normalizeInviteCode(raw);
    if (!code)
        throw new Error("邀请码不能为空");
    var db = (0, db_js_1.getDb)();
    var existing = loadInviteRow(code);
    if (existing) {
        db.prepare("UPDATE login_invite_codes\n       SET note = COALESCE(?, note),\n           max_uses = ?,\n           expires_at = ?,\n           revoked_at = NULL\n       WHERE code = ?").run((_a = opts === null || opts === void 0 ? void 0 : opts.note) !== null && _a !== void 0 ? _a : null, (opts === null || opts === void 0 ? void 0 : opts.maxUses) === undefined ? existing.maxUses : opts.maxUses, (opts === null || opts === void 0 ? void 0 : opts.expiresAt) === undefined ? existing.expiresAt : opts.expiresAt, code);
    }
    else {
        db.prepare("INSERT INTO login_invite_codes (code, note, max_uses, expires_at, created_at)\n       VALUES (?, ?, ?, ?, ?)").run(code, (opts === null || opts === void 0 ? void 0 : opts.note) || "", (_b = opts === null || opts === void 0 ? void 0 : opts.maxUses) !== null && _b !== void 0 ? _b : null, (_c = opts === null || opts === void 0 ? void 0 : opts.expiresAt) !== null && _c !== void 0 ? _c : null, (0, db_js_1.nowIso)());
    }
    return code;
}

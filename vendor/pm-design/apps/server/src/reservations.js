"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReservationError = exports.RESERVATION_SCENARIOS = void 0;
exports.migrateReservations = migrateReservations;
exports.createReservation = createReservation;
exports.verifyReservationInvite = verifyReservationInvite;
exports.listReservations = listReservations;
var bcryptjs_1 = require("bcryptjs");
var node_crypto_1 = require("node:crypto");
var nanoid_1 = require("nanoid");
exports.RESERVATION_SCENARIOS = ['AI 测评博主 / 行业 KOL', '企业 / 创业团队', '产品 / 设计 / 研发等行业从业者', '产品体验官 / AI 工具爱好者', '其他'];
var ReservationError = /** @class */ (function (_super) {
    __extends(ReservationError, _super);
    function ReservationError(status, message) {
        var _this = _super.call(this, message) || this;
        _this.status = status;
        return _this;
    }
    return ReservationError;
}(Error));
exports.ReservationError = ReservationError;
function migrateReservations(db) {
    var columns = db.prepare('PRAGMA table_info(users)').all();
    if (!columns.some(function (c) { return c.name === 'login_invite_code_hash'; }))
        db.exec('ALTER TABLE users ADD COLUMN login_invite_code_hash TEXT');
    db.exec("CREATE TABLE IF NOT EXISTS reservations (\n    id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL,\n    scenario TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id),\n    account_created INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL\n  ); CREATE INDEX IF NOT EXISTS reservations_created_at ON reservations(created_at DESC);");
}
function createReservation(db, input) {
    var body = (input && typeof input === 'object' ? input : {});
    var name = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    var phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    var scenario = typeof body.scenario === 'string' ? body.scenario : '';
    if (!name || name.length > 50)
        throw new ReservationError(400, '请填写称呼（不超过 50 字）');
    if (!/^1[3-9]\d{9}$/.test(phone))
        throw new ReservationError(400, '请输入正确的 11 位手机号');
    if (scenario && !exports.RESERVATION_SCENARIOS.includes(scenario))
        throw new ReservationError(400, '请选择您的身份 / 主要使用场景');
    return db.transaction(function () {
        if (db.prepare('SELECT id FROM reservations WHERE phone = ?').get(phone))
            throw new ReservationError(409, '您已参与预约');
        var existing = db.prepare('SELECT id FROM users WHERE username = ?').get(phone);
        var userId = (existing === null || existing === void 0 ? void 0 : existing.id) || (0, nanoid_1.nanoid)();
        var createdAt = new Date().toISOString();
        var inviteCode = phone.slice(-6);
        if (!existing) {
            db.prepare("INSERT INTO users (id, username, password_hash, display_name, created_at, account_role, edition, login_invite_code_hash)\n        VALUES (?, ?, ?, ?, ?, 'user', 'personal', ?)").run(userId, phone, bcryptjs_1.default.hashSync((0, node_crypto_1.randomBytes)(32).toString('hex'), 10), name, createdAt, bcryptjs_1.default.hashSync(inviteCode, 10));
        }
        db.prepare('INSERT INTO reservations (id, phone, display_name, scenario, user_id, account_created, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .run((0, nanoid_1.nanoid)(), phone, name, scenario, userId, existing ? 0 : 1, createdAt);
        return { message: '预约成功', username: phone, inviteCode: existing ? null : inviteCode, accountCreated: !existing };
    }).immediate();
}
function verifyReservationInvite(db, userId, code) {
    if (!/^\d{6}$/.test(code))
        return false;
    var row = db.prepare('SELECT login_invite_code_hash AS hash FROM users WHERE id = ?').get(userId);
    return !!(row === null || row === void 0 ? void 0 : row.hash) && bcryptjs_1.default.compareSync(code, row.hash);
}
function listReservations(db, search, requestedPage) {
    var page = Math.max(1, Math.min(1000000, Math.floor(requestedPage) || 1));
    var q = "%".concat(search.slice(0, 80).replace(/[\\%_]/g, '\\$&'), "%");
    var where = "WHERE r.phone LIKE ? ESCAPE '\\' OR r.display_name LIKE ? ESCAPE '\\'";
    var total = db.prepare("SELECT count(*) AS n FROM reservations r ".concat(where)).get(q, q).n;
    var items = db.prepare("SELECT r.id, r.phone, r.display_name AS displayName, r.scenario, r.created_at AS createdAt,\n    r.account_created AS accountCreated FROM reservations r ".concat(where, " ORDER BY r.created_at DESC, r.id DESC LIMIT 30 OFFSET ?")).all(q, q, (page - 1) * 30);
    return { items: items, total: total, page: page, pageSize: 30 };
}

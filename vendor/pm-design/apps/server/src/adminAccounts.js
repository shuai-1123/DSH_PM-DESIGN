"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAdminAccounts = listAdminAccounts;
function listAdminAccounts(db, search, requestedPage) {
    var page = Math.max(1, Math.min(1000000, Math.floor(requestedPage) || 1));
    var q = "%".concat(search.slice(0, 80).replace(/[\\%_]/g, '\\$&'), "%");
    var where = "WHERE u.username LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\'";
    var total = db.prepare("SELECT count(*) n FROM users u ".concat(where)).get(q, q).n;
    var items = db.prepare("SELECT u.id,u.username AS phone,u.display_name AS displayName,u.account_role AS accountRole,u.edition,u.created_at AS createdAt,\n    CASE WHEN r.id IS NOT NULL THEN '\u5B98\u7F51\u9884\u7EA6' ELSE '\u8D26\u53F7\u6CE8\u518C' END AS source\n    FROM users u LEFT JOIN reservations r ON r.user_id=u.id ".concat(where, "\n    ORDER BY u.created_at DESC,u.id DESC LIMIT 30 OFFSET ?")).all(q, q, (page - 1) * 30);
    return { items: items, total: total, page: page, pageSize: 30, syncedAt: new Date().toISOString() };
}

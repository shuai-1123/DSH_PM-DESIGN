"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.presenceRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
exports.presenceRouter = (0, express_1.Router)({ mergeParams: true });
exports.presenceRouter.use(auth_js_1.authMiddleware);
exports.presenceRouter.post("/heartbeat", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var _a;
    var currentView = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.currentView) || "");
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO presence (project_id, user_id, last_seen_at, current_view)\n         VALUES (?, ?, ?, ?)\n         ON CONFLICT(project_id, user_id)\n         DO UPDATE SET last_seen_at = excluded.last_seen_at, current_view = excluded.current_view")
        .run(req.params.projectId, req.user.id, t, currentView);
    res.json({ ok: true });
});
exports.presenceRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT u.id, u.username, u.display_name as displayName,\n                p.current_view as currentView, p.last_seen_at as lastSeenAt\n         FROM presence p\n         JOIN users u ON u.id = p.user_id\n         WHERE p.project_id = ?\n           AND p.last_seen_at >= ?\n         ORDER BY p.last_seen_at DESC")
        .all(req.params.projectId, since);
    res.json({ presence: rows });
});
/** SSE：定期推送在线成员 */
exports.presenceRouter.get("/stream", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var _a;
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    (_a = res.flushHeaders) === null || _a === void 0 ? void 0 : _a.call(res);
    var projectId = req.params.projectId;
    var push = function () {
        var since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
        var rows = (0, db_js_1.getDb)()
            .prepare("SELECT u.id, u.username, u.display_name as displayName,\n                  p.current_view as currentView, p.last_seen_at as lastSeenAt\n           FROM presence p\n           JOIN users u ON u.id = p.user_id\n           WHERE p.project_id = ?\n             AND p.last_seen_at >= ?\n           ORDER BY p.last_seen_at DESC")
            .all(projectId, since);
        res.write("data: ".concat(JSON.stringify({ presence: rows }), "\n\n"));
    };
    push();
    var timer = setInterval(push, 5000);
    req.on("close", function () { return clearInterval(timer); });
});

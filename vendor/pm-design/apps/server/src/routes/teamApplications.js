"use strict";
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminTeamApplicationsRouter = exports.teamApplicationsRouter = void 0;
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var dbBackup_js_1 = require("../dbBackup.js");
var statuses = ["new", "contacted", "completed", "closed"];
var sizes = ["2–5人", "6–20人", "21–50人", "51–100人", "100人以上"];
function field(body, key, label, max, required) {
    if (required === void 0) { required = true; }
    var value = body[key];
    if (typeof value !== "string" || (required && !value.trim()) || value.trim().length > max) {
        throw new Error("\u8BF7\u586B\u5199".concat(label, "\uFF08\u6700\u591A ").concat(max, " \u5B57\uFF09"));
    }
    return value.trim();
}
function mapRow(row) {
    return { id: row.id, organization: row.organization, contactName: row.contact_name,
        contact: row.contact, teamSize: row.team_size, requirements: row.requirements,
        status: row.status, adminNote: row.admin_note, username: row.username,
        displayName: row.display_name, createdAt: row.created_at, updatedAt: row.updated_at };
}
exports.teamApplicationsRouter = (0, express_1.Router)();
exports.teamApplicationsRouter.use(auth_js_1.authMiddleware);
exports.teamApplicationsRouter.post("/", function (req, res, next) {
    var values;
    try {
        var body = req.body || {};
        values = [field(body, "organization", "公司／团队名称", 100), field(body, "contactName", "联系人", 50),
            field(body, "contact", "联系方式", 150), field(body, "teamSize", "团队规模", 20),
            field(body, "requirements", "需求说明", 2000, false)];
        if (!sizes.includes(values[3]))
            throw new Error("请选择有效的团队规模");
    }
    catch (error) {
        return res.status(400).json({ error: error instanceof Error ? error.message : "申请信息无效" });
    }
    try {
        var db_1 = (0, db_js_1.getDb)(), time_1 = (0, db_js_1.nowIso)();
        var result = db_1.transaction(function () {
            var _a, _b;
            // 网络重试不会重复创建同一份申请。
            var existing = (_a = db_1.prepare("SELECT id FROM team_applications WHERE user_id=? AND organization=? AND contact_name=? AND contact=? AND team_size=? AND requirements=? AND status IN ('new','contacted') LIMIT 1")).get.apply(_a, __spreadArray([req.user.id], values, false));
            if (existing)
                return { id: existing.id, duplicate: true };
            var recent = db_1.prepare("SELECT count(*) AS n FROM team_applications WHERE user_id=? AND created_at>?").get(req.user.id, new Date(Date.now() - 3600000).toISOString());
            if (recent.n >= 5)
                return null;
            var id = (0, nanoid_1.nanoid)();
            (_b = db_1.prepare("INSERT INTO team_applications (id,user_id,organization,contact_name,contact,team_size,requirements,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)")).run.apply(_b, __spreadArray(__spreadArray([id, req.user.id], values, false), [time_1, time_1], false));
            return { id: id, duplicate: false };
        })();
        if (!result)
            return res.status(429).json({ error: "提交过于频繁，请稍后再试" });
        if (!result.duplicate)
            (0, dbBackup_js_1.backupDatabase)("team-application-create");
        res.status(result.duplicate ? 200 : 201).json(result);
    }
    catch (error) {
        next(error);
    }
});
exports.adminTeamApplicationsRouter = (0, express_1.Router)();
exports.adminTeamApplicationsRouter.use(auth_js_1.authMiddleware, auth_js_1.requireAccountAdmin);
exports.adminTeamApplicationsRouter.get("/", function (req, res) {
    var _a;
    res.set("Cache-Control", "no-store");
    var status = String(req.query.status || "");
    if (status && !statuses.includes(status))
        return res.status(400).json({ error: "处理状态无效" });
    var rows = (_a = (0, db_js_1.getDb)().prepare("SELECT a.*,u.username,u.display_name FROM team_applications a JOIN users u ON u.id=a.user_id ".concat(status ? "WHERE a.status=?" : "", " ORDER BY a.created_at DESC"))).all.apply(_a, (status ? [status] : []));
    res.json({ items: rows.map(mapRow) });
});
exports.adminTeamApplicationsRouter.put("/:id", function (req, res) {
    var _a, _b;
    var status = (_a = req.body) === null || _a === void 0 ? void 0 : _a.status, note = (_b = req.body) === null || _b === void 0 ? void 0 : _b.adminNote;
    if (!statuses.includes(status) || typeof note !== "string" || note.length > 2000)
        return res.status(400).json({ error: "处理状态或备注无效" });
    var result = (0, db_js_1.getDb)().prepare("UPDATE team_applications SET status=?,admin_note=?,updated_at=? WHERE id=?").run(status, note.trim(), (0, db_js_1.nowIso)(), req.params.id);
    if (!result.changes)
        return res.status(404).json({ error: "团队申请不存在" });
    (0, dbBackup_js_1.backupDatabase)("team-application-update");
    res.json({ ok: true });
});

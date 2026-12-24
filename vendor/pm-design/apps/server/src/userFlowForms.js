"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureTeamFlowForms = ensureTeamFlowForms;
exports.ensureUserFlowForms = ensureUserFlowForms;
exports.listUserFlowForms = listUserFlowForms;
exports.createUserFlowForm = createUserFlowForm;
exports.updateUserFlowForm = updateUserFlowForm;
exports.deleteUserFlowForm = deleteUserFlowForm;
exports.seedProjectFormsFromUser = seedProjectFormsFromUser;
exports.listFlowNodes = listFlowNodes;
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
var nodes_js_1 = require("./workflow/nodes.js");
var teams_js_1 = require("./teams.js");
/** 账号级默认「快速确认」表单（无项目时也能编辑） */
function defaultUserFormQuestions() {
    return [
        {
            id: "output",
            label: "我们在做什么？",
            type: "radio",
            required: true,
            defaultValue: "web_proto",
            options: [
                { label: "单页 Web 原型 / 落地页", value: "web_proto" },
                { label: "多屏 App 原型", value: "app_proto" },
                { label: "后台 / 仪表盘", value: "dashboard" },
                { label: "主要写 PRD", value: "prd_only" },
            ],
        },
        {
            id: "audience",
            label: "给谁用？",
            type: "text",
            placeholder: "例如：校园学生、B 端采购、内部评审",
            defaultValue: "",
        },
        {
            id: "brand",
            label: "品牌 / 视觉方向",
            type: "radio",
            defaultValue: "pick_direction",
            options: [
                { label: "你帮我选方向", value: "pick_direction" },
                { label: "我有品牌规范（稍后补充）", value: "brand_spec" },
                { label: "对齐某参考站 / 截图", value: "reference_match" },
            ],
        },
        {
            id: "scale",
            label: "大概规模？",
            type: "text",
            placeholder: "例如：4 个主屏幕、1 落地页 + 3 子页",
        },
        {
            id: "constraints",
            label: "重要约束",
            type: "textarea",
            placeholder: "必须有 / 不要有 / 平台 / 时限…",
        },
    ];
}
function rowToForm(row) {
    return {
        id: row.id,
        projectId: "",
        title: row.title,
        description: row.description,
        attachNodeId: row.attach_node_id,
        position: row.position,
        enabled: Boolean(row.enabled),
        sortOrder: row.sort_order,
        questions: JSON.parse(row.questions_json || "[]"),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}
/** 每团队至少有一份默认表单模版 */
function ensureTeamFlowForms(teamId, actorUserId) {
    if (!teamId)
        return;
    var db = (0, db_js_1.getDb)();
    var count = db
        .prepare("SELECT COUNT(*) as c FROM user_flow_forms WHERE team_id = ?")
        .get(teamId);
    if (count.c > 0)
        return;
    var t = (0, db_js_1.nowIso)();
    db.prepare("INSERT INTO user_flow_forms\n      (id, created_by, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at, team_id)\n     VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?)").run((0, nanoid_1.nanoid)(), actorUserId, "快速确认 · 30 秒", "快速确认：预填可直接提交，也可改完再继续。", "discovery", "before", JSON.stringify(defaultUserFormQuestions()), t, t, teamId);
}
/** 兼容：按用户当前活跃团队初始化 */
function ensureUserFlowForms(userId) {
    if (!userId)
        return;
    ensureTeamFlowForms((0, teams_js_1.getActiveTeamId)(userId), userId);
}
function listUserFlowForms(userId) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    ensureTeamFlowForms(tid, userId);
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM user_flow_forms WHERE team_id = ?\n       ORDER BY sort_order ASC, created_at ASC")
        .all(tid);
    return rows.map(rowToForm);
}
function createUserFlowForm(userId, input) {
    var _a;
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    ensureTeamFlowForms(tid, userId);
    var title = String(input.title || "").trim();
    if (!title)
        throw new Error("请填写表单标题");
    if (!(0, nodes_js_1.getFlowNode)(input.attachNodeId)) {
        throw new Error("挂载节点无效");
    }
    if (input.position !== "before" && input.position !== "after") {
        throw new Error("position 必须是 before 或 after");
    }
    if (!Array.isArray(input.questions) || input.questions.length === 0) {
        throw new Error("至少添加一个问题");
    }
    if (input.questions.length > 8) {
        throw new Error("单表最多 8 个问题");
    }
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO user_flow_forms\n        (id, created_by, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at, team_id)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, userId, title, String(input.description || "").trim(), input.attachNodeId, input.position, input.enabled === false ? 0 : 1, Number((_a = input.sortOrder) !== null && _a !== void 0 ? _a : 0), JSON.stringify(input.questions), t, t, tid);
    return listUserFlowForms(userId).find(function (f) { return f.id === id; });
}
function updateUserFlowForm(userId, formId, input) {
    var _a, _b, _c, _d;
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var existing = listUserFlowForms(userId).find(function (f) { return f.id === formId; });
    if (!existing)
        throw new Error("表单不存在");
    if (input.attachNodeId && !(0, nodes_js_1.getFlowNode)(input.attachNodeId)) {
        throw new Error("挂载节点无效");
    }
    if (input.position &&
        input.position !== "before" &&
        input.position !== "after") {
        throw new Error("position 必须是 before 或 after");
    }
    if (input.questions) {
        if (!Array.isArray(input.questions) || input.questions.length === 0) {
            throw new Error("至少添加一个问题");
        }
        if (input.questions.length > 8) {
            throw new Error("单表最多 8 个问题");
        }
    }
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("UPDATE user_flow_forms SET\n         title = COALESCE(?, title),\n         description = COALESCE(?, description),\n         attach_node_id = COALESCE(?, attach_node_id),\n         position = COALESCE(?, position),\n         enabled = COALESCE(?, enabled),\n         sort_order = COALESCE(?, sort_order),\n         questions_json = COALESCE(?, questions_json),\n         updated_at = ?\n       WHERE id = ? AND team_id = ?")
        .run((_b = (_a = input.title) === null || _a === void 0 ? void 0 : _a.trim()) !== null && _b !== void 0 ? _b : null, input.description != null ? String(input.description).trim() : null, (_c = input.attachNodeId) !== null && _c !== void 0 ? _c : null, (_d = input.position) !== null && _d !== void 0 ? _d : null, input.enabled == null ? null : input.enabled ? 1 : 0, input.sortOrder == null ? null : Number(input.sortOrder), input.questions ? JSON.stringify(input.questions) : null, t, formId, tid);
    return listUserFlowForms(userId).find(function (f) { return f.id === formId; });
}
function deleteUserFlowForm(userId, formId) {
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    var r = (0, db_js_1.getDb)()
        .prepare("DELETE FROM user_flow_forms WHERE id = ? AND team_id = ?")
        .run(formId, tid);
    if (r.changes === 0)
        throw new Error("表单不存在");
}
/** 新建项目时：从当前团队模版复制 */
function seedProjectFormsFromUser(projectId, userId) {
    var db = (0, db_js_1.getDb)();
    var existing = db
        .prepare("SELECT COUNT(*) as c FROM flow_forms WHERE project_id = ?")
        .get(projectId);
    if (existing.c > 0)
        return;
    var tid = (0, teams_js_1.getActiveTeamId)(userId);
    ensureTeamFlowForms(tid, userId);
    var templates = listUserFlowForms(userId);
    var t = (0, db_js_1.nowIso)();
    for (var _i = 0, templates_1 = templates; _i < templates_1.length; _i++) {
        var form = templates_1[_i];
        db.prepare("INSERT INTO flow_forms\n        (id, project_id, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run((0, nanoid_1.nanoid)(), projectId, form.title, form.description, form.attachNodeId, form.position, form.enabled ? 1 : 0, form.sortOrder, JSON.stringify(form.questions), t, t);
    }
}
function listFlowNodes() {
    return nodes_js_1.FLOW_NODES;
}

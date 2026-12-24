"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.flowRouter = void 0;
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var db_js_1 = require("../db.js");
var nodes_js_1 = require("../workflow/nodes.js");
var formTypes_js_1 = require("../workflow/formTypes.js");
var seed_js_1 = require("../workflow/seed.js");
exports.flowRouter = (0, express_1.Router)({ mergeParams: true });
exports.flowRouter.use(auth_js_1.authMiddleware);
function rowToForm(row) {
    return {
        id: row.id,
        projectId: row.project_id,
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
function listForms(projectId) {
    (0, seed_js_1.seedDefaultFlowForms)(projectId);
    var rows = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM flow_forms WHERE project_id = ?\n       ORDER BY sort_order ASC, created_at ASC")
        .all(projectId);
    return rows.map(rowToForm);
}
exports.flowRouter.get("/nodes", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (_req, res) {
    res.json({ nodes: nodes_js_1.FLOW_NODES });
});
exports.flowRouter.get("/forms", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    res.json({ forms: listForms(req.params.projectId) });
});
exports.flowRouter.post("/forms", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    var title = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.title) || "").trim();
    var description = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.description) || "").trim();
    var attachNodeId = String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.attachNodeId) || "");
    var position = String(((_d = req.body) === null || _d === void 0 ? void 0 : _d.position) || "before");
    var questions = (((_e = req.body) === null || _e === void 0 ? void 0 : _e.questions) || []);
    var enabled = ((_f = req.body) === null || _f === void 0 ? void 0 : _f.enabled) !== false;
    var sortOrder = Number((_h = (_g = req.body) === null || _g === void 0 ? void 0 : _g.sortOrder) !== null && _h !== void 0 ? _h : 0);
    if (!title)
        return res.status(400).json({ error: "请填写表单标题" });
    if (!(0, nodes_js_1.getFlowNode)(attachNodeId)) {
        return res.status(400).json({ error: "挂载节点无效" });
    }
    if (position !== "before" && position !== "after") {
        return res.status(400).json({ error: "position 必须是 before 或 after" });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: "至少添加一个问题" });
    }
    if (questions.length > 8) {
        return res.status(400).json({ error: "单表最多 8 个问题" });
    }
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO flow_forms\n        (id, project_id, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, req.params.projectId, title, description, attachNodeId, position, enabled ? 1 : 0, sortOrder, JSON.stringify(questions), t, t);
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "创建流程表单", title);
    var form = listForms(req.params.projectId).find(function (f) { return f.id === id; });
    res.status(201).json({ form: form });
});
exports.flowRouter.put("/forms/:formId", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM flow_forms WHERE id = ? AND project_id = ?")
        .get(req.params.formId, req.params.projectId);
    if (!row)
        return res.status(404).json({ error: "表单不存在" });
    var title = String((_b = (_a = req.body) === null || _a === void 0 ? void 0 : _a.title) !== null && _b !== void 0 ? _b : row.title).trim();
    var description = String((_d = (_c = req.body) === null || _c === void 0 ? void 0 : _c.description) !== null && _d !== void 0 ? _d : row.description);
    var attachNodeId = String((_f = (_e = req.body) === null || _e === void 0 ? void 0 : _e.attachNodeId) !== null && _f !== void 0 ? _f : row.attach_node_id);
    var position = String((_h = (_g = req.body) === null || _g === void 0 ? void 0 : _g.position) !== null && _h !== void 0 ? _h : row.position);
    var questions = ((_k = (_j = req.body) === null || _j === void 0 ? void 0 : _j.questions) !== null && _k !== void 0 ? _k : JSON.parse(row.questions_json));
    var enabled = ((_l = req.body) === null || _l === void 0 ? void 0 : _l.enabled) === undefined ? Boolean(row.enabled) : Boolean(req.body.enabled);
    var sortOrder = Number((_o = (_m = req.body) === null || _m === void 0 ? void 0 : _m.sortOrder) !== null && _o !== void 0 ? _o : row.sort_order);
    if (!title)
        return res.status(400).json({ error: "请填写表单标题" });
    if (!(0, nodes_js_1.getFlowNode)(attachNodeId)) {
        return res.status(400).json({ error: "挂载节点无效" });
    }
    if (position !== "before" && position !== "after") {
        return res.status(400).json({ error: "position 无效" });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: "至少添加一个问题" });
    }
    var t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)()
        .prepare("UPDATE flow_forms SET\n          title = ?, description = ?, attach_node_id = ?, position = ?,\n          enabled = ?, sort_order = ?, questions_json = ?, updated_at = ?\n         WHERE id = ? AND project_id = ?")
        .run(title, description, attachNodeId, position, enabled ? 1 : 0, sortOrder, JSON.stringify(questions), t, req.params.formId, req.params.projectId);
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "更新流程表单", title);
    var form = listForms(req.params.projectId).find(function (f) { return f.id === req.params.formId; });
    res.json({ form: form });
});
exports.flowRouter.delete("/forms/:formId", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var result = (0, db_js_1.getDb)()
        .prepare("DELETE FROM flow_forms WHERE id = ? AND project_id = ?")
        .run(req.params.formId, req.params.projectId);
    if (result.changes === 0)
        return res.status(404).json({ error: "表单不存在" });
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "删除流程表单", req.params.formId);
    res.json({ ok: true });
});
function parseAnswers(json) {
    try {
        return JSON.parse(json || "{}");
    }
    catch (_a) {
        return {};
    }
}
function runToDto(row, forms) {
    var answersByForm = parseAnswers(row.answers_json);
    var nodeIndex = nodes_js_1.FLOW_NODES.findIndex(function (n) { return n.id === row.current_node_id; });
    var node = nodes_js_1.FLOW_NODES[Math.max(0, nodeIndex)] || nodes_js_1.FLOW_NODES[0];
    var phase = row.current_phase === "after" ? "after" : "before";
    var pendingForms = forms.filter(function (f) {
        return f.enabled &&
            f.attachNodeId === node.id &&
            f.position === phase &&
            !answersByForm[f.id];
    });
    var answersText = forms
        .filter(function (f) { return answersByForm[f.id]; })
        .map(function (f) {
        return (0, formTypes_js_1.formatFormAnswers)(f.id, f.title, f.questions, answersByForm[f.id]);
    })
        .join("\n\n");
    return {
        run: {
            id: row.id,
            projectId: row.project_id,
            status: row.status,
            currentNodeId: node.id,
            currentPhase: phase,
            brief: row.brief,
            agent: row.agent,
            answersByForm: answersByForm,
            answersText: answersText,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        },
        node: node,
        pendingForms: pendingForms,
        nodes: nodes_js_1.FLOW_NODES,
    };
}
function advanceRun(row, forms) {
    var nodeIndex = nodes_js_1.FLOW_NODES.findIndex(function (n) { return n.id === row.current_node_id; });
    if (nodeIndex < 0)
        nodeIndex = 0;
    var phase = row.current_phase === "after" ? "after" : "before";
    var answersByForm = parseAnswers(row.answers_json);
    var hasPending = function (nIdx, p) {
        return forms.some(function (f) {
            return f.enabled &&
                f.attachNodeId === nodes_js_1.FLOW_NODES[nIdx].id &&
                f.position === p &&
                !answersByForm[f.id];
        });
    };
    // 当前相位若仍有未答表单，不前进
    if (hasPending(nodeIndex, phase))
        return row;
    if (phase === "before") {
        // 执行节点动作由前端触发；服务端只推进相位
        phase = "after";
        if (hasPending(nodeIndex, "after")) {
            return __assign(__assign({}, row), { current_phase: "after" });
        }
        // after 也无表单 → 下一节点 before
        nodeIndex += 1;
        phase = "before";
    }
    else {
        nodeIndex += 1;
        phase = "before";
    }
    if (nodeIndex >= nodes_js_1.FLOW_NODES.length) {
        return __assign(__assign({}, row), { status: "completed", current_node_id: nodes_js_1.FLOW_NODES[nodes_js_1.FLOW_NODES.length - 1].id, current_phase: "after" });
    }
    // 跳过没有挂表单且动作为 none 的纯空节点？不跳过——前端仍展示节点并点「继续」
    return __assign(__assign({}, row), { current_node_id: nodes_js_1.FLOW_NODES[nodeIndex].id, current_phase: phase });
}
exports.flowRouter.get("/run/active", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var forms = listForms(req.params.projectId);
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM flow_runs\n         WHERE project_id = ? AND status = 'active'\n         ORDER BY created_at DESC LIMIT 1")
        .get(req.params.projectId);
    if (!row)
        return res.json({ run: null, nodes: nodes_js_1.FLOW_NODES, forms: forms });
    res.json(__assign(__assign({}, runToDto(row, forms)), { forms: forms }));
});
exports.flowRouter.post("/run", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b;
    var brief = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.brief) || "").trim();
    var agent = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.agent) || "demo");
    if (!brief)
        return res.status(400).json({ error: "请先填写 Brief" });
    if (!["hermes", "codex", "cursor", "harness", "openclaw", "demo"].includes(agent)) {
        return res.status(400).json({ error: "不支持的 Agent" });
    }
    // 结束旧 run
    (0, db_js_1.getDb)()
        .prepare("UPDATE flow_runs SET status = 'aborted', updated_at = ?\n       WHERE project_id = ? AND status = 'active'")
        .run((0, db_js_1.nowIso)(), req.params.projectId);
    var forms = listForms(req.params.projectId);
    var id = (0, nanoid_1.nanoid)();
    var t = (0, db_js_1.nowIso)();
    var row = {
        id: id,
        project_id: req.params.projectId,
        status: "active",
        current_node_id: "brief",
        current_phase: "before",
        brief: brief,
        agent: agent,
        answers_json: "{}",
        created_by: req.user.id,
        created_at: t,
        updated_at: t,
    };
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO flow_runs\n        (id, project_id, status, current_node_id, current_phase, brief, agent, answers_json, created_by, created_at, updated_at)\n       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(row.id, row.project_id, row.status, row.current_node_id, row.current_phase, row.brief, row.agent, row.answers_json, row.created_by, row.created_at, row.updated_at);
    // brief 节点 before 若无表单，自动推进到可填位置
    row = autoSkipEmpty(row, forms);
    persistRun(row);
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "开始流程运行", brief.slice(0, 40));
    res.status(201).json(runToDto(row, forms));
});
/**
 * 自动跳过「当前相位无待填表单」的空步。
 * 停在：有待填表单，或节点 before 且需要执行 action（生成 PRD/原型等）。
 */
function autoSkipEmpty(row, forms) {
    var guard = 0;
    var cur = __assign({}, row);
    while (guard++ < 40 && cur.status === "active") {
        var dto = runToDto(cur, forms);
        if (dto.pendingForms.length > 0)
            return cur;
        // 需要前端执行 AI / 打版本提示：停在 before
        if (dto.node.action !== "none" && dto.run.currentPhase === "before") {
            return cur;
        }
        var next = advanceRun(cur, forms);
        if (next.status === "completed" ||
            (next.current_node_id === cur.current_node_id &&
                next.current_phase === cur.current_phase)) {
            return __assign(__assign({}, next), { updated_at: (0, db_js_1.nowIso)() });
        }
        cur = __assign(__assign({}, next), { updated_at: (0, db_js_1.nowIso)() });
    }
    return cur;
}
function persistRun(row) {
    (0, db_js_1.getDb)()
        .prepare("UPDATE flow_runs SET\n        status = ?, current_node_id = ?, current_phase = ?,\n        brief = ?, agent = ?, answers_json = ?, updated_at = ?\n       WHERE id = ?")
        .run(row.status, row.current_node_id, row.current_phase, row.brief, row.agent, row.answers_json, row.updated_at || (0, db_js_1.nowIso)(), row.id);
}
exports.flowRouter.post("/run/:runId/answer", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c;
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM flow_runs WHERE id = ? AND project_id = ?")
        .get(req.params.runId, req.params.projectId);
    if (!row || row.status !== "active") {
        return res.status(404).json({ error: "没有进行中的流程" });
    }
    var formId = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.formId) || "");
    var answers = (((_b = req.body) === null || _b === void 0 ? void 0 : _b.answers) || {});
    var skipped = Boolean((_c = req.body) === null || _c === void 0 ? void 0 : _c.skipped);
    var forms = listForms(req.params.projectId);
    var form = forms.find(function (f) { return f.id === formId; });
    if (!form)
        return res.status(404).json({ error: "表单不存在" });
    if (!skipped) {
        for (var _i = 0, _d = form.questions; _i < _d.length; _i++) {
            var q = _d[_i];
            if (!q.required)
                continue;
            var v = answers[q.id];
            var empty = v === undefined ||
                v === "" ||
                (Array.isArray(v) && v.length === 0);
            if (empty) {
                return res.status(400).json({ error: "\u8BF7\u586B\u5199\uFF1A".concat(q.label) });
            }
        }
    }
    var answersByForm = parseAnswers(row.answers_json);
    answersByForm[formId] = skipped ? {} : answers;
    var next = __assign(__assign({}, row), { answers_json: JSON.stringify(answersByForm), updated_at: (0, db_js_1.nowIso)() });
    // 若当前相位所有表单已答完，推进
    var dto = runToDto(next, forms);
    if (dto.pendingForms.length === 0) {
        // 停在节点 before 且有动作时，先不跳过动作——由 continue/action-done 推进
        if (!(dto.node.action !== "none" && dto.run.currentPhase === "before")) {
            next = autoSkipEmpty(__assign(__assign({}, advanceRun(next, forms)), { updated_at: (0, db_js_1.nowIso)() }), forms);
        }
    }
    persistRun(next);
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, skipped ? "跳过流程表单" : "提交流程表单", form.title);
    res.json(runToDto(next, forms));
});
/** 节点动作完成后调用（如 AI 生成结束），进入 after / 下一节点 */
exports.flowRouter.post("/run/:runId/action-done", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM flow_runs WHERE id = ? AND project_id = ?")
        .get(req.params.runId, req.params.projectId);
    if (!row || row.status !== "active") {
        return res.status(404).json({ error: "没有进行中的流程" });
    }
    var forms = listForms(req.params.projectId);
    var next = __assign(__assign({}, row), { current_phase: "after", updated_at: (0, db_js_1.nowIso)() });
    next = autoSkipEmpty(next, forms);
    // after 无表单则继续推进
    if (runToDto(next, forms).pendingForms.length === 0) {
        next = autoSkipEmpty(__assign(__assign({}, advanceRun(next, forms)), { updated_at: (0, db_js_1.nowIso)() }), forms);
    }
    persistRun(next);
    res.json(runToDto(next, forms));
});
/** 无动作节点点「继续」 */
exports.flowRouter.post("/run/:runId/continue", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT * FROM flow_runs WHERE id = ? AND project_id = ?")
        .get(req.params.runId, req.params.projectId);
    if (!row || row.status !== "active") {
        return res.status(404).json({ error: "没有进行中的流程" });
    }
    var forms = listForms(req.params.projectId);
    var dto = runToDto(row, forms);
    if (dto.pendingForms.length > 0) {
        return res.status(400).json({ error: "请先完成当前表单" });
    }
    var next = advanceRun(row, forms);
    next = __assign(__assign({}, next), { updated_at: (0, db_js_1.nowIso)() });
    next = autoSkipEmpty(next, forms);
    persistRun(next);
    res.json(runToDto(next, forms));
});
exports.flowRouter.post("/run/:runId/abort", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    (0, db_js_1.getDb)()
        .prepare("UPDATE flow_runs SET status = 'aborted', updated_at = ? WHERE id = ? AND project_id = ?")
        .run((0, db_js_1.nowIso)(), req.params.runId, req.params.projectId);
    res.json({ ok: true });
});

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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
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
exports.attachmentsRouter = exports.knowledgeRouter = void 0;
var knowledgeResearch_js_1 = require("../knowledgeResearch.js");
var knowledgeResearchDb_js_1 = require("../knowledgeResearchDb.js");
var knowledgeResearchFolder_js_1 = require("../knowledgeResearchFolder.js");
var knowledgeQueryFocus_js_1 = require("../knowledgeQueryFocus.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var knowledge_js_1 = require("../knowledge.js");
var knowledgeRoot_js_1 = require("../knowledgeRoot.js");
var wikiNavRetrieve_js_1 = require("../wikiNavRetrieve.js");
var attachments_js_1 = require("../attachments.js");
var detect_js_1 = require("../agents/detect.js");
var runner_js_1 = require("../agents/runner.js");
var settings_js_1 = require("../agents/settings.js");
exports.knowledgeRouter = (0, express_1.Router)({ mergeParams: true });
exports.knowledgeRouter.use(auth_js_1.authMiddleware);
exports.knowledgeRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var grouped = String(req.query.grouped || "") === "1";
    var userId = req.user.id;
    if (grouped) {
        res.json((0, knowledge_js_1.getKnowledgeGrouped)(req.params.projectId, userId));
        return;
    }
    res.json({ docs: (0, knowledge_js_1.listKnowledgeDocs)(req.params.projectId, userId) });
});
exports.knowledgeRouter.get("/docs/:docId", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var doc = (0, knowledge_js_1.getKnowledgeDocContent)(req.params.projectId, req.params.docId, req.user.id);
    if (!doc)
        return res.status(404).json({ error: "文档不存在" });
    res.json({ doc: doc });
});
exports.knowledgeRouter.get("/search", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var q = String(req.query.q || "").trim();
    if (!q)
        return res.status(400).json({ error: "请输入检索关键词" });
    var hits = (0, knowledge_js_1.searchKnowledge)(req.params.projectId, q, 10, req.user.id);
    res.json({ hits: hits, query: q });
});
/** 当前用户在本项目绑定的知识库文件夹路径 */
exports.knowledgeRouter.get("/root", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var userId = req.user.id;
    var stored = (0, knowledgeRoot_js_1.getStoredKnowledgeRootRaw)(req.params.projectId, userId);
    var rootPath = (0, knowledgeRoot_js_1.getKnowledgeRootPath)(req.params.projectId, userId);
    res.json({
        rootPath: rootPath || stored,
        ok: Boolean(rootPath),
        canPickNative: process.platform === "darwin",
    });
});
exports.knowledgeRouter.put("/root", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b;
    try {
        var pathInput = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.path) || ((_b = req.body) === null || _b === void 0 ? void 0 : _b.rootPath) || "").trim();
        if (!pathInput) {
            return res.status(400).json({ error: "请填写文件夹路径" });
        }
        var rootPath = (0, knowledgeRoot_js_1.setKnowledgeRootPath)(req.params.projectId, req.user.id, pathInput).rootPath;
        res.json({ ok: true, rootPath: rootPath });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "保存失败",
        });
    }
});
exports.knowledgeRouter.delete("/root", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    (0, knowledgeRoot_js_1.clearKnowledgeRootPath)(req.params.projectId, req.user.id);
    res.json({ ok: true });
});
/** macOS：弹出系统文件夹选择框 */
exports.knowledgeRouter.post("/root/pick", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var picked, rootPath;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, (0, knowledgeRoot_js_1.pickKnowledgeFolderNative)()];
            case 1:
                picked = _a.sent();
                if (!picked) {
                    return [2 /*return*/, res.status(400).json({
                            error: process.platform === "darwin"
                                ? "未选择文件夹或已取消"
                                : "当前系统请手动填写文件夹路径",
                            canPickNative: process.platform === "darwin",
                        })];
                }
                try {
                    rootPath = (0, knowledgeRoot_js_1.setKnowledgeRootPath)(req.params.projectId, req.user.id, picked).rootPath;
                    res.json({ ok: true, picked: picked, rootPath: rootPath });
                }
                catch (err) {
                    res.status(400).json({
                        error: err instanceof Error ? err.message : "路径无效",
                        picked: picked,
                        normalized: (0, knowledgeRoot_js_1.normalizeKnowledgeRootPath)(picked),
                    });
                }
                return [2 /*return*/];
        }
    });
}); });
/** 用已连接 Agent 查询知识库，SSE 流式返回结果（供「一键引用」） */
exports.knowledgeRouter.post("/ask", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var query, controller, heartbeat, abort, cleanup, onClose, userId, projectId, folderRoot, storedRaw, folderMode, corpus, settings, requested, agents, agent, info, hermes, codex, cursor, folderHits, _a, evidence, prompt, send, nav, navMsg, focus_1, seedTerms, researched, _b, _c, _d, event_1, text, e_1_1, err_1;
    var _e, e_1, _f, _g;
    var _h, _j, _k;
    return __generator(this, function (_l) {
        switch (_l.label) {
            case 0:
                query = String(((_h = req.body) === null || _h === void 0 ? void 0 : _h.query) || "").trim();
                if (!query)
                    return [2 /*return*/, res.status(400).json({ error: "请输入要检索的内容" })];
                controller = new AbortController();
                abort = function () { return controller.abort(); };
                cleanup = function () {
                    if (heartbeat)
                        clearInterval(heartbeat);
                    req.off("aborted", abort);
                    res.off("close", onClose);
                };
                onClose = function () { abort(); cleanup(); };
                req.once("aborted", abort);
                res.once("close", onClose);
                res.once("finish", cleanup);
                userId = req.user.id;
                projectId = req.params.projectId;
                folderRoot = (0, knowledgeRoot_js_1.getKnowledgeRootPath)(projectId, userId);
                storedRaw = (0, knowledgeRoot_js_1.getStoredKnowledgeRootRaw)(projectId, userId);
                folderMode = Boolean(folderRoot);
                if (storedRaw && !folderRoot) {
                    return [2 /*return*/, res.status(400).json({
                            error: "\u77E5\u8BC6\u5E93\u6587\u4EF6\u5939\u4E0D\u53EF\u7528\uFF1A".concat(storedRaw, "\u3002\u8BF7\u5728\u77E5\u8BC6\u5E93\u9875\u91CD\u65B0\u9009\u62E9\u6216\u4FEE\u6B63\u8DEF\u5F84\u3002"),
                        })];
                }
                corpus = null;
                if (!folderMode) {
                    corpus = (0, knowledge_js_1.getKnowledgeCorpusForQuery)(projectId, query, 48000, userId);
                    if (!corpus.docCount) {
                        return [2 /*return*/, res.status(400).json({
                                error: "请先在「知识库」页选择本机文件夹，或导入文档后再检索",
                            })];
                    }
                }
                settings = (0, settings_js_1.loadAgentSettings)();
                requested = String(((_j = req.body) === null || _j === void 0 ? void 0 : _j.agent) || settings.defaultAgent || "hermes");
                return [4 /*yield*/, (0, detect_js_1.detectAgents)()];
            case 1:
                agents = _l.sent();
                if (controller.signal.aborted)
                    return [2 /*return*/];
                agent = "demo";
                if (requested === "hermes" ||
                    requested === "codex" ||
                    requested === "cursor") {
                    info = agents.find(function (a) { return a.id === requested; });
                    if ((info === null || info === void 0 ? void 0 : info.available) &&
                        !((requested === "codex" || requested === "cursor") &&
                            info.authOk === false)) {
                        agent = requested;
                    }
                }
                if (agent === "demo") {
                    hermes = agents.find(function (a) { return a.id === "hermes"; });
                    codex = agents.find(function (a) { return a.id === "codex"; });
                    cursor = agents.find(function (a) { return a.id === "cursor"; });
                    if (hermes === null || hermes === void 0 ? void 0 : hermes.available)
                        agent = "hermes";
                    else if ((codex === null || codex === void 0 ? void 0 : codex.available) && codex.authOk !== false)
                        agent = "codex";
                    else if ((cursor === null || cursor === void 0 ? void 0 : cursor.available) && cursor.authOk !== false)
                        agent = "cursor";
                }
                if (agent === "demo") {
                    return [2 /*return*/, res.status(400).json({ error: "本机无可用的AI智能体，无法检索知识库" })];
                }
                if (!folderMode) return [3 /*break*/, 3];
                return [4 /*yield*/, (0, knowledgeRoot_js_1.searchKnowledgeFolderRoot)(folderRoot, query, 8, 4000, controller.signal)];
            case 2:
                _a = _l.sent();
                return [3 /*break*/, 4];
            case 3:
                _a = [];
                _l.label = 4;
            case 4:
                folderHits = _a;
                if (controller.signal.aborted)
                    return [2 /*return*/];
                evidence = folderMode
                    ? folderHits.map(function (hit) { return "### ".concat(hit.title, "\n\u6765\u6E90\uFF1A").concat(hit.relativePath, "\n").concat(hit.excerpt); }).join("\n\n")
                    : corpus.text;
                prompt = (0, knowledge_js_1.buildKnowledgeAskPrompt)(query, evidence);
                res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
                res.setHeader("Cache-Control", "no-cache, no-transform");
                res.setHeader("Connection", "keep-alive");
                (_k = res.flushHeaders) === null || _k === void 0 ? void 0 : _k.call(res);
                heartbeat = setInterval(function () { if (!res.destroyed && !res.writableEnded)
                    res.write(": keepalive\n\n"); }, 15000);
                heartbeat.unref();
                send = function (payload) {
                    if (controller.signal.aborted || res.destroyed || res.writableEnded)
                        return;
                    res.write("data: ".concat(JSON.stringify(payload), "\n\n"));
                };
                nav = corpus === null || corpus === void 0 ? void 0 : corpus.nav;
                navMsg = nav
                    ? "\u57DF ".concat(nav.domains.join("/") || "?", " \u00B7 ").concat((0, wikiNavRetrieve_js_1.intentLabel)(nav.intent)) +
                        (nav.matchedTopics.length
                            ? " \u00B7 \u8986\u76D6\u300C".concat(nav.matchedTopics.slice(0, 2).join("、"), "\u300D")
                            : "")
                    : "";
                send({
                    type: "status",
                    message: folderMode
                        ? "\u5DF2\u8BFB\u53D6 ".concat(folderHits.length, " \u4EFD\u76F8\u5173\u6587\u4EF6\uFF0C\u6B63\u5728\u6574\u7406\u7ED3\u8BBA\u4E0E\u5F71\u54CD\u8303\u56F4\u2026")
                        : "\u6B63\u5728\u7528 ".concat(agent, " \u6309 Wiki \u5BFC\u822A\u68C0\u7D22") +
                            "\uFF08\u5171 ".concat(corpus.docCount, " \u7BC7\uFF0C\u9009\u7528 ").concat(corpus.hitCount, " \u7BC7") +
                            (corpus.deepened ? "\uFF0C\u4E0B\u6C89 ".concat(corpus.deepened) : "") +
                            (navMsg ? "\uFF1B".concat(navMsg) : "") +
                            "\uFF09\u2026",
                    agent: agent,
                    mode: folderMode ? "folder" : "imported",
                    rootPath: folderRoot,
                    docCount: corpus === null || corpus === void 0 ? void 0 : corpus.docCount,
                    hitCount: folderMode ? folderHits.length : corpus === null || corpus === void 0 ? void 0 : corpus.hitCount,
                    deepened: corpus === null || corpus === void 0 ? void 0 : corpus.deepened,
                    nav: nav,
                });
                _l.label = 5;
            case 5:
                _l.trys.push([5, 19, , 20]);
                focus_1 = (0, knowledgeQueryFocus_js_1.knowledgeQueryFocus)(query);
                seedTerms = __spreadArray(__spreadArray([], (focus_1.domain ? [focus_1.domain] : []), true), focus_1.entities, true).slice(0, 4);
                return [4 /*yield*/, (0, knowledgeResearch_js_1.researchKnowledge)({ query: query, seedTerms: seedTerms.length ? seedTerms : [query], signal: controller.signal,
                        tools: folderMode ? (0, knowledgeResearchFolder_js_1.folderResearchTools)(folderRoot, controller.signal) : (0, knowledgeResearchDb_js_1.databaseResearchTools)(projectId, userId),
                        status: function (message) { return send({ type: 'status', message: message, agent: agent, mode: folderMode ? 'folder' : 'imported' }); },
                        plan: function (prompt) { return __awaiter(void 0, void 0, void 0, function () { var text, _a, _b, _c, event_2, e_2_1; var _d, e_2, _e, _f; return __generator(this, function (_g) {
                            switch (_g.label) {
                                case 0:
                                    text = '';
                                    _g.label = 1;
                                case 1:
                                    _g.trys.push([1, 6, 7, 12]);
                                    _a = true, _b = __asyncValues((0, runner_js_1.runGeneration)({ agent: agent, kind: 'prd', prompt: prompt, brief: query, streamOnly: true, signal: controller.signal }));
                                    _g.label = 2;
                                case 2: return [4 /*yield*/, _b.next()];
                                case 3:
                                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 5];
                                    _f = _c.value;
                                    _a = false;
                                    event_2 = _f;
                                    if (event_2.type === 'delta')
                                        text += event_2.text;
                                    else if (event_2.type === 'artifact' && !text)
                                        text = event_2.content;
                                    else if (event_2.type === 'error')
                                        throw Error(event_2.message);
                                    _g.label = 4;
                                case 4:
                                    _a = true;
                                    return [3 /*break*/, 2];
                                case 5: return [3 /*break*/, 12];
                                case 6:
                                    e_2_1 = _g.sent();
                                    e_2 = { error: e_2_1 };
                                    return [3 /*break*/, 12];
                                case 7:
                                    _g.trys.push([7, , 10, 11]);
                                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 9];
                                    return [4 /*yield*/, _e.call(_b)];
                                case 8:
                                    _g.sent();
                                    _g.label = 9;
                                case 9: return [3 /*break*/, 11];
                                case 10:
                                    if (e_2) throw e_2.error;
                                    return [7 /*endfinally*/];
                                case 11: return [7 /*endfinally*/];
                                case 12: return [2 /*return*/, text];
                            }
                        }); }); },
                    })];
            case 6:
                researched = _l.sent();
                evidence = researched.evidence || evidence;
                prompt = (0, knowledge_js_1.buildKnowledgeAskPrompt)(query, evidence);
                if (!!evidence.trim()) return [3 /*break*/, 7];
                send({ type: "delta", text: "## 结论\n未找到与该问题匹配的知识片段，请缩短关键词后重试。\n\n## 业务逻辑\n现有知识片段未提供相关依据。\n\n## 代码逻辑\n现有知识片段未提供代码实现依据。\n\n## 影响范围\n暂无依据可确认涉及范围。\n\n## 引用原文\n暂无引用原文。" });
                send({ type: "end", agent: agent });
                return [3 /*break*/, 18];
            case 7:
                _l.trys.push([7, 12, 13, 18]);
                _b = true, _c = __asyncValues((0, runner_js_1.runGeneration)({
                    agent: agent,
                    kind: "prd",
                    prompt: prompt,
                    brief: query,
                    streamOnly: true,
                    signal: controller.signal,
                    // Evidence is embedded; answering does not require terminal access.
                }));
                _l.label = 8;
            case 8: return [4 /*yield*/, _c.next()];
            case 9:
                if (!(_d = _l.sent(), _e = _d.done, !_e)) return [3 /*break*/, 11];
                _g = _d.value;
                _b = false;
                event_1 = _g;
                if (controller.signal.aborted)
                    return [3 /*break*/, 11];
                if (event_1.type === "delta") {
                    text = /[📚🔎📖💻┊]/.test(event_1.text)
                        ? (0, runner_js_1.stripHermesToolChrome)(event_1.text)
                        : event_1.text;
                    if (text)
                        send({ type: "delta", text: text });
                }
                else if (event_1.type === "error") {
                    send({ type: "error", message: event_1.message });
                }
                else if (event_1.type === "end") {
                    send({ type: "end", agent: event_1.mode });
                }
                _l.label = 10;
            case 10:
                _b = true;
                return [3 /*break*/, 8];
            case 11: return [3 /*break*/, 18];
            case 12:
                e_1_1 = _l.sent();
                e_1 = { error: e_1_1 };
                return [3 /*break*/, 18];
            case 13:
                _l.trys.push([13, , 16, 17]);
                if (!(!_b && !_e && (_f = _c.return))) return [3 /*break*/, 15];
                return [4 /*yield*/, _f.call(_c)];
            case 14:
                _l.sent();
                _l.label = 15;
            case 15: return [3 /*break*/, 17];
            case 16:
                if (e_1) throw e_1.error;
                return [7 /*endfinally*/];
            case 17: return [7 /*endfinally*/];
            case 18: return [3 /*break*/, 20];
            case 19:
                err_1 = _l.sent();
                send({
                    type: "error",
                    message: err_1 instanceof Error ? err_1.message : String(err_1),
                });
                send({ type: "end", agent: agent });
                return [3 /*break*/, 20];
            case 20:
                cleanup();
                if (!res.destroyed && !res.writableEnded)
                    res.end();
                return [2 /*return*/];
        }
    });
}); });
exports.knowledgeRouter.post("/import", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e;
    try {
        var filename = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.filename) || "").trim();
        var content = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.content) || "");
        var title = ((_c = req.body) === null || _c === void 0 ? void 0 : _c.title) ? String(req.body.title) : undefined;
        if (!filename)
            return res.status(400).json({ error: "请提供文件名" });
        var kind = ((_d = req.body) === null || _d === void 0 ? void 0 : _d.kind) ? String(req.body.kind) : undefined;
        var moduleName = ((_e = req.body) === null || _e === void 0 ? void 0 : _e.moduleName)
            ? String(req.body.moduleName)
            : undefined;
        var doc = (0, knowledge_js_1.importKnowledgeText)({
            projectId: req.params.projectId,
            userId: req.user.id,
            filename: filename,
            content: content,
            title: title,
            kind: kind,
            moduleName: moduleName,
        });
        res.status(201).json({ doc: doc });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "导入失败",
        });
    }
});
/** 标准化导入开发仓库文件夹（同名文件夹覆盖）；?stream=1 时 SSE 回报进度 */
exports.knowledgeRouter.post("/import-bundle", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e;
    var folderName = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.folderName) || "").trim();
    var files = Array.isArray((_b = req.body) === null || _b === void 0 ? void 0 : _b.files) ? req.body.files : [];
    var mode = ((_c = req.body) === null || _c === void 0 ? void 0 : _c.mode) === "append" ? "append" : "replace";
    var wantStream = String(req.query.stream || "") === "1" || Boolean((_d = req.body) === null || _d === void 0 ? void 0 : _d.stream);
    var normalized = files
        .map(function (f) {
        var _a;
        return ({
            relativePath: String((f === null || f === void 0 ? void 0 : f.relativePath) || "").trim(),
            content: String((_a = f === null || f === void 0 ? void 0 : f.content) !== null && _a !== void 0 ? _a : ""),
        });
    })
        .filter(function (f) { return f.relativePath; });
    if (wantStream) {
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        (_e = res.flushHeaders) === null || _e === void 0 ? void 0 : _e.call(res);
        var send_1 = function (payload) {
            res.write("data: ".concat(JSON.stringify(payload), "\n\n"));
        };
        try {
            send_1({
                type: "status",
                message: "\u5DF2\u6536\u5230 ".concat(normalized.length, " \u4E2A\u6587\u4EF6\uFF0C\u5F00\u59CB\u5BFC\u5165\u2026"),
                current: 0,
                total: normalized.length,
            });
            var result = (0, knowledge_js_1.importDevBundle)({
                projectId: req.params.projectId,
                userId: req.user.id,
                folderName: folderName,
                files: normalized,
                mode: mode,
                onProgress: function (info) {
                    send_1({
                        type: "progress",
                        phase: info.phase,
                        message: info.message,
                        current: info.current,
                        total: info.total,
                    });
                },
            });
            send_1(__assign({ type: "done" }, result));
        }
        catch (err) {
            send_1({
                type: "error",
                message: err instanceof Error ? err.message : "导入失败",
            });
        }
        res.end();
        return;
    }
    try {
        var result = (0, knowledge_js_1.importDevBundle)({
            projectId: req.params.projectId,
            userId: req.user.id,
            folderName: folderName,
            files: normalized,
            mode: mode,
        });
        res.status(201).json(__assign({ ok: true }, result));
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "导入失败",
        });
    }
});
exports.knowledgeRouter.delete("/:docId", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var ok = (0, knowledge_js_1.deleteKnowledgeDoc)(req.params.projectId, req.params.docId, req.user.id);
    if (!ok)
        return res.status(404).json({ error: "文档不存在" });
    res.json({ ok: true });
});
exports.attachmentsRouter = (0, express_1.Router)({ mergeParams: true });
exports.attachmentsRouter.use(auth_js_1.authMiddleware);
/** 列出需求附件（kind=file） */
exports.attachmentsRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var kind = String(req.query.kind || "file").trim();
    if (kind !== "file") {
        return res.status(400).json({ error: "目前仅支持 kind=file" });
    }
    var rows = (0, attachments_js_1.listProjectFileAttachments)(req.params.projectId);
    res.json({
        attachments: rows.map(function (a) { return ({
            id: a.id,
            filename: a.filename,
            mime: a.mime,
            size: a.size,
            createdAt: a.createdAt,
            kind: a.kind || "file",
        }); }),
    });
});
exports.attachmentsRouter.post("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a, _b, _c, _d, _e, _f;
    try {
        var filename = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.filename) || "").trim();
        var content = String((_c = (_b = req.body) === null || _b === void 0 ? void 0 : _b.content) !== null && _c !== void 0 ? _c : "");
        var mime_1 = ((_d = req.body) === null || _d === void 0 ? void 0 : _d.mime) ? String(req.body.mime) : undefined;
        var binaryBase64 = Boolean((_e = req.body) === null || _e === void 0 ? void 0 : _e.binaryBase64);
        var kind = String(((_f = req.body) === null || _f === void 0 ? void 0 : _f.kind) || "").trim() === "file" ? "file" : "media";
        if (!filename)
            return res.status(400).json({ error: "请提供文件名" });
        if (!content && content !== "") {
            return res.status(400).json({ error: "文件内容为空" });
        }
        var attachment = (0, attachments_js_1.saveAttachment)({
            projectId: req.params.projectId,
            userId: req.user.id,
            filename: filename,
            mime: mime_1,
            content: content,
            binaryBase64: binaryBase64,
            kind: kind,
        });
        res.status(201).json({
            attachment: {
                id: attachment.id,
                filename: attachment.filename,
                mime: attachment.mime,
                size: attachment.size,
                createdAt: attachment.createdAt,
                kind: attachment.kind || kind,
                hasText: Boolean(attachment.extractedText.trim()),
            },
        });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "上传失败",
        });
    }
});
exports.attachmentsRouter.delete("/:attachmentId", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var ok = (0, attachments_js_1.deleteAttachment)(req.params.projectId, req.params.attachmentId);
    if (!ok)
        return res.status(404).json({ error: "附件不存在" });
    res.json({ ok: true });
});
/** 预览 / Markdown 图片：img 标签用 ?token= 带登录态；?download=1 强制下载 */
exports.attachmentsRouter.get("/:attachmentId/file", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    var file = (0, attachments_js_1.readAttachmentFile)(req.params.projectId, req.params.attachmentId);
    if (!file)
        return res.status(404).json({ error: "附件不存在" });
    var asDownload = String(req.query.download || "") === "1";
    res.setHeader("Content-Type", file.mime);
    res.setHeader("Content-Disposition", "".concat(asDownload ? "attachment" : "inline", "; filename*=UTF-8''").concat(encodeURIComponent(file.filename)));
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.send(file.bytes);
});

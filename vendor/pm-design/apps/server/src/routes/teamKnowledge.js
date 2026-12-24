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
Object.defineProperty(exports, "__esModule", { value: true });
exports.teamKnowledgeRouter = void 0;
/**
 * 团队级知识库 API（按当前活跃团队隔离，不强制绑定需求项目）。
 * 旧路径 /api/projects/:id/knowledge 仍可用，内部同样按团队过滤。
 */
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var knowledge_js_1 = require("../knowledge.js");
var knowledgeRoot_js_1 = require("../knowledgeRoot.js");
var teams_js_1 = require("../teams.js");
exports.teamKnowledgeRouter = (0, express_1.Router)();
exports.teamKnowledgeRouter.use(auth_js_1.authMiddleware);
function requireActiveTeamMember(req, res, next) {
    try {
        var teamId = (0, teams_js_1.getActiveTeamId)(req.user.id);
        if (!(0, teams_js_1.getTeamRole)(teamId, req.user.id)) {
            res.status(403).json({ error: "你不在当前团队中" });
            return;
        }
        req.activeTeamId = teamId;
        next();
    }
    catch (e) {
        res.status(400).json({
            error: e instanceof Error ? e.message : "无法确定当前团队",
        });
    }
}
exports.teamKnowledgeRouter.use(requireActiveTeamMember);
function teamIdOf(req) {
    return req.activeTeamId || (0, teams_js_1.getActiveTeamId)(req.user.id);
}
exports.teamKnowledgeRouter.get("/", function (req, res) {
    var teamId = teamIdOf(req);
    var grouped = String(req.query.grouped || "") === "1";
    if (grouped) {
        res.json((0, knowledge_js_1.getKnowledgeGroupedByTeam)(teamId, req.user.id));
        return;
    }
    res.json({ docs: (0, knowledge_js_1.listKnowledgeDocsByTeam)(teamId), teamId: teamId });
});
exports.teamKnowledgeRouter.get("/docs/:docId", function (req, res) {
    var doc = (0, knowledge_js_1.getKnowledgeDocContentByTeam)(teamIdOf(req), req.params.docId);
    if (!doc)
        return res.status(404).json({ error: "文档不存在" });
    res.json({ doc: doc });
});
exports.teamKnowledgeRouter.get("/search", function (req, res) {
    var q = String(req.query.q || "").trim();
    if (!q)
        return res.status(400).json({ error: "请输入检索关键词" });
    var teamId = teamIdOf(req);
    var anchor = (0, knowledge_js_1.ensureTeamKnowledgeAnchor)(teamId, req.user.id);
    var hits = (0, knowledge_js_1.searchKnowledge)(anchor, q, 10, req.user.id);
    res.json({ hits: hits, query: q, teamId: teamId });
});
exports.teamKnowledgeRouter.get("/root", function (req, res) {
    var teamId = teamIdOf(req);
    var stored = (0, knowledgeRoot_js_1.getStoredTeamKnowledgeRootRaw)(teamId, req.user.id);
    var ok = (0, knowledgeRoot_js_1.isKnowledgeRootAvailable)(stored);
    res.json({
        rootPath: stored,
        ok: ok,
        canPickNative: process.platform === "darwin",
        teamId: teamId,
    });
});
exports.teamKnowledgeRouter.put("/root", function (req, res) {
    var _a, _b;
    try {
        var pathInput = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.path) || ((_b = req.body) === null || _b === void 0 ? void 0 : _b.rootPath) || "").trim();
        if (!pathInput) {
            return res.status(400).json({ error: "请填写文件夹路径" });
        }
        var rootPath = (0, knowledgeRoot_js_1.setTeamKnowledgeRootPath)(teamIdOf(req), req.user.id, pathInput).rootPath;
        res.json({ ok: true, rootPath: rootPath });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "保存失败",
        });
    }
});
exports.teamKnowledgeRouter.delete("/root", function (req, res) {
    (0, knowledgeRoot_js_1.clearTeamKnowledgeRootPath)(teamIdOf(req), req.user.id);
    res.json({ ok: true });
});
exports.teamKnowledgeRouter.post("/root/pick", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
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
                    rootPath = (0, knowledgeRoot_js_1.setTeamKnowledgeRootPath)(teamIdOf(req), req.user.id, picked).rootPath;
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
exports.teamKnowledgeRouter.post("/import", function (req, res) {
    var _a, _b, _c, _d, _e;
    try {
        var teamId = teamIdOf(req);
        var projectId = (0, knowledge_js_1.ensureTeamKnowledgeAnchor)(teamId, req.user.id);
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
            projectId: projectId,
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
exports.teamKnowledgeRouter.post("/import-bundle", function (req, res) {
    var _a, _b, _c;
    try {
        var teamId = teamIdOf(req);
        var projectId = (0, knowledge_js_1.ensureTeamKnowledgeAnchor)(teamId, req.user.id);
        var folderName = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.folderName) || "").trim();
        var files = Array.isArray((_b = req.body) === null || _b === void 0 ? void 0 : _b.files) ? req.body.files : [];
        var mode = ((_c = req.body) === null || _c === void 0 ? void 0 : _c.mode) === "append" ? "append" : "replace";
        var normalized = files
            .map(function (f) {
            var _a;
            return ({
                relativePath: String((f === null || f === void 0 ? void 0 : f.relativePath) || "").trim(),
                content: String((_a = f === null || f === void 0 ? void 0 : f.content) !== null && _a !== void 0 ? _a : ""),
            });
        })
            .filter(function (f) { return f.relativePath; });
        var result = (0, knowledge_js_1.importDevBundle)({
            projectId: projectId,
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
exports.teamKnowledgeRouter.delete("/:docId", function (req, res) {
    var ok = (0, knowledge_js_1.deleteKnowledgeDocByTeam)(teamIdOf(req), req.params.docId);
    if (!ok)
        return res.status(404).json({ error: "文档不存在" });
    res.json({ ok: true });
});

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
exports.styleTemplatesRouter = void 0;
var styleModules_js_1 = require("../../../shared/styleModules.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var styleTemplates_js_1 = require("../styleTemplates.js");
var styleTokenSchema_js_1 = require("../styleTokenSchema.js");
var styleAnalysis_js_1 = require("../styleAnalysis.js");
var stylePreviewJobs_js_1 = require("../stylePreviewJobs.js");
var stylePreview_js_1 = require("../stylePreview.js");
exports.styleTemplatesRouter = (0, express_1.Router)();
exports.styleTemplatesRouter.use(auth_js_1.authMiddleware);
var analyzingUsers = new Set();
exports.styleTemplatesRouter.post("/analyze", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var userId, controller, abort, analysis, err_1;
    var _a, _b, _c, _d;
    return __generator(this, function (_e) {
        switch (_e.label) {
            case 0:
                userId = req.user.id;
                try {
                    if (((_a = req.body) === null || _a === void 0 ? void 0 : _a.component) !== 'auto')
                        (0, styleTokenSchema_js_1.styleComponent)((_b = req.body) === null || _b === void 0 ? void 0 : _b.component);
                    (0, styleAnalysis_js_1.validateStyleScreenshot)((_c = req.body) === null || _c === void 0 ? void 0 : _c.imageDataUrl, (_d = req.body) === null || _d === void 0 ? void 0 : _d.platform);
                }
                catch (err) {
                    return [2 /*return*/, res.status(400).json({ error: err instanceof Error ? err.message : "截图无效" })];
                }
                if (analyzingUsers.has(userId))
                    return [2 /*return*/, res.status(429).json({ error: "已有截图正在解析，请稍后再试" })];
                analyzingUsers.add(userId);
                controller = new AbortController();
                abort = function () { if (!res.writableEnded)
                    controller.abort(); };
                res.on("close", abort);
                _e.label = 1;
            case 1:
                _e.trys.push([1, 3, 4, 5]);
                return [4 /*yield*/, (0, styleAnalysis_js_1.analyzeStyleScreenshot)(req.body.imageDataUrl, req.body.platform, controller.signal, req.body.component, typeof req.body.agent === 'string' ? req.body.agent : undefined)];
            case 2:
                analysis = _e.sent();
                if (!controller.signal.aborted)
                    res.json({ analysis: analysis });
                return [3 /*break*/, 5];
            case 3:
                err_1 = _e.sent();
                if (!controller.signal.aborted)
                    res.status(502).json({ error: err_1 instanceof Error ? err_1.message : "截图解析失败，请重试" });
                return [3 /*break*/, 5];
            case 4:
                res.off("close", abort);
                analyzingUsers.delete(userId);
                return [7 /*endfinally*/];
            case 5: return [2 /*return*/];
        }
    });
}); });
var previewJobs = new stylePreviewJobs_js_1.StylePreviewJobs();
exports.styleTemplatesRouter.post("/preview", function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var userId, controller, abort, preview, err_2;
    var _a, _b;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                try {
                    (0, styleTokenSchema_js_1.styleComponent)((_a = req.body) === null || _a === void 0 ? void 0 : _a.component);
                }
                catch (_d) {
                    return [2 /*return*/, res.status(400).json({ error: "请选择有效组件" })];
                }
                userId = req.user.id;
                if (((_b = req.body) === null || _b === void 0 ? void 0 : _b.replaceExisting) === true)
                    previewJobs.cancel(userId);
                if (previewJobs.has(userId))
                    return [2 /*return*/, res.status(429).json({ error: "上一次预览任务仍在运行，可结束旧任务后重试。" })];
                controller = new AbortController();
                abort = function () { if (!res.writableEnded)
                    controller.abort(); };
                res.on("close", abort);
                _c.label = 1;
            case 1:
                _c.trys.push([1, 3, 4, 5]);
                return [4 /*yield*/, previewJobs.run(userId, function (signal) { return (0, stylePreview_js_1.generateStylePreview)(req.body || {}, signal); }, controller.signal)];
            case 2:
                preview = _c.sent();
                if (!controller.signal.aborted)
                    res.json(preview);
                return [3 /*break*/, 5];
            case 3:
                err_2 = _c.sent();
                if (!controller.signal.aborted)
                    res.status(502).json({ error: err_2 instanceof Error ? err_2.message : "生成预览失败，请重试" });
                return [3 /*break*/, 5];
            case 4:
                res.off("close", abort);
                return [7 /*endfinally*/];
            case 5: return [2 /*return*/];
        }
    });
}); });
/** 字段枚举：前端表单可直接用 */
exports.styleTemplatesRouter.get("/schema", function (_req, res) {
    res.json({ sections: styleTokenSchema_js_1.STYLE_SECTIONS, mappingVersion: styleModules_js_1.STYLE_MAPPING_VERSION, modules: styleModules_js_1.STYLE_MODULES });
});
exports.styleTemplatesRouter.get("/", function (req, res) {
    var templates = (0, styleTemplates_js_1.listStyleTemplates)(req.user.id);
    res.json({ templates: templates });
});
exports.styleTemplatesRouter.get("/:templateId", function (req, res) {
    var template = (0, styleTemplates_js_1.getStyleTemplate)(req.user.id, req.params.templateId);
    if (!template)
        return res.status(404).json({ error: "样式模版不存在" });
    res.json({ template: template });
});
exports.styleTemplatesRouter.post("/", function (req, res) {
    var _a, _b, _c, _d, _e;
    try {
        var template = (0, styleTemplates_js_1.createStyleTemplate)(req.user.id, {
            name: String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) || ""),
            summary: ((_b = req.body) === null || _b === void 0 ? void 0 : _b.summary) != null ? String(req.body.summary) : "",
            suitedFor: ((_c = req.body) === null || _c === void 0 ? void 0 : _c.suitedFor) != null ? String(req.body.suitedFor) : "",
            tokens: (_d = req.body) === null || _d === void 0 ? void 0 : _d.tokens,
            extraCode: ((_e = req.body) === null || _e === void 0 ? void 0 : _e.extraCode) != null ? String(req.body.extraCode) : "",
        });
        res.status(201).json({ template: template });
    }
    catch (err) {
        res.status(400).json({
            error: err instanceof Error ? err.message : "创建失败",
        });
    }
});
exports.styleTemplatesRouter.put("/:templateId", function (req, res) {
    var _a, _b, _c, _d, _e;
    try {
        var template = (0, styleTemplates_js_1.updateStyleTemplate)(req.user.id, req.params.templateId, {
            name: ((_a = req.body) === null || _a === void 0 ? void 0 : _a.name) != null ? String(req.body.name) : undefined,
            summary: ((_b = req.body) === null || _b === void 0 ? void 0 : _b.summary) != null ? String(req.body.summary) : undefined,
            suitedFor: ((_c = req.body) === null || _c === void 0 ? void 0 : _c.suitedFor) != null ? String(req.body.suitedFor) : undefined,
            tokens: (_d = req.body) === null || _d === void 0 ? void 0 : _d.tokens,
            extraCode: ((_e = req.body) === null || _e === void 0 ? void 0 : _e.extraCode) != null ? String(req.body.extraCode) : undefined,
        });
        res.json({ template: template });
    }
    catch (err) {
        var msg = err instanceof Error ? err.message : "更新失败";
        var status_1 = msg.includes("不存在") ? 404 : 400;
        res.status(status_1).json({ error: msg });
    }
});
exports.styleTemplatesRouter.delete("/:templateId", function (req, res) {
    var ok = (0, styleTemplates_js_1.deleteStyleTemplate)(req.user.id, req.params.templateId);
    if (!ok)
        return res.status(404).json({ error: "样式模版不存在" });
    res.json({ ok: true });
});

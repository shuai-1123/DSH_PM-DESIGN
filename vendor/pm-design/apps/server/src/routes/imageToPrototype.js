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
exports.imageToPrototypeRouter = void 0;
var db_js_1 = require("../db.js");
var generationTimingStore_js_1 = require("../generationTimingStore.js");
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var agentLogicSteps_js_1 = require("../agentLogicSteps.js");
var imageToPrototype_js_1 = require("../imageToPrototype.js");
exports.imageToPrototypeRouter = (0, express_1.Router)({ mergeParams: true });
exports.imageToPrototypeRouter.use(auth_js_1.authMiddleware);
/** 图片 + 需求描述 → 系统组件 blocks + 可选 freeHtml（SSE：logic / progress / result / error） */
exports.imageToPrototypeRouter.post("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var brief, imageDataUrl, imageName, scopeTitle, agent, wantStream, controller, result, err_1, send, plan, logic, result, err_2;
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    return __generator(this, function (_k) {
        switch (_k.label) {
            case 0:
                brief = String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.brief) || "").trim();
                imageDataUrl = String(((_b = req.body) === null || _b === void 0 ? void 0 : _b.imageDataUrl) || "").trim();
                imageName = String(((_c = req.body) === null || _c === void 0 ? void 0 : _c.imageName) || "").trim();
                scopeTitle = String(((_d = req.body) === null || _d === void 0 ? void 0 : _d.scopeTitle) || "").trim() || "当前页";
                agent = String(((_e = req.body) === null || _e === void 0 ? void 0 : _e.agent) || "demo");
                wantStream = String(((_f = req.query) === null || _f === void 0 ? void 0 : _f.stream) || "") === "1" ||
                    String(req.headers.accept || "").includes("text/event-stream");
                if (!brief) {
                    return [2 /*return*/, res.status(400).json({ error: "请填写需求描述" })];
                }
                if (!imageDataUrl.startsWith("data:image/")) {
                    return [2 /*return*/, res.status(400).json({ error: "请上传界面截图" })];
                }
                if (!["hermes", "codex", "cursor", "openclaw", "demo"].includes(agent)) {
                    return [2 /*return*/, res.status(400).json({ error: "不支持的 Agent" })];
                }
                controller = new AbortController();
                res.once('close', function () { if (!res.writableEnded)
                    controller.abort(new DOMException('客户端已取消或断开连接', 'AbortError')); });
                if (!!wantStream) return [3 /*break*/, 4];
                _k.label = 1;
            case 1:
                _k.trys.push([1, 3, , 4]);
                return [4 /*yield*/, (0, imageToPrototype_js_1.runImageToPrototype)({
                        agent: agent,
                        brief: brief,
                        scopeTitle: scopeTitle,
                        imageDataUrl: imageDataUrl,
                        imageName: imageName,
                        signal: controller.signal,
                        cacheScope: { owner: req.user.id, projectId: req.params.projectId, revision: Number.isInteger((_g = req.body) === null || _g === void 0 ? void 0 : _g.baseRevision) ? req.body.baseRevision : null },
                    })];
            case 2:
                result = _k.sent();
                if (!result.blocks.length && !result.freeHtml.trim()) {
                    return [2 /*return*/, res.status(502).json({ error: "未识别到可用组件，请重试" })];
                }
                return [2 /*return*/, res.json({
                        blocks: result.blocks,
                        freeHtml: result.freeHtml,
                        brief: brief,
                    })];
            case 3:
                err_1 = _k.sent();
                return [2 /*return*/, res.status(500).json({
                        error: err_1 instanceof Error ? err_1.message : String(err_1),
                    })];
            case 4:
                res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
                res.setHeader("Cache-Control", "no-cache, no-transform");
                res.setHeader("Connection", "keep-alive");
                (_h = res.flushHeaders) === null || _h === void 0 ? void 0 : _h.call(res);
                send = function (payload) {
                    if (controller.signal.aborted || res.writableEnded)
                        return;
                    res.write("data: ".concat(JSON.stringify(payload), "\n\n"));
                };
                plan = (0, agentLogicSteps_js_1.buildImageToPrototypeLogicPlan)();
                logic = (0, agentLogicSteps_js_1.createLogicTracker)(send, plan.steps, { title: plan.title, profile: "image:".concat(agent), timingStore: new generationTimingStore_js_1.GenerationTimingStore((0, db_js_1.getDb)()) });
                _k.label = 5;
            case 5:
                _k.trys.push([5, 7, , 8]);
                send({
                    type: "progress",
                    percent: 3,
                    message: "已开始转换（优先系统组件）…",
                    step: "start",
                });
                return [4 /*yield*/, (0, imageToPrototype_js_1.runImageToPrototype)({
                        agent: agent,
                        brief: brief,
                        scopeTitle: scopeTitle,
                        imageDataUrl: imageDataUrl,
                        imageName: imageName,
                        signal: controller.signal,
                        cacheScope: { owner: req.user.id, projectId: req.params.projectId, revision: Number.isInteger((_j = req.body) === null || _j === void 0 ? void 0 : _j.baseRevision) ? req.body.baseRevision : null },
                        logic: logic,
                        onProgress: function (p) {
                            return send({
                                type: "progress",
                                percent: Math.max(p.percent, (0, agentLogicSteps_js_1.percentFromLogicSteps)(logic.steps)),
                                message: p.message,
                                step: p.step,
                            });
                        },
                    })];
            case 6:
                result = _k.sent();
                if (!result.blocks.length && !result.freeHtml.trim()) {
                    logic.failRunning("未识别到可用组件");
                    send({ type: "error", message: "未识别到可用组件，请重试" });
                    res.end();
                    return [2 /*return*/];
                }
                logic.skip("write", "识别完成，等待客户端保存确认，尚未保存");
                send({
                    type: "progress",
                    percent: 95,
                    message: "识别完成，等待客户端校验并保存（尚未保存）",
                    step: "write",
                });
                send({
                    type: "result",
                    blocks: result.blocks,
                    freeHtml: result.freeHtml,
                    brief: brief,
                });
                return [3 /*break*/, 8];
            case 7:
                err_2 = _k.sent();
                logic.failRunning(err_2 instanceof Error ? err_2.message : String(err_2));
                send({
                    type: "error",
                    message: err_2 instanceof Error ? err_2.message : String(err_2),
                });
                return [3 /*break*/, 8];
            case 8:
                res.end();
                return [2 /*return*/];
        }
    });
}); });

"use strict";
/**
 * 对话意图由 AI 判断；显式 UI 命令直接执行；分类失败转入对话澄清，不猜测修改需求。
 */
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildChatIntentClassifyPrompt = buildChatIntentClassifyPrompt;
exports.parseChatIntentFromAiText = parseChatIntentFromAiText;
exports.resolveChatIntentWithAi = resolveChatIntentWithAi;
var runner_js_1 = require("./agents/runner.js");
var chatTurnPolicy_js_1 = require("./chatTurnPolicy.js");
function buildChatIntentClassifyPrompt(input) {
    var scopes = (input.scopeTitles || [])
        .map(function (t) { return String(t || "").trim(); })
        .filter(Boolean)
        .slice(0, 40);
    return [
        "你是产品设计对话的意图分类器。只判断用户这一句要走哪条路径。",
        "禁止解释、禁止提问、禁止输出表单或 HTML。只输出一行 JSON。",
        "",
        "可选 intent：",
        '- "new_work"：要新做 / 新输出需求分析、PRD 或原型页面（如「输出委托申请单页面」「直接设计页面」「做一个XX系统」「只要画原型」）。即使话说得短，只要是在要页面/产品稿，也算 new_work。',
        '- "modify"：要改已有产品（改字段、样式、布局、加减功能、纠正已生成内容）。通常项目里已有页面或文档。',
        '- "other"：闲聊寒暄、纯问答解释、与做稿无关（如「在吗」「PRD 里验收写了什么」）。',
        "",
        "规则：",
        "- 项目几乎空白，用户要页面/原型/PRD/需求分析 → new_work。",
        "- 项目已有影响范围或原型，用户要改现有内容 → modify。",
        "- 用户说「新的页面原型 / 再做一个XX页」且项目已有产物 → 优先 modify（在现有需求上加页/改页）；若明确「从零 / 全新需求」→ new_work。",
        "- 拿不准且像要做稿 → new_work；拿不准且像闲聊 → other。",
        "",
        "【项目情况】",
        "- \u9700\u6C42\u5206\u6790\uFF1A".concat(input.hasRequirements ? "有" : "无"),
        "- PRD\uFF1A".concat(input.hasPrd ? "有" : "无"),
        "- \u539F\u578B\uFF1A".concat(input.hasPrototype ? "有" : "无"),
        "- \u5F71\u54CD\u8303\u56F4\u6570\u91CF\uFF1A".concat(scopes.length),
        scopes.length
            ? "- \u5F71\u54CD\u8303\u56F4\u540D\u79F0\uFF1A".concat(scopes.join("、"))
            : "- 影响范围名称：（无）",
        "",
        "【用户原话】",
        String(input.message || "").trim(),
        "",
        '只输出：{"intent":"new_work"} 或 {"intent":"modify"} 或 {"intent":"other"}',
    ].join("\n");
}
/** 从模型回复中抽出 intent */
function parseChatIntentFromAiText(raw) {
    var text = String(raw || "")
        .replace(/```(?:json)?/gi, "")
        .replace(/```/g, "")
        .trim();
    if (!text)
        return null;
    var jsonMatch = text.match(/\{\s*["']?intent["']?\s*:\s*["'](new_work|modify|other)["']\s*\}/i);
    if (jsonMatch === null || jsonMatch === void 0 ? void 0 : jsonMatch[1]) {
        return jsonMatch[1].toLowerCase();
    }
    var lineMatch = text.match(/(?:^|\n)\s*(?:intent\s*[:=]\s*)["']?(new_work|modify|other)["']?\s*(?:\n|$)/i);
    if (lineMatch === null || lineMatch === void 0 ? void 0 : lineMatch[1]) {
        return lineMatch[1].toLowerCase();
    }
    // 整段几乎只有一个词
    var only = text.replace(/["'\s]/g, "");
    if (only === "new_work" || only === "modify" || only === "other") {
        return only;
    }
    return null;
}
function substantiveDoc(kind, raw) {
    var t = String(raw || "").trim();
    if (!t)
        return false;
    if (kind === "prototype") {
        return ((/<(?:html|section|div|body)\b/i.test(t) && t.length > 80) || t.length > 200);
    }
    return t.length > 40;
}
/** Classify natural language with the selected agent; never silently infer edits on failure. */
function resolveChatIntentWithAi(opts) {
    return __awaiter(this, void 0, void 0, function () {
        var message, scopeTitles, agent, prompt, full, _a, _b, _c, event_1, e_1_1, err_1, msg, parsed, hasSome, adjusted;
        var _d, e_1, _e, _f;
        var _g, _h;
        return __generator(this, function (_j) {
            switch (_j.label) {
                case 0:
                    message = String(opts.message || "").trim();
                    scopeTitles = (opts.scopeTitles || [])
                        .map(function (t) { return String(t || "").trim(); })
                        .filter(Boolean);
                    if (!message || (0, chatTurnPolicy_js_1.isCommandUserMessage)(message)) {
                        return [2 /*return*/, { intent: "other", source: "skip" }];
                    }
                    agent = opts.agent;
                    if (!opts.classifyText &&
                        (!agent || agent === "demo")) {
                        return [2 /*return*/, { intent: "other", source: "unavailable" }];
                    }
                    if ((_g = opts.signal) === null || _g === void 0 ? void 0 : _g.aborted) {
                        return [2 /*return*/, { intent: "other", source: "unavailable" }];
                    }
                    prompt = buildChatIntentClassifyPrompt({
                        message: message,
                        hasRequirements: substantiveDoc("requirements", opts.requirements),
                        hasPrd: substantiveDoc("prd", opts.prd),
                        hasPrototype: substantiveDoc("prototype", opts.prototype),
                        scopeTitles: scopeTitles,
                    });
                    full = "";
                    _j.label = 1;
                case 1:
                    _j.trys.push([1, 15, , 16]);
                    if (!opts.classifyText) return [3 /*break*/, 3];
                    return [4 /*yield*/, opts.classifyText(prompt)];
                case 2:
                    full = _j.sent();
                    return [3 /*break*/, 14];
                case 3:
                    _j.trys.push([3, 8, 9, 14]);
                    _a = true, _b = __asyncValues((0, runner_js_1.runGeneration)({
                        agent: agent,
                        kind: "requirements",
                        prompt: prompt,
                        // 专用标记：runner 里走 1 回合 + clarify，且勿当自由 HTML
                        brief: "[pm-intent-classify]",
                        streamOnly: false,
                        hermesSessionId: null,
                        timeoutMs: 30000,
                        classifyOnly: true,
                        signal: opts.signal,
                    }));
                    _j.label = 4;
                case 4: return [4 /*yield*/, _b.next()];
                case 5:
                    if (!(_c = _j.sent(), _d = _c.done, !_d)) return [3 /*break*/, 7];
                    _f = _c.value;
                    _a = false;
                    event_1 = _f;
                    if ((_h = opts.signal) === null || _h === void 0 ? void 0 : _h.aborted)
                        return [3 /*break*/, 7];
                    if (event_1.type === "delta" && event_1.text)
                        full += event_1.text;
                    if (event_1.type === "artifact" && event_1.content)
                        full += event_1.content;
                    if (event_1.type === "error") {
                        console.warn("[chat-intent] ai error: ".concat(event_1.message));
                        return [3 /*break*/, 7];
                    }
                    _j.label = 6;
                case 6:
                    _a = true;
                    return [3 /*break*/, 4];
                case 7: return [3 /*break*/, 14];
                case 8:
                    e_1_1 = _j.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 14];
                case 9:
                    _j.trys.push([9, , 12, 13]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 11];
                    return [4 /*yield*/, _e.call(_b)];
                case 10:
                    _j.sent();
                    _j.label = 11;
                case 11: return [3 /*break*/, 13];
                case 12:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 13: return [7 /*endfinally*/];
                case 14: return [3 /*break*/, 16];
                case 15:
                    err_1 = _j.sent();
                    msg = err_1 instanceof Error ? err_1.message : String(err_1);
                    console.warn("[chat-intent] ai failed: ".concat(msg));
                    return [2 /*return*/, { intent: "other", source: "unavailable" }];
                case 16:
                    parsed = parseChatIntentFromAiText(full);
                    if (!parsed) {
                        console.warn("[chat-intent] parse miss \u2192 clarification raw=".concat(full.slice(0, 120)));
                        return [2 /*return*/, { intent: "other", source: "unavailable" }];
                    }
                    // 无法出改范围表单时，勿死锁在 modify
                    if (parsed === "modify" && scopeTitles.length === 0) {
                        hasSome = substantiveDoc("requirements", opts.requirements) ||
                            substantiveDoc("prd", opts.prd) ||
                            substantiveDoc("prototype", opts.prototype);
                        adjusted = hasSome ? "other" : "new_work";
                        console.log("[chat-intent] ai=modify but no scopes \u2192 ".concat(adjusted));
                        return [2 /*return*/, { intent: adjusted, source: "ai" }];
                    }
                    console.log("[chat-intent] ai=".concat(parsed, " msg=").concat(message.slice(0, 48)));
                    return [2 /*return*/, { intent: parsed, source: "ai" }];
            }
        });
    });
}

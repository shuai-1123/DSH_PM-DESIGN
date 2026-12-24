"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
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
exports.PrototypeScopeRecognitionError = void 0;
exports.buildPrototypePagePlanningPrompt = buildPrototypePagePlanningPrompt;
exports.parsePrototypePageSuggestion = parsePrototypePageSuggestion;
exports.recognizePrototypePagePlan = recognizePrototypePagePlan;
var node_crypto_1 = require("node:crypto");
var prototypePagePlan_js_1 = require("../../shared/prototypePagePlan.js");
function buildPrototypePagePlanningPrompt(brief, answers, attachments, context) {
    if (context === void 0) { context = ''; }
    return [
        "基于本轮需求与完整对话上下文确认本次生成或修改的影响范围，一个独立页面对应一个影响范围；不要把无关的已有页面列入本轮。已有页面保留其 surfaceId 和 scopeId，新页面不填写这两个字段。修改已有页面时保留未要求改变的内容。",
        "以本轮确认答案中的最新要求为最高优先级，结合当前对话理解指代和省略。已有页面清单是参考，不代表本轮都要修改；不要因用户只说继续或生成原型就忽略前文已明确的页面。",
        "只规划原型页面清单，供用户编辑确认。不生成 HTML、不修改文件、不保存原型、不调用项目写入工具。",
        "从完整需求识别主页面：五个菜单应列对应五个主页面，不能因截图只展示一页而缩减。没有明确菜单时按业务任务建议合理数量。",
        "每个页面独立识别 platform，支持同一清单同时包含 Web 和移动端页面。页面名称须可区分，例如订单管理、移动端订单。",
        "页面清单只定义交付范围，不定义菜单关系。Web 与移动端按各自用户角色和业务流程独立规划；不能因为一起交付就增加跨端跳转或演示切页入口。用户明确要求的跨端业务跳转才保留。",
        "截图默认参考布局、样式和流程，文字需求决定业务范围，不能把截图或样式示例当成新业务。",
        "新增/编辑弹窗和抽屉属于所属页面的 interactions，不另算页面；独立整页详情应单列影响范围，一个绘制页面对应一个影响范围。",
        '只返回 JSON：{"pages":[{"title":"页面名称","platform":"web或mobile","kind":"list或form或detail或dashboard或other","interactions":"关联弹窗、详情及主要操作"}]}。已有页面可附 surfaceId 和 scopeId。若上下文不足、图片不可读或确实无法确定范围，返回 {"pages":[],"reason":"具体缺少什么信息"}，不要返回无原因的空列表，不要输出澄清表单或其它文档。',
        "【当前项目、已有页面及对话上下文】", context, "【原始业务需求】", brief, "【本轮确认答案】", answers, "【附件内容】", attachments,
    ].join("\n");
}
var PrototypeScopeRecognitionError = /** @class */ (function (_super) {
    __extends(PrototypeScopeRecognitionError, _super);
    function PrototypeScopeRecognitionError(message, code) {
        if (code === void 0) { code = 'invalid'; }
        var _this = _super.call(this, message) || this;
        _this.code = code;
        _this.name = 'PrototypeScopeRecognitionError';
        return _this;
    }
    return PrototypeScopeRecognitionError;
}(Error));
exports.PrototypeScopeRecognitionError = PrototypeScopeRecognitionError;
function suggestionValues(output) {
    var values = [];
    var add = function (text) { try {
        values.push(JSON.parse(text));
    }
    catch (_a) { } };
    add(output.trim());
    for (var _i = 0, _a = output.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi); _i < _a.length; _i++) {
        var match = _a[_i];
        add(match[1]);
    }
    // Extract balanced JSON objects without confusing braces in quoted strings.
    for (var start = 0; start < output.length; start++) {
        if (output[start] !== '{')
            continue;
        var depth = 0, quoted = false, escaped = false;
        for (var end = start; end < output.length; end++) {
            var c = output[end];
            if (quoted) {
                if (escaped)
                    escaped = false;
                else if (c === '\\')
                    escaped = true;
                else if (c === '"')
                    quoted = false;
                continue;
            }
            if (c === '"')
                quoted = true;
            else if (c === '{')
                depth++;
            else if (c === '}' && !--depth) {
                add(output.slice(start, end + 1));
                start = end;
                break;
            }
        }
    }
    return values;
}
function parsePrototypePageSuggestion(output) {
    var failure = new PrototypeScopeRecognitionError(output.trim() ? 'AI 未返回可读取的影响范围列表' : 'AI 未返回识别结果', 'format');
    var _loop_1 = function (raw) {
        var value = Array.isArray(raw) ? { pages: raw } : raw;
        if (!value || typeof value !== 'object' || !Array.isArray(value.pages))
            return "continue";
        if (!value.pages.length) {
            failure = new PrototypeScopeRecognitionError(typeof value.reason === 'string' && value.reason.trim() ? value.reason.trim().slice(0, 500) : 'AI 未能从当前上下文识别出要生成或修改的页面，请补充页面目标后重新识别', 'empty');
            return "continue";
        }
        try {
            return { value: (0, prototypePagePlan_js_1.validatePrototypePagePlan)({ version: 1, platform: value.platform, screenshotRole: 'reference', pages: value.pages.map(function (entry) { var _a, _b, _c, _d; var page = typeof entry === 'string' ? { title: entry } : entry; return { id: 'page_' + (0, node_crypto_1.randomUUID)().replace(/-/g, ''), title: page === null || page === void 0 ? void 0 : page.title, surfaceId: page === null || page === void 0 ? void 0 : page.surfaceId, scopeId: page === null || page === void 0 ? void 0 : page.scopeId, platform: (_b = (_a = page === null || page === void 0 ? void 0 : page.platform) !== null && _a !== void 0 ? _a : value.platform) !== null && _b !== void 0 ? _b : 'web', kind: (_c = page === null || page === void 0 ? void 0 : page.kind) !== null && _c !== void 0 ? _c : 'other', interactions: (_d = page === null || page === void 0 ? void 0 : page.interactions) !== null && _d !== void 0 ? _d : '' }; }) }) };
        }
        catch (error) {
            failure = new PrototypeScopeRecognitionError('AI 返回的范围信息不完整：' + error.message, 'invalid');
        }
    };
    for (var _i = 0, _a = suggestionValues(output); _i < _a.length; _i++) {
        var raw = _a[_i];
        var state_1 = _loop_1(raw);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    throw failure;
}
/** Invalid output gets one context-preserving AI repair; no writes or generation run starts here. */
function recognizePrototypePagePlan(input) {
    return __awaiter(this, void 0, void 0, function () {
        var failure, attempt, outputs, _i, outputs_1, output;
        var _a, _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    failure = new PrototypeScopeRecognitionError('AI 未返回识别结果', 'empty');
                    attempt = 0;
                    _c.label = 1;
                case 1:
                    if (!(attempt < 2)) return [3 /*break*/, 4];
                    (_a = input.signal) === null || _a === void 0 ? void 0 : _a.throwIfAborted();
                    return [4 /*yield*/, input.generate(input.prompt + (attempt ? '\n【重新识别】上次识别未成功：' + failure.message + '。请重新阅读上述完整上下文，识别本轮页面范围并返回 pages JSON；确实无法识别时在 reason 中说明具体缺少的信息。' : ''))];
                case 2:
                    outputs = _c.sent();
                    (_b = input.signal) === null || _b === void 0 ? void 0 : _b.throwIfAborted();
                    for (_i = 0, outputs_1 = outputs; _i < outputs_1.length; _i++) {
                        output = outputs_1[_i];
                        try {
                            return [2 /*return*/, parsePrototypePageSuggestion(output)];
                        }
                        catch (error) {
                            failure = error;
                        }
                    }
                    _c.label = 3;
                case 3:
                    attempt++;
                    return [3 /*break*/, 1];
                case 4: throw failure;
            }
        });
    });
}

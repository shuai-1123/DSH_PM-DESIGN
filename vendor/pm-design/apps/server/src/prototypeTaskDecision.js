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
exports.parsePrototypeTaskDecision = parsePrototypeTaskDecision;
exports.resolvePrototypeTaskDecision = resolvePrototypeTaskDecision;
var executionOptimization_js_1 = require("./executionOptimization.js");
var prototypeTaskReuse_js_1 = require("./prototypeTaskReuse.js");
var settings_js_1 = require("./agents/settings.js");
var prototypeInteractionPlan_js_1 = require("./prototypeInteractionPlan.js");
var runner_js_1 = require("./agents/runner.js");
var styleModules_js_1 = require("../../shared/styleModules.js");
function parsePrototypeTaskDecision(text) {
    try {
        var clean = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        var value = JSON.parse(clean);
        if (typeof value.redraw !== 'boolean' || !Array.isArray(value.styleModules) ||
            value.styleModules.some(function (item) { return !(0, styleModules_js_1.isStyleModule)(item); }) ||
            !['light', 'standard', 'high'].includes(value.complexity))
            return null;
        if (value.navigationEdits !== undefined && (!Array.isArray(value.navigationEdits) || value.navigationEdits.some(function (edit) {
            return !edit || typeof edit.from !== 'string' || typeof edit.to !== 'string' || !edit.from.trim() || !edit.to.trim();
        })))
            return null;
        if (value.replacementSurfaceIds !== undefined && (!Array.isArray(value.replacementSurfaceIds) || value.replacementSurfaceIds.some(function (id) { return typeof id !== 'string'; })))
            return null;
        if (value.references !== undefined && (!Array.isArray(value.references) || value.references.some(function (x) { return !x || typeof x.surfaceId !== 'string' || !Array.isArray(x.forSurfaceIds) || x.forSurfaceIds.some(function (id) { return typeof id !== 'string'; }) || typeof x.alignFields !== 'boolean' || typeof x.alignLayout !== 'boolean'; })))
            return null;
        if (value.presentationChanges !== undefined && (!Array.isArray(value.presentationChanges) || value.presentationChanges.some(function (x) { return !x || typeof x.surfaceId !== 'string' || !['screen', 'modal', 'drawer'].includes(x.toKind); })))
            return null;
        var interactions = (0, prototypeInteractionPlan_js_1.parseInteractionDecision)(value.interactions);
        return __assign(__assign(__assign(__assign(__assign(__assign({}, (interactions ? { interactions: interactions } : {})), (value.replacementSurfaceIds ? { replacementSurfaceIds: value.replacementSurfaceIds } : {})), (value.references ? { references: value.references } : {})), (value.presentationChanges ? { presentationChanges: value.presentationChanges } : {})), (value.navigationEdits ? { navigationEdits: value.navigationEdits } : {})), { redraw: value.redraw, styleModules: __spreadArray([], new Set(value.styleModules), true), complexity: value.complexity });
    }
    catch (_a) {
        return null;
    }
}
function resolvePrototypeTaskDecision(input) {
    return __awaiter(this, void 0, void 0, function () {
        var inlineStarted, key, started, cacheHit, value;
        var _a, _b, _c;
        return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    (_a = input.signal) === null || _a === void 0 ? void 0 : _a.throwIfAborted();
                    inlineStarted = Date.now();
                    if (input.deferExecutionPlan && (0, executionOptimization_js_1.canOptimizePrototypeTask)(input)) {
                        try {
                            (_b = input.onTiming) === null || _b === void 0 ? void 0 : _b.call(input, { elapsedMs: Date.now() - inlineStarted, cacheHit: false, inline: true });
                        }
                        catch (_e) { }
                        console.log('[execution-optimization] ' + JSON.stringify({ phase: 'task-plan', strategy: 'inline', scopes: input.scopes }));
                        return [2 /*return*/, null];
                    }
                    if (input.reuse)
                        try {
                            key = (0, prototypeTaskReuse_js_1.prototypeTaskReuseKey)(__assign(__assign({}, input), { executionIdentity: input.agent === 'demo' ? undefined : (0, settings_js_1.loadAgentSettings)()[input.agent] }));
                        }
                        catch (_f) { }
                    started = Date.now();
                    cacheHit = false;
                    return [4 /*yield*/, (0, prototypeTaskReuse_js_1.reusePrototypeTask)(key, input.signal, function () { return classifyPrototypeTaskDecision(input); }, function (hit) { var _a; cacheHit = hit; try {
                            (_a = input.onReuse) === null || _a === void 0 ? void 0 : _a.call(input, hit);
                        }
                        catch (_b) { } })];
                case 1:
                    value = _d.sent();
                    try {
                        (_c = input.onTiming) === null || _c === void 0 ? void 0 : _c.call(input, { elapsedMs: Date.now() - started, cacheHit: cacheHit });
                    }
                    catch (_g) { }
                    return [2 /*return*/, value];
            }
        });
    });
}
function classifyPrototypeTaskDecision(input) {
    return __awaiter(this, void 0, void 0, function () {
        var prompt, text, artifact, _a, _b, _c, event_1, e_1_1, error_1;
        var _d, e_1, _e, _f;
        var _g, _h;
        return __generator(this, function (_j) {
            switch (_j.label) {
                case 0:
                    if ((_g = input.signal) === null || _g === void 0 ? void 0 : _g.aborted)
                        throw input.signal.reason || new Error('aborted');
                    if (input.agent === 'demo' && !input.classifyText)
                        return [2 /*return*/, null];
                    prompt = [
                        '你负责理解本轮原型需求。只输出 JSON，不执行修改、不写文件。用户原话是需求，目标目录只是已有上下文。',
                        '判断用户是否明确要求重新绘制整个授权页面，还是在原稿上局部修改。按完整语义识别否定、引用及组合要求；不要因为出现按钮、布局、生成等某一个词就决定类型。局部修改可以同时涉及内容、增删节点、CSS、脚本与交互。',
                        'redraw 只有明确要求重做整个授权页面才为 true；修改弹窗形态、增删按钮或字段不等于重画页面。没有明确整页重做意图时为 false。不能增加授权范围。',
                        'styleModules 选择完成本次修改需要参考的组件定义（包括新增组件与相关父容器）；不要求新建这些组件。可选 foundation/menu/topbar/query/list/action/formDialog/notice/detail/drawer。不确定时返回空数组，系统会保留完整样式给执行模型判断。',
                        '仅当用户明确要求菜单或导航改名时，额外输出 navigationEdits:[{from:原文,to:新文}]；否则为空数组。这是本轮语义计划，不匹配关键词自动替换；程序仍仅允许改指向授权表面的导航。',
                        '需要参考已有页面的字段或布局时输出 references:[{surfaceId:参考页面ID,forSurfaceIds:[授权目标ID],alignFields:true或false,alignLayout:true或false}]。参考只读，不能成为修改范围。仅按用户明确语义选择，不自行增加参考。用户明确要求弹窗/抽屉/整页转换时输出 presentationChanges:[{surfaceId:授权目标ID,toKind:screen或modal或drawer}]，整页为screen；转换不等于重画宿主页面。没有要求则两个数组为空。',
                        '用户明确要求将授权目标替换为另一内容/表单/详情时，输出 replacementSurfaceIds:[目标ID]，表示目标内部业务内容可直接替换，不要求保留旧字段与class；只改文字、增删少数字段不属于整体替换，不授权宿主或其他目标。参考页面仍只读。',
                        '本轮用户明确要求优先；所选 Skill 和 PRD 提供业务上下文，但不能仅因 Skill 的通用“有操作必有交互”默认值，就把静态截图还原变成补齐全部业务交互。',
                        'interactions 用完整语义识别本轮交互，不根据按钮名称或有无截图固定决定。mode=static 表示新建/重绘静态呈现且没有补交互要求；preserve 表示只改已有视觉/内容、不新增交互；interactive 表示用户或授权业务需求要求新增/修改交互。截图加“补交互”必须是 interactive；截图只作为风格参考不代表静态。已有交互默认全部保留。',
                        'interactions.required 是本轮需实现/修改的操作清单，每项包含 surfaceId（已有页面用真实ID，新建页面不确定则省略）、triggerId（已知才填）、label（可见控件名）、event（click/hover/input/change/submit）、description（实际业务响应，不能写空操作），可选 targetId（已知目标ID）、targetState（visible 表示打开目标，hidden 表示关闭目标，默认 visible）、value（输入测试值）、expectChange（预期可见变化时为true；例如筛选、展开、切换、结果反馈）。非页面内响应需明确业务描述，不用空处理冒充完成；如果入口位于弹窗内或依赖先填查询条件，用 setup:[{label,event,可选surfaceId,triggerId,value}] 按顺序列出必要前置操作，不能假设隐藏控件一开始可点击。label 应为一个实际控件的名称，不用“关闭或返回”之类备选描述代替定位；已知 triggerId 优先，允许通过 aria-label 定位图标按钮。弹窗关闭/返回等必要配套行为仅在本轮业务需要时识别并列入计划，验收阶段不能临时追加。交互清单必须涵盖用户完整要求和引用 PRD，不能省略无法仅靠静态结构判定的操作。新建未知ID不要编造。static/preserve 的 required 为空数组。',
                        'interactions.removals 列本轮需求明确涉及、允许删除或替换的原有交互：包括直接删除，以及迁移、合并、统一字段、改为另一种操作时需要移除的旧入口/绑定。用户不必逐字说“删除旧入口”；必须基于当前需求和 existingInteractions 指明旧控件，不得扩大到同页其它交互。迁移、合并和替换必须同时在 required 中列出新位置/新操作及其完整业务响应。仅列用户需求授权变化的原有交互，每项 surfaceId、label、可选triggerId；必须在授权目标内，不能由遗漏清单或静态模式推导删除许可。无法可靠识别时省略 interactions，系统会明确标记识别降级并保护已有交互，不能降级为 static 或宣称新增交互已经验收。',
                        'complexity 是实现本轮任务需要的推理投入 light/standard/high，依据改动、依赖与业务复杂度判断，不依据字数或某个词。',
                        '输出格式：{"redraw":false,"styleModules":[],"complexity":"standard","interactions":{"mode":"preserve","required":[],"removals":[]}}',
                        JSON.stringify({ task: input.task, authorizedScopes: input.scopes, existingTargets: input.targets || [], readOnlyReferenceCatalog: input.referenceCatalog || [], hasImageReference: input.hasImageReference, authorizedPrd: input.prd || "", selectedSkill: input.selectedSkill || "", existingInteractions: (0, prototypeInteractionPlan_js_1.interactionInventory)(input.baseHtml || "") }),
                    ].join('\n');
                    _j.label = 1;
                case 1:
                    _j.trys.push([1, 15, , 16]);
                    text = '', artifact = '';
                    if (!input.classifyText) return [3 /*break*/, 3];
                    return [4 /*yield*/, input.classifyText(prompt)];
                case 2:
                    text = _j.sent();
                    return [3 /*break*/, 14];
                case 3:
                    _j.trys.push([3, 8, 9, 14]);
                    _a = true, _b = __asyncValues((input.generate || runner_js_1.runGeneration)({ agent: input.agent, model: input.model,
                        kind: 'requirements', brief: '[pm-prototype-task-classify]', prompt: prompt, imagePaths: input.imagePaths, classifyOnly: true,
                        timeoutMs: 30000, hermesSessionId: null, signal: input.signal }));
                    _j.label = 4;
                case 4: return [4 /*yield*/, _b.next()];
                case 5:
                    if (!(_c = _j.sent(), _d = _c.done, !_d)) return [3 /*break*/, 7];
                    _f = _c.value;
                    _a = false;
                    event_1 = _f;
                    if (event_1.type === 'delta')
                        text += event_1.text || '';
                    if (event_1.type === 'artifact')
                        artifact = event_1.content || '';
                    if (event_1.type === 'error')
                        return [2 /*return*/, null];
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
                case 14: return [2 /*return*/, parsePrototypeTaskDecision(text) || parsePrototypeTaskDecision(artifact)];
                case 15:
                    error_1 = _j.sent();
                    if ((_h = input.signal) === null || _h === void 0 ? void 0 : _h.aborted)
                        throw error_1;
                    console.warn('[prototype-task] AI decision unavailable; keep full style and local-edit authority');
                    return [2 /*return*/, null];
                case 16: return [2 /*return*/];
            }
        });
    });
}

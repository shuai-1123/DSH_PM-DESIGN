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
exports.logicEvent = logicEvent;
exports.percentFromLogicSteps = percentFromLogicSteps;
exports.createLogicTracker = createLogicTracker;
exports.buildChatLogicPlan = buildChatLogicPlan;
exports.buildChatLogicPlanSteps = buildChatLogicPlanSteps;
exports.buildImageToPrototypeLogicPlan = buildImageToPrototypeLogicPlan;
exports.buildGenerateLogicPlan = buildGenerateLogicPlan;
exports.startLogicTracker = startLogicTracker;
exports.applyPrototypeOutcomeToLogic = applyPrototypeOutcomeToLogic;
var prototypeGenerationMode_js_1 = require("./prototypeGenerationMode.js");
/** SSE：整份步骤清单（可多次推送，前端以最新为准） */
function logicEvent(steps, title) {
    return {
        type: "logic",
        title: title || "处理步骤",
        steps: steps,
    };
}
/** 根据步骤状态估算进度百分比（弹窗进度条用） */
function percentFromLogicSteps(steps) {
    if (!steps.length)
        return 0;
    var weight = {
        pending: 0,
        running: 0.45,
        done: 1,
        skipped: 1,
        error: 1,
    };
    var sum = steps.reduce(function (acc, s) { return acc + weight[s.status]; }, 0);
    return Math.max(1, Math.min(99, Math.round((sum / steps.length) * 100)));
}
var phaseSamples = new Map();
function createLogicTracker(send, seeds, opts) {
    var title = (opts === null || opts === void 0 ? void 0 : opts.title) || "处理步骤";
    var steps = seeds.map(function (s) { return ({
        id: s.id,
        label: s.label,
        detail: s.detail,
        status: "pending",
    }); });
    var now = (opts === null || opts === void 0 ? void 0 : opts.now) || Date.now;
    var started = new Map();
    var previous = '';
    var flush = function () {
        var _a;
        var time = now();
        for (var _i = 0, steps_1 = steps; _i < steps_1.length; _i++) {
            var step = steps_1[_i];
            if (step.status === 'running' && !started.has(step.id))
                started.set(step.id, time);
            if (step.status !== 'running' && started.has(step.id)) {
                var duration = Math.max(0, time - started.get(step.id));
                step.elapsedMs = (step.elapsedMs || 0) + duration;
                if ((opts === null || opts === void 0 ? void 0 : opts.profile) && step.status === 'done') {
                    try {
                        (_a = opts.timingStore) === null || _a === void 0 ? void 0 : _a.record(opts.profile, step.id, duration);
                    }
                    catch ( /* Metrics must never interrupt generation. */_b) { /* Metrics must never interrupt generation. */ }
                    var key = opts.profile + ':' + step.id;
                    var samples = phaseSamples.get(key) || [];
                    phaseSamples.set(key, __spreadArray(__spreadArray([], samples, true), [duration], false).slice(-20));
                    if (phaseSamples.size > 500)
                        phaseSamples.delete(phaseSamples.keys().next().value);
                }
                started.delete(step.id);
            }
        }
        var event = logicEvent(steps.map(function (step) {
            var _a;
            if (step.status !== 'running')
                return __assign({}, step);
            var elapsed = Math.floor(Math.max(0, time - ((_a = started.get(step.id)) !== null && _a !== void 0 ? _a : time)) / 1000) * 1000;
            var samples = phaseSamples.get(((opts === null || opts === void 0 ? void 0 : opts.profile) || '') + ':' + step.id) || [];
            if ((opts === null || opts === void 0 ? void 0 : opts.profile) && opts.timingStore) {
                try {
                    samples = opts.timingStore.read(opts.profile, step.id);
                }
                catch ( /* Use in-memory samples when storage is unavailable. */_b) { /* Use in-memory samples when storage is unavailable. */ }
            }
            var median = samples.length >= 3 ? __spreadArray([], samples, true).sort(function (a, b) { return a - b; })[Math.floor(samples.length / 2)] : undefined;
            return __assign(__assign(__assign({}, step), { elapsedMs: (step.elapsedMs || 0) + elapsed }), (median === undefined ? {} : { etaMs: Math.max(0, median - elapsed) }));
        }), title);
        var signature = JSON.stringify(event);
        if (signature === previous)
            return;
        try {
            send(event);
            previous = signature;
        }
        catch (_c) {
            /* ignore */
        }
    };
    flush();
    var find = function (id) { return steps.find(function (s) { return s.id === id; }); };
    var api = {
        title: title,
        steps: steps,
        flush: flush,
        start: function (id, detail) {
            if (!find(id))
                return;
            for (var _i = 0, steps_2 = steps; _i < steps_2.length; _i++) {
                var s = steps_2[_i];
                if (s.id === id) {
                    s.status = "running";
                    if (detail !== undefined)
                        s.detail = detail;
                }
                else if (s.status === "running") {
                    s.status = "done";
                }
            }
            flush();
        },
        done: function (id, detail, elapsedMs) {
            var s = find(id);
            if (!s)
                return;
            s.status = "done";
            if (elapsedMs !== undefined && Number.isFinite(elapsedMs) && elapsedMs >= 0) {
                s.elapsedMs = elapsedMs;
                started.delete(id);
            }
            if (detail !== undefined)
                s.detail = detail;
            flush();
        },
        skip: function (id, detail) {
            var s = find(id);
            if (!s)
                return;
            s.status = "skipped";
            if (detail !== undefined)
                s.detail = detail;
            flush();
        },
        fail: function (id, detail) {
            var s = find(id);
            if (!s)
                return;
            s.status = "error";
            if (detail !== undefined)
                s.detail = detail;
            flush();
        },
        failRunning: function (detail) {
            for (var _i = 0, steps_3 = steps; _i < steps_3.length; _i++) {
                var s = steps_3[_i];
                if (s.status === "running") {
                    s.status = "error";
                    if (detail !== undefined)
                        s.detail = detail;
                }
            }
            flush();
        },
        doneMany: function (ids) {
            for (var _i = 0, ids_1 = ids; _i < ids_1.length; _i++) {
                var id = ids_1[_i];
                var s = find(id);
                if (s && s.status !== "skipped" && s.status !== "error") {
                    s.status = "done";
                }
            }
            flush();
        },
        /** 收尾：有产物才完成；无产物则进行中/保存步骤报错，其余 pending 跳过。 */
        settle: function (opts) {
            var explicitlyUnsaved = (opts === null || opts === void 0 ? void 0 : opts.saved) === false;
            for (var _i = 0, steps_4 = steps; _i < steps_4.length; _i++) {
                var s = steps_4[_i];
                if (s.status === "running") {
                    s.status = explicitlyUnsaved ? "error" : "done";
                    if (explicitlyUnsaved && !s.detail) {
                        s.detail = (opts === null || opts === void 0 ? void 0 : opts.saveDetail) || "未产出可保存内容";
                    }
                }
                else if (s.status === "pending" && s.id !== "save") {
                    s.status = "skipped";
                    if (!s.detail)
                        s.detail = "本轮未用到";
                }
            }
            var save = find("save");
            if (save &&
                (save.status === "pending" ||
                    (explicitlyUnsaved && save.status === "done"))) {
                save.status = explicitlyUnsaved ? "error" : "done";
                save.detail =
                    (opts === null || opts === void 0 ? void 0 : opts.saveDetail) ||
                        ((opts === null || opts === void 0 ? void 0 : opts.saved) ? "已保存" : "本轮无文档落库");
            }
            flush();
        },
    };
    return api;
}
function createTrackerFromPlan(send, plan) {
    return createLogicTracker(send, plan.steps, { title: plan.title });
}
// ——— 各流程步骤计划 ———
/** 点选局部改原型 */
function planPatch(opts) {
    var steps = [
        { id: "parse", label: "解析点选区域与改动说明" },
        {
            id: "ai",
            label: "调用 AI 改写选中内容",
            detail: "只改点选范围，点选外不动",
        },
    ];
    if (opts.changeTarget !== "prd_only") {
        steps.push({
            id: "merge",
            label: "合并回现有原型",
            detail: "保留点选外页面与其它组件",
        });
    }
    if (opts.changeTarget !== "prototype_only") {
        steps.push({ id: "prd", label: "按章节同步 PRD（如有）" });
    }
    steps.push({ id: "save", label: "安全校验并保存" });
    return { title: "点选修改", steps: steps };
}
/** 确认影响范围后改原型 / PRD */
function planScopedChange(opts) {
    var mode = opts.generationMode;
    var modeLabel = (0, prototypeGenerationMode_js_1.generationModeLabel)(mode);
    var target = opts.changeTarget || "both";
    var steps = [
        { id: "digest", label: "查项目情况（原型及文档数据）" },
        { id: "scope", label: "确认修改范围" },
        { id: "mode", label: "\u786E\u8BA4\u751F\u6210\u6A21\u5F0F\uFF1A".concat(modeLabel) },
    ];
    if (target !== "prd_only") {
        if (mode === "library") {
            steps.push({
                id: "library",
                label: "匹配原型库页面",
                detail: "命中则基于库改造；未命中降级系统组件",
            });
        }
        if (mode === "free") {
            steps.push({ id: "ai", label: "调用 AI 改写原型 HTML" });
        }
        else {
            steps.push({
                id: "map",
                label: "将需求映射为系统组件",
                detail: "调用 AI · 查询 / 列表 / 操作 / 弹窗等",
            });
            steps.push({
                id: "free",
                label: "非组件区域用自由 HTML",
                detail: "系统组件目录盖不住时降级",
            });
            steps.push({ id: "merge", label: "合并组件与非组件内容" });
        }
        steps.push({
            id: "merge_scope",
            label: "只合并选定影响范围进现有原型",
        });
    }
    else {
        steps.push({ id: "ai", label: "调用 AI 改写 PRD 章节" });
    }
    if (target !== "prototype_only") {
        steps.push({ id: "prd_merge", label: "按影响范围合并 PRD 章节" });
    }
    steps.push({ id: "save", label: "安全校验并保存" });
    return { title: "按范围改动", steps: steps };
}
/** 对话生成原型 */
function planChatPrototype(mode) {
    return { title: '生成原型', steps: [
            { id: 'digest', label: '需求理解：读取当前上下文' },
            { id: 'mode', label: "\u7ED3\u6784\u89C4\u5212\uFF1A".concat((0, prototypeGenerationMode_js_1.generationModeLabel)(mode)) },
            { id: mode === 'free' ? 'ai' : 'map', label: mode === 'free' ? '生成页面 HTML' : '生成页面结构 JSON' },
            { id: 'interactions', label: '交互逻辑：解析与合并操作' },
            { id: 'validate', label: '本地编译与安全校验' },
            { id: 'save', label: '保存与回填' },
        ] };
}
/** 对话生成 PRD */
function planChatPrd() {
    return {
        title: "生成 PRD",
        steps: [
            // [对话改版] 汇总步骤暂关闭
            // { id: "digest", label: "汇总需求清单 / 原型上下文" },
            { id: "ai", label: "调用 AI 撰写 PRD" },
            { id: "save", label: "保存 PRD 文档" },
        ],
    };
}
/** 对话：需求评审（不落库） */
function planChatPrdReview() {
    return {
        title: "需求评审",
        steps: [
            // [对话改版] 汇总步骤暂关闭
            // { id: "digest", label: "读取当前 PRD / 需求清单" },
            { id: "ai", label: "按评审清单检查完整性" },
            { id: "report", label: "输出评审报告" },
        ],
    };
}
/** 对话整理需求分析 */
function planChatRequirements(hasImages) {
    var steps = [];
    if (hasImages) {
        steps.push({ id: "ocr", label: "查看参考图 / 识别图片内容" });
    }
    steps.push(
    // [对话改版] 汇总步骤暂关闭
    // { id: "digest", label: "汇总 Brief 与知识库引用" },
    { id: "ai", label: "调用 AI 整理需求分析" }, { id: "save", label: "保存需求分析" });
    return { title: "整理需求分析", steps: steps };
}
/** 普通对话：不先走「汇总」步骤清单，直接等 AI 流式吐字 */
function planChatGeneral(hasImages) {
    if (hasImages) {
        return {
            title: "对话",
            steps: [
                { id: "ocr", label: "查看参考图" },
                { id: "ai", label: "调用 AI 回复" },
            ],
        };
    }
    return {
        title: "对话",
        steps: [{ id: "ai", label: "调用 AI 回复" }],
    };
}
/** 根据对话意图构建步骤清单 */
function buildChatLogicPlan(opts) {
    var mode = opts.generationMode || prototypeGenerationMode_js_1.DEFAULT_PROTOTYPE_GENERATION_MODE;
    if (opts.isPatch) {
        if (opts.changeTarget === 'prd_only')
            return planPatch({ changeTarget: opts.changeTarget });
        var plan = planChatPrototype('free');
        plan.title = '点选修改';
        plan.steps[0] = { id: 'parse', label: '需求理解：解析点选区域与说明' };
        return plan;
    }
    if (opts.message.startsWith("[change — scoped]") ||
        opts.message.startsWith("[form answers — change_scope]")) {
        if (opts.changeTarget === 'prd_only')
            return planScopedChange({ generationMode: mode, changeTarget: opts.changeTarget });
        var plan = planChatPrototype('free');
        plan.title = '按范围改动';
        plan.steps[1] = { id: 'mode', label: "\u7ED3\u6784\u89C4\u5212\uFF1A\u786E\u8BA4\u8303\u56F4\u4E0E".concat((0, prototypeGenerationMode_js_1.generationModeLabel)(mode)) };
        return plan;
    }
    if (opts.skillKind === "prototype")
        return planChatPrototype(mode);
    if (opts.skillKind === "prd")
        return planChatPrd();
    if (opts.skillKind === "prd_review")
        return planChatPrdReview();
    if (opts.skillKind === "requirements") {
        return planChatRequirements(opts.hasImages);
    }
    return planChatGeneral(opts.hasImages);
}
/** 兼容旧调用：只返回 steps 数组 */
function buildChatLogicPlanSteps(opts) {
    return buildChatLogicPlan(opts).steps;
}
/** 图片转原型 */
function buildImageToPrototypeLogicPlan() {
    return { title: '图片转原型', steps: [
            { id: 'prepare', label: '需求理解与截图准备' },
            { id: 'plan', label: '页面结构规划' },
            { id: 'recognize', label: 'HTML 与组件结构生成' },
            { id: 'merge', label: '交互与需求逻辑处理' },
            { id: 'validate', label: '本地编译校验' },
            { id: 'write', label: '保存与回填', detail: '等待客户端事务提交确认' },
        ] };
}
/** 一键生成（需求清单 / PRD / 原型面板） */
function buildGenerateLogicPlan(opts) {
    if (opts.kind === "requirements") {
        return {
            title: "生成需求分析",
            steps: [
                // [对话改版] 汇总步骤暂关闭
                { id: "digest", label: "准备需求上下文" },
                { id: "ai", label: "调用 AI 整理需求分析" },
                { id: "save", label: "保存需求分析" },
            ],
        };
    }
    if (opts.kind === "prd") {
        var steps_5 = [
            // [对话改版] 汇总步骤暂关闭
            { id: "digest", label: "准备 PRD 上下文" },
            { id: "ai", label: "调用 AI 撰写 PRD" },
        ];
        if (opts.mergeScopes) {
            steps_5.push({
                id: "merge",
                label: "按影响范围合并 PRD 章节",
                detail: "只更新选定章节，其它章保留",
            });
        }
        steps_5.push({ id: "save", label: "保存 PRD 文档" });
        return { title: "生成 PRD", steps: steps_5 };
    }
    var mode = opts.generationMode || prototypeGenerationMode_js_1.DEFAULT_PROTOTYPE_GENERATION_MODE;
    var steps = [
        { id: 'digest', label: '需求理解：解析当前上下文' },
        { id: 'mode', label: '结构规划：确定范围与输出协议' },
        { id: mode === 'free' ? 'ai' : 'map', label: mode === 'free' ? '生成页面 HTML' : '生成页面结构 JSON' },
        { id: 'interactions', label: '交互逻辑：本地编译与修复' },
        { id: 'validate', label: '本地校验' },
        { id: 'save', label: '保存与回填' },
    ];
    return { title: "生成原型", steps: steps };
}
function startLogicTracker(send, plan) {
    return createTrackerFromPlan(send, plan);
}
/** 根据落库 HTML 回填组件/自由 HTML 相关步骤文案 */
function applyPrototypeOutcomeToLogic(tracker, opts) {
    var mode = opts.mode, blockCount = opts.blockCount, usedFreeFallback = opts.usedFreeFallback;
    if (mode === "free") {
        tracker.done("ai", "已生成自由 HTML 原型");
        return;
    }
    if (mode === "library") {
        tracker.done("library");
    }
    if (blockCount > 0) {
        tracker.done("map", "\u5DF2\u8BC6\u522B\u7EA6 ".concat(blockCount, " \u4E2A\u7CFB\u7EDF\u7EC4\u4EF6\u8282\u70B9"));
        if (usedFreeFallback) {
            tracker.done("free", "部分区域已用自由 HTML");
        }
        else {
            tracker.done("free", "本页主要落在系统组件上");
        }
        tracker.done("merge", "组件与正文已合成一页");
    }
    else {
        tracker.done("map", "未映射到系统组件标记");
        tracker.done("free", "已按规则降级为自由 HTML");
        tracker.done("merge", "以自由 HTML 为主写入");
    }
}

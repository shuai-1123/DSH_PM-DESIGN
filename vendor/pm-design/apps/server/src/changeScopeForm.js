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
exports.canonicalizeBoundChangeScopePlan = canonicalizeBoundChangeScopePlan;
exports.attachScopePlatforms = attachScopePlatforms;
exports.resolveBoundScopeFromPlan = resolveBoundScopeFromPlan;
exports.resolveChangeExecutionScope = resolveChangeExecutionScope;
exports.resolveProjectChangeScopePlan = resolveProjectChangeScopePlan;
exports.chooseChangeExecutionScope = chooseChangeExecutionScope;
exports.validateBoundChangeScope = validateBoundChangeScope;
exports.hasDesignTriad = hasDesignTriad;
exports.collectChangeScopeTitles = collectChangeScopeTitles;
exports.guessScopesFromMessage = guessScopesFromMessage;
exports.guessChangeTarget = guessChangeTarget;
exports.shouldOfferChangeScopeForm = shouldOfferChangeScopeForm;
exports.lockedGenerationModesByScope = lockedGenerationModesByScope;
exports.buildChangeScopeFormMessage = buildChangeScopeFormMessage;
exports.parseChangeScopeFormAnswers = parseChangeScopeFormAnswers;
exports.visualDesignInstruction = visualDesignInstruction;
exports.formatScopedChangeMessage = formatScopedChangeMessage;
exports.slicePrdForScopes = slicePrdForScopes;
exports.emptyChangeScopeAction = emptyChangeScopeAction;
var projectChangeScopes_js_1 = require("../../shared/projectChangeScopes.js");
var systemSkillContracts_js_1 = require("./systemSkillContracts.js");
/**
 * 已有需求清单 + PRD + 原型时：先让用户确认「影响范围 / 改动范围」，
 * 再带着收窄后的上下文去改，减少 AI 改错页、漏改 PRD。
 *
 * 影响范围选项 = 本需求已有的影响范围目录（与左侧目录一致），
 * 绝不用用户的改动说明、也不把 PRD 说明文字当成选项。
 */
var runner_js_1 = require("./agents/runner.js");
var chatTurnPolicy_js_1 = require("./chatTurnPolicy.js");
var impactScope_ts_1 = require("../../web/src/impactScope.ts");
var studioPages_ts_1 = require("../../web/src/studioPages.ts");
var prdMerge_js_1 = require("./prdMerge.js");
var prototypeGenerationMode_js_1 = require("./prototypeGenerationMode.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
/**
 * 原型表面可以使用“端/模块 - 页面”的命名空间，但这不应产生新的左侧
 * 影响范围。只要命名空间中的一个完整分段与目录标题一致，就把该表面列为
 * 当前目录下独立的“原型修改范围”。禁止普通包含匹配，避免同名短词串台。
 */
function prototypeScopeMatchesDirectoryTitle(surfaceScope, directoryTitle) {
    var raw = String(surfaceScope || "").trim();
    if (!raw)
        return false;
    if ((0, impactScope_ts_1.titlesCompatibleForScope)(raw, directoryTitle))
        return true;
    return raw
        .split(/\s+(?:-|—|→|⇒|>|\/|｜)\s+/)
        .map(function (part) { return part.trim(); })
        .filter(Boolean)
        .some(function (part) { return (0, impactScope_ts_1.titlesCompatibleForScope)(part, directoryTitle); });
}
function prototypeChoiceBelongsToDirectory(choice, directoryTitle, bindings, allChoices) {
    if (allChoices === void 0) { allChoices = []; }
    if (bindings.some(function (b) { return b.surfaceId === choice.id && !(0, impactScope_ts_1.titlesCompatibleForScope)(b.title, directoryTitle); }))
        return false;
    if (prototypeScopeMatchesDirectoryTitle(choice.scope, directoryTitle)) {
        return true;
    }
    var binding = bindings.find(function (item) {
        return (0, impactScope_ts_1.titlesCompatibleForScope)(item.title, directoryTitle);
    });
    var rootSurfaceId = String((binding === null || binding === void 0 ? void 0 : binding.surfaceId) || "").trim();
    var id = choice.id;
    var visited = new Set();
    while (id && !visited.has(id)) {
        if (bindings.some(function (b) { return b.surfaceId === id && !(0, impactScope_ts_1.titlesCompatibleForScope)(b.title, directoryTitle); }))
            return false;
        if (id === rootSurfaceId)
            return true;
        visited.add(id);
        var ancestor = id === choice.id ? choice : allChoices.find(function (item) { return item.id === id; });
        if (ancestor && prototypeScopeMatchesDirectoryTitle(ancestor.scope, directoryTitle))
            return true;
        id = (ancestor === null || ancestor === void 0 ? void 0 : ancestor.parentScreenId) || null;
    }
    return false;
}
/**
 * 影响范围改名后，已经打开的旧表单可能仍提交旧标题。线程和 binding 共享
 * 稳定 scope_id，因此只在旧标题确实属于同一 scope_id 时将计划规范到当前标题；
 * 其它范围的标题仍交给 validateBoundChangeScope 严格阻断。
 */
function canonicalizeBoundChangeScopePlan(plan, thread, bindings) {
    var binding = bindings.find(function (item) { return item.scopeId === thread.scopeId; });
    if (!binding)
        return plan;
    var selected = plan.scopes.map(function (scope) { return scope.trim(); }).filter(Boolean);
    if (selected.length !== 1)
        return plan;
    var aliases = new Set([binding.title, thread.scopeTitle, binding.prdTitle]
        .map(function (title) { return String(title || "").trim(); })
        .filter(Boolean));
    if (!aliases.has(selected[0]))
        return plan;
    return __assign(__assign({}, plan), { scopes: [binding.title] });
}
/** 将数据库中固化的平台身份附加到本轮计划，避免依赖用户或模型猜测端类型。 */
function attachScopePlatforms(plan, bindings) {
    var scopePlatforms = {};
    var _loop_1 = function (scopeTitle) {
        var exact = bindings.find(function (binding) { return binding.title === scopeTitle; });
        if ((exact === null || exact === void 0 ? void 0 : exact.platform) === "web" || (exact === null || exact === void 0 ? void 0 : exact.platform) === "mobile") {
            scopePlatforms[scopeTitle] = exact.platform;
        }
    };
    for (var _i = 0, _a = plan.scopes; _i < _a.length; _i++) {
        var scopeTitle = _a[_i];
        _loop_1(scopeTitle);
    }
    return __assign(__assign({}, plan), { scopePlatforms: scopePlatforms });
}
function resolveBoundScopeFromPlan(plan, bindings) {
    var selected = plan.scopes.map(function (scope) { return scope.trim(); }).filter(Boolean);
    if (selected.length !== 1) {
        return {
            ok: false,
            error: "历史会话每次修改必须在表单中选择且只选择一个影响范围",
        };
    }
    var matches = bindings.filter(function (binding) { return binding.title === selected[0]; });
    if (matches.length !== 1) {
        return {
            ok: false,
            error: matches.length > 1
                ? "\u5F71\u54CD\u8303\u56F4\u300C".concat(selected[0], "\u300D\u5B58\u5728\u591A\u4E2A\u7ED1\u5B9A\uFF0C\u65E0\u6CD5\u552F\u4E00\u786E\u5B9A scope_id")
                : "\u5F71\u54CD\u8303\u56F4\u300C".concat(selected[0], "\u300D\u5C1A\u672A\u5EFA\u7ACB scope_id \u7ED1\u5B9A"),
        };
    }
    return {
        ok: true,
        scope: {
            scopeId: matches[0].scopeId,
            scopeTitle: matches[0].title,
        },
    };
}
/**
 * 范围对话固定在其稳定 scope_id；兼容改名前的旧标题，但禁止跨范围。
 * 项目默认对话通过 resolveProjectChangeScopePlan 独立解析多范围。
 */
function resolveChangeExecutionScope(plan, thread, bindings) {
    var _a;
    var canonicalPlan = thread
        ? canonicalizeBoundChangeScopePlan(plan, thread, bindings)
        : plan;
    if (thread) {
        var binding = bindings.find(function (b) { return b.scopeId === thread.scopeId; });
        if (!binding)
            return { ok: false, error: '当前对话绑定的影响范围已不存在' };
        if (((_a = canonicalPlan.newScopes) === null || _a === void 0 ? void 0 : _a.length) || canonicalPlan.scopes.length !== 1 || canonicalPlan.scopes[0] !== binding.title)
            return { ok: false, error: "\u5F53\u524D\u5BF9\u8BDD\u53EA\u80FD\u4FEE\u6539\u300C".concat(binding.title, "\u300D") };
    }
    var resolved = resolveBoundScopeFromPlan(canonicalPlan, bindings);
    if (!resolved.ok)
        return resolved;
    return { ok: true, plan: canonicalPlan, scope: resolved.scope };
}
/** Project threads can address several confirmed scopes without inheriting a
 * single thread binding. Unknown scopes require explicit creation confirmation. */
function resolveProjectChangeScopePlan(plan, bindings, html) {
    var selected = __spreadArray([], new Set(plan.scopes.map(function (s) { return s.trim(); }).filter(Boolean)), true);
    var newScopes = plan.newScopes || [];
    if (!selected.length)
        return { ok: false, error: '请选择影响范围或填写新增影响范围' };
    if (newScopes.some(function (title) { return bindings.some(function (b) { return (0, studioPages_ts_1.isStudioDocumentPage)(b) && b.title === title; }); }))
        return { ok: false, error: '新增影响范围不能与需求背景、流程图或思维导图目录重名' };
    if (newScopes.some(function (s) { return s.length > 80; }))
        return { ok: false, error: '新增影响范围名称不能超过80个字符' };
    var _loop_2 = function (title) {
        var matches = bindings.filter(function (b) { return b.title === title && !(0, studioPages_ts_1.isStudioDocumentPage)(b); });
        if (matches.length > 1)
            return { value: { ok: false, error: "\u5F71\u54CD\u8303\u56F4\u300C".concat(title, "\u300D\u5B58\u5728\u591A\u4E2A\u7ED1\u5B9A") } };
        if (!matches.length && !newScopes.includes(title))
            return { value: { ok: false, error: "\u5F71\u54CD\u8303\u56F4\u300C".concat(title, "\u300D\u5C1A\u672A\u786E\u8BA4\u521B\u5EFA") } };
    };
    for (var _i = 0, selected_1 = selected; _i < selected_1.length; _i++) {
        var title = selected_1[_i];
        var state_1 = _loop_2(title);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    var choices = (0, prototypeSafety_js_1.collectPrototypeSurfaceChoices)(html);
    var ids = [];
    var _loop_3 = function (id) {
        if (newScopes.some(function (title) { return (0, projectChangeScopes_js_1.newScopeChoiceId)(title) === id; }))
            return "continue";
        var pending = bindings.some(function (b) { return selected.includes(b.title) && (id === "pending-scope:".concat(b.scopeId) || id === b.surfaceId) && !choices.some(function (c) { return c.id === id; }); });
        if (pending)
            return "continue";
        var choice = choices.find(function (c) { return c.id === id; });
        if (!choice || !selected.some(function (title) { return prototypeChoiceBelongsToDirectory(choice, title, bindings, choices); }))
            return { value: { ok: false, error: "\u539F\u578B\u9875\u9762\u300C".concat(id, "\u300D\u4E0D\u5C5E\u4E8E\u672C\u8F6E\u786E\u8BA4\u8303\u56F4") } };
        ids.push(id);
    };
    for (var _a = 0, _b = plan.prototypeSurfaceIds || []; _a < _b.length; _a++) {
        var id = _b[_a];
        var state_2 = _loop_3(id);
        if (typeof state_2 === "object")
            return state_2.value;
    }
    return { ok: true, scope: null, plan: __assign(__assign({}, plan), { scopes: selected, prototypeSurfaceIds: ids }) };
}
/**
 * 决定本轮真正写入哪个范围。结构化表单优先级最高；只有未提交表单时，
 * 才沿用线程绑定，并按稳定 ID 同步为当前标题。
 */
function chooseChangeExecutionScope(formScope, threadScope, bindings) {
    if (formScope)
        return formScope;
    if (!threadScope)
        return null;
    var current = bindings.find(function (binding) { return binding.scopeId === threadScope.scopeId; });
    return current
        ? { scopeId: current.scopeId, scopeTitle: current.title }
        : threadScope;
}
/**
 * 修改回填的唯一范围守卫：线程稳定 ID、表单范围、原型表面必须属于同一绑定。
 * 标题只用于展示和核对当前绑定名称，不能用模糊文字匹配跨范围兜底。
 */
function validateBoundChangeScope(plan, thread, bindings, prototypeHtml) {
    var binding = bindings.find(function (item) { return item.scopeId === thread.scopeId; });
    if (!binding) {
        return "\u5F53\u524D\u5BF9\u8BDD\u7ED1\u5B9A\u7684\u5F71\u54CD\u8303\u56F4\u5DF2\u4E0D\u5B58\u5728\uFF08scope_id: ".concat(thread.scopeId, "\uFF09");
    }
    var selectedScopes = plan.scopes.map(function (scope) { return scope.trim(); }).filter(Boolean);
    if (selectedScopes.length !== 1 ||
        selectedScopes[0] !== binding.title) {
        return "\u5F53\u524D\u5BF9\u8BDD\u7ED1\u5B9A\u300C".concat(binding.title, "\u300D\uFF0C\u8868\u5355\u4E0D\u80FD\u4FEE\u6539\u300C").concat(selectedScopes.join("、") || "未选择", "\u300D");
    }
    if (plan.changeTarget === "prd_only")
        return null;
    var selectedSurfaceIds = (plan.prototypeSurfaceIds || [])
        .map(function (id) { return String(id || "").trim(); })
        .filter(Boolean);
    if (!selectedSurfaceIds.length)
        return null;
    var rootSurfaceId = String(binding.surfaceId || "").trim();
    if (!rootSurfaceId) {
        // 这是该影响范围第一次生成原型，不是跨范围修改。真正的创建权限与
        // 最终 data-scope 隔离由 chat/prototype workspace 统一校验；这里若
        // 提前阻断，会让一个合法的 scope 永远没有机会获得首个 surfaceId。
        return null;
    }
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(prototypeHtml);
    var byId = new Map(surfaces
        .filter(function (surface) { return surface.id; })
        .map(function (surface) { return [surface.id, surface]; }));
    var _loop_4 = function (surfaceId) {
        var surface = byId.get(surfaceId);
        if (!surface) {
            return { value: "\u6240\u9009\u539F\u578B\u9875\u9762\u300C".concat(surfaceId, "\u300D\u4E0D\u5B58\u5728") };
        }
        var choices = (0, prototypeSafety_js_1.collectPrototypeSurfaceChoices)(prototypeHtml);
        var choice = choices.find(function (item) { return item.id === surfaceId; });
        var belongsToBinding = choice && prototypeChoiceBelongsToDirectory(choice, binding.title, bindings, choices);
        if (!belongsToBinding) {
            return { value: "\u539F\u578B\u9875\u9762\u300C".concat(surfaceId, "\u300D\u4E0D\u5C5E\u4E8E\u5F53\u524D\u5F71\u54CD\u8303\u56F4\u300C").concat(binding.title, "\u300D") };
        }
    };
    for (var _i = 0, selectedSurfaceIds_1 = selectedSurfaceIds; _i < selectedSurfaceIds_1.length; _i++) {
        var surfaceId = selectedSurfaceIds_1[_i];
        var state_3 = _loop_4(surfaceId);
        if (typeof state_3 === "object")
            return state_3.value;
    }
    return null;
}
function norm(s) {
    return String(s || "")
        .toLowerCase()
        .replace(/[#*_`]/g, "")
        .replace(/\s+/g, "")
        .replace(/[（(].*?[）)]/g, "");
}
/** 列表项「名称：说明」只取名称，避免把说明整段当成影响范围 */
function scopeOptionTitle(raw) {
    var t = String(raw || "").trim();
    if (!t)
        return "";
    // 「订单列表：支持筛选与导出…」→ 订单列表
    var colon = t.search(/[：:]/);
    if (colon > 0 && colon <= 40) {
        var left = t.slice(0, colon).trim();
        var right = t.slice(colon + 1).trim();
        if (left && right.length >= 4)
            t = left;
    }
    return t;
}
function isGenericScopeTitle(title) {
    var t = String(title || "")
        .replace(/[*_`]/g, "")
        .trim();
    return /^(背景|目标|背景与目标|影响范围|产品解决方案|功能说明|功能需求|数据需求|风险|待决|验收|非功能|附录|概述|目录|备注|说明)$/i.test(t);
}
/** 三件套是否都已有实质内容 */
function hasDesignTriad(docs) {
    var req = String(docs.requirements || "").trim();
    var prd = String(docs.prd || "").trim();
    var proto = String(docs.prototype || "").trim();
    if (req.length < 20 || prd.length < 20 || proto.length < 80)
        return false;
    // 原型至少像 HTML
    if (!/<(?:html|section|div|body)\b/i.test(proto) && proto.length < 200) {
        return false;
    }
    return true;
}
/**
 * 收集可选影响范围（与左侧目录同源）：
 * 1) 项目已有绑定目录时，以绑定目录为唯一事实来源；不能再混入 PRD 子章节
 * 未建立绑定目录时返回空；调用方必须提示“影响范围结构不完整”，
 * 不能在运行时重新解析 Markdown 或回退到第一个章节。
 */
function collectChangeScopeTitles(input) {
    var out = [];
    var seen = new Set();
    var push = function (raw) {
        var t = scopeOptionTitle(raw);
        if (!t || isGenericScopeTitle(t))
            return;
        if (t.length > 60)
            return;
        var key = norm(t);
        if (!key || seen.has(key))
            return;
        // 「需求排期看板」与「需求排期看板页」等同一条，避免确认表单出现两个选项
        if (out.some(function (existing) { return (0, impactScope_ts_1.titlesCompatibleForScope)(existing, t); }))
            return;
        seen.add(key);
        out.push(t);
    };
    // 左侧已经有目录时必须严格同源。否则一个绑定页面可能因 PRD 中还写了
    // 模块名、页面名、抽屉名，而在确认表单里被错误拆成多个影响范围。
    for (var _i = 0, _a = input.projectScopeTitles || []; _i < _a.length; _i++) {
        var t = _a[_i];
        push(t);
    }
    for (var _b = 0, _c = input.manualTitles || []; _b < _c.length; _b++) {
        var t = _c[_b];
        push(t);
    }
    return out;
}
/** 根据用户话，在「已有影响范围名」里预勾；不会从说明里造新选项 */
function guessScopesFromMessage(message, allScopes) {
    var msg = String(message || "");
    var msgNorm = norm(msg);
    if (!msgNorm || !allScopes.length)
        return [];
    var hits = [];
    for (var _i = 0, allScopes_1 = allScopes; _i < allScopes_1.length; _i++) {
        var title = allScopes_1[_i];
        var t = norm(title);
        if (!t || t.length < 2)
            continue;
        // 只认「话里提到了某个范围名」，不把整段说明当成范围
        if (msgNorm.includes(t)) {
            hits.push(title);
            continue;
        }
        var short = t
            .replace(/(小程序|移动端|web端|web|移动)$/i, "")
            .trim();
        if (short.length >= 2 && short !== t && msgNorm.includes(short)) {
            hits.push(title);
        }
    }
    return hits;
}
/** 根据用户话预选改动目标 */
function guessChangeTarget(message) {
    var m = String(message || "");
    var wantProto = /原型|页面|界面|按钮|弹窗|表单|列表|筛选项|交互|样式|布局|HTML/i.test(m);
    var wantPrd = /PRD|prd|文档|验收|字段说明|业务规则|流程说明|需求说明/i.test(m);
    if (wantProto && !wantPrd)
        return "prototype_only";
    if (wantPrd && !wantProto)
        return "prd_only";
    if (wantProto && wantPrd)
        return "both";
    // 修改模式的常规诉求优先落到可视原型；只有用户明确同时提到 PRD
    // 与原型时才联动修改，避免一个普通页面调整意外改写文档。
    return "prototype_only";
}
/**
 * 意图 = 修改需求时：服务端下发 change_scope（影响范围 + 改动范围）。
 * 闲聊 / 纯问答 / 新需求 discovery 不走这里。
 */
function shouldOfferChangeScopeForm(message, docs, projectScopeTitles, intentOverride) {
    var msg = String(message || "").trim();
    if (!msg || (0, chatTurnPolicy_js_1.isCommandUserMessage)(msg))
        return false;
    var scopeTitles = collectChangeScopeTitles({
        requirements: docs.requirements,
        prd: docs.prd,
        projectScopeTitles: projectScopeTitles,
    });
    if (!scopeTitles.length)
        return false;
    var intent = intentOverride !== null && intentOverride !== void 0 ? intentOverride : (0, chatTurnPolicy_js_1.classifyChatIntent)({
        message: msg,
        requirements: docs.requirements,
        prd: docs.prd,
        prototype: docs.prototype,
        scopeTitleCount: scopeTitles.length,
    });
    // 先完成规则/AI 意图识别，再判断是否只是短闲聊。否则「放到标题下方」
    // 这类简短但明确的操作会在识别为 modify 之前被提前拦掉。
    if ((0, runner_js_1.isLightweightChatBrief)(msg) && intent !== "modify")
        return false;
    return intent === "modify";
}
/** 生成助手回合里的 question-form 文本（不调模型） */
function lockedGenerationModesByScope(bindings, html) {
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html);
    var modes = {};
    var _loop_5 = function (binding) {
        var surface = surfaces.find(function (s) { return s.id === binding.surfaceId; });
        if (!surface)
            return "continue";
        modes[binding.title] = /\bdata-pm-builder\s*=\s*["']?1["']?/i.test(surface.html)
            ? "components" : "free";
    };
    for (var _i = 0, bindings_1 = bindings; _i < bindings_1.length; _i++) {
        var binding = bindings_1[_i];
        _loop_5(binding);
    }
    return modes;
}
function buildChangeScopeFormMessage(input) {
    var _a;
    var documentTitles = new Set((input.scopeBindings || [])
        .filter(function (binding) { return (0, studioPages_ts_1.isStudioDocumentPage)(binding); })
        .map(function (binding) { return String(binding.title || "").trim(); })
        .filter(Boolean));
    var titles = input.scopeTitles.filter(function (title) { return title.trim() && !documentTitles.has(title.trim()); });
    if (!input.projectWide && !titles.some(function (title) { return title.trim(); }))
        throw new Error("没有可用的影响范围，请先创建或恢复范围目录，不能生成空的修改表单");
    var guessed = ((_a = input.guessedScopes) === null || _a === void 0 ? void 0 : _a.filter(function (t) { return titles.includes(t); })) || [];
    var currentScope = titles.find(function (title) {
        return (0, impactScope_ts_1.titlesCompatibleForScope)(title, String(input.currentScopeTitle || ""));
    });
    // 页面当前范围是第一优先级；没有页面上下文时才用唯一项或话中明确提及项兜底。
    var defaults = currentScope
        ? [currentScope]
        : titles.length === 1
            ? titles
            : guessed;
    var lockedModesByScope = lockedGenerationModesByScope(input.scopeBindings || [], String(input.prototypeHtml || ""));
    var defaultLockedMode = defaults.map(function (title) { return lockedModesByScope[title]; }).find(Boolean);
    var target = input.guessedTarget || "prototype_only";
    var options = titles.map(function (t) { return ({
        label: t,
        value: t,
    }); });
    var allPrototypeChoices = (0, prototypeSafety_js_1.collectPrototypeSurfaceChoices)(String(input.prototypeHtml || ""));
    // 保留每个可选目录的独立选项，切换目录时 UI 同步切换；授权仍由服务端复核。
    var pendingChoiceIds = new Set();
    var choicesByScope = Object.fromEntries(titles.map(function (scopeTitle) {
        var choices = allPrototypeChoices.filter(function (choice) {
            return prototypeChoiceBelongsToDirectory(choice, scopeTitle, input.scopeBindings || [], allPrototypeChoices);
        });
        var binding = (input.scopeBindings || []).find(function (item) { return (0, impactScope_ts_1.titlesCompatibleForScope)(item.title, scopeTitle); });
        if (!choices.length && binding) {
            var id_1 = String(binding.surfaceId || "").trim() || "pending-scope:".concat(binding.scopeId);
            // 已存在但绑定冲突的节点不能冒充“待创建”。
            if (!allPrototypeChoices.some(function (choice) { return choice.id === id_1; })) {
                var kind = binding.surfaceKind === "modal" || binding.surfaceKind === "drawer" ? binding.surfaceKind : "screen";
                var kindLabel = kind === "modal" ? "待创建弹窗" : kind === "drawer" ? "待创建抽屉" : "待创建页面";
                choices.push({ id: id_1, label: "".concat(kindLabel, "\uFF5C").concat(binding.title), scope: binding.title, kind: kind, parentScreenId: binding.parentScreenId || null });
                pendingChoiceIds.add(id_1);
            }
        }
        return [scopeTitle, choices];
    }));
    var prototypeChoices = __spreadArray([], new Map((defaults.length ? defaults : titles)
        .flatMap(function (title) { return choicesByScope[title] || []; }).map(function (choice) { return [choice.id, choice]; })).values(), true);
    // Only a single available target is preselected; descriptions never guess or expand selection.
    var guessedPrototype = target !== "prd_only" && defaults.length > 0 && prototypeChoices.length === 1
        ? [prototypeChoices[0].id]
        : [];
    var body = {
        lang: "zh-CN",
        title: "确认修改范围",
        questions: __spreadArray(__spreadArray([], (input.projectWide ? [{ id: "newScopes", label: "新增影响范围", type: "textarea", required: false, placeholder: "填写需要新增的页面名称，一行一个" }] : []), true), [
            {
                id: "scopes",
                label: "影响范围",
                type: "select",
                required: true,
                maxSelections: input.projectWide ? 99 : titles.length === 1 ? 1 : 99,
                defaultValue: defaults,
                options: options,
            },
            {
                id: "changeTarget",
                label: "改动范围",
                type: "radio",
                required: true,
                defaultValue: target,
                options: [
                    { label: "只改原型", value: "prototype_only" },
                    { label: "只改 PRD", value: "prd_only" },
                    { label: "原型 & PRD 都改", value: "both" },
                ],
            },
            {
                id: "prototypeSurfaceIds",
                label: "原型修改范围",
                type: "select",
                required: false,
                maxSelections: Math.max.apply(Math, __spreadArray([1], Object.values(choicesByScope).map(function (choices) { return choices.length; }), false)),
                optionsByScope: Object.fromEntries(Object.entries(choicesByScope).map(function (_a) {
                    var title = _a[0], choices = _a[1];
                    return [title, choices.map(function (choice) { return ({ label: choice.label, value: choice.id }); })];
                })),
                defaultValue: guessedPrototype,
                options: prototypeChoices.map(function (choice) { return ({
                    label: choice.label,
                    value: choice.id,
                }); }),
            },
            {
                id: "generationMode",
                label: "生成模式",
                type: "radio",
                required: true,
                defaultValue: defaultLockedMode || "free",
                lockedModesByScope: lockedModesByScope,
                designDefaultsByScope: Object.fromEntries(titles.map(function (title) {
                    var binding = (input.scopeBindings || []).find(function (b) { return (0, impactScope_ts_1.titlesCompatibleForScope)(b.title, title); });
                    var exists = allPrototypeChoices.some(function (c) { return !pendingChoiceIds.has(c.id) && (0, impactScope_ts_1.titlesCompatibleForScope)(c.scope, title); });
                    return [title, { platform: (binding === null || binding === void 0 ? void 0 : binding.platform) === "mobile" ? "mobile" : "web", hasPrototype: exists }];
                })),
                options: [
                    {
                        label: "用系统组件生成",
                        value: "components",
                    },
                    {
                        label: "AI自由生成",
                        value: "free",
                    },
                ],
            },
            {
                id: "reasoningMode",
                label: "推理模式",
                type: "radio",
                required: false,
                defaultValue: "light",
                options: [{ label: "轻量", value: "light" }, { label: "全量", value: "full" }],
            },
            {
                id: "userIntent",
                label: "改动说明",
                type: "textarea",
                required: true,
                defaultValue: String(input.userMessage || "").replace(/(?:^|\n)本轮修改目标：(只改原型（prototype_only）|只改 PRD（prd_only）)。先确认授权页面和影响范围；保留范围外内容和已有交互。(?=\n|$)/g, "").trim(),
            },
        ], false),
    };
    return "\u597D\u7684\uFF0C\u5148\u786E\u8BA4\u8981\u6539\u54EA\u91CC\u3002\n\n<question-form id=\"change_scope\">\n".concat(JSON.stringify(body, null, 2), "\n</question-form>");
}
/** 解析 [form answers — change_scope] */
function parseChangeScopeFormAnswers(message) {
    var _a;
    var text = String(message || "");
    if (!text.startsWith("[form answers — change_scope]"))
        return null;
    var scopes = [];
    var prototypeSurfaceIds = [];
    var newScopes = [];
    // 兼容旧客户端/缺字段表单时也遵循当前产品默认值：只改原型。
    var changeTarget = "prototype_only";
    var userIntent = "";
    var reasoningMode;
    var visualStyle;
    var useStyleSkill = true;
    var generationMode = prototypeGenerationMode_js_1.DEFAULT_PROTOTYPE_GENERATION_MODE;
    // Keep multiline change instructions, including bullet lists, until another form field.
    var fieldLabel = /^(?:新增影响范围|newScopes|推理模式|reasoningMode|使用样式Skill|样式Skill|影响范围|scopes|原型修改范围|prototypeSurfaceIds|改动范围|changeTarget|生成模式|generationMode|改动说明|userIntent)$/;
    var readingIntent = false;
    var readingNewScopes = false;
    for (var _i = 0, _b = text.split("\n"); _i < _b.length; _i++) {
        var line = _b[_i];
        var candidate = line.match(/^\s*-\s*([^:：]+)[:：]\s*(.*)$/);
        if (readingNewScopes && (!candidate || !fieldLabel.test(candidate[1].trim()))) {
            newScopes = (0, projectChangeScopes_js_1.projectNewScopeTitles)(__spreadArray(__spreadArray([], newScopes, true), [line], false).join("\n"));
            continue;
        }
        readingNewScopes = Boolean(candidate && /^(?:新增影响范围|newScopes)$/.test(candidate[1].trim()));
        if (readingIntent && (!candidate || !fieldLabel.test(candidate[1].trim()))) {
            userIntent += "\n" + line;
            continue;
        }
        readingIntent = Boolean(candidate && /^(?:改动说明|userIntent)$/.test(candidate[1].trim()));
        var m = line.match(/^\s*-\s*([^:：]+)[:：]\s*(.+)\s*$/);
        if (!m)
            continue;
        var label = m[1].trim();
        var value = m[2].trim();
        if (value === "(skipped)")
            continue;
        if (label === "推理模式" || label === "reasoningMode") {
            var valueId = ((_a = value.match(/\[value:\s*([^\]]+)\]/)) === null || _a === void 0 ? void 0 : _a[1]) || value;
            reasoningMode = valueId === "full" || valueId === "全量" ? "full" : "light";
        }
        else if (label === "使用样式Skill") {
            useStyleSkill = true; // Legacy yes/no field no longer disables the required style.
        }
        else if (label === "样式Skill") {
            try {
                var style = JSON.parse(value);
                if (typeof style.id === "string" && typeof style.name === "string" && (style.prompt === undefined || typeof style.prompt === "string" && style.prompt.length <= 120000)) {
                    visualStyle = { id: style.id, name: style.name, prompt: style.prompt || "" };
                }
            }
            catch ( /* legacy or malformed optional style */_c) { /* legacy or malformed optional style */ }
        }
        else if (label === "新增影响范围" || label === "newScopes") {
            newScopes = (0, projectChangeScopes_js_1.projectNewScopeTitles)(value);
        }
        else if (label === "影响范围" || label === "scopes") {
            // "A [value: A], B [value: B]" 或 "A, B"
            var parts = value.split(",").map(function (x) { return x.trim(); }).filter(Boolean);
            for (var _d = 0, parts_1 = parts; _d < parts_1.length; _d++) {
                var p = parts_1[_d];
                var vm = p.match(/\[value:\s*([^\]]+)\]/);
                var title = ((vm === null || vm === void 0 ? void 0 : vm[1]) || p.replace(/\s*\[value:[^\]]+\]/, "")).trim();
                if (title)
                    scopes.push(title);
            }
        }
        else if (label === "原型修改范围" ||
            label === "prototypeSurfaceIds") {
            var parts = value.split(",").map(function (x) { return x.trim(); }).filter(Boolean);
            for (var _e = 0, parts_2 = parts; _e < parts_2.length; _e++) {
                var p = parts_2[_e];
                var vm = p.match(/\[value:\s*([^\]]+)\]/);
                var id = ((vm === null || vm === void 0 ? void 0 : vm[1]) || p.replace(/\s*\[value:[^\]]+\]/, "")).trim();
                if (id && !prototypeSurfaceIds.includes(id))
                    prototypeSurfaceIds.push(id);
            }
        }
        else if (label === "改动范围" || label === "changeTarget") {
            var vm = value.match(/\[value:\s*([^\]]+)\]/);
            var v = ((vm === null || vm === void 0 ? void 0 : vm[1]) || value).trim();
            if (v === "prototype_only" || /只改原型/.test(value)) {
                changeTarget = "prototype_only";
            }
            else if (v === "prd_only" || /只改\s*PRD/i.test(value)) {
                changeTarget = "prd_only";
            }
            else {
                changeTarget = "both";
            }
        }
        else if (label === "生成模式" || label === "generationMode") {
            var vm = value.match(/\[value:\s*([^\]]+)\]/);
            generationMode = (0, prototypeGenerationMode_js_1.normalizePrototypeGenerationMode)((vm === null || vm === void 0 ? void 0 : vm[1]) || value);
        }
        else if (label === "改动说明" || label === "userIntent") {
            userIntent = value;
        }
    }
    if (!userIntent.trim()) {
        // 兜底：整段去掉表单头
        userIntent = text
            .replace(/^\[form answers — change_scope\]\s*/i, "")
            .trim();
    }
    for (var _f = 0, newScopes_1 = newScopes; _f < newScopes_1.length; _f++) {
        var title = newScopes_1[_f];
        if (!scopes.includes(title))
            scopes.push(title);
    }
    if (!scopes.length || !userIntent.trim())
        return null;
    // Missing legacy selection is resolved to the platform default by the route.
    return __assign(__assign(__assign(__assign(__assign(__assign({ scopes: scopes }, (newScopes.length ? { newScopes: newScopes } : {})), { prototypeSurfaceIds: prototypeSurfaceIds }), (reasoningMode ? { reasoningMode: reasoningMode } : {})), { changeTarget: changeTarget, useStyleSkill: useStyleSkill, userIntent: userIntent.trim() }), (changeTarget !== "prd_only" && visualStyle ? { visualStyle: visualStyle } : {})), { generationMode: generationMode });
}
/** 没选样式 Skill 时：已有原型页沿用该页样式；还没有页面才让 AI 灵活设计。 */
function visualDesignInstruction(plan) {
    return plan.changeTarget === "prd_only" ? "" : "【视觉设计方式】默认引用对应端的样式 Skill；本轮只应用到授权组件及描述涉及的改动，不代表全页换肤授权。缺失组件或字段使用同端官方样式补充，用户明确要求优先。";
}
/** 表单确认后，改写成给 Agent 的结构化指令 */
function formatScopedChangeMessage(plan) {
    var targetLabel = plan.changeTarget === "prototype_only"
        ? "只改原型"
        : plan.changeTarget === "prd_only"
            ? "只改 PRD"
            : "原型与 PRD 一起改";
    var generationMode = plan.generationMode || prototypeGenerationMode_js_1.DEFAULT_PROTOTYPE_GENERATION_MODE;
    var scopeList = plan.scopes.map(function (s, i) { return "".concat(i + 1, ". ").concat(s); }).join("\n");
    var scopePlatformList = plan.scopes
        .map(function (scope, i) {
        var _a;
        var platform = (_a = plan.scopePlatforms) === null || _a === void 0 ? void 0 : _a[scope];
        var label = platform === "mobile"
            ? "移动端（mobile）"
            : platform === "web"
                ? "Web端（web）"
                : "未标注（保持正式原型现状）";
        return "".concat(i + 1, ". ").concat(scope, "\uFF1A").concat(label);
    })
        .join("\n");
    var hasMobileScope = plan.scopes.some(function (scope) { var _a; return ((_a = plan.scopePlatforms) === null || _a === void 0 ? void 0 : _a[scope]) === "mobile"; });
    var selectedPrototypeSurfaceIds = plan.prototypeSurfaceIds || [];
    var prototypeSurfaceList = selectedPrototypeSurfaceIds.length
        ? selectedPrototypeSurfaceIds.map(function (id, i) { return "".concat(i + 1, ". ").concat(id); }).join("\n")
        : "按已确认影响范围定位全部所属原型代码，再根据改动说明修改；禁止修改其它影响范围";
    var artifactRules = [];
    if (plan.changeTarget === "prd_only" ||
        plan.changeTarget === "both") {
        artifactRules.push("- \u8F93\u51FA <artifact type=\"prd\">\uFF1A\u53EA\u66F4\u65B0\u4E0B\u5217\u5F71\u54CD\u8303\u56F4\u5BF9\u5E94\u7684 `##`/`###` \u7AE0\u8282\uFF08\u6807\u9898\u6587\u5B57\u987B\u4E00\u81F4\uFF09\uFF1B\u5176\u5B83\u7AE0\u8282\u4E0D\u8981\u5220\u6539\u3002\u53EF\u53EA\u8F93\u51FA\u5F85\u66F4\u65B0\u7AE0\u8282\u3002");
    }
    if (plan.changeTarget === "prototype_only" ||
        plan.changeTarget === "both") {
        artifactRules.push(plan.prototypeDelivery === "artifact"
            ? "- ".concat(systemSkillContracts_js_1.SIMPLE_PROTOTYPE_PRESENTATION_RULE, "\u4E0D\u8981\u8FD4\u56DE prototype-operations\uFF0C\u4E5F\u4E0D\u8981\u91CD\u5199\u6574\u4EFD\u539F\u578B\uFF0C\u4E0D\u8981\u4EA4\u7ED8\u5236\u51FD\u6570\u3002<artifact type=\"prototype\"> \u91CC\u53EA\u653E\u88AB\u70B9\u540D\u7684\u6839\u8282\u70B9\uFF0C\u628A\u8981\u770B\u89C1\u7684\u5185\u5BB9\u548C\u70B9\u51FB\u4E8B\u4EF6\u76F4\u63A5\u5199\u8FDB\u53BB\u3002\u6839\u6807\u7B7E\u3001id\u3001data-scope \u548C\u6839 class \u4FDD\u6301\u539F\u6837\u3002\u6CA1\u70B9\u540D\u7684\u9875\u9762\u548C\u5F39\u7A97\u4E0D\u8981\u8F93\u51FA\u3002")
            : plan.prototypeDelivery === "source"
                ? "- \u672C\u8F6E\u76F4\u63A5\u4FEE\u6539\u9694\u79BB\u7684 prototype.html\u3002\u4E0D\u8981\u5728\u56DE\u590D\u4E2D\u8FD4\u56DE prototype HTML \u6216 prototype-operations\u3002"
                : "- \u65E2\u6709\u539F\u578B\u5FC5\u987B\u6309\u670D\u52A1\u7AEF\u968F\u540E\u9644\u52A0\u7684 <artifact type=\"prototype-operations\"> \u4E8B\u52A1\u534F\u8BAE\u63D0\u4EA4\u6700\u5C0F\u64CD\u4F5C\uFF1B\u4E0D\u8981\u76F4\u63A5\u8FD4\u56DE\u6574\u9875 prototype HTML\u3002", "- \u7531 AI \u5224\u65AD\u6837\u5F0F\u5F71\u54CD\u8303\u56F4\uFF0C\u4FDD\u7559\u8303\u56F4\u5916\u5916\u89C2\u4E0E\u65E2\u6709\u7EA7\u8054\uFF0C\u4E0D\u4EE5 style \u6807\u7B7E\u6570\u91CF\u6216\u9009\u62E9\u5668\u5199\u6CD5\u9650\u5236\u5B9E\u73B0\uFF1B\u7981\u6B62\u6539\u5199 switchScreen \u7B49\u516C\u5171\u811A\u672C\uFF1B\u7981\u6B62\u5408\u5E76\u6216\u5220\u9664\u300C\u5F00\u542F SN / \u672A\u5F00\u542F SN\u300D\u7B49\u914D\u5BF9\u9875\u4E0E data-pm-embedded \u5185\u5D4C\u9875\u3002", "- \u5E26 data-pm-block-id \u7684\u7EC4\u4EF6\u53EA\u505A\u5916\u79D1\u66F4\u65B0\uFF1B\u65E0\u6807\u8BB0\u7684 AI HTML \u6B63\u6587\u5FC5\u987B\u4FDD\u7559\u3002", "- \u670D\u52A1\u7AEF\u4F1A\u6309\u5F71\u54CD\u8303\u56F4\u5916\u79D1\u5408\u5E76\u5E76\u505A\u843D\u5E93\u524D\u6821\u9A8C\uFF1B\u82E5\u4F60\u6539\u574F\u5176\u5B83\u5C4F\uFF0C\u672C\u6B21\u539F\u578B\u4E0D\u4F1A\u4FDD\u5B58\u3002", plan.prototypeDelivery === "artifact"
            ? "- \u3010\u65E2\u6709\u539F\u578B\u7F16\u8F91\u5951\u7EA6\u3011\u4EE5\u670D\u52A1\u7AEF\u9644\u5E26\u7684\u6B63\u5F0F\u76EE\u6807\u8868\u9762\u4E3A\u5E95\u7A3F\u505A\u5C40\u90E8\u4FEE\u6539\u3002\u9875\u9762\u548C\u4EA4\u4E92\u6309\u9875\u9762\u5448\u73B0\u786C\u6027\u89C4\u5219\u76F4\u63A5\u5199\u5728\u6839\u8282\u70B9\u4E0A\u3002\u4E0D\u8981\u91CD\u5199\u6574\u4EFD\u539F\u578B\uFF0C\u4E0D\u8981\u8F93\u51FA html/head/body\uFF0C\u4E0D\u5F97\u91CD\u753B\u672A\u6388\u6743\u9875\u9762\uFF0C\u4E0D\u5F97\u8FD4\u56DE\u6574\u5C4F\u7EC4\u4EF6 JSON\uFF0C\u4E5F\u4E0D\u8981\u8FD4\u56DE prototype-operations\u3002"
            : "- \u3010\u65E2\u6709\u539F\u578B\u7F16\u8F91\u5951\u7EA6\u3011\u65E0\u8BBA\u9009\u62E9\u54EA\u79CD\u751F\u6210\u6A21\u5F0F\uFF0C\u90FD\u5FC5\u987B\u4EE5\u670D\u52A1\u7AEF\u9644\u5E26\u7684\u6B63\u5F0F\u76EE\u6807\u8868\u9762\u4E3A\u57FA\u7EBF\u751F\u6210\u7CBE\u786E\u64CD\u4F5C\uFF1B\u751F\u6210\u6A21\u5F0F\u53EA\u51B3\u5B9A\u65B0\u63D2\u5165\u7EC4\u4EF6\u7684\u6765\u6E90\uFF0C\u4E0D\u5F97\u91CD\u753B\u672A\u6388\u6743\u9875\u9762\uFF0C\u4E0D\u5F97\u8FD4\u56DE\u6574\u5C4F\u7EC4\u4EF6 JSON\u3002", "- \u65B0\u589E\u5217\u8868\u5B57\u6BB5\u65F6\uFF0C\u5FC5\u987B\u540C\u65F6\u65B0\u589E\u8868\u5934\u53CA\u6BCF\u6761\u73B0\u6709\u793A\u4F8B\u8BB0\u5F55\u5BF9\u5E94\u7684\u5355\u5143\u683C\u548C\u503C\uFF1B\u4E0D\u80FD\u53EA\u589E\u52A0\u8868\u5934\u3002\u5B57\u6BB5\u987A\u5E8F\u3001\u5217\u5B9A\u4E49\u3001\u6570\u636E\u6E90\u548C\u884C\u6E32\u67D3\u4FDD\u6301\u4E00\u81F4\uFF08\u542B\u52A8\u6001\u6E32\u67D3\u3001\u67E5\u8BE2\u5237\u65B0\u53CA\u65B0\u589E/\u7F16\u8F91\u540E\u7684\u884C\uFF09\u3002\u6839\u636E\u5B57\u6BB5\u542B\u4E49\u63D0\u4F9B\u5408\u7406\u3001\u7C7B\u578B\u4E00\u81F4\u7684\u793A\u4F8B\u503C\uFF1B\u65E0\u6CD5\u786E\u5B9A\u7684\u503C\u4F7F\u7528\u660E\u786E\u7684\u201C\u5F85\u8865\u5145\u201D\u5360\u4F4D\uFF0C\u4E0D\u628A\u793A\u4F8B\u5F53\u4F5C\u771F\u5B9E\u4E1A\u52A1\u6570\u636E\u3002\u540C\u6B65\u8C03\u6574\u76F8\u5173 colspan\uFF0C\u4FDD\u6301\u8868\u5934\u4E0E\u6570\u636E\u5217\u5BF9\u9F50\uFF0C\u4E0D\u4FEE\u6539\u65E0\u5173\u5B57\u6BB5\u3002", "- \u6839\u8868\u9762\u7684 data-pm-platform \u662F\u7A33\u5B9A\u5E73\u53F0\u8EAB\u4EFD\uFF1A\u5FC5\u987B\u6CBF\u7528\u6B63\u5F0F\u6E90\u7801\u4E2D\u7684 web/mobile \u503C\uFF0C\u7981\u6B62\u5220\u9664\u3001\u6539\u5199\u6216\u628A\u79FB\u52A8\u7AEF\u8868\u9762\u964D\u7EA7\u6210 Web\u3002");
        if (hasMobileScope) {
            artifactRules.push("- \u3010\u79FB\u52A8\u7AEF\u5951\u7EA6\u3011\u672C\u8F6E\u5305\u542B\u79FB\u52A8\u7AEF\u5F71\u54CD\u8303\u56F4\uFF1A\u4F7F\u7528\u624B\u673A\u5355\u5217\u5E03\u5C40\u3001\u79FB\u52A8\u7AEF\u6807\u9898/\u8FD4\u56DE/\u5E95\u680F\u5BFC\u822A\u4E0E\u89E6\u63A7\u5C3A\u5BF8\uFF1B\u7981\u6B62\u751F\u6210\u684C\u9762\u4FA7\u680F\u3001\u5BBD\u8868\u683C\u58F3\u6216\u56FA\u5B9A PC \u5BBD\u5EA6\u3002", "- \u65B0\u589E\u5728\u79FB\u52A8\u7AEF\u5BBF\u4E3B\u9875\u4E0B\u7684\u8BE6\u60C5\u3001\u7F16\u8F91\u3001\u65B0\u5EFA\u3001\u5F39\u7A97\u548C\u62BD\u5C49\u5FC5\u987B\u7EE7\u627F mobile \u5E73\u53F0\uFF0C\u4E0D\u5F97\u5199\u6210 web\u3002");
        }
        if (generationMode === "free") {
            artifactRules.push("- \u3010\u81EA\u7531\u751F\u6210\u843D\u70B9\u3011\u53EA\u753B\u4E0A\u9762\u5217\u51FA\u7684\u5F71\u54CD\u8303\u56F4\uFF1B\u5DF2\u6709 .screen/.modal/.drawer \u6309\u7A33\u5B9A id \u4E0E\u6B63\u5F0F\u7A3F\u5BBF\u4E3B\u5F52\u5C5E\u5B9A\u4F4D\uFF0C\u4FDD\u7559\u65E7 data-scope \u5373\u53EF\uFF1B\u65B0\u5EFA\u8868\u9762\u586B\u5199\u5F53\u524D\u8303\u56F4\u540D\u5E76\u7ED1\u5B9A\u5BBF\u4E3B id\uFF1B\u5408\u5E76\u540E\u9884\u89C8\u505C\u5728\u8FD9\u4E9B\u8303\u56F4\u4E0A\uFF0C\u4E0D\u8981\u6574\u7AD9\u91CD\u753B\u3002", "- \u9ED8\u8BA4\u6837\u5F0F\u5F15\u7528\u53EA\u63D0\u4F9B\u5F53\u524D\u4EFB\u52A1\u6240\u9700\u7684\u7EC4\u4EF6\u89C4\u8303\uFF0C\u4E0D\u4EE3\u8868\u6574\u9875\u6362\u80A4\u6388\u6743\u3002\u6309\u7A33\u5B9A ID \u548C\u7528\u6237\u63CF\u8FF0\u4FEE\u6539\u70B9\u540D\u7EC4\u4EF6\uFF1B\u4FDD\u7559\u672A\u70B9\u540D\u7684 DOM\u3001CSS \u4E0E\u4E1A\u52A1\u3002\u53EA\u6709\u7528\u6237\u660E\u786E\u8981\u6C42\u6574\u9875\u91CD\u8BBE\u8BA1\u624D\u53EF\u8C03\u6574\u6240\u9009\u6574\u9875\u7684\u89C6\u89C9\u5E03\u5C40\u3002\u5173\u8054 ID \u4EC5\u7528\u4E8E\u8BC6\u522B\u6837\u5F0F\u53CA\u4EA4\u4E92\u4F9D\u8D56\uFF0C\u4E0D\u81EA\u52A8\u6269\u5C55\u5199\u5165\u8303\u56F4\u3002");
        }
    }
    if (plan.changeTarget === "prototype_only") {
        artifactRules.push("- \u4E0D\u8981\u8F93\u51FA PRD artifact\u3002");
    }
    if (plan.changeTarget === "prd_only") {
        artifactRules.push("- \u4E0D\u8981\u8F93\u51FA\u539F\u578B artifact\u3002");
    }
    return "[change \u2014 scoped]\n\u6539\u52A8\u76EE\u6807\uFF1A".concat(plan.changeTarget, "\uFF08").concat(targetLabel, "\uFF09\n\u751F\u6210\u6A21\u5F0F\uFF1A").concat(generationMode, "\uFF08").concat((0, prototypeGenerationMode_js_1.generationModeLabel)(generationMode), "\uFF09\n\u5F71\u54CD\u8303\u56F4\uFF08\u4EC5\u6539\u8FD9\u4E9B\uFF09\uFF1A\n").concat(scopeList, "\n\n\u5F71\u54CD\u8303\u56F4\u7AEF\u7C7B\u578B\uFF08\u4EE5 scope_bindings \u4E3A\u51C6\uFF09\uFF1A\n").concat(scopePlatformList, "\n\n\u539F\u578B\u4FEE\u6539\u8303\u56F4\uFF08\u7A33\u5B9A surface id\uFF0C\u4EC5\u6539\u8FD9\u4E9B\uFF09\uFF1A\n").concat(prototypeSurfaceList, "\n\n\u7528\u6237\u8981\u6C42\uFF1A\n").concat(plan.userIntent, "\n\n").concat(visualDesignInstruction(plan), "\n\n").concat(plan.changeTarget !== "prd_only" && plan.visualStyle ? "\u3010\u89C6\u89C9\u6837\u5F0F\u6A21\u7248\u3011".concat(plan.visualStyle.name, "\n\u4EE5\u4E0B\u4E3A\u7528\u6237\u672C\u8F6E\u660E\u786E\u9009\u62E9\u7684\u6837\u5F0F\u3002\u7EC4\u4EF6\u4E13\u5C5E\u89C4\u5219\u4F18\u5148\u4E8E\u57FA\u7840\u98CE\u683C\u53CA\u65E7\u539F\u578B Skill \u4E2D\u7684\u9ED8\u8BA4\u89C6\u89C9\u63CF\u8FF0\uFF1B\u7528\u6237\u672C\u8F6E\u660E\u786E\u8981\u6C42\u4F18\u5148\u3002\u4EC5\u5E94\u7528\u4E8E\u6388\u6743\u4FEE\u6539\u8303\u56F4\uFF0C\u4E0D\u6839\u636E\u6837\u5F0F\u793A\u4F8B\u65B0\u589E\u4E1A\u52A1\u5B57\u6BB5\u6216\u9875\u9762\u3002\n").concat(plan.visualStyle.prompt, "\n\u3010\u89C6\u89C9\u6837\u5F0F\u6A21\u7248\u7ED3\u675F\u3011") : "", "\n\n\u3010\u786C\u6027\u8303\u56F4\u3011\n").concat(artifactRules.join("\n"), "\n- \u5148\u7528\u4E00\u4E24\u53E5\u4E2D\u6587\u8BF4\u660E\u6539\u4E86\u4EC0\u4E48\uFF0C\u518D\u8F93\u51FA artifact\u3002\n- \u4E0D\u8981\u7528 markdown \u4EE3\u7801\u56F4\u680F\u5305\u88F9\u6574\u4E2A artifact\u3002");
}
/** 只保留选定影响范围的 PRD 章节，供提示词使用 */
function slicePrdForScopes(prd, scopes) {
    var sections = (0, prdMerge_js_1.listPrdSections)(prd || "");
    if (!sections.length || !scopes.length) {
        return String(prd || "");
    }
    var picked = [];
    var _loop_6 = function (want) {
        var w = norm(want);
        var hit = sections.find(function (s) { return norm(s.title) === w; }) ||
            sections.find(function (s) {
                return norm(s.title).includes(w) || w.includes(norm(s.title));
            });
        if (hit)
            picked.push(hit.markdown);
    };
    for (var _i = 0, scopes_1 = scopes; _i < scopes_1.length; _i++) {
        var want = scopes_1[_i];
        _loop_6(want);
    }
    if (!picked.length)
        return String(prd || "");
    return picked.join("\n\n");
}
/** Never present an empty authorization selector or fabricate a target from prose. */
function emptyChangeScopeAction(input) {
    if (input.scopeTitles.some(function (title) { return title.trim(); }))
        return null;
    return [input.requirements, input.prd, input.prototype].some(function (value) { return String(value || '').trim(); }) ? 'repair' : 'create';
}

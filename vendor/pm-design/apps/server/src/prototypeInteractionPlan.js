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
exports.parseInteractionDecision = parseInteractionDecision;
exports.interactionInventory = interactionInventory;
exports.resolveInteractionPlan = resolveInteractionPlan;
exports.validateInteractionPlan = validateInteractionPlan;
exports.inspectPlannedInteractionControls = inspectPlannedInteractionControls;
exports.aiManagedInteractionPlan = aiManagedInteractionPlan;
exports.interactionPlanPrompt = interactionPlanPrompt;
var node_crypto_1 = require("node:crypto");
var prototypeInteractionTargets_js_1 = require("./prototypeInteractionTargets.js");
var parse5_1 = require("parse5");
var attr = function (n, k) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
var text = function (n) { return n.nodeName === '#text' ? n.value : ['script', 'style'].includes(n.tagName) ? '' : (n.childNodes || []).map(text).join(''); };
var clean = function (s) { return s.replace(/\s+/g, ' ').trim(); };
function parseInteractionDecision(value) {
    if (!value || !['static', 'interactive', 'preserve'].includes(value.mode) || !Array.isArray(value.required) || !Array.isArray(value.removals))
        return;
    var valid = function (v) { return v && typeof v.label === 'string' && v.label.trim() && ['surfaceId', 'triggerId', 'targetId', 'value'].every(function (k) { return v[k] === undefined || typeof v[k] === 'string'; }); };
    if (value.required.some(function (v) { return !valid(v) || !['click', 'hover', 'input', 'change', 'submit'].includes(v.event) || typeof v.description !== 'string' || v.targetState !== undefined && !['visible', 'hidden'].includes(v.targetState) || v.expectChange !== undefined && typeof v.expectChange !== 'boolean'; }) || value.removals.some(function (v) { return !valid(v) || typeof v.surfaceId !== 'string' || !v.surfaceId; }))
        return;
    if (value.required.some(function (v) { return v.setup !== undefined && (!Array.isArray(v.setup) || v.setup.some(function (step) { return !valid(step) || !['click', 'hover', 'input', 'change'].includes(step.event); })); }))
        return;
    if (value.mode !== 'interactive' && value.required.length || value.mode === 'interactive' && !value.required.length)
        return;
    return { mode: value.mode, required: value.required.map(function (v) { return (__assign({ label: v.label.trim(), event: v.event, description: v.description }, Object.fromEntries(['surfaceId', 'triggerId', 'targetId', 'value', 'targetState', 'expectChange', 'setup'].filter(function (k) { return v[k] !== undefined; }).map(function (k) { return [k, v[k]]; })))); }), removals: value.removals.map(function (v) { return (__assign({ surfaceId: v.surfaceId, label: v.label.trim() }, (v.triggerId ? { triggerId: v.triggerId } : {}))); }) };
}
/** Record authored controls, including delegated bindings. No generated behaviors. */
function interactionInventory(html) {
    var root = (0, parse5_1.parse)(html), scripts = __spreadArray([], html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), true).map(function (m) { return m[1]; }).join('\n');
    var delegated = /addEventListener\s*\(\s*['"](?:click|change|input|submit|mouseover|mouseenter)['"]|\.on(?:click|change|input|submit|mouseover|mouseenter)\s*=|\[['"]on(?:click|change|input|submit|mouseover|mouseenter)['"]\]\s*=/.test(scripts);
    var result = [];
    function walk(n, surfaceId, scope) {
        if (surfaceId === void 0) { surfaceId = ''; }
        if (scope === void 0) { scope = ''; }
        if (/(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr(n, 'class')) || attr(n, 'role') === 'dialog' || attr(n, 'data-parent-screen')) {
            surfaceId = attr(n, 'id') || surfaceId;
            scope = attr(n, 'data-scope') || scope;
        }
        if (['script', 'style', 'template'].includes(n.tagName))
            return;
        var href = n.tagName === 'a' ? attr(n, 'href') : '';
        var targetId = attr(n, 'data-pm-target') || attr(n, 'data-target') || attr(n, 'aria-controls') || (href.startsWith('#') ? href.slice(1) : '');
        var inline = (n.attrs || []).find(function (a) { return /^on(?:click|change|input|submit|mouseover|mouseenter)$/.test(a.name); });
        var control = ['button', 'a', 'input', 'select', 'textarea'].includes(n.tagName) || attr(n, 'role') === 'button';
        if (surfaceId && (inline || targetId || href || delegated && control))
            result.push({ surfaceId: surfaceId, scope: scope, triggerId: attr(n, 'id'), label: clean(attr(n, 'aria-label') || text(n) || attr(n, 'placeholder') || attr(n, 'name')), targetId: targetId, event: (inline === null || inline === void 0 ? void 0 : inline.name.slice(2)) || 'click', inline: !!inline, binding: (inline === null || inline === void 0 ? void 0 : inline.value) || href || '' });
        for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            walk(child, surfaceId, scope);
        }
    }
    walk(root);
    return result;
}
function resolveInteractionPlan(decision, base, ids, scopes) {
    var recognition = decision ? 'ai' : 'unavailable';
    decision || (decision = { mode: 'preserve', required: [], removals: [] });
    var baseline = interactionInventory(base), doc = (0, prototypeInteractionTargets_js_1.interactionDocument)(base), allowed = new Set(ids.flatMap(function (id) { return __spreadArray([], doc.ownedIds(id), true); }));
    var authorized = function (id) { return allowed.has(id) || !ids.length && doc.nodes.some(function (item) { return attr(item, 'id') === id && scopes.includes(attr(item, 'data-scope')); }); };
    // AI cannot authorize deleting controls from other surfaces.
    var removals = decision.removals.filter(function (item) { return authorized(item.surfaceId); });
    var existingIds = new Set(__spreadArray([], base.matchAll(/\bid=["']([^"']+)["']/g), true).map(function (match) { return match[1]; }));
    var required = decision.required.filter(function (item) { return !item.surfaceId || !existingIds.has(item.surfaceId) || authorized(item.surfaceId); });
    if (decision.mode === 'interactive' && !required.length)
        return { mode: 'preserve', required: [], removals: removals, baseline: baseline, recognition: 'unavailable' };
    var planId = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ decision: decision, required: required, removals: removals, baseline: baseline, ids: ids, scopes: scopes })).digest('hex').slice(0, 20);
    return __assign(__assign({}, decision), { required: required, removals: removals, baseline: baseline, recognition: recognition, planId: planId });
}
function sameControl(a, b) { return (!b.surfaceId || a.surfaceId === b.surfaceId) && (b.triggerId ? a.triggerId === b.triggerId : a.label === b.label); }
function validateInteractionPlan(html, plan, options) {
    if (options === void 0) { options = {}; }
    if (!plan)
        return null;
    var current = interactionInventory(html);
    var _loop_1 = function (old) {
        if (plan.removals.some(function (item) { return sameControl(old, item); }))
            return "continue";
        if (!current.some(function (item) { return (sameControl(item, old) || !old.triggerId && item.surfaceId === old.surfaceId && (!!old.targetId && item.targetId === old.targetId || !!old.binding && item.binding === old.binding)) && (item.event === old.event || plan.required.some(function (change) { return sameControl(old, change); })) && (!old.targetId || item.targetId === old.targetId || plan.required.some(function (change) { return sameControl(old, change); })); }))
            return { value: "\u5DF2\u6709\u4EA4\u4E92\u4FDD\u62A4\u5931\u8D25\uFF1A\u300C".concat(old.label || old.triggerId, "\u300D\u7684\u5165\u53E3\u6216\u7ED1\u5B9A\u88AB\u79FB\u9664\uFF08").concat(old.surfaceId, "\uFF09\uFF1B\u8BF7\u4FDD\u7559\u672A\u6388\u6743\u4FEE\u6539\u7684\u4EA4\u4E92") };
    };
    for (var _i = 0, _a = plan.baseline; _i < _a.length; _i++) {
        var old = _a[_i];
        var state_1 = _loop_1(old);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    var issue = inspectPlannedInteractionControls(html, plan).find(function (issue) { return !options.deferControlResolution || issue.outcome === 'failed'; });
    if (issue)
        return (0, prototypeInteractionTargets_js_1.interactionIssueMessage)(issue);
    return null;
}
/** Dynamic controls and ambiguous labels are resolved against the live DOM, not guessed here. */
function inspectPlannedInteractionControls(html, plan) {
    if (!plan)
        return [];
    var doc = (0, prototypeInteractionTargets_js_1.interactionDocument)(html), issues = [];
    for (var _i = 0, _a = plan.required; _i < _a.length; _i++) {
        var item = _a[_i];
        if (item.surfaceId && !doc.byId.has(item.surfaceId)) {
            issues.push({ code: 'INTERACTION_SURFACE_UNRESOLVED', outcome: 'unverifiable', phase: 'source', surfaceId: item.surfaceId, label: item.label, reason: '缺少目标页面 ' + item.surfaceId });
            continue;
        }
        var matches = doc.controls(item);
        if (!matches.length)
            issues.push({ code: 'INTERACTION_CONTROL_UNRESOLVED', outcome: 'unverifiable', phase: 'source', surfaceId: item.surfaceId, label: item.label, reason: '缺少「' + item.label + '」入口，需检查关联弹窗、动态控件或定位信息' });
        else if (matches.length > 1 && new Set(matches.map(function (m) { return m.binding ? m.binding + '|' + m.targetId : m.path; })).size > 1)
            issues.push({ code: 'INTERACTION_CONTROL_AMBIGUOUS', outcome: 'unverifiable', phase: 'source', surfaceId: item.surfaceId, label: item.label, reason: '同名入口无法唯一定位，请补充 triggerId 或前置操作' });
        if (item.targetId && !doc.byId.has(item.targetId))
            issues.push({ code: 'INTERACTION_TARGET_UNRESOLVED', outcome: 'unverifiable', phase: 'source', surfaceId: item.surfaceId, label: item.label, reason: '目标 ' + item.targetId + ' 尚未出现在静态源码，需运行后确认' });
    }
    return issues;
}
/** In AI file editing, old controls inside the authorized surfaces may migrate or be removed.
 * Keep all outside baseline checks; never expand authority from candidate markup. */
function aiManagedInteractionPlan(plan, authorizedIds) {
    var ids = new Set(authorizedIds);
    return __assign(__assign({}, plan), { management: 'ai', baseline: plan.baseline.filter(function (item) { return !ids.has(item.surfaceId); }), required: plan.required.filter(function (item) { return !item.surfaceId || !ids.has(item.surfaceId); }), removals: plan.removals.filter(function (item) { return !ids.has(item.surfaceId); }) });
}
function interactionPlanPrompt(plan) {
    if (!plan)
        return '';
    if (plan.management === 'ai')
        return '【AI 自主交互处理】结合本轮用户要求和完整上下文，自行判断授权范围内旧入口的保留、迁移、合并、替换或删除，不要求填写交互变更计划。迁移呈现方式时同步处理入口、返回、遮罩、数据绑定及脚本，验证真实操作结果；本轮明确删除的入口不应被恢复，未涉及的功能必须保留。范围外交互仍受原有保护。';
    if (plan.recognition === 'unavailable')
        return '【交互识别降级】本轮未获得有效交互识别结果：保留已有交互及用户原始要求，不自动增加通用交互验收项目；新增交互尚未完成计划验证，不能声称全部交互已验证。';
    return ['【本轮交互计划：优先于通用“有操作必有交互”规则】', JSON.stringify({ planId: plan.planId, recognition: plan.recognition || 'ai', mode: plan.mode, required: plan.required, removals: plan.removals }),
        plan.mode === 'static' ? '本轮只生成静态呈现，不因页面含按钮就新增脚本、弹窗或业务交互。' : plan.mode === 'preserve' ? '本轮不新增交互，只完成授权内容并保留已有交互。' : '仅根据本轮 required 实现或修改交互，保留完整业务描述；未列出的控件不强制补交互。',
        '已有交互默认全部保留（包括范围外页面和共享脚本），removals 列明的需求内旧入口允许移除、迁移或替换（包括字段统一与交互合并），不要求保留旧绑定；需求外入口必须保留；识别清单未列出不代表允许删除。不得以删除脚本或事件绑定规避校验。',
        '已有交互记录：' + JSON.stringify(plan.baseline)].join('\n');
}

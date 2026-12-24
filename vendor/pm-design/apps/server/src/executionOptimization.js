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
exports.withExecutionOptimization = withExecutionOptimization;
exports.executionOptimizationEnabled = executionOptimizationEnabled;
exports.canOptimizePrototypeTask = canOptimizePrototypeTask;
exports.canOptimizeWorkspace = canOptimizeWorkspace;
exports.optimizedWorkspaceTask = optimizedWorkspaceTask;
exports.cleanExecutionHistory = cleanExecutionHistory;
var prototypeProgressiveDelivery_js_1 = require("./prototypeProgressiveDelivery.js");
var freeChatExecutionPolicy_js_1 = require("./freeChatExecutionPolicy.js");
var node_async_hooks_1 = require("node:async_hooks");
var executionOptimizationConfig_js_1 = require("./executionOptimizationConfig.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
// A request-local override supports isolated comparisons without touching live settings.
var experiment = new node_async_hooks_1.AsyncLocalStorage();
function withExecutionOptimization(enabled, work) { return experiment.run(enabled, work); }
function executionOptimizationEnabled() { var _a; return (_a = experiment.getStore()) !== null && _a !== void 0 ? _a : (0, executionOptimizationConfig_js_1.configuredExecutionOptimization)(); }
/** Structural eligibility only. The executing model decides semantic impact in the same turn. */
function canOptimizePrototypeTask(input) {
    var _a;
    if (!executionOptimizationEnabled() || !input.task.trim() || !input.scopes.length || !((_a = input.baseHtml) === null || _a === void 0 ? void 0 : _a.trim()))
        return false;
    var all = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(input.baseHtml);
    return input.scopes.every(function (scope) { return all.some(function (p) { return p.scope === scope && p.id; }); }) && all.filter(function (p) { return input.scopes.includes(p.scope || ''); }).every(function (p) { return p.id && all.filter(function (other) { return other.id === p.id; }).length === 1; });
}
function canOptimizeWorkspace(w) {
    if (w.autonomousEdit && w.completeFileDelivery)
        return true;
    return (!w.generationMode || w.generationMode === 'free') && !w.omitProjectDocuments && !w.isolatedNewPage && !w.allowFullPageReplacement && !w.allowMissingSurfaceCreation && canOptimizePrototypeTask({ task: w.userIntent, baseHtml: w.baseHtml, scopes: w.allowedScopes, hasImageReference: w.hasImageReference });
}
function optimizedWorkspaceTask(w) {
    var _a;
    if (w.autonomousEdit)
        return (0, freeChatExecutionPolicy_js_1.freeChatExecutionTask)(w.userIntent, w.requirePrdUpdate ? 'both' : 'prototype_only', true);
    var ids = ((_a = w.explicitSurfaceIds) === null || _a === void 0 ? void 0 : _a.length) ? w.explicitSurfaceIds : w.allowedSurfaceIds;
    var targets = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(w.baseHtml).filter(function (p) { return p.id && (ids.length ? ids.includes(p.id) : w.allowedScopes.includes(p.scope || '')); });
    return __spreadArray(__spreadArray(__spreadArray([
        '【本轮任务】' + w.userIntent,
        prototypeProgressiveDelivery_js_1.PROGRESSIVE_PROTOTYPE_DELIVERY,
        '【授权范围】' + JSON.stringify({ scopes: w.allowedScopes, surfaceIds: targets.map(function (p) { return p.id; }), baseRevision: w.baseRevision, documents: w.requirePrdUpdate ? ['prototype.html', 'PRD.md'] : ['prototype.html'] }),
        '【自主理解与执行】结合本轮需求、对话业务参考、附件、引用资料及现有源码，自行分析影响面和依赖，决定修改步骤并完成修改。不要求生成结构化执行计划或填写固定格式检查表。',
        '目标明确且在授权范围内时直接完成；发现问题先自行修复并重新验证。确实缺少业务口径或需要授权范围外修改时，不猜测、不扩大范围，保留底稿并用本轮用户语言说明需要确认的问题。',
        '自行识别本轮新增或变化的交互，验证真实入口、前置状态、操作及结果；保留未涉及的既有交互。不因字段名称、关键词、页面数、字数或修改行数机械判断任务复杂度。',
        '【源码定位】' + targets.map(function (p) { return "".concat(p.id, ": lines ").concat(w.baseHtml.slice(0, p.start).split('\n').length, "-").concat(w.baseHtml.slice(0, p.start + p.html.length).split('\n').length); }).join('; '),
        'prototype.html 是正式稿隔离副本，TASK.md 是完整只读任务依据，PRD.md 是业务依据；按需读相关内容，不重复通读旧任务。沿用作者现有样式和非本轮业务行为。列表改动核对 colgroup、表头、数据行、colspan、排序筛选及详情回填；涉及弹层时核对原入口、遮罩和关闭；本轮选定 Skill 与用户引用仍须遵守。不得把产品SKU直接当平台SKU等不同业务口径。'
    ], (targets.some(function (p) { return /data-pm-platform=[\"\']mobile/.test(p.html); }) ? ['【移动端】按真实移动页面布局、触控和安全区实现，不引入桌面框架。'] : []), true), (w.hasImageReference ? ['【参考图】读取本轮图片，保留截图明确的结构与层级。'] : []), true), [
        '【环境与验证】Python 使用 python3。读取、修改、必要验证、可选环境探测分别调用；不将 test/which 等可选探测串到读取命令中。无 node_modules 或全局 playwright 不等于修改失败。系统负责候选预览；只报告有证据的验证，未验证项如实说明。',
        '【文件交付】正式候选为 ' + (w.requirePrdUpdate ? 'prototype.html 与 PRD.md，两份均需完成，保留未涉及章节' : 'prototype.html，PRD.md 只读') + '。只改授权目标及必要局部依赖，保留其他页面、共享脚本分支和样式。完整源文件不能用片段覆盖。最后只回摘要及实际验证，不输出源码，不声称数据库已保存。'
    ], false).join('\n');
}
function cleanExecutionHistory(history) {
    // Remove machine receipts and obsolete unanswered forms, never truncate business prose.
    var clean = function (text) { return text.replace(/<!--pm-execution:[\s\S]*?-->/g, '').replace(/<question-form\b[\s\S]*?<\/question-form>/g, ''); };
    return JSON.stringify(Array.isArray(history) ? history.map(function (entry) { return entry && typeof entry === 'object' && entry.role === 'assistant' && typeof entry.content === 'string' ? __assign(__assign({}, entry), { content: clean(entry.content) }) : entry; }) : history);
}

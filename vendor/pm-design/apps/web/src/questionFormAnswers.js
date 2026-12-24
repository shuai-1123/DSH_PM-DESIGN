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
exports.withClarificationChoices = withClarificationChoices;
exports.noActionOption = noActionOption;
exports.customAnswerOption = customAnswerOption;
exports.resolveCustomAnswers = resolveCustomAnswers;
exports.isMultiSelectQuestion = isMultiSelectQuestion;
exports.selectedValues = selectedValues;
exports.withPendingPrototypeSurfaceChoice = withPendingPrototypeSurfaceChoice;
exports.prototypeQuestionForScopes = prototypeQuestionForScopes;
exports.changeScopeAnswers = changeScopeAnswers;
exports.reconcilePrototypeSurfaceOptions = reconcilePrototypeSurfaceOptions;
exports.withProjectScopeCreation = withProjectScopeCreation;
exports.projectScopeCreationAnswers = projectScopeCreationAnswers;
exports.restrictChangeFormToBoundScope = restrictChangeFormToBoundScope;
exports.withCurrentPageDefaults = withCurrentPageDefaults;
var projectChangeScopes_1 = require("../../shared/projectChangeScopes");
/** 旧访谈输入题没有可恢复的业务选项，只提供明确的兜底选择，不编造答案。 */
function withClarificationChoices(form) {
    if (form.id !== "req_clarify")
        return form;
    return __assign(__assign({}, form), { questions: form.questions.map(function (question) {
            var _a;
            if (question.type !== "text" && question.type !== "textarea")
                return question;
            var saved = typeof question.defaultValue === "string" ? question.defaultValue.trim() : "";
            return __assign(__assign({}, question), { type: "radio", options: ((_a = question.options) === null || _a === void 0 ? void 0 : _a.length) ? question.options : saved ? [{ label: saved, value: saved }] : [] });
        }) });
}
function noActionOption(form, question) {
    var _a, _b;
    if (form.id !== "req_clarify" || !["radio", "checkbox", "select"].includes(question.type))
        return null;
    return (_b = (_a = question.options) === null || _a === void 0 ? void 0 : _a.find(function (option) { return option.label.trim() === "无需处理"; })) !== null && _b !== void 0 ? _b : { label: "无需处理", value: "无需处理" };
}
function customAnswerOption(form, question) {
    var _a, _b;
    if (form.id !== "req_clarify" && !question.allowCustom)
        return null;
    if (!["radio", "checkbox", "select"].includes(question.type))
        return null;
    return (_b = (_a = question.options) === null || _a === void 0 ? void 0 : _a.find(function (option) {
        return /^其他(?:$|[（(:：\s]|\/)/.test(option.label.trim()) || /^(other|others)$/i.test(option.value);
    })) !== null && _b !== void 0 ? _b : { label: "其他", value: "__custom_".concat(question.id, "__") };
}
function resolveCustomAnswers(form, answers, custom) {
    var _a;
    var result = __assign({}, answers);
    var _loop_1 = function (question) {
        var option = customAnswerOption(form, question);
        if (!option || !selectedValues(answers[question.id]).includes(option.value))
            return "continue";
        var text = (_a = custom[question.id]) === null || _a === void 0 ? void 0 : _a.trim();
        if (!text)
            throw new Error("\u8BF7\u8865\u5145\u300C".concat(question.label, "\u300D\u7684\u5176\u4ED6\u5185\u5BB9"));
        var value = "\u5176\u4ED6\uFF1A".concat(text);
        var answer = answers[question.id];
        result[question.id] = Array.isArray(answer)
            ? answer.map(function (item) { return item === option.value ? value : item; })
            : value;
    };
    for (var _i = 0, _b = form.questions; _i < _b.length; _i++) {
        var question = _b[_i];
        _loop_1(question);
    }
    return result;
}
/** 原型表面即使只有一个选项也必须保持数组协议，避免 UI 已选但提交被判空。 */
function isMultiSelectQuestion(question) {
    var _a;
    return (question.type === "select" &&
        (question.id === "prototypeSurfaceIds" ||
            ((_a = question.maxSelections) !== null && _a !== void 0 ? _a : 1) > 1));
}
function selectedValues(value) {
    if (Array.isArray(value))
        return value.filter(Boolean);
    if (typeof value === "string" && value.trim())
        return [value.trim()];
    return [];
}
function isDocumentPendingValue(value) {
    return /^pending-scope:page-manual-(?:background|flowchart|mindmap|board)-/.test(value);
}
/**
 * 兼容已经落进历史对话的空“原型修改范围”。
 * 需求背景、流程图、思维导图不是原型页面。当前影响范围还没有页面时，补上待创建页面。
 * 服务端会在首次创建时把这个占位换成新页面授权。
 */
function withPendingPrototypeSurfaceChoice(form, scope) {
    if (!form || form.id !== "change_scope" || !(scope === null || scope === void 0 ? void 0 : scope.scopeId) || !scope.title) {
        return form;
    }
    var surfaceQuestion = form.questions.find(function (question) { return question.id === "prototypeSurfaceIds"; });
    var scopeQuestion = form.questions.find(function (question) { return question.id === "scopes"; });
    if (!surfaceQuestion || !scopeQuestion)
        return form;
    var byScope = surfaceQuestion.optionsByScope;
    var documentTitle = function (title) {
        return ((byScope === null || byScope === void 0 ? void 0 : byScope[title]) || []).some(function (option) { return isDocumentPendingValue(option.value); });
    };
    var scopeOptions = (scopeQuestion.options || []).filter(function (option) { return !documentTitle(option.value); });
    var selectedScopes = selectedValues(scopeQuestion.defaultValue).filter(function (title) {
        return scopeOptions.some(function (option) { return option.value === title; });
    });
    var focusTitle = scope.title.trim();
    var focusIsOption = scopeOptions.some(function (option) { return option.value === focusTitle; });
    var selectFocus = focusIsOption && selectedScopes.length === 0;
    var activeScopes = selectFocus ? [focusTitle] : selectedScopes;
    var pendingId = "pending-scope:".concat(scope.scopeId);
    var pendingOption = {
        label: "\u5F85\u521B\u5EFA\u9875\u9762\uFF5C".concat(scope.title),
        value: pendingId,
    };
    var nextByScope = byScope
        ? Object.fromEntries(Object.entries(byScope).filter(function (_a) {
            var title = _a[0];
            return !documentTitle(title);
        }))
        : undefined;
    var currentChoices = (nextByScope === null || nextByScope === void 0 ? void 0 : nextByScope[focusTitle]) || [];
    var needsPending = focusIsOption && currentChoices.length === 0;
    if (needsPending && nextByScope)
        nextByScope[focusTitle] = [pendingOption];
    var scopedOptions = nextByScope
        ? __spreadArray([], new Map(activeScopes.flatMap(function (title) { return nextByScope[title] || []; }).map(function (option) { return [option.value, option]; })).values(), true) : [];
    var legacyEmpty = !byScope &&
        (surfaceQuestion.options || []).length === 0 &&
        activeScopes.length === 1 &&
        activeScopes[0] === focusTitle;
    var options = byScope
        ? scopedOptions
        : legacyEmpty
            ? [pendingOption]
            : surfaceQuestion.options || [];
    var changed = scopeOptions.length !== (scopeQuestion.options || []).length ||
        selectFocus ||
        needsPending ||
        legacyEmpty;
    if (!changed)
        return form;
    return __assign(__assign({}, form), { questions: form.questions.map(function (question) {
            if (question.id === "scopes") {
                return __assign(__assign({}, question), { options: scopeOptions, defaultValue: activeScopes });
            }
            if (question.id !== "prototypeSurfaceIds")
                return question;
            var visibleDefaults = selectedValues(question.defaultValue).filter(function (value) {
                return options.some(function (option) { return option.value === value; }) && !isDocumentPendingValue(value);
            });
            return __assign(__assign({}, question), { options: options, optionsByScope: nextByScope || question.optionsByScope, defaultValue: visibleDefaults.length
                    ? visibleDefaults
                    : options.length === 1
                        ? [options[0].value]
                        : [], maxSelections: Math.max(1, options.length || 1), help: needsPending || legacyEmpty
                    ? "当前影响范围还没有原型页面；已选择待创建页面，确认后将首次生成。"
                    : question.help });
        }) });
}
/** 按当前所选目录解析原型选项；旧表单仍兼容静态 options。 */
function prototypeQuestionForScopes(question, scopes) {
    if (question.id !== "prototypeSurfaceIds" || !question.optionsByScope)
        return question;
    var visibleScopes = scopes.length ? scopes : Object.keys(question.optionsByScope);
    var options = __spreadArray([], new Map(visibleScopes.flatMap(function (scope) { var _a; return ((_a = question.optionsByScope) === null || _a === void 0 ? void 0 : _a[scope]) || []; })
        .map(function (option) { return [option.value, option]; })).values(), true);
    return __assign(__assign({}, question), { options: options, maxSelections: Math.max(1, options.length) });
}
function changeScopeAnswers(form, answers, value) {
    var next = __assign(__assign({}, answers), { scopes: value });
    var question = form.questions.find(function (q) { return q.id === "prototypeSurfaceIds"; });
    if (form.id !== "change_scope" || !(question === null || question === void 0 ? void 0 : question.optionsByScope))
        return next;
    if (!selectedValues(value).length)
        return __assign(__assign({}, next), { prototypeSurfaceIds: [] });
    var options = prototypeQuestionForScopes(question, selectedValues(value)).options || [];
    var retained = selectedValues(answers.prototypeSurfaceIds).filter(function (id) { return options.some(function (option) { return option.value === id; }); });
    return __assign(__assign({}, next), { prototypeSurfaceIds: retained.length ? retained : options.length === 1 ? [options[0].value] : [] });
}
/** Historical forms must not offer overlays removed from the current saved source. */
function reconcilePrototypeSurfaceOptions(form, surfaces) {
    if (!form || form.id !== 'change_scope' || surfaces === null)
        return form;
    var current = new Map(surfaces.map(function (surface) { return [surface.id, surface.kind]; }));
    var reconcile = function (options) {
        if (options === void 0) { options = []; }
        return options.filter(function (option) {
            return option.value.startsWith('pending-scope:') || /^待创建(?:页面|弹窗|抽屉)[｜|]/.test(option.label) || current.has(option.value);
        }).map(function (option) {
            var label = { screen: '页面', modal: '弹窗', drawer: '抽屉' }[current.get(option.value) || ''];
            return label ? __assign(__assign({}, option), { label: option.label.replace(/^(页面|弹窗|抽屉)(?=\s*[｜|])/, label) }) : option;
        });
    };
    return __assign(__assign({}, form), { questions: form.questions.map(function (question) {
            if (question.id !== 'prototypeSurfaceIds')
                return question;
            var options = reconcile(question.options);
            var optionsByScope = question.optionsByScope && Object.fromEntries(Object.entries(question.optionsByScope).map(function (_a) {
                var scope = _a[0], items = _a[1];
                return [scope, reconcile(items)];
            }));
            var valid = new Set(__spreadArray(__spreadArray([], options, true), Object.values(optionsByScope || {}).flat(), true).map(function (option) { return option.value; }));
            return __assign(__assign({}, question), { options: options, optionsByScope: optionsByScope, defaultValue: selectedValues(question.defaultValue).filter(function (id) { return valid.has(id); }) });
        }) });
}
function withProjectScopeCreation(form, answers) {
    var _a, _b;
    if (form.id !== "change_scope" || !form.questions.some(function (q) { return q.id === 'newScopes'; }))
        return form;
    var existing = new Set(((_b = (_a = form.questions.find(function (q) { return q.id === 'scopes'; })) === null || _a === void 0 ? void 0 : _a.options) === null || _b === void 0 ? void 0 : _b.map(function (o) { return o.value; })) || []);
    var names = (0, projectChangeScopes_1.projectNewScopeTitles)(answers.newScopes).filter(function (name) { return !existing.has(name); });
    return __assign(__assign({}, form), { questions: form.questions.map(function (q) {
            if (q.id === 'scopes')
                return __assign(__assign({}, q), { maxSelections: 99, options: __spreadArray(__spreadArray([], (q.options || []), true), names.filter(function (name) { var _a; return !((_a = q.options) === null || _a === void 0 ? void 0 : _a.some(function (o) { return o.value === name; })); }).map(function (name) { return ({ label: name, value: name }); }), true) });
            if (q.id !== 'prototypeSurfaceIds')
                return q;
            var pending = Object.fromEntries(names.map(function (name) { return [name, [{ label: "\u5F85\u521B\u5EFA\u9875\u9762\uFF5C".concat(name), value: (0, projectChangeScopes_1.newScopeChoiceId)(name) }]]; }));
            return __assign(__assign({}, q), { optionsByScope: __assign(__assign({}, q.optionsByScope), pending) });
        }) });
}
function projectScopeCreationAnswers(form, answers, value) {
    var _a, _b;
    var existing = new Set(((_b = (_a = form.questions.find(function (q) { return q.id === 'scopes'; })) === null || _a === void 0 ? void 0 : _a.options) === null || _b === void 0 ? void 0 : _b.map(function (o) { return o.value; })) || []);
    var oldNames = (0, projectChangeScopes_1.projectNewScopeTitles)(answers.newScopes).filter(function (name) { return !existing.has(name); }), names = (0, projectChangeScopes_1.projectNewScopeTitles)(value).filter(function (name) { return !existing.has(name); });
    var next = __assign(__assign({}, answers), { newScopes: value });
    var scopes = __spreadArray([], new Set(__spreadArray(__spreadArray([], selectedValues(answers.scopes).filter(function (s) { return !oldNames.includes(s); }), true), names, true)), true);
    var expanded = withProjectScopeCreation(form, next);
    var normalized = changeScopeAnswers(expanded, next, scopes);
    return __assign(__assign({}, normalized), { prototypeSurfaceIds: __spreadArray([], new Set(__spreadArray(__spreadArray([], selectedValues(normalized.prototypeSurfaceIds), true), names.map(projectChangeScopes_1.newScopeChoiceId), true)), true) });
}
function restrictChangeFormToBoundScope(form, scope) {
    if (!form || form.id !== 'change_scope' || !scope)
        return form;
    return __assign(__assign({}, form), { questions: form.questions.filter(function (q) { return q.id !== 'newScopes'; }).map(function (q) {
            var _a;
            if (q.id === 'scopes')
                return __assign(__assign({}, q), { options: [{ label: scope.title, value: scope.title }], defaultValue: [scope.title], maxSelections: 1 });
            if (q.id === 'prototypeSurfaceIds' && q.optionsByScope) {
                var options_1 = q.optionsByScope[scope.title] || [];
                return __assign(__assign({}, q), { options: options_1, optionsByScope: (_a = {}, _a[scope.title] = options_1, _a), defaultValue: selectedValues(q.defaultValue).filter(function (v) { return options_1.some(function (o) { return o.value === v; }); }) });
            }
            return q;
        }) });
}
/** Only seed valid existing choices; never infer a target from another scope. */
function withCurrentPageDefaults(form, scope, surfaceId) {
    var _a, _b;
    if (!form || form.id !== 'change_scope' || !scope)
        return form;
    var scopeQuestion = form.questions.find(function (q) { return q.id === 'scopes'; });
    if (!((_a = scopeQuestion === null || scopeQuestion === void 0 ? void 0 : scopeQuestion.options) === null || _a === void 0 ? void 0 : _a.some(function (o) { return o.value === scope.title; })))
        return form;
    var surfaceQuestion = form.questions.find(function (q) { return q.id === 'prototypeSurfaceIds'; });
    var options = ((_b = surfaceQuestion === null || surfaceQuestion === void 0 ? void 0 : surfaceQuestion.optionsByScope) === null || _b === void 0 ? void 0 : _b[scope.title]) || (surfaceQuestion === null || surfaceQuestion === void 0 ? void 0 : surfaceQuestion.options) || [];
    var target = surfaceId && options.some(function (o) { return o.value === surfaceId; }) ? surfaceId : options.length === 1 ? options[0].value : null;
    return __assign(__assign({}, form), { questions: form.questions.map(function (q) { return q.id === 'scopes' ? __assign(__assign({}, q), { defaultValue: [scope.title] }) : q.id === 'prototypeSurfaceIds' ? __assign(__assign({}, q), { defaultValue: target ? [target] : selectedValues(q.defaultValue).filter(function (id) { return options.some(function (o) { return o.value === id; }); }) }) : q; }) });
}

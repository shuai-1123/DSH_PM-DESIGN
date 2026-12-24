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
exports.configuredChatWindows = configuredChatWindows;
exports.selectFreeChatDocuments = selectFreeChatDocuments;
exports.boundedExtras = boundedExtras;
exports.buildBudgetedFreeChatPrompt = buildBudgetedFreeChatPrompt;
var chatContextBudget_js_1 = require("../../shared/chatContextBudget.js");
var questionPrototypeContext_js_1 = require("./prompts/questionPrototypeContext.js");
var odChat_js_1 = require("./prompts/odChat.js");
function configuredChatWindows() {
    try {
        var raw = JSON.parse(process.env.PM_CHAT_MODEL_WINDOWS || '{}');
        return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    }
    catch (_a) {
        return {};
    }
}
function terms(query) {
    var clean = query.toLowerCase().replace(/请|帮我|分析|一下|当前|这个|继续|文档|原型|需求|问题|怎么|如何|生成|prd/gi, ' ');
    var words = clean.match(/[a-z0-9_-]{3,}|[\u3400-\u9fff]{2,}/g) || [];
    return __spreadArray([], new Set(words.flatMap(function (word) { return /^[\u3400-\u9fff]+$/.test(word) && word.length > 3 ? Array.from({ length: word.length - 1 }, function (_, i) { return word.slice(i, i + 2); }) : [word]; })), true).slice(0, 40);
}
function selectFreeChatDocuments(request, docs, recent, tokenBudget) {
    var _a, _b, _c;
    var command = (_a = request.match(/^\[next — (?:generate_)?(requirements|prd|prototype|review_prd)\]/)) === null || _a === void 0 ? void 0 : _a[1];
    docs = (0, odChat_js_1.substantiveQuestionDocs)(docs);
    var query = request + (/^(?:继续|这个|这些|它|那|再|还有|这里|上述|上面|刚才|然后)/.test(request.trim()) ? ' ' + recent.filter(function (m) { return m.role === 'user'; }).slice(-2).map(function (m) { return m.content; }).join(' ') : '');
    var keywords = terms(query);
    var explicitAll = /整体|全部|一致性|对照/.test(request);
    var candidates = [];
    var _loop_1 = function (type) {
        var raw = (_b = docs[type]) === null || _b === void 0 ? void 0 : _b.trim();
        if (!raw)
            return "continue";
        var explicitlyRequested = explicitAll || (type === 'requirements' ? /需求分析|需求清单/.test(request) : type === 'prd' ? /prd/i.test(request) : /原型|页面/.test(request));
        var commandNeeds = command === 'requirements' ? type === 'requirements' : command === 'prd' ? type !== 'prototype' : command === 'prototype' ? type === 'prd' : command === 'review_prd';
        var source = type === 'prototype' ? (0, questionPrototypeContext_js_1.questionPrototypeContext)(raw) : raw;
        var chunks = source.replace(/(?=<section\b|<div\b[^>]*(?:id=|data-scope))/gi, '\n').split(/\n(?=#{1,6}\s|<section\b|<div\b)/);
        chunks.forEach(function (chunk, index) {
            var score = keywords.reduce(function (n, word) { return n + (chunk.toLowerCase().includes(word) ? 1 : 0); }, 0);
            if (explicitlyRequested || commandNeeds || score >= 2)
                candidates.push({ type: type, score: score + (explicitlyRequested || commandNeeds ? 20 : 0), content: chunk, index: index });
        });
    };
    for (var _i = 0, _d = ['requirements', 'prd', 'prototype']; _i < _d.length; _i++) {
        var type = _d[_i];
        _loop_1(type);
    }
    candidates.sort(function (a, b) { return b.score - a.score || a.index - b.index; });
    var result = {};
    var remaining = tokenBudget;
    for (var _e = 0, candidates_1 = candidates; _e < candidates_1.length; _e++) {
        var part = candidates_1[_e];
        if (remaining < 100)
            break;
        var excerpt = (0, chatContextBudget_js_1.fitChatText)(part.content, Math.min(remaining, Math.max(800, Math.floor(tokenBudget / 2))));
        if (!excerpt)
            continue;
        result[part.type] = (result[part.type] ? result[part.type] + '\n\n' : '') + excerpt;
        remaining -= (0, chatContextBudget_js_1.estimateChatTokens)(excerpt);
    }
    // A generated replacement must see its complete existing target or refuse, never overwrite from excerpts.
    var target = command === 'requirements' ? 'requirements' : command === 'prd' ? 'prd' : null;
    if (target && ((_c = docs[target]) === null || _c === void 0 ? void 0 : _c.trim()))
        result[target] = docs[target];
    return result;
}
function boundedExtras(extras, tokens) {
    var result = __assign({}, extras);
    var remaining = tokens;
    result.citedContext = (0, chatContextBudget_js_1.fitChatText)(extras.citedContext || '', Math.floor(remaining * .45));
    remaining -= (0, chatContextBudget_js_1.estimateChatTokens)(result.citedContext);
    var citations = extras.citations || [];
    result.citations = citations.map(function (c) { var content = (0, chatContextBudget_js_1.fitChatText)(c.content, Math.min(remaining, Math.floor(tokens / Math.max(citations.length, 1) / 2))); remaining -= (0, chatContextBudget_js_1.estimateChatTokens)(content); return __assign(__assign({}, c), { content: content }); });
    var attachments = extras.attachments || [];
    result.attachments = attachments.map(function (a, index) {
        var text = a.isImage || a.attachedViaCli ? '' : (0, chatContextBudget_js_1.fitChatText)(a.text, Math.max(0, Math.floor(remaining / (attachments.length - index))));
        remaining -= (0, chatContextBudget_js_1.estimateChatTokens)(text);
        return __assign(__assign({}, a), { text: text });
    });
    return result;
}
function buildBudgetedFreeChatPrompt(input) {
    var profile = (0, chatContextBudget_js_1.chatContextBudget)(input.model, input.windows || configuredChatWindows());
    var budget = __assign(__assign({}, profile), { inputBudgetTokens: Math.floor(profile.inputBudgetTokens * (input.budgetScale === 0.5 ? 0.5 : 1)) });
    var history = input.history;
    var originalDocs = selectFreeChatDocuments(input.request, input.docs, history, Math.floor(budget.inputBudgetTokens * .32));
    var context = { history: history.map(function (m) { return (__assign({}, m)); }), memory: input.memory, docs: originalDocs, extras: boundedExtras(input.extras || {}, Math.floor(budget.inputBudgetTokens * .16)) };
    var target = input.request.startsWith('[next — generate_prd]') ? 'prd' : input.request.startsWith('[next — generate_requirements]') ? 'requirements' : null;
    // Historical comparisons retrieve bounded original quotes, not a claim that the summary contains old document bodies.
    if (/旧版|上一版|历史|之前|对比|比较|回滚|恢复/.test(input.request)) {
        var originals = (input.originalHistory || input.history).filter(function (m) { return /<artifact\b/.test(m.content); }).slice(-2);
        if (originals.length)
            context.memory += '\n【历史原文节选，非当前正式版本】\n' + (0, chatContextBudget_js_1.fitChatText)(JSON.stringify(originals), 2000);
    }
    var prompt = input.render(context);
    var changed = false;
    var _loop_2 = function (attempt) {
        changed = true;
        var shrink = .7;
        if (attempt < 6) {
            for (var _i = 0, _a = ['requirements', 'prd', 'prototype']; _i < _a.length; _i++) {
                var type = _a[_i];
                if (type !== target && context.docs[type])
                    context.docs[type] = (0, chatContextBudget_js_1.fitChatText)(context.docs[type], Math.floor((0, chatContextBudget_js_1.estimateChatTokens)(context.docs[type]) * shrink));
            }
            context.extras = boundedExtras(context.extras, Math.floor(budget.inputBudgetTokens * .12 * Math.pow(shrink, attempt + 1)));
        }
        else if (context.history.length > 2) {
            var removed = context.history.shift();
            context.memory += '\n【较早原文节选，非已确认规则】' + removed.role + ':' + (0, chatContextBudget_js_1.fitChatText)(removed.content, 300);
        }
        else {
            context.history = context.history.map(function (m) { return (__assign(__assign({}, m), { content: (0, chatContextBudget_js_1.fitChatText)(m.content, Math.floor((0, chatContextBudget_js_1.estimateChatTokens)(m.content) * shrink)) })); });
            context.memory = (0, chatContextBudget_js_1.fitChatText)(context.memory, Math.floor((0, chatContextBudget_js_1.estimateChatTokens)(context.memory) * shrink));
        }
        prompt = input.render(context);
    };
    for (var attempt = 0; (0, chatContextBudget_js_1.estimateChatTokens)(prompt) > budget.inputBudgetTokens && attempt < 32; attempt++) {
        _loop_2(attempt);
    }
    var estimatedInputTokens = (0, chatContextBudget_js_1.estimateChatTokens)(prompt);
    if (estimatedInputTokens > budget.inputBudgetTokens)
        throw new Error('本次输入、生成规范或完整目标文档超过模型上下文预算。请缩小处理范围或缩短当前输入；系统未截断当前请求，也未修改正式文档。');
    return { prompt: prompt, report: __assign(__assign({}, budget), { estimatedInputTokens: estimatedInputTokens, compressed: input.mode !== 'none' || changed, summaryMode: input.mode, referencedDocuments: Object.keys(context.docs) }) };
}

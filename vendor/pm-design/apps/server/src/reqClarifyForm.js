"use strict";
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
exports.isClarifiedRequirementsContext = isClarifiedRequirementsContext;
exports.stripPendingRequirementsQuestions = stripPendingRequirementsQuestions;
exports.isReqClarifyFormAnswers = isReqClarifyFormAnswers;
exports.collectReqClarifyAnswerMessages = collectReqClarifyAnswerMessages;
exports.parseReqClarifyAnswerRows = parseReqClarifyAnswerRows;
exports.stripAiQuestionChecklist = stripAiQuestionChecklist;
exports.appendAiQuestionChecklist = appendAiQuestionChecklist;
exports.stripReqClarifyFormFromAssistantText = stripReqClarifyFormFromAssistantText;
var structuredBusinessContext_js_1 = require("./prompts/structuredBusinessContext.js");
/** 需求访谈答案与最终需求分析文档之间的确定性协议处理。 */
var chatTurnPolicy_js_1 = require("./chatTurnPolicy.js");
function isClarifiedRequirementsContext(history, message) {
    if (message === void 0) { message = ""; }
    var turns = __spreadArray(__spreadArray([], history, true), [{ role: "user", content: message }], false);
    var discovery = turns.filter(function (item) { return item.role === "user" && /^\s*\[form answers\s*[—–-]\s*discovery\]/.test(item.content); }).at(-1);
    if (discovery)
        return (0, chatTurnPolicy_js_1.isClarifyPipeline)(discovery.content);
    return turns.some(function (item) { return item.role === "user" && isReqClarifyFormAnswers(item.content); });
}
/** 已澄清模式不保留补充问题章节，同时保留后续同级章节及代码块。 */
function stripPendingRequirementsQuestions(markdown) {
    var skippedLevel = 0;
    var fence = "";
    var kept = [];
    for (var _i = 0, _a = markdown.split("\n"); _i < _a.length; _i++) {
        var line = _a[_i];
        var marker = line.match(/^\s*(`{3,}|~{3,})/);
        if (marker) {
            if (!fence)
                fence = marker[1];
            else if (marker[1][0] === fence[0] && marker[1].length >= fence.length)
                fence = "";
            if (!skippedLevel)
                kept.push(line);
            continue;
        }
        var heading = !fence && line.match(/^(#{1,6})\s+(.+)$/);
        if (heading) {
            if (skippedLevel && heading[1].length <= skippedLevel)
                skippedLevel = 0;
            var title = heading[2].replace(/[*#]/g, "").replace(/^(?:[一二三四五六七八九十]+|\d+)[、.．)）]\s*/, "").trim();
            if (/^(?:待补充问题|待确认问题|待澄清问题)(?:\s*[（(].*[）)])?$/.test(title))
                skippedLevel = heading[1].length;
        }
        if (!skippedLevel)
            kept.push(line);
    }
    return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function isReqClarifyFormAnswers(message) {
    return String(message || "")
        .trim()
        .startsWith("[form answers — req_clarify]");
}
/** 汇总历史和当前轮的全部访谈答案，供多轮判断及最终文档使用。 */
function collectReqClarifyAnswerMessages(history, currentMessage) {
    if (currentMessage === void 0) { currentMessage = ""; }
    return __spreadArray(__spreadArray([], (0, structuredBusinessContext_js_1.currentBusinessFlow)(history, currentMessage)
        .filter(function (item) {
        return item.role === "user" && isReqClarifyFormAnswers(item.content);
    })
        .map(function (item) { return item.content.trim(); }), true), (isReqClarifyFormAnswers(currentMessage)
        ? [String(currentMessage).trim()]
        : []), true).filter(Boolean)
        .join("\n\n");
}
/** 从前端统一的表单答案消息中提取 AI 动态生成的问题和用户回复。 */
function parseReqClarifyAnswerRows(message) {
    var source = String(message || "").trim();
    if (!isReqClarifyFormAnswers(source))
        return [];
    var rows = [];
    var active = null;
    for (var _i = 0, _a = source.split(/\r?\n/).slice(1); _i < _a.length; _i++) {
        var rawLine = _a[_i];
        if (/^\s*\[form answers — req_clarify\]\s*$/.test(rawLine)) {
            active = null;
            continue;
        }
        var match = rawLine.match(/^\s*-\s+(.+?):\s*(.*)$/);
        if (match) {
            var question = match[1].trim();
            var answer = match[2]
                .replace(/\s*\[value:\s*[^\]]+\]\s*$/i, "")
                .trim();
            active =
                question && answer && answer !== "(skipped)"
                    ? { question: question, answer: answer }
                    : null;
            if (active)
                rows.push(active);
            continue;
        }
        if (active && rawLine.trim()) {
            active.answer = "".concat(active.answer, "\n").concat(rawLine.trim());
        }
    }
    return rows;
}
function escapeMarkdownCell(value) {
    return String(value || "")
        .replace(/\|/g, "\\|")
        .replace(/\r?\n/g, "<br>")
        .trim();
}
/** AI 问题清单使用独立页签展示，需求分析正文中不再保留该章节。 */
function stripAiQuestionChecklist(markdown) {
    return String(markdown || "")
        .replace(/(?:^|\n+)##\s*AI\s*问题清单\s*\n[\s\S]*?(?=\n+##\s+|$)/gi, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}
/** 把动态访谈记录固定放到需求分析文档末尾，避免依赖模型是否正确输出。 */
function appendAiQuestionChecklist(requirementsMarkdown, answerMessage) {
    var rows = parseReqClarifyAnswerRows(answerMessage);
    if (!rows.length)
        return String(requirementsMarkdown || "").trim();
    var withoutPrevious = stripAiQuestionChecklist(requirementsMarkdown);
    var table = __spreadArray([
        "## AI 问题清单",
        "",
        "| 问题 | 回复内容 |",
        "| --- | --- |"
    ], rows.map(function (_a) {
        var question = _a.question, answer = _a.answer;
        return "| ".concat(escapeMarkdownCell(question), " | ").concat(escapeMarkdownCell(answer), " |");
    }), true).join("\n");
    return "".concat(withoutPrevious, "\n\n").concat(table).trim();
}
/** 需求分析生成完成后，剥掉模型误带的第二份访谈表单。 */
function stripReqClarifyFormFromAssistantText(assistantText) {
    return String(assistantText || "")
        .replace(/\n*<question-form[^>]*\bid\s*=\s*["']req_clarify["'][^>]*>[\s\S]*?<\/question-form>\s*/gi, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

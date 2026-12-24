"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.freeChatPlainQuestions = freeChatPlainQuestions;
/** Render model clarifications as ordinary conversation; artifact payloads are untouched. */
function freeChatPlainQuestions(text) {
    return text.split(/(<artifact\b[^>]*>[\s\S]*?<\/artifact>)/gi).map(function (part) { return /^<artifact\b/i.test(part) ? part : part.replace(/<(question-form|ask-question)\b[^>]*>([\s\S]*?)<\/\1>/gi, function (whole, _tag, body) {
        try {
            var form = JSON.parse(body);
            var parts = [];
            if (typeof form.title === 'string' && form.title.trim())
                parts.push(form.title.trim());
            if (typeof form.description === 'string' && form.description.trim())
                parts.push(form.description.trim());
            for (var _i = 0, _a = Array.isArray(form.questions) ? form.questions : []; _i < _a.length; _i++) {
                var question = _a[_i];
                var label = (question === null || question === void 0 ? void 0 : question.label) || (question === null || question === void 0 ? void 0 : question.title) || (question === null || question === void 0 ? void 0 : question.question);
                if (typeof label === 'string' && label.trim())
                    parts.push('- ' + label.trim());
            }
            return parts.length ? parts.join('\n') : whole;
        }
        catch (_b) {
            return whole;
        }
    }); }).join('');
}

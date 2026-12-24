"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewSummaryPreview = reviewSummaryPreview;
exports.createReviewLiveProgress = createReviewLiveProgress;
exports.createReviewProgressWriter = createReviewProgressWriter;
// Only expose the public result's top-level summary, never model reasoning or tool arguments.
function reviewSummaryPreview(raw) {
    var depth = 0;
    for (var i = 0; i < raw.length; i++) {
        var char = raw[i];
        if (char === '{' || char === '[') {
            depth++;
            continue;
        }
        if (char === '}' || char === ']') {
            depth--;
            continue;
        }
        if (char !== '"')
            continue;
        var start = i++;
        for (; i < raw.length; i++) {
            if (raw[i] === '\\') {
                i++;
                continue;
            }
            if (raw[i] === '"')
                break;
        }
        if (i >= raw.length)
            break;
        if (depth !== 1 || raw.slice(start, i + 1) !== '"summary"')
            continue;
        var rest = raw.slice(i + 1), match = /^\s*:\s*"/.exec(rest);
        if (!match)
            continue;
        var valueStart = i + 1 + match[0].length;
        var end = valueStart;
        for (; end < raw.length; end++) {
            if (raw[end] === '\\') {
                end++;
                continue;
            }
            if (raw[end] === '"')
                break;
        }
        var value = raw.slice(valueStart, Math.min(end, raw.length));
        // A chunk can end inside a JSON escape; wait for the remaining characters.
        for (var trim = 0; trim <= 6 && trim <= value.length; trim++) {
            try {
                return JSON.parse('"' + value.slice(0, value.length - trim) + '"').slice(0, 1800);
            }
            catch ( /* incomplete escape */_a) { /* incomplete escape */ }
        }
        return '';
    }
    return '';
}
function createReviewLiveProgress(publish, round) {
    var raw = '', summary = '', last = 0, stage = "\u7B2C ".concat(round, " \u8F6E \u00B7 \u6B63\u5728\u8FDE\u63A5\u8BC4\u5BA1\u670D\u52A1");
    var emit = function () { return publish(stage + (summary ? "\n\n\u7ED3\u8BBA\u6458\u8981\uFF08\u751F\u6210\u4E2D\uFF0C\u5C1A\u672A\u6821\u9A8C\uFF09\n".concat(summary) : '')); };
    return {
        stage: function (text) { stage = "\u7B2C ".concat(round, " \u8F6E \u00B7 ").concat(text); emit(); },
        text: function (chunk) { raw += chunk; if (Date.now() - last < 250)
            return; last = Date.now(); var next = reviewSummaryPreview(raw); if (next && next !== summary) {
            summary = next;
            emit();
        } },
        finish: function (content) { var next = reviewSummaryPreview(content); if (next) {
            summary = next;
            emit();
        } },
    };
}
// Coalesce bursts, but retain the last event and stop timers before switching roles.
function createReviewProgressWriter(write, interval) {
    if (interval === void 0) { interval = 400; }
    var last = 0, pending, timer;
    var flush = function () { if (timer)
        clearTimeout(timer); timer = undefined; if (pending !== undefined) {
        var text = pending;
        pending = undefined;
        last = Date.now();
        write(text);
    } };
    return { update: function (text) { pending = text; if (Date.now() - last >= interval)
            flush();
        else if (!timer)
            timer = setTimeout(flush, interval - (Date.now() - last)); }, close: function () { flush(); } };
}

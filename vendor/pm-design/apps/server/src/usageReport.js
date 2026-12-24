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
exports.usageFilter = usageFilter;
exports.usageReport = usageReport;
function usageFilter(query, now) {
    if (now === void 0) { now = Date.now(); }
    var value = function (key, fallback) { return query[key] === undefined ? fallback : Number(query[key]); };
    var from = value('from', now - 30 * 86400000), to = value('to', now), offset = value('offset', 480);
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < 0 || to <= from || to - from > 366 * 86400000)
        throw Error('请选择有效时间范围，最多 366 天');
    if (!Number.isInteger(offset) || offset < -720 || offset > 840)
        throw Error('时区无效');
    if (query.model !== undefined && (typeof query.model !== 'string' || query.model.length > 200))
        throw Error('模型筛选无效');
    return { from: from, to: to, offset: offset, model: typeof query.model === 'string' ? query.model : undefined };
}
var blank = function (label) { return ({ label: label, requests: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, estimatedTokens: 0, estimatedRequests: 0, partialRequests: 0, pendingRequests: 0, failedRequests: 0 }); };
function usageReport(sources, filter) {
    var summary = blank('合计'), models = new Map(), days = new Map(), availableModels = new Set();
    for (var _i = 0, sources_1 = sources; _i < sources_1.length; _i++) {
        var source = sources_1[_i];
        if (!source.db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='xiaop_token_usage'").get())
            continue;
        var rows = source.db.prepare("SELECT COALESCE(NULLIF(model,''),'\u672A\u62A5\u544A\u6A21\u578B') AS label,\n   date(created_at/1000,'unixepoch',?) AS day,usage_source AS kind,status,COUNT(*) AS requests,\n   SUM(input_tokens) AS inputTokens,SUM(output_tokens) AS outputTokens,SUM(total_tokens) AS totalTokens,\n   SUM(COALESCE(estimated_input_tokens,0)+COALESCE(estimated_output_tokens,0)) AS estimatedTokens\n   FROM xiaop_token_usage WHERE owner=? AND user_id=? AND created_at>=? AND created_at<?\n   GROUP BY label,day,usage_source,status").all("".concat(filter.offset, " minutes"), source.owner, source.userId, filter.from, filter.to);
        for (var _a = 0, rows_1 = rows; _a < rows_1.length; _a++) {
            var row = rows_1[_a];
            availableModels.add(row.label);
            if (filter.model && row.label !== filter.model)
                continue;
            if (!models.has(row.label))
                models.set(row.label, blank(row.label));
            if (!days.has(row.day))
                days.set(row.day, blank(row.day));
            for (var _b = 0, _c = [summary, models.get(row.label), days.get(row.day)]; _b < _c.length; _b++) {
                var target = _c[_b];
                target.requests += row.requests;
                if (row.kind === 'reported' || row.kind === 'partial') {
                    target.inputTokens += row.inputTokens || 0;
                    target.outputTokens += row.outputTokens || 0;
                    target.totalTokens += row.totalTokens || 0;
                }
                if (row.kind === 'estimated') {
                    target.estimatedTokens += row.estimatedTokens || 0;
                    target.estimatedRequests += row.requests;
                }
                if (row.kind === 'partial')
                    target.partialRequests += row.requests;
                if (row.status === 'pending')
                    target.pendingRequests += row.requests;
                if (row.status === 'error' || row.status === 'aborted')
                    target.failedRequests += row.requests;
            }
        }
    }
    return __assign({ summary: summary, byModel: __spreadArray([], models.values(), true).sort(function (a, b) { return b.totalTokens - a.totalTokens; }), byDay: __spreadArray([], days.values(), true).sort(function (a, b) { return a.label.localeCompare(b.label); }), models: __spreadArray([], availableModels, true).sort() }, filter);
}

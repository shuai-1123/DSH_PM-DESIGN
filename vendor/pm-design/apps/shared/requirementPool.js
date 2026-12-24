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
Object.defineProperty(exports, "__esModule", { value: true });
exports.poolStatuses = exports.poolPriorities = void 0;
exports.validatePoolInput = validatePoolInput;
exports.validatePoolWorkLogs = validatePoolWorkLogs;
exports.poolPriorities = ['P0', 'P1', 'P2', 'P3'];
exports.poolStatuses = ['待评估', '待设计', '设计中', '已完成', '已搁置'];
function validatePoolInput(raw) {
    var r = raw;
    if (!r || typeof r !== 'object')
        throw new Error('需求内容无效');
    var field = function (key, max, required) {
        if (required === void 0) { required = false; }
        var v = r[key];
        if (typeof v !== 'string' || v.trim().length > max || (required && !v.trim()))
            throw new Error('请填写有效的需求字段');
        return v.trim();
    };
    var value = { name: field('name', 200, true), description: field('description', 20000, true), requester: field('requester', 100, true), requestedAt: field('requestedAt', 40, true), priority: field('priority', 10, true), plannedAt: field('plannedAt', 40), sourceUrl: field('sourceUrl', 2048), status: field('status', 20, true) };
    if (!exports.poolPriorities.includes(value.priority) || !exports.poolStatuses.includes(value.status))
        throw new Error('优先级或需求状态无效');
    for (var _i = 0, _a = [value.requestedAt, value.plannedAt]; _i < _a.length; _i++) {
        var date = _a[_i];
        if (date && (!/^\d{4}-\d\d-\d\dT/.test(date) || !Number.isFinite(Date.parse(date))))
            throw new Error('请填写有效时间');
    }
    if (value.sourceUrl) {
        var url = void 0;
        try {
            url = new URL(value.sourceUrl);
        }
        catch (_b) {
            throw new Error('需求地址须为 HTTP 或 HTTPS 链接');
        }
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
            throw new Error('需求地址须为 HTTP 或 HTTPS 链接');
    }
    var workLogs = r.workLogs === undefined ? undefined : validatePoolWorkLogs(r.workLogs);
    return __assign(__assign(__assign({}, value), (workLogs === undefined ? {} : { workLogs: workLogs })), { requestedAt: new Date(value.requestedAt).toISOString(), plannedAt: value.plannedAt ? new Date(value.plannedAt).toISOString() : '' });
}
function validatePoolWorkLogs(raw) {
    if (!Array.isArray(raw) || raw.length > 200)
        throw new Error('工时记录最多 200 条');
    return raw.map(function (entry) {
        if (!entry || typeof entry !== 'object')
            throw new Error('工时记录无效');
        var date = entry.date, hours = entry.hours, note = entry.note;
        if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)
            throw new Error('请选择有效的工时日期');
        if (typeof hours !== 'number' || !Number.isFinite(hours) || hours <= 0 || hours > 24 || Math.abs(hours * 100 - Math.round(hours * 100)) > 1e-8)
            throw new Error('每条工时需大于 0 且不超过 24 小时，最多两位小数');
        if (typeof note !== 'string' || note.trim().length > 2000)
            throw new Error('工作说明最多 2000 字');
        return { date: date, hours: hours, note: note.trim() };
    });
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newsTimeZone = newsTimeZone;
exports.newsDay = newsDay;
exports.formatNewsTime = formatNewsTime;
exports.newsRange = newsRange;
function newsTimeZone(value) { try {
    new Intl.DateTimeFormat('zh-CN', { timeZone: value || 'Asia/Shanghai' }).format();
    return value || 'Asia/Shanghai';
}
catch (_a) {
    return 'Asia/Shanghai';
} }
function newsDay(value, timeZone) { return new Intl.DateTimeFormat('en-CA', { timeZone: newsTimeZone(timeZone), year: 'numeric', month: '2-digit', day: '2-digit' }).format(value); }
function formatNewsTime(value, timeZone) {
    if (timeZone === void 0) { timeZone = 'Asia/Shanghai'; }
    if (!value || !Number.isFinite(Date.parse(value)))
        return '发布时间未知';
    return new Intl.DateTimeFormat('zh-CN', { timeZone: newsTimeZone(timeZone), year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(value));
}
function newsRange(report) { return report.period === 'today' ? '今天（当地日期）' : report.period === 'yesterday' ? '昨天（当地日期）' : report.hours ? report.hours % 24 === 0 ? "\u8FD1 ".concat(report.hours / 24, " \u5929") : "\u8FD1 ".concat(report.hours, " \u5C0F\u65F6") : '不限时间'; }

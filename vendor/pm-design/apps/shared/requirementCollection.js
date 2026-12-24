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
exports.collectionPeriods = exports.collectionInboxTabs = exports.collectionFollowLabels = exports.defaultCollectionConfig = exports.collectionReplyLabels = exports.collectionTypeLabels = exports.collectionTypes = void 0;
exports.validateCollectionConfig = validateCollectionConfig;
exports.collectionFollowState = collectionFollowState;
exports.collectionCommunication = collectionCommunication;
exports.collectionTopicViews = collectionTopicViews;
exports.collectionRecordType = collectionRecordType;
exports.collectionMatchesInboxTab = collectionMatchesInboxTab;
exports.collectionIsHandled = collectionIsHandled;
exports.collectionPeriodRange = collectionPeriodRange;
exports.collectionTypes = ['question', 'requirement', 'bug', 'task', 'notice', 'other', 'awaiting'];
exports.collectionTypeLabels = { question: '问题', requirement: '需求', bug: '缺陷', task: '任务', notice: '通知', other: '其他', awaiting: '待回复', handled: '已处理' };
exports.collectionReplyLabels = { unknown: '待核对', suspected_pending: '疑似待回复', suspected_replied: '疑似已回复', replied: '已引用回复', no_reply_needed: '无需回复' };
exports.defaultCollectionConfig = { profile: '', agent: 'codex', enabled: false, intervalMinutes: 15, initialDays: 1, privateChats: true, mentions: true, autoAnalyze: true };
function validateCollectionConfig(raw) {
    var r = raw;
    if (!r || typeof r !== 'object')
        throw Error('配置无效');
    if (typeof r.profile !== 'string' || r.profile.length > 250 || r.profile && !/^[^:\s]+:[^:\s]+$/.test(r.profile))
        throw Error('请选择授权的组织与账号');
    if (!['codex', 'hermes', 'deepseek', 'kimi', 'glm', 'qwen', 'harness', 'cursor', 'openclaw'].includes(r.agent))
        throw Error('请选择已配置的本机或 API 智能体');
    if (![5, 15, 30, 60].includes(r.intervalMinutes) || !Number.isInteger(r.initialDays) || r.initialDays < 1 || r.initialDays > 7)
        throw Error('采集频率或首次时间范围无效');
    if (['enabled', 'privateChats', 'mentions', 'autoAnalyze'].some(function (k) { return typeof r[k] !== 'boolean'; }) || !r.privateChats && !r.mentions)
        throw Error('至少选择一种消息来源');
    if (r.enabled && !r.profile)
        throw Error('请先连接并选择钉钉账号');
    return __assign(__assign({}, exports.defaultCollectionConfig), Object.fromEntries(Object.keys(exports.defaultCollectionConfig).map(function (k) { return [k, r[k]]; })));
}
exports.collectionFollowLabels = { all: '全部', follow: '待跟进', responded: '已回应', review: '待核对', quiet: '无需跟进', handled: '已处理' };
function collectionFollowState(item) {
    if (item.status === 'handled')
        return 'handled';
    if (item.manualReply === 'confirmed_replied')
        return 'responded';
    if (item.manualReply === 'needs_followup')
        return 'follow';
    if (item.manualReply === 'no_reply_needed')
        return 'quiet';
    if (!item.analysis)
        return 'review';
    if (['notice', 'other'].includes(item.analysis.type))
        return 'quiet';
    if (['replied', 'suspected_replied'].includes(item.analysis.reply))
        return 'responded';
    if (item.analysis.reply === 'unknown')
        return 'review';
    return 'follow';
}
function collectionCommunication(item) {
    var _a;
    if (item.manualReply === 'confirmed_replied')
        return '你已确认回复；事项是否完成仍需单独确认。';
    if (item.manualReply === 'needs_followup')
        return '你已确认仍需跟进，后续 AI 判断不会覆盖此结论。';
    if (item.manualReply === 'no_reply_needed')
        return '你已确认无需继续回复。';
    var reply = (_a = item.analysis) === null || _a === void 0 ? void 0 : _a.reply;
    if (reply === 'replied')
        return '已找到本人对原消息的引用回复；事项是否完成仍需确认。';
    if (reply === 'suspected_replied')
        return 'AI 发现可能对应的回应，请查看聊天核对；不代表事项已完成。';
    if (!item.analysis || reply === 'unknown')
        return '尚不能确认是否已回应，请结合已采集聊天核对。';
    if (reply === 'no_reply_needed')
        return 'AI 判断无需继续回复；如属于需求或任务，仍需确认后续推进。';
    return 'AI 暂未发现明确回应，建议继续跟进。';
}
function collectionTopicViews(items) {
    var groups = new Map();
    for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
        var item = items_1[_i];
        var key = JSON.stringify([item.sourceProfile || '', item.message.conversationId, item.topicId || item.id, item.status, item.manualReply || '']);
        groups.set(key, __spreadArray(__spreadArray([], (groups.get(key) || []), true), [item], false));
    }
    return __spreadArray([], groups.values(), true).map(function (members) { if (members.length < 2)
        return members[0]; var sorted = __spreadArray([], members, true).sort(function (a, b) { return b.message.sentAt.localeCompare(a.message.sentAt); }); var first = sorted[0]; var pending = sorted.find(function (i) { var _a; return ((_a = i.analysis) === null || _a === void 0 ? void 0 : _a.reply) === 'suspected_pending'; }), unknown = sorted.find(function (i) { return !i.analysis || i.analysis.reply === 'unknown'; }); var representative = pending || unknown || first; return __assign(__assign({}, first), { analysis: representative.analysis ? __assign(__assign({}, representative.analysis), { summary: first.topicTitle || representative.analysis.summary }) : null, members: sorted }); });
}
function collectionRecordType(analysis) {
    if (!analysis)
        return null;
    if (['requirement', 'task'].includes(analysis.type))
        return 'requirement';
    if (['question', 'bug'].includes(analysis.type))
        return 'question';
    if (analysis.type === 'awaiting' && !['replied', 'suspected_replied', 'no_reply_needed'].includes(analysis.reply) || analysis.reply === 'suspected_pending')
        return 'awaiting';
    return null;
}
exports.collectionInboxTabs = { requirement: '需求', question: '问题', awaiting: '待回复', handled: '已处理' };
function collectionMatchesInboxTab(item, tab) {
    if (tab === 'handled')
        return collectionIsHandled(item);
    if (collectionIsHandled(item))
        return false;
    return (item.members || [item]).some(function (m) { return tab === 'awaiting' ? (collectionRecordType(m.analysis) === 'awaiting' || collectionRecordType(m.analysis) !== null && collectionFollowState(m) === 'follow') : collectionRecordType(m.analysis) === tab; });
}
function collectionIsHandled(item) { return item.status === 'handled' || !!item.poolId; }
exports.collectionPeriods = { all: '全部时间', last_week: '上周', this_week: '本周', last_month: '上月', this_month: '本月' };
/** Natural calendar periods in Asia/Shanghai; end is exclusive. */
function collectionPeriodRange(period, now) {
    if (now === void 0) { now = new Date(); }
    if (!Object.prototype.hasOwnProperty.call(exports.collectionPeriods, period))
        throw Error('时间范围无效');
    if (period === 'all')
        return { start: null, end: null };
    var offset = 8 * 3600000, local = new Date(now.getTime() + offset), year = local.getUTCFullYear(), month = local.getUTCMonth(), day = local.getUTCDate();
    var start, end;
    if (period === 'this_week' || period === 'last_week') {
        var monday = Date.UTC(year, month, day) - (local.getUTCDay() + 6) % 7 * 86400000;
        start = monday - (period === 'last_week' ? 7 * 86400000 : 0);
        end = start + 7 * 86400000;
    }
    else {
        start = Date.UTC(year, month - (period === 'last_month' ? 1 : 0), 1);
        end = Date.UTC(year, month + (period === 'this_month' ? 1 : 0), 1);
    }
    return { start: new Date(start - offset).toISOString(), end: new Date(end - offset).toISOString() };
}

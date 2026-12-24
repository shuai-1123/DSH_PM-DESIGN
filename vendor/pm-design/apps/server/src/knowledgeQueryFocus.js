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
exports.knowledgeQueryFocus = knowledgeQueryFocus;
exports.knowledgeFocusScore = knowledgeFocusScore;
/** Separate the business entity from the wording of a Chinese question. */
function knowledgeQueryFocus(query) {
    var _a, _b;
    var domain = ((_a = query.match(/\b(?:scm|oms|wms|crm|tms|fba|erp)\b/i)) === null || _a === void 0 ? void 0 : _a[0]) || ((_b = query.match(/(?:scm|oms|wms|crm|tms|fba|erp)(?=[\u4e00-\u9fff])/i)) === null || _b === void 0 ? void 0 : _b[0]) || '';
    var sourceIntent = /来源|来自|哪.*生成|如何生成/.test(query);
    var cleaned = query.replace(/^(?:请|帮我|请问|查询|查下|查一下|介绍|分析|看看|一下|搜索|检索)+/g, '').replace(/(?:数据来源|来源|来自哪里|是什么|有哪些|怎么样|怎么|如何|为什么|的数据|数据|相关|情况|信息|规则|流程|说明|介绍|查询)/g, ' ').replace(/[的与和及呢吗呀？?]/g, ' ');
    var entities = __spreadArray([], cleaned.matchAll(/[\u4e00-\u9fff]{2,12}/g), true).map(function (m) { return m[0]; }).filter(function (t) { return t.length >= 2; });
    return { domain: domain.toLowerCase(), entities: entities, sourceIntent: sourceIntent };
}
function knowledgeFocusScore(focus, title, heading, content) {
    var score = 0;
    var label = (title + ' ' + heading).toLowerCase(), blob = (label + ' ' + content).toLowerCase();
    if (focus.domain)
        score += label.includes(focus.domain) ? 80 : blob.includes(focus.domain) ? 15 : -80;
    for (var _i = 0, _a = focus.entities; _i < _a.length; _i++) {
        var entity = _a[_i];
        score += title.includes(entity) ? 100 : heading.includes(entity) ? 60 : content.includes(entity) ? 20 : 0;
    }
    if (focus.sourceIntent) {
        for (var _b = 0, _c = ['source_type', '来源类型', '采购分配单', '直接创建']; _b < _c.length; _b++) {
            var term = _c[_b];
            if (content.includes(term))
                score += 25;
        }
    }
    return score;
}

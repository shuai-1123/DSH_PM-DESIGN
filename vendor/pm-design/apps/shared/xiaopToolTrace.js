"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.describeXiaopTool = describeXiaopTool;
var names = {
    present_document: '整理文档草稿', read_document: '读取文档',
    write_document: '保存文档', create_project: '创建需求',
    web_search: '检索公开资料', read_web: '阅读网页', query_pm_data: '查询 PM Design 数据',
};
// Describe only allowlisted metadata; never include document bodies or raw arguments.
function describeXiaopTool(name, args) {
    if (args === void 0) { args = {}; }
    var types = { requirements: '需求分析', prd: 'PRD', prototype: '原型', prd_review: '需求评审' };
    var type = typeof args.type === 'string' ? types[args.type] : '';
    if (name === 'query_pm_data') {
        var resources = { projects: '需求列表', document: '需求文档', users: '需求成员' };
        return "\u67E5\u8BE2".concat(resources[String(args.resource)] || 'PM Design 数据').concat(type ? " \u00B7 ".concat(type) : '');
    }
    return "".concat(names[name] || '处理请求').concat(type && ['present_document', 'read_document', 'write_document'].includes(name) ? " \u00B7 ".concat(type) : '');
}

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
exports.parseXiaopProgress = parseXiaopProgress;
exports.xiaopProgressLabel = xiaopProgressLabel;
var xiaopToolTrace_js_1 = require("./xiaopToolTrace.js");
var stages = new Set(['connecting', 'waiting', 'receiving', 'reasoning', 'tool_input', 'validating', 'retrying']);
var names = new Set(['present_document', 'read_document', 'write_document', 'create_project', 'web_search', 'read_web', 'query_pm_data']);
/** Progress carries only fixed stages, allowlisted tool names and counts, never raw arguments. */
function parseXiaopProgress(value) {
    if (!value || typeof value !== 'object')
        return null;
    var v = value;
    if (!stages.has(String(v.stage)))
        return null;
    return __assign(__assign({ stage: v.stage }, (typeof v.name === 'string' && names.has(v.name) ? { name: v.name } : {})), (Number.isSafeInteger(v.characters) && Number(v.characters) >= 0 ? { characters: Math.min(Number(v.characters), 1000000) } : {}));
}
function xiaopProgressLabel(p) {
    var labels = { connecting: '正在连接 Agent 服务', waiting: '请求已发送，等待 Agent 返回', receiving: '正在接收回复', reasoning: '模型思考中，尚未返回正文', tool_input: '正在生成工具参数', validating: '正在校验返回内容', retrying: '返回格式不完整，正在重试' };
    var label = p.stage === 'tool_input' && p.name === 'present_document' ? '正在生成文档内容' : labels[p.stage];
    return label + (p.stage === 'tool_input' && p.name ? " \u00B7 ".concat((0, xiaopToolTrace_js_1.describeXiaopTool)(p.name)) : '');
}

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
exports.AgentToolActivity = void 0;
/** Tool activity is observable work, not a claim about hidden model reasoning. */
var AgentToolActivity = /** @class */ (function () {
    function AgentToolActivity() {
        this.tools = new Map();
    }
    AgentToolActivity.prototype.update = function (tool) { this.tools.set(tool.id, tool); };
    AgentToolActivity.prototype.message = function () {
        var tools = __spreadArray([], this.tools.values(), true);
        if (!tools.length)
            return null;
        var active = tools.filter(function (t) { return t.status === 'running' || t.status === 'pending'; }).at(-1);
        var completed = tools.filter(function (t) { return t.status === 'completed'; }).length;
        if (active) {
            var title = active.title.split(' · ')[0].toLowerCase().replace(/[^a-z]/g, '');
            var action = /^(readimage|screenshot)$/.test(title) ? '检查页面截图' : /^(write|writefile|edit|editfile|applypatch)$/.test(title) ? '写入文件' : /^(read|readfile)$/.test(title) ? '读取文件' : /^(bash|shell|exec|runcommand)$/.test(title) ? '执行命令' : '执行工具';
            return (active.status === 'pending' ? '等待' : '正在') + action + "\uFF08\u5DF2\u5B8C\u6210 ".concat(completed, " \u6B21\u5DE5\u5177\u64CD\u4F5C\uFF09");
        }
        return "\u5DF2\u5B8C\u6210 ".concat(completed, " \u6B21\u5DE5\u5177\u64CD\u4F5C\uFF0C\u7B49\u5F85\u540E\u7EED\u7ED3\u679C");
    };
    return AgentToolActivity;
}());
exports.AgentToolActivity = AgentToolActivity;

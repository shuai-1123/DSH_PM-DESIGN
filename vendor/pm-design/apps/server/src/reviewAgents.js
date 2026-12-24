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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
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
exports.reviewAgent = reviewAgent;
exports.reviewAgentCatalog = reviewAgentCatalog;
exports.reviewAgentHistory = reviewAgentHistory;
var reviewTools_js_1 = require("../../shared/reviewTools.js");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_url_1 = require("node:url");
var reviewSpace_js_1 = require("../../shared/reviewSpace.js");
function reviewAgent(id) {
    var role = reviewSpace_js_1.REVIEW_ROLES.find(function (item) { return item.id === id; });
    if (!role)
        throw new Error('未知的评审子Agent');
    var skillRoot = process.env.PM_REVIEW_SKILLS_DIR || process.env.PM_DESIGN_SKILLS_DIR || (process.env.PM_DESIGN_ROOT ? node_path_1.default.join(process.env.PM_DESIGN_ROOT, 'skills') : (0, node_url_1.fileURLToPath)(new URL('../../../skills/', import.meta.url)));
    var skillPath = node_path_1.default.join(skillRoot, role.skill, 'SKILL.md');
    if (process.env.PM_REVIEW_SKILLS_DIR && !node_fs_1.default.existsSync(skillPath))
        throw new Error('评审子Agent技能尚未安装');
    var skill = node_fs_1.default.existsSync(skillPath) ? node_fs_1.default.readFileSync(skillPath, 'utf8') : '';
    return __assign(__assign({}, role), { parent: 'xiaop', version: 3, system: "".concat(reviewSpace_js_1.REVIEW_COMMON_RULES, "\n\u4F60\u672C\u6B21\u7684\u89D2\u8272\u662F").concat(role.name, "\u3002\u4E13\u8D23\uFF1A").concat(role.focus, "\n\u672C\u89D2\u8272\u68C0\u67E5\u6E05\u5355\uFF1A").concat(JSON.stringify(reviewSpace_js_1.REVIEW_CRITERIA[role.id]), "\u3002\u9996\u8F6E\u8BC4\u5BA1\u9010\u9879\u8F93\u51FAchecks\uFF0Cid\u5FC5\u987B\u5BF9\u5E94\u6E05\u5355\uFF0C\u6BCF\u9879\u5199\u901A\u8FC7/\u6709\u7F3A\u53E3/\u5F85\u786E\u8BA4/\u4E0D\u9002\u7528\u53CA\u5177\u4F53\u4F9D\u636E\uFF1B\u53EA\u6709\u5355\u4EFD\u6750\u6599\u65F6\uFF0C\u4E0D\u80FD\u68C0\u67E5\u7684\u7EF4\u5EA6\u5199\u5F85\u786E\u8BA4\u6216\u4E0D\u9002\u7528\uFF0C\u4E0D\u7F16\u9020\u4E8B\u5B9E\u3002\u804A\u5929\u5BA4\u8FFD\u95EE\u53EA\u9700\u8F93\u51FA\u672C\u6B21\u6D89\u53CA\u7684\u68C0\u67E5\u9879\u3002").concat(skill ? "\n\u672C\u89D2\u8272\u5DF2\u5B89\u88C5\u7684\u8BC4\u5BA1\u6280\u80FD\uFF1A\n".concat(skill) : '') });
}
function reviewAgentCatalog() { return reviewSpace_js_1.REVIEW_ROLES.map(function (_a) {
    var id = _a.id;
    var _b = reviewAgent(id), system = _b.system, agent = __rest(_b, ["system"]);
    return agent;
}); }
/** Server-owned role and skill are prepended at the cloud boundary. */
function reviewAgentHistory(id, messages, toolMode) {
    if (toolMode === void 0) { toolMode = false; }
    return __spreadArray([{ role: 'system', content: reviewAgent(id).system + (toolMode ? '\n' + (0, reviewTools_js_1.reviewToolProtocol)(id) : '') }], messages, true);
}

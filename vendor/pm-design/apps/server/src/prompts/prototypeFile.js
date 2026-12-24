"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildPrototypeFilePrompt = buildPrototypeFilePrompt;
var toolRecoveryPrompt_js_1 = require("../agents/toolRecoveryPrompt.js");
var prototypeStylePrompt_js_1 = require("../prototypeStylePrompt.js");
var prototypePromptPolicy_js_1 = require("../prototypePromptPolicy.js");
var prototypePromptCompaction_js_1 = require("../prototypePromptCompaction.js");
/** 文件任务已经完成意图和范围确认，不再注入聊天分流/表单/artifact 流水线。 */
function buildPrototypeFilePrompt(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    var lines = [
        "你正在执行已确认的 PM Design 原型文件编辑任务。只完成本轮授权修改，不重新访谈、不重发确认表单、不执行历史任务。",
        input.fromBriefOnly ? "当前目录 prototype.html 是空白工作稿，本条消息包含完整需求、页面清单和样式；直接创建本轮原型，不读取项目文档。" : "当前目录 prototype.html 是正式稿副本，本条消息已包含完整本轮任务，TASK.md 为同一任务的备份，PRD.md 是需求参考。使用文件工具定位目标并精确修改；不要在聊天中输出源码。",
    ];
    if (!input.fromBriefOnly && ((_a = input.requirements) === null || _a === void 0 ? void 0 : _a.trim()))
        lines.push("【首次生成需求参考】", input.requirements);
    if ((_b = input.skill) === null || _b === void 0 ? void 0 : _b.content.trim())
        lines.push("【本轮所选原型 Skill：业务内容、正文组织和设计遵循此 Skill；系统保护与文件交付契约保持不变】", input.skill.label, (0, prototypePromptPolicy_js_1.prototypeSkillContent)(input.skill.content));
    if (!input.fromBriefOnly && ((_d = (_c = input.extras) === null || _c === void 0 ? void 0 : _c.agentsMd) === null || _d === void 0 ? void 0 : _d.trim()))
        lines.push("【项目约定】", input.extras.agentsMd.slice(0, 4000));
    if (!input.fromBriefOnly && ((_f = (_e = input.extras) === null || _e === void 0 ? void 0 : _e.citedContext) === null || _f === void 0 ? void 0 : _f.trim()))
        lines.push("【用户引用资料】", input.extras.citedContext.slice(0, 14000));
    for (var _i = 0, _j = (input.fromBriefOnly ? [] : ((_g = input.extras) === null || _g === void 0 ? void 0 : _g.citations) || []); _i < _j.length; _i++) {
        var citation = _j[_i];
        lines.push("\u3010\u5F15\u7528\uFF1A".concat(citation.title, " ").concat(citation.heading || "", "\u3011"), citation.content.slice(0, 2500));
    }
    for (var _k = 0, _l = ((_h = input.extras) === null || _h === void 0 ? void 0 : _h.attachments) || []; _k < _l.length; _k++) {
        var attachment = _l[_k];
        lines.push("\u3010\u9644\u4EF6\uFF1A".concat(attachment.filename, "\u3011"), attachment.isImage && attachment.attachedViaCli ? "图片已随本次调用附带，请读取图片。" : attachment.text.slice(0, 8000));
    }
    lines.push("【本轮已确认任务与最高优先级文件交付契约】", input.optimized ? input.message : (0, prototypePromptCompaction_js_1.compactPrototypeSystemText)((0, prototypeStylePrompt_js_1.ensurePrototypeStylePrompt)(input.message)));
    return (0, toolRecoveryPrompt_js_1.withToolRecoveryPrompt)(lines.join("\n\n"));
}

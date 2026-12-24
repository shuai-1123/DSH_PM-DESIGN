"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listUsableVisionChatAgents = listUsableVisionChatAgents;
exports.resolveVisionChatAgent = resolveVisionChatAgent;
var settings_js_1 = require("./settings.js");
function isUsableVisionAgent(item) {
    if (!item || !(0, settings_js_1.isChatCliAgent)(item.id))
        return false;
    if (!item.available || item.authOk === false)
        return false;
    return item.visionCapable === true;
}
function listUsableVisionChatAgents(agents) {
    var out = [];
    var _loop_1 = function (id) {
        var candidate = agents.find(function (item) { return item.id === id; });
        if (!isUsableVisionAgent(candidate))
            return "continue";
        out.push({ agent: candidate.id, label: candidate.label });
    };
    for (var _i = 0, _a = ["codex", "cursor", "hermes"]; _i < _a.length; _i++) {
        var id = _a[_i];
        _loop_1(id);
    }
    return out;
}
/**
 * 图片任务必须路由给真正声明支持视觉的 Agent。
 * 优先保留用户当前选择，未指定时才自动选择；显式选择不可用时交由用户处理。
 */
function resolveVisionChatAgent(agents, preferred) {
    var requested = String(preferred || "").trim();
    var preferredInfo = agents.find(function (item) { return item.id === requested; });
    if (isUsableVisionAgent(preferredInfo)) {
        return {
            agent: preferredInfo.id,
            label: preferredInfo.label,
            autoSwitched: false,
            previousAgent: requested,
        };
    }
    if (requested)
        return null;
    for (var _i = 0, _a = listUsableVisionChatAgents(agents); _i < _a.length; _i++) {
        var candidate = _a[_i];
        return {
            agent: candidate.agent,
            label: candidate.label,
            autoSwitched: Boolean(requested && requested !== candidate.agent),
            previousAgent: requested,
        };
    }
    return null;
}

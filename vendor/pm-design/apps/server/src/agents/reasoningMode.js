"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reasoningModeAgents = exports.supportsReasoningMode = void 0;
exports.reasoningInstruction = reasoningInstruction;
exports.applyReasoningModeArgs = applyReasoningModeArgs;
var reasoningModes_js_1 = require("../../../shared/reasoningModes.js");
var reasoningModes_js_2 = require("../../../shared/reasoningModes.js");
Object.defineProperty(exports, "supportsReasoningMode", { enumerable: true, get: function () { return reasoningModes_js_2.supportsReasoningMode; } });
Object.defineProperty(exports, "reasoningModeAgents", { enumerable: true, get: function () { return reasoningModes_js_2.reasoningModeAgents; } });
function reasoningInstruction(mode) {
    return mode === 'light'
        ? '【本轮推理模式：轻量】不要写分析过程，不要复述规则。先用一句话说明改动，然后立刻只改授权节点。已有页面做最小局部修改，不要通读脚本，不要重画未点名内容。首次创建或明确整页生成必须完整交付当前影响范围。轻量只减少重复分析，不能省略系统硬性规则。'
        : '【本轮推理模式：全量】完整分析授权修改的影响、关联脚本、边界与交互后实现并自检。完整推理不等于全量重画；仍只修改已授权范围，遵守全部系统硬性规则和保存验收。';
}
function applyReasoningModeArgs(agent, args, mode) {
    if (!mode || !(0, reasoningModes_js_1.supportsReasoningMode)(agent))
        return args;
    var effort = mode === 'light' ? 'low' : 'high';
    if (agent === 'codex') {
        var next = [];
        for (var i = 0; i < args.length; i++) {
            if ((args[i] === '-c' || args[i] === '--config') && /^model_reasoning_effort\s*=/.test(args[i + 1] || '')) {
                i++;
                continue;
            }
            if (/^--config=model_reasoning_effort\s*=/.test(args[i]))
                continue;
            next.push(args[i]);
        }
        next.push('-c', 'model_reasoning_effort="' + effort + '"');
        return next;
    }
    if (agent === 'openclaw') {
        var next = [];
        for (var i = 0; i < args.length; i++) {
            if (args[i] === '--thinking') {
                i++;
                continue;
            }
            if (args[i].startsWith('--thinking='))
                continue;
            next.push(args[i]);
        }
        var index = next.findIndex(function (a) { return a === '--message' || a === '-m' || a === '--message-file'; });
        next.splice(index < 0 ? next.length : index, 0, '--thinking', effort);
        return next;
    }
    // Cursor has no universal reasoning flag; keep the user's model and use the scoped task instruction.
    return args;
}

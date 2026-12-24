"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reasoningModeAgents = void 0;
exports.supportsReasoningMode = supportsReasoningMode;
exports.reasoningModeAgents = ['openclaw', 'hermes', 'cursor', 'codex', 'kimi', 'harness', 'deepseek', 'glm', 'qwen'];
function supportsReasoningMode(agent) {
    return exports.reasoningModeAgents.includes(agent || '');
}

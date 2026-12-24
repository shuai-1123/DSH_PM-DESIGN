"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nextAgentActivityPhase = nextAgentActivityPhase;
/** Only real provider activity proves recovery. Timers and keepalives do not. */
function nextAgentActivityPhase(phase, event) {
    if (event.type === 'connection') {
        if (event.state === 'reconnecting')
            return 'reconnecting';
        if (event.state === 'recovered')
            return 'recovered';
        if (event.state === 'connected')
            return phase === 'reconnecting' ? 'recovered' : 'thinking';
        return undefined;
    }
    // Official cloud progress can omit private reasoning and text until the final answer.
    // Its provider status starts processing, but must not prove reconnect recovery.
    if ((phase === 'preparing' || phase === undefined) && event.type === 'status' && event.phase === 'thinking' &&
        (['小P正在处理', '小P正在生成'].includes(String(event.message || '')) || /^云端进度：(正在接收|正在生成|正在校验|返回格式)/.test(String(event.message || ''))))
        return 'thinking';
    var text = typeof event.text === 'string' ? event.text.trim() : '';
    var tool = event.type === 'tool' && event.tool && typeof event.tool === 'object' && typeof event.tool.id === 'string';
    var content = ['delta', 'thinking', 'agent_message'].includes(String(event.type)) && text &&
        !text.startsWith('Codex 已开始分析任务') && !text.includes('正在自动重连');
    if (!tool && !content)
        return undefined;
    if (phase === 'recovered')
        return undefined;
    return phase === 'reconnecting' ? 'recovered' : 'thinking';
}

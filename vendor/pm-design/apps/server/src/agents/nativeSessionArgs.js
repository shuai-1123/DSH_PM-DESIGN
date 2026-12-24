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
exports.isNativeAgent = isNativeAgent;
exports.validNativeSessionId = validNativeSessionId;
exports.nativeSessionArgs = nativeSessionArgs;
exports.managedSessionArgs = managedSessionArgs;
function isNativeAgent(agent) { return ['codex', 'hermes', 'openclaw', 'harness'].includes(agent); }
function validNativeSessionId(value) { return typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(value) && !['latest', 'last', 'default', 'main'].includes(value.toLowerCase()); }
/** Keep caller permissions/model settings. Never use an ambient --last/latest session. */
function nativeSessionArgs(agent, args, session) {
    var next = __spreadArray([], args, true);
    if (agent === 'codex') {
        if (!next.includes('exec'))
            throw new Error('当前 Codex 命令不是 exec 模式');
        var existing = next.indexOf('resume');
        if (existing >= 0)
            throw new Error('请移除自定义命令中固定的 Codex resume；会话由项目独立绑定');
        if (next.some(function (arg) { return ['--last', '--all', '--ephemeral'].includes(arg); }))
            throw new Error('当前 Codex 参数不支持独立持久会话');
        if (!session.sessionId)
            return next;
        if (!validNativeSessionId(session.sessionId))
            throw new Error('原生会话标识无效');
        var result = [];
        for (var i = 0; i < next.length; i++) {
            var arg = next[i];
            if (arg === '-s' || arg === '--sandbox') {
                result.push('-c', "sandbox_mode=".concat(JSON.stringify(next[++i])));
                continue;
            }
            if (arg.startsWith('--sandbox=')) {
                result.push('-c', "sandbox_mode=".concat(JSON.stringify(arg.slice(10))));
                continue;
            }
            if (['-C', '--cd', '--add-dir', '--color'].includes(arg)) {
                i++;
                continue;
            }
            if (/^(?:--cd|--add-dir|--color)=/.test(arg))
                continue;
            if (arg === '--full-auto') {
                result.push('-c', 'approval_policy="on-request"', '-c', 'sandbox_mode="workspace-write"');
                continue;
            }
            result.push(arg);
        }
        var index_1 = result.indexOf('exec');
        result.splice(index_1 + 1, 0, 'resume', session.sessionId);
        return result;
    }
    if (agent === 'hermes') {
        if (next.some(function (arg) { return ['--resume', '-r', '--continue', '-c'].includes(arg); }))
            throw new Error('请移除固定的 Hermes 续聊参数；会话由项目独立绑定');
        if (session.sessionId) {
            if (!validNativeSessionId(session.sessionId))
                throw new Error('原生会话标识无效');
            var i = next.indexOf('-q');
            next.splice(i < 0 ? next.length : i, 0, '--resume', session.sessionId);
        }
        return next;
    }
    if (agent === 'harness') {
        if (next.some(function (arg) { return arg === '--session-id' || arg.startsWith('--session-id='); }))
            throw new Error('请移除固定的 Harness 会话参数');
        if (session.sessionId) {
            if (!validNativeSessionId(session.sessionId))
                throw new Error('原生会话标识无效');
            next.push('--session-id', session.sessionId);
        }
        return next;
    }
    if (!session.sessionKey || !validNativeSessionId(session.sessionKey))
        throw new Error('OpenClaw 会话键无效');
    // Retain the configured agent, but never a phone target, delivery target, or another session.
    var cleaned = [];
    for (var i = 0; i < next.length; i++) {
        if (['--session-id', '--session-key', '--to', '-t', '--reply-to', '--reply-channel'].includes(next[i])) {
            i++;
            continue;
        }
        if (/^(?:--session-id|--session-key|--to|--reply-to|--reply-channel)=/.test(next[i]) || next[i] === '--deliver')
            continue;
        cleaned.push(next[i]);
    }
    var index = cleaned.findIndex(function (arg) { return arg === '--message' || arg === '-m' || arg === '--message-file'; });
    cleaned.splice(index < 0 ? cleaned.length : index, 0, '--session-key', session.sessionKey);
    return cleaned;
}
/** Stateless fallback must not accidentally continue a configured ambient session. */
function managedSessionArgs(agent, args, workspace, uniqueKey) {
    if (agent === 'openclaw') {
        var index = args.indexOf('--agent');
        var selected = index >= 0 ? args[index + 1] : 'main';
        return nativeSessionArgs('openclaw', args, { workspace: workspace, sessionKey: "agent:".concat(selected, ":pm-managed:").concat(uniqueKey) });
    }
    var next = [];
    for (var i = 0; i < args.length; i++) {
        var arg = args[i];
        if (agent === 'codex' && arg === 'resume') {
            if (args[i + 1] && !args[i + 1].startsWith('-'))
                i++;
            continue;
        }
        if (agent === 'codex' && ['--last', '--all'].includes(arg))
            continue;
        if (agent === 'hermes' && ['--resume', '-r', '--continue', '-c'].includes(arg)) {
            if (args[i + 1] && !args[i + 1].startsWith('-'))
                i++;
            continue;
        }
        if (agent === 'harness' && arg === '--session-id') {
            i++;
            continue;
        }
        if (agent === 'harness' && arg.startsWith('--session-id='))
            continue;
        next.push(arg);
    }
    if (agent === 'codex' && !next.includes('--ephemeral'))
        next.push('--ephemeral');
    return next;
}

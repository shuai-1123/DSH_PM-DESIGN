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
exports.RuntimeJsonStreamClassifier = void 0;
exports.cursorStructuredArgs = cursorStructuredArgs;
exports.openClawStructuredArgs = openClawStructuredArgs;
var toolDisplay_js_1 = require("./toolDisplay.js");
var contentText = function (value) { return typeof value === 'string' ? value : Array.isArray(value) ? value.map(function (v) { return (v === null || v === void 0 ? void 0 : v.type) === 'text' ? String(v.text || '') : ''; }).join('') : ''; };
var toolName = function (value) { return String(value || 'Tool').replace(/[^a-zA-Z0-9_.:-]/g, ' ').trim().slice(0, 80) || 'Tool'; };
/** Cursor NDJSON and OpenClaw event/envelope output. Never renders prompts, raw arguments or tool output. */
var RuntimeJsonStreamClassifier = /** @class */ (function () {
    function RuntimeJsonStreamClassifier(runtime) {
        this.runtime = runtime;
        this.buffer = '';
        this.pretty = '';
        this.answer = '';
        this.partialSeen = false;
        this.snapshot = '';
        this.summarySeen = false;
        this.sawToolEvent = false;
        this.error = '';
        this.harnessProgress = '';
        this.harnessTools = new Map();
        this.cursorTools = new Map();
        this.harnessStarted = false;
    }
    Object.defineProperty(RuntimeJsonStreamClassifier.prototype, "progressMessage", {
        /** Protocol lifecycle only; never exposes private reasoning or tool payloads. */
        get: function () { return this.harnessProgress; },
        enumerable: false,
        configurable: true
    });
    Object.defineProperty(RuntimeJsonStreamClassifier.prototype, "finalText", {
        get: function () { var _a; return (_a = this.canonical) !== null && _a !== void 0 ? _a : this.answer; },
        enumerable: false,
        configurable: true
    });
    RuntimeJsonStreamClassifier.prototype.feed = function (chunk) {
        var _this = this;
        this.buffer += chunk;
        var lines = this.buffer.split(/\r?\n/);
        this.buffer = lines.pop() || '';
        var pieces = lines.flatMap(function (line) { return _this.line(line); });
        if (this.buffer.length + this.pretty.length > 32 * 1024 * 1024) {
            this.buffer = '';
            this.pretty = '';
            this.error = 'Agent structured output exceeded 32 MiB';
        }
        return pieces;
    };
    RuntimeJsonStreamClassifier.prototype.flush = function () { var tail = this.buffer; this.buffer = ''; var pieces = tail ? this.line(tail) : []; if (this.pretty.trim())
        this.error = 'Agent returned incomplete structured output'; if (this.runtime === 'harness' && !this.error && this.canonical === undefined)
        this.error = 'DeepSeek Harness 未返回完整结束事件'; if (this.runtime === 'openclaw' && !this.error && this.canonical === undefined && !this.answer)
        this.error = 'OpenClaw 未返回可识别的执行结果，请检查命令配置与 CLI 输出'; return pieces; };
    RuntimeJsonStreamClassifier.prototype.line = function (line) {
        var raw = (this.pretty ? this.pretty + '\n' : '') + line;
        if (!raw.trim())
            return [];
        var value;
        try {
            value = JSON.parse(raw);
            this.pretty = '';
        }
        catch (_a) {
            if (this.pretty || /^\s*[{[]/.test(line))
                this.pretty = raw;
            return [];
        }
        if (!value || typeof value !== 'object')
            return [];
        return this.runtime === 'harness' ? this.harness(value) : this.runtime === 'cursor' ? this.cursor(value) : this.openclaw(value);
    };
    RuntimeJsonStreamClassifier.prototype.delta = function (text) { if (!text)
        return []; this.answer += text; return [{ kind: 'delta', text: text }]; };
    RuntimeJsonStreamClassifier.prototype.final = function (text) { this.canonical = text; if (!this.answer)
        return this.delta(text); if (text.startsWith(this.answer))
        return this.delta(text.slice(this.answer.length)); return []; };
    RuntimeJsonStreamClassifier.prototype.harness = function (value) {
        var _a;
        if (value.type === 'status') {
            if (value.phase === 'step_start' && Number.isSafeInteger(value.step) && value.step > 0) {
                this.harnessProgress = "\u7B49\u5F85\u7B2C ".concat(value.step, " \u6B65\u6A21\u578B\u8FD4\u56DE");
                return [];
            }
            if (value.phase === 'step_end') {
                this.harnessProgress = '本步模型输出已完成，正在继续处理';
                return [];
            }
            if (value.phase === 'turn_end') {
                this.harnessProgress = '本轮执行已结束，正在整理结果';
                return [];
            }
        }
        if (value.type === 'session' && typeof value.sessionId === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(value.sessionId))
            this.sessionId = value.sessionId;
        if (value.type === 'session' && typeof value.sessionId === 'string' && !this.harnessStarted) {
            this.harnessStarted = true;
            return [{ kind: 'thinking', text: 'Harness 已就绪，正在处理任务。\n' }];
        }
        if (value.type === 'tool_call' && typeof value.callId === 'string') {
            this.harnessProgress = '';
            var title = (0, toolDisplay_js_1.describeToolCall)(value.tool, value.input);
            this.harnessTools.set(value.callId, title);
            return [{ kind: 'tool', tool: { id: value.callId.slice(0, 128), title: title, status: 'running' } }];
        }
        if (value.type === 'tool_result' && typeof value.callId === 'string') {
            var title = this.harnessTools.get(value.callId) || 'Tool';
            this.harnessTools.delete(value.callId);
            return [{ kind: 'tool', tool: { id: value.callId.slice(0, 128), title: title, status: value.status === 'error' ? 'failed' : 'completed' } }];
        }
        // Intermediate text is capped by Harness; only final carries the lossless answer.
        // Raw reasoning, tool arguments and tool output are never rendered to the chat.
        if (value.type === 'final') {
            this.harnessProgress = '';
            var reason = typeof value.reason === 'string' ? value.reason : (_a = value.reason) === null || _a === void 0 ? void 0 : _a.kind;
            if (['error', 'failed', 'cancelled'].includes(reason))
                this.error = 'DeepSeek Harness 任务未正常完成';
            return typeof value.text === 'string' ? this.final(value.text) : [];
        }
        return [];
    };
    RuntimeJsonStreamClassifier.prototype.cursor = function (value) {
        var _a, _b, _c, _d, _e, _f, _g, _h;
        if (value.type === 'tool_call' && typeof value.call_id === 'string') {
            var call = value.tool_call || {};
            var key = Object.keys(call)[0] || 'tool';
            var detail = call[key] || {};
            var name_1 = key === 'function' ? (_a = call.function) === null || _a === void 0 ? void 0 : _a.name : key;
            var described = (0, toolDisplay_js_1.describeToolCall)(name_1, (_b = detail.args) !== null && _b !== void 0 ? _b : detail.arguments);
            var title = described.includes(' · ') ? described : this.cursorTools.get(value.call_id) || described;
            if (value.subtype === 'completed' || value.subtype === 'failed')
                this.cursorTools.delete(value.call_id);
            else
                this.cursorTools.set(value.call_id, title);
            var failed = value.is_error === true || ((_c = detail.result) === null || _c === void 0 ? void 0 : _c.error) != null || ((_d = detail.result) === null || _d === void 0 ? void 0 : _d.isError) === true || ((_e = detail.result) === null || _e === void 0 ? void 0 : _e.success) === false || typeof ((_g = (_f = detail.result) === null || _f === void 0 ? void 0 : _f.success) === null || _g === void 0 ? void 0 : _g.exitCode) === 'number' && detail.result.success.exitCode !== 0 || value.subtype === 'failed';
            return [{ kind: 'tool', tool: { id: value.call_id.slice(0, 128), title: title, status: failed ? 'failed' : value.subtype === 'completed' ? 'completed' : 'running' } }];
        }
        if (value.type === 'thinking') {
            var text = String(value.text || value.delta || '');
            return text ? [{ kind: 'thinking', text: text }] : [];
        }
        if (value.type === 'assistant') {
            var text = contentText((_h = value.message) === null || _h === void 0 ? void 0 : _h.content);
            if (value.model_call_id !== undefined)
                return [];
            if (value.timestamp_ms !== undefined) {
                this.partialSeen = true;
                return this.delta(text);
            }
            return this.partialSeen ? [] : this.delta(text);
        }
        if (value.type === 'result') {
            if (value.is_error === true || value.subtype === 'error') {
                this.error = 'Cursor returned a failed run';
                return [];
            }
            return typeof value.result === 'string' ? this.final(value.result) : [];
        }
        return [];
    };
    RuntimeJsonStreamClassifier.prototype.openclaw = function (value) {
        var _a, _b, _c;
        var event = value.event === 'agent' ? value.payload : value;
        var data = (event === null || event === void 0 ? void 0 : event.data) || {};
        if ((event === null || event === void 0 ? void 0 : event.stream) === 'tool' && typeof data.toolCallId === 'string') {
            this.sawToolEvent = true;
            var failed = data.isError === true || data.phase === 'error';
            var terminal = ['result', 'end', 'completed', 'error'].includes(data.phase);
            if (data.phase === 'start' || data.phase === 'call')
                this.snapshot = '';
            return [{ kind: 'tool', tool: { id: data.toolCallId.slice(0, 128), title: toolName(data.name), status: failed ? 'failed' : terminal ? 'completed' : 'running' } }];
        }
        if ((event === null || event === void 0 ? void 0 : event.stream) === 'reasoning') {
            var text_1 = typeof data.delta === 'string' ? data.delta : typeof data.text === 'string' ? data.text : '';
            return text_1 ? [{ kind: 'thinking', text: text_1 }] : [];
        }
        if ((event === null || event === void 0 ? void 0 : event.stream) === 'assistant') {
            if (typeof data.delta === 'string') {
                this.snapshot += data.delta;
                return this.delta(data.delta);
            }
            if (typeof data.text === 'string') {
                var next = data.text, text_2 = next.startsWith(this.snapshot) ? next.slice(this.snapshot.length) : next;
                this.snapshot = next;
                return this.delta(text_2);
            }
            return [];
        }
        if ((event === null || event === void 0 ? void 0 : event.stream) === 'lifecycle') {
            if (data.phase === 'error')
                this.error = 'OpenClaw returned a failed run';
            return [];
        }
        var root = value.result && typeof value.result === 'object' ? value.result : value;
        var id = (_b = (_a = root.meta) === null || _a === void 0 ? void 0 : _a.agentMeta) === null || _b === void 0 ? void 0 : _b.sessionId;
        if (typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(id))
            this.sessionId = id;
        if (value.ok === false || root.ok === false || ['error', 'timeout', 'cancelled'].includes(root.status)) {
            this.error = 'OpenClaw run did not complete successfully';
            return [];
        }
        var text = typeof root.final === 'string' ? root.final : Array.isArray(root.payloads) ? root.payloads.map(function (p) { return typeof p.text === 'string' ? p.text : ''; }).filter(Boolean).join('\n\n') : undefined;
        if (text === undefined)
            return [];
        var pieces = this.final(text);
        var summary = root.toolSummary || ((_c = root.meta) === null || _c === void 0 ? void 0 : _c.toolSummary);
        if (!this.sawToolEvent && !this.summarySeen && summary && Number.isSafeInteger(summary.calls) && summary.calls > 0) {
            this.summarySeen = true;
            var names = Array.isArray(summary.tools) ? summary.tools.slice(0, 20).map(toolName).join(', ') : '';
            // An aggregate is labelled explicitly; it is never expanded into invented per-call events.
            pieces.push({ kind: 'tool', tool: __assign({ id: 'tool-summary', title: "OpenClaw tool summary (".concat(summary.calls, " calls)").concat(names ? ': ' + names : ''), status: Number(summary.failures) > 0 ? 'failed' : 'completed' }, (Number.isFinite(summary.totalToolTimeMs) && summary.totalToolTimeMs >= 0 ? { durationMs: summary.totalToolTimeMs } : {})) });
        }
        return pieces;
    };
    return RuntimeJsonStreamClassifier;
}());
exports.RuntimeJsonStreamClassifier = RuntimeJsonStreamClassifier;
function cursorStructuredArgs(args) {
    var result = [];
    for (var i = 0; i < args.length; i++) {
        if (args[i] === '--output-format') {
            i++;
            continue;
        }
        if (args[i].startsWith('--output-format=') || args[i] === '--stream-partial-output')
            continue;
        result.push(args[i]);
    }
    result.push('--output-format', 'stream-json');
    if (!result.includes('--stream-partial-output'))
        result.push('--stream-partial-output');
    return result;
}
function openClawStructuredArgs(args) {
    if (args.includes('--json'))
        return __spreadArray([], args, true);
    var result = __spreadArray([], args, true);
    var index = result.findIndex(function (arg) { return arg === '--message' || arg === '-m' || arg === '--message-file'; });
    result.splice(index < 0 ? result.length : index, 0, '--json');
    return result;
}

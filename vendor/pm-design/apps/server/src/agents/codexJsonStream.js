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
exports.CodexJsonStreamClassifier = void 0;
var toolDisplay_js_1 = require("./toolDisplay.js");
function collectText(value) {
    if (typeof value === "string")
        return value.trim() ? [value.trim()] : [];
    if (Array.isArray(value))
        return value.flatMap(function (entry) { return collectText(entry); });
    if (!value || typeof value !== "object")
        return [];
    var record = value;
    if (typeof record.text === "string" && record.text.trim()) {
        return [record.text.trim()];
    }
    return [];
}
/**
 * Codex CLI 各版本的 reasoning summary 结构并不完全一致：旧版直接放 text，
 * 新版可能放在 summary/content 数组。这里只读取安全摘要字段，不读取 raw reasoning。
 */
function readReasoningSummary(item) {
    var values = [item.text, item.summary, item.content]
        .flatMap(function (value) { return collectText(value); })
        .map(function (text) { return text.replace(/<!--\s*-->/g, "").trim(); })
        .filter(Boolean);
    return __spreadArray([], new Set(values), true).join("\n");
}
/** 将 `codex exec --json` 的 JSONL 事件拆成独立思考通道与正式答复。 */
var CodexJsonStreamClassifier = /** @class */ (function () {
    function CodexJsonStreamClassifier() {
        this.turnCompleted = false;
        this.turnFailed = false;
        this.activeTools = new Set();
        this.buffer = "";
        this.seenReasoning = new Set();
        this.toolTitles = new Map();
        this.itemText = new Map();
    }
    Object.defineProperty(CodexJsonStreamClassifier.prototype, "canFinishSourceTurn", {
        get: function () { return this.turnCompleted && !this.turnFailed && this.activeTools.size === 0; },
        enumerable: false,
        configurable: true
    });
    CodexJsonStreamClassifier.prototype.feed = function (chunk) {
        var _this = this;
        this.buffer += chunk;
        var lines = this.buffer.split(/\r?\n/);
        this.buffer = lines.pop() || "";
        return lines.flatMap(function (line) { return _this.parseLine(line); });
    };
    CodexJsonStreamClassifier.prototype.flush = function () {
        var tail = this.buffer;
        this.buffer = "";
        return tail ? this.parseLine(tail) : [];
    };
    CodexJsonStreamClassifier.prototype.textUpdate = function (id, kind, text, complete) {
        var key = kind + ':' + id, previous = this.itemText.get(key) || '';
        if (previous === text)
            return [];
        this.itemText.set(key, text);
        // Updated events carry accumulated text; only forward the new suffix.
        var added = text.startsWith(previous) ? text.slice(previous.length) : text;
        return added ? [{ kind: kind, text: added + (complete ? '\n' : '') }] : [];
    };
    CodexJsonStreamClassifier.prototype.parseLine = function (line) {
        var _a;
        var raw = line.trim();
        if (!raw)
            return [];
        var event;
        try {
            event = JSON.parse(raw);
        }
        catch (_b) {
            // --json 模式下非 JSON 行通常是 CLI 告警，不能混进正式原型正文。
            return [];
        }
        if (event.type === 'turn.started') {
            this.turnCompleted = false;
            this.turnFailed = false;
        }
        if (event.type === 'turn.failed' || event.type === 'error')
            this.turnFailed = true;
        if (event.type === 'turn.completed')
            this.turnCompleted = true;
        if (event.type === 'thread.started' && typeof event.thread_id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(event.thread_id))
            this.sessionId = event.thread_id;
        if (event.type === 'turn.completed' && event.usage && typeof event.usage === 'object') {
            var u = event.usage, n = function (value) { return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null; };
            var input = n(u.input_tokens), output = n(u.output_tokens);
            this.usage = { input: input, output: output, total: input !== null && output !== null ? input + output : null, cached: n(u.cached_input_tokens), reasoning: null };
        }
        if (event.type === 'thread.compacted' || event.type === 'item.completed' && ((_a = event.item) === null || _a === void 0 ? void 0 : _a.type) === 'context_compaction')
            return [{ kind: 'thinking', text: 'Codex 已整理较早上下文。\n' }];
        // Connection/retry notifications have their own status channel. Never
        // invent reasoning text for CLI lifecycle events.
        if (['thread.started', 'turn.started', 'error'].includes(String(event.type)))
            return [];
        if (['item.started', 'item.updated', 'item.completed'].includes(String(event.type))) {
            var item_1 = event.item;
            if (item_1 && typeof item_1.id === 'string' && ['command_execution', 'file_change', 'mcp_tool_call', 'web_search'].includes(String(item_1.type))) {
                if (event.type === 'item.completed')
                    this.activeTools.delete(item_1.id);
                else
                    this.activeTools.add(item_1.id);
                var names = { command_execution: 'Run command', file_change: 'Update files', mcp_tool_call: 'MCP tool', web_search: 'Search web' };
                var described = item_1.type === 'command_execution' ? (0, toolDisplay_js_1.describeToolCall)('command_execution', { command: item_1.command }) : item_1.type === 'mcp_tool_call' && typeof item_1.tool === 'string' ? (0, toolDisplay_js_1.safeToolName)(item_1.server ? String(item_1.server) + '.' + item_1.tool : item_1.tool) : names[String(item_1.type)];
                var generic = described === 'command_execution' || described === names[String(item_1.type)];
                var title = generic ? this.toolTitles.get(item_1.id) || described : described;
                if (event.type === 'item.completed')
                    this.toolTitles.delete(item_1.id);
                else
                    this.toolTitles.set(item_1.id, title);
                var failed = item_1.status === 'failed' || typeof item_1.exit_code === 'number' && item_1.exit_code !== 0;
                return [{ kind: 'tool', tool: __assign({ id: 'codex-' + item_1.id.slice(0, 120), title: title, status: failed ? 'failed' : event.type === 'item.completed' ? 'completed' : 'running' }, (Number.isSafeInteger(item_1.exit_code) ? { exitCode: item_1.exit_code } : {})) }];
            }
        }
        if (!['item.started', 'item.updated', 'item.completed'].includes(String(event.type)))
            return [];
        var item = event.item;
        if (!item || typeof item !== "object")
            return [];
        var value = item;
        if (value.type === "reasoning") {
            var text_1 = readReasoningSummary(value);
            if (!text_1)
                return [];
            if (typeof value.id !== 'string') {
                if (this.seenReasoning.has(text_1))
                    return [];
                this.seenReasoning.add(text_1);
                return [{ kind: 'thinking', text: "".concat(text_1, "\n") }];
            }
            return this.textUpdate(value.id, 'thinking', text_1, event.type === 'item.completed');
        }
        var text = typeof value.text === "string" ? value.text : "";
        if (!text)
            return [];
        if (value.type === "agent_message") {
            if (typeof value.id !== 'string')
                return event.type === 'item.completed' ? [{ kind: 'delta', text: text }] : [];
            return this.textUpdate(value.id, 'delta', text, false);
        }
        return [];
    };
    return CodexJsonStreamClassifier;
}());
exports.CodexJsonStreamClassifier = CodexJsonStreamClassifier;

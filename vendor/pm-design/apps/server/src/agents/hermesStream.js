"use strict";
/**
 * 解析 Hermes 非静默（无 -Q）stdout：把 Reasoning 思考框与最终答复分开。
 * 思考不进助手落库正文；答复再走原有 delta / artifact 路径。
 */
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
exports.HermesReplyClassifier = void 0;
exports.stripHermesControlLines = stripHermesControlLines;
exports.stripAnsi = stripAnsi;
exports.stripHermesReasoning = stripHermesReasoning;
function safeToolTitle(value) { return String(value || 'Tool').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').replace(/((?:token|secret|password|api[_-]?key|authorization)\s*[=:]\s*)[^\s&,]+/gi, '$1[redacted]').replace(/[\r\n]+/g, ' ').slice(0, 180); }
function protocolUpdate(line) {
    var _a, _b;
    var value;
    try {
        value = JSON.parse(line);
    }
    catch (_c) {
        return null;
    }
    var update = ((_a = value === null || value === void 0 ? void 0 : value.params) === null || _a === void 0 ? void 0 : _a.update) || (value === null || value === void 0 ? void 0 : value.update) || value;
    var type = (update === null || update === void 0 ? void 0 : update.sessionUpdate) || (update === null || update === void 0 ? void 0 : update.type);
    if (['tool_call', 'tool_call_update'].includes(type) && update.toolCallId) {
        var state = update.status;
        var status_1 = state === 'failed' ? 'failed' : state === 'completed' ? 'completed' : state === 'pending' ? 'pending' : 'running';
        return [{ kind: 'tool', tool: { id: String(update.toolCallId).slice(0, 128), title: safeToolTitle(update.title || update.kind || 'Tool'), status: status_1 } }];
    }
    if (['agent_message_chunk', 'agent_thought_chunk'].includes(type)) {
        var text = (_b = update.content) === null || _b === void 0 ? void 0 : _b.text;
        return typeof text === 'string' ? [{ kind: type === 'agent_thought_chunk' ? 'thinking' : 'delta', text: text }] : [];
    }
    if (['available_commands_update', 'usage_update', 'current_mode_update', 'config_option_update', 'session_info_update'].includes(type))
        return [];
    if ((value === null || value === void 0 ? void 0 : value.jsonrpc) || (value === null || value === void 0 ? void 0 : value.method) === 'session/update')
        return [];
    return null;
}
var ANSI_RE = 
// eslint-disable-next-line no-control-regex
/\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;
function stripHermesControlLines(text) {
    var artifact = false, fence = false;
    return text.split('\n').filter(function (line) {
        var opening = /<artifact\b/i.test(line), closing = /<\/artifact\s*>/i.test(line);
        var protectedLine = artifact || opening || fence || /^\s*(?:```|~~~)/.test(line);
        if (opening)
            artifact = true;
        if (closing)
            artifact = false;
        if (!artifact && /^\s*(?:```|~~~)/.test(line))
            fence = !fence;
        return protectedLine || !(/^(?:available_commands_update|usage_update)(?:\s|$)/.test(line) || /^model\s+[\w.-]+:[\w.:/-]+\s*$/.test(line));
    }).join('\n');
}
function stripAnsi(text) {
    return String(text || "").replace(ANSI_RE, "");
}
/** 去掉 Reasoning 框与 [thinking] 行，避免思考进落库正文 */
function stripHermesReasoning(text) {
    var s = stripAnsi(String(text || ""));
    s = s.replace(/\n?[┌╭]?─+\s*Reasoning\s*─+[┐╮]?\n[\s\S]*?[└╰]─+[┘╯]\n?/gi, "\n");
    s = s.replace(/^[ \t]*\[thinking\][^\n]*\n?/gim, "");
    return s.replace(/\n{3,}/g, "\n\n").trim();
}
function isReasoningOpen(line) {
    var t = line.trim();
    return /┌─+\s*Reasoning\b/i.test(t) || /^Reasoning\s*─+/i.test(t);
}
function isReasoningClose(line) {
    var t = line.trim();
    return /^└─+┘/.test(t) || /^╰─+╯/.test(t);
}
function isAnswerBoxOpen(line) {
    var t = line.trim();
    return /^╭─/.test(t) || /⚕\s*Hermes/i.test(t);
}
function isAnswerBoxClose(line) {
    var t = line.trim();
    return /^╰─+╯/.test(t);
}
function isNoiseLine(line) {
    var t = line.trim();
    if (!t)
        return true;
    if (/^(?:available_commands_update|usage_update)(?:\s|$)/i.test(t) || /^model\s+[\w.-]+:[\w.:/-]+\s*$/i.test(t))
        return true;
    if (/^Initializing agent/i.test(t))
        return true;
    if (/^─{5,}$/.test(t))
        return true;
    if (/^Resume this session/i.test(t))
        return true;
    // 整行都是续聊命令才丢弃；正文末尾粘上的由 cleanAnswerLine 剥掉
    if (/^hermes(?:\s+chat)?\s+--resume\b/i.test(t))
        return true;
    if (/^Session:\s*/i.test(t))
        return true;
    if (/^Duration:\s*/i.test(t))
        return true;
    if (/^Messages?:\s*/i.test(t))
        return true;
    if (/^session_id:\s*/i.test(t))
        return true;
    if (/^Query:\s*/i.test(t))
        return true;
    if (/^⚠/.test(t) || /^⚠️/.test(t))
        return true;
    if (/^⏳/.test(t) || /^❌/.test(t))
        return true;
    if (/API call failed|Retrying in|Iteration budget/i.test(t))
        return true;
    return false;
}
function cleanAnswerLine(line) {
    var s = line;
    // 框线左右装饰
    s = s.replace(/^\s*│\s?/, "");
    s = s.replace(/\s*│\s*$/, "");
    // 正文末尾偶发粘上 CLI 续聊噪声
    s = s.replace(/\s*hermes(?:\s+chat)?\s+--resume\s+\S+/gi, "");
    s = s.replace(/\s*Session:\s*\S+/gi, "");
    return s;
}
function looksLikeProductArtifactLine(line) {
    // 只有“该行正式从产物标签开始”才切换到 answer。
    // reasoning 常写 `I should output `<artifact ...>`` 作为计划示例，若按包含关系
    // 判断，会把后续整段推理都误分类成 delta 并进入文档区。
    var text = cleanAnswerLine(String(line || "")).trimStart();
    return /^(?:<artifact\b[^>]*>|<!DOCTYPE\s+html\b|<html[\s>])/i.test(text);
}
function artifactTypeFromOpenLine(line) {
    var _a;
    var text = cleanAnswerLine(String(line || "")).trimStart();
    var open = text.match(/^<artifact\b([^>]*)>/i);
    if (!open)
        return null;
    var type = (_a = open[1].match(/\btype\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
    return String(type || "artifact").trim().toLowerCase();
}
function hasArtifactClose(line) {
    return /<\/artifact\s*>/i.test(String(line || ""));
}
/**
 * 增量分类器：喂入「已越过 Query 头」的 stdout 片段。
 */
var HermesReplyClassifier = /** @class */ (function () {
    function HermesReplyClassifier() {
        this.phase = "scan";
        this.lineBuf = "";
        this.toolSequence = 0;
        this.runningTools = new Map();
        this.reasoningPartial = "";
        /**
         * Hermes 的 TUI 会在结束时用 ANSI 光标重绘整块答案。stripAnsi 只能去掉
         * 控制码，无法知道后半段是屏幕重绘，于是同一摘要/JSON 会被再次追加。
         * 对 artifact 协议，首份同类型 artifact 即为正式产物；其后的同类型重绘
         * 和 artifact 后的推理尾巴都必须丢弃。
         */
        this.activeArtifactType = null;
        this.skippingArtifactReplay = false;
        this.completedArtifactTypes = new Set();
    }
    HermesReplyClassifier.prototype.feed = function (chunk) {
        var raw = stripAnsi(chunk);
        if (!raw)
            return [];
        this.lineBuf += raw;
        var out = [];
        for (;;) {
            var nl = this.lineBuf.indexOf("\n");
            if (nl < 0)
                break;
            var line = this.lineBuf.slice(0, nl);
            this.lineBuf = this.lineBuf.slice(nl + 1);
            out.push.apply(out, this.consumeLine(line));
        }
        // Never stream partial JSON-RPC/control records as prose.
        var partial = this.lineBuf.trim();
        if (!this.activeArtifactType && /^(?:\{\s*"(?:jsonrpc|method|sessionUpdate|type)"|(?:available_commands_update|usage_update)\b|model\s+[\w.-]+:|[┊\s]*[📚🔎📖💻])/u.test(partial)) {
            var event_1 = protocolUpdate(partial);
            if (event_1 !== null) {
                this.lineBuf = '';
                out.push.apply(out, event_1);
            }
            return out;
        }
        // 无换行时也尽量吐思考/答复，避免长时间只见「正在思考」
        if (this.phase === "reasoning" && this.lineBuf.length > 48) {
            if (looksLikeProductArtifactLine(this.lineBuf)) {
                // 产物进了思考缓冲：改走答复，否则对话流/落库都丢
                var pending = this.reasoningPartial;
                this.reasoningPartial = "";
                var text = this.lineBuf;
                this.lineBuf = "";
                this.phase = "answer";
                this.activeArtifactType = artifactTypeFromOpenLine(text);
                if (pending.trim())
                    out.push({ kind: "thinking", text: pending });
                if (text.trim())
                    out.push({ kind: "delta", text: text });
            }
            else {
                var text = this.lineBuf;
                this.lineBuf = "";
                if (text.trim())
                    out.push({ kind: "thinking", text: text });
            }
        }
        else if (this.phase === "answer" &&
            this.lineBuf.length > 48 &&
            // 完整 artifact 后先等到换行，再由 consumeLine 判断它是下一个不同
            // 类型的正式 artifact，还是 Hermes 终端的尾部重绘。
            (this.activeArtifactType || this.completedArtifactTypes.size === 0)) {
            var text = cleanAnswerLine(this.lineBuf);
            this.lineBuf = "";
            if (text)
                out.push({ kind: "delta", text: text });
        }
        else if (this.phase === "scan" &&
            this.lineBuf.length > 80 &&
            !isReasoningOpen(this.lineBuf) &&
            !isAnswerBoxOpen(this.lineBuf) &&
            !/^\[thinking\]/i.test(this.lineBuf.trim())) {
            // 无框线的直出答复（少见）
            var text = this.lineBuf;
            this.lineBuf = "";
            this.phase = "answer";
            if (text.trim())
                out.push({ kind: "delta", text: text });
        }
        return out;
    };
    /** 进程结束时冲刷残余 */
    HermesReplyClassifier.prototype.flush = function () {
        var out = [];
        if (this.reasoningPartial.trim()) {
            var pending = this.reasoningPartial;
            this.reasoningPartial = "";
            if (looksLikeProductArtifactLine(pending)) {
                this.phase = "answer";
                this.activeArtifactType = artifactTypeFromOpenLine(pending);
                out.push({ kind: "delta", text: pending });
            }
            else {
                out.push({ kind: "thinking", text: pending });
            }
        }
        var rest = this.lineBuf;
        this.lineBuf = "";
        if (!rest.trim())
            return out;
        if (!this.activeArtifactType && (protocolUpdate(rest) !== null || /^[┊\s]*[📚🔎📖💻]/u.test(rest)))
            return __spreadArray(__spreadArray([], out, true), this.consumeLine(rest), true);
        if (this.phase === "reasoning") {
            if (looksLikeProductArtifactLine(rest)) {
                this.phase = "answer";
                this.activeArtifactType = artifactTypeFromOpenLine(rest);
                out.push({ kind: "delta", text: rest });
            }
            else {
                out.push({ kind: "thinking", text: rest });
            }
        }
        else if (this.phase === "answer" || this.phase === "scan") {
            var cleaned = cleanAnswerLine(rest);
            if (cleaned.trim() && !isNoiseLine(cleaned) && !isReasoningOpen(cleaned)) {
                this.phase = "answer";
                out.push({ kind: "delta", text: cleaned });
            }
        }
        return out;
    };
    HermesReplyClassifier.prototype.consumeLine = function (line) {
        var trimmed = line.trim();
        if (!this.activeArtifactType) {
            var protocol = protocolUpdate(trimmed);
            if (protocol !== null)
                return protocol;
            if (isNoiseLine(line) && trimmed)
                return [];
            var tool = trimmed.match(/^[┊\s]*[📚🔎📖💻🐍✍🔧⚡]\ufe0f?\s*(preparing\s+)?([\w.-]+)(.*)$/u);
            if (tool) {
                var aliases = { read: "read_file", write: "write_file", grep: "search_files", find: "search_files", exec: "execute_code" };
                var name_1 = aliases[tool[2]] || tool[2], duration = tool[3].match(/(?:^|\s)([\d.]+)s\s*$/), failed = /\b(?:failed|error)\b/i.test(tool[3]);
                var complete = Boolean(duration) || failed;
                var pending = this.runningTools.get(name_1) || [];
                var id = complete ? pending.shift() || 'hermes-tool-' + (++this.toolSequence) : 'hermes-tool-' + (++this.toolSequence);
                if (!complete)
                    pending.push(id);
                if (pending.length)
                    this.runningTools.set(name_1, pending);
                else
                    this.runningTools.delete(name_1);
                return [{ kind: 'tool', tool: __assign({ id: id, title: safeToolTitle(name_1 + ' ' + tool[3].replace(/(?:[\d.]+s|…|\.{2,3})\s*$/, '')), status: failed ? 'failed' : complete ? 'completed' : 'running' }, (duration ? { durationMs: Number(duration[1]) * 1000 } : {})) }];
            }
        }
        if (this.phase === "scan") {
            if (isReasoningOpen(line)) {
                this.phase = "reasoning";
                return [];
            }
            var think = trimmed.match(/^\[thinking\]\s*(.*)$/i);
            if (think) {
                var body = think[1] || "";
                return body ? [{ kind: "thinking", text: body + "\n" }] : [];
            }
            if (isAnswerBoxOpen(line) || isAnswerBoxClose(line)) {
                this.phase = "answer";
                return [];
            }
            if (!this.activeArtifactType && isNoiseLine(line))
                return [];
            // 普通正文 → 当答复
            this.phase = "answer";
            this.activeArtifactType = artifactTypeFromOpenLine(line);
            var text_1 = cleanAnswerLine(line);
            return text_1.trim() ? [{ kind: "delta", text: text_1 + "\n" }] : [];
        }
        if (this.phase === "reasoning") {
            if (isReasoningClose(line)) {
                this.phase = "scan";
                var pending = this.reasoningPartial;
                this.reasoningPartial = "";
                return pending.trim()
                    ? [{ kind: "thinking", text: pending }]
                    : [];
            }
            if (isNoiseLine(line) && !trimmed)
                return [];
            // 长原型误进 Thinking：改走答复流，才能回填原型区
            if (looksLikeProductArtifactLine(line) || looksLikeProductArtifactLine(this.reasoningPartial)) {
                var out = [];
                var promotedArtifactType = null;
                if (this.reasoningPartial.trim()) {
                    var pending = this.reasoningPartial;
                    this.reasoningPartial = "";
                    if (looksLikeProductArtifactLine(pending)) {
                        promotedArtifactType = artifactTypeFromOpenLine(pending);
                        out.push({ kind: "delta", text: pending });
                    }
                    else {
                        out.push({ kind: "thinking", text: pending });
                    }
                }
                this.phase = "answer";
                this.activeArtifactType =
                    promotedArtifactType ||
                        artifactTypeFromOpenLine(line) ||
                        this.activeArtifactType;
                var text_2 = cleanAnswerLine(line);
                if (text_2.trim())
                    out.push({ kind: "delta", text: text_2 + "\n" });
                return out;
            }
            return [{ kind: "thinking", text: line + "\n" }];
        }
        // answer
        if (isAnswerBoxOpen(line) || isAnswerBoxClose(line))
            return [];
        if (isReasoningOpen(line)) {
            this.phase = "reasoning";
            return [];
        }
        var artifactType = artifactTypeFromOpenLine(line);
        if (this.skippingArtifactReplay) {
            if (hasArtifactClose(line))
                this.skippingArtifactReplay = false;
            return [];
        }
        if (!this.activeArtifactType && this.completedArtifactTypes.size > 0) {
            if (!artifactType)
                return [];
            if (this.completedArtifactTypes.has(artifactType)) {
                if (!hasArtifactClose(line))
                    this.skippingArtifactReplay = true;
                return [];
            }
        }
        if (artifactType)
            this.activeArtifactType = artifactType;
        if (!this.activeArtifactType && isNoiseLine(line))
            return [];
        var text = cleanAnswerLine(line);
        if (!text.trim())
            return [];
        if (hasArtifactClose(line) && this.activeArtifactType) {
            this.completedArtifactTypes.add(this.activeArtifactType);
            this.activeArtifactType = null;
        }
        return [{ kind: "delta", text: text + "\n" }];
    };
    return HermesReplyClassifier;
}());
exports.HermesReplyClassifier = HermesReplyClassifier;

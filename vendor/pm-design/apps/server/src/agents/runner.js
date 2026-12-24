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
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __await = (this && this.__await) || function (v) { return this instanceof __await ? (this.v = v, this) : new __await(v); }
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
var __asyncDelegator = (this && this.__asyncDelegator) || function (o) {
    var i, p;
    return i = {}, verb("next"), verb("throw", function (e) { throw e; }), verb("return"), i[Symbol.iterator] = function () { return this; }, i;
    function verb(n, f) { i[n] = o[n] ? function (v) { return (p = !p) ? { value: __await(o[n](v)), done: false } : f ? f(v) : v; } : f; }
};
var __asyncGenerator = (this && this.__asyncGenerator) || function (thisArg, _arguments, generator) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var g = generator.apply(thisArg, _arguments || []), i, q = [];
    return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function () { return this; }, i;
    function awaitReturn(f) { return function (v) { return Promise.resolve(v).then(f, reject); }; }
    function verb(n, f) { if (g[n]) { i[n] = function (v) { return new Promise(function (a, b) { q.push([n, v, a, b]) > 1 || resume(n, v); }); }; if (f) i[n] = f(i[n]); } }
    function resume(n, v) { try { step(g[n](v)); } catch (e) { settle(q[0][3], e); } }
    function step(r) { r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r); }
    function fulfill(value) { resume("next", value); }
    function reject(value) { resume("throw", value); }
    function settle(f, v) { if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]); }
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
var __values = (this && this.__values) || function(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m) return m.call(o);
    if (o && typeof o.length === "number") return {
        next: function () {
            if (o && i >= o.length) o = void 0;
            return { value: o && o[i++], done: !o };
        }
    };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SOURCE_WORKSPACE_STABLE_MS = exports.AGENT_OUTPUT_STALL_TIMEOUT_MS = exports.CODEX_SOURCE_WORKSPACE_TIMEOUT_MS = exports.PROTOTYPE_GENERATION_TIMEOUT_MS = exports.IMAGE_GENERATION_TIMEOUT_MS = exports.HERMES_FREE_PROTOTYPE_TIMEOUT_MS = exports.AGENT_GENERATION_TIMEOUT_MS = void 0;
exports.observeSourceWorkspaceCandidate = observeSourceWorkspaceCandidate;
exports.resolveChatGenerationTimeoutMs = resolveChatGenerationTimeoutMs;
exports.resolveAgentStreamMode = resolveAgentStreamMode;
exports.shouldUseAgentPromptStdin = shouldUseAgentPromptStdin;
exports.ensureCodexStdinPromptArg = ensureCodexStdinPromptArg;
exports.codexPrototypeReasoningEffort = codexPrototypeReasoningEffort;
exports.ensureCodexStreamingReasoningConfig = ensureCodexStreamingReasoningConfig;
exports.applyConfiguredAgentModel = applyConfiguredAgentModel;
exports.shouldAbortStalledAgent = shouldAbortStalledAgent;
exports.stripHermesSessionLine = stripHermesSessionLine;
exports.stripHermesToolChrome = stripHermesToolChrome;
exports.stripHermesCliChrome = stripHermesCliChrome;
exports.extractArtifactTags = extractArtifactTags;
exports.findPastHermesQuery = findPastHermesQuery;
exports.looksLikeInstructionEcho = looksLikeInstructionEcho;
exports.isLightweightChatBrief = isLightweightChatBrief;
exports.looksLikeFreeHtmlPrototypePrompt = looksLikeFreeHtmlPrototypePrompt;
exports.ensureHermesMaxTurns = ensureHermesMaxTurns;
exports.configureHermesArgsForPrompt = configureHermesArgsForPrompt;
exports.runGeneration = runGeneration;
var toolRecoveryPrompt_js_1 = require("./toolRecoveryPrompt.js");
var codexNativeRpc_js_1 = require("./codexNativeRpc.js");
var node_path_1 = require("node:path");
var config_js_1 = require("../config.js");
var executionOptimization_js_1 = require("../executionOptimization.js");
var nativeSessionArgs_js_1 = require("./nativeSessionArgs.js");
var node_crypto_1 = require("node:crypto");
var mobileXiaopGeneration_js_1 = require("../mobileXiaopGeneration.js");
var toolActivity_js_1 = require("./toolActivity.js");
var apiProviders_js_1 = require("../../../shared/apiProviders.js");
var requestModel_js_1 = require("./requestModel.js");
var reasoningMode_js_1 = require("./reasoningMode.js");
var openclawProgress_js_1 = require("./openclawProgress.js");
var node_string_decoder_1 = require("node:string_decoder");
var runtimeJsonStream_js_1 = require("./runtimeJsonStream.js");
var visionInvocation_js_1 = require("./visionInvocation.js");
var codexFailure_js_1 = require("./codexFailure.js");
var transientNetwork_js_1 = require("./transientNetwork.js");
var node_child_process_1 = require("node:child_process");
var node_fs_1 = require("node:fs");
var harness_js_1 = require("./harness.js");
var demo_js_1 = require("../demo.js");
var skills_js_1 = require("../skills.js");
var cursor_js_1 = require("./cursor.js");
var detect_js_1 = require("./detect.js");
var hermesHome_js_1 = require("./hermesHome.js");
var hermesFinalReply_js_1 = require("./hermesFinalReply.js");
var hermesStream_js_1 = require("./hermesStream.js");
var localPath_js_1 = require("./localPath.js");
var deepseek_js_1 = require("./deepseek.js");
var codexJsonStream_js_1 = require("./codexJsonStream.js");
var settings_js_1 = require("./settings.js");
var spawn_js_1 = require("./spawn.js");
var outputEncoding_js_1 = require("./outputEncoding.js");
var openclaw_js_1 = require("./openclaw.js");
/** 递归杀掉进程树（Hermes/Codex 常有子进程，只 kill 父进程停不干净） */
function killProcessTree(pid, sig) {
    if (sig === void 0) { sig = "SIGKILL"; }
    if (!pid || pid <= 0)
        return;
    if (process.platform === "win32") {
        try {
            (0, node_child_process_1.spawn)("taskkill", ["/pid", String(pid), "/T", "/F"], {
                stdio: "ignore",
                windowsHide: true,
            });
        }
        catch (_a) {
            /* ignore */
        }
        return;
    }
    // 优先杀整个进程组（spawn detached 时 pid 即组长）
    try {
        process.kill(-pid, sig);
    }
    catch (_b) {
        /* 可能不是组长，继续按树杀 */
    }
    try {
        var out = (0, node_child_process_1.execFileSync)("pgrep", ["-P", String(pid)], {
            encoding: "utf8",
        });
        for (var _i = 0, _c = out.split("\n"); _i < _c.length; _i++) {
            var line = _c[_i];
            var childPid = Number(line.trim());
            if (childPid > 0)
                killProcessTree(childPid, sig);
        }
    }
    catch (_d) {
        /* 无子进程 */
    }
    try {
        process.kill(pid, sig);
    }
    catch (_e) {
        /* ignore */
    }
}
function isProcessAlive(pid) {
    if (!pid)
        return false;
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (_a) {
        return false;
    }
}
var codexConnection_js_1 = require("./codexConnection.js");
/** Hermes 本机 config 常把 max_turns 设到 150/500，对话里会长时间工具循环；产品侧默认压低 */
var HERMES_DEFAULT_MAX_TURNS = 8;
var HERMES_FILE_EDIT_MAX_TURNS = 24;
/**
 * 自由画 HTML：禁止终端/浏览器等工具回合。
 * 客户端 Hermes 约 1 分钟能出页；本产品若仍挂 hermes-cli 全套工具，会摸文件/搜网拖到数分钟。
 */
var HERMES_FREE_PROTOTYPE_MAX_TURNS = 1;
/** 打招呼 / 短随口问：禁止工具空转 */
var HERMES_LIGHT_CHAT_MAX_TURNS = 1;
var generationTimeout_js_1 = require("../generationTimeout.js");
Object.defineProperty(exports, "AGENT_GENERATION_TIMEOUT_MS", { enumerable: true, get: function () { return generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS; } });
/** @deprecated 使用 AGENT_GENERATION_TIMEOUT_MS。 */
exports.HERMES_FREE_PROTOTYPE_TIMEOUT_MS = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
/** 带截图的正式识图/生成回合使用统一时限。 */
exports.IMAGE_GENERATION_TIMEOUT_MS = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
/** 原型生成总时限与其它智能体任务一致。 */
exports.PROTOTYPE_GENERATION_TIMEOUT_MS = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
/** Codex 直接编辑临时源码与其它正式生成任务使用同一个默认上限。 */
exports.CODEX_SOURCE_WORKSPACE_TIMEOUT_MS = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
/** 静默思考不应在统一生成时限之前被看门狗提前中断。 */
exports.AGENT_OUTPUT_STALL_TIMEOUT_MS = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
/** 文件停止变化后等待这一小段时间再验收，避免在 Agent 写到一半时误判。 */
exports.SOURCE_WORKSPACE_STABLE_MS = 4000;
function observeSourceWorkspaceCandidate(input) {
    var _a;
    var stableMs = Math.max(500, (_a = input.stableMs) !== null && _a !== void 0 ? _a : exports.SOURCE_WORKSPACE_STABLE_MS);
    var signature = String(input.signature || "");
    if (!signature || signature === input.state.initialSignature) {
        return { state: input.state, shouldValidate: false };
    }
    if (signature !== input.state.candidateSignature) {
        return {
            state: __assign(__assign({}, input.state), { candidateSignature: signature, stableSince: input.now, lastValidatedSignature: "" }),
            shouldValidate: false,
        };
    }
    if (input.now - input.state.stableSince < stableMs ||
        input.state.lastValidatedSignature === signature) {
        return { state: input.state, shouldValidate: false };
    }
    return {
        state: __assign(__assign({}, input.state), { lastValidatedSignature: signature }),
        shouldValidate: true,
    };
}
function sourceFileSignature(sourcePath, watchPaths) {
    if (watchPaths === void 0) { watchPaths = []; }
    return __spreadArray([sourcePath], watchPaths, true).map(function (filePath) {
        try {
            var stat = node_fs_1.default.statSync(filePath);
            return "".concat(filePath, ":").concat(stat.size, ":").concat(stat.mtimeMs);
        }
        catch (_a) {
            return "".concat(filePath, ":missing");
        }
    })
        .join("|");
}
function resolveChatGenerationTimeoutMs(input) {
    return input.hasImages
        ? exports.IMAGE_GENERATION_TIMEOUT_MS
        : generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS;
}
function resolveAgentStreamMode(input) {
    return {
        codexJsonStream: input.agent === "codex" && input.streamOnly,
        hermesChatStream: input.agent === "hermes" && input.streamOnly,
        parseStdoutIncrementally: !input.directSourceWorkspace,
    };
}
/**
 * Windows 全局 npm 命令通常经 codex.cmd -> cmd.exe 启动，命令行只有约 8K。
 * PRD/原型上下文远大于该限制，因此 Windows Codex 必须从 stdin 接收 prompt。
 */
function shouldUseAgentPromptStdin(input) {
    return Boolean(input.agent === "harness" || input.configured ||
        (input.agent === "codex" && (input.promptBytes || 0) > 48 * 1024) ||
        ((input.platform || process.platform) === "win32" &&
            input.agent === "codex"));
}
/** Codex 官方约定用 `exec -` 明确表示“完整 prompt 来自 stdin”。 */
function ensureCodexStdinPromptArg(input) {
    if (input.agent !== "codex" || !input.enabled)
        return input.args;
    if (input.args[input.args.length - 1] === "-")
        return input.args;
    // --image <FILE>... 是可变参数；先用 -- 结束 option 参数，再给 positional `-`。
    return input.hasImages
        ? __spreadArray(__spreadArray([], input.args, true), ["--", "-"], false) : __spreadArray(__spreadArray([], input.args, true), ["-"], false);
}
/**
 * Codex 原型任务的推理档位：局部文字/字段编辑优先快速产出；
 * 截图还原和首次整页生成保留 medium，避免牺牲视觉与结构质量。
 */
function codexPrototypeReasoningEffort(input) {
    var scopedEdit = /\[form answers\s*[—-]\s*change_scope\]|原型修改范围|改动说明/i.test(String(input.brief || ""));
    // 已确认范围的截图修改，正式源码和目标表面都已由 Host 收窄；继续用
    // medium 只会让 Codex 在“识图中”长时间推理。首次截图还原仍保留
    // medium，以免为了速度牺牲整页视觉结构。
    if (input.hasImages)
        return scopedEdit ? "low" : "medium";
    if (scopedEdit)
        return "low";
    return input.kind === "prototype" ? "medium" : null;
}
/**
 * Codex JSONL 只会在开启 reasoning summary 后稳定给出可展示的安全摘要。
 * 保留用户显式配置；应用仅在缺省时补 auto，避免 detailed 增加不必要延迟。
 */
function ensureCodexStreamingReasoningConfig(args, enabled) {
    if (!enabled || args.some(function (arg) { return arg.includes("model_reasoning_summary"); })) {
        return args;
    }
    return __spreadArray(__spreadArray([], args, true), ["-c", 'model_reasoning_summary="auto"'], false);
}
/** 把应用中选定的模型按各 CLI 的真实参数协议注入。 */
function applyConfiguredAgentModel(agent, args, model, reasoningMode) {
    var next = __spreadArray([], args, true);
    var selected = model.trim();
    if (!selected)
        return next;
    if (agent === "harness")
        return (0, harness_js_1.harnessModelArgs)(next, selected, reasoningMode === "full" ? "high" : "low");
    if (agent === "hermes") {
        var chatIdx = next.indexOf("chat");
        if (chatIdx >= 0)
            next.splice(chatIdx + 1, 0, "-m", selected);
        else
            next.unshift("-m", selected);
    }
    else if (agent === "codex") {
        var execIdx = next.indexOf("exec");
        if (execIdx >= 0)
            next.splice(execIdx + 1, 0, "-m", selected);
        else
            next.push("-m", selected);
    }
    else if (agent === "cursor") {
        var promptIdx = next.indexOf("-p");
        if (promptIdx >= 0)
            next.splice(promptIdx + 1, 0, "--model", selected);
        else
            next.unshift("--model", selected);
    }
    else if (agent === "openclaw" && !next.includes("--model")) {
        var messageIdx = next.findIndex(function (arg) { return arg === "--message" || arg === "-m"; });
        if (messageIdx >= 0)
            next.splice(messageIdx, 0, "--model", selected);
        else
            next.push("--model", selected);
    }
    return next;
}
function shouldAbortStalledAgent(input) {
    var _a;
    return Boolean(input.emittedUsefulDelta &&
        input.now - input.lastActivityAt >=
            ((_a = input.timeoutMs) !== null && _a !== void 0 ? _a : exports.AGENT_OUTPUT_STALL_TIMEOUT_MS));
}
var SESSION_ID_RE = /session_id:\s*(\S+)/;
function stripHermesSessionLine(text) {
    return text.replace(/^\s*session_id:\s*\S+\s*\n?/m, "").trimStart();
}
/**
 * 去掉 Hermes/Cursor 工具/技能状态行（会混进「助手回复」刷给用户）。
 * 例：┊ 📚 preparing skill_view… ┊ 📚 skill resource-gantt-board 0.1s
 * 例：🔎 preparing search_files…🔎 grep 人工标识 0.7s📖 read a.md L1-20 0.2s
 * 注意：不要整行删除（同一行后面常有真正对用户的说明）。
 * - 必须带 `u`：🔎 等 emoji 是代理对，无 `u` 时字符类会只吃半个码元。
 * - preparing 名后只吃省略号，不能用 `\S*` / `[^\s…]`：工具常无空格粘正文，会把中文结论吃掉。
 */
function stripHermesToolChrome(text) {
    var s = String(text || "");
    // preparing search_files… / preparing read_file…
    s = s.replace(/┊?\s*[📚🔎📖💻]\s*preparing\s+[\w.-]+(?:…|\.{2,3})?/giu, "");
    s = s.replace(/┊?\s*📚\s*skill\s+[\w.-]+\s*[\d.]*s?/giu, "");
    // 🔎 grep|find … 0.7s（可含中文关键词、正则 |）；以耗时结尾，避免吞掉后面正文
    s = s.replace(/┊?\s*🔎\s+(?:grep|find|search_files|glob|rg|ls|list)\b[\s\S]*?\d+\.?\d*s/giu, "");
    // 📖 read path L560-679 0.2s
    s = s.replace(/┊?\s*📖\s+(?:read|read_file)\b[\s\S]*?\d+\.?\d*s/giu, "");
    // 流式半截：末尾还停在「🔎 grep 关键词」尚未带上 0.7s
    s = s.replace(/┊?\s*[📚🔎📖💻]\s*(?:preparing\s+[\w.-]+(?:…|\.{2,3})?|(?:skill|grep|find|search_files|glob|rg|ls|list|read|read_file)\b[\s\S]*)$/giu, "");
    s = s.replace(/┊/g, "");
    s = s.replace(/已按「AI 自由生成」重试（[^）]*）[。.]?\s*/g, "");
    s = s.replace(/components\s*模式本机解析失败[^\n。]*[。.]?\s*/gi, "");
    s = s.replace(/服务端提示改走自由生成[^\n。]*[。.]?\s*/gi, "");
    s = s.replace(/Resume this session with:[\s\S]*$/im, "");
    s = s.replace(/\s*hermes(?:\s+chat)?\s+--resume\s+\S+/gi, "");
    s = s.replace(/\s*Session:\s*\S+/gi, "");
    // Markdown 缩进、代码空格和行尾双空格具有语义，不能当终端噪声压缩。
    return s.trim();
}
/**
 * 去掉 Hermes 非静默模式的终端装饰（Query 回显、横幅、Resume 提示）。
 * 误关 -Q 时整段系统提示会以「Query: …」进 stdout，必须剥掉，否则会当助手回复落库。
 */
function stripHermesCliChrome(text, queryEndMarker) {
    if (queryEndMarker === void 0) { queryEndMarker = ""; }
    var s = stripHermesSessionLine(String(text || ""));
    s = (0, hermesStream_js_1.stripHermesControlLines)(s);
    var queryMatch = s.match(/^\s*Query:\s*/m);
    if (queryMatch && queryMatch.index != null) {
        var fromQuery = s.slice(queryMatch.index);
        var cutRel = findPastHermesQuery(fromQuery, 0, queryEndMarker);
        // findPastHermesQuery 对「已含 Query:」的串返回相对整段的切点；这里 fromQuery 已从 Query 起
        if (cutRel > 0) {
            s = s.slice(0, queryMatch.index) + fromQuery.slice(cutRel);
        }
        else {
            var looksLikePromptEcho = /你是资深产品设计 Agent|固定流水线|OD_CHAT|【项目完成情况摘要】/i.test(fromQuery.slice(0, 4000));
            if (queryEndMarker || looksLikePromptEcho)
                s = s.slice(0, queryMatch.index);
            else
                s = s.replace(/^\s*Query:\s*.*$/m, "");
        }
    }
    s = s.replace(/^\s*Initializing agent\.\.\.\s*$/gim, "");
    s = s.replace(/^\s*─{5,}\s*$/gm, "");
    s = s.replace(/^╭[^\n]*\n?/gm, "");
    s = s.replace(/^╰[^\n]*\n?/gm, "");
    s = s.replace(/^│\s?/gm, "");
    s = s.replace(/Resume this session with:[\s\S]*$/im, "");
    // 新版 Hermes 常把续聊命令直接粘在正文末尾，且无「Resume this session」前缀；
    // 还可能把 Session: 粘在 session id 后：…1b8f8bSession: 1b8f8b
    s = s.replace(/\s*hermes(?:\s+chat)?\s+--resume\s+\S+/gi, "");
    s = s.replace(/\s*Session:\s*\S+/gi, "");
    s = s.replace(/^\s*Duration:\s*.*$/gim, "");
    s = s.replace(/^\s*Messages?:\s*.*$/gim, "");
    // 长原型常被塞进 Reasoning 框：先救出 artifact，再剥思考，避免「对话框看见了、原型区没回填」
    var salvagedArts = extractArtifactTags(s);
    s = (0, hermesStream_js_1.stripHermesReasoning)(s);
    s = stripHermesToolChrome(s);
    if (salvagedArts && !/<artifact\b/i.test(s)) {
        s = "".concat(s.trim(), "\n\n").concat(salvagedArts).trim();
    }
    return s;
}
/** 抽出原文中的 <artifact>…</artifact>（含被包在 Reasoning 里的） */
function extractArtifactTags(text) {
    var blocks = [];
    var re = /<artifact\b[^>]*>[\s\S]*?<\/artifact>/gi;
    var m;
    while ((m = re.exec(String(text || "")))) {
        blocks.push(m[0].trim());
    }
    return blocks.join("\n\n");
}
/**
 * 定位 Hermes 非静默输出中「Query: 提示词」结束、真实回复开始的位置。
 * 重要：系统提示词里大量含 `<artifact>` / `<html>`，绝不能当 Query 结束标记，
 * 否则会把规则原文当成「流式回复」刷给用户。
 */
function findPastHermesQuery(buf, promptCharsHint, queryEndMarker) {
    if (promptCharsHint === void 0) { promptCharsHint = 0; }
    if (queryEndMarker === void 0) { queryEndMarker = ""; }
    var text = String(buf || "");
    var qMatch = text.match(/Query:\s*/i);
    if (!qMatch || qMatch.index == null) {
        // A chunk can end inside "Query:" or before the terminal banner.
        if (queryEndMarker)
            return -1;
        return 0;
    }
    var fromQ = text.slice(qMatch.index);
    if (queryEndMarker) {
        var end = fromQ.indexOf(queryEndMarker);
        return end < 0 ? -1 : qMatch.index + end + queryEndMarker.length;
    }
    // 只认 Hermes 终端装饰
    var markers = [
        /\nInitializing agent\.\.\./i,
        /\n╭/,
        /\n─{5,}/,
        /\nSession:\s/i,
        /\nResume this session/i,
    ];
    var best = -1;
    for (var _i = 0, markers_1 = markers; _i < markers_1.length; _i++) {
        var re = markers_1[_i];
        var m = fromQ.match(re);
        if ((m === null || m === void 0 ? void 0 : m.index) != null && m.index > 0 && (best < 0 || m.index < best)) {
            best = m.index;
        }
    }
    if (best >= 0)
        return qMatch.index + best;
    // Never guess a protocol boundary from character count or blank lines.
    void promptCharsHint;
    return -1;
}
/** 是否像把系统/补丁规则原文回显给用户 */
function looksLikeInstructionEcho(text) {
    var s = String(text || "").trim();
    if (!s)
        return false;
    var head = s.slice(0, 800);
    if (/你是资深产品设计 Agent|固定流水线（必须遵守）|【项目完成情况摘要】/.test(head)) {
        return true;
    }
    if (/禁止完整 HTML 文档|服务端会把片段合并进现有原型|禁止复述/.test(head) &&
        !/<(?:section|div|button|table|artifact)\b/i.test(s.slice(0, 2000))) {
        return true;
    }
    return false;
}
/**
 * 打招呼 / 极短随口问：不该拉全量 PRD/原型、也不该跑多轮工具。
 * 例：「在吗」「你好」「hi」
 */
function isLightweightChatBrief(userText) {
    var t = String(userText || "").trim();
    if (!t || t.startsWith("["))
        return false;
    if (/^(在吗|在不在|在嘛|在么|你好呀?|您好|嗨|哈喽|早啊?|晚上好|hi+|hello|hey|ping|测试一下?|嗯嗯?)[\s.!！？?。…]*$/i.test(t)) {
        return true;
    }
    if (t.length <= 16 &&
        !/改|修|增|加|删|去掉|去除|移除|撤掉|清除|拿掉|不需要|不要|别显示|筛|按钮|颜色|列表|弹窗|原型|PRD|prd|需求|生成|表单|页面|影响范围|排期|甘特|画|做成|呈现|展示|确认|继续/.test(t)) {
        return true;
    }
    return false;
}
/**
 * 是否「AI 自由生成 HTML」（不是系统组件 JSON 模式）。
 * 必须只扫用户本轮 Brief / 用户消息，禁止扫含 OD_CHAT_SYSTEM 的完整 prompt。
 * 且勿用松散的 `generationMode=free` / `proto_only`：系统说明里也有这些字样。
 */
function looksLikeFreeHtmlPrototypePrompt(userText, kind) {
    var p = String(userText || "");
    if (!p.trim())
        return false;
    // 点选局部改是 prototype-patch，不是整页自由 HTML；勿套 free 的 max-turns=1
    if (/^\s*\[patch\s*[—\-]\s*prototype\]/i.test(p))
        return false;
    // 与 prototypeGenerationMode.formatGenerationModeLine / 点选降级文案对齐
    if (/【生成模式】\s*(?:generationMode\s*=\s*)?free\b/i.test(p))
        return true;
    if (/【生成模式：AI自由生成】/.test(p))
        return true;
    // generationMode=free（AI自由生成）— 括号标签；排除系统说明「free：可直接…」
    if (/generationMode\s*=\s*free\s*[（(]/i.test(p))
        return true;
    if (/生成模式[：:]\s*(?:free|AI自由生成|自由生成)\b/i.test(p))
        return true;
    // 勿用 proto_only / 只需画原型：那是流水线选项，且出现在系统提示词里
    if (kind === "prototype" &&
        /自由画原型|请直接输出完整\s*(?:可交互)?\s*HTML/i.test(p) &&
        !/generationMode\s*=\s*(?:components|library)\b/i.test(p)) {
        return true;
    }
    return false;
}
/** 给 Hermes 注入/覆盖 --max-turns，压过本机 config 的超高上限 */
function ensureHermesMaxTurns(args, maxTurns) {
    var next = __spreadArray([], args, true);
    var idx = next.findIndex(function (a) { return a === "--max-turns" || a.startsWith("--max-turns="); });
    if (idx >= 0) {
        if (next[idx].startsWith("--max-turns=")) {
            next[idx] = "--max-turns=".concat(maxTurns);
        }
        else {
            next[idx + 1] = String(maxTurns);
        }
        return next;
    }
    // 插在 -q 之前，避免被 query 吞掉
    var qIdx = next.indexOf("-q");
    var inject = ["--max-turns", String(maxTurns)];
    if (qIdx >= 0)
        next.splice.apply(next, __spreadArray([qIdx, 0], inject, false));
    else
        next.push.apply(next, inject);
    return next;
}
/**
 * 自由 HTML：限制 toolset 为 clarify、max-turns=1（禁止摸文件/搜网空转）。
 * 轻量寒暄同理。
 * 带参考图时禁止当轻量聊：DeepSeek 等需 vision_analyze 工具回合才能识图。
 * @param userBrief 用户本轮消息（勿传拼好的 system+skill 全量 prompt）
 */
function configureHermesArgsForPrompt(args, userBrief, kind, opts) {
    // 文件级原型交付必须保留 read/write 工具回合，不能沿用旧的
    // “自由 HTML 只允许 clarify + 1 turn”策略。
    var freeHtml = !(opts === null || opts === void 0 ? void 0 : opts.directSourceWorkspace) &&
        looksLikeFreeHtmlPrototypePrompt(userBrief, kind);
    var hasImages = Boolean(opts === null || opts === void 0 ? void 0 : opts.hasImages);
    var classifyOnly = Boolean(opts === null || opts === void 0 ? void 0 : opts.classifyOnly);
    var lightChat = !(opts === null || opts === void 0 ? void 0 : opts.directSourceWorkspace) &&
        !freeHtml &&
        !hasImages &&
        (classifyOnly ||
            isLightweightChatBrief(userBrief) ||
            userBrief.trim() === "[pm-intent-classify]");
    var next = __spreadArray([], args, true);
    if (freeHtml || lightChat) {
        var tIdx = next.findIndex(function (a) { return a === "-t" || a === "--toolsets"; });
        if (tIdx >= 0) {
            if (next[tIdx].startsWith("--toolsets=")) {
                next[tIdx] = "--toolsets=clarify";
            }
            else {
                next[tIdx + 1] = "clarify";
            }
        }
        else {
            var qIdx = next.indexOf("-q");
            var inject = ["-t", "clarify"];
            if (qIdx >= 0)
                next.splice.apply(next, __spreadArray([qIdx, 0], inject, false));
            else
                next.push.apply(next, inject);
        }
        var turns_1 = freeHtml && !classifyOnly
            ? HERMES_FREE_PROTOTYPE_MAX_TURNS
            : HERMES_LIGHT_CHAT_MAX_TURNS;
        next = ensureHermesMaxTurns(next, turns_1);
        return {
            args: next,
            freeHtml: freeHtml && !classifyOnly,
            lightChat: lightChat,
            maxTurns: turns_1,
        };
    }
    // 识图至少要留出 vision_analyze 工具回合
    var turns = (opts === null || opts === void 0 ? void 0 : opts.directSourceWorkspace)
        ? HERMES_FILE_EDIT_MAX_TURNS
        : hasImages
            ? Math.max(HERMES_DEFAULT_MAX_TURNS, 12)
            : HERMES_DEFAULT_MAX_TURNS;
    next = ensureHermesMaxTurns(next, turns);
    return {
        args: next,
        freeHtml: false,
        lightChat: false,
        maxTurns: turns,
    };
}
function runGeneration(opts) {
    return __asyncGenerator(this, arguments, function runGeneration_1() {
        var agent, kind, prompt, brief, streamOnly, hermesSessionId, cwd, directSourceWorkspace, directSourceRequiresPrd, directSourceCompletion, related, timeoutMs, imagePaths, signal, classifyOnly, effectiveTimeoutMs, stallTimeoutMs, wrapped, content, chunk, i, xiaopAgentGeneration, detected, info, message, settings, cfg, message, _a, _b, _c, event_1, e_1_1, args, streamMode, codexJsonStream, model, promptText, hermesQueryEndMarker, images, codexReasoningEffort, freeHtmlPrompt, hermesMaxTurns, tuned, hermesChatStream, qIdx, _i, _d, flag, i, qIdx, inject, _e, images_1, img, _f, images_2, img, runCwd, scratch, wIdx, pIdx, sandboxIndex, root, promptViaStdin, recoveredAuthoritativeReply, stdout, stderr, stdoutChunks, stderrChunks, parsedSessionId, sessionEmitted, hermesHoldBuf, hermesQuiet, hermesPastCliHeader, hermesClassifier, codexClassifier, codexAnswer, runtimeClassifier, runtimeDecoder, ingestStdout, hermesHome, openClawProgress, env, stdinMode, bin, startedAt_1, firstStdoutMs_1, argsForLog, child_1, toolEventScope_1, queue_1, done_1, exitCode_1, timedOut_1, stalled_1, processVanished_1, cancelled_1, completedByValidatedSource, waiters_1, sawStdout_1, emittedUsefulDelta_1, emittedThinking_1, toolActivity_1, lastProcessActivityAt_1, kick_1, pushChunked_1, emitClassified_1, emitSourceProgress_1, killChild_1, turnCompletedAt_1, completedSourceTurn_1, optimizedCompletion_1, completionTimer_1, stopCompletedSourceTurn_1, forceFinishTimer_1, forceStop_1, timer_1, tickTimer_1, onAbort, connectionTracker_1, ev, decodedStdout, recovered, secs, message, duration, message, raw, message, raw, message, message, artifact, fallback, message, cleaned, artifact, err_1, message;
        var _g, e_1, _h, _j;
        var _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x;
        return __generator(this, function (_y) {
            switch (_y.label) {
                case 0:
                    agent = opts.agent, kind = opts.kind, prompt = opts.prompt, brief = opts.brief, streamOnly = opts.streamOnly, hermesSessionId = opts.hermesSessionId, cwd = opts.cwd, directSourceWorkspace = opts.directSourceWorkspace, directSourceRequiresPrd = opts.directSourceRequiresPrd, directSourceCompletion = opts.directSourceCompletion, related = opts.related, timeoutMs = opts.timeoutMs, imagePaths = opts.imagePaths, signal = opts.signal, classifyOnly = opts.classifyOnly;
                    effectiveTimeoutMs = timeoutMs === undefined && !classifyOnly
                        ? generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS
                        : timeoutMs;
                    stallTimeoutMs = exports.AGENT_OUTPUT_STALL_TIMEOUT_MS;
                    if (!(signal === null || signal === void 0 ? void 0 : signal.aborted)) return [3 /*break*/, 6];
                    return [4 /*yield*/, __await({ type: "error", message: "已取消生成" })];
                case 1: return [4 /*yield*/, _y.sent()];
                case 2:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 3: return [4 /*yield*/, _y.sent()];
                case 4:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 5: return [2 /*return*/, _y.sent()];
                case 6:
                    if (!(agent === "demo")) return [3 /*break*/, 24];
                    wrapped = (0, demo_js_1.demoGenerate)(kind, brief, related);
                    content = (0, skills_js_1.extractArtifact)(wrapped) || wrapped;
                    chunk = 280;
                    i = 0;
                    _y.label = 7;
                case 7:
                    if (!(i < content.length)) return [3 /*break*/, 18];
                    if (!(signal === null || signal === void 0 ? void 0 : signal.aborted)) return [3 /*break*/, 13];
                    return [4 /*yield*/, __await({ type: "error", message: "已取消生成" })];
                case 8: return [4 /*yield*/, _y.sent()];
                case 9:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: "demo" })];
                case 10: return [4 /*yield*/, _y.sent()];
                case 11:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 12: return [2 /*return*/, _y.sent()];
                case 13: return [4 /*yield*/, __await({ type: "delta", text: content.slice(i, i + chunk) })];
                case 14: return [4 /*yield*/, _y.sent()];
                case 15:
                    _y.sent();
                    if (!(i + chunk < content.length)) return [3 /*break*/, 17];
                    return [4 /*yield*/, __await(sleep(4))];
                case 16:
                    _y.sent();
                    _y.label = 17;
                case 17:
                    i += chunk;
                    return [3 /*break*/, 7];
                case 18: return [4 /*yield*/, __await({ type: "artifact", content: content })];
                case 19: return [4 /*yield*/, _y.sent()];
                case 20:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: "demo" })];
                case 21: return [4 /*yield*/, _y.sent()];
                case 22:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 23: return [2 /*return*/, _y.sent()];
                case 24:
                    if (!(agent === 'xiaop')) return [3 /*break*/, 29];
                    return [4 /*yield*/, __await(Promise.resolve().then(function () { return require('../xiaopAgentGeneration.js'); }))];
                case 25:
                    xiaopAgentGeneration = (_y.sent()).xiaopAgentGeneration;
                    return [5 /*yield**/, __values(__asyncDelegator(__asyncValues(xiaopAgentGeneration({ prompt: prompt, model: opts.model || (0, requestModel_js_1.requestModelFor)(agent), kind: opts.kind, signal: signal, timeoutMs: effectiveTimeoutMs, imagePaths: opts.imagePaths }))))];
                case 26: return [4 /*yield*/, __await.apply(void 0, [_y.sent()])];
                case 27:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 28: return [2 /*return*/, _y.sent()];
                case 29:
                    if (!(process.env.PM_MOBILE_AI_EXECUTOR === '1')) return [3 /*break*/, 39];
                    if (!(agent !== 'hermes')) return [3 /*break*/, 35];
                    return [4 /*yield*/, __await({ type: 'error', message: '移动端仅支持平台小P' })];
                case 30: return [4 /*yield*/, _y.sent()];
                case 31:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: 'end', mode: agent })];
                case 32: return [4 /*yield*/, _y.sent()];
                case 33:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 34: return [2 /*return*/, _y.sent()];
                case 35: return [5 /*yield**/, __values(__asyncDelegator(__asyncValues((0, mobileXiaopGeneration_js_1.mobileXiaopGeneration)(prompt + (opts.reasoningMode ? "\n\n" + (0, reasoningMode_js_1.reasoningInstruction)(opts.reasoningMode) : ""), signal, effectiveTimeoutMs))))];
                case 36: return [4 /*yield*/, __await.apply(void 0, [_y.sent()])];
                case 37:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 38: return [2 /*return*/, _y.sent()];
                case 39: return [4 /*yield*/, __await((0, detect_js_1.detectAgents)(false, agent))];
                case 40:
                    detected = _y.sent();
                    info = detected.find(function (d) { return d.id === agent; });
                    if (!!(info === null || info === void 0 ? void 0 : info.available)) return [3 /*break*/, 46];
                    message = "".concat((info === null || info === void 0 ? void 0 : info.label) || agent, " \u672A\u68C0\u6D4B\u5230\uFF0C\u8BF7\u5148\u5B89\u88C5\u6216\u6539\u7528\u6F14\u793A\u6A21\u5F0F");
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 41: return [4 /*yield*/, _y.sent()];
                case 42:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 43: return [4 /*yield*/, _y.sent()];
                case 44:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 45: return [2 /*return*/, _y.sent()];
                case 46:
                    settings = (0, settings_js_1.loadAgentSettings)();
                    cfg = settings[agent];
                    if (!(((0, apiProviders_js_1.isApiProvider)(agent) || agent === "harness" || agent === "codex" || agent === "cursor") &&
                        info.authOk === false)) return [3 /*break*/, 52];
                    message = info.authHint ||
                        (agent === "cursor"
                            ? "Cursor 未登录。请在终端运行：agent login（或设置 CURSOR_API_KEY）"
                            : "Codex 未登录。请在终端运行 codex login 后再试。");
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 47: return [4 /*yield*/, _y.sent()];
                case 48:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 49: return [4 /*yield*/, _y.sent()];
                case 50:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 51: return [2 /*return*/, _y.sent()];
                case 52:
                    if (!(0, apiProviders_js_1.isApiProvider)(agent)) return [3 /*break*/, 68];
                    _y.label = 53;
                case 53:
                    _y.trys.push([53, 60, 61, 66]);
                    _a = true, _b = __asyncValues((0, deepseek_js_1.runDeepSeekGeneration)({
                        provider: agent,
                        prompt: opts.structuredUi ? prompt : directSourceWorkspace ? prompt + (opts.reasoningMode ? "\n\n" + (0, reasoningMode_js_1.reasoningInstruction)(opts.reasoningMode) : "") : classifyOnly ? prompt : ((agent === 'kimi' && (opts.reasoningMode || 'light') === 'light') ? "【轻量】不要长篇推理。一句话后按本轮协议输出。根据本轮需求判断样式、内容、增删节点与交互改动，只修改授权目标，保留无关内容。\n\n" : "") + prompt + (agent === 'kimi' ? "\n\n" + (0, reasoningMode_js_1.reasoningInstruction)(opts.reasoningMode || 'light') : "") + "\n\n【PM Design API 执行约定】你负责基于本轮提供的正式文档和 canonical source 生成修改产物，PM Design 负责校验并提交到数据库；无需也不应请求本地文件写权限。已提供底稿和授权目标时，不要以‘没有文件工具/不能直接修改文件’拒绝修改。严格使用本轮指定的 artifact 或 prototype-operations 协议，只修改授权范围；不要仅描述修改计划，不要声称已保存。缺少必要底稿时明确说明缺少的内容，不编造修改结果。" + (agent !== "kimi" && opts.reasoningMode ? "\n\n" + (0, reasoningMode_js_1.reasoningInstruction)(opts.reasoningMode) : ""),
                        model: ((_m = (_l = (_k = opts.model) !== null && _k !== void 0 ? _k : (0, requestModel_js_1.requestModelFor)(agent)) !== null && _l !== void 0 ? _l : cfg.model) !== null && _m !== void 0 ? _m : "").trim(),
                        sourceWorkspace: directSourceWorkspace && cwd ? { root: cwd, requirePrdUpdate: opts.directSourceRequiresPrd, allowExecutionPlan: opts.executionImpactPlanning } : undefined,
                        streamOnly: streamOnly,
                        classifyOnly: classifyOnly,
                        fastEdit: opts.fastEdit,
                        reasoningMode: opts.reasoningMode,
                        imagePaths: imagePaths,
                        signal: signal,
                        timeoutMs: effectiveTimeoutMs,
                    }));
                    _y.label = 54;
                case 54: return [4 /*yield*/, __await(_b.next())];
                case 55:
                    if (!(_c = _y.sent(), _g = _c.done, !_g)) return [3 /*break*/, 59];
                    _j = _c.value;
                    _a = false;
                    event_1 = _j;
                    if (event_1.type === "error")
                        (0, settings_js_1.setLastError)(event_1.message);
                    return [4 /*yield*/, __await(event_1)];
                case 56: return [4 /*yield*/, _y.sent()];
                case 57:
                    _y.sent();
                    _y.label = 58;
                case 58:
                    _a = true;
                    return [3 /*break*/, 54];
                case 59: return [3 /*break*/, 66];
                case 60:
                    e_1_1 = _y.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 66];
                case 61:
                    _y.trys.push([61, , 64, 65]);
                    if (!(!_a && !_g && (_h = _b.return))) return [3 /*break*/, 63];
                    return [4 /*yield*/, __await(_h.call(_b))];
                case 62:
                    _y.sent();
                    _y.label = 63;
                case 63: return [3 /*break*/, 65];
                case 64:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 65: return [7 /*endfinally*/];
                case 66: return [4 /*yield*/, __await(void 0)];
                case 67: return [2 /*return*/, _y.sent()];
                case 68:
                    if (!(agent === 'codex' && opts.nativeConversation)) return [3 /*break*/, 72];
                    return [5 /*yield**/, __values(__asyncDelegator(__asyncValues((0, codexNativeRpc_js_1.runCodexNativeRpc)({ command: info.path || cfg.command, args: cfg.args, conversation: opts.nativeConversation, model: (_p = (_o = opts.model) !== null && _o !== void 0 ? _o : (0, requestModel_js_1.requestModelFor)(agent)) !== null && _p !== void 0 ? _p : cfg.model, prompt: prompt, imagePaths: imagePaths, signal: signal, timeoutMs: effectiveTimeoutMs, reasoningMode: opts.reasoningMode, readOnly: opts.structuredUi, idleTimeoutMs: opts.inactivityTimeoutMs }))))];
                case 69: return [4 /*yield*/, __await.apply(void 0, [_y.sent()])];
                case 70:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 71: return [2 /*return*/, _y.sent()];
                case 72:
                    args = __spreadArray([], cfg.args, true);
                    if (agent === "openclaw") {
                        args = directSourceWorkspace && cwd
                            ? (0, openclaw_js_1.openClawSourceWorkspaceArgs)(cwd, effectiveTimeoutMs)
                            : (0, openclaw_js_1.ensureOpenClawTimeoutArg)((0, openclaw_js_1.ensureOpenClawTargetArg)(args), effectiveTimeoutMs);
                    }
                    streamMode = resolveAgentStreamMode({
                        agent: agent,
                        streamOnly: Boolean(streamOnly),
                        directSourceWorkspace: Boolean(directSourceWorkspace),
                    });
                    codexJsonStream = streamMode.codexJsonStream;
                    if (codexJsonStream && !args.includes("--json"))
                        args.push("--json");
                    args = ensureCodexStreamingReasoningConfig(args, codexJsonStream);
                    model = ((_s = (_r = (_q = opts.model) !== null && _q !== void 0 ? _q : (0, requestModel_js_1.requestModelFor)(agent)) !== null && _r !== void 0 ? _r : cfg.model) !== null && _s !== void 0 ? _s : "").trim() || (agent === "harness" ? "deepseek-flash" : "");
                    args = applyConfiguredAgentModel(agent, args, model, opts.reasoningMode);
                    promptText = (directSourceWorkspace ? (0, toolRecoveryPrompt_js_1.withToolRecoveryPrompt)(prompt) : prompt) + (opts.reasoningMode ? "\n\n" + (0, reasoningMode_js_1.reasoningInstruction)(opts.reasoningMode) : "");
                    hermesQueryEndMarker = agent === "hermes" && streamMode.hermesChatStream
                        ? "PM_INPUT_END_" + (0, node_crypto_1.randomUUID)().replaceAll("-", "") : "";
                    if (hermesQueryEndMarker)
                        promptText += "\n\n" + hermesQueryEndMarker + "\n";
                    if (agent === 'codex' && streamOnly && !classifyOnly) {
                        promptText += "\n\n【执行进度】对需要工具或多个步骤的任务，在开始执行前简短说明当前计划；关键工具完成或进入下一阶段时，用公开进度消息简短说明已完成事项和下一步。只报告真实行动，不重复固定状态，不输出私密推理或整段源码。简单问答可直接回答。最终结果仍遵守原有交付格式。";
                    }
                    images = (imagePaths || [])
                        .map(function (p) { return String(p || "").trim(); })
                        .filter(Boolean);
                    codexReasoningEffort = codexPrototypeReasoningEffort({
                        kind: kind,
                        brief: brief,
                        hasImages: images.length > 0,
                    });
                    if (agent === "codex" &&
                        codexReasoningEffort &&
                        !args.some(function (arg) { return arg.includes("model_reasoning_effort"); })) {
                        args.push("-c", "model_reasoning_effort=\"".concat(codexReasoningEffort, "\""));
                    }
                    freeHtmlPrompt = agent === "hermes" &&
                        !classifyOnly &&
                        looksLikeFreeHtmlPrototypePrompt(brief, kind);
                    if (agent === "hermes" &&
                        hermesSessionId &&
                        !freeHtmlPrompt &&
                        !images.length &&
                        !classifyOnly && !opts.nativeConversation && !opts.managedChat) {
                        args.push("--resume", hermesSessionId);
                    }
                    hermesMaxTurns = HERMES_DEFAULT_MAX_TURNS;
                    if (agent === "hermes" && !opts.nativeConversation) {
                        tuned = configureHermesArgsForPrompt(args, brief, kind, {
                            hasImages: images.length > 0,
                            classifyOnly: Boolean(classifyOnly),
                            directSourceWorkspace: Boolean(directSourceWorkspace),
                        });
                        args = tuned.args;
                        hermesMaxTurns = tuned.maxTurns;
                    }
                    hermesChatStream = streamMode.hermesChatStream;
                    if (agent === "hermes" && !hermesChatStream) {
                        if (!args.includes("-Q") && !args.includes("--quiet")) {
                            qIdx = args.indexOf("-q");
                            if (qIdx >= 0)
                                args.splice(qIdx, 0, "-Q");
                            else
                                args.push("-Q");
                        }
                    }
                    else if (hermesChatStream) {
                        // 显式去掉 -Q / --quiet，保证走 cli.chat 流式路径
                        for (_i = 0, _d = ["-Q", "--quiet"]; _i < _d.length; _i++) {
                            flag = _d[_i];
                            i = args.indexOf(flag);
                            if (i >= 0)
                                args.splice(i, 1);
                        }
                    }
                    // 识图：必须用 CLI 的 --image 显式附带，只写路径模型经常「看不见」
                    if (images.length && agent === "hermes") {
                        qIdx = args.indexOf("-q");
                        inject = [];
                        for (_e = 0, images_1 = images; _e < images_1.length; _e++) {
                            img = images_1[_e];
                            inject.push("--image", img);
                        }
                        if (qIdx >= 0)
                            args.splice.apply(args, __spreadArray([qIdx, 0], inject, false));
                        else
                            args.push.apply(args, inject);
                    }
                    else if (images.length && agent === "codex") {
                        for (_f = 0, images_2 = images; _f < images_2.length; _f++) {
                            img = images_2[_f];
                            args.push("--image", img);
                        }
                    }
                    else if (images.length && agent === "cursor") {
                        // Cursor CLI：在 prompt 里写路径；可执行模式下会自行读取
                        promptText += "\n\n\u3010\u53C2\u8003\u56FE\uFF1A\u8BF7\u8BFB\u53D6\u4E0B\u5217\u672C\u5730\u56FE\u7247\u3011\n".concat(images
                            .map(function (p) { return "- ".concat(p); })
                            .join("\n"));
                    }
                    runCwd = (0, visionInvocation_js_1.visionWorkingDirectory)(agent, images, cwd || undefined);
                    if (agent === "codex" && images.length && !cwd && !args.includes("--skip-git-repo-check")) {
                        args.push("--skip-git-repo-check");
                    }
                    if (agent === "harness")
                        runCwd = ((_t = opts.nativeConversation) === null || _t === void 0 ? void 0 : _t.workspace) || (0, harness_js_1.harnessWorkspace)(cwd || undefined);
                    if (agent === "cursor") {
                        args = (0, cursor_js_1.sanitizeCursorArgs)(args);
                        scratch = directSourceWorkspace && cwd
                            ? cwd
                            : (0, cursor_js_1.getCursorScratchWorkspace)();
                        wIdx = args.indexOf("--workspace");
                        if (wIdx >= 0) {
                            args[wIdx + 1] = scratch;
                        }
                        else {
                            pIdx = args.indexOf("-p");
                            if (pIdx >= 0)
                                args.splice(pIdx + 1, 0, "--workspace", scratch);
                            else
                                args.unshift("--workspace", scratch);
                        }
                        runCwd = scratch;
                        promptText += directSourceWorkspace
                            ? __spreadArray(__spreadArray([
                                "",
                                "【Cursor 执行约束】",
                                "- 你不是 Ask 模式，可以执行工具。",
                                directSourceRequiresPrd
                                    ? "- 只允许修改当前 workspace 中的 prototype.html 与 PRD.md；两份文件都必须完成。"
                                    : "- 只允许修改当前 workspace 中的 prototype.html。"
                            ], (opts.executionImpactPlanning ? ["- 本轮另允许读写辅助 execution-plan.json，必须按执行计划协议判断；TASK.md 只读。"] : []), true), [
                                "- 正式产物以文件为准，最终回复不要粘贴 artifact、HTML 或 Markdown 正文。",
                            ], false).join("\n")
                            : [
                                "",
                                "【Cursor 执行约束】",
                                "- 你不是 Ask 模式，可以执行工具；最终答案必须打印到标准输出。",
                                "- 禁止回复「当前是 Ask 模式，我不能直接改…」。",
                                "- 需要落库的内容必须用 <artifact> 写在回复正文里，不要只写在文件里不打印。",
                            ].join("\n");
                    }
                    if (agent === "codex" && directSourceWorkspace) {
                        sandboxIndex = args.findIndex(function (arg) { return arg === "-s" || arg === "--sandbox"; });
                        if (sandboxIndex >= 0 && args[sandboxIndex + 1]) {
                            args[sandboxIndex + 1] = "workspace-write";
                        }
                        else if (!args.some(function (arg) { return /^--sandbox=/.test(arg); })) {
                            args.push("-s", "workspace-write");
                        }
                        else {
                            args = args.map(function (arg) {
                                return /^--sandbox=/.test(arg) ? "--sandbox=workspace-write" : arg;
                            });
                        }
                    }
                    args = (0, reasoningMode_js_1.applyReasoningModeArgs)(agent, args, opts.reasoningMode);
                    if (opts.nativeConversation) {
                        if (!['codex', 'hermes', 'openclaw', 'harness'].includes(agent))
                            throw new Error('当前智能体不支持原生会话');
                        args = (0, nativeSessionArgs_js_1.nativeSessionArgs)(agent, args, opts.nativeConversation);
                        runCwd = opts.nativeConversation.workspace;
                    }
                    else if (opts.managedChat) {
                        if (!cwd) {
                            root = node_path_1.default.join(config_js_1.DATA_DIR, 'managed-chat-workspaces');
                            node_fs_1.default.mkdirSync(root, { recursive: true });
                            runCwd = node_fs_1.default.mkdtempSync(node_path_1.default.join(root, 'chat-'));
                        }
                        args = (0, nativeSessionArgs_js_1.managedSessionArgs)(agent, args, runCwd || cwd || '', (0, node_crypto_1.randomUUID)());
                    }
                    if (agent === "harness" && !args.includes("--json"))
                        args.push("--json");
                    if (agent === "cursor")
                        args = (0, runtimeJsonStream_js_1.cursorStructuredArgs)(args);
                    if (agent === "openclaw")
                        args = (0, runtimeJsonStream_js_1.openClawStructuredArgs)((0, openclawProgress_js_1.openClawLocalProgressArgs)(info.path || cfg.command, args));
                    promptViaStdin = agent === "openclaw" && directSourceWorkspace
                        ? true
                        : shouldUseAgentPromptStdin({
                            agent: agent,
                            configured: cfg.promptViaStdin,
                            promptBytes: Buffer.byteLength(promptText, "utf8"),
                        });
                    if (agent === "openclaw" && directSourceWorkspace) {
                        args.push("--message-file", "-");
                    }
                    args = ensureCodexStdinPromptArg({
                        agent: agent,
                        enabled: promptViaStdin,
                        hasImages: images.length > 0,
                        args: args,
                    });
                    if (!promptViaStdin) {
                        // Codex 的 --image <FILE>... 是可变参数，会把紧跟的 prompt 误当成图片路径，
                        // 导致没有 PROMPT、去读空 stdin → “No prompt provided via stdin.”
                        if (images.length && agent === "codex") {
                            args.push("--", promptText);
                        }
                        else {
                            args.push(promptText);
                        }
                    }
                    recoveredAuthoritativeReply = false;
                    stdout = "";
                    stderr = "";
                    stdoutChunks = [];
                    stderrChunks = [];
                    parsedSessionId = null;
                    sessionEmitted = false;
                    hermesHoldBuf = "";
                    hermesQuiet = agent === "hermes" &&
                        (args.includes("-Q") || args.includes("--quiet"));
                    hermesPastCliHeader = !(agent === "hermes" && !hermesQuiet);
                    hermesClassifier = hermesChatStream ? new hermesStream_js_1.HermesReplyClassifier() : null;
                    codexClassifier = codexJsonStream
                        ? new codexJsonStream_js_1.CodexJsonStreamClassifier()
                        : null;
                    codexAnswer = "";
                    runtimeClassifier = agent === "harness" || agent === "cursor" || agent === "openclaw" ? new runtimeJsonStream_js_1.RuntimeJsonStreamClassifier(agent) : null;
                    runtimeDecoder = (runtimeClassifier || hermesClassifier || codexClassifier) ? new node_string_decoder_1.StringDecoder("utf8") : null;
                    ingestStdout = function (raw) {
                        stdout += raw;
                        if (runtimeClassifier || codexClassifier)
                            return raw;
                        var match = raw.match(SESSION_ID_RE);
                        if (match && !parsedSessionId) {
                            parsedSessionId = match[1];
                        }
                        var text = stripHermesSessionLine(raw);
                        if (!hermesPastCliHeader) {
                            hermesHoldBuf += text;
                            var cut = findPastHermesQuery(hermesHoldBuf, promptText.length, hermesQueryEndMarker);
                            if (cut < 0) {
                                // Fail closed until the per-invocation echo boundary arrives. Final
                                // assistant recovery remains available if the CLI omits its Query echo.
                                return "";
                            }
                            hermesPastCliHeader = true;
                            var rest = hermesHoldBuf.slice(cut);
                            hermesHoldBuf = "";
                            text = rest;
                            // 若仍像规则回显，继续丢掉，等后续真回复（极少见）
                            if (looksLikeInstructionEcho(text) && text.length < 2000) {
                                return "";
                            }
                            return text;
                        }
                        return text;
                    };
                    _y.label = 73;
                case 73:
                    _y.trys.push([73, 148, , 153]);
                    hermesHome = agent === "hermes" && !opts.nativeConversation && (hermesChatStream || opts.reasoningMode) ? (0, hermesHome_js_1.ensureHermesChatHome)(opts.reasoningMode) : null;
                    openClawProgress = agent === "openclaw" ? (0, openclawProgress_js_1.openClawProgressEnv)(info.path || cfg.command, args) : {};
                    env = agent === "harness" ? (0, harness_js_1.harnessProcessEnv)() : (0, localPath_js_1.getLocalAgentEnv)(__assign(__assign(__assign({}, openClawProgress), (hermesHome ? { HERMES_HOME: hermesHome } : {})), (hermesChatStream ? { PYTHONUNBUFFERED: "1" } : {})));
                    stdinMode = promptViaStdin ? "pipe" : "ignore";
                    bin = info.path || cfg.command;
                    startedAt_1 = Date.now();
                    firstStdoutMs_1 = null;
                    if (images.length)
                        console.log("[agent-vision] ".concat(JSON.stringify({ phase: "start", agent: agent, model: model || "cli-default", imageCount: images.length, images: (0, visionInvocation_js_1.visionImageMetrics)(images), promptChars: promptText.length, sourceWorkspace: Boolean(directSourceWorkspace), isolatedCwd: Boolean(runCwd), delivery: agent === "cursor" ? "local-file-read" : "native-image-argument" })));
                    argsForLog = args
                        .map(function (a) { return (a === promptText ? "<prompt:".concat(promptText.length, "chars>") : a); })
                        .join(" ");
                    console.log("[agent] start agent=".concat(agent, " kind=").concat(kind, " freeHtml=").concat(freeHtmlPrompt ? 1 : 0, " maxTurns=").concat(agent === "hermes" ? hermesMaxTurns : "-", " promptChars=").concat(promptText.length, " timeoutMs=").concat(effectiveTimeoutMs || 0, " hermesChatStream=").concat(hermesChatStream ? 1 : 0, " hermesHome=").concat(hermesHome ? "overlay" : "-", " cmd=").concat(bin, " ").concat(argsForLog));
                    child_1 = (0, spawn_js_1.spawnAgentProcess)(bin, args, {
                        env: env,
                        cwd: runCwd,
                        stdio: [stdinMode, "pipe", "pipe"],
                        // 独立进程组：点「停止」时可 kill(-pid) 整组，避免 Hermes 子进程残留又跑完写回一条
                        detached: process.platform !== "win32",
                    });
                    if (promptViaStdin) {
                        // CLI 若在参数校验/登录阶段提前退出，Windows 管道可能异步抛 EPIPE。
                        // 这不是服务崩溃条件；真实失败原因仍从进程 stderr/exit code 回传。
                        (_u = child_1.stdin) === null || _u === void 0 ? void 0 : _u.on("error", function () { return undefined; });
                        (_v = child_1.stdin) === null || _v === void 0 ? void 0 : _v.end(promptText, "utf8");
                    }
                    toolEventScope_1 = agent + ":" + Date.now().toString(36) + ":" + Math.random().toString(36).slice(2, 8);
                    queue_1 = [];
                    done_1 = false;
                    exitCode_1 = null;
                    timedOut_1 = false;
                    stalled_1 = false;
                    processVanished_1 = false;
                    cancelled_1 = false;
                    completedByValidatedSource = false;
                    waiters_1 = [];
                    sawStdout_1 = false;
                    emittedUsefulDelta_1 = false;
                    emittedThinking_1 = false;
                    toolActivity_1 = new toolActivity_js_1.AgentToolActivity();
                    lastProcessActivityAt_1 = Date.now();
                    kick_1 = function () {
                        for (var _i = 0, waiters_2 = waiters_1; _i < waiters_2.length; _i++) {
                            var w = waiters_2[_i];
                            w();
                        }
                        waiters_1 = [];
                    };
                    pushChunked_1 = function (type, text, piece) {
                        if (piece === void 0) { piece = 4096; }
                        if (!text)
                            return;
                        if (type === "delta")
                            emittedUsefulDelta_1 = true;
                        else
                            emittedThinking_1 = true;
                        if (text.length <= piece) {
                            queue_1.push({ type: type, text: text });
                            return;
                        }
                        for (var i = 0; i < text.length; i += piece) {
                            queue_1.push({ type: type, text: text.slice(i, i + piece) });
                        }
                    };
                    emitClassified_1 = function (pieces) {
                        for (var _i = 0, pieces_1 = pieces; _i < pieces_1.length; _i++) {
                            var p = pieces_1[_i];
                            if (p.kind === "tool") {
                                toolActivity_1.update(p.tool);
                                queue_1.push({ type: "tool", tool: __assign(__assign({}, p.tool), { id: toolEventScope_1 + ":" + p.tool.id }) });
                                continue;
                            }
                            if (!p.text)
                                continue;
                            if (p.kind === "thinking") {
                                pushChunked_1("thinking", p.text);
                                continue;
                            }
                            var t = p.text;
                            if (/┊|[📚🔎📖💻]/.test(t))
                                t = stripHermesToolChrome(t);
                            if (!t.trim())
                                continue;
                            pushChunked_1("delta", t);
                        }
                    };
                    emitSourceProgress_1 = function (pieces) {
                        for (var _i = 0, pieces_2 = pieces; _i < pieces_2.length; _i++) {
                            var piece = pieces_2[_i];
                            if (piece.kind === 'delta') {
                                if (piece.text.trim() && !/<artifact\b|<!doctype|<html\b/i.test(piece.text))
                                    queue_1.push({ type: 'agent_message', text: piece.text.slice(0, 12000) });
                            }
                            else
                                emitClassified_1([piece]);
                        }
                    };
                    killChild_1 = function (sig) {
                        var _a;
                        if (sig === void 0) { sig = "SIGKILL"; }
                        var pid = child_1.pid;
                        if (!pid)
                            return;
                        try {
                            (_a = child_1.stdin) === null || _a === void 0 ? void 0 : _a.destroy();
                        }
                        catch (_b) {
                            /* ignore */
                        }
                        killProcessTree(pid, sig);
                        try {
                            child_1.kill(sig);
                        }
                        catch (_c) {
                            /* ignore */
                        }
                    };
                    turnCompletedAt_1 = null;
                    completedSourceTurn_1 = false;
                    optimizedCompletion_1 = process.platform !== 'win32' && opts.optimizedSourceCompletion === true && agent === 'codex' && Boolean(directSourceWorkspace) && !directSourceRequiresPrd && (0, executionOptimization_js_1.executionOptimizationEnabled)();
                    stopCompletedSourceTurn_1 = function () {
                        if (!optimizedCompletion_1 || completionTimer_1 !== undefined || !(codexClassifier === null || codexClassifier === void 0 ? void 0 : codexClassifier.canFinishSourceTurn) || completedSourceTurn_1 || done_1 || cancelled_1 || (signal === null || signal === void 0 ? void 0 : signal.aborted))
                            return;
                        turnCompletedAt_1 = Date.now();
                        console.log('[agent-timing] ' + JSON.stringify({ phase: 'turn-completed', agent: agent, elapsedMs: turnCompletedAt_1 - startedAt_1 }));
                        // Recheck after draining the JSONL chunk; terminate the entire process group,
                        // then wait for close before any candidate is validated or committed.
                        completionTimer_1 = setTimeout(function () {
                            completionTimer_1 = undefined;
                            if (!(codexClassifier === null || codexClassifier === void 0 ? void 0 : codexClassifier.canFinishSourceTurn) || done_1 || cancelled_1 || (signal === null || signal === void 0 ? void 0 : signal.aborted))
                                return;
                            completedSourceTurn_1 = true;
                            forceStop_1();
                        }, 100);
                    };
                    forceFinishTimer_1 = null;
                    forceStop_1 = function () {
                        killChild_1("SIGTERM");
                        if (forceFinishTimer_1)
                            return;
                        forceFinishTimer_1 = setTimeout(function () {
                            killChild_1("SIGKILL");
                            // 某些 CLI 的父进程已消失但 close 事件没有回传；不能永久等它。
                            done_1 = true;
                            kick_1();
                        }, 2000);
                    };
                    timer_1 = effectiveTimeoutMs && effectiveTimeoutMs > 0
                        ? setTimeout(function () {
                            timedOut_1 = true;
                            forceStop_1();
                        }, effectiveTimeoutMs)
                        : null;
                    tickTimer_1 = setInterval(function () {
                        if (cancelled_1 || done_1)
                            return;
                        // CLI 可能分多次写入完整闭合的 HTML。静默窗口不能证明任务完成，
                        // 不在生成中验收或终止进程；等正常退出后再验证最终源码。
                        if (child_1.pid && !isProcessAlive(child_1.pid)) {
                            processVanished_1 = true;
                            forceStop_1();
                            return;
                        }
                        if (shouldAbortStalledAgent({
                            emittedUsefulDelta: emittedUsefulDelta_1,
                            lastActivityAt: lastProcessActivityAt_1,
                            now: Date.now(),
                            timeoutMs: stallTimeoutMs,
                        })) {
                            stalled_1 = true;
                            forceStop_1();
                            return;
                        }
                        var elapsedSec = Math.round((Date.now() - startedAt_1) / 1000);
                        var message;
                        var toolMessage = (runtimeClassifier === null || runtimeClassifier === void 0 ? void 0 : runtimeClassifier.progressMessage) || toolActivity_1.message();
                        if (toolMessage && !emittedUsefulDelta_1) {
                            message = "".concat(info.label || agent, " ").concat(toolMessage, " \u00B7 \u5DF2 ").concat(elapsedSec, " \u79D2");
                        }
                        else if (emittedUsefulDelta_1) {
                            message = "".concat(info.label || agent, " \u6B63\u5728\u8F93\u51FA\u2026\u5DF2 ").concat(elapsedSec, " \u79D2");
                        }
                        else if (emittedThinking_1) {
                            message = "".concat(info.label || agent, " \u6B63\u5728\u601D\u8003\u2026\u5DF2 ").concat(elapsedSec, " \u79D2");
                        }
                        else if (agent === "hermes" && !hermesQuiet && !hermesPastCliHeader) {
                            message = sawStdout_1
                                ? "".concat(info.label || agent, " \u6B63\u5728\u51C6\u5907\u56DE\u590D\u2026\u5DF2 ").concat(elapsedSec, " \u79D2")
                                : "".concat(info.label || agent, " \u6B63\u5728\u601D\u8003\u2026\u5DF2 ").concat(elapsedSec, " \u79D2");
                        }
                        else {
                            message = "".concat(info.label || agent, " \u672C\u673A\u8FDB\u7A0B\u5DF2\u542F\u52A8\uFF0C\u7B49\u5F85\u6267\u884C\u7ED3\u679C\u2026\u5DF2 ").concat(elapsedSec, " \u79D2");
                        }
                        queue_1.push({
                            type: "tick",
                            elapsedSec: elapsedSec,
                            message: message,
                        });
                        kick_1();
                    }, 2000);
                    onAbort = function () {
                        if (cancelled_1)
                            return;
                        cancelled_1 = true;
                        // 丢掉未吐出的 delta，立刻结束等待
                        queue_1.length = 0;
                        queue_1.push({ type: "error", message: "已取消生成" });
                        killChild_1("SIGKILL");
                        done_1 = true;
                        kick_1();
                    };
                    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
                        onAbort();
                    else
                        signal === null || signal === void 0 ? void 0 : signal.addEventListener("abort", onAbort, { once: true });
                    connectionTracker_1 = agent === "codex" ? new codexConnection_js_1.CodexConnectionTracker() : null;
                    (_w = child_1.stdout) === null || _w === void 0 ? void 0 : _w.on("data", function (buf) {
                        if (cancelled_1)
                            return;
                        lastProcessActivityAt_1 = Date.now();
                        sawStdout_1 = true;
                        if (firstStdoutMs_1 === null) {
                            firstStdoutMs_1 = Date.now() - startedAt_1;
                            console.log("[agent-timing] ".concat(JSON.stringify({ phase: "first-stdout", agent: agent, elapsedMs: firstStdoutMs_1, sourceWorkspace: Boolean(directSourceWorkspace) })));
                        }
                        if (connectionTracker_1) {
                            queue_1.push.apply(queue_1, connectionTracker_1.feed(buf.toString("utf8"), "stdout"));
                            kick_1();
                        }
                        stdoutChunks.push(Buffer.from(buf));
                        var decodedChunk = runtimeDecoder ? runtimeDecoder.write(buf) : buf.toString("utf8");
                        if (!streamMode.parseStdoutIncrementally) {
                            // 必须持续读取管道避免子进程因 stdout 背压卡住，但文件模式不再
                            // 解析、分块、排队或节流这些工具日志。保留原文到进程结束，仅供
                            // 错误诊断/兼容同一回合可能返回的非原型文档 artifact。
                            var progressText = ingestStdout(decodedChunk);
                            if (progressText && hermesClassifier) {
                                emitSourceProgress_1(hermesClassifier.feed(progressText));
                                kick_1();
                            }
                            if (progressText && runtimeClassifier) {
                                emitSourceProgress_1(runtimeClassifier.feed(progressText));
                                kick_1();
                            }
                            if (progressText && codexClassifier) {
                                var pieces = codexClassifier.feed(progressText);
                                for (var _i = 0, pieces_3 = pieces; _i < pieces_3.length; _i++) {
                                    var piece = pieces_3[_i];
                                    if (piece.kind === "delta")
                                        codexAnswer += piece.text;
                                }
                                emitSourceProgress_1(pieces);
                                stopCompletedSourceTurn_1();
                                kick_1();
                            }
                            return;
                        }
                        var text = ingestStdout(decodedChunk);
                        if (!text)
                            return;
                        if (runtimeClassifier) {
                            emitClassified_1(runtimeClassifier.feed(text));
                            kick_1();
                            return;
                        }
                        if (codexClassifier) {
                            var pieces = codexClassifier.feed(text);
                            for (var _a = 0, pieces_4 = pieces; _a < pieces_4.length; _a++) {
                                var piece = pieces_4[_a];
                                if (piece.kind === "delta")
                                    codexAnswer += piece.text;
                            }
                            emitClassified_1(pieces);
                            stopCompletedSourceTurn_1();
                            kick_1();
                            return;
                        }
                        if (hermesClassifier) {
                            emitClassified_1(hermesClassifier.feed(text));
                            kick_1();
                            return;
                        }
                        // -Q / 其它 Agent：整段当答复吐出
                        var cleaned = text;
                        if (agent === "hermes") {
                            cleaned = stripHermesCliChrome(text, hermesQueryEndMarker);
                        }
                        if (/┊|[📚🔎📖💻]/.test(cleaned))
                            cleaned = stripHermesToolChrome(cleaned);
                        if (!cleaned)
                            return;
                        pushChunked_1("delta", cleaned);
                        kick_1();
                    });
                    (_x = child_1.stderr) === null || _x === void 0 ? void 0 : _x.on("data", function (buf) {
                        lastProcessActivityAt_1 = Date.now();
                        if (connectionTracker_1 && !cancelled_1) {
                            queue_1.push.apply(queue_1, connectionTracker_1.feed(buf.toString("utf8"), "stderr"));
                            kick_1();
                        }
                        stderrChunks.push(Buffer.from(buf));
                    });
                    child_1.on("error", function (err) {
                        queue_1.push({ type: "error", message: "\u542F\u52A8\u5931\u8D25\uFF1A".concat(err.message) });
                        done_1 = true;
                        kick_1();
                    });
                    child_1.on("close", function (code) {
                        if (timer_1)
                            clearTimeout(timer_1);
                        if (forceFinishTimer_1)
                            clearTimeout(forceFinishTimer_1);
                        clearInterval(tickTimer_1);
                        if (hermesClassifier && !cancelled_1) {
                            if (directSourceWorkspace)
                                emitSourceProgress_1(hermesClassifier.flush());
                            else
                                emitClassified_1(hermesClassifier.flush());
                        }
                        if (codexClassifier && !cancelled_1) {
                            var pieces = codexClassifier.flush();
                            for (var _i = 0, pieces_5 = pieces; _i < pieces_5.length; _i++) {
                                var piece = pieces_5[_i];
                                if (piece.kind === "delta")
                                    codexAnswer += piece.text;
                            }
                            if (directSourceWorkspace)
                                emitSourceProgress_1(pieces);
                            else
                                emitClassified_1(pieces);
                        }
                        if (runtimeClassifier && !cancelled_1) {
                            var tail = runtimeDecoder === null || runtimeDecoder === void 0 ? void 0 : runtimeDecoder.end();
                            var pieces = __spreadArray(__spreadArray([], (tail ? runtimeClassifier.feed(tail) : []), true), runtimeClassifier.flush(), true);
                            if (directSourceWorkspace)
                                emitSourceProgress_1(pieces);
                            else
                                emitClassified_1(pieces);
                        }
                        if (completionTimer_1)
                            clearTimeout(completionTimer_1);
                        if (completedSourceTurn_1 && child_1.pid)
                            killProcessTree(child_1.pid, 'SIGKILL');
                        exitCode_1 = completedSourceTurn_1 && (codexClassifier === null || codexClassifier === void 0 ? void 0 : codexClassifier.canFinishSourceTurn) ? 0 : code;
                        if (turnCompletedAt_1 !== null)
                            console.log('[agent-timing] ' + JSON.stringify({ phase: 'process-closed', agent: agent, afterTurnMs: Date.now() - turnCompletedAt_1, completedSourceTurn: completedSourceTurn_1 }));
                        done_1 = true;
                        kick_1();
                    });
                    _y.label = 74;
                case 74:
                    if (!(!done_1 || queue_1.length)) return [3 /*break*/, 83];
                    if (cancelled_1 && !queue_1.length)
                        return [3 /*break*/, 83];
                    if (!!queue_1.length) return [3 /*break*/, 76];
                    return [4 /*yield*/, __await(new Promise(function (resolve) { return waiters_1.push(resolve); }))];
                case 75:
                    _y.sent();
                    return [3 /*break*/, 74];
                case 76:
                    ev = queue_1.shift();
                    return [4 /*yield*/, __await(ev)];
                case 77: return [4 /*yield*/, _y.sent()];
                case 78:
                    _y.sent();
                    if (!(cancelled_1 && ev.type === "error")) return [3 /*break*/, 82];
                    clearInterval(tickTimer_1);
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 79: return [4 /*yield*/, _y.sent()];
                case 80:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 81: return [2 /*return*/, _y.sent()];
                case 82: return [3 /*break*/, 74];
                case 83:
                    clearInterval(tickTimer_1);
                    if (timer_1)
                        clearTimeout(timer_1);
                    if (forceFinishTimer_1)
                        clearTimeout(forceFinishTimer_1);
                    if (completionTimer_1)
                        clearTimeout(completionTimer_1);
                    parsedSessionId || (parsedSessionId = (codexClassifier === null || codexClassifier === void 0 ? void 0 : codexClassifier.sessionId) || (runtimeClassifier === null || runtimeClassifier === void 0 ? void 0 : runtimeClassifier.sessionId) || null);
                    stderr = (0, outputEncoding_js_1.decodeAgentOutput)(stderrChunks);
                    decodedStdout = (0, outputEncoding_js_1.decodeAgentOutput)(stdoutChunks);
                    if (runtimeClassifier) {
                        stdout = runtimeClassifier.finalText;
                        if (runtimeClassifier.error && !completedByValidatedSource) {
                            exitCode_1 = exitCode_1 || 1;
                            stderr = runtimeClassifier.error + "\n" + stderr;
                        }
                    }
                    else if (codexClassifier && codexAnswer.trim())
                        stdout = codexAnswer;
                    else if (decodedStdout)
                        stdout = decodedStdout;
                    if (directSourceCompletion && !timedOut_1 && !cancelled_1 && !stalled_1 && exitCode_1 === 0) {
                        try {
                            completedByValidatedSource = directSourceCompletion.validate() === true;
                        }
                        catch (_z) {
                            completedByValidatedSource = false;
                        }
                    }
                    // 若进程结束仍卡在 Query 头：整段当 chrome 剥掉再当产物解析
                    if (!hermesPastCliHeader && hermesHoldBuf) {
                        stdout = stripHermesCliChrome(stdout, hermesQueryEndMarker);
                        hermesPastCliHeader = true;
                        hermesHoldBuf = "";
                    }
                    else if (agent === "hermes") {
                        stdout = stripHermesCliChrome(stdout, hermesQueryEndMarker);
                    }
                    if (hermesChatStream && !cancelled_1) {
                        recovered = (0, hermesFinalReply_js_1.recoverHermesFinalReply)(promptText, startedAt_1, hermesHome || process.env.HERMES_HOME);
                        if (recovered) {
                            // stdout 是终端渲染结果，长 JSON 可能被折叠；state.db 才是模型最终
                            // assistant message。精确 prompt 匹配保证并行对话不会互相取错。
                            stdout = recovered.content;
                            recoveredAuthoritativeReply = true;
                            parsedSessionId || (parsedSessionId = recovered.sessionId);
                        }
                    }
                    console.log("[agent] end agent=".concat(agent, " ms=").concat(Date.now() - startedAt_1, " exit=").concat(exitCode_1, " sourceValidated=").concat(completedByValidatedSource ? 1 : 0, " outChars=").concat(stdout.length, " errChars=").concat(stderr.length));
                    console.log("[agent-timing] ".concat(JSON.stringify({ phase: "end", agent: agent, totalMs: Date.now() - startedAt_1, firstStdoutMs: firstStdoutMs_1, exitCode: exitCode_1, sourceWorkspace: Boolean(directSourceWorkspace), completedByValidatedSource: completedByValidatedSource, cancelled: cancelled_1 })));
                    if (!cancelled_1) return [3 /*break*/, 89];
                    return [4 /*yield*/, __await({ type: "error", message: "已取消生成" })];
                case 84: return [4 /*yield*/, _y.sent()];
                case 85:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 86: return [4 /*yield*/, _y.sent()];
                case 87:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 88: return [2 /*return*/, _y.sent()];
                case 89:
                    if (!timedOut_1) return [3 /*break*/, 95];
                    secs = Math.round((effectiveTimeoutMs || 0) / 1000);
                    message = images.length
                        ? "".concat(agent, " \u8BC6\u56FE\u751F\u6210\u8D85\u65F6\uFF08\u8D85\u8FC7 ").concat(secs, " \u79D2\u4ECD\u65E0\u7ED3\u679C\uFF09\u3002\u53EF\u6362\u66F4\u6E05\u6670\u622A\u56FE\u3001\u964D\u4F4E\u8F93\u51FA\u8303\u56F4\u6216\u66F4\u6362 Agent\u3002")
                        : freeHtmlPrompt
                            ? "".concat(agent, " \u81EA\u7531\u751F\u6210\u8D85\u65F6\uFF08\u8D85\u8FC7 ").concat(secs, " \u79D2\u4ECD\u65E0\u7ED3\u679C\uFF09\u3002\u8BF7\u53EA\u9009\u4E00\u4E2A\u5F71\u54CD\u8303\u56F4\u540E\u91CD\u8BD5\uFF0C\u6216\u6539\u7528\u300C\u7CFB\u7EDF\u7EC4\u4EF6\u300D\u6A21\u5F0F\u3002")
                            : "".concat(agent, " \u751F\u6210\u8D85\u65F6\uFF08\u8D85\u8FC7 ").concat(secs, " \u79D2\u4ECD\u65E0\u7ED3\u679C\uFF09\uFF0C\u672C\u6B21\u4EFB\u52A1\u5DF2\u5B89\u5168\u7ED3\u675F\uFF0C\u8BF7\u91CD\u8BD5\u6216\u66F4\u6362 Agent\u3002");
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 90: return [4 /*yield*/, _y.sent()];
                case 91:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 92: return [4 /*yield*/, _y.sent()];
                case 93:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 94: return [2 /*return*/, _y.sent()];
                case 95:
                    if (!stalled_1) return [3 /*break*/, 101];
                    duration = stallTimeoutMs >= 60000 && stallTimeoutMs % 60000 === 0
                        ? "".concat(stallTimeoutMs / 60000, " \u5206\u949F")
                        : "".concat(Math.round(stallTimeoutMs / 1000), " \u79D2");
                    message = "AI \u8F93\u51FA\u4E2D\u65AD\uFF08\u8FDE\u7EED ".concat(duration, " \u65E0\u65B0\u5185\u5BB9\uFF09\uFF0C\u672A\u4FDD\u5B58\u534A\u6210\u54C1\uFF1B\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\uFF0C\u8BF7\u91CD\u8BD5\u6216\u66F4\u6362 Agent\u3002");
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 96: return [4 /*yield*/, _y.sent()];
                case 97:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 98: return [4 /*yield*/, _y.sent()];
                case 99:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 100: return [2 /*return*/, _y.sent()];
                case 101:
                    if (!(processVanished_1 && exitCode_1 === null)) return [3 /*break*/, 107];
                    raw = agent === "codex" ? "".concat(stderr, "\n").concat(stdout).trim() : stderr.trim() || stdout.trim();
                    message = raw
                        ? explainAgentError(agent, raw)
                        : "".concat(info.label || agent, " \u8FDB\u7A0B\u5DF2\u63D0\u524D\u7ED3\u675F\uFF0C\u672A\u4FDD\u5B58\u534A\u6210\u54C1\uFF1B\u6B63\u5F0F\u539F\u578B\u4FDD\u6301\u4E0D\u53D8\uFF0C\u8BF7\u91CD\u8BD5\u6216\u66F4\u6362 Agent\u3002");
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 102: return [4 /*yield*/, _y.sent()];
                case 103:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 104: return [4 /*yield*/, _y.sent()];
                case 105:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 106: return [2 /*return*/, _y.sent()];
                case 107:
                    if (!(!completedByValidatedSource &&
                        exitCode_1 &&
                        exitCode_1 !== 0 &&
                        !(0, skills_js_1.extractArtifact)(stdout))) return [3 /*break*/, 113];
                    raw = (agent === "codex" ? "".concat(stderr, "\n").concat(stdout).trim() : "") ||
                        stderr.trim() ||
                        stdout.trim() ||
                        "".concat(agent, " \u9000\u51FA\u7801 ").concat(exitCode_1, "\u3002\u53EF\u5728\u8BBE\u7F6E\u4E2D\u8C03\u6574\u547D\u4EE4\u53C2\u6570\uFF0C\u6216\u6539\u7528\u6F14\u793A\u6A21\u5F0F\u3002");
                    message = explainAgentError(agent, raw);
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 108: return [4 /*yield*/, _y.sent()];
                case 109:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 110: return [4 /*yield*/, _y.sent()];
                case 111:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 112: return [2 /*return*/, _y.sent()];
                case 113:
                    if (!(agent === "hermes" &&
                        !(0, skills_js_1.extractArtifact)(stdout) &&
                        /Authentication Fails|api key:.*invalid|HTTP 401/i.test(stdout))) return [3 /*break*/, 119];
                    message = explainAgentError(agent, stdout.trim());
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 114: return [4 /*yield*/, _y.sent()];
                case 115:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 116: return [4 /*yield*/, _y.sent()];
                case 117:
                    _y.sent();
                    return [4 /*yield*/, __await(void 0)];
                case 118: return [2 /*return*/, _y.sent()];
                case 119:
                    if (!!streamOnly) return [3 /*break*/, 130];
                    artifact = (0, skills_js_1.extractArtifact)(stripHermesCliChrome(stdout, hermesQueryEndMarker));
                    if (!!artifact) return [3 /*break*/, 126];
                    fallback = stripHermesCliChrome(stdout, hermesQueryEndMarker).trim();
                    if (!!fallback) return [3 /*break*/, 122];
                    message = "未解析到 <artifact> 产物，请检查 Agent 输出或 Skill 提示词";
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 120: return [4 /*yield*/, _y.sent()];
                case 121:
                    _y.sent();
                    return [3 /*break*/, 125];
                case 122: return [4 /*yield*/, __await({ type: "artifact", content: fallback })];
                case 123: return [4 /*yield*/, _y.sent()];
                case 124:
                    _y.sent();
                    _y.label = 125;
                case 125: return [3 /*break*/, 129];
                case 126: return [4 /*yield*/, __await({ type: "artifact", content: artifact })];
                case 127: return [4 /*yield*/, _y.sent()];
                case 128:
                    _y.sent();
                    _y.label = 129;
                case 129: return [3 /*break*/, 139];
                case 130:
                    if (!recoveredAuthoritativeReply) return [3 /*break*/, 133];
                    return [4 /*yield*/, __await({ type: "artifact", content: stdout, authoritative: true })];
                case 131: 
                // Exact prompt/session-matched assistant message is the commit source.
                // A terminal echo or partial redraw must never take precedence over it.
                return [4 /*yield*/, _y.sent()];
                case 132:
                    // Exact prompt/session-matched assistant message is the commit source.
                    // A terminal echo or partial redraw must never take precedence over it.
                    _y.sent();
                    return [3 /*break*/, 139];
                case 133:
                    cleaned = stripHermesCliChrome(stdout, hermesQueryEndMarker);
                    artifact = (0, skills_js_1.extractArtifact)(cleaned);
                    if (!artifact) return [3 /*break*/, 136];
                    return [4 /*yield*/, __await({
                            type: "artifact",
                            content: extractArtifactTags(cleaned) || artifact,
                        })];
                case 134: 
                // 尽量保留原始 type；否则 prototype-operations 会被误包成 prototype。
                return [4 /*yield*/, _y.sent()];
                case 135:
                    // 尽量保留原始 type；否则 prototype-operations 会被误包成 prototype。
                    _y.sent();
                    return [3 /*break*/, 139];
                case 136:
                    if (!cleaned.trim()) return [3 /*break*/, 139];
                    return [4 /*yield*/, __await({ type: "artifact", content: cleaned.trim() })];
                case 137: 
                // 与 DeepSeek / 非流式路径一致：漏标签时仍把成篇正文交给 chat 回填。
                return [4 /*yield*/, _y.sent()];
                case 138:
                    // 与 DeepSeek / 非流式路径一致：漏标签时仍把成篇正文交给 chat 回填。
                    _y.sent();
                    _y.label = 139;
                case 139:
                    if (!(opts.nativeConversation && (codexClassifier === null || codexClassifier === void 0 ? void 0 : codexClassifier.usage))) return [3 /*break*/, 142];
                    return [4 /*yield*/, __await({ type: "usage", usage: codexClassifier.usage, model: model })];
                case 140: return [4 /*yield*/, _y.sent()];
                case 141:
                    _y.sent();
                    _y.label = 142;
                case 142:
                    if (!(parsedSessionId && !sessionEmitted)) return [3 /*break*/, 145];
                    sessionEmitted = true;
                    return [4 /*yield*/, __await({ type: "session", sessionId: parsedSessionId })];
                case 143: return [4 /*yield*/, _y.sent()];
                case 144:
                    _y.sent();
                    _y.label = 145;
                case 145: return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 146: return [4 /*yield*/, _y.sent()];
                case 147:
                    _y.sent();
                    return [3 /*break*/, 153];
                case 148:
                    err_1 = _y.sent();
                    message = err_1 instanceof Error ? err_1.message : String(err_1);
                    (0, settings_js_1.setLastError)(message);
                    return [4 /*yield*/, __await({ type: "error", message: message })];
                case 149: return [4 /*yield*/, _y.sent()];
                case 150:
                    _y.sent();
                    return [4 /*yield*/, __await({ type: "end", mode: agent })];
                case 151: return [4 /*yield*/, _y.sent()];
                case 152:
                    _y.sent();
                    return [3 /*break*/, 153];
                case 153: return [2 /*return*/];
            }
        });
    });
}
function sleep(ms) {
    return new Promise(function (r) { return setTimeout(r, ms); });
}
/** 把 CLI 常见鉴权错误翻译成可操作提示（本项目不存 API Key） */
function explainAgentError(agent, raw) {
    if (agent === "codex")
        return (0, codexFailure_js_1.explainCodexFailure)(raw);
    if ((0, transientNetwork_js_1.isTransientAgentNetworkError)(raw)) {
        return "".concat(agent, " \u8FDE\u63A5\u6A21\u578B\u670D\u52A1\u65F6\u7F51\u7EDC\u8D85\u65F6\u6216\u4E2D\u65AD\u3002\u8BF7\u68C0\u67E5\u5F53\u524D\u7F51\u7EDC\u3001\u4EE3\u7406\u6216\u6A21\u578B\u670D\u52A1\u540E\u91CD\u8BD5\u3002\u539F\u59CB\u9519\u8BEF\uFF1A").concat(raw.slice(0, 500));
    }
    if (/Authentication Fails|api key:.*invalid|HTTP 401|Missing Authentication header|Authentication required|Not logged in|unauthenticated/i.test(raw)) {
        if (agent === "harness")
            return "DeepSeek Harness 鉴权失败。请检查 ~/.dsh/.env 中的 DEEPSEEK_API_KEY，或设置 PM_DESIGN_HARNESS_API_KEY。";
        if (agent === "cursor") {
            return [
                "Cursor Agent 鉴权失败。请在终端运行：agent login",
                "或设置环境变量 CURSOR_API_KEY 后重启本服务。",
                "",
                "\u539F\u59CB\u9519\u8BEF\uFF1A".concat(raw.split("\n").filter(Boolean).slice(0, 4).join(" | ")),
            ].join("\n");
        }
        if (agent === "openclaw") {
            return [
                "OpenClaw 模型鉴权失败。请在终端运行：openclaw configure --section model",
                "重新配置模型 Provider 与 API Key 后再试。",
                "",
                "\u539F\u59CB\u9519\u8BEF\uFF1A".concat(raw.split("\n").filter(Boolean).slice(0, 4).join(" | ")),
            ].join("\n");
        }
        return [
            "Hermes 鉴权失败（常见原因：Provider 与 API Key 不匹配，例如走了 OpenRouter 但未配置 OPENROUTER_API_KEY）。",
            "请在终端检查：",
            "1) hermes status  — 看 Model / Provider / API Keys",
            "2) 若 Provider=OpenRouter 却无密钥：hermes config set model.provider deepseek",
            "   或配置 OPENROUTER_API_KEY；DeepSeek 用户请确认 DEEPSEEK_API_KEY 有效",
            "3) 也可运行 hermes model 重新选择模型与提供商",
            "",
            "\u539F\u59CB\u9519\u8BEF\uFF1A".concat(raw.split("\n").filter(Boolean).slice(0, 4).join(" | ")),
        ].join("\n");
    }
    if (agent === "hermes" && /not detected|command not found/i.test(raw)) {
        return "".concat(raw, "\n\u8BF7\u786E\u8BA4\u7EC8\u7AEF\u53EF\u6267\u884C hermes\uFF0C\u5E76\u7528\u540C\u4E00\u7528\u6237\u542F\u52A8 pnpm dev\u3002");
    }
    if (agent === "cursor" && /not found|command not found|install/i.test(raw)) {
        return "".concat(raw, "\n\u8BF7\u5B89\u88C5\uFF1Acurl https://cursor.com/install -fsS | bash\uFF0C\u5E76\u4FDD\u8BC1 ~/.local/bin \u5728 PATH \u4E2D\u3002");
    }
    return raw;
}

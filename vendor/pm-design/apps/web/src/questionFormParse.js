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
exports.extractAiQuestionChecklist = extractAiQuestionChecklist;
exports.extractQuestionForm = extractQuestionForm;
exports.extractArtifacts = extractArtifacts;
exports.dedupeArtifactsByType = dedupeArtifactsByType;
exports.expectedDocTypeFromUserMessage = expectedDocTypeFromUserMessage;
exports.extractStreamingArtifacts = extractStreamingArtifacts;
exports.isPrototypeSaveFailedMessage = isPrototypeSaveFailedMessage;
exports.extractPrototypeSaveFailureNote = extractPrototypeSaveFailureNote;
exports.extractPrdGenerateFailureNote = extractPrdGenerateFailureNote;
exports.extractArtifactHtmlOrMd = extractArtifactHtmlOrMd;
exports.extractPrdReviewArtifact = extractPrdReviewArtifact;
exports.stripFormAndArtifact = stripFormAndArtifact;
exports.formatAnswersMessage = formatAnswersMessage;
exports.formatNextPrdMessage = formatNextPrdMessage;
exports.formatNextPrdReviewMessage = formatNextPrdReviewMessage;
exports.formatPrototypeStyleBlock = formatPrototypeStyleBlock;
exports.formatProtoOnlyFormMessage = formatProtoOnlyFormMessage;
exports.formatNextPrototypeMessage = formatNextPrototypeMessage;
exports.parsePrototypeFocusScopes = parsePrototypeFocusScopes;
exports.formatPatchPrototypeMessage = formatPatchPrototypeMessage;
var prototypePagePlan_js_1 = require("../../shared/prototypePagePlan.js");
var artifactTypeInfer_1 = require("./artifactTypeInfer");
var compileComponentsPrototype_1 = require("./compileComponentsPrototype");
var artifactStreamParse_1 = require("./artifactStreamParse");
var docLabels_1 = require("./docLabels");
var prototypeGenerationMode_1 = require("./prototypeGenerationMode");
var prototypeSanitize_1 = require("./prototypeSanitize");
function extractAiQuestionChecklist(text) {
    var _a;
    var match = String(text || "").match(/<ai-question-checklist>([\s\S]*?)<\/ai-question-checklist>/i);
    return ((_a = match === null || match === void 0 ? void 0 : match[1]) === null || _a === void 0 ? void 0 : _a.trim()) || null;
}
/** 从助手文本中解析 <question-form> / <ask-question> */
function extractQuestionForm(text) {
    var re = /<(question-form|ask-question)\b([^>]*)>([\s\S]*?)<\/\1>/i;
    var m = text.match(re);
    if (!m)
        return null;
    var attrs = m[2] || "";
    var idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
    var formId = (idMatch === null || idMatch === void 0 ? void 0 : idMatch[1]) || "discovery";
    try {
        var body = JSON.parse(m[3].trim());
        var questions = (body.questions || []).map(function (q) {
            var _a;
            return (__assign(__assign({}, q), { defaultValue: (_a = q.defaultValue) !== null && _a !== void 0 ? _a : q.default }));
        });
        // discovery：界面只保留「生成模式」，并固定选项（含「只需画原型」）
        if (formId === "discovery") {
            questions = questions
                .filter(function (q) { return q.id === "pipeline"; })
                .map(function (q) { return (__assign(__assign({}, q), { type: "radio", required: true, defaultValue: q.defaultValue || "full_pipeline", options: [
                    {
                        label: docLabels_1.PIPELINE_MODE_LABELS.clarify_pipeline,
                        value: "clarify_pipeline",
                    },
                    {
                        label: docLabels_1.PIPELINE_MODE_LABELS.full_pipeline,
                        value: "full_pipeline",
                    },
                    { label: docLabels_1.PIPELINE_MODE_LABELS.req_only, value: "req_only" },
                    { label: docLabels_1.PIPELINE_MODE_LABELS.prd_from_brief, value: "prd_from_brief" },
                    { label: "只需画原型", value: "proto_only" },
                ] })); });
            if (!questions.length) {
                questions = [
                    {
                        id: "pipeline",
                        label: "生成模式",
                        type: "radio",
                        required: true,
                        defaultValue: "full_pipeline",
                        options: [
                            {
                                label: docLabels_1.PIPELINE_MODE_LABELS.clarify_pipeline,
                                value: "clarify_pipeline",
                            },
                            {
                                label: docLabels_1.PIPELINE_MODE_LABELS.full_pipeline,
                                value: "full_pipeline",
                            },
                            { label: docLabels_1.PIPELINE_MODE_LABELS.req_only, value: "req_only" },
                            { label: docLabels_1.PIPELINE_MODE_LABELS.prd_from_brief, value: "prd_from_brief" },
                            { label: "只需画原型", value: "proto_only" },
                        ],
                    },
                ];
            }
        }
        if (!questions.length)
            return null;
        return {
            id: formId,
            projectId: "",
            title: body.title ||
                (formId === "change_scope"
                    ? "确认改动范围"
                    : formId === "req_clarify"
                        ? "AI 需求访谈"
                        : "快速确认"),
            description: formId === "discovery"
                ? "先选择生成模式，然后点继续。"
                : formId === "req_clarify"
                    ? body.description ||
                        "请回答全部问题；提交后 AI 会继续判断是否需要下一轮，信息充分后再生成需求分析。"
                    : body.description || "",
            attachNodeId: formId === "change_scope"
                ? "change_scope"
                : formId === "req_clarify"
                    ? "req_clarify"
                    : "discovery",
            position: "before",
            enabled: true,
            sortOrder: 0,
            questions: questions,
        };
    }
    catch (_a) {
        return null;
    }
}
function extractArtifacts(text, expectedType) {
    var out = [];
    for (var _i = 0, _a = (0, artifactStreamParse_1.findClosedArtifactTags)(text); _i < _a.length; _i++) {
        var hit = _a[_i];
        var raw = String(hit.attrs.type || "").toLowerCase();
        var content = hit.body.trim();
        // 点选片段不作为文档产物展示（由服务端合并后再下发完整 prototype）
        if (raw === "prototype-patch" || raw === "prototype_patch")
            continue;
        // 需求评审只在对话展示，不写入需求清单/PRD/原型
        if (raw === "prd_review" || raw === "prd-review")
            continue;
        // 与服务端保存门禁一致：无明确 type 的内容不能进入任何文档预览区。
        if (raw !== "requirements" && raw !== "prd" && raw !== "prototype") {
            continue;
        }
        var type = (0, artifactTypeInfer_1.inferArtifactDocType)(raw, content, expectedType);
        out.push({ type: type, content: content });
    }
    // 文件级源码编辑成功后，服务端只在聊天中持久化轻量完成标记，
    // 不再复制整份 prototype HTML。仍将它映射为既有文档结果卡，
    // 这样历史会话和页面刷新后都能进入左图右 PRD 的原型工作台。
    var readyRe = /<document-ready\b[^>]*\btype\s*=\s*["'](requirements|prd|prototype)["'][^>]*\/?>(?:\s*<\/document-ready>)?/gi;
    for (var _b = 0, _c = String(text || "").matchAll(readyRe); _b < _c.length; _b++) {
        var hit = _c[_b];
        out.push({ type: hit[1].toLowerCase(), content: "" });
    }
    // 兼容 ready 协议上线前已落库的成功回执：该文案只会在 Host 完成
    // 编译、隔离预览和原子提交后生成，因此可以安全恢复结果入口。
    if (!out.some(function (item) { return item.type === "prototype"; }) &&
        String(text || "").includes("原型源码已通过编译与隔离预览验收，并已原子写入正式版本。")) {
        out.push({ type: "prototype", content: "" });
    }
    return out;
}
/**
 * 同类型只留一份：优先可渲染/可编译的原型，再比长度。
 * 避免 AI 先输出大段说明假 artifact、后输出真 HTML 时，对话卡与预览被假稿占住。
 */
function dedupeArtifactsByType(arts) {
    var score = function (a) {
        var raw = String(a.content || "");
        if (a.type === "prototype") {
            var c = (0, prototypeSanitize_1.stripPrototypeLeadingProse)(raw);
            if ((0, compileComponentsPrototype_1.looksLikeComponentsPrototypeJson)(c))
                return 2000000 + c.length;
            if (!(0, artifactTypeInfer_1.looksLikePrototypeHtmlSurface)(c))
                return Math.min(c.length, 500);
            var head = c.slice(0, 800);
            var hasId = /\bid\s*=\s*["'][^"']+["']/i.test(head);
            var hasScope = /\bdata-scope\s*=\s*["'][^"']+["']/i.test(head);
            var exampleProse = /markup with classes|presumably|Skill\s+template|Key\s+requirements|I(?:'ll| will| need)|可以只含这些表面|不必整站/i.test(c.slice(0, 2500));
            if (exampleProse && !(hasId && hasScope))
                return 1000;
            var s = 1000000 + c.length;
            if (hasId)
                s += 80000;
            if (hasScope)
                s += 80000;
            return s;
        }
        return raw.length;
    };
    var map = new Map();
    for (var _i = 0, arts_1 = arts; _i < arts_1.length; _i++) {
        var a = arts_1[_i];
        var prev = map.get(a.type);
        if (!prev || score(a) >= score(prev)) {
            map.set(a.type, a);
        }
    }
    // 稳定顺序：requirements → prd → prototype → 其它
    var order = ["requirements", "prd", "prototype"];
    var rest = __spreadArray([], map.keys(), true).filter(function (t) { return !order.includes(t); });
    return __spreadArray(__spreadArray([], order, true), rest, true).map(function (t) { return map.get(t); })
        .filter(function (x) { return Boolean(x); });
}
/** 本轮用户消息期望写入的文档类型（用于无 artifact 标签时的流式回写） */
function expectedDocTypeFromUserMessage(message) {
    var m = String(message || "");
    if (m.startsWith("[next — generate_requirements]"))
        return "requirements";
    if (m.startsWith("[next — generate_prd]"))
        return "prd";
    if (m.startsWith("[next — generate_prototype]"))
        return "prototype";
    if (m.startsWith("[next — review_prd]"))
        return null;
    if (m.startsWith("[patch — prototype]"))
        return null;
    if (m.startsWith("[change — scoped]")) {
        if (/改动目标：prd_only/.test(m))
            return "prd";
        if (/改动目标：prototype_only/.test(m))
            return "prototype";
        return "prototype";
    }
    if (m.startsWith("[form answers — change_scope]")) {
        if (/只改\s*PRD|prd_only/i.test(m))
            return "prd";
        if (/只改原型|prototype_only/i.test(m))
            return "prototype";
        return "prototype";
    }
    if (m.startsWith("[form answers — req_clarify]"))
        return "requirements";
    if (m.startsWith("[form answers — discovery]")) {
        if (/proto_only/.test(m))
            return "prototype";
        if (/clarify_pipeline/.test(m))
            return null;
        return "requirements";
    }
    return null;
}
/**
 * 流式过程中也能抽出产物：已闭合的 + 尚未写完 </artifact> 的半成品。
 * 用于边生成边刷新右侧「需求分析 / PRD」预览。
 * @param expectedType 本轮生成目标；模型未写标签时，用正文 Markdown 回写右侧
 */
function extractStreamingArtifacts(text, expectedType) {
    var closed = dedupeArtifactsByType(extractArtifacts(text, expectedType).map(function (a) { return (__assign(__assign({}, a), { partial: false })); }));
    // Open Design Ku()：fence-aware 未闭合 artifact + 无标签 HTML 找回
    var streamHit = (0, artifactStreamParse_1.extractStreamArtifactFromText)(text, expectedType);
    if (streamHit &&
        (streamHit.source === "artifact-open" ||
            streamHit.source === "artifact-closed")) {
        var next = {
            type: streamHit.type,
            content: streamHit.content,
            partial: streamHit.partial,
        };
        var idx = closed.findIndex(function (a) { return a.type === streamHit.type; });
        if (idx >= 0) {
            // 流式 partial 或更长正文优先
            var prev = closed[idx];
            if (streamHit.partial ||
                streamHit.content.length >= String(prev.content || "").length) {
                closed[idx] = next;
            }
        }
        else {
            closed.push(next);
        }
        if (streamHit.partial || !closed.length) {
            return dedupeArtifactsByType(closed);
        }
    }
    // 三类产物均严格要求 artifact 标签。
    // 禁止把无标签 Markdown 回写文档区：模型的 reasoning 经常包含临时标题，
    // HTML 示例也可能出现在 reasoning 中。无标签文本只能留在对话区。
    return dedupeArtifactsByType(closed);
}
/** 助手回复里是否注明原型因安全校验/合并失败而未落库 */
function isPrototypeSaveFailedMessage(text) {
    return /原型未保存[：:]/.test(String(text || ""));
}
/** 抽出「原型未保存」说明，供对话里单独提示 */
function extractPrototypeSaveFailureNote(text) {
    var _a;
    var m = String(text || "").match(/（原型未保存[：:][^）]*）/);
    return ((_a = m === null || m === void 0 ? void 0 : m[0]) === null || _a === void 0 ? void 0 : _a.trim()) || null;
}
/** 生成 PRD 回合失败（AI 误去画原型等） */
function extractPrdGenerateFailureNote(text) {
    var _a;
    var m = String(text || "").match(/（未得到有效 PRD[：:][^）]*）/);
    return ((_a = m === null || m === void 0 ? void 0 : m[0]) === null || _a === void 0 ? void 0 : _a.trim()) || null;
}
function extractArtifactHtmlOrMd(text) {
    var arts = extractArtifacts(text);
    if (!arts.length)
        return null;
    var proto = arts.find(function (a) { return a.type === "prototype"; });
    return (proto || arts[arts.length - 1]).content;
}
/** 从助手回复中抽出需求评审报告正文（不落库） */
function extractPrdReviewArtifact(text) {
    var re = /<artifact\s+type=["']prd[_-]review["']>([\s\S]*?)(?:<\/artifact>|$)/i;
    var m = String(text || "").match(re);
    if (m) {
        var content = m[1].trim();
        return content || null;
    }
    // 兼容旧消息：模型曾漏掉 artifact 标签，导致报告被当成普通聊天正文。
    var plain = String(text || "").trim();
    if (/^#{1,3}\s*需求评审(?:报告)?\s*$/im.test(plain.slice(0, 240)) &&
        /(?:总评|检查结果|阻塞项|改进建议|评审结论)/.test(plain)) {
        return plain;
    }
    return null;
}
function stripFormAndArtifact(text) {
    if (extractPrdReviewArtifact(text) === String(text || "").trim())
        return "";
    return text
        .replace(/<ai-question-checklist>[\s\S]*?<\/ai-question-checklist>/gi, "")
        .replace(/<ai-question-checklist>[\s\S]*$/gi, "")
        .replace(/<(question-form|ask-question)\b[\s\S]*?<\/\1>/gi, "")
        // 文档已就绪是 UI 协议标记，只用于渲染结果卡，不能显示成聊天正文。
        .replace(/<document-ready\b[^>]*\/?>(?:\s*<\/document-ready>)?/gi, "")
        // 需求评审正文由工作室右侧“需求评审”页签承载，聊天只显示结果提示。
        .replace(/<artifact\s+type=["']prd[_-]review["']>[\s\S]*?<\/artifact>/gi, "")
        .replace(/<artifact\b[^>]*>[\s\S]*?<\/artifact>/gi, "")
        // 流式未闭合的评审报告也不直接铺进聊天。
        .replace(/<artifact\s+type=["']prd[_-]review["']>[\s\S]*$/i, "")
        // 流式未闭合的其它 artifact / 误贴的整页 HTML，不要进聊天正文
        .replace(/<artifact\b[^>]*>[\s\S]*$/gi, "")
        .replace(/```(?:html|xml|htm)(?=\s)[ \t]*[\s\S]*?```/gi, "")
        .replace(/```[ \t]*\r?\n(?=\s*<(?:!doctype|html|div|section|style|script|body)\b)[\s\S]*?(?:```|$)/gi, "")
        .replace(/```(?:html|xml|htm)[ \t]*(?:\r?\n|$)[\s\S]*$/gi, "")
        .replace(/<(?:artifact|question-form)\b[^>]*$/gi, "")
        .replace(/<!DOCTYPE html[\s\S]*$/i, "")
        .replace(/<html\b[\s\S]*$/i, "")
        .trim();
}
function formatAnswersMessage(form, answers) {
    var _a;
    var lines = ["[form answers \u2014 ".concat(form.id, "]")];
    var _loop_1 = function (q) {
        if (form.id === "change_scope" && q.id === "prototypeSurfaceIds")
            return "continue";
        var v = answers[q.id];
        var display = void 0;
        if (Array.isArray(v)) {
            display = v.length
                ? v
                    .map(function (value) {
                    var _a;
                    var opt = (_a = q.options) === null || _a === void 0 ? void 0 : _a.find(function (o) { return o.value === value; });
                    return opt
                        ? opt.value === opt.label
                            ? opt.label
                            : "".concat(opt.label, " [value: ").concat(opt.value, "]")
                        : String(value);
                })
                    .join(", ")
                : "(skipped)";
        }
        else if (typeof v === "boolean") {
            display = v ? "是" : "否";
        }
        else if (typeof v === "string" && v.trim()) {
            var opt = (_a = q.options) === null || _a === void 0 ? void 0 : _a.find(function (o) { return o.value === v; });
            display = opt
                ? opt.value === opt.label
                    ? opt.label
                    : "".concat(opt.label, " [value: ").concat(opt.value, "]")
                : v;
        }
        else {
            display = "(skipped)";
        }
        lines.push("- ".concat(q.label, ": ").concat(display));
    };
    for (var _i = 0, _b = form.questions; _i < _b.length; _i++) {
        var q = _b[_i];
        _loop_1(q);
    }
    return lines.join("\n");
}
function formatNextPrdMessage(requirements) {
    var scopes = extractImpactScopeTitles(requirements);
    var scopeBlock = scopes.length > 0
        ? "\u3010\u5FC5\u987B\u62C6\u7AE0\u7684\u5F71\u54CD\u8303\u56F4\uFF08## \u6807\u9898\u987B\u4E0E\u4E0B\u5217\u540D\u79F0\u5B8C\u5168\u4E00\u81F4\uFF09\u3011\n".concat(scopes.map(function (s, i) { return "".concat(i + 1, ". ").concat(s); }).join("\n"), "\n\n")
        : "\u3010\u6CE8\u610F\u3011\u6E05\u5355\u4E2D\u672A\u627E\u5230\u300C\u5F71\u54CD\u8303\u56F4\u300D\uFF1A\u8BF7\u5148\u5F52\u7EB3 2\uFF5E5 \u4E2A\u9875\u9762/\u6A21\u5757\u540D\uFF0C\u5E76\u7528\u8FD9\u4E9B\u540D\u5B57\u4F5C\u4E3A PRD \u7684 ## \u6807\u9898\u3002\n\n";
    return "[next \u2014 generate_prd]\n\u8BF7\u6839\u636E\u4EE5\u4E0B\u300C\u5F53\u524D\u9700\u6C42\u6E05\u5355\u300D\u751F\u6210\u5B8C\u6574 PRD\uFF0C\u5305\u5728 <artifact type=\"prd\"> \u4E2D\u3002\n\u3010\u5FC5\u987B\u3011\u4E25\u683C\u6309\u670D\u52A1\u7AEF\u9644\u5E26\u7684 **PRD Skill\uFF08\u6837\u673A\u7533\u8BF7\u6A21\u7248\uFF09** \u8F93\u51FA\uFF1A\u5F71\u54CD\u8303\u56F4\u9875\u9762\u7528 ##\u3001\u5C0F\u8282\u7528 ### 1\u3001\u529F\u80FD\u5165\u53E3\u2026\u3001\u5B57\u6BB5/\u64CD\u4F5C\u7528 GFM \u8868\u683C\uFF1B\u7981\u6B62\u7EAF\u6587\u672C\u6807\u9898\u4E0E\u300C\u5B57\u6BB5\u540D: \u503C\u300D\u4F2A\u8868\u3002\n".concat(scopeBlock, "\u6BCF\u4E2A\u5F71\u54CD\u8303\u56F4\u5355\u72EC\u4E00\u4E2A ## \u7AE0\u8282\u5199\u6E05\u529F\u80FD\u4E0E\u9A8C\u6536\uFF1B\u4E0D\u8981\u5408\u5E76\u6210\u7B3C\u7EDF\u7684\u300C\u529F\u80FD\u9700\u6C42\u300D\u4E00\u7AE0\u3002\n\n\u3010\u5F53\u524D\u9700\u6C42\u6E05\u5355\u3011\n").concat(requirements);
}
/** 手动触发：按需求评审 Skill 检查当前 PRD 是否完整 */
function formatNextPrdReviewMessage(prd, requirements) {
    var reqBlock = String(requirements || "").trim()
        ? "\n\n\u3010\u5F53\u524D\u9700\u6C42\u6E05\u5355\u3011\uFF08\u7528\u4E8E\u6838\u5BF9\u5F71\u54CD\u8303\u56F4\u4E0E\u4E00\u81F4\u6027\uFF09\n".concat(String(requirements).trim(), "\n")
        : "";
    return "[next \u2014 review_prd]\n\u8BF7\u6309\u300C\u9700\u6C42\u8BC4\u5BA1\u300DSkill\uFF0C\u68C0\u67E5\u4E0B\u5217 PRD \u662F\u5426\u5B8C\u6574\u3001\u53EF\u843D\u5730\u3001\u53EF\u9A8C\u6536\u3002\n\u8F93\u51FA\u9700\u6C42\u8BC4\u5BA1\u62A5\u544A\uFF0C\u5305\u5728 <artifact type=\"prd_review\"> \u4E2D\uFF1B\u7981\u6B62\u8F93\u51FA <artifact type=\"prd\">\uFF0C\u4E0D\u8981\u6539\u5199\u6216\u8986\u76D6\u6B63\u5F0F PRD\u3002\n\n\u3010\u5F53\u524D PRD\u3011\n".concat(String(prd || "").trim() || "（当前 PRD 为空）").concat(reqBlock);
}
/** 与服务端一致：从需求清单抽出影响范围标题 */
function extractImpactScopeTitles(requirements) {
    var text = (requirements || "").trim();
    if (!text)
        return [];
    var lines = text.split(/\r?\n/);
    var start = -1;
    var sectionLevel = 2;
    for (var i = 0; i < lines.length; i++) {
        var m = lines[i].match(/^(#{1,6})\s*(.+?)\s*$/);
        if (!m)
            continue;
        var title = m[2].replace(/[*_`]/g, "").trim();
        if (/^影响范围/.test(title)) {
            start = i + 1;
            sectionLevel = m[1].length;
            break;
        }
    }
    if (start < 0)
        return [];
    var end = lines.length;
    for (var i = start; i < lines.length; i++) {
        var hm = lines[i].match(/^(#{1,6})\s+/);
        if (hm && hm[1].length <= sectionLevel) {
            end = i;
            break;
        }
    }
    var body = lines.slice(start, end);
    var titles = [];
    var seen = new Set();
    var push = function (raw) {
        var clean = raw
            .replace(/^\[(?: |x|X)\]\s*/, "")
            .replace(/^[*\-+]\s*/, "")
            .replace(/^\d+[.)]\s*/, "")
            .replace(/[*_`]/g, "")
            .trim();
        if (!clean || /^(不做|out\s*of\s*scope|备注|说明)/i.test(clean))
            return;
        var key = clean.replace(/\s+/g, "").toLowerCase();
        if (!key || seen.has(key))
            return;
        seen.add(key);
        titles.push(clean);
    };
    var hasSub = false;
    for (var _i = 0, body_1 = body; _i < body_1.length; _i++) {
        var line = body_1[_i];
        var hm = line.match(/^(#{3,6})\s+(.+?)\s*$/);
        if (hm && hm[1].length > sectionLevel) {
            hasSub = true;
            push(hm[2]);
        }
    }
    if (hasSub)
        return titles;
    for (var _a = 0, body_2 = body; _a < body_2.length; _a++) {
        var line = body_2[_a];
        var lm = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+?)\s*$/);
        if (lm)
            push(lm[1]);
    }
    return titles;
}
/** 样式模版段落（供「下一步生成原型」与「只需画原型」表单共用） */
function formatPrototypeStyleBlock(style) {
    return "\u3010\u6837\u5F0F\u6A21\u7248\u3011id=".concat(style.id, " \u00B7 ").concat(style.name, "\n").concat(style.prompt, "\n\u3010\u6837\u5F0F\u6A21\u7248\u7ED3\u675F\u3011\n\u4E1A\u52A1\u8303\u56F4\u4EE5\u7528\u6237\u539F\u59CB Brief\u3001\u786E\u8BA4\u9700\u6C42\u548C\u672C\u6B21\u6307\u5B9A\u8303\u56F4\u4E3A\u51C6\uFF1B\u4E0A\u9762\u7684\u6A21\u677F\u793A\u4F8B\u540D\u79F0\u4E0D\u662F\u4E1A\u52A1\u9700\u6C42\uFF0C\u4E0D\u65B0\u589E\u793A\u4F8B\u9875\u9762\u3002");
}
/** 只需画原型：在 discovery 表单答案后附上样式，再发给 Agent */
function formatProtoOnlyFormMessage(formAnswersMessage, style, generationMode, opts) {
    if (generationMode === void 0) { generationMode = prototypeGenerationMode_1.DEFAULT_PROTOTYPE_GENERATION_MODE; }
    var imageRules = (opts === null || opts === void 0 ? void 0 : opts.hasReferenceImages)
        ? "\n\u3010\u622A\u56FE\u4F7F\u7528\u65B9\u5F0F\u3011\n- \u672C\u8F6E\u5DF2\u9644\u5E26\u7528\u6237\u9996\u8F6E\u622A\u56FE\u3002\u622A\u56FE\u7528\u4E8E\u53C2\u8003\u5E03\u5C40\u3001\u6837\u5F0F\u548C\u6D41\u7A0B\uFF1B\u5B8C\u6574\u4E1A\u52A1\u9700\u6C42\u548C\u786E\u8BA4\u9875\u9762\u6E05\u5355\u51B3\u5B9A\u8303\u56F4\uFF0C\u4E0D\u80FD\u56E0\u622A\u56FE\u53EA\u663E\u793A\u4E00\u9875\u5C31\u7F29\u51CF\u9875\u9762\u6570\u91CF\u3002\n- \u9010\u533A\u8BC6\u522B\u622A\u56FE\u5B9E\u9645\u5185\u5BB9\uFF0C\u4E0D\u9884\u8BBE\u5176\u4E1A\u52A1\u6216\u56FA\u5B9A\u5206\u680F\uFF1B\u6837\u5F0F\u6A21\u677F\u793A\u4F8B\u4E0D\u80FD\u66FF\u4EE3\u7528\u6237\u9700\u6C42\u3002\n- \u82E5\u786E\u8BA4\u6E05\u5355 screenshotRole=strict\uFF0C\u4E25\u683C\u8FD8\u539F\u622A\u56FE\u5BF9\u5E94\u9875\u9762\u7684\u5E03\u5C40\u3001\u6587\u6848\u548C\u89C6\u89C9\uFF1B\u5176\u5B83\u5DF2\u786E\u8BA4\u9875\u9762\u4ECD\u6309\u4E1A\u52A1\u8981\u6C42\u5B8C\u6210\u3002\n- \u82E5\u65E0\u6CD5\u8BFB\u53D6\u56FE\u7247\uFF0C\u5FC5\u987B\u660E\u786E\u8FD4\u56DE\u201C\u8BC6\u56FE\u5931\u8D25\u201D\uFF0C\u7981\u6B62\u51ED Brief \u731C\u4E00\u4E2A\u65E0\u5173\u9875\u9762\u3002"
        : "";
    return "".concat(formAnswersMessage.trim(), "\n\n").concat((0, prototypeGenerationMode_1.formatGenerationModeBlock)(generationMode), "\n").concat(style ? formatPrototypeStyleBlock(style) : "", "\n").concat(imageRules, "\n").concat((opts === null || opts === void 0 ? void 0 : opts.pagePlan) ? (0, prototypePagePlan_js_1.formatPrototypePagePlan)(opts.pagePlan, generationMode) : "", "\n\n\u8BF7\u4F9D\u636E Brief\u3001\u751F\u6210\u6A21\u5F0F\u4E0E\u6240\u9009\u539F\u578B Skill\uFF0C\u76F4\u63A5\u751F\u6210\u53EF\u4EA4\u4E92\u5355\u6587\u4EF6 HTML \u539F\u578B\uFF0C\u5305\u5728 <artifact type=\"prototype\"> \u4E2D\u3002\u4E0D\u5FC5\u5148\u5199\u9700\u6C42\u6E05\u5355\u6216 PRD\u3002\n\u82E5 generationMode=components\uFF1A\u53EA\u8F93\u51FA\u7EC4\u4EF6 JSON\uFF08pages/blocks\uFF09\uFF0C\u4E0D\u8981\u6574\u9875 HTML\uFF1B\u672C\u673A\u6E32\u67D3\u3002\u6CA1\u6709\u5BF9\u5E94\u7EC4\u4EF6\u7684\u90E8\u5206\u8FDB freeHtml\u3002\n\u82E5 generationMode=free\uFF1A\u81EA\u7531\u753B HTML \u8868\u9762\uFF08\u5E26 data-scope=\u5F71\u54CD\u8303\u56F4\u540D\uFF09\uFF0C\u5408\u5E76\u540E\u5C55\u793A\u5728\u5BF9\u5E94\u5F71\u54CD\u8303\u56F4\u4E0A\uFF1B\u4E0D\u8981\u8F93\u51FA\u7EC4\u4EF6 JSON\u3002");
}
/** 根据 PRD + 样式模版生成原型的对话指令 */
function formatNextPrototypeMessage(style, generationMode, opts) {
    if (generationMode === void 0) { generationMode = prototypeGenerationMode_1.DEFAULT_PROTOTYPE_GENERATION_MODE; }
    var styleBlock = style
        ? "\n".concat(formatPrototypeStyleBlock(style), "\n")
        : "";
    var focusScopes = ((opts === null || opts === void 0 ? void 0 : opts.focusScopes) || [])
        .map(function (s) { return String(s || "").trim(); })
        .filter(Boolean);
    // 工作室：自由生成 → 只覆盖当前影响范围，合并进现有原型后左侧预览可见
    if (generationMode === "free" && focusScopes.length) {
        var scopeLine = focusScopes.join("、");
        return "[next \u2014 generate_prototype]\n\u3010\u4EC5\u8986\u76D6\u5F71\u54CD\u8303\u56F4\u3011".concat(scopeLine, "\n").concat((0, prototypeGenerationMode_1.formatGenerationModeBlock)("free"), "\n\u8BF7\u53EA\u4E3A\u4E0A\u8FF0\u5F71\u54CD\u8303\u56F4\u81EA\u7531\u7ED8\u5236\u53EF\u4EA4\u4E92 HTML \u8868\u9762\uFF08.screen / .modal / .drawer\uFF09\uFF0C\u6BCF\u4E2A\u5FC5\u987B\u5E26 data-scope\uFF08\u4E0E\u5F71\u54CD\u8303\u56F4\u540D\u4E00\u81F4\uFF1B\u53EF\u4E0E PRD \u7AE0\u8282\u6807\u9898\u76F8\u540C\uFF0C\u5982\u300C\u9700\u6C42\u6392\u671F\u770B\u677F\u300D\u2194\u300C\u9700\u6C42\u6392\u671F\u770B\u677F\u9875\u300D\uFF09\u3002\n\u8F93\u51FA\u5305\u5728 <artifact type=\"prototype\"> \u4E2D\uFF1A\u53EF\u4EE5\u53EA\u542B\u8FD9\u4E9B\u8868\u9762\uFF08\u4E0D\u5FC5\u6574\u7AD9 <!DOCTYPE>\uFF09\u3002\n\u670D\u52A1\u7AEF\u4F1A\u5408\u5E76\u8FDB\u73B0\u6709\u539F\u578B\u5E76\u8986\u76D6\u8FD9\u4E9B\u8303\u56F4\uFF0C\u5176\u5B83\u9875\u4FDD\u6301\u4E0D\u52A8\u3002\n\u7981\u6B62\uFF1A\u8F93\u51FA prototype-patch\u3001\u7EC4\u4EF6 JSON\u3001\u590D\u8FF0\u7CFB\u7EDF\u8BF4\u660E/\u8865\u4E01\u89C4\u5219\u3001\u5728\u6B63\u6587\u8D34\u5927\u6BB5\u8BF4\u660E\u6587\u5B57\u3002\n\u5FC5\u987B\u753B\u51FA PRD \u91CC\u63CF\u8FF0\u7684\u67E5\u8BE2\u533A\u3001\u5217\u8868/\u770B\u677F/\u8868\u5355\u7B49\u5B9E\u8D28\u5185\u5BB9\uFF0C\u7981\u6B62\u53EA\u8F93\u51FA\u7A7A\u9875\u9762\u58F3\u6216\u53EA\u6709\u6807\u9898\u3002\n\u5148\u7528\u4E00\u53E5\u4E2D\u6587\u8BF4\u660E\u300C\u5DF2\u66F4\u65B0\uFF1A").concat(scopeLine, "\u300D\uFF0C\u518D\u8F93\u51FA artifact\u3002\n").concat(styleBlock, "\n\u3010PRD \u6765\u6E90\u3011\n\u670D\u52A1\u7AEF\u5C06\u6309\u4E0A\u8FF0\u5F71\u54CD\u8303\u56F4\u8BFB\u53D6\u6570\u636E\u5E93\u4E2D\u7684\u5F53\u524D PRD \u7AE0\u8282\uFF0C\u5E76\u4E14\u53EA\u6CE8\u5165\u4E00\u6B21\u3002");
    }
    return "[next \u2014 generate_prototype]\n\u8BF7\u6839\u636E\u4EE5\u4E0B\u300C\u5F53\u524D PRD\u300D\u751F\u6210\u53EF\u4EA4\u4E92\u5355\u6587\u4EF6 HTML \u539F\u578B\uFF0C\u5305\u5728 <artifact type=\"prototype\"> \u4E2D\u3002\u5FC5\u987B\u8D34\u5408 PRD\uFF0C\u4E0D\u8981\u53E6\u8D77\u65E0\u5173\u8BBE\u8BA1\u3002\n\u6BCF\u4E00\u5C4F / \u5F39\u7A97 / \u62BD\u5C49\u7684 data-scope \u5FC5\u987B\u4E0E PRD \u4E2D\u6309\u5F71\u54CD\u8303\u56F4\u62C6\u5206\u7684 ## \u6807\u9898\uFF08\u6216\u300C\u529F\u80FD\u8BF4\u660E\u300D\u4E0B\u540C\u540D\u7684 ###\uFF09\u5B8C\u5168\u4E00\u81F4\u3002\n\u786C\u89C4\u5219\uFF1A\u51E1\u7528\u6237\u80FD\u70B9\u8FDB\u53BB\u7684\u754C\u9762\uFF08\u8BE6\u60C5\u9875\u3001\u786E\u8BA4\u6846\u3001\u8868\u5355\u5F39\u7A97\u3001\u62BD\u5C49\u7B49\uFF09\uFF0C\u751F\u6210\u65F6\u5C31\u5FC5\u987B\u5199\u6210\u72EC\u7ACB\u7684 .screen / .modal / .drawer\uFF08\u5E26 id\u3001data-scope\u3001\u5F39\u5C42\u8FD8\u8981 data-parent-screen\uFF09\uFF1B\u811A\u672C\u53EA\u505A\u5207\u5C4F\u4E0E .show \u663E\u9690\u3002\u7981\u6B62\u540C\u9875 JS \u6539\u5185\u5BB9\u5192\u5145\u65B0\u9875\uFF0C\u7981\u6B62\u70B9\u51FB\u65F6\u73B0\u62FC\u5F39\u7A97 DOM\u3002\n\u7981\u6B62\u5E73\u94FA\uFF1A\u4E0D\u8981\u628A\u5217\u8868+\u8BE6\u60C5+\u7F16\u8F91\u7B49\u591A\u4E2A\u5B8C\u6574\u9875\u9762\u7AD6\u7740\u5806\u5728\u540C\u4E00\u4E2A\u5F71\u54CD\u8303\u56F4 / \u540C\u4E00\u4E2A .screen \u91CC\uFF1B\u9ED8\u8BA4\u4EC5\u4E00\u4E2A .screen.active\uFF0C\u5176\u5B83\u5C4F display:none\u3002\n".concat((0, prototypeGenerationMode_1.formatGenerationModeBlock)(generationMode), "\n\u82E5 generationMode=components\uFF1A**\u4E0D\u8981\u8F93\u51FA\u5B8C\u6574 HTML**\uFF0C\u53EA\u5728 artifact \u5185\u8F93\u51FA JSON `{ \"pages\": [...] }`\uFF08\u6BCF\u9875 title/blocks/freeHtml\uFF1B\u5217\u8868\u64CD\u4F5C\u5BF9\u5E94\u7684\u65B0\u5EFA/\u7F16\u8F91/\u8BE6\u60C5\u8868\u5355\u7528 embedded \u9875\uFF09\u3002\u672C\u673A\u7528\u624B\u5EFA\u6E32\u67D3\u5668\u7F16\u8BD1\u5E76\u81EA\u52A8\u7ED1\u5B9A\u64CD\u4F5C\u2192\u8868\u5355\u3002\u76EE\u5F55\u5916\u80FD\u529B\u624D\u5199 freeHtml\u3002\n\u82E5 generationMode=free\uFF1A\u81EA\u7531\u753B\u5404\u5F71\u54CD\u8303\u56F4\u7684 HTML \u8868\u9762\uFF08.screen/.modal/.drawer\uFF0Cdata-scope \u4E0E PRD ## \u6807\u9898\u4E00\u81F4\uFF09\uFF1B\u4E0D\u8981\u8F93\u51FA\u7EC4\u4EF6 JSON\u3002\u753B\u5B8C\u540E\u5DE6\u4FA7\u5F71\u54CD\u8303\u56F4\u76EE\u5F55\u53EF\u9010\u9875\u9884\u89C8\u3002\n").concat(styleBlock, "\n\u3010PRD \u6765\u6E90\u3011\n\u670D\u52A1\u7AEF\u5C06\u6309\u672C\u9879\u76EE\u5DF2\u56FA\u5316\u7684\u5F71\u54CD\u8303\u56F4\u8BFB\u53D6\u6570\u636E\u5E93\u4E2D\u7684\u5BF9\u5E94 PRD \u7AE0\u8282\uFF0C\u5E76\u4E14\u53EA\u6CE8\u5165\u4E00\u6B21\u3002");
}
/** 从生成原型指令里解析「仅覆盖」的影响范围 */
function parsePrototypeFocusScopes(message) {
    var text = String(message || "");
    var m = text.match(/【仅覆盖影响范围】\s*([^\n【]+)/);
    if (!(m === null || m === void 0 ? void 0 : m[1]))
        return [];
    return m[1]
        .split(/[,，、]/)
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
}
/** 点选局部修改原型：发给对话 Agent 的系统指令（改选区 HTML 片段，非整页自由生成） */
function formatPatchPrototypeMessage(selection, instruction, opts) {
    var _a, _b;
    var screen = selection.scope || selection.screenId || "（未命名）";
    var changeTarget = (opts === null || opts === void 0 ? void 0 : opts.changeTarget) || "both";
    var scopes = ((_a = opts === null || opts === void 0 ? void 0 : opts.scopes) === null || _a === void 0 ? void 0 : _a.map(function (s) { return String(s || "").trim(); }).filter(Boolean)) || [];
    var scopeList = (scopes.length ? scopes : [screen])
        .map(function (s, i) { return "".concat(i + 1, ". ").concat(s); })
        .join("\n");
    var targetLabel = changeTarget === "prototype_only"
        ? "只改原型"
        : changeTarget === "prd_only"
            ? "只改 PRD"
            : "原型与 PRD 一起改";
    var outRules = [];
    if (changeTarget === "prototype_only" || changeTarget === "both") {
        outRules.push("\u5148\u5199\u4E00\u53E5\u4E2D\u6587\u8BF4\u660E\uFF0C\u518D\u6309\u670D\u52A1\u7AEF\u968F\u540E\u9644\u52A0\u7684 <artifact type=\"prototype-operations\"> \u4E8B\u52A1\u534F\u8BAE\u63D0\u4EA4\u7CBE\u786E\u64CD\u4F5C\u3002\u4E0D\u8981\u8FD4\u56DE\u6574\u9875\u6216 prototype-patch HTML\uFF0C\u4E0D\u8981\u590D\u8FF0\u672C\u8BF4\u660E\u3002");
        if ((_b = selection.blockId) === null || _b === void 0 ? void 0 : _b.trim()) {
            outRules.push("\u5C3D\u91CF\u4FDD\u7559 data-pm-block-id=".concat(selection.blockId, "\u3002"));
        }
    }
    if (changeTarget === "prd_only" || changeTarget === "both") {
        outRules.push("\u82E5\u5C5E\u5185\u5BB9\u53D8\u66F4\uFF0C\u53EF\u518D\u8F93\u51FA <artifact type=\"prd\"> \u4E14\u4EC5\u542B\u5F71\u54CD\u8303\u56F4\u5185\u7684 ## \u7AE0\u8282\uFF1B\u7EAF\u89C6\u89C9\u6539\u52A8\u4E0D\u8981 PRD\u3002");
    }
    if (changeTarget === "prototype_only") {
        outRules.push("\u4E0D\u8981\u8F93\u51FA PRD\u3002");
    }
    if (changeTarget === "prd_only") {
        outRules.push("\u4E0D\u8981\u8F93\u51FA prototype / prototype-patch\u3002");
    }
    return "[patch \u2014 prototype]\n\u53EA\u6539\u9009\u4E2D HTML \u7247\u6BB5\uFF0C\u70B9\u9009\u5916\u539F\u6837\u4FDD\u7559\u3002\u6539\u52A8\u76EE\u6807\uFF1A".concat(changeTarget, "\uFF08").concat(targetLabel, "\uFF09\n\u5F71\u54CD\u8303\u56F4\uFF1A\n").concat(scopeList, "\n\n\u3010\u5FC5\u987B\u8FD9\u6837\u505A\u3011\n").concat(outRules.map(function (r, i) { return "".concat(i + 1, ". ").concat(r); }).join("\n"), "\n\n\u5F53\u524D\u5C4F\uFF1A").concat(screen, "\n\u9009\u4E2D\uFF1A").concat(selection.tag, "\u300C").concat(selection.label, "\u300D\n\u9009\u62E9\u5668\uFF1A").concat(selection.selector, "\n").concat(selection.blockId ? "\u7EC4\u4EF6blockId\uFF1A".concat(selection.blockId, "\n") : "", "HTML\u7247\u6BB5\uFF1A\n").concat(selection.outerHTML, "\n\n\u7528\u6237\u8981\u6C42\uFF1A\n").concat(instruction.trim());
}

"use strict";
/**
 * 对话意图三路径（对齐产品流程图）：
 * 1) 涉及修改需求 → change_scope 结构化表单 → 查项目情况 → 改写并渲染到 PRD/原型
 * 2) 新需求（需求分析 / PRD / 原型）→ discovery 结构化表单 → 按所选调用对应 Skill
 * 3) 其它（非三件套产物）→ AI 直接实时对话，不发表单
 *
 * 原型 HTML 不通过通用文档上下文注入；按范围和点选修改都由服务端附加
 * 已校验的 canonical 最小源码。
 */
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
exports.isPrototypeScopeSelectionConflict = isPrototypeScopeSelectionConflict;
exports.reconcileChatIntent = reconcileChatIntent;
exports.isCommandUserMessage = isCommandUserMessage;
exports.isGeneratePrdMessage = isGeneratePrdMessage;
exports.isGenerateRequirementsMessage = isGenerateRequirementsMessage;
exports.isDocWriteWithoutProtoMessage = isDocWriteWithoutProtoMessage;
exports.isForceFullPromptMessage = isForceFullPromptMessage;
exports.stripEmbeddedPrototypePrd = stripEmbeddedPrototypePrd;
exports.historyHasDiscoveryAnswers = historyHasDiscoveryAnswers;
exports.looksLikePositionalProductEdit = looksLikePositionalProductEdit;
exports.classifyChatIntent = classifyChatIntent;
exports.shouldOfferDiscoveryForm = shouldOfferDiscoveryForm;
exports.shouldForceFirstTurnForm = shouldForceFirstTurnForm;
exports.buildDiscoveryFormMessage = buildDiscoveryFormMessage;
exports.shouldStartRequirementsInterview = shouldStartRequirementsInterview;
exports.isClarifyPipeline = isClarifyPipeline;
exports.selectDocsForChatPrompt = selectDocsForChatPrompt;
exports.formatScopeDirectoryHint = formatScopeDirectoryHint;
var prototypeOnlyContext_js_1 = require("./prototypeOnlyContext.js");
var runner_js_1 = require("./agents/runner.js");
/** Agent 已明确说明目标未获授权时，重新确认范围，不强迫它生成越界产物。 */
function isPrototypeScopeSelectionConflict(reply) {
    if (/<artifact\b/i.test(reply))
        return false;
    return /(?:不在本次授权|不在.{0,16}可修改范围|未选择的表面|未授权的(?:弹窗|页面|抽屉))/.test(reply) &&
        /(?:原型修改范围|重新.{0,8}(?:选择|勾选)|勾选)/.test(reply);
}
/** Natural-language routing follows AI; writes still require explicit scope confirmation. */
function reconcileChatIntent(ruleIntent, aiIntent) {
    return aiIntent;
}
function isCommandUserMessage(content) {
    var t = String(content || "").trim();
    // 兼容 — – − - 等多种破折号（复制粘贴易变体）
    return (/^\[form answers\s*[—–\-−]/i.test(t) ||
        /^\[next\s*[—–\-−]/i.test(t) ||
        /^\[patch\s*[—–\-−]/i.test(t) ||
        /^\[change\s*[—–\-−]/i.test(t));
}
/** 用户点了「根据需求分析生成 PRD」 */
function isGeneratePrdMessage(content) {
    return /^\s*\[next\s*[—–\-−]\s*generate_prd\]/i.test(String(content || ""));
}
/** 用户从聊天框快捷操作显式生成需求分析。 */
function isGenerateRequirementsMessage(content) {
    return /^\s*\[next\s*[—–\-−]\s*generate_requirements\]/i.test(String(content || ""));
}
/**
 * 本回合只允许写文档（需求分析/PRD），禁止落库原型。
 * 例外：discovery 选了 proto_only。
 */
function isDocWriteWithoutProtoMessage(content) {
    var message = String(content || "");
    if (isGenerateRequirementsMessage(message))
        return true;
    if (isGeneratePrdMessage(message))
        return true;
    if (/^\s*\[form answers\s*[—–\-−]\s*req_clarify\]/i.test(message))
        return true;
    if (/^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(message)) {
        var protoOnly = /(?:pipeline\s*[:=]\s*proto_only|\[value:\s*proto_only\]|只需画原型\s*[\[（(]*value:\s*proto_only)/i.test(message);
        return !protoOnly;
    }
    return false;
}
/** 带产物的指令：禁止 Hermes --resume，避免旧会话带偏任务 */
function isForceFullPromptMessage(content) {
    return isCommandUserMessage(content);
}
/**
 * 兼容旧桌面端：旧版会把完整 PRD 拼进 generate_prototype 用户消息。
 * 服务端始终以数据库当前 revision 为唯一事实源，避免同一提示词重复携带两份 PRD。
 */
function stripEmbeddedPrototypePrd(content) {
    var message = String(content || "");
    if (!/^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message)) {
        return message;
    }
    return message
        .replace(/\n【当前\s*PRD(?:（[^】]*）)?】\s*\n[\s\S]*$/i, "\n【PRD 来源】\n服务端按影响范围读取数据库当前 PRD，并且只注入一次。")
        .trim();
}
/** 历史里是否已走过 discovery 表单 */
function historyHasDiscoveryAnswers(history) {
    return history.some(function (m) {
        return m.role === "user" &&
            String(m.content || "").includes("[form answers — discovery]");
    });
}
function substantiveLen(kind, raw) {
    var t = String(raw || "").trim();
    if (!t)
        return false;
    if (kind === "prototype") {
        return ((/<(?:html|section|div|body)\b/i.test(t) && t.length > 80) || t.length > 200);
    }
    return t.length > 40;
}
/** 纯问答 / 解释，不像要改产品或开新稿 */
function looksLikeDocQuestion(message) {
    var m = String(message || "").trim();
    if (!m)
        return false;
    var ask = /[?？]\s*$/.test(m) ||
        /^(什么|怎么|如何|为什么|为啥|能否|可以吗)/.test(m) ||
        /我?(如何|怎么|怎样)(能够|才能|可以)?/.test(m);
    if (ask && !/改|修改|调整|做成|生成|画一|加一[个个]|删|去掉|去除|移除|换成/.test(m)) {
        return true;
    }
    if (/写了什么|是什么意思|解释一下|帮我看看|看一下|总结一下|有没有/.test(m) &&
        !/改成|改掉|加上|删掉|生成|画/.test(m)) {
        return true;
    }
    return false;
}
/**
 * 明确的位置调整指令。
 *
 * 这类表达经常省略「修改 / 移动」等动作词，例如：
 * 「caseID 应该在获取历史信息下方」。它已经给出了目标和目标位置，
 * 应直接进入 change_scope，而不是让 AI 再追问是否要修改。
 */
function looksLikePositionalProductEdit(message) {
    var m = String(message || "").trim();
    if (!m)
        return false;
    var position = /(?:上方|下方|前方|后方|前面|后面|之前|之后|左侧|右侧|顶部|底部)/;
    return (/(?:应该|应当|需要|需).{0,80}(?:在|放到|放在|置于|位于|移到|移动到|挪到|调整到).{0,80}(?:上方|下方|前方|后方|前面|后面|之前|之后|左侧|右侧|顶部|底部)/.test(m) ||
        (/(?:放到|放在|置于|位于|移到|移动到|挪到|调整到)/.test(m) &&
            position.test(m)));
}
function looksLikeModifyProduct(message) {
    var m = String(message || "");
    // 含软改口吻：「不需要本周合计」「有点乱」「我的意思是…」也要走 change_scope
    return (looksLikePositionalProductEdit(m) ||
        /改|修改|调整|优化|修复|换成|改成|去掉|去除|移除|撤掉|清除|删除|增加|加上|新增|补上|挪|移动|放大|缩小|按钮|弹窗|抽屉|筛选项|交互|样式|布局|文案|字段|列表页|详情页|影响范围|不需要|不要了|别要|别再|别显示|拿掉|删掉|有点乱|太乱|挤成|并排|重做|重画|重绘|重新绘制|重新生成|重新调整|我的意思是|希望改成|应该是|应该按|排期条|甘特/.test(m));
}
function looksLikeNewWork(message) {
    var m = String(message || "");
    return /帮我做|做一个|做一款|从零|新需求|新项目|完整流程|设计一[个款]|生成.?需求|生成.{0,16}(?:页面|界面|原型)|绘制.{0,8}(?:页面|界面|原型)|根据.{0,8}(?:截图|图片).{0,12}(?:生成|绘制|还原|重绘)|写.?需求分析|写.?PRD|画.?原型|只要.?分析|跳过.?分析|只需.?原型|产品设计|输出一?[个份张]?|输出.+页面|设计.+页面|做.+页面|新的页面|页面原型|直接设计/.test(m);
}
/**
 * 智能体意图识别（规则兜底版）。
 * 正式对话优先走 AI 分类（chatIntentAi）；命令消息由调用方先拦截。
 */
function classifyChatIntent(opts) {
    var msg = String(opts.message || "").trim();
    if (!msg || isCommandUserMessage(msg))
        return "other";
    var modify = looksLikeModifyProduct(msg);
    var neu = looksLikeNewWork(msg);
    // 先认改产品 / 新需求，避免短句「加上日期」被当成闲聊（≤16 字）
    if (!modify && !neu && (0, runner_js_1.isLightweightChatBrief)(msg))
        return "other";
    if (!modify && !neu && looksLikeDocQuestion(msg))
        return "other";
    if (looksLikeDocQuestion(msg) && !modify)
        return "other";
    var hasReq = substantiveLen("requirements", opts.requirements || "");
    var hasPrd = substantiveLen("prd", opts.prd || "");
    var hasProto = substantiveLen("prototype", opts.prototype || "");
    var hasSome = hasReq || hasPrd || hasProto;
    var scopeN = Number(opts.scopeTitleCount || 0);
    // 左侧已有绑定范围本身就代表这是现有产品；不能因文档摘要较短，
    // 把“去除某查询条件”误判成新需求或普通对话。
    var canModify = scopeN > 0 || hasSome;
    // 已有产物 + 改动语气 → 修改路径
    if (canModify && modify)
        return "modify";
    // 已有产物 + 「再做/新做一块」也多半是改现有产品，走修改表单
    if (canModify && neu && (hasPrd || hasProto || scopeN > 0))
        return "modify";
    // 尚无实质文档 / 明确新开 → 新需求路径
    if (!hasSome && (neu || msg.length >= 12))
        return "new_work";
    if (!hasReq && neu)
        return "new_work";
    if (neu && !modify)
        return "new_work";
    if (modify && canModify)
        return "modify";
    return "other";
}
/**
 * 新需求：走 discovery 结构化表单。
 * 「在吗」等闲聊不会进这里。
 */
function shouldOfferDiscoveryForm(opts) {
    var _a;
    var msg = String(opts.message || "").trim();
    if (!msg || isCommandUserMessage(msg))
        return false;
    var intent = (_a = opts.intent) !== null && _a !== void 0 ? _a : classifyChatIntent({
        message: msg,
        requirements: opts.requirements,
        prd: opts.prd,
        prototype: opts.prototype,
        scopeTitleCount: opts.scopeTitleCount,
    });
    if (intent !== "new_work")
        return false;
    if (opts.intent)
        return true; // Respect the AI/UI decision, not another keyword classifier.
    var reqLen = String(opts.requirements || "").trim().length;
    // 已有实质需求分析时，默认不再弹 discovery（改产品走 change_scope）
    if (reqLen > 40 && !/从零|重新生成需求分析|全新需求|新开一[个份]/.test(msg)) {
        return false;
    }
    // 已交过 discovery 且仍无需求分析：允许再出一次（上次可能只闲聊或中断）
    if (historyHasDiscoveryAnswers(opts.history) && reqLen > 40) {
        return /从零|重新生成需求分析|全新需求|新开一[个份]/.test(msg);
    }
    return true;
}
/**
 * 每个需求的首轮必须先经过结构化确认，不允许直接进入自由对话。
 * 若调用方已经判定要弹 change_scope，则由修改表单接管，不再弹 discovery。
 */
function shouldForceFirstTurnForm(opts) {
    var message = String(opts.message || "").trim();
    if (!message || isCommandUserMessage(message) || opts.changeScopeForm) {
        return false;
    }
    return !opts.history.some(function (item) { return item.role === "user"; });
}
/** 服务端下发的 discovery 表单（不调模型） */
function buildDiscoveryFormMessage() {
    return "\u597D\u7684\u3002\n\n<question-form id=\"discovery\">\n{\n  \"lang\": \"zh-CN\",\n  \"title\": \"\u5FEB\u901F\u786E\u8BA4\",\n  \"description\": \"\u5148\u9009\u62E9\u751F\u6210\u6A21\u5F0F\uFF0C\u7136\u540E\u70B9\u7EE7\u7EED\u3002\u9009\u62E9\u6F84\u6E05\u6D41\u7A0B\u65F6\uFF0CAI \u4F1A\u5148\u901A\u8FC7 grill-me Skill \u52A8\u6001\u63D0\u95EE\uFF0C\u4FE1\u606F\u5145\u5206\u540E\u751F\u6210 AI \u95EE\u9898\u6E05\u5355\uFF0C\u7531\u4F60\u51B3\u5B9A\u4F55\u65F6\u751F\u6210\u9700\u6C42\u5206\u6790\u3002\",\n  \"questions\": [\n    {\n      \"id\": \"pipeline\",\n      \"label\": \"\u751F\u6210\u6A21\u5F0F\",\n      \"type\": \"radio\",\n      \"required\": true,\n      \"default\": \"full_pipeline\",\n      \"options\": [\n        {\"label\": \"\u6F84\u6E05\u9700\u6C42 \u2192 \u9700\u6C42\u5206\u6790 \u2192 PRD \u2192 \u539F\u578B\", \"value\": \"clarify_pipeline\"},\n        {\"label\": \"\u9700\u6C42\u5206\u6790 \u2192 PRD \u2192 \u539F\u578B\", \"value\": \"full_pipeline\"},\n        {\"label\": \"\u53EA\u8981\u9700\u6C42\u5206\u6790\", \"value\": \"req_only\"},\n        {\"label\": \"\u9700\u6C42\u5206\u6790 \u2192 PRD\uFF08\u4E0D\u751F\u6210\u539F\u578B\uFF09\", \"value\": \"prd_from_brief\"},\n        {\"label\": \"\u53EA\u9700\u753B\u539F\u578B\", \"value\": \"proto_only\"}\n      ]\n    }\n  ]\n}\n</question-form>";
}
/** 仅“澄清需求”流程进入 grill-me 多轮访谈。 */
function shouldStartRequirementsInterview(message) {
    var value = String(message || "").trim();
    if (!/^\[form answers\s*[—–\-−]\s*discovery\]/i.test(value)) {
        return false;
    }
    return isClarifyPipeline(value);
}
/** 访谈完成后先停在 AI 问题清单，等待用户手动生成需求分析。 */
function isClarifyPipeline(message) {
    return /pipeline\s*[:=]\s*clarify_pipeline|\[value:\s*clarify_pipeline\]/i.test(String(message || ""));
}
/**
 * 按本轮消息决定往提示词塞哪些文档。
 * 原型 HTML 永不走通用文档注入；修改路径只使用服务端校验后的最小源码。
 */
function selectDocsForChatPrompt(message, docs) {
    var _a, _b;
    var msg = String(message || "");
    if ((0, prototypeOnlyContext_js_1.isPrototypeOnlyCreation)(msg))
        return {};
    var isPatch = msg.startsWith("[patch — prototype]");
    var isScoped = msg.startsWith("[change — scoped]") ||
        msg.startsWith("[form answers — change_scope]");
    var isDiscovery = msg.startsWith("[form answers — discovery]");
    var isNext = msg.startsWith("[next —");
    var isGeneratePrototype = /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(msg);
    var isReqClarify = msg.startsWith("[form answers — req_clarify]");
    var needsDocs = isPatch || isScoped || isDiscovery || isNext || isReqClarify;
    if (!needsDocs) {
        return {};
    }
    var out = {};
    // 根据 PRD 绘制原型时只给当前范围 PRD，不再混入需求分析，避免两份
    // 语义来源冲突；proto_only 不属于 generate_prototype，仍按 Brief 工作。
    if (!isGeneratePrototype && ((_a = docs.requirements) === null || _a === void 0 ? void 0 : _a.trim())) {
        out.requirements = docs.requirements;
    }
    if ((_b = docs.prd) === null || _b === void 0 ? void 0 : _b.trim())
        out.prd = docs.prd;
    // 点选和按范围修改的正式目标源码都由路由生成 canonical 上下文；
    // 禁止在这里回退注入整份原型。
    return out;
}
/**
 * 给智能体的「影响范围名称清单」（非全文）。
 * 服务端已优先拦截 modify → change_scope；此处作兜底说明。
 */
function formatScopeDirectoryHint(titles) {
    var list = (titles || []).map(function (t) { return String(t || "").trim(); }).filter(Boolean);
    if (!list.length)
        return "";
    return __spreadArray(__spreadArray([
        "【影响范围目录（仅名称）】",
        "若本轮未被服务端拦截且用户要改产品，可输出 <question-form id=\"change_scope\">，选项用下列名称；闲聊/问答则直接短答，不要发表单。"
    ], list.map(function (t) { return "- ".concat(t); }), true), [
        "",
    ], false).join("\n");
}

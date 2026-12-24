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
exports.PROTOTYPE_OPERATIONS_ARTIFACT = void 0;
exports.isVisualReferencePrototypeIntent = isVisualReferencePrototypeIntent;
exports.isNonLiteralVisualPrototypeLabel = isNonLiteralVisualPrototypeLabel;
exports.prototypeSourceHash = prototypeSourceHash;
exports.prototypeIntentSemanticAnchor = prototypeIntentSemanticAnchor;
exports.buildConfirmedChangeRequirements = buildConfirmedChangeRequirements;
exports.extractPrototypeIntentAssertions = extractPrototypeIntentAssertions;
exports.prototypeIntentControlKind = prototypeIntentControlKind;
exports.prototypeControlRequirementSatisfied = prototypeControlRequirementSatisfied;
exports.validatePrototypeOperationIntentCoverage = validatePrototypeOperationIntentCoverage;
exports.stripPrototypeOperationsArtifacts = stripPrototypeOperationsArtifacts;
exports.prototypeNavigationEditsFromPlan = prototypeNavigationEditsFromPlan;
exports.parsePrototypeOperationEnvelope = parsePrototypeOperationEnvelope;
exports.prototypeHtmlFromLooseOperations = prototypeHtmlFromLooseOperations;
exports.shouldUseRecoveredPrototypeOperations = shouldUseRecoveredPrototypeOperations;
exports.applyPrototypeOperations = applyPrototypeOperations;
exports.compactOperationNodeIds = compactOperationNodeIds;
exports.buildPrototypeOperationsPrompt = buildPrototypeOperationsPrompt;
var node_crypto_1 = require("node:crypto");
var prototypePatch_js_1 = require("./prototypePatch.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeSource_js_1 = require("./prototypeSource.js");
exports.PROTOTYPE_OPERATIONS_ARTIFACT = "prototype-operations";
/** 截图/参考图表达的是视觉结果，不应被当成必须出现在页面上的字面文案。 */
function isVisualReferencePrototypeIntent(value) {
    return /(?:根据|按照|参考|对照|如|以|跟随).{0,18}(?:截图|图片|参考图|原型图|图示)|(?:截图|图片|参考图|原型图|图示).{0,18}(?:修改|调整|生成|还原|设计|重绘|替换|一致|一样)/i.test(String(value || ""));
}
/** 这些名称描述结构/样式，不代表页面必须逐字展示同名文本。 */
function isNonLiteralVisualPrototypeLabel(value) {
    var label = cleanIntentLabel(value)
        .replace(/^(?:一个|一块|一处|该|这个|当前|对应的?)/, "")
        .trim();
    return /(?:截图|图片|参考图|图示|视觉|样式|布局|区块|区域|版块|模块|卡片|图表|图形|图标|背景|底色|边框|间距|色彩|颜色|容器|面板|分栏|结构|效果|部分|位置)/i.test(label);
}
function prototypeSourceHash(value) {
    return (0, node_crypto_1.createHash)("sha256").update(String(value || "")).digest("hex");
}
function cleanIntentLabel(value) {
    return String(value || "")
        .replace(/^[「『“"'\s]+|[」』”"'\s]+$/g, "")
        .replace(/^(?:将|把|需要|请|再|同时)\s*/, "")
        // “新增了店铺字段”里的“了”是完成体助词，不属于业务字段名。
        // addition 正则从“新增”之后截取，因此需要在这里统一剥离。
        .replace(/^了\s*/, "")
        .replace(/(?:这|该)?(?:两个|三个|这些)?(?:查询条件|筛选条件|字段|按钮|表格列|列|选项|模块|内容|文案)$/g, "")
        .replace(/(?:的)?(?:操作|入口)$/g, "")
        .trim();
}
/**
 * Open Design 式结果锚点：自然语言里的“卡片/区块/按钮”是组件类型，
 * 不是页面必须逐字展示的业务文案。验收时只核对稳定的业务锚点，例如
 * “BM订单缺陷率的卡片”应核对节点文字“BM订单缺陷率”，而不是要求
 * 页面出现整句任务描述。
 */
function prototypeIntentSemanticAnchor(value) {
    var label = cleanIntentLabel(value);
    var withoutPresentationSuffix = label
        // “关键词的字段展示”描述的是字段如何呈现，稳定业务锚点仍是“关键词”。
        // 文件源码和结构化操作必须使用同一套归一化，否则前者会错误要求页面
        // 逐字出现整句自然语言，而后者只校验实际字段名。
        .replace(/(?:的)?(?:字段|内容|文案|值)(?:的)?(?:展示|显示)?$/i, "")
        .trim();
    var withoutComponentType = withoutPresentationSuffix
        .replace(/(?:的(?:数据卡片|指标卡片|统计卡片|信息卡片|数据卡|指标卡|统计卡|信息卡|卡片|区块|版块|区域|模块|面板|列表|表格|图表|按钮|输入框|选择框|下拉框)|(?:数据卡片|指标卡片|统计卡片|信息卡片|数据卡|指标卡|统计卡|信息卡|卡片))$/i, "")
        .trim();
    return withoutComponentType.length >= 2 ? withoutComponentType : label;
}
function cleanRenameLabel(value) {
    return cleanIntentLabel(value)
        .replace(/^(?:(?:还是|仍然|仍旧|继续|请|麻烦|需要|希望|将|把)\s*)+/, "")
        .replace(/^(?:左侧|右侧|顶部|底部|中间)\s*/, "")
        .replace(/^(?:一级|二级)?(?:子)?(?:菜单|导航)\s*/, "")
        .replace(/(?:tab|页签)(?:标题|名称|文案)?$/i, "")
        .replace(/(?:按钮|操作)(?:标题|名称|文案)?$/i, "")
        .trim();
}
/** 把“1、… 2、…”这样的单行编号需求拆成独立语义段，避免删除项吞掉后续改名项。 */
function normalizeNumberedIntent(value) {
    return String(value || "")
        .replace(/(?:^|[\s；;])\d{1,2}\s*[、.．)]\s*/g, "\n")
        .replace(/^\s*\n/, "")
        .trim();
}
/**
 * 表单中已经由用户确认的原句只负责划分需求单元，不在这里判断增删改语义。
 * requirement_id 由原句和顺序生成，同一份表单重试时保持稳定。
 */
function buildConfirmedChangeRequirements(userIntent) {
    var raw = String(userIntent || "").replace(/\r/g, "\n").trim();
    if (!raw)
        return [];
    var numbered = normalizeNumberedIntent(raw)
        .split(/\n+/)
        .map(function (item) { return item.trim(); })
        .filter(Boolean);
    var lineItems = raw
        .split(/\n+/)
        .map(function (item) { return item.replace(/^\s*(?:[-*•]|\d{1,2}\s*[、.．)])\s*/, "").trim(); })
        .filter(Boolean);
    var items = numbered.length > 1 ? numbered : lineItems.length > 1 ? lineItems : [raw];
    return items.slice(0, 40).map(function (text, index) { return ({
        requirementId: "req-".concat((0, node_crypto_1.createHash)("sha1")
            .update("".concat(index, ":").concat(text))
            .digest("hex")
            .slice(0, 10)),
        text: text,
    }); });
}
function splitIntentLabels(value) {
    return String(value || "")
        .split(/[、，,]|(?:以及|及|和|与)/)
        .map(cleanIntentLabel)
        .filter(function (label) { return label.length >= 1 && label.length <= 40; });
}
function extractPrototypeIntentAssertions(userIntent) {
    var text = normalizeNumberedIntent(String(userIntent || "").replace(/\r/g, "\n"));
    // 公共菜单不属于所选 screen/modal 的 canonical target；它由
    // applyExplicitPrototypeNavigationLabelEdits 按 data-screen 单独事务修改。
    // 从通用内容断言中剔除，避免要求 AI 越权重画公共壳层。
    var contentText = text.replace(/(?:子菜单|菜单|导航)\s*[「『“"']?[^，。；;\n]{1,40}?[」』”"']?\s*(?:改为|改成|重命名为|替换为)\s*[「『“"']?[^，。；;\n]{1,40}?[」』”"']?(?=[，。；;\n]|$)/gi, "");
    // 转折句前半段通常是在描述当前状态，不是本轮动作：
    // “虽然新增了店铺字段，但是没有新增店铺A的值”只应验收“店铺A”。
    // 否则会把已经存在的“店铺”再次当作新增要求，造成正确产物无法回填。
    var actionableText = contentText.replace(/(?:^|[，。；;\n])\s*(?:[^，。；;\n]{0,60}?(?:虽然|尽管)[^，。；;\n]{1,120}?|(?:已经|已|之前|原来|目前|当前)[^，。；;\n]{1,120}?)(?:，\s*)?(?:但是|但|不过|只是)(?=[^，。；;\n])/g, "");
    // 位置参照物可能本身以动作词开头，例如“全部问题移到新增问题左侧”。
    // 这里的“新增问题”是既有页签名称，不是“新增 问题左侧”的动作。
    // 先保护参照名称中的动作词；移动本身由 changePlan + 节点回执验收。
    var assertionText = actionableText.replace(/((?:移到|移动到|放到|放在|调整到|挪到)\s*)?(新增|增加|添加|删除|移除|隐藏)(?=[^，。；;\n]{1,40}?(?:左侧|右侧|前面|后面|之前|之后|上方|下方))/g, function (whole, positionPrefix, actionWord) {
        return positionPrefix
            ? "".concat(positionPrefix, "__PM_POSITION_REFERENCE_").concat(/新增|增加|添加/.test(actionWord) ? "ADD" : "REMOVE", "__")
            : whole;
    });
    var assertions = [];
    var push = function (assertion) {
        var key = JSON.stringify(assertion);
        if (!assertions.some(function (existing) { return JSON.stringify(existing) === key; })) {
            assertions.push(assertion);
        }
    };
    var renameQuoted = /(?:将|把)?\s*[「『“"']([^」』”"']{1,40})[」』”"']\s*(?:改为|改成|重命名为|替换为)\s*[「『“"']([^」』”"']{1,40})[」』”"']/g;
    for (var _i = 0, _a = assertionText.matchAll(renameQuoted); _i < _a.length; _i++) {
        var match = _a[_i];
        var from = cleanRenameLabel(match[1] || "");
        var to = cleanRenameLabel(match[2] || "");
        if (from && to && from !== to)
            push({ kind: "rename", from: from, to: to });
    }
    var renamePlain = /(?:将|把)?\s*([^，。；;\n]{1,60}?)\s*(?:改为|改成|重命名为|替换为)\s*([^，。；;\n]{1,60})/g;
    for (var _b = 0, _c = assertionText.matchAll(renamePlain); _b < _c.length; _b++) {
        var match = _c[_b];
        var from = cleanRenameLabel(match[1] || "");
        var to = cleanRenameLabel(match[2] || "");
        if (from && to && from !== to)
            push({ kind: "rename", from: from, to: to });
    }
    var removal = /(?:去掉|去除|删除|移除|拿掉|隐藏|不显示)\s*([^，。；;\n]{1,80}?)(?=(?:这|该)?(?:两个|三个|这些)?(?:查询条件|筛选条件|字段|按钮|表格列|列|选项|模块|内容|文案)?(?:[，。；;\n]|$))/g;
    for (var _d = 0, _e = assertionText.matchAll(removal); _d < _e.length; _d++) {
        var match = _e[_d];
        for (var _f = 0, _g = splitIntentLabels(match[1] || ""); _f < _g.length; _f++) {
            var label = _g[_f];
            push({ kind: "remove", label: label });
        }
    }
    var addition = /(?:新增|增加|添加|加上)\s*([^，。；;\n]{1,80}?)(?=(?:这|该)?(?:两个|三个|这些)?(?:查询条件|筛选条件|字段|按钮|表格列|列|选项|模块|内容|文案)?(?:[，。；;\n]|$))/g;
    for (var _h = 0, _j = assertionText.matchAll(addition); _h < _j.length; _h++) {
        var match = _j[_h];
        for (var _k = 0, _l = splitIntentLabels(match[1] || ""); _k < _l.length; _k++) {
            var label = _l[_k];
            push({ kind: "add", label: label });
        }
    }
    return assertions.slice(0, 20);
}
function operationBeforeText(operation) {
    if (operation.op === "replace_text")
        return operation.oldText;
    if (operation.op === "replace_fragment" || operation.op === "remove_fragment") {
        return operation.beforeHtml;
    }
    if (operation.op === "insert_before" || operation.op === "insert_after") {
        return "anchorHtml" in operation ? operation.anchorHtml : "";
    }
    return "";
}
function operationAfterText(operation) {
    if (operation.op === "replace_text")
        return operation.newText;
    if (operation.op === "replace_fragment")
        return operation.afterHtml;
    if (operation.op === "insert_before" || operation.op === "insert_after") {
        return operation.html;
    }
    if (operation.op === "replace_target")
        return operation.html;
    if (operation.op === "set_text")
        return operation.text;
    if (operation.op === "set_outer_html")
        return operation.html;
    return "";
}
function visibleTextNodes(html) {
    return String(html || "")
        .split(/<[^>]+>/g)
        .map(function (text) { return text.replace(/\s+/g, " ").trim(); })
        .filter(Boolean);
}
function normalizedSemanticText(value) {
    return String(value || "").replace(/\s+/g, "").toLowerCase();
}
/** “改为下拉多选”描述的是控件结构，不是要求页面显示“下拉多选”文案。 */
function prototypeIntentControlKind(value) {
    var text = normalizedSemanticText(value || "")
        .replace(/(?:控件|组件|选择器|框)$/g, "")
        .trim();
    if (/^(?:下拉.*多选|多选.*下拉|multiselect)$/i.test(text)) {
        return "select-multiple";
    }
    if (/^(?:下拉(?:单选|选择)?|select|combobox)$/i.test(text)) {
        return "select-single";
    }
    if (/^(?:复选|勾选|checkbox)$/i.test(text))
        return "checkbox";
    if (/^(?:单选|radio)$/i.test(text))
        return "radio";
    if (/^(?:日期|日期范围|date|daterange)$/i.test(text))
        return "date-input";
    if (/^(?:开关|switch|toggle)$/i.test(text))
        return "switch";
    if (/^(?:输入|文本输入|文本|input|textarea)$/i.test(text)) {
        return "text-input";
    }
    return null;
}
function controlPattern(kind) {
    if (kind === "select-multiple") {
        return /<select\b(?=[^>]*\bmultiple\b)[^>]*>|\baria-multiselectable\s*=\s*(["'])true\1|\bclass\s*=\s*(["'])[^"']*(?:multi[-_ ]?select|multiselect|select[-_ ]?multiple)[^"']*\2/i;
    }
    if (kind === "select-single") {
        return /<select\b[^>]*>|\brole\s*=\s*(["'])(?:combobox|listbox)\1|\bclass\s*=\s*(["'])[^"']*(?:select|dropdown)[^"']*\2/i;
    }
    if (kind === "checkbox")
        return /<input\b(?=[^>]*\btype\s*=\s*(["'])checkbox\1)[^>]*>/i;
    if (kind === "radio")
        return /<input\b(?=[^>]*\btype\s*=\s*(["'])radio\1)[^>]*>/i;
    if (kind === "date-input") {
        return /<input\b(?=[^>]*\btype\s*=\s*(["'])(?:date|datetime-local)\1)[^>]*>|\bclass\s*=\s*(["'])[^"']*(?:date[-_ ]?picker|date[-_ ]?range)[^"']*\2/i;
    }
    if (kind === "switch") {
        return /\brole\s*=\s*(["'])switch\1|<input\b(?=[^>]*\btype\s*=\s*(["'])checkbox\2)(?=[^>]*\bclass\s*=\s*(["'])[^"']*(?:switch|toggle)[^"']*\3)[^>]*>/i;
    }
    return /<textarea\b[^>]*>|<input\b(?![^>]*\btype\s*=\s*(["'])(?:checkbox|radio|date|datetime-local)\1)[^>]*>/i;
}
/**
 * 只在业务字段标签附近核对控件，避免页面里其它下拉框让错误结果蒙混过关。
 * 同时兼容原生表单控件与常见的 role/class 自绘组件。
 */
function prototypeControlRequirementSatisfied(html, fieldLabel, controlDescription) {
    var kind = prototypeIntentControlKind(controlDescription);
    var label = String(fieldLabel || "").trim();
    if (!kind || !label)
        return false;
    var source = String(html || "")
        .replace(/<!--[^]*?-->/g, " ")
        .replace(/<(?:style|script)\b[^>]*>[^]*?<\/(?:style|script)\s*>/gi, " ");
    var lowerSource = source.toLowerCase();
    var lowerLabel = label.toLowerCase();
    var offset = 0;
    while (offset < lowerSource.length) {
        var index = lowerSource.indexOf(lowerLabel, offset);
        if (index < 0)
            break;
        var nearby = source.slice(Math.max(0, index - 800), index + label.length + 1600);
        if (controlPattern(kind).test(nearby))
            return true;
        offset = index + Math.max(1, lowerLabel.length);
    }
    return false;
}
/**
 * 一个 changePlan 项可以描述一组同时新增的控件，例如“日期、店铺查询条件”。
 * Agent 往往会把它们渲染为多个独立 label；验收不能反过来要求页面存在
 * 一个逐字为“日期、店铺”的节点，否则真实改动已经落到候选源码也会被误拒绝。
 */
function semanticAnchorParts(value) {
    var parts = String(value || "")
        .split(/[、，,；;|/]|(?:以及|和|与)/)
        .map(function (part) { return normalizedSemanticText(part).replace(/^[：:]+|[：:]+$/g, ""); })
        .filter(Boolean);
    return parts.length ? parts : [normalizedSemanticText(value)].filter(Boolean);
}
function normalizedSemanticNodeLabel(value) {
    return normalizedSemanticText(value).replace(/^[：:：；;，,、]+|[：:；;，,、]+$/g, "");
}
/** 业务锚点以独立节点为优先，避免 BM 被 FBM 的子串误命中。 */
function nodesContainSemanticAnchor(nodes, value) {
    var anchors = semanticAnchorParts(value);
    return (anchors.length > 0 &&
        anchors.every(function (anchor) {
            return nodes.some(function (node) { return normalizedSemanticNodeLabel(node) === anchor; });
        }));
}
function textContainsSemanticAnchor(actual, expected) {
    var text = normalizedSemanticText(actual);
    var anchors = semanticAnchorParts(expected);
    if (!anchors.length)
        return false;
    return anchors.every(function (anchor) { return textContainsSingleSemanticAnchor(text, anchor); });
}
function textContainsSingleSemanticAnchor(text, anchor) {
    var offset = 0;
    while (offset <= text.length - anchor.length) {
        var index = text.indexOf(anchor, offset);
        if (index < 0)
            return false;
        var before = index > 0 ? text[index - 1] : "";
        var after = text[index + anchor.length] || "";
        var startsLatin = /^[a-z0-9]/i.test(anchor);
        var endsLatin = /[a-z0-9]$/i.test(anchor);
        if ((!startsLatin || !/[a-z0-9]/i.test(before)) &&
            (!endsLatin || !/[a-z0-9]/i.test(after))) {
            return true;
        }
        offset = index + 1;
    }
    return false;
}
function visibleTextCoversAnchor(actual, expected) {
    var want = String(expected || "").replace(/\s+/g, " ").trim();
    if (!want)
        return true;
    var got = String(actual || "").replace(/\s+/g, " ").trim();
    if (got.includes(want))
        return true;
    var tokens = want
        .split(/[\s、,，;；:：/|]+/)
        .map(function (item) { return item.trim(); })
        .filter(function (item) { return item.length >= 2; });
    return tokens.length > 0 && tokens.every(function (token) { return got.includes(token); });
}
/**
 * 对用户明确写出的增删改逐项核对操作清单。这里只验证能够确定的字面要求；
 * 模糊视觉/布局意图仍交给后续 DOM 安全校验与用户预览确认。
 */
function validatePrototypeOperationIntentCoverage(userIntent, envelope, context) {
    var visualReferenceIntent = Boolean((context === null || context === void 0 ? void 0 : context.hasImageReference) && isVisualReferencePrototypeIntent(userIntent));
    if (envelope.version >= 2) {
        var confirmed = (context === null || context === void 0 ? void 0 : context.confirmedRequirements) || [];
        var plan = envelope.changePlan || [];
        if (!confirmed.length)
            return "结构化修改缺少用户确认的 requirement_id";
        var confirmedIds_1 = new Set(confirmed.map(function (item) { return item.requirementId; }));
        var representedIds_1 = new Set(plan.map(function (item) { return item.requirementId; }));
        var missingRequirements = confirmed.filter(function (item) { return !representedIds_1.has(item.requirementId); });
        var unknownRequirements = plan.filter(function (item) { return !confirmedIds_1.has(item.requirementId); });
        if (missingRequirements.length || unknownRequirements.length) {
            return [
                missingRequirements.length
                    ? "changePlan \u9057\u6F0F\u5DF2\u786E\u8BA4\u9700\u6C42\uFF1A".concat(missingRequirements.map(function (item) { return item.text; }).join("、"))
                    : "",
                unknownRequirements.length
                    ? "changePlan \u542B\u672A\u786E\u8BA4 requirement_id\uFF1A".concat(unknownRequirements.map(function (item) { return item.requirementId; }).join("、"))
                    : "",
            ]
                .filter(Boolean)
                .join("；");
        }
        var planById_1 = new Map(plan.map(function (item) { return [item.planItemId, item]; }));
        var badOperationLink = envelope.operations.find(function (operation) {
            return (operation.planItemIds || []).some(function (id) { return !planById_1.has(id); });
        });
        if (badOperationLink)
            return "原型操作关联了不存在的 planItemId";
        var targetByRef = new Map(((context === null || context === void 0 ? void 0 : context.targets) || []).map(function (target) { return [target.ref, target]; }));
        var linkedPlanIds = new Set(envelope.operations.flatMap(function (operation) { return operation.planItemIds || []; }));
        var appliedNavigation = (context === null || context === void 0 ? void 0 : context.appliedNavigationEdits) || [];
        var failedPlanItems = [];
        var _loop_1 = function (item) {
            if (item.action === "navigation_rename") {
                var applied = appliedNavigation.some(function (edit) { return edit.from === item.beforeText && edit.to === item.afterText; });
                if (!applied)
                    failedPlanItems.push(item.description);
                return "continue";
            }
            var target = targetByRef.get(item.targetRef);
            if (!target || !context) {
                failedPlanItems.push(item.description);
                return "continue";
            }
            if (!linkedPlanIds.has(item.planItemId)) {
                failedPlanItems.push(item.description);
                return "continue";
            }
            var afterTargetHtml = locateTarget(context.resultingHtml, target) || "";
            var afterNodes = visibleTextNodes(afterTargetHtml);
            var beforeNodes = visibleTextNodes(target.html);
            var afterContainsText = function (value) {
                return Boolean(value) && afterNodes.some(function (node) { return node.includes(value); });
            };
            var addSemanticAnchor = item.afterText
                ? prototypeIntentSemanticAnchor(item.afterText)
                : "";
            var afterContainsAddSemanticAnchor = Boolean(addSemanticAnchor) &&
                nodesContainSemanticAnchor(afterNodes, addSemanticAnchor);
            var renameControlKind = item.action === "rename"
                ? prototypeIntentControlKind(item.afterText)
                : null;
            var renameControlSatisfied = Boolean(renameControlKind &&
                item.beforeText &&
                prototypeControlRequirementSatisfied(afterTargetHtml, item.beforeText, item.afterText || ""));
            var changed = prototypeSourceHash(target.html) !==
                prototypeSourceHash(locateTarget(context.resultingHtml, target) || "");
            var linkedOperations = envelope.operations.filter(function (operation) { var _a; return (_a = operation.planItemIds) === null || _a === void 0 ? void 0 : _a.includes(item.planItemId); });
            var linkedOperationChanged = linkedOperations.some(function (operation) {
                return prototypeSourceHash(operationBeforeText(operation)) !==
                    prototypeSourceHash(operationAfterText(operation));
            });
            var receiptChanged = context.receipts
                ? context.receipts.some(function (receipt) {
                    return receipt.targetRef === item.targetRef &&
                        receipt.planItemIds.includes(item.planItemId) &&
                        receipt.beforeHash !== receipt.afterHash;
                })
                : linkedOperationChanged;
            var planReceipts = (context.receipts || []).filter(function (receipt) {
                return receipt.targetRef === item.targetRef &&
                    receipt.planItemIds.includes(item.planItemId);
            });
            // A missing target is an intentional skip, not an unmet delivery. Other
            // plan items and operations still undergo their normal final checks.
            if (planReceipts.length && planReceipts.every(function (receipt) { return receipt.nodeNotFound; }))
                return "continue";
            var linkedReceipts = planReceipts.filter(function (receipt) { return receipt.beforeHash !== receipt.afterHash; });
            var receiptContent = function (receipt, side) {
                var text = side === "before" ? receipt.beforeNodeText : receipt.afterNodeText;
                var attributes = side === "before"
                    ? receipt.beforeNodeAttributes
                    : receipt.afterNodeAttributes;
                return __spreadArray([text || ""], Object.values(attributes || {}), true).join(" ")
                    .replace(/\s+/g, " ")
                    .trim();
            };
            var receiptCoversChange = function (beforeText, afterText) {
                return linkedReceipts.some(function (receipt) {
                    var before = receiptContent(receipt, "before");
                    var after = receiptContent(receipt, "after");
                    return ((!beforeText || visibleTextCoversAnchor(before, beforeText)) &&
                        (!afterText || visibleTextCoversAnchor(after, afterText)) &&
                        (!beforeText || before !== after));
                });
            };
            var operationAlreadySatisfied = linkedOperations.some(function (operation) {
                var _a;
                if (!("nodeId" in operation))
                    return false;
                var receipt = planReceipts.find(function (candidate) {
                    return candidate.op === operation.op &&
                        candidate.nodeId === operation.nodeId &&
                        candidate.beforeHash === candidate.afterHash;
                });
                if (!receipt)
                    return false;
                if (operation.op === "set_text") {
                    return (String(receipt.beforeNodeText || "").replace(/\s+/g, " ").trim() ===
                        String(operation.text || "").replace(/\s+/g, " ").trim());
                }
                if (operation.op === "set_attributes") {
                    var attributes_1 = receipt.beforeNodeAttributes || {};
                    return Object.entries(operation.attributes).every(function (_a) {
                        var name = _a[0], value = _a[1];
                        return value == null
                            ? !(name.toLowerCase() in attributes_1)
                            : attributes_1[name.toLowerCase()] === value;
                    });
                }
                if (operation.op === "set_style") {
                    var style_1 = new Map(String(((_a = receipt.beforeNodeAttributes) === null || _a === void 0 ? void 0 : _a.style) || "")
                        .split(";")
                        .map(function (entry) { return entry.split(":"); })
                        .filter(function (entry) { return entry.length >= 2; })
                        .map(function (_a) {
                        var name = _a[0], value = _a.slice(1);
                        return [
                            String(name || "").trim().toLowerCase(),
                            value.join(":").trim(),
                        ];
                    }));
                    return Object.entries(operation.style).every(function (_a) {
                        var name = _a[0], value = _a[1];
                        return value == null
                            ? !style_1.has((0, prototypeSource_js_1.normalizePrototypeStyleName)(name))
                            : style_1.get((0, prototypeSource_js_1.normalizePrototypeStyleName)(name)) === value.trim();
                    });
                }
                // set_outer_html 成功执行且节点源码哈希未变，表示目标已经是所求源码。
                return operation.op === "set_outer_html";
            });
            var receiptAlreadyCoversFinalState = operationAlreadySatisfied &&
                planReceipts.some(function (receipt) {
                    if (receipt.beforeHash !== receipt.afterHash)
                        return false;
                    var current = receiptContent(receipt, "before");
                    var currentText = String(receipt.beforeNodeText || "")
                        .replace(/\s+/g, " ")
                        .trim();
                    var before = String(item.beforeText || "").replace(/\s+/g, " ").trim();
                    return ((!item.afterText || visibleTextCoversAnchor(current, item.afterText)) &&
                        (!before || currentText !== before));
                });
            var compatibleOperation = linkedOperations.some(function (operation) {
                if (operation.op === "replace_target")
                    return true;
                if (item.action === "remove") {
                    return (operation.op === "remove_fragment" ||
                        operation.op === "remove_node" ||
                        operation.op === "replace_fragment" ||
                        operation.op === "set_outer_html" ||
                        (operation.op === "replace_text" && !operation.newText));
                }
                if (item.action === "add") {
                    return (operation.op === "insert_before" ||
                        operation.op === "insert_after" ||
                        operation.op === "replace_fragment" ||
                        operation.op === "set_outer_html");
                }
                if (item.action === "rename") {
                    return (operation.op === "replace_text" ||
                        operation.op === "replace_fragment" ||
                        operation.op === "set_text" ||
                        operation.op === "set_attributes" ||
                        operation.op === "set_outer_html");
                }
                return true;
            });
            // Open Design 式节点验收：删除只核对实际被补丁命中的稳定节点/源码片段，
            // 不再要求整个页面里都不能出现同名文字。菜单、页签和标题经常合法重名，
            // 用整页文本做否定判断会把已经成功的局部删除误判为失败。
            var removalProvedByPatch = linkedOperations.some(function (operation) {
                var changedReceipt = linkedReceipts.find(function (receipt) {
                    return receipt.op === operation.op &&
                        (!("nodeId" in operation) || receipt.nodeId === operation.nodeId);
                });
                // v3 正式链路必须以服务端回执为准；旧 v2/单元调用没有回执时，
                // 仍允许使用操作本身的前后内容差异做兼容验收。
                if (!changedReceipt &&
                    (context.receipts !== undefined ||
                        prototypeSourceHash(operationBeforeText(operation)) ===
                            prototypeSourceHash(operationAfterText(operation)))) {
                    return false;
                }
                var expected = String(item.beforeText || "").replace(/\s+/g, " ").trim();
                if ("nodeId" in operation) {
                    if (!changedReceipt)
                        return false;
                    var before = receiptContent(changedReceipt, "before");
                    var after = receiptContent(changedReceipt, "after");
                    if (!visibleTextCoversAnchor(before, expected))
                        return false;
                    if (operation.op === "remove_node") {
                        return changedReceipt.nodeRemoved === true;
                    }
                    return !expected || !after.includes(expected);
                }
                var beforeSource = operation.op === "replace_target"
                    ? target.html
                    : operationBeforeText(operation);
                var afterSource = operation.op === "replace_target"
                    ? locateTarget(context.resultingHtml, target) || ""
                    : operationAfterText(operation);
                var beforeText = visibleTextNodes(beforeSource).join(" ");
                var afterText = visibleTextNodes(afterSource).join(" ");
                return (visibleTextCoversAnchor(beforeText, expected) &&
                    (!expected || !visibleTextCoversAnchor(afterText, expected)));
            });
            var deletionAlreadySatisfied = planReceipts.some(function (receipt) { return receipt.op === "remove_node" && receipt.nodeAlreadyAbsent === true; });
            var satisfied = item.action === "remove"
                ? deletionAlreadySatisfied || changed &&
                    receiptChanged &&
                    compatibleOperation &&
                    removalProvedByPatch
                : item.action === "add"
                    ? changed &&
                        receiptChanged &&
                        compatibleOperation &&
                        (visualReferenceIntent &&
                            isNonLiteralVisualPrototypeLabel(item.afterText || item.description) ||
                            !item.afterText ||
                            afterContainsAddSemanticAnchor ||
                            linkedReceipts.some(function (receipt) {
                                return textContainsSemanticAnchor(receiptContent(receipt, "after"), addSemanticAnchor);
                            }) ||
                            linkedOperations.some(function (operation) {
                                return nodesContainSemanticAnchor(visibleTextNodes(operationAfterText(operation)), addSemanticAnchor);
                            }))
                    : item.action === "rename"
                        ? renameControlKind
                            ? changed &&
                                receiptChanged &&
                                compatibleOperation &&
                                renameControlSatisfied
                            : (changed || receiptAlreadyCoversFinalState) &&
                                (receiptChanged || receiptAlreadyCoversFinalState) &&
                                compatibleOperation &&
                                (envelope.version === 3
                                    ? receiptAlreadyCoversFinalState ||
                                        receiptCoversChange(item.beforeText, item.afterText) ||
                                        ((!item.beforeText ||
                                            beforeNodes.some(function (node) { return node.includes(item.beforeText); })) &&
                                            (!item.afterText || afterContainsText(item.afterText)) &&
                                            (!item.beforeText ||
                                                !afterNodes.some(function (node) { return node === item.beforeText; })))
                                    : linkedOperations.some(function (operation) {
                                        return (!item.beforeText ||
                                            operationBeforeText(operation).includes(item.beforeText)) &&
                                            (!item.afterText ||
                                                operationAfterText(operation).includes(item.afterText));
                                    }))
                        : changed && receiptChanged && compatibleOperation;
            if (!satisfied)
                failedPlanItems.push(item.description);
        };
        for (var _i = 0, plan_1 = plan; _i < plan_1.length; _i++) {
            var item = plan_1[_i];
            _loop_1(item);
        }
        return failedPlanItems.length
            ? "\u7ED3\u6784\u5316 changePlan \u672A\u901A\u8FC7\u6700\u7EC8\u539F\u578B\u9A8C\u6536\uFF1A".concat(failedPlanItems.join("、"))
            : null;
    }
    var assertions = extractPrototypeIntentAssertions(userIntent).filter(function (assertion) {
        return !(visualReferenceIntent &&
            assertion.kind === "add" &&
            isNonLiteralVisualPrototypeLabel(assertion.label));
    });
    if (!assertions.length)
        return null;
    var canonicalBeforeHtml = context
        ? context.targets.map(function (target) { return target.html; }).join("\n")
        : "";
    var canonicalAfterHtml = context
        ? context.targets
            .map(function (target) { return locateTarget(context.resultingHtml, target) || ""; })
            .join("\n")
        : "";
    var canonicalBeforeNodes = visibleTextNodes(canonicalBeforeHtml);
    var canonicalAfterNodes = visibleTextNodes(canonicalAfterHtml);
    var beforeContains = function (label) {
        return canonicalBeforeNodes.some(function (node) { return node.includes(label); });
    };
    var afterContains = function (label) {
        return canonicalAfterNodes.some(function (node) { return node.includes(label); });
    };
    var afterHasExactLabel = function (label) {
        return canonicalAfterNodes.some(function (node) { return node === label; });
    };
    var missing = [];
    var _loop_2 = function (assertion) {
        var addSemanticAnchor = assertion.kind === "add"
            ? prototypeIntentSemanticAnchor(assertion.label)
            : "";
        var coveredByFinalState = context
            ? assertion.kind === "remove"
                ? beforeContains(assertion.label) && !afterContains(assertion.label)
                : assertion.kind === "add"
                    ? !nodesContainSemanticAnchor(canonicalBeforeNodes, addSemanticAnchor) &&
                        nodesContainSemanticAnchor(canonicalAfterNodes, addSemanticAnchor)
                    : prototypeIntentControlKind(assertion.to)
                        ? prototypeControlRequirementSatisfied(canonicalAfterHtml, assertion.from, assertion.to)
                        : beforeContains(assertion.from) &&
                            afterContains(assertion.to) &&
                            !afterHasExactLabel(assertion.from)
            : false;
        var coveredByOperation = envelope.operations.some(function (operation) {
            var before = operationBeforeText(operation);
            var after = operationAfterText(operation);
            if (assertion.kind === "remove") {
                return before.includes(assertion.label) && !after.includes(assertion.label);
            }
            if (assertion.kind === "add") {
                return (nodesContainSemanticAnchor(visibleTextNodes(after), addSemanticAnchor) &&
                    !nodesContainSemanticAnchor(visibleTextNodes(before), addSemanticAnchor));
            }
            return prototypeIntentControlKind(assertion.to)
                ? prototypeControlRequirementSatisfied(operationAfterText(operation), assertion.from, assertion.to)
                : before.includes(assertion.from) &&
                    after.includes(assertion.to) &&
                    !after.includes(assertion.from);
        });
        if (!coveredByFinalState && !coveredByOperation) {
            missing.push(assertion.kind === "rename"
                ? "\u201C".concat(assertion.from, "\u201D\u6539\u4E3A\u201C").concat(assertion.to, "\u201D")
                : "".concat(assertion.kind === "remove" ? "删除" : "新增", "\u201C").concat(assertion.label, "\u201D"));
        }
    };
    for (var _a = 0, assertions_1 = assertions; _a < assertions_1.length; _a++) {
        var assertion = assertions_1[_a];
        _loop_2(assertion);
    }
    return missing.length
        ? "\u7ED3\u6784\u5316\u64CD\u4F5C\u672A\u8986\u76D6\u660E\u786E\u8981\u6C42\uFF1A".concat(missing.join("、"))
        : null;
}
function artifactBodies(text) {
    var re = new RegExp("<artifact\\b[^>]*\\btype\\s*=\\s*([\"'])".concat(exports.PROTOTYPE_OPERATIONS_ARTIFACT, "\\1[^>]*>([\\s\\S]*?)<\\/artifact\\s*>"), "gi");
    var match;
    var bodies = [];
    while ((match = re.exec(String(text || "")))) {
        bodies.push(String(match[2] || "").trim());
    }
    return bodies;
}
function stripPrototypeOperationsArtifacts(text) {
    return String(text || "")
        .replace(new RegExp("<artifact\\b[^>]*\\btype\\s*=\\s*([\"'])".concat(exports.PROTOTYPE_OPERATIONS_ARTIFACT, "\\1[^>]*>[\\s\\S]*?<\\/artifact\\s*>"), "gi"), "")
        .trim();
}
function prototypeNavigationEditsFromPlan(envelope) {
    return (envelope.changePlan || [])
        .filter(function (item) {
        return item.action === "navigation_rename" &&
            Boolean(item.beforeText) &&
            Boolean(item.afterText);
    })
        .map(function (item) { return ({ from: item.beforeText, to: item.afterText }); });
}
function isPlainRecord(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function stringField(value, key, max) {
    if (max === void 0) { max = 200000; }
    var field = value[key];
    if (typeof field !== "string")
        return null;
    var text = field.trim();
    if (!text || text.length > max)
        return null;
    return text;
}
function firstStringField(value, keys, max) {
    if (max === void 0) { max = 200000; }
    for (var _i = 0, keys_1 = keys; _i < keys_1.length; _i++) {
        var key = keys_1[_i];
        var field = stringField(value, key, max);
        if (field != null)
            return field;
    }
    return null;
}
function stringArrayField(value, key, maxItems) {
    if (maxItems === void 0) { maxItems = 40; }
    var field = value[key];
    if (!Array.isArray(field) || field.length > maxItems)
        return null;
    var items = field.map(function (item) {
        return typeof item === "string" ? item.trim() : "";
    });
    if (items.some(function (item) { return !item || item.length > 120; }))
        return null;
    return __spreadArray([], new Set(items), true);
}
function stringArrayOrSingleField(value, keys) {
    for (var _i = 0, keys_2 = keys; _i < keys_2.length; _i++) {
        var key = keys_2[_i];
        if (!(key in value))
            continue;
        if (typeof value[key] === "string") {
            var item = String(value[key] || "").trim();
            return item && item.length <= 120 ? [item] : null;
        }
        return stringArrayField(value, key);
    }
    return undefined;
}
function normalizeOperationName(value) {
    var compact = value
        .trim()
        .replace(/([a-z])([A-Z])/g, "$1_$2")
        .replace(/[-\s]+/g, "_")
        .toLowerCase();
    var aliases = {
        delete: "remove_fragment",
        delete_fragment: "remove_fragment",
        remove: "remove_fragment",
        insertbefore: "insert_before",
        insertafter: "insert_after",
        replace_node: "replace_fragment",
        replace_html: "replace_fragment",
        replace_surface: "replace_target",
        set_css: "set_style",
        set_styles: "set_style",
        update_style: "set_style",
        modify_style: "set_style",
    };
    return aliases[compact] || compact;
}
function parseStyleOperationField(raw) {
    var _a, _b, _c;
    var field = (_c = (_b = (_a = raw.style) !== null && _a !== void 0 ? _a : raw.styles) !== null && _b !== void 0 ? _b : raw.css) !== null && _c !== void 0 ? _c : raw.properties;
    if (isPlainRecord(field)) {
        if (Object.keys(field).length > 80)
            return null;
        if (Object.values(field).some(function (value) { return value !== null && typeof value !== "string"; })) {
            return null;
        }
        return field;
    }
    if (typeof field !== "string" || !field.trim() || field.length > 20000) {
        return null;
    }
    var style = {};
    for (var _i = 0, _d = field.split(";"); _i < _d.length; _i++) {
        var declaration = _d[_i];
        var item = declaration.trim();
        if (!item)
            continue;
        var separator = item.indexOf(":");
        if (separator <= 0)
            return null;
        var property = item.slice(0, separator).trim().toLowerCase();
        var value = item.slice(separator + 1).trim();
        if (!value ||
            value.length > 10000 ||
            !/^(?:--[a-z0-9_-]+|-?[a-z][a-z0-9-]*)$/i.test(property)) {
            return null;
        }
        style[property] = value;
    }
    return Object.keys(style).length && Object.keys(style).length <= 80
        ? style
        : null;
}
function parseOperation(raw) {
    if (!isPlainRecord(raw))
        return null;
    var rawOp = firstStringField(raw, ["op", "operation", "type"], 40);
    var op = rawOp ? normalizeOperationName(rawOp) : null;
    var targetRef = firstStringField(raw, ["targetRef", "target", "ref"], 160);
    var expectedTargetHash = firstStringField(raw, ["expectedTargetHash", "targetHash", "sourceHash"], 128);
    var planItemIds = stringArrayOrSingleField(raw, [
        "planItemIds",
        "planItems",
        "planItemId",
    ]);
    if (!op || !targetRef || !expectedTargetHash)
        return null;
    if (planItemIds === null)
        return null;
    if (!/^[a-f0-9]{64}$/i.test(expectedTargetHash))
        return null;
    if (op === "set_text" ||
        op === "set_attributes" ||
        op === "set_style" ||
        op === "set_outer_html" ||
        op === "remove_node") {
        var nodeId = firstStringField(raw, ["nodeId", "node_id"], 180);
        if (!nodeId)
            return null;
        if (op === "set_text") {
            if (typeof raw.text !== "string" || raw.text.length > 100000)
                return null;
            return { op: op, targetRef: targetRef, expectedTargetHash: expectedTargetHash, planItemIds: planItemIds, nodeId: nodeId, text: raw.text };
        }
        if (op === "set_attributes" || op === "set_style") {
            var field = op === "set_attributes"
                ? raw.attributes
                : parseStyleOperationField(raw);
            if (!isPlainRecord(field) || Object.keys(field).length > 80)
                return null;
            if (Object.values(field).some(function (value) { return value !== null && typeof value !== "string"; }))
                return null;
            return __assign({ op: op, targetRef: targetRef, expectedTargetHash: expectedTargetHash, planItemIds: planItemIds, nodeId: nodeId }, (op === "set_attributes"
                ? { attributes: field }
                : { style: field }));
        }
        if (op === "set_outer_html") {
            var html = firstStringField(raw, ["html", "outerHtml", "content"]);
            if (!html)
                return null;
            return { op: op, targetRef: targetRef, expectedTargetHash: expectedTargetHash, planItemIds: planItemIds, nodeId: nodeId, html: html };
        }
        return { op: op, targetRef: targetRef, expectedTargetHash: expectedTargetHash, planItemIds: planItemIds, nodeId: nodeId };
    }
    if (op === "replace_text") {
        var oldText = firstStringField(raw, ["oldText", "beforeText", "from"], 10000);
        var newText = ["newText", "afterText", "to"].find(function (key) { return typeof raw[key] === "string"; });
        var newTextValue = newText ? String(raw[newText]) : null;
        if (!oldText || newTextValue == null || newTextValue.length > 10000)
            return null;
        // 模型偶尔会用 replace_text + 空字符串表达“删除这个完整节点”。
        // 将它归一为严格的精确片段删除，仍由唯一命中和目标 Hash 保护。
        if (/[<>]/.test(oldText) && newTextValue === "") {
            return {
                op: "remove_fragment",
                targetRef: targetRef,
                expectedTargetHash: expectedTargetHash,
                planItemIds: planItemIds,
                beforeHtml: oldText,
            };
        }
        return {
            op: op,
            targetRef: targetRef,
            expectedTargetHash: expectedTargetHash,
            planItemIds: planItemIds,
            oldText: oldText,
            newText: newTextValue,
        };
    }
    if (op === "replace_fragment") {
        var beforeHtml = firstStringField(raw, ["beforeHtml", "oldHtml", "before"]);
        var afterHtml = firstStringField(raw, [
            "afterHtml",
            "newHtml",
            "html",
            "content",
        ]);
        if (!beforeHtml || !afterHtml)
            return null;
        return {
            op: op,
            targetRef: targetRef,
            expectedTargetHash: expectedTargetHash,
            planItemIds: planItemIds,
            beforeHtml: beforeHtml,
            afterHtml: afterHtml,
        };
    }
    if (op === "remove_fragment") {
        var beforeHtml = firstStringField(raw, ["beforeHtml", "oldHtml", "html", "fragment"]);
        if (!beforeHtml)
            return null;
        return { op: op, targetRef: targetRef, expectedTargetHash: expectedTargetHash, planItemIds: planItemIds, beforeHtml: beforeHtml };
    }
    if (op === "insert_before" || op === "insert_after") {
        var nodeId = firstStringField(raw, ["nodeId", "node_id"], 180);
        if (nodeId) {
            var html_1 = firstStringField(raw, ["html", "newHtml", "insertHtml", "content", "fragment"]);
            if (!html_1)
                return null;
            return { op: op, targetRef: targetRef, expectedTargetHash: expectedTargetHash, planItemIds: planItemIds, nodeId: nodeId, html: html_1 };
        }
        var anchorHtml = firstStringField(raw, ["anchorHtml", "anchor", "referenceHtml"]);
        var html = firstStringField(raw, ["html", "newHtml", "insertHtml", "content", "fragment"]);
        if (!anchorHtml || !html)
            return null;
        return {
            op: op,
            targetRef: targetRef,
            expectedTargetHash: expectedTargetHash,
            planItemIds: planItemIds,
            anchorHtml: anchorHtml,
            html: html,
        };
    }
    if (op === "replace_target") {
        var html = firstStringField(raw, ["html", "newHtml", "afterHtml", "content"]);
        if (!html)
            return null;
        return { op: op, targetRef: targetRef, expectedTargetHash: expectedTargetHash, planItemIds: planItemIds, html: html };
    }
    return null;
}
function parseChangePlanItem(raw) {
    if (!isPlainRecord(raw))
        return null;
    var planItemId = firstStringField(raw, ["planItemId", "id"], 120);
    var requirementId = firstStringField(raw, ["requirementId", "requirement_id"], 120);
    var rawAction = firstStringField(raw, ["action", "intent", "type"], 40);
    var actionAliases = {
        remove: "remove",
        delete: "remove",
        delete_element: "remove",
        add: "add",
        insert: "add",
        create: "add",
        rename: "rename",
        replace_text: "rename",
        update: "update",
        modify: "update",
        change: "update",
        navigation_rename: "navigation_rename",
        nav_rename: "navigation_rename",
        menu_rename: "navigation_rename",
    };
    var normalizedAction = String(rawAction || "")
        .replace(/([a-z])([A-Z])/g, "$1_$2")
        .replace(/[-\s]+/g, "_")
        .toLowerCase();
    var action = actionAliases[normalizedAction];
    var targetRef = firstStringField(raw, ["targetRef", "target", "ref"], 160);
    if (!planItemId ||
        !requirementId ||
        !targetRef ||
        !action ||
        !["remove", "add", "rename", "update", "navigation_rename"].includes(action)) {
        return null;
    }
    var beforeText = typeof raw.beforeText === "string" ? raw.beforeText.trim() : undefined;
    var afterText = typeof raw.afterText === "string" ? raw.afterText.trim() : undefined;
    if (((beforeText === null || beforeText === void 0 ? void 0 : beforeText.length) || 0) > 10000 || ((afterText === null || afterText === void 0 ? void 0 : afterText.length) || 0) > 10000) {
        return null;
    }
    if ((action === "rename" || action === "navigation_rename") &&
        (!beforeText || !afterText || beforeText === afterText)) {
        return null;
    }
    var description = firstStringField(raw, ["description", "summary", "instruction"], 500) ||
        [beforeText, afterText].filter(Boolean).join(" → ") ||
        "".concat(action, " ").concat(targetRef);
    return {
        planItemId: planItemId,
        requirementId: requirementId,
        action: action,
        targetRef: targetRef,
        description: description,
        beforeText: beforeText,
        afterText: afterText,
    };
}
function parsePrototypeOperationEnvelope(assistantText) {
    var bodies = artifactBodies(assistantText);
    if (!bodies.length)
        return null;
    // 终端重绘、自动纠错和状态库恢复都可能留下重复 artifact。完全相同的
    // 正式产物只执行一次；若存在两份不同的合法事务则拒绝猜测，避免把模型
    // 的草稿和最终稿同时/随机写入正式源码。
    var lastError = null;
    var valid = [];
    for (var index = bodies.length - 1; index >= 0; index -= 1) {
        var parsed = parsePrototypeOperationBody(bodies[index]);
        if (parsed.ok) {
            valid.push({ envelope: parsed.envelope, canonical: JSON.stringify(parsed.envelope) });
        }
        else {
            lastError || (lastError = parsed);
        }
    }
    if (valid.length) {
        var unique = new Map(valid.map(function (item) { return [item.canonical, item.envelope]; }));
        if (unique.size > 1) {
            return {
                ok: false,
                reason: "AI 返回了多份内容不同的 prototype-operations，无法确定唯一正式源码修改",
            };
        }
        return { ok: true, envelope: valid[0].envelope };
    }
    return lastError;
}
/** Qwen sometimes returns a full page as invented operations without version. Recover that HTML. */
function prototypeHtmlFromLooseOperations(assistantText) {
    var _a, _b;
    var recovered = "";
    var scope = "";
    for (var _i = 0, _c = artifactBodies(assistantText); _i < _c.length; _i++) {
        var body = _c[_i];
        var raw = void 0;
        try {
            raw = JSON.parse(body);
        }
        catch (_d) {
            continue;
        }
        if (!isPlainRecord(raw) || raw.version === 1 || raw.version === 2 || raw.version === 3)
            continue;
        var operations = Array.isArray(raw.operations) ? raw.operations : [];
        for (var _e = 0, operations_1 = operations; _e < operations_1.length; _e++) {
            var item = operations_1[_e];
            if (!isPlainRecord(item))
                continue;
            var html = [item.value, item.content, item.html, item.innerHTML]
                .find(function (value) { return typeof value === "string" && value.includes("<") && value.length >= 200; });
            if (typeof html !== "string" || html.length <= recovered.length)
                continue;
            recovered = html;
            var selector = String(item.selector || item.target || "");
            scope = ((_a = selector.match(/data-scope\s*=\s*['"]([^'"]+)['"]/i)) === null || _a === void 0 ? void 0 : _a[1])
                || ((_b = html.match(/data-scope\s*=\s*['"]([^'"]+)['"]/i)) === null || _b === void 0 ? void 0 : _b[1])
                || scope;
        }
    }
    if (!recovered)
        return null;
    if (/<!doctype|<html\b|<section\b/i.test(recovered))
        return recovered;
    var scopeAttr = scope ? " data-scope=\"".concat(scope.replace(/"/g, ""), "\"") : "";
    return "<section class=\"screen\"".concat(scopeAttr, ">\n").concat(recovered, "\n</section>");
}
function parsePrototypeOperationBody(body) {
    if (body.length < 160 &&
        /^\{[\s\S]*(?:\.{3}|…)[\s\S]*(?:json|完整|省略|占位)[\s\S]*(?:\.{3}|…)[\s\S]*\}$/i.test(body)) {
        return {
            ok: false,
            reason: "prototype-operations 使用了 JSON 占位符，未返回完整操作对象",
        };
    }
    var raw;
    try {
        raw = JSON.parse(body);
    }
    catch (_a) {
        return { ok: false, reason: "prototype-operations 不是合法 JSON" };
    }
    if (!isPlainRecord(raw) ||
        (raw.version !== 1 && raw.version !== 2 && raw.version !== 3)) {
        return { ok: false, reason: "prototype-operations 版本无效" };
    }
    var baseRevision = Number(raw.baseRevision);
    if (!Number.isInteger(baseRevision) || baseRevision < 0) {
        return { ok: false, reason: "prototype-operations 缺少合法 baseRevision" };
    }
    if (!Array.isArray(raw.operations) ||
        (raw.version === 1 && raw.operations.length === 0)) {
        return { ok: false, reason: "prototype-operations 没有修改操作" };
    }
    // Repeated table rows can require many valid node edits. Validate every operation
    // below instead of rejecting the whole transaction by an arbitrary count.
    var operations = raw.operations.map(parseOperation);
    var invalidOperationIndex = operations.findIndex(function (operation) { return !operation; });
    if (invalidOperationIndex >= 0) {
        return {
            ok: false,
            reason: "prototype-operations \u7B2C ".concat(invalidOperationIndex + 1, " \u4E2A\u64CD\u4F5C\u5B57\u6BB5\u4E0D\u5B8C\u6574\u6216 op \u4E0D\u53D7\u652F\u6301"),
        };
    }
    var changePlan;
    if (raw.version === 2 || raw.version === 3) {
        if (!Array.isArray(raw.changePlan) || !raw.changePlan.length || raw.changePlan.length > 80) {
            return { ok: false, reason: "prototype-operations v".concat(raw.version, " \u672A\u63D0\u4F9B\u53EF\u6267\u884C\u7684\u4FEE\u6539\u8BA1\u5212\uFF08changePlan \u4E3A\u7A7A\u6216\u65E0\u6548\uFF09\uFF1B\u8BF7\u6839\u636E\u672C\u8F6E\u786E\u8BA4\u8981\u6C42\u548C\u6388\u6743\u6E90\u7801\u751F\u6210\u8BA1\u5212\u53CA\u5BF9\u5E94\u64CD\u4F5C\uFF0C\u4E0D\u8981\u63D0\u4EA4\u7A7A\u4E8B\u52A1") };
        }
        var parsedPlan = raw.changePlan.map(parseChangePlanItem);
        var invalidPlanIndex = parsedPlan.findIndex(function (item) { return !item; });
        if (invalidPlanIndex >= 0) {
            return {
                ok: false,
                reason: "changePlan \u7B2C ".concat(invalidPlanIndex + 1, " \u9879\u5B57\u6BB5\u4E0D\u5B8C\u6574\u6216 action \u4E0D\u53D7\u652F\u6301"),
            };
        }
        changePlan = parsedPlan.map(function (item) {
            var linkedOperations = operations.filter(function (operation) { var _a; return (_a = operation.planItemIds) === null || _a === void 0 ? void 0 : _a.includes(item.planItemId); });
            // 布局调整有时会被模型描述为“从双栏改为单栏”的 rename，实际提交的
            // 是 set_style。统一归一为 update，避免把 CSS 变更误当成可见文案改名。
            if (item.action === "rename" &&
                linkedOperations.length > 0 &&
                linkedOperations.every(function (operation) { return operation.op === "set_style"; })) {
                return __assign(__assign({}, item), { action: "update" });
            }
            if (item.action !== "remove" || item.beforeText)
                return item;
            var candidates = linkedOperations
                .flatMap(function (operation) { return visibleTextNodes(operationBeforeText(operation)); })
                .map(function (text) { return text.trim(); })
                .filter(Boolean);
            // 删除计划的 beforeText 只是验收锚点。模型已经逐字给出 beforeHtml 时，
            // 从该正式片段提取可见文本比要求它再重复填写一次更可靠。
            var inferredBeforeText = candidates.find(function (text) { return item.description.includes(text); }) ||
                candidates[0];
            if (inferredBeforeText)
                return __assign(__assign({}, item), { beforeText: inferredBeforeText });
            // v3 remove_node 只携带稳定 nodeId，不重复传整段源码。此时从计划说明
            // 恢复业务锚点，最终仍必须由节点删除回执证明删掉的是对应内容。
            var describedRemoval = extractPrototypeIntentAssertions(item.description).find(function (assertion) { return assertion.kind === "remove"; });
            var describedAnchor = (describedRemoval === null || describedRemoval === void 0 ? void 0 : describedRemoval.kind) === "remove"
                ? prototypeIntentSemanticAnchor(describedRemoval.label).replace(/(?:的)?(?:区块|版块|区域|模块|面板)$/i, "")
                : "";
            return describedAnchor ? __assign(__assign({}, item), { beforeText: describedAnchor }) : item;
        });
        var missingRemoveAnchorIndex = changePlan.findIndex(function (item) { return item.action === "remove" && !item.beforeText; });
        if (missingRemoveAnchorIndex >= 0) {
            return {
                ok: false,
                reason: "changePlan \u7B2C ".concat(missingRemoveAnchorIndex + 1, " \u9879\u5220\u9664\u8BA1\u5212\u7F3A\u5C11\u53EF\u9A8C\u6536\u7684\u6B63\u5F0F\u7247\u6BB5"),
            };
        }
        var planIds = changePlan.map(function (item) { return item.planItemId; });
        if (new Set(planIds).size !== planIds.length) {
            return { ok: false, reason: "changePlan 的 planItemId 重复" };
        }
        if (operations.some(function (operation) { var _a; return !((_a = operation.planItemIds) === null || _a === void 0 ? void 0 : _a.length); })) {
            return { ok: false, reason: "v2 中每个原型操作都必须关联 planItemIds" };
        }
    }
    return {
        ok: true,
        envelope: {
            version: raw.version,
            baseRevision: baseRevision,
            changePlan: changePlan,
            operations: operations,
        },
    };
}
/**
 * Hermes TUI 的 stdout 可能只有占位 artifact，而 state.db 中是完整最终消息。
 * 是否采用恢复值只看双方能否通过同一结构化解析器，禁止再按占位文案猜测。
 */
function shouldUseRecoveredPrototypeOperations(streamedText, recoveredText, authoritative) {
    if (authoritative === void 0) { authoritative = false; }
    var streamed = parsePrototypeOperationEnvelope(streamedText);
    var recovered = parsePrototypeOperationEnvelope(recoveredText);
    return Boolean((recovered === null || recovered === void 0 ? void 0 : recovered.ok) && (authoritative || !(streamed === null || streamed === void 0 ? void 0 : streamed.ok)));
}
function unsafeHtmlFragment(value) {
    var html = String(value || "");
    return (/<!doctype|<html\b|<head\b|<body\b|<script\b|<style\b|<link\b/i.test(html) ||
        /<artifact\b/i.test(html));
}
function occurrenceCount(haystack, needle) {
    if (!needle)
        return 0;
    var count = 0;
    var at = 0;
    while ((at = haystack.indexOf(needle, at)) >= 0) {
        count += 1;
        at += Math.max(1, needle.length);
    }
    return count;
}
function rootOpenTag(html) {
    var match = String(html || "").trim().match(/^<([a-z][\w:-]*)\b[^>]*>/i);
    return (match === null || match === void 0 ? void 0 : match[0]) || "";
}
function rootTag(html) {
    var _a, _b;
    return ((_b = (_a = rootOpenTag(html).match(/^<([a-z][\w:-]*)/i)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.toLowerCase()) || "";
}
function attr(openTag, name) {
    var escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var match = openTag.match(
    // 属性名前必须是空白，不能用 \b：`id` 的 \b 会误命中
    // `data-pm-block-id` 的末尾，导致稳定身份被错误继承/误判。
    new RegExp("(?:^|\\s)".concat(escaped, "\\s*=\\s*([\"'])([\\s\\S]*?)\\1"), "i"));
    return match ? String(match[2] || "") : null;
}
var STABLE_ROOT_ATTRIBUTES = [
    "id",
    "data-scope",
    "data-scope-id",
    "data-pm-platform",
    "data-pm-id",
    "data-pm-block-id",
    "data-pm-mark-id",
];
function withRootAttribute(html, name, value) {
    var open = rootOpenTag(html);
    if (!open)
        return html;
    var escaped = value.replace(/"/g, "&quot;");
    var nextOpen = open.replace(/\s*\/?>$/, function (end) { return " ".concat(name, "=\"").concat(escaped, "\"").concat(end); });
    return String(html || "").replace(open, nextOpen);
}
/**
 * Open Design 式根节点处理：节点身份只由稳定属性承担，class/style 是允许
 * 修改的表现数据。模型漏写稳定属性时从正式源码自动继承；显式改成其它值
 * 仍视为越权。局部节点允许换标签，完整 surface 替换则保持根标签，避免
 * 破坏 screen/modal 发现协议。
 */
function prepareReplacementRoot(before, after, opts) {
    var beforeOpen = rootOpenTag(before);
    var afterOpen = rootOpenTag(after);
    if (!beforeOpen || !afterOpen) {
        return { ok: false, reason: "替换内容必须包含一个可识别的根节点" };
    }
    if (opts.requireSameTag && rootTag(before) !== rootTag(after)) {
        return { ok: false, reason: "完整目标替换必须保留正式表面的根标签" };
    }
    var normalized = after;
    for (var _i = 0, STABLE_ROOT_ATTRIBUTES_1 = STABLE_ROOT_ATTRIBUTES; _i < STABLE_ROOT_ATTRIBUTES_1.length; _i++) {
        var name_1 = STABLE_ROOT_ATTRIBUTES_1[_i];
        var expected = attr(beforeOpen, name_1);
        if (expected == null)
            continue;
        var actual = attr(rootOpenTag(normalized), name_1);
        if (["data-scope", "data-scope-id"].includes(name_1)) {
            if (actual !== expected)
                normalized = normalized.replace(rootOpenTag(normalized), rootOpenTag(normalized).replace(new RegExp("\\s" + name_1 + "\\s*=\\s*([\"\'])[\\s\\S]*?\\1", "i"), ""));
            if (attr(rootOpenTag(normalized), name_1) == null)
                normalized = withRootAttribute(normalized, name_1, expected);
            continue;
        }
        if (actual != null && actual !== expected) {
            return { ok: false, reason: "\u66FF\u6362\u5185\u5BB9\u4FEE\u6539\u4E86\u7A33\u5B9A\u5C5E\u6027 ".concat(name_1) };
        }
        if (actual == null)
            normalized = withRootAttribute(normalized, name_1, expected);
    }
    return { ok: true, html: normalized };
}
function locateSourceFragment(source, requested) {
    if (occurrenceCount(source, requested) === 1)
        return requested;
    var stable = (0, prototypePatch_js_1.findFragmentByStableKey)(source, requested);
    if (!stable || occurrenceCount(source, stable) !== 1)
        return null;
    return stable;
}
function replaceVisibleTextOnce(html, oldText, newText) {
    if (/[<>]/.test(oldText)) {
        return { ok: false, reason: "replace_text 的 oldText 不能包含 HTML 标签" };
    }
    var segments = String(html || "").split(/(<[^>]+>)/g);
    var matches = [];
    for (var index_1 = 0; index_1 < segments.length; index_1 += 2) {
        if (occurrenceCount(segments[index_1] || "", oldText) > 0)
            matches.push(index_1);
    }
    var total = matches.reduce(function (sum, index) { return sum + occurrenceCount(segments[index] || "", oldText); }, 0);
    if (total !== 1) {
        return {
            ok: false,
            reason: "\u6587\u5B57\u300C".concat(oldText.slice(0, 40), "\u300D\u5728\u76EE\u6807\u5185\u547D\u4E2D ").concat(total, " \u6B21\uFF0C\u4E0D\u80FD\u552F\u4E00\u4FEE\u6539"),
        };
    }
    var index = matches[0];
    var safeText = newText
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
    segments[index] = String(segments[index] || "").replace(oldText, safeText);
    return { ok: true, html: segments.join("") };
}
function locateTarget(fullHtml, target) {
    if (target.kind === "surface" && target.id) {
        var matches = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(fullHtml).filter(function (surface) { return surface.id === target.id; });
        if (matches.length === 1)
            return matches[0].html;
        return null;
    }
    var canonical = (0, prototypePatch_js_1.stripEphemeralPickerClasses)(target.html);
    return ((0, prototypePatch_js_1.findFragmentByStableKey)(fullHtml, canonical) ||
        (occurrenceCount(fullHtml, canonical) === 1 ? canonical : null));
}
function applyInsideTarget(targetHtml, operation, allowReplaceTarget) {
    if ("nodeId" in operation) {
        // 同一 target 的所有操作完成后再统一重打路径 ID；否则第一个结构操作
        // 会让后续操作仍持有旧 nodeId，造成偶发“第 2 项找不到节点”。
        var applied = (0, prototypeSource_js_1.applyPrototypeNodeOperations)(targetHtml, [operation], {
            normalizeBefore: false,
            restampAfter: false,
        });
        return applied.ok
            ? { ok: true, html: applied.html }
            : { ok: false, reason: applied.reason };
    }
    if (operation.op === "replace_text") {
        return replaceVisibleTextOnce(targetHtml, operation.oldText, operation.newText);
    }
    if (operation.op === "replace_fragment") {
        if (unsafeHtmlFragment(operation.afterHtml)) {
            return { ok: false, reason: "局部替换不能包含页面壳、style 或 script" };
        }
        var locatedBefore = locateSourceFragment(targetHtml, operation.beforeHtml);
        if (!locatedBefore) {
            return { ok: false, reason: "beforeHtml 在授权目标内不能唯一命中" };
        }
        if (!allowReplaceTarget &&
            (0, prototypePatch_js_1.compactHtml)(locatedBefore) === (0, prototypePatch_js_1.compactHtml)(targetHtml)) {
            return {
                ok: false,
                reason: "本轮未授权整体替换该页面/组件，不能用 replace_fragment 绕过",
            };
        }
        var prepared_1 = rootOpenTag(locatedBefore)
            ? prepareReplacementRoot(locatedBefore, operation.afterHtml, {
                requireSameTag: false,
            })
            : { ok: true, html: operation.afterHtml };
        if (!prepared_1.ok)
            return prepared_1;
        return {
            ok: true,
            html: targetHtml.replace(locatedBefore, prepared_1.html),
        };
    }
    if (operation.op === "remove_fragment") {
        if ((0, prototypePatch_js_1.compactHtml)(operation.beforeHtml) === (0, prototypePatch_js_1.compactHtml)(targetHtml)) {
            return { ok: false, reason: "不能通过 remove_fragment 删除整个授权目标" };
        }
        var locatedBefore = locateSourceFragment(targetHtml, operation.beforeHtml);
        if (!locatedBefore) {
            return { ok: false, reason: "待删除片段在授权目标内不能唯一命中" };
        }
        return { ok: true, html: targetHtml.replace(locatedBefore, "") };
    }
    if (operation.op === "insert_before" || operation.op === "insert_after") {
        if (unsafeHtmlFragment(operation.html)) {
            return { ok: false, reason: "插入片段不能包含页面壳、style 或 script" };
        }
        var locatedAnchor = locateSourceFragment(targetHtml, operation.anchorHtml);
        if (!locatedAnchor) {
            return { ok: false, reason: "插入锚点在授权目标内不能唯一命中" };
        }
        var replacement = operation.op === "insert_before"
            ? "".concat(operation.html).concat(locatedAnchor)
            : "".concat(locatedAnchor).concat(operation.html);
        return { ok: true, html: targetHtml.replace(locatedAnchor, replacement) };
    }
    if (!allowReplaceTarget) {
        return { ok: false, reason: "本轮未授权整体替换该页面/组件" };
    }
    if (unsafeHtmlFragment(operation.html)) {
        return { ok: false, reason: "整体目标替换不能包含 html/head/body/style/script" };
    }
    var prepared = prepareReplacementRoot(targetHtml, operation.html, {
        requireSameTag: false,
    });
    if (!prepared.ok)
        return prepared;
    return { ok: true, html: prepared.html };
}
function applyPrototypeOperations(input) {
    var _a;
    var original = String(input.currentHtml || "");
    if (!original.trim())
        return { ok: false, html: original, reason: "当前正式原型为空" };
    if (input.envelope.baseRevision !== input.expectedBaseRevision) {
        return {
            ok: false,
            html: original,
            reason: "\u4FEE\u6539\u57FA\u4E8E revision ".concat(input.envelope.baseRevision, "\uFF0C\u5F53\u524D\u4EFB\u52A1\u57FA\u7EBF\u4E3A ").concat(input.expectedBaseRevision),
        };
    }
    var targets = new Map(input.targets.map(function (target) { return [target.ref, target]; }));
    var grouped = new Map();
    for (var _i = 0, _b = input.envelope.operations; _i < _b.length; _i++) {
        var operation = _b[_i];
        if (!targets.has(operation.targetRef)) {
            return {
                ok: false,
                html: original,
                reason: "\u64CD\u4F5C\u5F15\u7528\u4E86\u672A\u6388\u6743\u76EE\u6807 ".concat(operation.targetRef),
            };
        }
        var list = grouped.get(operation.targetRef) || [];
        list.push(operation);
        grouped.set(operation.targetRef, list);
    }
    var next = original;
    var receipts = [];
    var receiptIndex = 0;
    var _loop_3 = function (targetRef, operations) {
        var target = targets.get(targetRef);
        var located = locateTarget(next, target);
        if (!located) {
            return { value: { ok: false, html: original, reason: "\u6B63\u5F0F\u539F\u578B\u4E2D\u627E\u4E0D\u5230\u552F\u4E00\u76EE\u6807 ".concat(targetRef) } };
        }
        var initialHash = prototypeSourceHash(located);
        if (operations.some(function (operation) { return operation.expectedTargetHash !== initialHash; })) {
            return { value: {
                    ok: false,
                    html: original,
                    reason: "\u76EE\u6807 ".concat(targetRef, " \u5DF2\u5728\u751F\u6210\u671F\u95F4\u53D8\u5316\uFF0C\u5DF2\u963B\u6B62\u65E7\u4FEE\u6539\u8986\u76D6"),
                } };
        }
        var edited = located;
        for (var _e = 0, operations_2 = operations; _e < operations_2.length; _e++) {
            var operation = operations_2[_e];
            if (target.styleOnly) {
                var nodeId = "nodeId" in operation ? operation.nodeId : "";
                if (operation.op !== "set_style" || !nodeId) {
                    return { value: { ok: false, html: original, reason: "这轮只调整样式和位置，不能删除或重写其它内容" } };
                }
                if (((_a = target.allowedNodeIds) === null || _a === void 0 ? void 0 : _a.length) && !target.allowedNodeIds.includes(nodeId)) {
                    return { value: { ok: false, html: original, reason: "这轮只调整点名位置的样式，不能改其它内容" } };
                }
                var style = operation.style;
                var hidesContent = Object.entries(style).some(function (_a) {
                    var name = _a[0], value = _a[1];
                    var key = name.toLowerCase();
                    var normalized = String(value !== null && value !== void 0 ? value : "").replace(/\s+/g, "").toLowerCase();
                    return (key === "display" && normalized === "none")
                        || (key === "visibility" && normalized === "hidden")
                        || (key === "opacity" && (normalized === "0" || normalized === "0%"));
                });
                if (hidesContent) {
                    return { value: { ok: false, html: original, reason: "不能用样式把原有内容藏起来或删掉" } };
                }
            }
            var beforeHash = prototypeSourceHash(edited);
            var beforeNodeText = "nodeId" in operation
                ? (0, prototypeSource_js_1.prototypeNodeText)(edited, operation.nodeId)
                : undefined;
            var beforeNodeAttributes = "nodeId" in operation
                ? (0, prototypeSource_js_1.prototypeNodeAttributes)(edited, operation.nodeId)
                : undefined;
            var applied = applyInsideTarget(edited, operation, Boolean(target.allowReplaceTarget));
            if (!applied.ok) {
                return { value: {
                        ok: false,
                        html: original,
                        reason: "".concat(targetRef, " \u7684 ").concat(operation.op, " \u5931\u8D25\uFF1A").concat(applied.reason),
                    } };
            }
            edited = applied.html;
            var afterNodeText = "nodeId" in operation
                ? (0, prototypeSource_js_1.prototypeNodeText)(edited, operation.nodeId)
                : undefined;
            var afterNodeAttributes = "nodeId" in operation
                ? (0, prototypeSource_js_1.prototypeNodeAttributes)(edited, operation.nodeId)
                : undefined;
            receipts.push(__assign({ index: receiptIndex++, op: operation.op, targetRef: targetRef, planItemIds: __spreadArray([], (operation.planItemIds || []), true), beforeHash: beforeHash, afterHash: prototypeSourceHash(edited) }, ("nodeId" in operation
                ? __assign({ nodeId: operation.nodeId, beforeNodeText: beforeNodeText, afterNodeText: afterNodeText, beforeNodeAttributes: beforeNodeAttributes, afterNodeAttributes: afterNodeAttributes, nodeRemoved: beforeNodeAttributes !== null && afterNodeAttributes === null }, (beforeNodeAttributes === null && afterNodeAttributes === null
                    ? __assign({ nodeNotFound: true }, (operation.op === "remove_node" ? { nodeAlreadyAbsent: true } : {})) : {})) : {})));
        }
        if (edited !== located && operations.some(function (operation) { return "nodeId" in operation; })) {
            edited = (0, prototypeSource_js_1.normalizePrototypeNodeIds)(edited).html;
        }
        var replaced = (0, prototypePatch_js_1.replaceFragmentOnce)(next, located, edited);
        if (!replaced.ok) {
            return { value: { ok: false, html: original, reason: "\u65E0\u6CD5\u628A ".concat(targetRef, " \u5199\u56DE\u6B63\u5F0F\u539F\u578B") } };
        }
        next = replaced.html;
    };
    for (var _c = 0, grouped_1 = grouped; _c < grouped_1.length; _c++) {
        var _d = grouped_1[_c], targetRef = _d[0], operations = _d[1];
        var state_1 = _loop_3(targetRef, operations);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    return {
        ok: true,
        html: next,
        changed: next !== original,
        receipts: receipts,
        touchedTargetRefs: __spreadArray([], grouped.keys(), true),
    };
}
/** 排版小改只定位按钮，以及紧挨在按钮前面的那个控件，方便用样式把它们调到同一行。 */
function compactOperationNodeIds(html, intent) {
    var _a;
    if (intent === void 0) { intent = ""; }
    var ids = [];
    var add = function (id) {
        var value = String(id || "").trim();
        if (value && !ids.includes(value))
            ids.push(value);
    };
    var text = String(intent || "").replace(/\s+/g, "");
    var buttonRow = !text || /放在一行|同一行|同一排|查询|重置/.test(text);
    if (buttonRow) {
        var buttons = __spreadArray([], String(html || "").matchAll(/<button\b([^>]*)>([\s\S]{0,80}?)<\/button>/gi), true).filter(function (match) { return /查询|重置/.test(match[2] || ""); });
        var first = buttons[0];
        if (first && first.index !== undefined) {
            var previous = __spreadArray([], html.slice(0, first.index).matchAll(/<[a-z0-9]+\b[^>]*\bdata-pm-node-id=["']([^"']+)["'][^>]*>/gi), true).at(-1);
            add(previous === null || previous === void 0 ? void 0 : previous[1]);
            for (var _i = 0, buttons_1 = buttons; _i < buttons_1.length; _i++) {
                var match = buttons_1[_i];
                add((_a = match[1].match(/\bdata-pm-node-id=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]);
            }
        }
        var bar = html.match(/<div\b[^>]*class=["'][^"']*filter[^"']*["'][^>]*data-pm-node-id=["']([^"']+)["']/i)
            || html.match(/<div\b[^>]*data-pm-node-id=["']([^"']+)["'][^>]*class=["'][^"']*filter/i);
        add(bar === null || bar === void 0 ? void 0 : bar[1]);
        if (ids.length)
            return ids;
    }
    return __spreadArray([], html.matchAll(/\sdata-pm-node-id=["']([^"']+)["']/gi), true).map(function (match) { return match[1]; }).slice(0, 8);
}
function buildPrototypeOperationsPrompt(input) {
    var targets = input.targets.map(function (target) { return ({
        targetRef: target.ref,
        kind: target.kind,
        id: target.id || null,
        scope: target.scope || null,
        expectedTargetHash: prototypeSourceHash(target.html),
        allowReplaceTarget: Boolean(target.allowReplaceTarget),
        nodeIds: __spreadArray([], target.html.matchAll(/\sdata-pm-node-id=["']([^"']+)["']/gi), true).map(function (match) { return match[1]; }).slice(0, 500),
    }); });
    return [
        "【原型修改事务协议（最高优先级）】",
        "正式 prototype.html 源码文件是唯一事实来源。不要返回 prototype 或 prototype-patch HTML；只返回一份 prototype-operations v3 JSON，由服务端在隔离的源码副本上原子应用、解析验收并提交。",
        "修改弹窗、消息等容器内部结构时，必须检查打开/刷新该容器的旧脚本。禁止继续向包含头像、时间等子元素的父容器整体赋 textContent/innerText；正文与元信息使用独立节点更新。脚本与 DOM 必须一起修正，不能仅凭源码存在字段宣称交互验收通过。",
        "用户明确要求鼠标悬浮展示列表/表格时，必须交付真实浮层表格及指定字段，并实现 hover/focus 显示、离开关闭和视口内定位；原生 title 提示不能代替列表交互。保留稳定节点及已有脚本，新增交互必须在最终预览可触发。",
        "将原抽屉/详情改为居中弹窗或替换其内容时，必须直接修改被选中的原容器，保留 ID 和原入口绑定，修改 class/style 与容器内容；不能在旧抽屉中另加隐藏弹窗。用户要求去掉旧字段时必须删除旧详情布局，最终从原入口一次打开目标列表。",
        "修改类型由你根据本轮 confirmedRequirements 和授权源码判断：样式、内容、增删节点、交互可以组合。示例仅解释协议，不代表本轮任务。删除列表中的某项操作且用户未指定某一条记录时，应处理授权范围内所有重复行；不能改无关样式来代替删除。",
        "删除交互操作时检查 data-pm-target、data-parent-screen 和实际事件依赖；仅服务于被删操作且不再有入口的弹窗/抽屉及遮罩应一并删除，共用表面必须保留。不得只删按钮却留下失效修改范围；不要删除独立业务页面。",
        "先把 confirmedRequirements 逐项编译为 changePlan。每个 requirement_id 必须至少对应一个 planItemId；不得遗漏、合并掉或虚构需求。",
        "changePlan.action 只能是 remove/add/rename/update/navigation_rename。菜单、子菜单和公共导航改名必须用 navigation_rename、targetRef=navigation，不要修改页面壳；beforeText/afterText 写真实可见文案。",
        "其它计划项必须引用授权 targetRef；每个原型 operation 必须通过 planItemIds 关联计划项，每个非导航计划项至少被一个 operation 覆盖。",
        "节点源码操作只能使用 set_text、set_attributes、set_style、set_outer_html、remove_node、insert_before、insert_after，并以 nodeId 定位。insert 操作另带 html；set_outer_html 带 html；禁止复制 beforeHtml/anchorHtml 做字符串匹配。",
        "新增查询条件时，外层行容器可以共用，但每个字段必须是独立子元素（优先 class=filter-item；自绘下拉使用 role=combobox）；查询/重置按钮也必须独立，不得把整行合成一个不可拆分的 div。",
        "set_style.style 必须优先返回 JSON 对象，例如 {\"grid-template-columns\":\"1fr\"}；服务端也会兼容标准 CSS 声明字符串。",
        "add 计划尽量填写 afterText（新增结果中唯一可见的标题/字段）；整块新增无法用单一文案概括时可省略，由服务端按目标实际变化验收。",
        "必须只引用下列授权 targetRef。服务端会在当前正式源码上应用操作；未命中、重复命中、Hash 冲突、越权或无实际变化都不会宣告成功。",
        "文字只改 set_text；属性用 set_attributes；样式用 set_style；结构变化才用 set_outer_html/insert/remove。set_outer_html 允许修改 class/style/标签；id、data-scope、data-scope-id、data-pm-* 等稳定身份由服务端自动继承，禁止改成其它值。",
        "新增列表操作必须保留原操作列标题和已有按钮；优先在已有按钮旁 insert_before/insert_after，不要用 set_text 把整个单元格或原按钮改成‘查看详情 / 编辑’。",
        "替换单元格必须保留 td/th 根标签，例如 <td class='op-cell'><button>查看详情</button><button>编辑</button></td>；不能把两个裸 button 当成整个 td 的 outerHTML。新增操作应有实际可执行行为，复用存在的函数或自包含事件，不得引用不存在的 handleEdit 等函数。",
        "新增按钮后检查固定列宽、white-space:nowrap 和 overflow:hidden，确保所有操作可见；必要时在授权单元格设置 white-space:normal，或在授权表格中调整对应 col 宽度。set_style 优先使用 CSS 连字符属性，如 min-width、white-space。",
        "set_attributes.attributes 只填写需要改变的业务属性（如 placeholder、value、title）；nodeId 仅放在操作的定位字段中，不要把 data-pm-node-id 等稳定身份复制进 attributes，更不能重建或改名。",
        "nodeId 必须从 canonical source 的 data-pm-node-id 或 authorizedTargets.nodeIds 逐字复制。禁止生成 html/head/body 或修改授权根节点之外的公共壳层和全局 style/script。必要的新增交互脚本只能通过节点操作插入到授权表面内部，并通过最终交互验收；不得覆盖现有公共函数。对于 allowReplaceTarget=true 的 screen，用户明确要求补齐缺失侧栏/顶栏时，允许在该根节点内补齐页面布局，保留原正文与稳定身份；侧栏和页签必须是这个 section.screen 的子节点，不能写在 section 外面。不能因为 sidebar/app 等 class 名称就把页内布局误判为未授权公共壳层。禁止使用 update-content，禁止省略 version。",
        "如果需求无法在授权目标内完成，不要扩大范围；说明需要用户重新选择修改范围，且不要输出操作 artifact。",
        "",
        "baseRevision: ".concat(input.baseRevision),
        "confirmedRequirements: ".concat(JSON.stringify(input.confirmedRequirements)),
        "authorizedTargets: ".concat(JSON.stringify(targets)),
        "",
        "输出字段类型说明（不是示例操作，不得把说明文字写进原型）：",
        "根对象包含 version（固定为3）、baseRevision（本轮数值）、changePlan（计划数组）、operations（操作数组）。",
        "changePlan 每项包含 planItemId、requirementId、action、targetRef、description；beforeText/afterText 仅在真实业务改名、增删内容需要时填写。",
        "operations 每项包含 op、targetRef、expectedTargetHash、planItemIds、nodeId，以及该操作真正需要的 text/attributes/style/html 字段。所有身份、版本及 hash 从上方授权数据取得。",
        "页面文字必须来自本轮需求或真实业务上下文；结构和布局修改不应顺带插入无关文案。字段说明、类型名和示例符号都不是页面文案。",
        "\u53EA\u8F93\u51FA\u4E00\u4EFD <artifact type=\"".concat(exports.PROTOTYPE_OPERATIONS_ARTIFACT, "\">\uFF0C\u6807\u7B7E\u5185\u4E3A\u672C\u8F6E\u5B9E\u9645 JSON \u5BF9\u8C61\uFF0C\u6807\u7B7E\u5916\u4E0D\u5C55\u793A\u6E90\u7801\u3002"),
        "artifact 之外只写简短修改摘要，不要声称修改成功；是否成功以服务端正式写入回执为准。",
    ].join("\n");
}

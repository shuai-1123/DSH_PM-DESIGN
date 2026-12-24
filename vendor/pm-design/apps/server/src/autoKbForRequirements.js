"use strict";
/**
 * 初始化需求分析时：按 Brief **检索知识库**，
 * 只在文档「## 知识库引用」列出可能涉及的影响点（不注入提示词、不强制写进正文）。
 */
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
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
exports.extractBriefQueryForKb = extractBriefQueryForKb;
exports.isInitRequirementsGeneration = isInitRequirementsGeneration;
exports.extractImpactLogicRows = extractImpactLogicRows;
exports.extractPossibleImpactPoints = extractPossibleImpactPoints;
exports.toImpactPointCite = toImpactPointCite;
exports.retrieveAutoKbCitesForRequirements = retrieveAutoKbCitesForRequirements;
exports.formatAutoKbCitedContext = formatAutoKbCitedContext;
var knowledge_js_1 = require("./knowledge.js");
var knowledgeRoot_js_1 = require("./knowledgeRoot.js");
var knowledgeFeatureName_ts_1 = require("../../web/src/knowledgeFeatureName.ts");
/** 表单答案里只有「生成模式」等选项、没有实质 Brief 时视为无效检索词 */
function looksLikeFormOnlyQuery(q) {
    var s = q.replace(/\s+/g, " ").trim();
    if (s.length < 4)
        return true;
    if (/生成模式/.test(s)) {
        var withoutMode = s
            .replace(/[-*]\s*生成模式\s*[：:][^\n[]*(?:\[[^\]]*\])?/gi, "")
            .replace(/\[value:\s*[\w_]+\]/gi, "")
            .replace(/\s+/g, " ")
            .trim();
        if (withoutMode.length < 4)
            return true;
    }
    if (/^[-*]\s*生成模式\s*[：:]/i.test(s) && s.length < 100)
        return true;
    return false;
}
/** 从 discovery 表单答案或普通消息里抽出检索用 Brief */
function extractBriefQueryForKb(message, opts) {
    var _a, _b;
    var raw = String(message || "").trim();
    var projectName = String((opts === null || opts === void 0 ? void 0 : opts.projectName) || "").trim();
    var priors = ((opts === null || opts === void 0 ? void 0 : opts.priorUserTexts) || [])
        .map(function (t) { return String(t || "").trim(); })
        .filter(Boolean);
    var briefField = ((_a = raw.match(/(?:^|\n)\s*(?:brief|需求描述|一句话|描述|产品描述)\s*[：:]\s*(.+)$/im)) === null || _a === void 0 ? void 0 : _a[1]) || ((_b = raw.match(/【生成模式】[\s\S]*?\n([\s\S]{8,400})/)) === null || _b === void 0 ? void 0 : _b[1]);
    if ((briefField === null || briefField === void 0 ? void 0 : briefField.trim()) && !looksLikeFormOnlyQuery(briefField)) {
        return briefField.trim().replace(/\s+/g, " ").slice(0, 400);
    }
    var stripped = raw
        .replace(/^\[form answers[^\]]*\]\s*/i, "")
        .replace(/^\[next[^\]]*\]\s*/i, "")
        .trim();
    var lines = stripped
        .split(/\r?\n/)
        .map(function (l) { return l.trim(); })
        .filter(function (l) {
        return l &&
            !/^#{1,6}\s/.test(l) &&
            !/^[-*]\s*$/.test(l) &&
            !/^[-*]\s*生成模式\s*[：:]/i.test(l);
    });
    var joined = lines.slice(0, 6).join(" ").replace(/\s+/g, " ").trim();
    if (joined.length >= 4 && !looksLikeFormOnlyQuery(joined)) {
        return joined.slice(0, 400);
    }
    for (var _i = 0, _c = __spreadArray([], priors, true).reverse(); _i < _c.length; _i++) {
        var prior = _c[_i];
        var p = prior
            .replace(/^\[form answers[^\]]*\][\s\S]*/i, "")
            .replace(/^\[next[^\]]*\]\s*/i, "")
            .trim()
            .replace(/\s+/g, " ");
        if (p.length >= 4 && !looksLikeFormOnlyQuery(p) && !p.startsWith("<")) {
            return p.slice(0, 400);
        }
    }
    if (projectName.length >= 2)
        return projectName.slice(0, 120);
    return joined.slice(0, 400);
}
/** 是否「初始化需求分析」回合（前置访谈提交后写清单；兼容旧 discovery） */
function isInitRequirementsGeneration(message) {
    var value = String(message || "").trim();
    return (value.startsWith("[form answers — req_clarify]") ||
        value.startsWith("[form answers — discovery]"));
}
var GENERIC_HEADING = /^(背景|目标|概述|附录|目录|备注|说明|摘要|导读|引言|前言|文档口径|核心结论|口径|关键链路|可回答的问题|关联页面|参考|导航|封面|更新日志|修订记录)$/i;
var RULE_HINT = /当|若|如果|则|会|需|应|禁止|不得|必须|返回|跳转|校验|审批|登录|权限|状态|接口|失败|成功|默认|未登录|token|刷新|菜单|路由|筛选|分页|导出|退款|库存|订单|弹窗|列表|表单/;
function escapeCell(value) {
    return String(value || "")
        .replace(/\|/g, "\\|")
        .replace(/\s+/g, " ")
        .trim();
}
function splitKnowledgeSections(body) {
    var _a;
    var sections = [
        { heading: "", lines: [] },
    ];
    for (var _i = 0, _b = String(body || "").split(/\r?\n/); _i < _b.length; _i++) {
        var line = _b[_i];
        var heading = (_a = line.match(/^#{1,4}\s+(.+)$/)) === null || _a === void 0 ? void 0 : _a[1];
        if (heading) {
            sections.push({ heading: heading.trim(), lines: [] });
            continue;
        }
        sections[sections.length - 1].lines.push(line);
    }
    return sections.map(function (section) { return ({
        heading: section.heading,
        body: section.lines.join("\n").trim(),
    }); });
}
function isDocTitleLike(text, title) {
    if (title === void 0) { title = ""; }
    var t = String(text || "").replace(/\s+/g, "");
    var titleKey = String(title || "").replace(/\s+/g, "");
    if (!t)
        return true;
    if (titleKey && t === titleKey)
        return true;
    return (/(详解|手册|wiki|\.md)$/i.test(t) ||
        /代码业务与数据流|sources\/|llwiki\//i.test(t));
}
function isSourceOnlyLogic(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    return /^(来源[：:]\s*)?(sources\/|llwiki\/|\S+\.md)\s*。?$/i.test(t);
}
function isRuleLike(text) {
    var t = String(text || "")
        .replace(/[*_`#]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    if (t.length < 10 || t.length > 140)
        return false;
    if ((0, knowledgeFeatureName_ts_1.isQuestionLike)(t) ||
        (0, knowledgeFeatureName_ts_1.isQuestionOnlyLogic)(t) ||
        (0, knowledgeFeatureName_ts_1.isOrientationLogic)(t) ||
        (0, knowledgeFeatureName_ts_1.isCatalogFeatureName)(t) ||
        GENERIC_HEADING.test(t) ||
        isDocTitleLike(t) ||
        isSourceOnlyLogic(t)) {
        return false;
    }
    var statement = (0, knowledgeFeatureName_ts_1.logicStatementFrom)(t);
    return Boolean(statement) && RULE_HINT.test(statement);
}
/** 从知识库正文抽出「和需求相关的影响逻辑」，不要文档目录标题 */
function extractImpactLogicRows(title, body, brief) {
    if (brief === void 0) { brief = ""; }
    var module = String(title || "")
        .replace(/详解|手册|说明/g, "")
        .replace(/\s+/g, "")
        .slice(0, 18) || "知识库";
    var tokens = String(brief || "")
        .split(/[\s,，、/]+/)
        .map(function (token) { return token.trim(); })
        .filter(function (token) { return token.length >= 2; })
        .slice(0, 12);
    var ranked = [];
    var _loop_1 = function (section) {
        var heading = String(section.heading || "")
            .replace(/[*_`#]/g, "")
            .replace(/\s+/g, " ")
            .trim();
        var candidates = __spreadArray(__spreadArray([], __spreadArray([], section.body.matchAll(/^[-*+]\s+(.+)$/gm), true).map(function (m) {
            return String(m[1] || "").trim();
        }), true), String(section.body || "")
            .replace(/^[-*+]\s+/gm, "")
            .split(/(?<=[。！？；\n])/)
            .map(function (item) { return item.replace(/\s+/g, " ").trim(); }), true);
        var _loop_2 = function (raw) {
            var logic = (0, knowledgeFeatureName_ts_1.logicStatementFrom)(raw).slice(0, 100);
            if (!logic || !isRuleLike(logic))
                return "continue";
            if (ranked.some(function (row) { return row.logic === logic; }))
                return "continue";
            var score = 1;
            if (tokens.some(function (token) { return logic.includes(token) || heading.includes(token); })) {
                score += 2;
            }
            if (/登录|权限|订单|审批|退款|库存|跳转|未登录/.test(logic))
                score += 1;
            var headingUnusable = !heading ||
                GENERIC_HEADING.test(heading) ||
                (0, knowledgeFeatureName_ts_1.isCatalogFeatureName)(heading) ||
                (0, knowledgeFeatureName_ts_1.isQuestionLike)(heading) ||
                isDocTitleLike(heading, title);
            var feature = headingUnusable
                ? (0, knowledgeFeatureName_ts_1.deriveFeatureName)("".concat(heading, " ").concat(logic)) || (0, knowledgeFeatureName_ts_1.deriveFeatureName)(logic)
                : heading.slice(0, 24);
            if (!(0, knowledgeFeatureName_ts_1.isUsableFeatureName)(feature) ||
                isDocTitleLike(feature, title) ||
                isSourceOnlyLogic(logic)) {
                return "continue";
            }
            ranked.push({ module: module, feature: feature, logic: logic, score: score });
        };
        for (var _b = 0, candidates_1 = candidates; _b < candidates_1.length; _b++) {
            var raw = candidates_1[_b];
            _loop_2(raw);
        }
    };
    for (var _i = 0, _a = splitKnowledgeSections(body); _i < _a.length; _i++) {
        var section = _a[_i];
        _loop_1(section);
    }
    return ranked
        .sort(function (a, b) { return b.score - a.score; })
        .slice(0, 8)
        .map(function (_a) {
        var rowModule = _a.module, feature = _a.feature, logic = _a.logic;
        return ({
            module: rowModule,
            feature: feature,
            logic: logic,
        });
    });
}
/** @deprecated 仅兼容旧测试；新逻辑请用 extractImpactLogicRows */
function extractPossibleImpactPoints(title, body, heading) {
    return extractImpactLogicRows(title, heading ? "## ".concat(heading, "\n\n").concat(body) : body).map(function (row) { return row.logic; });
}
function sourceDocumentTitle(title, relativePath) {
    var t = String(title || "")
        .replace(/\s+\/\s+(背景|目标|概述|附录|目录|摘要|关键链路|可回答的问题|关联页面|参考|导航|封面|更新日志|修订记录).*$/i, "")
        .replace(/\s+/g, " ")
        .trim();
    if (t && t !== "知识库" && t !== "知识库片段")
        return t.slice(0, 120);
    var base = String(relativePath || "")
        .replace(/\\/g, "/")
        .split("/")
        .pop() || "";
    return (base.replace(/\.(md|markdown|txt|html?)$/i, "").trim().slice(0, 120) ||
        "知识库");
}
function toImpactPointCite(input) {
    var label = String(input.label || "知识库").trim() || "知识库";
    var docTitle = sourceDocumentTitle(input.docTitle || label, input.relativePath);
    var body = input.heading
        ? "## ".concat(input.heading, "\n\n").concat(input.body)
        : input.body;
    var rows = extractImpactLogicRows(label, body, input.brief || "");
    var source = escapeCell(docTitle) || "知识库";
    var path = escapeCell(input.relativePath || "") || "—";
    var scope = rows.length > 0
        ? __spreadArray([
            "| 系统/模块 | 功能点 | 涉及内容 | 来源依据 |",
            "| --- | --- | --- | --- |"
        ], rows.map(function (row) {
            return "| ".concat(escapeCell(row.module), " | ").concat(escapeCell(row.feature), " | ").concat(escapeCell(row.logic), " | ").concat(source, " |");
        }), true).join("\n")
        : "现有知识片段未提供可直接核对的影响逻辑。";
    return {
        query: docTitle,
        answer: [
            "## 结论",
            "",
            rows.length
                ? "\u7ED3\u5408\u77E5\u8BC6\u5E93\u300C".concat(label, "\u300D\uFF0C\u672C\u9700\u6C42\u53EF\u80FD\u6D89\u53CA\u4EE5\u4E0B\u4E1A\u52A1\u89C4\u5219\u4E0E\u9875\u9762\u903B\u8F91\u3002")
                : "\u77E5\u8BC6\u5E93\u300C".concat(label, "\u300D\u4E0E\u672C\u6B21\u68C0\u7D22\u76F8\u5173\uFF0C\u4F46\u672A\u62BD\u51FA\u53EF\u76F4\u63A5\u6838\u5BF9\u7684\u89C4\u5219\u539F\u6587\u3002"),
            "",
            "## 影响范围",
            "",
            scope,
            "",
            "## 引用原文",
            "",
            "| 文件名 | 相对路径 |",
            "| --- | --- |",
            "| ".concat(source, " | ").concat(path, " |"),
        ].join("\n"),
    };
}
/**
 * 按 Brief 检索知识库，返回写入「知识库引用」的「可能影响点」条目（最多 4 条）。
 * 不用于注入模型提示词做正文分析。
 */
function retrieveAutoKbCitesForRequirements(projectId, userMessage, userId, opts) {
    return __awaiter(this, void 0, void 0, function () {
        var q, hits, folderRoot, projectName, queries, seenPath, ranked, weak, _i, _a, fq, _b, _c, h, body, _d, folderHits;
        var _e;
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    q = extractBriefQueryForKb(userMessage, opts);
                    if (q.length < 2)
                        return [2 /*return*/, []];
                    hits = [];
                    try {
                        hits = (0, knowledge_js_1.searchKnowledge)(projectId, q, 4, userId);
                    }
                    catch (_g) {
                        hits = [];
                    }
                    if (hits.length) {
                        return [2 /*return*/, hits.map(function (h) {
                                var label = [h.title, h.heading].filter(Boolean).join(" / ") || "知识库片段";
                                var body = String(h.content || h.snippet || "").trim().slice(0, 2800);
                                return toImpactPointCite({
                                    label: label,
                                    docTitle: h.title || label,
                                    relativePath: h.sourcePath || undefined,
                                    body: body,
                                    heading: h.heading || undefined,
                                    brief: q,
                                });
                            })];
                    }
                    if (!userId)
                        return [2 /*return*/, []];
                    folderRoot = null;
                    try {
                        folderRoot = (0, knowledgeRoot_js_1.getKnowledgeRootPath)(projectId, userId);
                    }
                    catch (_h) {
                        folderRoot = null;
                    }
                    if (!folderRoot)
                        return [2 /*return*/, []];
                    projectName = ((_e = opts === null || opts === void 0 ? void 0 : opts.projectName) === null || _e === void 0 ? void 0 : _e.trim()) || "";
                    queries = [q, projectName].filter(function (s) { return Boolean(s && s.length >= 2); });
                    seenPath = new Set();
                    ranked = [];
                    weak = [];
                    _f.label = 1;
                case 1:
                    _f.trys.push([1, 9, , 10]);
                    _i = 0, _a = __spreadArray([], new Set(queries), true);
                    _f.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 8];
                    fq = _a[_i];
                    _b = 0;
                    return [4 /*yield*/, (0, knowledgeRoot_js_1.searchKnowledgeFolderRoot)(folderRoot, fq, 8)];
                case 3:
                    _c = _f.sent();
                    _f.label = 4;
                case 4:
                    if (!(_b < _c.length)) return [3 /*break*/, 6];
                    h = _c[_b];
                    if (seenPath.has(h.relativePath))
                        return [3 /*break*/, 5];
                    seenPath.add(h.relativePath);
                    body = (0, knowledgeRoot_js_1.readKnowledgeFolderBody)(folderRoot, h.relativePath, q, 1200) ||
                        h.excerpt;
                    if ((0, knowledgeRoot_js_1.isLowValueKnowledgeForRequirements)({
                        title: h.title,
                        body: body,
                        relativePath: h.relativePath,
                    })) {
                        weak.push(h);
                    }
                    else {
                        ranked.push(h);
                    }
                    if (ranked.length >= 4)
                        return [3 /*break*/, 6];
                    _f.label = 5;
                case 5:
                    _b++;
                    return [3 /*break*/, 4];
                case 6:
                    if (ranked.length >= 4)
                        return [3 /*break*/, 8];
                    _f.label = 7;
                case 7:
                    _i++;
                    return [3 /*break*/, 2];
                case 8: return [3 /*break*/, 10];
                case 9:
                    _d = _f.sent();
                    return [2 /*return*/, []];
                case 10:
                    folderHits = __spreadArray(__spreadArray([], ranked.slice(0, 4), true), weak.slice(0, Math.max(0, 4 - ranked.length)), true).slice(0, 4);
                    if (!folderHits.length)
                        return [2 /*return*/, []];
                    return [2 /*return*/, folderHits.map(function (h) {
                            var body = (0, knowledgeRoot_js_1.readKnowledgeFolderBody)(folderRoot, h.relativePath, q, 2800) ||
                                String(h.excerpt || "").trim();
                            return toImpactPointCite({
                                label: h.title || "知识库文件",
                                relativePath: h.relativePath,
                                body: body,
                                brief: q,
                            });
                        })];
            }
        });
    });
}
/**
 * @deprecated 需求分析不再把自动检索结果注入提示词；保留函数以免旧调用报错。
 */
function formatAutoKbCitedContext(_cites) {
    return "";
}

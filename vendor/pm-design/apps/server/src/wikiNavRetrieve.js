"use strict";
/**
 * 按 608base Wiki 官方导航链路做定向检索：
 * ① 定业务域 → ② 00-Home → ③「当前覆盖」入口 → ④ 01-领域地图
 * → ⑤ 90-来源笔记 → ⑥ 按意图：70-查询沉淀 / 05-故障排查 / 04-规则索引
 *
 * 重要：覆盖表里大量「OMS xxx」行仅靠域名会同分。必须用问题关键词
 * （及同义词，如 转单→split_status）给主题/路径打分，否则会先塞进退款/自动发货等噪声。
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
exports.QUERY_SYNONYMS = exports.DOMAIN_ALIASES = void 0;
exports.expandQueryTerms = expandQueryTerms;
exports.matchedSynonymGroups = matchedSynonymGroups;
exports.detectWikiNavIntent = detectWikiNavIntent;
exports.detectDomains = detectDomains;
exports.parseCoverageTable = parseCoverageTable;
exports.scoreCoverageRow = scoreCoverageRow;
exports.scoreDocAgainstQuery = scoreDocAgainstQuery;
exports.preferPathHintsForQuery = preferPathHintsForQuery;
exports.wikiPathNavPriority = wikiPathNavPriority;
exports.classifyWikiNavStep = classifyWikiNavStep;
exports.buildWikiNavHints = buildWikiNavHints;
exports.intentLabel = intentLabel;
exports.DOMAIN_ALIASES = [
    {
        id: "oms",
        keys: ["oms"],
        mapHints: ["OMS业务域地图", "OMS"],
    },
    {
        id: "scm",
        keys: ["scm", "采购", "法大大", "序列号", "sn", "扫码", "入库", "出库"],
        mapHints: ["SCM", "采购"],
    },
    {
        id: "crm",
        keys: ["crm", "客服", "hermi", "站内信"],
        mapHints: ["CRM客服", "CRM"],
    },
    {
        id: "tms",
        keys: ["tms", "头程", "海运"],
        mapHints: ["TMS"],
    },
    {
        id: "fms",
        keys: ["fms", "经营分析"],
        mapHints: ["FMS"],
    },
    {
        id: "wfm",
        keys: ["wfm", "工单"],
        mapHints: ["WFM", "工单"],
    },
    {
        id: "rms",
        keys: ["rms", "需求管理"],
        mapHints: ["RMS"],
    },
    {
        id: "base",
        keys: ["ruze-base", "基础资料", "字典配置"],
        mapHints: ["BASE", "基础"],
    },
    {
        id: "erp",
        keys: ["erp表", "表结构json"],
        mapHints: ["ERP业务域地图", "ERP"],
    },
    {
        id: "agent",
        keys: ["ai-agent", "shopifyql"],
        mapHints: ["AI-Agent", "Agent"],
    },
];
/** 业务同义词：问题里的说法 → 知识库真实用词 / 关键路径片段 */
exports.QUERY_SYNONYMS = [
    {
        keys: ["转单", "自动转单", "拆单转", "split_status", "splitorder", "splitoerp"],
        expand: [
            "转单",
            "自动转单",
            "split_status",
            "splitOrder",
            "splitToErpOrder",
            "buildErpOrderAndSave",
            "ERP_ORDER_SPLIT",
            "未转单",
            "无需转单",
            "平台订单",
            "各平台订单状态",
            "平台接入",
            "订单履约",
            "oms_platform_order",
            "oms_erp_order",
        ],
        preferPathHints: [
            "oms各平台订单状态与数据流转",
            "OMS各平台订单状态与流转口径",
            "oms平台接入业务规则",
            "oms订单履约业务规则",
            "oms平台订单处理链路",
            "omsERP订单状态流转详解",
            "omsERP订单模块代码业务与数据流详解",
            "各平台订单状态",
            "平台接入业务规则",
            "订单履约业务规则",
            "split_status",
        ],
        penalizeHints: [
            "退款审批",
            "售后退款",
            "自动发货",
            "智能分仓",
            "仓储盘点",
            "尾程物流",
            "销售计划",
            "客服答疑",
            "third-wms",
        ],
    },
    {
        keys: ["自动发货"],
        expand: ["自动发货", "pushBatch", "发货回传"],
        preferPathHints: ["自动发货"],
        penalizeHints: ["转单", "退款审批"],
    },
    {
        keys: ["分仓", "智能分仓", "优先分仓"],
        expand: ["分仓", "智能分仓", "优先分仓"],
        preferPathHints: ["分仓", "smart-distribute"],
    },
    {
        keys: ["退款审批", "售后退款"],
        expand: ["退款审批", "售后退款", "退件"],
        preferPathHints: ["退款审批", "售后退款", "退件"],
    },
    {
        keys: [
            "sn",
            "序列号",
            "serial_number",
            "scm_serial",
            "sn_code",
            "sn_status",
            "扫码出库",
            "生产入库扫码",
            "bindsn",
        ],
        expand: [
            "SN",
            "序列号",
            "serial_number",
            "scm_serial_number",
            "scm_serial_number_record",
            "scm_sn_lifecycle",
            "scm_sn_order_occupy",
            "sn_code",
            "sn_status",
            "bind_status",
            "PRODUCTION_INBOUND_SCAN",
            "SALE_OUTBOUND_SCAN",
            "PRODUCT_PLAN_SCAN",
            "生产入库",
            "销售出库",
            "扫码",
            "bindSn",
            "submitInbound",
            "wms_warehouse",
        ],
        preferPathHints: [
            "SCM序列号SN",
            "scm采购后续生产入库",
            "scm销售单与销售出库",
            "scm销售与销售出库",
            "scm采购后续生产入库表与SQL",
            "scm采购后续生产入库源码链路",
            "SCM采购后续生产入库SQL",
            "SCM销售出库SQL",
            "crm表与查询口径",
            "serial_number",
            "scm_serial_number",
        ],
        penalizeHints: ["销售计划", "法大大合同", "头程物流"],
    },
];
function expandQueryTerms(query) {
    var terms = new Set();
    var raw = String(query || "").trim();
    if (!raw)
        return [];
    for (var _i = 0, _a = raw.split(/[\s,，、\-_/|]+/).filter(function (x) { return x.length >= 2; }); _i < _a.length; _i++) {
        var t = _a[_i];
        terms.add(t);
    }
    for (var _b = 0, _c = raw.matchAll(/[\u4e00-\u9fff]{2,12}/g); _b < _c.length; _b++) {
        var m = _c[_b];
        terms.add(m[0]);
    }
    // 3 字符以上英文词
    for (var _d = 0, _e = raw.matchAll(/[a-zA-Z][a-zA-Z0-9_]{2,}/g); _d < _e.length; _d++) {
        var m = _e[_d];
        terms.add(m[0]);
    }
    // 2–8 位大写缩写（SN、SKU、DO）及中英文交界（SN逻辑、SN相关）
    for (var _f = 0, _g = raw.matchAll(/\b([A-Z]{2,8})\b/g); _f < _g.length; _f++) {
        var m = _g[_f];
        terms.add(m[1]);
    }
    for (var _h = 0, _j = raw.matchAll(/(?:^|[^a-zA-Z])([A-Za-z][A-Za-z0-9_]{1,15})(?=[\u4e00-\u9fff]|$|[\s,，、\-_/|])/g); _h < _j.length; _h++) {
        var m = _j[_h];
        terms.add(m[1]);
    }
    var lower = raw.toLowerCase();
    for (var _k = 0, QUERY_SYNONYMS_1 = exports.QUERY_SYNONYMS; _k < QUERY_SYNONYMS_1.length; _k++) {
        var syn = QUERY_SYNONYMS_1[_k];
        if (syn.keys.some(function (k) { return raw.includes(k) || lower.includes(k.toLowerCase()); })) {
            for (var _l = 0, _m = syn.expand; _l < _m.length; _l++) {
                var e = _m[_l];
                terms.add(e);
            }
        }
    }
    return __spreadArray([], terms, true);
}
function matchedSynonymGroups(query) {
    var lower = query.toLowerCase();
    return exports.QUERY_SYNONYMS.filter(function (syn) {
        return syn.keys.some(function (k) { return query.includes(k) || lower.includes(k.toLowerCase()); });
    });
}
function detectWikiNavIntent(query) {
    var q = query.toLowerCase();
    if (/sql|查询口径|查表|字段|ddl|表结构|select\b|怎么查|查询沉淀/.test(q) ||
        /\b[a-z]+(_[a-z0-9]+)+\b/.test(q)) {
        return "query";
    }
    if (/排障|故障|报错|超时|异常|告警|sls|线上问题|排查/.test(q)) {
        return "fault";
    }
    if (/规则|审批|状态机|口径|业务规则|能不能|是否允许|流程约束|逻辑|链路|流程/.test(q)) {
        return "rule";
    }
    return "general";
}
function detectDomains(query) {
    var q = query.toLowerCase();
    var hit = [];
    for (var _i = 0, DOMAIN_ALIASES_1 = exports.DOMAIN_ALIASES; _i < DOMAIN_ALIASES_1.length; _i++) {
        var d = DOMAIN_ALIASES_1[_i];
        if (d.keys.some(function (k) { return q.includes(k.toLowerCase()); }))
            hit.push(d.id);
    }
    // 兜底：常见业务词暗示 OMS（无显式域名时）
    if (!hit.length &&
        /转单|平台订单|履约|分仓|自动发货|售后/.test(query)) {
        hit.push("oms");
    }
    // SN / 序列号 → SCM 供应链（Hermes 同款）
    if (/序列号|\bsn\b|serial_number|scm_serial|sn_code|sn_status|扫码出库|生产入库扫码|bindsn/i.test(query)) {
        if (!hit.includes("scm"))
            hit.push("scm");
    }
    if (/crm.*sn|会话.*sn|客服.*序列号|session_note.*serial/i.test(query)) {
        if (!hit.includes("crm"))
            hit.push("crm");
    }
    if (/wfm.*sn|工单.*sn|工单.*序列号/i.test(query)) {
        if (!hit.includes("wfm"))
            hit.push("wfm");
    }
    return hit;
}
/** 从 00-Home「当前覆盖」表格抽出：主题 + wikilink 路径 + sources 路径 */
function parseCoverageTable(homeMd) {
    var normalized = homeMd.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    var idx = normalized.indexOf("## 当前覆盖");
    if (idx < 0)
        return [];
    var section = normalized.slice(idx, idx + 80000);
    var rows = [];
    for (var _i = 0, _a = section.split("\n"); _i < _a.length; _i++) {
        var line = _a[_i];
        if (!line.startsWith("|"))
            continue;
        if (/^\|\s*-+/.test(line))
            continue;
        if (/主题/.test(line) && /入口/.test(line))
            continue;
        var masked = line.replace(/\[\[[^\]]+\]\]/g, function (m) {
            return m.replace(/\|/g, "\u0001");
        });
        var cells = masked
            .split("|")
            .map(function (c) { return c.trim().replace(/\u0001/g, "|"); })
            .filter(Boolean);
        if (cells.length < 2)
            continue;
        var topic = cells[0];
        var entry = cells[1] || "";
        var source = cells.slice(2).join(" ") || "";
        var wikiPaths = [];
        for (var _b = 0, _c = line.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g); _b < _c.length; _b++) {
            var m = _c[_b];
            var p = m[1].trim();
            if (p && !wikiPaths.includes(p))
                wikiPaths.push(p);
        }
        var sourcePaths = [];
        for (var _d = 0, _e = "".concat(source, " ").concat(line).matchAll(/`([^`]+)`/g); _d < _e.length; _d++) {
            var m = _e[_d];
            var p = m[1].trim();
            if (p && !sourcePaths.includes(p))
                sourcePaths.push(p);
        }
        if (topic && (wikiPaths.length || sourcePaths.length)) {
            rows.push({ topic: topic, wikiPaths: wikiPaths, sourcePaths: sourcePaths });
        }
    }
    return rows;
}
function scoreCoverageRow(row, query, domains, expandedTerms) {
    var blob = "".concat(row.topic, " ").concat(row.wikiPaths.join(" "), " ").concat(row.sourcePaths.join(" "));
    var blobLower = blob.toLowerCase();
    var score = 0;
    for (var _i = 0, domains_1 = domains; _i < domains_1.length; _i++) {
        var d = domains_1[_i];
        if (blobLower.includes(d))
            score += 2;
    }
    var terms = expandedTerms || expandQueryTerms(query);
    for (var _a = 0, terms_1 = terms; _a < terms_1.length; _a++) {
        var term = terms_1[_a];
        var t = term.toLowerCase();
        if (isWeakTerm(t))
            continue;
        if (row.topic.toLowerCase().includes(t))
            score += 14;
        if (blobLower.includes(t))
            score += 5;
        for (var _b = 0, _c = __spreadArray(__spreadArray([], row.wikiPaths, true), row.sourcePaths, true); _b < _c.length; _b++) {
            var p = _c[_b];
            if (p.toLowerCase().includes(t))
                score += 10;
        }
    }
    for (var _d = 0, _e = matchedSynonymGroups(query); _d < _e.length; _d++) {
        var syn = _e[_d];
        for (var _f = 0, _g = syn.preferPathHints; _f < _g.length; _f++) {
            var hint = _g[_f];
            if (blob.includes(hint) || blobLower.includes(hint.toLowerCase())) {
                score += 25;
            }
        }
        for (var _h = 0, _j = syn.penalizeHints || []; _h < _j.length; _h++) {
            var bad = _j[_h];
            if (blob.includes(bad) && !syn.preferPathHints.some(function (h) { return blob.includes(h); })) {
                score -= 12;
            }
        }
    }
    return score;
}
var DOMAIN_STOPWORDS = new Set([
    "oms",
    "scm",
    "crm",
    "tms",
    "fms",
    "wfm",
    "rms",
    "erp",
    "base",
    "agent",
    "ai-agent",
]);
/** 2 字母业务缩写（SN 等）不算弱词 */
var IMPORTANT_SHORT_TERMS = new Set(["sn"]);
function isWeakTerm(term) {
    var t = term.toLowerCase();
    if (IMPORTANT_SHORT_TERMS.has(t))
        return false;
    if (t.length < 2)
        return true;
    if (DOMAIN_STOPWORDS.has(t))
        return true;
    return false;
}
/** 文档标题/路径与问题的相关度（用于最终排序） */
function scoreDocAgainstQuery(title, sourcePath, query, contentSample) {
    if (contentSample === void 0) { contentSample = ""; }
    var terms = expandQueryTerms(query);
    var blob = "".concat(title, " ").concat(sourcePath, " ").concat(contentSample.slice(0, 2000));
    var blobLower = blob.toLowerCase();
    var score = 0;
    for (var _i = 0, terms_2 = terms; _i < terms_2.length; _i++) {
        var term = terms_2[_i];
        var t = term.toLowerCase();
        if (isWeakTerm(t))
            continue;
        if (title.toLowerCase().includes(t))
            score += 12;
        if (sourcePath.toLowerCase().includes(t))
            score += 10;
        if (blobLower.includes(t))
            score += 3;
    }
    for (var _a = 0, _b = matchedSynonymGroups(query); _a < _b.length; _a++) {
        var syn = _b[_a];
        for (var _c = 0, _d = syn.preferPathHints; _c < _d.length; _c++) {
            var hint = _d[_c];
            if (blob.includes(hint))
                score += 30;
        }
        for (var _e = 0, _f = syn.penalizeHints || []; _e < _f.length; _e++) {
            var bad = _f[_e];
            if (title.includes(bad) || sourcePath.includes(bad))
                score -= 15;
        }
    }
    return score;
}
function preferPathHintsForQuery(query) {
    var out = [];
    for (var _i = 0, _a = matchedSynonymGroups(query); _i < _a.length; _i++) {
        var syn = _a[_i];
        out.push.apply(out, syn.preferPathHints);
    }
    return __spreadArray([], new Set(out), true);
}
function wikiPathNavPriority(path, intent) {
    var p = path.replace(/\\/g, "/").toLowerCase();
    if (p.includes("00-home"))
        return 0;
    if (p.includes("01-领域地图") || p.includes("01-"))
        return 10;
    if (p.includes("90-来源笔记") || p.includes("90-"))
        return 20;
    if (intent === "query" && (p.includes("70-查询沉淀") || p.includes("70-"))) {
        return 15;
    }
    if (intent === "fault" && (p.includes("05-故障排查") || p.includes("05-"))) {
        return 15;
    }
    if (intent === "rule" && (p.includes("04-规则索引") || p.includes("04-"))) {
        return 15;
    }
    if (p.includes("70-查询沉淀") || p.includes("70-"))
        return 40;
    if (p.includes("05-故障排查") || p.includes("05-"))
        return 41;
    if (p.includes("04-规则索引") || p.includes("04-"))
        return 42;
    if (p.includes("03-实体") || p.includes("03-"))
        return 30;
    if (p.includes("80-综合分析") || p.includes("80-"))
        return 35;
    if (p.includes("sources/"))
        return 18; // sources 事实层优先于杂项 wiki
    return 60;
}
function classifyWikiNavStep(path) {
    var p = path.replace(/\\/g, "/").toLowerCase();
    if (p.includes("00-home"))
        return "home";
    if (p.includes("01-领域地图") || (/01-/.test(p) && p.includes("地图"))) {
        return "domain-map";
    }
    if (p.includes("90-来源笔记"))
        return "source-notes";
    if (p.includes("70-查询沉淀"))
        return "query-bank";
    if (p.includes("05-故障排查"))
        return "fault";
    if (p.includes("04-规则索引"))
        return "rules";
    if (p.startsWith("sources/") || p.includes("/sources/"))
        return "sources";
    return "coverage";
}
/**
 * 从 Home + 覆盖表 + 意图，产出有序的检索 hint 列表。
 */
function buildWikiNavHints(opts) {
    var intent = detectWikiNavIntent(opts.query);
    var domains = detectDomains(opts.query);
    var expandedTerms = expandQueryTerms(opts.query);
    var rows = parseCoverageTable(opts.homeMd);
    var scored = rows
        .map(function (r) { return ({
        r: r,
        score: scoreCoverageRow(r, opts.query, domains, expandedTerms),
    }); })
        .filter(function (x) { return x.score >= 8; })
        .sort(function (a, b) { return b.score - a.score; });
    var picked = scored.length > 0
        ? scored.slice(0, 6).map(function (x) { return x.r; })
        : rows
            .filter(function (r) {
            return domains.some(function (d) {
                return "".concat(r.topic, " ").concat(r.wikiPaths.join(" ")).toLowerCase().includes(d);
            });
        })
            .slice(0, 3);
    var hintSet = new Map();
    var add = function (raw, bonus) {
        if (bonus === void 0) { bonus = 0; }
        var h = raw.trim();
        if (!h || h.includes("*"))
            return;
        var pri = wikiPathNavPriority(h, intent) + bonus;
        var prev = hintSet.get(h);
        if (prev == null || pri < prev)
            hintSet.set(h, pri);
    };
    add("llm-wiki/wiki/00-Home", -5);
    add("00-Home", -5);
    // 同义词偏好路径：直接置顶（对齐 Hermes 定向检索）
    for (var _i = 0, _a = preferPathHintsForQuery(opts.query); _i < _a.length; _i++) {
        var hint = _a[_i];
        add(hint, -25);
    }
    for (var _b = 0, picked_1 = picked; _b < picked_1.length; _b++) {
        var row = picked_1[_b];
        for (var _c = 0, _d = row.wikiPaths; _c < _d.length; _c++) {
            var w = _d[_c];
            // 覆盖表一行常挂十几条双链：只保留与问题相关的
            var rel = scoreDocAgainstQuery(w, w, opts.query);
            if (rel >= 10)
                add(w, Math.max(-5, 15 - Math.min(rel, 40)));
        }
        for (var _e = 0, _f = row.sourcePaths; _e < _f.length; _e++) {
            var s = _f[_e];
            var rel = scoreDocAgainstQuery(s, s, opts.query);
            if (rel >= 10)
                add(s, -15);
        }
    }
    var _loop_1 = function (d) {
        var alias = exports.DOMAIN_ALIASES.find(function (x) { return x.id === d; });
        for (var _l = 0, _m = (alias === null || alias === void 0 ? void 0 : alias.mapHints) || [d]; _l < _m.length; _l++) {
            var hint = _m[_l];
            add("llm-wiki/wiki/01-\u9886\u57DF\u5730\u56FE/".concat(hint), 5);
        }
    };
    for (var _g = 0, domains_2 = domains; _g < domains_2.length; _g++) {
        var d = domains_2[_g];
        _loop_1(d);
    }
    if (intent === "query") {
        add("llm-wiki/wiki/70-查询沉淀", -2);
    }
    else if (intent === "fault") {
        add("llm-wiki/wiki/05-故障排查", -2);
    }
    else if (intent === "rule") {
        add("llm-wiki/wiki/04-规则索引", -2);
    }
    // 扩展词本身也作为路径/标题检索 hint
    for (var _h = 0, _j = expandedTerms.slice(0, 12); _h < _j.length; _h++) {
        var t = _j[_h];
        if (t.length >= 2)
            add(t, 30);
    }
    var sorted = __spreadArray([], hintSet.entries(), true).sort(function (a, b) { return a[1] - b[1]; })
        .map(function (_a) {
        var h = _a[0];
        return h;
    });
    var steps = new Set(["domain", "home"]);
    if (picked.length)
        steps.add("coverage");
    for (var _k = 0, sorted_1 = sorted; _k < sorted_1.length; _k++) {
        var h = sorted_1[_k];
        steps.add(classifyWikiNavStep(h));
    }
    return {
        domains: domains,
        intent: intent,
        hints: sorted.slice(0, 50),
        steps: __spreadArray([], steps, true),
        matchedTopics: picked.map(function (p) { return p.topic; }).slice(0, 8),
        expandedTerms: expandedTerms,
    };
}
function intentLabel(intent) {
    if (intent === "query")
        return "SQL/查询";
    if (intent === "fault")
        return "排障";
    if (intent === "rule")
        return "规则/逻辑";
    return "综合";
}

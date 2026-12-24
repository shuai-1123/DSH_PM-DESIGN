"use strict";
/**
 * 知识库分类规范（对齐桌面 608base / ai-knowledge 的 sources 层）。
 * 旧 kind（backend/database/module/note）读出时会归一化到新分类。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.KNOWLEDGE_FRONTMATTER_HINT = exports.KNOWLEDGE_KIND_META = exports.KNOWLEDGE_KINDS = void 0;
exports.normalizeKnowledgeKind = normalizeKnowledgeKind;
exports.knowledgeKindLabel = knowledgeKindLabel;
exports.classifyPathToKind = classifyPathToKind;
exports.KNOWLEDGE_KINDS = [
    "inbox",
    "arch",
    "business",
    "ddl",
    "requirements",
    "delivery",
    "ops",
    "tools",
    "wiki",
    "note",
];
exports.KNOWLEDGE_KIND_META = {
    inbox: {
        id: "inbox",
        label: "待整理",
        sourceDir: "sources/inbox",
        description: "新资料入口，尚未分类",
        corpusOrder: 80,
    },
    arch: {
        id: "arch",
        label: "架构 / 接口",
        sourceDir: "sources/arch",
        description: "架构、服务地图、接口、调用链、项目结构",
        corpusOrder: 30,
    },
    business: {
        id: "business",
        label: "业务规则",
        sourceDir: "sources/business",
        description: "业务域、规则、产品行为、运营口径",
        corpusOrder: 20,
    },
    ddl: {
        id: "ddl",
        label: "数据库",
        sourceDir: "sources/ddl",
        description: "DDL、表结构、字段说明、SQL 口径",
        corpusOrder: 40,
    },
    requirements: {
        id: "requirements",
        label: "需求 / PRD",
        sourceDir: "sources/requirements",
        description: "PRD、需求说明、产品草稿",
        corpusOrder: 10,
    },
    delivery: {
        id: "delivery",
        label: "交付文档",
        sourceDir: "sources/delivery-docs",
        description: "技术方案、任务分解、测试用例、交付归档",
        corpusOrder: 50,
    },
    ops: {
        id: "ops",
        label: "运维排障",
        sourceDir: "sources/ops",
        description: "SOP、部署、排障、值班手册",
        corpusOrder: 60,
    },
    tools: {
        id: "tools",
        label: "工具说明",
        sourceDir: "sources/tools",
        description: "工具手册、AI 辅助、集成说明",
        corpusOrder: 70,
    },
    wiki: {
        id: "wiki",
        label: "Wiki 摘要",
        sourceDir: "llm-wiki/wiki",
        description: "608base llm-wiki 中已整理的摘要与索引（有来源支撑）",
        corpusOrder: 15,
    },
    note: {
        id: "note",
        label: "其它文档",
        sourceDir: "sources/inbox",
        description: "未归入上述分类的普通文档",
        corpusOrder: 90,
    },
};
/** 旧版 kind → 新分类 */
var LEGACY_KIND_MAP = {
    backend: "arch",
    database: "ddl",
    module: "business",
    note: "note",
};
function normalizeKnowledgeKind(raw) {
    var k = String(raw || "")
        .trim()
        .toLowerCase();
    if (!k)
        return "note";
    if (exports.KNOWLEDGE_KINDS.includes(k)) {
        return k;
    }
    return LEGACY_KIND_MAP[k] || "note";
}
function knowledgeKindLabel(raw) {
    var id = normalizeKnowledgeKind(raw);
    return exports.KNOWLEDGE_KIND_META[id].label;
}
/**
 * 根据相对路径判断属于 608base 哪一类。
 * 支持：sources/arch/...、arch/oms/...、ai-knowledge/sources/...
 */
function classifyPathToKind(relativePath) {
    var p = relativePath.replace(/\\/g, "/").toLowerCase();
    // 608base 知识层（摘要），与 sources 并列
    if (/(^|\/)llm-wiki\/wiki(\/|$)/.test(p) || /(^|\/)llm-wiki\/outputs(\/|$)/.test(p)) {
        return /(^|\/)llm-wiki\/wiki(\/|$)/.test(p) ? "wiki" : null;
    }
    var hit = function (seg) {
        return new RegExp("(^|/)".concat(seg, "(/|$)")).test(p) ||
            new RegExp("(^|/)sources/".concat(seg, "(/|$)")).test(p);
    };
    // 先匹配更长的目录名，避免被短词误伤
    if (hit("delivery-docs"))
        return "delivery";
    if (hit("requirements"))
        return "requirements";
    if (hit("inbox"))
        return "inbox";
    if (hit("business"))
        return "business";
    if (hit("arch"))
        return "arch";
    if (hit("ddl"))
        return "ddl";
    if (hit("ops"))
        return "ops";
    if (hit("tools"))
        return "tools";
    if (hit("assets"))
        return "inbox";
    if (hit("delivery"))
        return "delivery";
    return null;
}
/** 知识库文档建议 frontmatter（对齐 608base） */
exports.KNOWLEDGE_FRONTMATTER_HINT = "---\ntitle: \"\"\nsource_type: \"arch|business|ddl|requirement|delivery|ops|tool\"\nsystem: \"\"\nowner: \"\"\nsource_date: \"YYYY-MM-DD\"\nupdated: \"YYYY-MM-DD\"\ndata_class: \"public|internal|confidential\"\nstatus: \"active|draft|deprecated|needs-review\"\n---";

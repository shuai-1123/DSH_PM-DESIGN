"use strict";
/**
 * 将知识库来源文件夹解析为草稿（不写库）。
 * 支持两类：
 * 1) 608base / ai-knowledge 的 sources/**（按路径分类）
 * 2) Java 开发仓库（接口 / 表结构 / docs）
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
exports.isSourcesKnowledgeFile = isSourcesKnowledgeFile;
exports.shouldIncludeDevFile = shouldIncludeDevFile;
exports.parseDevBundle = parseDevBundle;
var knowledgeKinds_js_1 = require("./knowledgeKinds.js");
var SKIP_DIR_RE = /(^|\/)(\.git|target|\.idea|node_modules|agent-code-gen|agent-starter|workflows|llm-wiki\/outputs)(\/|$)/i;
var SOURCE_TEXT_RE = /\.(md|markdown|txt|text|sql|yml|yaml|json)$/i;
function normalizePath(p) {
    return p.replace(/\\/g, "/").replace(/^\.\//, "");
}
/** 去掉路径里的 ruze(1)、dao(1) 等噪声 */
function cleanPathNoise(p) {
    return p.replace(/\(\d+\)/g, "");
}
function basename(p) {
    var parts = normalizePath(p).split("/");
    return parts[parts.length - 1] || p;
}
function parentDirName(p) {
    var parts = normalizePath(p).split("/").filter(Boolean);
    if (parts.length < 2)
        return "";
    return parts[parts.length - 2];
}
function stripExt(name) {
    return name.replace(/\.[^.]+$/, "");
}
/** 从文件名推 featureKey：StoreFeedbackController → StoreFeedback */
function featureFromFile(name) {
    return stripExt(basename(name)).replace(/(Controller|FeignController|FeignClient|ServiceImpl|Service|Repository|Mapper|DO|Req|Resp|DTO)$/i, "");
}
function domainFromPath(rel) {
    var p = cleanPathNoise(normalizePath(rel));
    var markers = [
        "/controller/controller/",
        "/model/entity/",
        "/mapper/",
        "/service/",
        "/repository/",
        "/model/dto/",
        "/model/req/",
        "/model/resp/",
    ];
    for (var _i = 0, markers_1 = markers; _i < markers_1.length; _i++) {
        var m = markers_1[_i];
        var i = p.toLowerCase().indexOf(m);
        if (i >= 0) {
            var rest = p.slice(i + m.length);
            var seg = rest.split("/")[0];
            if (seg && !seg.includes("."))
                return seg;
        }
    }
    var m2 = p.match(/\/resources\/mapper\/([^/]+)\//i);
    if (m2)
        return m2[1];
    return "";
}
function moduleLabel(rel, featureKey) {
    var domain = domainFromPath(rel);
    if (domain && featureKey)
        return "".concat(domain, "/").concat(featureKey);
    if (featureKey)
        return featureKey;
    if (domain)
        return domain;
    return parentDirName(rel) || "未分类";
}
function isDocsPath(rel) {
    return /(^|\/)docs(\/|$)/i.test(normalizePath(rel));
}
/** 从 608base sources / wiki 路径取系统/业务子目录 */
function systemFromSourcesPath(rel) {
    var parts = cleanPathNoise(normalizePath(rel)).split("/").filter(Boolean);
    var lower = parts.map(function (x) { return x.toLowerCase(); });
    var wikiAt = lower.findIndex(function (x, i) { return x === "wiki" && lower[i - 1] === "llm-wiki"; });
    if (wikiAt >= 0) {
        var next = parts[wikiAt + 1];
        if (next && !next.includes("."))
            return next;
        return "wiki";
    }
    var markers = [
        "inbox",
        "arch",
        "business",
        "ddl",
        "requirements",
        "delivery-docs",
        "delivery",
        "ops",
        "tools",
        "assets",
    ];
    for (var i = 0; i < parts.length; i++) {
        var seg = parts[i].toLowerCase();
        if (markers.includes(seg)) {
            var next = parts[i + 1];
            if (next && !next.includes("."))
                return next;
            return "";
        }
    }
    return parentDirName(rel) || "";
}
function parseFrontmatterSystem(content) {
    var m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!m)
        return "";
    var sys = m[1].match(/^system:\s*["']?([^"'\n#]+)/m);
    return ((sys === null || sys === void 0 ? void 0 : sys[1]) || "").trim();
}
/** 是否为 608base sources / wiki 风格可导入文件 */
function isSourcesKnowledgeFile(relativePath) {
    var p = normalizePath(relativePath);
    if (SKIP_DIR_RE.test(p))
        return false;
    if (!SOURCE_TEXT_RE.test(p))
        return false;
    // 跳过明显无知识价值的二进制旁路
    if (/\.(png|jpe?g|gif|webp|pdf|zip)$/i.test(p))
        return false;
    return (0, knowledgeKinds_js_1.classifyPathToKind)(p) != null;
}
function shouldIncludeDevFile(relativePath) {
    var p = normalizePath(relativePath);
    if (SKIP_DIR_RE.test(p))
        return false;
    if (isSourcesKnowledgeFile(p))
        return true;
    if (/Test\.java$/i.test(p))
        return false;
    if (/pom\.xml$/i.test(p))
        return false;
    if (/logback/i.test(p) || /bootstrap-/i.test(p))
        return false;
    // Java 仓库：只收对产品有用的高价值文件
    if (/Controller\.java$/i.test(p) && !/FeignController\.java$/i.test(p)) {
        return true;
    }
    if (/FeignClient\.java$/i.test(p))
        return true;
    if (/\/model\/entity\/.*DO\.java$/i.test(cleanPathNoise(p)))
        return true;
    if (/\.sql$/i.test(p))
        return true;
    if (/\/resources\/mapper\/.*\.xml$/i.test(p))
        return true;
    if (isDocsPath(p) && /\.(sql|yml|yaml|md|txt)$/i.test(p))
        return true;
    return false;
}
/** Java / docs 路径 → 新分类 */
function classifyJava(rel) {
    var p = cleanPathNoise(normalizePath(rel)).toLowerCase();
    if (isDocsPath(p)) {
        if (/\.sql$/.test(p))
            return "ddl";
        return "business";
    }
    if (/controller\.java$/.test(p) && !/feigncontroller\.java$/.test(p)) {
        return "arch";
    }
    if (/feignclient\.java$/.test(p))
        return "arch";
    if (/\/model\/(req|resp|dto)\//.test(p))
        return "arch";
    if (/entity\/.*do\.java$/.test(p))
        return "ddl";
    if (/\.sql$/.test(p))
        return "ddl";
    if (/\/resources\/mapper\/.*\.xml$/.test(p))
        return "ddl";
    return null;
}
function extractClassJavadoc(src) {
    var m = src.match(/\/\*\*([\s\S]*?)\*\/\s*(?:@\w[\s\S]*?)*\s*public\s+class/);
    if (!m)
        return "";
    return m[1]
        .split("\n")
        .map(function (l) { return l.replace(/^\s*\*\s?/, "").trim(); })
        .filter(function (l) { return l && !l.startsWith("@"); })
        .join(" ")
        .trim();
}
function extractRequestMappings(src) {
    var _a;
    var classPath = ((_a = src.match(/@RequestMapping\s*\(\s*(?:value\s*=\s*)?["']([^"']+)["']/)) === null || _a === void 0 ? void 0 : _a[1]) ||
        "";
    var out = [];
    var mapRe = /@(Get|Post|Put|Delete|Patch)Mapping\s*\(\s*(?:value\s*=\s*)?["']([^"']*)["']/g;
    var map;
    while ((map = mapRe.exec(src))) {
        var before = src.slice(Math.max(0, map.index - 400), map.index);
        var javadocStart = before.lastIndexOf("/**");
        var comment = "";
        if (javadocStart >= 0) {
            var tail = before.slice(javadocStart);
            var cm = tail.match(/^\/\*\*([\s\S]*?)\*\//);
            if (cm) {
                comment = cm[1]
                    .split("\n")
                    .map(function (l) { return l.replace(/^\s*\*\s?/, "").trim(); })
                    .filter(function (l) { return l && !l.startsWith("@"); })
                    .join(" ")
                    .trim();
            }
        }
        var after = src.slice(map.index, map.index + 500);
        var nameM = after.match(/(?:public|protected)\s+[\w.<>,\s\[\]]+\s+(\w+)\s*\(/);
        if (!nameM)
            continue;
        var method = map[1].toUpperCase();
        var sub = map[2] || "";
        var full = "".concat(classPath).concat(sub.startsWith("/") || !sub ? sub : "/".concat(sub)) ||
            classPath ||
            "/";
        out.push({ method: method, path: full || "/", name: nameM[1], comment: comment });
    }
    return out;
}
function extractTableName(src) {
    var _a, _b;
    return (((_a = src.match(/@TableName\s*\(\s*["']([^"']+)["']/)) === null || _a === void 0 ? void 0 : _a[1]) ||
        ((_b = src.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?/i)) === null || _b === void 0 ? void 0 : _b[1]) ||
        "");
}
function extractDoFields(src) {
    var fields = [];
    var re = /(?:\/\*\*([\s\S]*?)\*\/\s*)?(?:private|protected)\s+([\w.<>,\s\[\]]+?)\s+(\w+)\s*;/g;
    var m;
    while ((m = re.exec(src))) {
        var comment = (m[1] || "")
            .split("\n")
            .map(function (l) { return l.replace(/^\s*\*\s?/, "").trim(); })
            .filter(function (l) { return l && !l.startsWith("@"); })
            .join(" ")
            .trim();
        var type = m[2].replace(/\s+/g, " ").trim();
        var name_1 = m[3];
        if (name_1 === "serialVersionUID")
            continue;
        fields.push({ name: name_1, type: type, comment: comment });
    }
    return fields;
}
function buildBackendMarkdown(rel, src, featureKey, moduleName) {
    var javadoc = extractClassJavadoc(src);
    var apis = extractRequestMappings(src);
    var lines = [
        "# ".concat(featureKey || basename(rel), "\uFF08\u67B6\u6784 / \u63A5\u53E3\uFF09"),
        "",
        "- \u6A21\u5757\uFF1A".concat(moduleName),
        "- \u6765\u6E90\uFF1A`".concat(rel, "`"),
        javadoc ? "- \u8BF4\u660E\uFF1A".concat(javadoc) : "",
        "",
    ].filter(Boolean);
    if (apis.length) {
        lines.push("## 接口列表", "");
        for (var _i = 0, apis_1 = apis; _i < apis_1.length; _i++) {
            var a = apis_1[_i];
            lines.push("### ".concat(a.method, " `").concat(a.path, "`"));
            lines.push("- \u65B9\u6CD5\u540D\uFF1A`".concat(a.name, "`"));
            if (a.comment)
                lines.push("- \u8BF4\u660E\uFF1A".concat(a.comment));
            lines.push("");
        }
    }
    else if (/FeignClient/i.test(basename(rel))) {
        lines.push("## Feign 客户端", "");
        var feignPaths = __spreadArray([], src.matchAll(/@(Get|Post|Put|Delete|Patch)Mapping\s*\(\s*(?:value\s*=\s*)?["']([^"']+)["']/g), true);
        for (var _a = 0, feignPaths_1 = feignPaths; _a < feignPaths_1.length; _a++) {
            var fm = feignPaths_1[_a];
            lines.push("- ".concat(fm[1].toUpperCase(), " `").concat(fm[2], "`"));
        }
        lines.push("");
    }
    else {
        lines.push("## 原文摘要", "", "```java", src.slice(0, 3500), "```", "");
    }
    return lines.join("\n");
}
function buildDatabaseMarkdown(rel, src, featureKey, moduleName) {
    var table = extractTableName(src);
    var lines = [
        "# ".concat(featureKey || basename(rel), "\uFF08\u6570\u636E\u5E93\uFF09"),
        "",
        "- \u6A21\u5757\uFF1A".concat(moduleName),
        "- \u6765\u6E90\uFF1A`".concat(rel, "`"),
        table ? "- \u8868\u540D\uFF1A`".concat(table, "`") : "",
        "",
    ].filter(Boolean);
    if (/\.java$/i.test(rel)) {
        var fields = extractDoFields(src);
        var javadoc = extractClassJavadoc(src);
        if (javadoc)
            lines.push("> ".concat(javadoc), "");
        if (fields.length) {
            lines.push("## 字段", "");
            lines.push("| 字段 | 类型 | 说明 |");
            lines.push("| --- | --- | --- |");
            for (var _i = 0, fields_1 = fields; _i < fields_1.length; _i++) {
                var f = fields_1[_i];
                lines.push("| ".concat(f.name, " | ").concat(f.type, " | ").concat(f.comment || "—", " |"));
            }
            lines.push("");
        }
    }
    else if (/\.sql$/i.test(rel)) {
        lines.push("## SQL", "", "```sql", src.trim().slice(0, 12000), "```", "");
    }
    else if (/\.xml$/i.test(rel)) {
        lines.push("## Mapper XML 摘要", "", "```xml", src.slice(0, 4000), "```", "");
    }
    else {
        lines.push("```", src.slice(0, 4000), "```");
    }
    return lines.join("\n");
}
function buildModuleMarkdown(rel, src, moduleName) {
    var file = basename(rel);
    var lines = [
        "# ".concat(moduleName, " \u00B7 ").concat(file),
        "",
        "- \u529F\u80FD\u6A21\u5757\uFF1A".concat(moduleName),
        "- \u6765\u6E90\uFF1A`".concat(rel, "`"),
        "",
    ];
    if (/\.sql$/i.test(file)) {
        lines.push("## SQL", "", "```sql", src.trim().slice(0, 12000), "```");
    }
    else if (/\.ya?ml$/i.test(file)) {
        lines.push("## 配置", "", "```yaml", src.trim().slice(0, 8000), "```");
    }
    else {
        lines.push(src.trim().slice(0, 10000));
    }
    return lines.join("\n");
}
function buildSourcesMarkdown(rel, src, kind, moduleName) {
    var label = (0, knowledgeKinds_js_1.knowledgeKindLabel)(kind);
    var file = basename(rel);
    var trimmed = src.trim();
    // ddl/*.json 表结构：转成可读 Markdown
    if (/\.json$/i.test(rel) && (kind === "ddl" || kind === "arch" || kind === "business")) {
        var asTable = buildDdlJsonMarkdown(rel, trimmed, moduleName);
        if (asTable)
            return asTable;
    }
    // 已有 frontmatter / 标题的文档尽量原样保留
    if (/^---\r?\n/.test(trimmed) || /^#\s+/m.test(trimmed.slice(0, 200))) {
        return trimmed.slice(0, 50000);
    }
    return [
        "# ".concat(stripExt(file)),
        "",
        "- \u5206\u7C7B\uFF1A".concat(label),
        moduleName ? "- \u7CFB\u7EDF / \u6A21\u5757\uFF1A".concat(moduleName) : "",
        "- \u6765\u6E90\uFF1A`".concat(rel, "`"),
        "",
        trimmed.slice(0, 48000),
    ]
        .filter(Boolean)
        .join("\n");
}
/** 把 608base ddl/erp 下的表结构 JSON 转成产品可读 Markdown */
function buildDdlJsonMarkdown(rel, raw, moduleName) {
    try {
        var j = JSON.parse(raw);
        if (!j || (typeof j !== "object") || (!j.table && !Array.isArray(j.fields))) {
            // 非表结构 JSON：仍保留原文摘要
            return [
                "# ".concat(stripExt(basename(rel)), "\uFF08JSON\uFF09"),
                "",
                "- \u6A21\u5757\uFF1A".concat(moduleName || "—"),
                "- \u6765\u6E90\uFF1A`".concat(rel, "`"),
                "",
                "```json",
                raw.slice(0, 12000),
                "```",
            ].join("\n");
        }
        var table = j.table || stripExt(basename(rel));
        var lines = [
            "# \u8868 `".concat(table, "`"),
            "",
            "- \u57DF / \u7CFB\u7EDF\uFF1A".concat(j.domain || moduleName || "—"),
            "- \u6A21\u5757\uFF1A".concat(j.module || moduleName || "—"),
            j.primary_key ? "- \u4E3B\u952E\uFF1A`".concat(j.primary_key, "`") : "",
            j.business_object ? "- \u4E1A\u52A1\u5BF9\u8C61\uFF1A".concat(j.business_object) : "",
            j.description ? "- \u8BF4\u660E\uFF1A".concat(j.description) : "",
            "- \u6765\u6E90\uFF1A`".concat(rel, "`"),
            "",
        ].filter(Boolean);
        if (Array.isArray(j.fields) && j.fields.length) {
            lines.push("## 字段", "", "| 字段 | 类型 | 说明 |", "| --- | --- | --- |");
            for (var _i = 0, _a = j.fields.slice(0, 200); _i < _a.length; _i++) {
                var f = _a[_i];
                var name_2 = f.name || "—";
                var type = f.type || "—";
                var comment = String(f.comment || "—")
                    .replace(/<\/?p>/gi, " ")
                    .replace(/@\w+/g, " ")
                    .replace(/\s+/g, " ")
                    .trim()
                    .slice(0, 120);
                if (f.enum_values && Object.keys(f.enum_values).length) {
                    var ev = Object.entries(f.enum_values)
                        .map(function (_a) {
                        var k = _a[0], v = _a[1];
                        return "".concat(k, "=").concat(v);
                    })
                        .join("；");
                    comment = "".concat(comment, "\uFF08\u679A\u4E3E\uFF1A").concat(ev, "\uFF09").slice(0, 160);
                }
                lines.push("| ".concat(name_2, " | ").concat(type, " | ").concat(comment || "—", " |"));
            }
            lines.push("");
        }
        if (Array.isArray(j.agent_notes) && j.agent_notes.length) {
            lines.push("## 备注", "");
            for (var _b = 0, _c = j.agent_notes.slice(0, 8); _b < _c.length; _b++) {
                var n = _c[_b];
                lines.push("- ".concat(n));
            }
            lines.push("");
        }
        return lines.join("\n");
    }
    catch (_d) {
        return null;
    }
}
/**
 * 解析一批文件 → 知识库草稿（不写库）
 */
function parseDevBundle(files) {
    var skipped = 0;
    var drafts = [];
    for (var _i = 0, files_1 = files; _i < files_1.length; _i++) {
        var f = files_1[_i];
        var rel = normalizePath(f.relativePath || "");
        if (!rel || !shouldIncludeDevFile(rel)) {
            skipped += 1;
            continue;
        }
        var contentRaw = String(f.content || "");
        if (!contentRaw.trim()) {
            skipped += 1;
            continue;
        }
        if (contentRaw.length > 400000) {
            skipped += 1;
            continue;
        }
        var sourcesKind = isSourcesKnowledgeFile(rel)
            ? (0, knowledgeKinds_js_1.classifyPathToKind)(rel)
            : null;
        if (sourcesKind) {
            var fromFm = parseFrontmatterSystem(contentRaw);
            var moduleName_1 = fromFm || systemFromSourcesPath(rel) || parentDirName(rel) || "";
            var titleBase = stripExt(basename(rel)) || basename(rel);
            var featureFolder = parentDirName(rel);
            // 交付文档多在「系统/需求名/技术方案.md」：标题必须带上需求名，否则全叫「技术方案」搜不到
            var title_1 = void 0;
            if (sourcesKind === "delivery" &&
                featureFolder &&
                featureFolder !== moduleName_1 &&
                !/\.(md|sql|json)$/i.test(featureFolder)) {
                title_1 = "[".concat((0, knowledgeKinds_js_1.knowledgeKindLabel)(sourcesKind), "] ").concat(moduleName_1 ? "".concat(moduleName_1, " \u00B7 ") : "").concat(featureFolder, " \u00B7 ").concat(titleBase);
            }
            else if (sourcesKind === "wiki" && moduleName_1 && moduleName_1 !== "wiki") {
                title_1 = "[".concat((0, knowledgeKinds_js_1.knowledgeKindLabel)(sourcesKind), "] ").concat(moduleName_1, " \u00B7 ").concat(titleBase);
            }
            else {
                title_1 = "[".concat((0, knowledgeKinds_js_1.knowledgeKindLabel)(sourcesKind), "] ").concat(moduleName_1 ? "".concat(moduleName_1, " \u00B7 ") : "").concat(titleBase);
            }
            drafts.push({
                title: title_1,
                relativePath: rel,
                kind: sourcesKind,
                moduleName: moduleName_1,
                featureKey: sourcesKind === "delivery" && featureFolder
                    ? featureFolder
                    : moduleName_1 || titleBase,
                content: buildSourcesMarkdown(rel, contentRaw, sourcesKind, moduleName_1),
            });
            continue;
        }
        var kind = classifyJava(rel);
        if (!kind) {
            skipped += 1;
            continue;
        }
        var featureKey = featureFromFile(rel);
        var moduleName = void 0;
        if (isDocsPath(rel)) {
            var parts = cleanPathNoise(rel).split("/");
            var di = parts.findIndex(function (x) { return x.toLowerCase() === "docs"; });
            moduleName =
                di >= 0 && parts[di + 1] ? parts[di + 1] : parentDirName(rel) || "docs";
        }
        else {
            moduleName = moduleLabel(rel, featureKey);
        }
        var content = void 0;
        var title = void 0;
        if (kind === "arch") {
            content = buildBackendMarkdown(rel, contentRaw, featureKey, moduleName);
            title = "[\u67B6\u6784 / \u63A5\u53E3] ".concat(moduleName);
        }
        else if (kind === "ddl") {
            content = buildDatabaseMarkdown(rel, contentRaw, featureKey || basename(rel), moduleName);
            title = "[\u6570\u636E\u5E93] ".concat(moduleName, " \u00B7 ").concat(basename(rel));
        }
        else {
            content = buildModuleMarkdown(rel, contentRaw, moduleName);
            title = "[\u4E1A\u52A1\u89C4\u5219] ".concat(moduleName, " \u00B7 ").concat(basename(rel));
        }
        drafts.push({
            title: title,
            relativePath: rel,
            kind: kind,
            moduleName: moduleName,
            featureKey: featureKey || moduleName,
            content: content,
        });
    }
    return { drafts: drafts, skipped: skipped };
}

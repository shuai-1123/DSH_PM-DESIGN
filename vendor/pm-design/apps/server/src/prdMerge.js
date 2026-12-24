"use strict";
/**
 * 按影响范围标题合并 PRD：只替换指定章节，其余保持原文。
 * 用于「当页原型生成 PRD」等限定范围生成，避免模型整份重写覆盖其它章节。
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
exports.listPrdSections = listPrdSections;
exports.extractGeneratedScopeChapter = extractGeneratedScopeChapter;
exports.mergePrdByScopeTitles = mergePrdByScopeTitles;
exports.reorderPrdByScopeTitles = reorderPrdByScopeTitles;
exports.normalizeBoundPrdHeadings = normalizeBoundPrdHeadings;
exports.ensureScopedPrdHeading = ensureScopedPrdHeading;
function stripTitle(s) {
    return String(s || "")
        .replace(/[#*_`]/g, "")
        .replace(/^[一二三四五六七八九十百零]+[、,.．]\s*/, "")
        .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
        .replace(/^(?:设计一个|实现|新增|添加|开发|优化|完善)\s*/i, "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "");
}
function headingLevel(line) {
    var m = line.match(/^(#{1,6})\s+/);
    return m ? m[1].length : 0;
}
function isMetaPrdSectionTitle(title) {
    var t = stripTitle(title);
    return /^(背景|目标|影响范围|产品解决方案|功能说明|数据需求|数据统计|风险|待决|需求背景|需求清单|需求流程|方案评估|业务背景|用户与场景|全局规则|业务流程图|流程说明|单据说明|方案取舍|一句话|补充说明|修订记录|版本说明|目录|概述|摘要|验收标准|非功能|术语|附录)/.test(t);
}
function isSubSectionTitle(body) {
    return /^(功能入口|功能列表|查询条件|操作说明|表单说明|数据状态说明|数据状态|规则说明|异常处理|字段说明|交互说明|业务流程图)/.test(String(body || "").trim());
}
/** Markdown ## / ### 章节 */
function listMarkdownPrdSections(md) {
    var lines = String(md || "").split(/\r?\n/);
    var hits = [];
    for (var i = 0; i < lines.length; i++) {
        var m = lines[i].match(/^(#{2,3})\s+(.+?)\s*$/);
        if (!m)
            continue;
        var level = m[1].length;
        var title = m[2].trim();
        var end = lines.length;
        for (var j = i + 1; j < lines.length; j++) {
            var lvl = headingLevel(lines[j]);
            if (lvl > 0 && lvl <= level) {
                end = j;
                break;
            }
        }
        hits.push({
            headingLine: lines[i],
            title: title,
            level: level,
            start: i,
            end: end,
            markdown: lines.slice(i, end).join("\n").trim(),
        });
    }
    return hits;
}
/** 纯文本「四、排期看板主页」一级章（不含 1、功能入口 小节） */
function listPlainPrdPageSections(md) {
    var lines = String(md || "").split(/\r?\n/);
    var starts = [];
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        var cn = line.match(/^([一二三四五六七八九十百零]+)[、.．]\s*(.+?)\s*$/);
        if (!cn)
            continue;
        var body = cn[2].trim();
        if (isMetaPrdSectionTitle(body) || isSubSectionTitle(body))
            continue;
        starts.push({ index: i, rawTitle: "".concat(cn[1], "\u3001").concat(body) });
    }
    if (!starts.length)
        return [];
    var hits = [];
    var seen = new Set();
    for (var i = 0; i < starts.length; i++) {
        var cur = starts[i];
        var end = i + 1 < starts.length ? starts[i + 1].index : lines.length;
        var key = stripTitle(cur.rawTitle);
        if (!key || seen.has(key))
            continue;
        seen.add(key);
        hits.push({
            headingLine: lines[cur.index],
            title: cur.rawTitle,
            level: 2,
            start: cur.index,
            end: end,
            markdown: lines.slice(cur.index, end).join("\n").trim(),
            plain: true,
        });
    }
    return hits;
}
/** 找出文档中所有可匹配章节（优先 ##；无页面级 ## 时用纯文本一级章） */
function listPrdSections(md) {
    var mdHits = listMarkdownPrdSections(md);
    var hasPageMd = mdHits.some(function (s) { return s.level === 2 && !isMetaPrdSectionTitle(s.title); });
    if (hasPageMd)
        return mdHits;
    var plain = listPlainPrdPageSections(md);
    return plain.length ? plain : mdHits;
}
function findSectionByTitle(sections, wantTitle) {
    var want = stripTitle(wantTitle);
    if (!want)
        return null;
    var exact = sections.find(function (s) { return stripTitle(s.title) === want; });
    if (exact)
        return exact;
    // 旧数据仅允许“页 / 页面”后缀差异，并且必须唯一。禁止 contains
    // 模糊命中，避免同名前缀的两个影响范围互相覆盖。
    var legacyKey = function (title) {
        return stripTitle(title).replace(/(?:页面|页)$/u, "");
    };
    var wantLegacy = legacyKey(wantTitle);
    var legacyHits = sections.filter(function (section) { return legacyKey(section.title) === wantLegacy; });
    return legacyHits.length === 1 ? legacyHits[0] : null;
}
/**
 * 从生成稿中抽出与目标影响范围对应的章节正文（含标题行）。
 * 若生成稿只有一段无标题正文，则包成 ## 标题。
 */
function extractGeneratedScopeChapter(generated, scopeTitle) {
    var gen = String(generated || "").trim();
    if (!gen)
        return null;
    var sections = listPrdSections(gen);
    var hit = findSectionByTitle(sections, scopeTitle);
    if (hit)
        return hit.markdown.trim();
    var h2 = sections.filter(function (s) { return s.level === 2; });
    if (h2.length === 1 && stripTitle(h2[0].title) === stripTitle(scopeTitle)) {
        return h2[0].markdown.trim();
    }
    if (!sections.length) {
        return "## ".concat(scopeTitle, "\n\n").concat(gen).trim();
    }
    return null;
}
/**
 * 把 generated 中与 scopeTitles 对应的章节写回 existing，其它章节原样保留。
 */
function mergePrdByScopeTitles(existing, generated, scopeTitles) {
    var titles = (scopeTitles || [])
        .map(function (t) { return String(t || "").trim(); })
        .filter(Boolean);
    var base = String(existing || "");
    var gen = String(generated || "").trim();
    if (!titles.length)
        return gen || base;
    if (!base.trim())
        return gen;
    if (!gen)
        return base;
    var lines = base.split(/\r?\n/);
    var replacements = [];
    for (var _i = 0, titles_1 = titles; _i < titles_1.length; _i++) {
        var title = titles_1[_i];
        var chapter = extractGeneratedScopeChapter(gen, title);
        if (chapter)
            replacements.push({ title: title, chapter: chapter });
    }
    if (!replacements.length) {
        return base;
    }
    for (var _a = 0, replacements_1 = replacements; _a < replacements_1.length; _a++) {
        var _b = replacements_1[_a], title = _b.title, chapter = _b.chapter;
        var sections = listPrdSections(lines.join("\n"));
        var hit = findSectionByTitle(sections, title);
        var chapterLines = chapter.split(/\r?\n/);
        if (hit) {
            if (hit.plain) {
                // 保留纯文本标题行「四、页名」，去掉生成稿自带的 # / 序号标题
                if (chapterLines[0] &&
                    (/^#{1,6}\s+/.test(chapterLines[0]) ||
                        /^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*/.test(chapterLines[0].trim()))) {
                    chapterLines = chapterLines.slice(1);
                    while (chapterLines[0] === "")
                        chapterLines.shift();
                }
                chapterLines = __spreadArray([hit.headingLine], chapterLines, true);
            }
            else if (chapterLines[0] && /^#{2,3}\s+/.test(chapterLines[0])) {
                chapterLines[0] = "".concat("#".repeat(hit.level), " ").concat(hit.title);
            }
            else {
                chapterLines.unshift("".concat("#".repeat(hit.level), " ").concat(hit.title));
            }
            lines = __spreadArray(__spreadArray(__spreadArray([], lines.slice(0, hit.start), true), chapterLines, true), lines.slice(hit.end), true);
        }
        else {
            var feature = sections.find(function (s) {
                return /^(功能说明|页面功能|功能需求|核心功能)/.test(stripTitle(s.title));
            });
            var block = chapterLines[0] && /^#{2,3}\s+/.test(chapterLines[0])
                ? chapterLines
                : __spreadArray(["### ".concat(title), ""], chapterLines, true);
            if (feature && feature.level === 2 && !feature.plain) {
                lines = __spreadArray(__spreadArray(__spreadArray(__spreadArray([], lines.slice(0, feature.end), true), [
                    ""
                ], false), block.map(function (l, i) {
                    return i === 0 && /^##\s+/.test(l) ? l.replace(/^##\s+/, "### ") : l;
                }), true), lines.slice(feature.end), true);
            }
            else {
                lines = __spreadArray(__spreadArray(__spreadArray([], lines, true), [
                    ""
                ], false), block.map(function (l, i) {
                    return i === 0 && /^###\s+/.test(l) ? l.replace(/^###\s+/, "## ") : l;
                }), true);
            }
        }
    }
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
/**
 * 按影响范围顺序重排 PRD 中已匹配的 ## / ### 章节。
 * 与前端 apps/web/src/prdReorder.ts 行为对齐。
 */
function reorderPrdByScopeTitles(prd, orderedTitles) {
    var text = String(prd !== null && prd !== void 0 ? prd : "");
    var titles = (orderedTitles || [])
        .map(function (t) { return String(t || "").trim(); })
        .filter(Boolean);
    if (!text.trim() || titles.length < 2)
        return text;
    var sections = listPrdSections(text);
    var used = new Set();
    var orderedHits = [];
    for (var _i = 0, titles_2 = titles; _i < titles_2.length; _i++) {
        var title = titles_2[_i];
        var hit = findSectionByTitle(sections.filter(function (s) { return !used.has(s.start); }), title);
        if (!hit)
            continue;
        used.add(hit.start);
        orderedHits.push(hit);
    }
    if (orderedHits.length < 2)
        return text;
    var level = orderedHits[0].level;
    var levelHits = orderedHits.filter(function (h) { return h.level === level; });
    if (levelHits.length < 2)
        return text;
    var byPos = __spreadArray([], levelHits, true).sort(function (a, b) { return a.start - b.start; });
    var alreadyOrdered = byPos.every(function (h, i) { return h.start === levelHits[i].start; });
    if (alreadyOrdered)
        return text;
    var matchedStarts = new Set(byPos.map(function (h) { return h.start; }));
    var lines = text.split(/\r?\n/);
    var out = [];
    var i = 0;
    var emitted = false;
    while (i < lines.length) {
        if (matchedStarts.has(i)) {
            if (!emitted) {
                for (var k = 0; k < levelHits.length; k++) {
                    if (k > 0) {
                        if (out.length && out[out.length - 1] !== "")
                            out.push("");
                    }
                    out.push.apply(out, levelHits[k].markdown.split(/\r?\n/));
                }
                if (out.length && out[out.length - 1] !== "")
                    out.push("");
                emitted = true;
            }
            var hit = byPos.find(function (h) { return h.start === i; });
            i = hit ? hit.end : i + 1;
            continue;
        }
        out.push(lines[i]);
        i += 1;
    }
    var joined = out.join("\n").replace(/\n{3,}/g, "\n\n");
    var trimmed = joined.replace(/\s+$/g, "");
    return text.endsWith("\n") ? "".concat(trimmed, "\n") : trimmed;
}
/** Accept only explicit page-to-PRD bindings; never guess aliases by substring. */
function normalizeBoundPrdHeadings(markdown, scopeTitles, bindings) {
    var sections = listPrdSections(markdown);
    var replacements = new Map();
    var _loop_1 = function (target) {
        if (sections.some(function (s) { return stripTitle(s.title) === stripTitle(target); }))
            return "continue";
        var aliases = bindings.filter(function (b) { return stripTitle(b.prdTitle || '') === stripTitle(target); })
            .map(function (b) { return b.title || ''; }).filter(Boolean);
        var matches = sections.filter(function (s) { return aliases.some(function (a) { return stripTitle(a) === stripTitle(s.title); }); });
        if (matches.length !== 1)
            return "continue";
        var hit = matches[0];
        // Ambiguous page bindings must not redirect a chapter into another scope.
        var owners = new Set(bindings.filter(function (b) { return stripTitle(b.title || '') === stripTitle(hit.title); })
            .map(function (b) { return stripTitle(b.prdTitle || b.title || ''); }));
        if (owners.size !== 1 || !owners.has(stripTitle(target)))
            return "continue";
        replacements.set(hit.start, "".concat('#'.repeat(hit.level), " ").concat(target));
    };
    for (var _i = 0, scopeTitles_1 = scopeTitles; _i < scopeTitles_1.length; _i++) {
        var target = scopeTitles_1[_i];
        _loop_1(target);
    }
    return markdown.split(/\r?\n/).map(function (line, i) { var _a; return (_a = replacements.get(i)) !== null && _a !== void 0 ? _a : line; }).join('\n');
}
/**
 * Hermes 偶尔会把单影响范围章节写成「## 功能说明」或只输出 ### 小节。
 * 生成请求已明确绑定唯一 scope 时，可确定性恢复同名 ##；多 scope 时不猜。
 */
function ensureScopedPrdHeading(markdown, scopeTitles) {
    var source = String(markdown || "").trim();
    var titles = __spreadArray([], new Set((scopeTitles || []).map(function (item) { return String(item || "").trim(); }).filter(Boolean)), true);
    if (!source || titles.length !== 1)
        return markdown;
    var target = titles[0];
    var sections = listPrdSections(source);
    if (findSectionByTitle(sections, target))
        return markdown;
    var h2 = sections.filter(function (section) { return section.level === 2 && !section.plain; });
    var generic = h2.filter(function (section) {
        return /^(?:功能说明|页面功能|功能需求|核心功能|页面说明|详细需求)$/u.test(stripTitle(section.title));
    });
    var candidate = generic.length === 1 && h2.length === 1
        ? generic[0]
        : h2.length === 1
            ? h2[0]
            : null;
    if (candidate) {
        return source
            .split(/\r?\n/)
            .map(function (line, index) {
            return index === candidate.start ? "## ".concat(target) : line;
        })
            .join("\n");
    }
    // 只有三级小节或纯正文时，整段就是当前唯一影响范围的内容。
    // 去掉可选的文档总标题，避免 # PRD 被包进页面章节。
    if (h2.length === 0) {
        var body = source.replace(/^#\s+[^\n]+\n+/, "").trim();
        return "## ".concat(target, "\n\n").concat(body).trim();
    }
    return markdown;
}

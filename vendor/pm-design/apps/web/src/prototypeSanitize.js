"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findPrototypeHtmlDocumentStart = findPrototypeHtmlDocumentStart;
exports.findPrototypeSurfaceFragmentStart = findPrototypeSurfaceFragmentStart;
exports.stripPrototypeLeadingProse = stripPrototypeLeadingProse;
exports.isPrototypeProseWithoutHtml = isPrototypeProseWithoutHtml;
exports.stripInlinePrototypeThinking = stripInlinePrototypeThinking;
exports.dedupePrototypeSurfacesByScope = dedupePrototypeSurfacesByScope;
exports.repairStaleKanbanPrototypeScript = repairStaleKanbanPrototypeScript;
exports.cleanPrototypeHtmlForPreview = cleanPrototypeHtmlForPreview;
exports.stripMarkdownFenceBlocks = stripMarkdownFenceBlocks;
exports.extractBestPrototypeHtmlFromMessyArtifact = extractBestPrototypeHtmlFromMessyArtifact;
var prototypePages_1 = require("../../shared/prototypePages");
var prototypeOverlayOwnership_1 = require("./prototypeOverlayOwnership");
var prototypeAutoActionRepair_1 = require("./prototypeAutoActionRepair");
var parse5_1 = require("parse5");
/**
 * 原型内容消毒（前后端共用）：
 * - 去掉 artifact 前大段英文思考 / 说明，避免 iframe 把纯文本刷成「预览」
 * - 还原 JSON 过转义等由服务端 prototypeSanitize 继续处理
 */
/**
 * 定位真正可渲染的 HTML 文档起点。
 * 必须是「<!DOCTYPE html>…<html」成对，或独立的真实 `<html …>` 开标签；
 * 避免把说明文字里的 `<!DOCTYPE html>` 示例当成文档起点。
 */
function findPrototypeHtmlDocumentStart(content) {
    var src = String(content || "");
    // 真文档：DOCTYPE 后紧跟 <html
    var paired = src.match(/<!DOCTYPE\s+html[^>]*>\s*<html[\s>]/i);
    if (paired && paired.index != null)
        return paired.index;
    // 仅 <html lang=…> / <html>，且后面很快出现 head/body/screen（防散文误伤）
    var htmlRe = /<html(\s[^>]*)?>/gi;
    var m;
    while ((m = htmlRe.exec(src))) {
        var after = src.slice(m.index, m.index + 800);
        if (/<(head|body|section|div)\b/i.test(after))
            return m.index;
    }
    return -1;
}
/** 定位可合并的屏/弹窗片段起点（无整页壳时） */
function findPrototypeSurfaceFragmentStart(content) {
    var src = String(content || "");
    var pages = (0, prototypePages_1.parsePrototypePages)(src).pages.filter(function (page) { var _a; return !((_a = page.auto) === null || _a === void 0 ? void 0 : _a.dynamic) && page.start >= 0; });
    return pages.length ? Math.min.apply(Math, pages.map(function (page) { return page.start; })) : -1;
}
/** A fragment's CSS/scripts are part of its document, never leading prose. */
function hasResourceOnlyPrefix(src) {
    var start = findPrototypeSurfaceFragmentStart(src);
    if (start <= 0)
        return false;
    var prefix = src.slice(0, start);
    return /<(?:style|script|link)\b/i.test(prefix) && !prefix
        .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
        .replace(/<!--([\s\S]*?)-->/g, '')
        .replace(/<(?:link|meta)\b[^>]*>/gi, '').trim();
}
function leadLooksLikeProse(lead) {
    var t = String(lead || "").trim();
    if (t.length < 40)
        return false;
    var tags = t.match(/<[^>]+>/g) || [];
    var tagChars = tags.join("").length;
    var mostlyProse = tagChars / Math.max(t.length, 1) < 0.08;
    var thinkingCue = /Skill\s+template|Key\s+requirements|following\s+the\s+prototype|Self-contained|OMS\s+admin|CMS\s+admin|Additional\s+detail|I\s+(?:will|need|should|am going)|Let\s+me\b|禁止完整\s*HTML|固定流水线|你是资深产品设计/i.test(t);
    // 开头像英文段落 / markdown 列表，而不是标签
    var startsAsProse = /^[`"'“”]?[A-Za-z\u4e00-\u9fff]/.test(t) && !/^</.test(t);
    return (mostlyProse && startsAsProse) || thinkingCue;
}
/**
 * 切掉 HTML 文档前的思考文 / 说明。
 * 例：`, following the prototype Skill template...` + 后面才是 <!DOCTYPE html>
 */
function stripPrototypeLeadingProse(content) {
    var src = String(content || "");
    if (!src.trim())
        return src;
    if (/^\s*(?:<!DOCTYPE\s+html|<html[\s>])/i.test(src))
        return src;
    if (hasResourceOnlyPrefix(src))
        return src;
    var docStart = findPrototypeHtmlDocumentStart(src);
    if (docStart > 0) {
        var lead = src.slice(0, docStart);
        if (leadLooksLikeProse(lead) || lead.trim().length >= 80) {
            return src.slice(docStart);
        }
    }
    // 无整页壳：屏片段前若有大段说明，也切掉
    if (docStart < 0) {
        var fragStart = findPrototypeSurfaceFragmentStart(src);
        if (fragStart > 0) {
            var lead = src.slice(0, fragStart);
            if (leadLooksLikeProse(lead) || lead.trim().length >= 120) {
                return src.slice(fragStart);
            }
        }
    }
    return src;
}
/** 是否「只有说明、没有可渲染 HTML」——不该进预览/落库 */
function isPrototypeProseWithoutHtml(content) {
    var raw = String(content || "").trim();
    if (!raw)
        return true;
    var cleaned = stripPrototypeLeadingProse(raw);
    if (findPrototypeHtmlDocumentStart(cleaned) >= 0)
        return false;
    if (findPrototypeSurfaceFragmentStart(cleaned) >= 0)
        return false;
    if (/<!DOCTYPE\s+html|<html[\s>]/i.test(cleaned))
        return false;
    return leadLooksLikeProse(raw) || !/<[a-z][\s\S]*>/i.test(cleaned);
}
var INLINE_THINKING = /hmm\b|don'?t invent|I'?ll\b|Keep minimal|presumably|Wait —|Sidebar\s+menu|menu items:|like\s+\S+\s+is reasonable/i;
/**
 * 去掉标签之间的英文思考文（AI 常写进 sidebar HTML）。
 * 只清理「明显是说明」的文本节点，不动 script/style。
 */
function stripInlinePrototypeThinking(html) {
    var src = String(html || "");
    if (!src || !INLINE_THINKING.test(src))
        return src;
    var parts = src.split(/(<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>)/gi);
    return parts
        .map(function (part, idx) {
        if (idx % 2 === 1)
            return part; // script/style 原样
        if (!INLINE_THINKING.test(part))
            return part;
        return part.replace(/(>)([^<]*)(<)/g, function (_m, a, text, b) {
            if (!INLINE_THINKING.test(text))
                return "".concat(a).concat(text).concat(b);
            var t = text;
            t = t.replace(/--\s*(?:hmm|don'?t invent)[\s\S]*$/i, "");
            t = t.replace(/(?:^|\n)\s*(?:Hmm|I'?ll|Keep minimal|don'?t invent|presumably|Wait —|Sidebar\b|menu items:)[^\n]*/gi, "");
            t = t.replace(/(?:^|\n)\s*like [^\n]{0,160}/gi, "");
            t = t.replace(/[ \t]{2,}/g, " ");
            return "".concat(a).concat(t).concat(b);
        });
    })
        .join("");
}
function surfaceScore(frag) {
    var thinking = INLINE_THINKING.test(frag) ? -5000 : 0;
    var ui = (frag.match(/<button\b/gi) || []).length * 20 +
        (frag.match(/<input\b/gi) || []).length * 10 +
        (frag.match(/<select\b/gi) || []).length * 10 +
        (frag.match(/kb-group|person-group|kb-filter|filter-card/gi) || []).length * 30 +
        (frag.match(/排期|filter|bar|table/gi) || []).length * 2;
    return thinking + ui + Math.min(frag.length, 8000) / 100;
}
/**
 * 仅去掉同 id 的重复空壳屏。不按 data-scope 合并，以免删掉整页表单。
 * 带 data-pm-embedded / data-parent-screen 的屏一律保留。
 */
function dedupePrototypeSurfacesByScope(html) {
    var _a, _b;
    var src = String(html || "");
    var re = /<(section|div)\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:screen|modal|drawer)\b[^"']*["'][^>]*>/gi;
    var hits = [];
    var m;
    while ((m = re.exec(src))) {
        var start = m.index;
        var open_1 = m[0];
        var tag = (m[1] || "section").toLowerCase();
        // 简易平衡：按同名闭合标签计深度
        var depth = 1;
        var i = start + open_1.length;
        var openRe = new RegExp("<".concat(tag, "\\b"), "gi");
        var closeRe = new RegExp("</".concat(tag, "\\s*>"), "gi");
        while (i < src.length && depth > 0) {
            openRe.lastIndex = i;
            closeRe.lastIndex = i;
            var o = openRe.exec(src);
            var c = closeRe.exec(src);
            if (!c)
                break;
            if (o && o.index < c.index) {
                depth += 1;
                i = o.index + o[0].length;
            }
            else {
                depth -= 1;
                i = c.index + c[0].length;
                if (depth === 0) {
                    var frag = src.slice(start, i);
                    var openEnd = frag.indexOf(">");
                    var open_2 = openEnd >= 0 ? frag.slice(0, openEnd + 1) : frag.slice(0, 400);
                    var id = ((_a = open_2.match(/(?:^|\s)id\s*=\s*["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1]) || "";
                    var key = id.trim() || "anon-".concat(start);
                    var embedded = /\bdata-pm-embedded=["']1["']/i.test(frag) ||
                        /\bdata-parent-screen=/i.test(frag);
                    hits.push({
                        start: start,
                        end: i,
                        key: key,
                        html: frag,
                        score: surfaceScore(frag),
                        embedded: embedded,
                        kind: /\bscreen\b/i.test(((_b = open_2.match(/\bclass\s*=\s*["']([^"']*)["']/i)) === null || _b === void 0 ? void 0 : _b[1]) || "")
                            ? "screen"
                            : "overlay",
                    });
                    // 继续扫描当前表面内部。弹窗通常嵌在 screen 中；若直接跳到整屏
                    // 末尾，就永远看不到并清理其中重复的 modal/modal-overlay id。
                    re.lastIndex = start + open_2.length;
                    break;
                }
            }
        }
    }
    if (hits.length < 2)
        return src;
    var bestByKey = new Map();
    for (var _i = 0, hits_1 = hits; _i < hits_1.length; _i++) {
        var h = hits_1[_i];
        var prev = bestByKey.get(h.key);
        // screen 可能先生成空壳、后生成真页面，继续保留内容更丰富的一份；
        // modal/drawer（含 modal-overlay）重复 id 一律保留首份。后续重复弹窗
        // 经常已被错误嵌套，按长度评分反而会选中吞入更多副本的损坏节点。
        if (!prev || (h.kind === "screen" && h.score > prev.score)) {
            bestByKey.set(h.key, h);
        }
    }
    var rawDrop = hits
        .filter(function (h) {
        return !h.key.startsWith("anon-") &&
            bestByKey.get(h.key) !== h;
    });
    // 若整屏本身已被判定删除，其内部的重复弹窗无需再单独切片；过滤被其它
    // 删除区间完整包含的范围，避免重叠索引造成 HTML 二次截断。
    var drop = rawDrop
        .filter(function (hit) {
        return !rawDrop.some(function (outer) {
            return outer !== hit &&
                outer.start <= hit.start &&
                outer.end >= hit.end;
        });
    })
        .sort(function (a, b) { return b.start - a.start; });
    if (!drop.length)
        return src;
    var out = src;
    for (var _c = 0, drop_1 = drop; _c < drop_1.length; _c++) {
        var d = drop_1[_c];
        out = out.slice(0, d.start) + out.slice(d.end);
    }
    return out;
}
/** 看板页 kb-* DOM 配套脚本（替换 AI 合并后遗留的旧 person-* 脚本） */
var KB_KANBAN_PAGE_SCRIPT = "(function(){\n  var groups = Array.prototype.slice.call(document.querySelectorAll(\".kb-group\"));\n  var emptyEl = document.getElementById(\"kbEmpty\");\n  var monthInput = document.getElementById(\"kbMonth\");\n  var personDrop = document.getElementById(\"kbPersonDrop\");\n  var personBtn = document.getElementById(\"kbPersonBtn\");\n  var checks = Array.prototype.slice.call(\n    document.querySelectorAll(\".kb-drop-panel input[type=\\\"checkbox\\\"]\"),\n  );\n  function selectedPeople() {\n    return checks.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });\n  }\n  function updatePersonLabel() {\n    if (!personBtn) return;\n    var n = checks.filter(function (c) { return c.checked; }).length;\n    var caret = personBtn.querySelector(\".kb-caret\");\n    personBtn.textContent = \"\";\n    personBtn.appendChild(document.createTextNode(n === 0 ? \"\u5168\u90E8\u4EBA\u5458\" : \"\u5DF2\u9009 \" + n + \" \u4EBA\"));\n    if (caret) personBtn.appendChild(caret);\n    else {\n      var s = document.createElement(\"span\");\n      s.className = \"kb-caret\";\n      s.textContent = \"\u25BE\";\n      personBtn.appendChild(s);\n    }\n  }\n  window.kbToggleDrop = function () {\n    if (personDrop) personDrop.classList.toggle(\"open\");\n  };\n  window.kbPersonChanged = updatePersonLabel;\n  window.kbFilter = function () {\n    var month = monthInput ? monthInput.value : \"\";\n    var people = selectedPeople();\n    var shown = 0, total = 0, overdue = 0, soon = 0, normal = 0;\n    groups.forEach(function (g) {\n      var person = g.getAttribute(\"data-person\") || \"\";\n      var inPeople = people.length === 0 || people.indexOf(person) >= 0;\n      var visibleBars = 0;\n      Array.prototype.forEach.call(g.querySelectorAll(\".kb-bar\"), function (bar) {\n        var barMonth = bar.getAttribute(\"data-month\") || month;\n        var show = inPeople && (!month || barMonth === month);\n        bar.style.display = show ? \"\" : \"none\";\n        if (show) {\n          visibleBars++;\n          total++;\n          var st = bar.getAttribute(\"data-status\") || \"\";\n          if (st === \"overdue\") overdue++;\n          else if (st === \"soon\") soon++;\n          else normal++;\n        }\n      });\n      g.style.display = visibleBars > 0 ? \"\" : \"none\";\n      if (visibleBars > 0) shown++;\n    });\n    var stTotal = document.getElementById(\"kbStatTotal\");\n    var stOverdue = document.getElementById(\"kbStatOverdue\");\n    var stSoon = document.getElementById(\"kbStatSoon\");\n    var stNormal = document.getElementById(\"kbStatNormal\");\n    if (stTotal) stTotal.textContent = String(total);\n    if (stOverdue) stOverdue.textContent = String(overdue);\n    if (stSoon) stSoon.textContent = String(soon);\n    if (stNormal) stNormal.textContent = String(normal);\n    if (emptyEl) emptyEl.style.display = shown === 0 ? \"block\" : \"none\";\n  };\n  window.kbReset = function () {\n    checks.forEach(function (c) { c.checked = false; });\n    if (monthInput) monthInput.value = \"2026-08\";\n    updatePersonLabel();\n    if (personDrop) personDrop.classList.remove(\"open\");\n    window.kbFilter();\n  };\n  if (personBtn && personDrop) {\n    personBtn.addEventListener(\"click\", function (e) {\n      e.stopPropagation();\n      window.kbToggleDrop();\n    });\n    document.addEventListener(\"click\", function (e) {\n      if (!personDrop.contains(e.target)) personDrop.classList.remove(\"open\");\n    });\n  }\n  if (emptyEl) emptyEl.style.display = \"none\";\n  window.kbFilter();\n})();";
var KB_KANBAN_STYLE_PATCH = "\n/* pm-kb-kanban-patch */\n.kb-page { max-width: 1280px; margin: 0 auto; }\n.kb-head { margin-bottom: 16px; }\n.kb-head h2 { font-size: 20px; font-weight: 600; color: #1f1f1f; }\n.kb-sub { font-size: 13px; color: #8c8c8c; margin-left: 8px; }\n.kb-filter { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end; background: #fff; border: 1px solid #e8e8e8; border-radius: 6px; padding: 16px; margin-bottom: 16px; }\n.kb-field { flex: 1; min-width: 180px; }\n.kb-label { font-size: 13px; color: #666; margin-bottom: 6px; }\n.kb-drop { position: relative; }\n.kb-drop-btn { width: 100%; height: 32px; border: 1px solid #d9d9d9; border-radius: 4px; background: #fff; padding: 0 10px; text-align: left; cursor: pointer; }\n.kb-drop-panel { display: none; position: absolute; top: 36px; left: 0; z-index: 20; width: 100%; min-width: 180px; background: #fff; border: 1px solid #e8e8e8; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,.12); padding: 6px 0; }\n.kb-drop.open .kb-drop-panel { display: block; }\n.kb-opt { display: flex; align-items: center; gap: 8px; padding: 7px 12px; font-size: 13px; cursor: pointer; }\n.kb-actions { display: flex; gap: 10px; }\n.kb-btn { height: 32px; padding: 0 16px; border-radius: 4px; font-size: 13px; border: 1px solid #d9d9d9; background: #fff; cursor: pointer; }\n.kb-btn-primary { background: #1677ff; border-color: #1677ff; color: #fff; }\n.kb-stats { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; font-size: 13px; color: #666; }\n.kb-group { border: 1px solid #e8e8e8; border-radius: 6px; margin-bottom: 14px; overflow: hidden; background: #fff; }\n.kb-group-head { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: #fafafa; border-bottom: 1px solid #f0f0f0; }\n.kb-group-body { padding: 12px 14px 4px; }\n.kb-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 1px solid #e8e8e8; border-left-width: 3px; border-radius: 4px; padding: 10px 12px; margin-bottom: 8px; }\n.kb-bar[data-status=\"overdue\"] { border-left-color: #f5222d; }\n.kb-bar[data-status=\"soon\"] { border-left-color: #fa8c16; }\n.kb-bar[data-status=\"normal\"] { border-left-color: #91caff; }\n.kb-tag-overdue { color: #f5222d; background: #fff1f0; padding: 2px 8px; border-radius: 10px; font-size: 12px; }\n.kb-tag-soon { color: #fa8c16; background: #fff7e6; padding: 2px 8px; border-radius: 10px; font-size: 12px; }\n.kb-tag-normal { color: #1677ff; background: #e6f4ff; padding: 2px 8px; border-radius: 10px; font-size: 12px; }\n.kb-empty { text-align: center; padding: 56px 16px; color: #8c8c8c; }\n";
/**
 * AI 合并后常见：DOM 已是 kb-*，但 <script> 仍引用旧 personBtn / person-group，iframe 控制台报错。
 */
function repairStaleKanbanPrototypeScript(html) {
    var next = String(html || "");
    var hasKbDom = /\bkb-group\b|\bid=["']kbPersonBtn["']/i.test(next);
    var hasStaleScript = /getElementById\(['"]personBtn['"]\)/.test(next) ||
        /getElementById\(['"]emptyBlock['"]\)/.test(next) ||
        /getElementById\(['"]searchBtn['"]\)/.test(next) ||
        (/querySelectorAll\(['"]\.person-group['"]\)/.test(next) &&
            !/querySelectorAll\(['"]\.kb-group['"]\)/.test(next));
    if (!hasKbDom || !hasStaleScript)
        return next;
    if (!/<script(?![^>]*\bdata-pm-)/i.test(next))
        return next;
    next = next.replace(/<script(?![^>]*\bdata-pm-)[^>]*>[\s\S]*?(?:personBtn|person-group|emptyBlock|searchBtn)[\s\S]*?<\/script>/i, "<script data-pm-kb-kanban-script=\"1\">".concat(KB_KANBAN_PAGE_SCRIPT, "</script>"));
    if (!/\b\.kb-group\b/.test(next) && /<\/style>/i.test(next)) {
        next = next.replace(/(<\/style>)(?![\s\S]*<\/style>)/i, "".concat(KB_KANBAN_STYLE_PATCH, "$1"));
    }
    return next;
}
/** 预览/落库前：切思考文、从混杂 artifact 中抽出最佳可渲染 HTML */
var previewCleanCache = new Map();
var PREVIEW_CLEAN_CACHE_LIMIT = 3;
var PREVIEW_CLEAN_CACHE_MAX_CHARS = 12 * 1024 * 1024;
var previewCleanCacheChars = 0;
function cleanPrototypeHtmlForPreview(content) {
    var source = String(content || "");
    var cached = previewCleanCache.get(source);
    if (cached != null) {
        previewCleanCache.delete(source);
        previewCleanCache.set(source, cached);
        return cached;
    }
    var html = stripPrototypeLeadingProse(source);
    html = stripMarkdownFenceBlocks(html);
    html = extractBestPrototypeHtmlFromMessyArtifact(html);
    html = stripInlinePrototypeThinking(html);
    html = dedupePrototypeSurfacesByScope(html);
    html = repairStaleKanbanPrototypeScript(html);
    html = (0, prototypeOverlayOwnership_1.repairMissingPrototypeBackdrops)((0, prototypeAutoActionRepair_1.repairDuplicateAutoActionBindings)(html));
    // 缓存只覆盖最近几个 revision，避免切页、右侧预览和历史面板反复扫描数 MB HTML。
    // 超大单稿仍正常处理，但不长期驻留两份字符串。
    if (source.length + html.length <= PREVIEW_CLEAN_CACHE_MAX_CHARS) {
        previewCleanCache.set(source, html);
        previewCleanCacheChars += source.length + html.length;
        while (previewCleanCache.size > PREVIEW_CLEAN_CACHE_LIMIT ||
            previewCleanCacheChars > PREVIEW_CLEAN_CACHE_MAX_CHARS) {
            var oldest = previewCleanCache.entries().next().value;
            if (!oldest)
                break;
            previewCleanCache.delete(oldest[0]);
            previewCleanCacheChars -= oldest[0].length + oldest[1].length;
        }
    }
    return html;
}
/** 去掉 markdown ``` 围栏（AI 常在 artifact 里贴示例代码） */
function stripMarkdownFenceBlocks(text) {
    var whole = String(text || '').trim().match(/^```(?:html|HTML|xml)?\s*\n([\s\S]*?)\n```$/);
    if (whole && /<(?:html|style|section|div|main|article)\b/i.test(whole[1]))
        return whole[1];
    return String(text || "").replace(/```(?:html|HTML|xml|markdown|md)?\s*\n[\s\S]*?\n```/gi, "");
}
function scoreFullHtmlDocument(html) {
    var score = surfaceScore(html);
    if (/<div\b[^>]*class=["'][^"']*\bcontent\b[^"']*["'][^>]*>\s*<\/div>/i.test(html)) {
        score -= 8000;
    }
    if (/<(button|input|select|textarea)/i.test(html))
        score += 300;
    if (/kb-group|person-group|filter-card|kb-filter|kb-bar/i.test(html)) {
        score += 800;
    }
    if (/Let me also|Skill template|following the|Write the artifact/i.test(html)) {
        score -= 5000;
    }
    return score;
}
/**
 * 从混杂 artifact 正文中抽出最佳屏/整页 HTML。
 * AI 常把英文思考、``` 示例、空壳与真 UI 混在同一段里。
 */
/** A complete surface fragment owns sibling resources before AND after its markup. */
function isSurfaceFragmentWithResources(source) {
    var _a;
    if (!/<(?:script|style|link)\b/i.test(source) || /<(?:html|body)\b/i.test(source))
        return false;
    var tree = (0, parse5_1.parseFragment)(source, { sourceCodeLocationInfo: true });
    var surface = false, resource = false;
    for (var _i = 0, _b = tree.childNodes; _i < _b.length; _i++) {
        var node = _b[_i];
        if (node.nodeName === "#comment")
            continue;
        if (node.nodeName === "#text") {
            if (node.value.trim())
                return false;
            continue;
        }
        if (!("tagName" in node))
            return false;
        if (!["section", "div", "main", "article", "script", "style", "link", "meta"].includes(node.tagName))
            return false;
        if (!["link", "meta"].includes(node.tagName) && !((_a = node.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.endTag))
            return false;
        if (["script", "style", "link"].includes(node.tagName))
            resource = true;
        if (node.attrs.some(function (attr) { return attr.name === "class" && /(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr.value); }))
            surface = true;
    }
    return surface && resource;
}
function extractBestPrototypeHtmlFromMessyArtifact(content) {
    var src = String(content || "").trim();
    if (!src)
        return src;
    if (hasResourceOnlyPrefix(src) || isSurfaceFragmentWithResources(src))
        return src;
    // 已经是单一、闭合的完整 HTML 文档时必须原样保留。
    // 旧逻辑会因整站评分偏低，转而挑出其中分数最高的一个 screen，导致多页原型在
    // getDocument 的读时自愈中被永久截成单页。
    if ((src.match(/<!doctype\s+html\b/gi) || []).length <= 1 &&
        (src.match(/<html\b/gi) || []).length === 1 &&
        /^(?:<!doctype\s+html\b[\s\S]*?)?<html\b/i.test(src) &&
        /<\/html\s*>(?:\s|<!--[\s\S]*?-->)*$/i.test(src)) {
        return src;
    }
    // HTML permits omitted final body/html end tags. A single authored document
    // must never be reduced to its highest-scoring screen: that loses CSS, JS,
    // sibling pages and dialogs. Only accept a completed final element here;
    // an unfinished script/style must remain subject to normal delivery checks.
    var oneDocument = (src.match(/<html\b/gi) || []).length === 1 && (src.match(/<!doctype\s+html\b/gi) || []).length <= 1;
    if (oneDocument && /^(?:<!doctype\s+html[^>]*>\s*)?<html\b/i.test(src) &&
        /<\/(?:body|section|div|main|article|script)\s*>\s*$/i.test(src) &&
        (src.match(/<script\b/gi) || []).length === (src.match(/<\/script\s*>/gi) || []).length &&
        (src.match(/<style\b/gi) || []).length === (src.match(/<\/style\s*>/gi) || []).length) {
        return src + '\n' + (/<\/body\s*>\s*$/i.test(src) ? '' : '</body>') + '\n</html>';
    }
    var completeDocs = [];
    var docRe = /<!DOCTYPE\s+html[\s\S]*?<\/html\s*>/gi;
    var dm;
    while ((dm = docRe.exec(src))) {
        completeDocs.push(dm[0].trim());
    }
    if (completeDocs.length) {
        completeDocs.sort(function (a, b) { return scoreFullHtmlDocument(b) - scoreFullHtmlDocument(a); });
        var best_1 = completeDocs[0];
        if (scoreFullHtmlDocument(best_1) > 0)
            return best_1;
    }
    var docStart = findPrototypeHtmlDocumentStart(src);
    if (docStart >= 0) {
        var doc = src.slice(docStart);
        if (/<\/html\s*>/i.test(doc) && scoreFullHtmlDocument(doc.trim()) > 0) {
            return doc.trim();
        }
    }
    var hits = [];
    var re = /<(section|div)\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:screen|modal|drawer)\b[^"']*["'][^>]*>/gi;
    var m;
    while ((m = re.exec(src))) {
        var start = m.index;
        var tag = (m[1] || "section").toLowerCase();
        var depth = 1;
        var i = start + m[0].length;
        var openRe = new RegExp("<".concat(tag, "\\b"), "gi");
        var closeRe = new RegExp("</".concat(tag, "\\s*>"), "gi");
        while (i < src.length && depth > 0) {
            openRe.lastIndex = i;
            closeRe.lastIndex = i;
            var o = openRe.exec(src);
            var c = closeRe.exec(src);
            if (!c)
                break;
            if (o && o.index < c.index) {
                depth += 1;
                i = o.index + o[0].length;
            }
            else {
                depth -= 1;
                i = c.index + c[0].length;
                if (depth === 0) {
                    var frag = src.slice(start, i);
                    hits.push({ start: start, end: i, html: frag, score: surfaceScore(frag) });
                    re.lastIndex = i;
                    break;
                }
            }
        }
    }
    if (!hits.length) {
        if (docStart >= 0)
            return src.slice(docStart).trim();
        return src;
    }
    // 模型按要求只交回页面和它的弹窗时，不能因为页面更长就把弹窗丢掉。
    // 只有这些表面彼此不嵌套、中间只剩空白时才整段保留；混有思考文字时仍只取内容最完整的一份。
    var topLevel = hits
        .filter(function (hit) {
        return !hits.some(function (other) {
            return other !== hit && other.start <= hit.start && other.end >= hit.end;
        });
    })
        .sort(function (a, b) { return a.start - b.start; });
    if (topLevel.length > 1) {
        var cursor = 0;
        var onlyWhitespaceOutside = true;
        for (var _i = 0, topLevel_1 = topLevel; _i < topLevel_1.length; _i++) {
            var hit = topLevel_1[_i];
            if (src.slice(cursor, hit.start).trim()) {
                onlyWhitespaceOutside = false;
                break;
            }
            cursor = hit.end;
        }
        if (onlyWhitespaceOutside && !src.slice(cursor).trim()) {
            var opening_1 = function (html) { return html.slice(0, html.indexOf(">") + 1); };
            var hasPage = topLevel.some(function (hit) {
                return /\bclass\s*=\s*["'][^"']*\bscreen\b/i.test(opening_1(hit.html));
            });
            var hasOverlay = topLevel.some(function (hit) {
                return /\bclass\s*=\s*["'][^"']*\b(?:modal|drawer)\b/i.test(opening_1(hit.html));
            });
            if (hasPage && hasOverlay) {
                return src.slice(topLevel[0].start, topLevel[topLevel.length - 1].end).trim();
            }
        }
    }
    hits.sort(function (a, b) { return b.score - a.score || b.start - a.start; });
    var best = hits[0];
    if (best.score <= 0 && docStart >= 0)
        return src.slice(docStart).trim();
    return best.html.trim();
}

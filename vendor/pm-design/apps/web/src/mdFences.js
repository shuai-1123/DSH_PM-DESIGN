"use strict";
/**
 * Markdown 围栏（``` / ~~~）行扫描：跳过代码块内部的标题行，
 * 避免知识库引用、流程图等围栏里的 ## 被当成正文目录或章节边界。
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
exports.matchFenceOpen = matchFenceOpen;
exports.isFenceClose = isFenceClose;
exports.forEachMarkdownLine = forEachMarkdownLine;
exports.forEachNonFenceLine = forEachNonFenceLine;
exports.hoistPmKbCiteFences = hoistPmKbCiteFences;
exports.listPmKbCiteBodies = listPmKbCiteBodies;
exports.repairPmKbCiteFences = repairPmKbCiteFences;
exports.resolvePmKbCiteBodies = resolvePmKbCiteBodies;
/** 匹配围栏起始行（最多 3 空格缩进） */
function matchFenceOpen(line) {
    var m = String(line || "").match(/^ {0,3}([`~]{3,})([^`~]*)$/);
    if (!m)
        return null;
    var ticks = m[1];
    var marker = ticks[0];
    if (!__spreadArray([], ticks, true).every(function (c) { return c === marker; }))
        return null;
    return { ticks: ticks, marker: marker, info: m[2].trim() };
}
/** 是否为与 open 匹配的结束围栏行 */
function isFenceClose(line, open) {
    var m = String(line || "").match(/^ {0,3}([`~]+)[ \t]*$/);
    if (!m)
        return false;
    var ticks = m[1];
    if (ticks[0] !== open.marker)
        return false;
    if (!__spreadArray([], ticks, true).every(function (c) { return c === open.marker; }))
        return false;
    return ticks.length >= open.ticks.length;
}
/**
 * 逐行扫描；inFence=true 表示该行位于某围栏内（含开/闭行）。
 * 回调可返回 true 提前结束。
 */
function forEachMarkdownLine(md, fn) {
    var lines = String(md || "").split(/\r?\n/);
    var open = null;
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (open) {
            var closing = isFenceClose(line, open);
            if (fn(line, i, true) === true)
                return;
            if (closing)
                open = null;
            continue;
        }
        var nextOpen = matchFenceOpen(line);
        if (nextOpen) {
            open = nextOpen;
            if (fn(line, i, true) === true)
                return;
            continue;
        }
        if (fn(line, i, false) === true)
            return;
    }
}
/** 仅正文行（围栏外）调用 visitor */
function forEachNonFenceLine(md, fn) {
    forEachMarkdownLine(md, function (line, index, inFence) {
        if (inFence)
            return;
        return fn(line, index);
    });
}
/**
 * 拆出所有 `pm-kb-cite` 围栏正文，原文替换为短 ref 围栏，
 * 避免答案里的嵌套 ``` 被 Markdown 解析器提前截断。
 */
function hoistPmKbCiteFences(md) {
    var _a;
    var lines = String(md !== null && md !== void 0 ? md : "").split(/\r?\n/);
    var cites = {};
    var out = [];
    var i = 0;
    var n = 0;
    while (i < lines.length) {
        var open_1 = matchFenceOpen(lines[i]);
        var infoLang = ((_a = open_1 === null || open_1 === void 0 ? void 0 : open_1.info.split(/\s+/)[0]) === null || _a === void 0 ? void 0 : _a.toLowerCase()) || "";
        if (!open_1 || infoLang !== "pm-kb-cite") {
            out.push(lines[i]);
            i += 1;
            continue;
        }
        i += 1;
        var body = [];
        while (i < lines.length && !isFenceClose(lines[i], open_1)) {
            body.push(lines[i]);
            i += 1;
        }
        if (i < lines.length)
            i += 1; // 跳过闭合行（若无闭合则吃到文末）
        var id = String(n++);
        cites[id] = body.join("\n");
        out.push("```pm-kb-cite");
        out.push("ref:".concat(id));
        out.push("```");
    }
    return { markdown: out.join("\n"), cites: cites };
}
/** 仅提取全文中每条知识库引用的完整正文（按出现顺序） */
function listPmKbCiteBodies(md) {
    var _a;
    var lines = String(md !== null && md !== void 0 ? md : "").split(/\r?\n/);
    var out = [];
    var i = 0;
    while (i < lines.length) {
        var open_2 = matchFenceOpen(lines[i]);
        var infoLang = ((_a = open_2 === null || open_2 === void 0 ? void 0 : open_2.info.split(/\s+/)[0]) === null || _a === void 0 ? void 0 : _a.toLowerCase()) || "";
        if (!open_2 || infoLang !== "pm-kb-cite") {
            i += 1;
            continue;
        }
        i += 1;
        var body = [];
        while (i < lines.length && !isFenceClose(lines[i], open_2)) {
            body.push(lines[i]);
            i += 1;
        }
        if (i < lines.length)
            i += 1;
        out.push(body.join("\n"));
    }
    return out;
}
function kbCiteQueryKey(body) {
    var m = String(body || "").match(/^query:\s*(.+?)\s*(?:\n|$)/i);
    return m ? m[1].trim().toLowerCase() : "";
}
/**
 * 用全文中的完整引用，补全章节切片里被截断的 pm-kb-cite 围栏。
 * 分享快照里旧版章节常在引用内部的 ## 处被切开，导致弹窗只剩半截。
 */
function repairPmKbCiteFences(sectionMd, fullMd) {
    var _a;
    var section = String(sectionMd || "");
    var full = String(fullMd || "");
    if (!section.trim() || !full.trim())
        return section;
    var fullBodies = listPmKbCiteBodies(full);
    if (!fullBodies.length)
        return section;
    var lines = section.split(/\r?\n/);
    var out = [];
    var i = 0;
    var used = new Set();
    while (i < lines.length) {
        var open_3 = matchFenceOpen(lines[i]);
        var infoLang = ((_a = open_3 === null || open_3 === void 0 ? void 0 : open_3.info.split(/\s+/)[0]) === null || _a === void 0 ? void 0 : _a.toLowerCase()) || "";
        if (!open_3 || infoLang !== "pm-kb-cite") {
            out.push(lines[i]);
            i += 1;
            continue;
        }
        i += 1;
        var bodyLines = [];
        var closed_1 = false;
        while (i < lines.length) {
            if (isFenceClose(lines[i], open_3)) {
                closed_1 = true;
                i += 1;
                break;
            }
            bodyLines.push(lines[i]);
            i += 1;
        }
        var partial = bodyLines.join("\n");
        var q = kbCiteQueryKey(partial);
        var bestIdx = -1;
        var bestLen = -1;
        for (var fi = 0; fi < fullBodies.length; fi++) {
            if (used.has(fi))
                continue;
            var fb = fullBodies[fi];
            var fq = kbCiteQueryKey(fb);
            var queryHit = q && fq && q === fq;
            var prefixHit = partial.trim().length > 0 &&
                (fb.startsWith(partial.trim()) ||
                    partial.trim().startsWith(fb.slice(0, Math.min(80, fb.length))));
            if (!queryHit && !prefixHit && closed_1 && fb === partial) {
                bestIdx = fi;
                bestLen = fb.length;
                break;
            }
            if (queryHit || prefixHit || (!closed_1 && fb.includes(partial.trim()))) {
                if (fb.length > bestLen) {
                    bestLen = fb.length;
                    bestIdx = fi;
                }
            }
        }
        var body = bestIdx >= 0 && fullBodies[bestIdx].length >= partial.length
            ? fullBodies[bestIdx]
            : partial;
        if (bestIdx >= 0)
            used.add(bestIdx);
        // 按正文里最长反引号串决定外层围栏长度
        var longest = 2;
        var ticksMatch = body.match(/`+/g);
        if (ticksMatch) {
            for (var _i = 0, ticksMatch_1 = ticksMatch; _i < ticksMatch_1.length; _i++) {
                var t = ticksMatch_1[_i];
                longest = Math.max(longest, t.length);
            }
        }
        var ticks = "`".repeat(longest + 1);
        out.push("".concat(ticks, "pm-kb-cite"));
        out.push(body.replace(/\s+$/, ""));
        out.push(ticks);
        if (out.length && out[out.length - 1] !== "")
            out.push("");
    }
    return out.join("\n").replace(/\n{4,}/g, "\n\n\n");
}
/**
 * 章节里的短引用正文，优先用全文里更长的同名/同前缀引用替换。
 */
function resolvePmKbCiteBodies(localCites, fullMd) {
    var fullBodies = listPmKbCiteBodies(fullMd);
    if (!fullBodies.length)
        return localCites;
    var used = new Set();
    var out = {};
    for (var _i = 0, _a = Object.entries(localCites); _i < _a.length; _i++) {
        var _b = _a[_i], id = _b[0], partial = _b[1];
        var q = kbCiteQueryKey(partial);
        var bestIdx = -1;
        var bestLen = partial.length;
        for (var fi = 0; fi < fullBodies.length; fi++) {
            if (used.has(fi))
                continue;
            var fb = fullBodies[fi];
            var fq = kbCiteQueryKey(fb);
            var queryHit = Boolean(q && fq && q === fq);
            var prefixHit = partial.trim().length > 0 && fb.startsWith(partial.trim());
            if ((queryHit || prefixHit) && fb.length >= bestLen) {
                bestLen = fb.length;
                bestIdx = fi;
            }
        }
        if (bestIdx >= 0) {
            used.add(bestIdx);
            out[id] = fullBodies[bestIdx];
        }
        else {
            out[id] = partial;
        }
    }
    return out;
}

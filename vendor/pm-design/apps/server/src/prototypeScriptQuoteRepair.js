"use strict";
/**
 * 修复原型脚本两类常见损坏：
 * 1) 单引号拼 HTML 时写 onclick="fn('pm-…')"，把字符串掐断 → Unexpected identifier 'pm'
 * 2) 自动补弹窗误插入 script 内部，打断 document.getElementById 等语句
 * 3) 按钮 onclick 双引号属性里再拼带 class="…" 的 HTML（innerHTML），浏览器提前结束属性，
 *    后续脚本变成页面可见文字（如 …appendChild…})()">确定）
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
exports.repairPrototypeOnclickInnerHtmlBleed = repairPrototypeOnclickInnerHtmlBleed;
exports.repairPrototypeScriptNestedQuotes = repairPrototypeScriptNestedQuotes;
var node_vm_1 = require("node:vm");
var ONCLICK_NESTED_SINGLE = /\bonclick="((?:[A-Za-z_$][\w$]*)\()(['"])([^'"\\]+)\2(\)[^"]*)"/g;
var ONCLICK_NESTED_DOUBLE = /\bonclick='((?:[A-Za-z_$][\w$]*)\()(['"])([^'"\\]+)\2(\)[^']*)'/g;
function scriptIsValid(body) {
    try {
        new node_vm_1.Script(body);
        return true;
    }
    catch (_a) {
        return false;
    }
}
function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function extractBalancedDiv(source, start) {
    if (!/^<div\b/i.test(source.slice(start)))
        return null;
    var depth = 0;
    var re = /<\/?div\b[^>]*>/gi;
    re.lastIndex = start;
    var match;
    while ((match = re.exec(source))) {
        if (/^<\//.test(match[0])) {
            depth -= 1;
            if (depth === 0) {
                var end = match.index + match[0].length;
                return { end: end, html: source.slice(start, end) };
            }
            continue;
        }
        if (!/\/>$/.test(match[0]))
            depth += 1;
    }
    return null;
}
function repairNestedQuotesInBody(body) {
    var next = body;
    for (var round = 0; round < 4; round += 1) {
        if (scriptIsValid(next))
            return next;
        var before = next;
        next = next.replace(ONCLICK_NESTED_SINGLE, function (_m, fnOpen, _q, id, fnRest) {
            return "onclick=\"".concat(fnOpen, "\\'").concat(id, "\\'").concat(fnRest, "\"");
        });
        next = next.replace(ONCLICK_NESTED_DOUBLE, function (_m, fnOpen, _q, id, fnRest) {
            return "onclick='".concat(fnOpen, "\\\"").concat(id, "\\\"").concat(fnRest, "'");
        });
        if (next === before)
            break;
    }
    return next;
}
function pullLeakedModalsFromBody(body) {
    var leaked = [];
    var next = body;
    for (var guard = 0; guard < 20; guard += 1) {
        var at = next.search(/<div\b[^>]*(?:\bdata-pm-auto-action=["'][^"']*["']|class=["'][^"']*\bmodal\b[^"']*["'])[^>]*>/i);
        if (at < 0)
            break;
        var extracted = extractBalancedDiv(next, at);
        if (!extracted)
            break;
        leaked.push(extracted.html.trim());
        next = "".concat(next.slice(0, at)).concat(next.slice(extracted.end));
    }
    // 误插入常打断 document.getElementById / querySelector
    next = next.replace(/(\bdocument\.)\s+(?=getElementById|querySelector|querySelectorAll)/g, "$1");
    return { body: next, leaked: leaked };
}
function idExistsOutsideScripts(html, id) {
    var withoutScripts = String(html || "").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ");
    return new RegExp("\\bid=[\"']".concat(escapeRegExp(id), "[\"']"), "i").test(withoutScripts);
}
var ONCLICK_INNERHTML_LEAK_END = /;\s*[A-Za-z_$][\w$]*\.appendChild\([^)]*\);\s*document\.getElementById\((['"])([^'"]+)\1\)\.classList\.(add|remove)\((['"])([^'"]+)\4\);\s*\}\)\(\)\s*"?\s*(?:>|&gt;)\s*([^<\n]{1,16})/gi;
function extractButtonClassNear(html, buttonStart) {
    var head = html.slice(buttonStart, buttonStart + 280);
    var m = head.match(/\bclass\s*=\s*(["'])([^"']*)\1/i);
    return ((m === null || m === void 0 ? void 0 : m[2]) || "btn btn-primary").trim() || "btn btn-primary";
}
function findBrokenOnclickInnerHtmlButtonStart(html, leakAt) {
    var _a;
    var lookback = Math.min(leakAt, 12000);
    var from = leakAt - lookback;
    var window = html.slice(from, leakAt);
    var matches = __spreadArray([], window.matchAll(/<button\b/gi), true);
    for (var i = matches.length - 1; i >= 0; i -= 1) {
        var local = (_a = matches[i]) === null || _a === void 0 ? void 0 : _a.index;
        if (local == null)
            continue;
        var abs = from + local;
        var slice = html.slice(abs, leakAt + 80);
        if (!/\bonclick\s*=\s*"\s*\(function\s*\(/i.test(slice))
            continue;
        if (!/\.innerHTML\s*=\s*'/i.test(slice))
            continue;
        return abs;
    }
    return -1;
}
/**
 * 修复：onclick="…innerHTML='<td class="…"…" 引号掐断后，脚本漏到页面上。
 * 收成「关弹窗」按钮，避免继续把带属性的 HTML 塞进 onclick。
 */
function repairPrototypeOnclickInnerHtmlBleed(html) {
    var next = String(html || "");
    var searchFrom = 0;
    for (var guard = 0; guard < 20; guard += 1) {
        ONCLICK_INNERHTML_LEAK_END.lastIndex = searchFrom;
        var hit = ONCLICK_INNERHTML_LEAK_END.exec(next);
        if (!hit || hit.index == null)
            break;
        var buttonStart = findBrokenOnclickInnerHtmlButtonStart(next, hit.index);
        var modalId = hit[2];
        var listAction = hit[3];
        var listClass = hit[5];
        var label = String(hit[6] || "确定").trim() || "确定";
        var end = hit.index + hit[0].length;
        var after = next.slice(end).match(/^\s*<\/button>/i);
        if (after)
            end += after[0].length;
        if (buttonStart < 0) {
            // 找不到开标签时，至少擦掉漏到页面上的脚本尾巴，只留按钮文字
            next = "".concat(next.slice(0, hit.index)).concat(label).concat(next.slice(end));
            searchFrom = hit.index + label.length;
            continue;
        }
        var classes = extractButtonClassNear(next, buttonStart);
        var onclick_1 = "document.getElementById('".concat(modalId, "').classList.").concat(listAction, "('").concat(listClass, "')");
        var replacement = "<button type=\"button\" class=\"".concat(classes, "\" onclick=\"").concat(onclick_1, "\">").concat(label, "</button>");
        next = "".concat(next.slice(0, buttonStart)).concat(replacement).concat(next.slice(end));
        searchFrom = buttonStart + replacement.length;
    }
    return next;
}
/**
 * 修复 script 内掐引号，并捞出误插入的弹窗 HTML。
 * 只在修好语法时替换；捞出的弹窗补到 body 末尾（若不存在）。
 */
function repairPrototypeScriptNestedQuotes(html) {
    var _a;
    var leaked = [];
    var next = String(html || "").replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi, function (full, open, body, close) {
        if (!String(body || "").trim())
            return full;
        if (scriptIsValid(body))
            return full;
        var candidate = repairNestedQuotesInBody(body);
        if (!scriptIsValid(candidate)) {
            var pulled = pullLeakedModalsFromBody(candidate);
            candidate = repairNestedQuotesInBody(pulled.body);
            leaked.push.apply(leaked, pulled.leaked);
        }
        else if (/data-pm-auto-action|class=["'][^"']*\bmodal\b/i.test(candidate)) {
            // 引号修好后若仍夹着弹窗 HTML，一并捞出
            var pulled = pullLeakedModalsFromBody(candidate);
            if (scriptIsValid(pulled.body)) {
                candidate = pulled.body;
                leaked.push.apply(leaked, pulled.leaked);
            }
        }
        if (!scriptIsValid(candidate))
            return full;
        return "".concat(open).concat(candidate).concat(close);
    });
    for (var _i = 0, leaked_1 = leaked; _i < leaked_1.length; _i++) {
        var block = leaked_1[_i];
        var id = (_a = block.match(/\bid=["']([^"']+)["']/i)) === null || _a === void 0 ? void 0 : _a[1];
        if (id && idExistsOutsideScripts(next, id))
            continue;
        if (/<\/body>/i.test(next)) {
            next = next.replace(/<\/body>/i, "".concat(block, "\n</body>"));
        }
        else {
            next += "\n".concat(block, "\n");
        }
    }
    return next;
}

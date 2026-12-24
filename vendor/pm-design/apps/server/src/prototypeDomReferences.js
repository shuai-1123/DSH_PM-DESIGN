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
exports.validateRemovedPrototypeDomReferences = validateRemovedPrototypeDomReferences;
exports.repairRemovedPrototypeDomReferences = repairRemovedPrototypeDomReferences;
exports.prototypeDependencyRepairContext = prototypeDependencyRepairContext;
exports.applyPrototypeDependencyPatches = applyPrototypeDependencyPatches;
var prototypeFocusRepair_js_1 = require("./prototypeFocusRepair.js");
var prototypeOrphanedSurfaces_js_1 = require("./prototypeOrphanedSurfaces.js");
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
/** This intentionally recognizes only direct, static lookups. It is not a JS
 * interpreter: ambiguous guards, dynamic markup and unsupported expressions are
 * left alone rather than blocking a legitimate edit. */
function tokens(source) {
    var result = [];
    for (var i = 0; i < source.length;) {
        var start = i;
        var c = source[i];
        if (/\s/.test(c)) {
            i++;
            continue;
        }
        if (source.startsWith("//", i)) {
            var end = source.indexOf("\n", i + 2);
            i = end < 0 ? source.length : end + 1;
            continue;
        }
        if (source.startsWith("/*", i)) {
            var end = source.indexOf("*/", i + 2);
            i = end < 0 ? source.length : end + 2;
            continue;
        }
        if (c === '"' || c === "'" || c === "`") {
            var value = "";
            var quote = c;
            i++;
            while (i < source.length && source[i] !== quote) {
                if (source[i] === "\\") {
                    i++;
                    // Preserve unusual escapes: a nonliteral ID is outside this check.
                    if (i < source.length)
                        value += /['"`\\]/.test(source[i]) ? source[i] : "\\".concat(source[i]);
                    i++;
                }
                else
                    value += source[i++];
            }
            i++;
            result.push({ text: "<string>", string: value, start: start, end: i });
            continue;
        }
        // Regex literals are opaque, like strings. Slash after an expression is
        // division; after one of these tokens it starts an expression instead.
        if (c === "/" && (!result.length || /^(?:[=(:,;!{\[]|=>|return|case|throw)$/.test(result.at(-1).text))) {
            i++;
            var bracket = false;
            while (i < source.length) {
                if (source[i] === "\\") {
                    i += 2;
                    continue;
                }
                if (source[i] === "[")
                    bracket = true;
                if (source[i] === "]")
                    bracket = false;
                if (source[i++] === "/" && !bracket)
                    break;
            }
            while (/[a-z]/i.test(source[i] || ""))
                i++;
            result.push({ text: "<regex>", start: start, end: i });
            continue;
        }
        var word = source.slice(i).match(/^[\w$]+/);
        if (word) {
            i += word[0].length;
            result.push({ text: word[0], start: start, end: i });
            continue;
        }
        var pair = source.slice(i, i + 2);
        if (["?.", "=>", "&&", "||"].includes(pair)) {
            i += 2;
            result.push({ text: pair, start: start, end: i });
        }
        else {
            i++;
            result.push({ text: c, start: start, end: i });
        }
    }
    return result;
}
function sourceParts(html) {
    var ids = new Set();
    var scripts = [];
    var inline = [];
    var walk = function (node) {
        var _a, _b;
        for (var _i = 0, _c = node.attrs || []; _i < _c.length; _i++) {
            var attr = _c[_i];
            if (attr.name === "id")
                ids.add(attr.value);
            if (/^on[a-z]+$/.test(attr.name))
                inline.push(attr.value);
        }
        if (node.tagName === "script") {
            var type = ((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (attr) { return attr.name === "type"; })) === null || _b === void 0 ? void 0 : _b.value) || "";
            if (!type || /^(?:module|(?:text|application)\/(?:java|ecma)script)$/i.test(type)) {
                scripts.push((node.childNodes || []).map(function (child) { return child.value || ""; }).join(""));
            }
            return;
        }
        for (var _d = 0, _e = node.childNodes || []; _d < _e.length; _d++) {
            var child = _e[_d];
            walk(child);
        }
    };
    walk((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html));
    return { ids: ids, scripts: scripts, inline: inline };
}
function dollarIsIdLookup(scriptTokens) {
    var source = scriptTokens.map(function (list) { return list.map(function (token) { return token.text; }).join(" "); }).join("\n");
    return /function \$ \( ([\w$]+) \) \{ return document \. getElementById \( \1 \) ;? ?\}/.test(source) ||
        /(?:const|let|var) \$ = (?:\( ([\w$]+) \)|([\w$]+)) => document \. getElementById \( (?:\1|\2) \)/.test(source);
}
function dynamicallyCreatedIds(lists) {
    var _a, _b, _c, _d, _e, _f, _g;
    var ids = new Set();
    for (var _i = 0, lists_1 = lists; _i < lists_1.length; _i++) {
        var list = lists_1[_i];
        for (var i = 0; i < list.length; i++) {
            var token = list[i];
            if (token.string !== undefined) {
                // Literal/template HTML rendered later must not count as a deleted ID.
                for (var _h = 0, _j = token.string.matchAll(/<[a-z][^>]*\bid\s*=\s*["']([^"']+)["']/gi); _h < _j.length; _h++) {
                    var match = _j[_h];
                    ids.add(match[1]);
                }
            }
            if (token.text === "." && ((_a = list[i + 1]) === null || _a === void 0 ? void 0 : _a.text) === "id" && ((_b = list[i + 2]) === null || _b === void 0 ? void 0 : _b.text) === "=" && ((_c = list[i + 3]) === null || _c === void 0 ? void 0 : _c.string) !== undefined)
                ids.add(list[i + 3].string);
            if (token.text === "setAttribute" && ((_d = list[i + 1]) === null || _d === void 0 ? void 0 : _d.text) === "(" && ((_e = list[i + 2]) === null || _e === void 0 ? void 0 : _e.string) === "id" && ((_f = list[i + 3]) === null || _f === void 0 ? void 0 : _f.text) === "," && ((_g = list[i + 4]) === null || _g === void 0 ? void 0 : _g.string) !== undefined)
                ids.add(list[i + 4].string);
        }
    }
    return ids;
}
function stringListBefore(list, dot, pairs) {
    var _a, _b, _c, _d;
    if (((_a = list[dot]) === null || _a === void 0 ? void 0 : _a.text) !== "." || ((_b = list[dot - 1]) === null || _b === void 0 ? void 0 : _b.text) !== "]")
        return null;
    var open = (_c = __spreadArray([], pairs, true).find(function (_a) {
        var end = _a[1];
        return end === dot - 1;
    })) === null || _c === void 0 ? void 0 : _c[0];
    if (open === undefined || ((_d = list[open]) === null || _d === void 0 ? void 0 : _d.text) !== "[")
        return null;
    var names = [];
    for (var index = open + 1; index < dot - 1; index++) {
        if (list[index].text === ",")
            continue;
        var name_1 = list[index].string;
        if (name_1 === undefined)
            return null;
        names.push(name_1);
    }
    return names.length ? names : null;
}
/** A fixed list of control names, such as dialog tabs, iterated at the lookup. */
function iteratedControlNames(list, index, binding, indexed, pairs) {
    var _a, _b, _c, _d, _e, _f;
    var tightest = null;
    for (var cursor = 0; cursor < list.length; cursor++) {
        if (list[cursor].text !== "forEach" || ((_a = list[cursor - 1]) === null || _a === void 0 ? void 0 : _a.text) !== "." || ((_b = list[cursor + 1]) === null || _b === void 0 ? void 0 : _b.text) !== "(")
            continue;
        var call = cursor + 1;
        var callEnd = pairs.get(call);
        if (callEnd === undefined || index <= call || index >= callEnd)
            continue;
        var names = stringListBefore(list, cursor - 1, pairs);
        if (!names)
            continue;
        var param = call + 1;
        if (((_c = list[param]) === null || _c === void 0 ? void 0 : _c.text) === "async")
            param++;
        var params = [];
        if (((_d = list[param]) === null || _d === void 0 ? void 0 : _d.text) === "(") {
            var paramEnd = pairs.get(param);
            if (paramEnd === undefined)
                continue;
            for (var token = param + 1; token < paramEnd; token++) {
                if (list[token].text === ",")
                    continue;
                if (!/^[\w$]+$/.test(list[token].text)) {
                    params.length = 0;
                    break;
                }
                params.push(list[token].text);
            }
        }
        else if (/^[\w$]+$/.test(((_e = list[param]) === null || _e === void 0 ? void 0 : _e.text) || "") && ((_f = list[param + 1]) === null || _f === void 0 ? void 0 : _f.text) === "=>")
            params.push(list[param].text);
        var bound = indexed ? params[2] : params[0];
        if (bound !== binding)
            continue;
        var span = callEnd - call;
        if (!tightest || span < tightest.span)
            tightest = { span: span, names: names };
    }
    return (tightest === null || tightest === void 0 ? void 0 : tightest.names) || null;
}
/** $('prefix'+name) where every visited name came from a removed control. */
function dynamicRemovedLookups(list, removed, dollarLookup) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
    var pairs = closingPairs(list);
    var result = [];
    var _loop_1 = function (i) {
        if ([".", "?."].includes((_a = list[i - 1]) === null || _a === void 0 ? void 0 : _a.text))
            return "continue";
        var argument = -1;
        if (list[i].text === "document" && ((_b = list[i + 1]) === null || _b === void 0 ? void 0 : _b.text) === "." && ((_c = list[i + 2]) === null || _c === void 0 ? void 0 : _c.text) === "getElementById" && ((_d = list[i + 3]) === null || _d === void 0 ? void 0 : _d.text) === "(")
            argument = i + 4;
        else if (dollarLookup && list[i].text === "$" && ((_e = list[i + 1]) === null || _e === void 0 ? void 0 : _e.text) === "(")
            argument = i + 2;
        if (argument < 0 || ((_f = list[argument]) === null || _f === void 0 ? void 0 : _f.string) === undefined || ((_g = list[argument + 1]) === null || _g === void 0 ? void 0 : _g.text) !== "+" || !/^[\w$]+$/.test(((_h = list[argument + 2]) === null || _h === void 0 ? void 0 : _h.text) || ""))
            return "continue";
        var prefix = list[argument].string;
        var binding = list[argument + 2].text;
        var end = -1;
        var indexed = false;
        if (((_j = list[argument + 3]) === null || _j === void 0 ? void 0 : _j.text) === ")")
            end = argument + 3;
        else if (((_k = list[argument + 3]) === null || _k === void 0 ? void 0 : _k.text) === "[") {
            var close_1 = pairs.get(argument + 3);
            if (close_1 === undefined || ((_l = list[close_1 + 1]) === null || _l === void 0 ? void 0 : _l.text) !== ")")
                return "continue";
            end = close_1 + 1;
            indexed = true;
        }
        if (end < 0 || ((_m = list[end + 1]) === null || _m === void 0 ? void 0 : _m.text) === "?.")
            return "continue";
        var names = iteratedControlNames(list, i, binding, indexed, pairs);
        if (!names)
            return "continue";
        var ids = names.map(function (name) { return prefix + name; });
        if (!ids.some(function (id) { return removed.has(id); }))
            return "continue";
        result.push({ id: ids.find(function (id) { return removed.has(id); }), start: i, end: end });
    };
    for (var i = 0; i < list.length; i++) {
        _loop_1(i);
    }
    return result;
}
function lookups(list, removed, dollarLookup) {
    var _a, _b, _c, _d, _e, _f, _g;
    var result = [];
    for (var i = 0; i < list.length; i++) {
        if ([".", "?."].includes((_a = list[i - 1]) === null || _a === void 0 ? void 0 : _a.text))
            continue;
        var argument = -1;
        if (list[i].text === "document" && ((_b = list[i + 1]) === null || _b === void 0 ? void 0 : _b.text) === "." && ((_c = list[i + 2]) === null || _c === void 0 ? void 0 : _c.text) === "getElementById" && ((_d = list[i + 3]) === null || _d === void 0 ? void 0 : _d.text) === "(")
            argument = i + 4;
        else if (dollarLookup && list[i].text === "$" && ((_e = list[i + 1]) === null || _e === void 0 ? void 0 : _e.text) === "(")
            argument = i + 2;
        if (argument < 0)
            continue;
        var id = (_f = list[argument]) === null || _f === void 0 ? void 0 : _f.string;
        if (id !== undefined && removed.has(id) && ((_g = list[argument + 1]) === null || _g === void 0 ? void 0 : _g.text) === ")")
            result.push({ id: id, start: i, end: argument + 1 });
    }
    return result;
}
function closingPairs(list) {
    var pairs = new Map();
    var stack = [];
    for (var i = 0; i < list.length; i++) {
        if (["(", "[", "{"].includes(list[i].text))
            stack.push(i);
        else if ([")", "]", "}"].includes(list[i].text)) {
            var start = stack.pop();
            if (start !== undefined)
                pairs.set(start, i);
        }
    }
    return pairs;
}
/** A guard applies to its consequent, never to every occurrence of the ID. */
function guardedLookup(list, lookup, refs, pairs) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
    var _loop_2 = function (ref) {
        if (ref.id !== lookup.id || ref.end >= lookup.start)
            return "continue";
        if (((_a = list[ref.end + 1]) === null || _a === void 0 ? void 0 : _a.text) === "&&" && ref.end + 2 === lookup.start)
            return { value: true };
        var negative = ((_b = list[ref.start - 1]) === null || _b === void 0 ? void 0 : _b.text) === "!";
        var ifIndex = ref.start - (negative ? 3 : 2);
        if (((_c = list[ifIndex]) === null || _c === void 0 ? void 0 : _c.text) !== "if" || ((_d = list[ifIndex + 1]) === null || _d === void 0 ? void 0 : _d.text) !== "(" || ((_e = list[ref.end + 1]) === null || _e === void 0 ? void 0 : _e.text) !== ")")
            return "continue";
        var body = ref.end + 2;
        if (negative) {
            // Only an immediate `return;` proves that execution cannot reach the
            // following statements when the lookup is absent.
            var returnIndex = ((_f = list[body]) === null || _f === void 0 ? void 0 : _f.text) === "{" ? body + 1 : body;
            if (((_g = list[returnIndex]) === null || _g === void 0 ? void 0 : _g.text) !== "return" || ((_h = list[returnIndex + 1]) === null || _h === void 0 ? void 0 : _h.text) !== ";")
                return "continue";
            var bodyEnd = ((_j = list[body]) === null || _j === void 0 ? void 0 : _j.text) === "{" ? pairs.get(body) : returnIndex + 1;
            if (bodyEnd === undefined || lookup.start <= bodyEnd || ((_k = list[bodyEnd + 1]) === null || _k === void 0 ? void 0 : _k.text) === "else")
                return "continue";
            var containing = __spreadArray([], pairs, true).filter(function (_a) {
                var start = _a[0], end = _a[1];
                return list[start].text === "{" && start < ifIndex && end > ifIndex;
            }).sort(function (a, b) { return b[0] - a[0]; })[0];
            if (!containing || lookup.start < containing[1])
                return { value: true };
        }
        else {
            var end = ((_l = list[body]) === null || _l === void 0 ? void 0 : _l.text) === "{" ? pairs.get(body) : list.findIndex(function (token, index) { return index >= body && token.text === ";"; });
            if (lookup.start >= body && (end === -1 || end === undefined ? lookup.start === body : lookup.start < end))
                return { value: true };
        }
    };
    for (var _i = 0, refs_1 = refs; _i < refs_1.length; _i++) {
        var ref = refs_1[_i];
        var state_1 = _loop_2(ref);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    return false;
}
var reasonFor = function (id) { return "\u4EA4\u4E92\u811A\u672C\u5F15\u7528\u5DF2\u5220\u9664\u8282\u70B9 #".concat(id, "\uFF0C\u76F4\u63A5\u8BFB\u53D6\u6216\u8D4B\u503C\u4F1A\u5BFC\u81F4\u5165\u53E3\u4E2D\u65AD\u3002\u8BF7\u4FDD\u7559\u8BE5\u8282\u70B9\uFF0C\u6216\u540C\u6B65\u4FEE\u6539\u4F9D\u8D56\u5B83\u7684\u521D\u59CB\u5316/\u63D0\u4EA4\u811A\u672C\u5E76\u589E\u52A0\u7A7A\u503C\u4FDD\u62A4\uFF1B\u4E0D\u8981\u53EA\u66FF\u6362\u5F39\u7A97\u7ED3\u6784\u3002"); };
function referenceContext(before, after) {
    var previous = sourceParts(before);
    var next = sourceParts(after);
    var removed = new Set(__spreadArray([], previous.ids, true).filter(function (id) { return !next.ids.has(id); }));
    var scriptTokens = next.scripts.map(tokens);
    var lists = __spreadArray(__spreadArray([], scriptTokens, true), next.inline.map(tokens), true);
    for (var _i = 0, _a = dynamicallyCreatedIds(lists); _i < _a.length; _i++) {
        var id = _a[_i];
        removed.delete(id);
    }
    return { removed: removed, lists: lists, dollarLookup: dollarIsIdLookup(scriptTokens) };
}
/** Reject only newly removed static IDs with a remaining unguarded direct
 * dereference. Existing missing IDs and ordinary field removals remain editable. */
function validateRemovedPrototypeDomReferences(before, after) {
    var _a, _b;
    if (!before || before === after)
        return [];
    var _c = referenceContext(before, after), removed = _c.removed, lists = _c.lists, dollarLookup = _c.dollarLookup;
    var unsafe = new Set();
    for (var _i = 0, lists_2 = lists; _i < lists_2.length; _i++) {
        var list = lists_2[_i];
        var refs = lookups(list, removed, dollarLookup);
        var pairs = closingPairs(list);
        for (var _d = 0, refs_2 = refs; _d < refs_2.length; _d++) {
            var ref = refs_2[_d];
            if ([".", "["].includes((_a = list[ref.end + 1]) === null || _a === void 0 ? void 0 : _a.text) && !guardedLookup(list, ref, refs, pairs))
                unsafe.add(ref.id);
        }
        for (var _e = 0, _f = dynamicRemovedLookups(list, removed, dollarLookup); _e < _f.length; _e++) {
            var ref = _f[_e];
            if ([".", "["].includes((_b = list[ref.end + 1]) === null || _b === void 0 ? void 0 : _b.text))
                unsafe.add(ref.id);
        }
    }
    return __spreadArray([], unsafe, true).map(reasonFor);
}
function locatedParts(html) {
    var result = [];
    var walk = function (node) {
        var _a, _b, _c, _d, _e, _f, _g;
        var _loop_3 = function (attr) {
            var loc = (_b = (_a = node.sourceCodeLocation) === null || _a === void 0 ? void 0 : _a.attrs) === null || _b === void 0 ? void 0 : _b[attr.name];
            if (!loc || !/^on[a-z]+$/.test(attr.name))
                return "continue";
            var raw = html.slice(loc.startOffset, loc.endOffset);
            var prefix = (_c = raw.match(/^[^=]+=[\t\n\f\r ]*/)) === null || _c === void 0 ? void 0 : _c[0];
            if (!prefix)
                return "continue";
            var quote = raw[prefix.length];
            var quoted = quote === '"' || quote === "'";
            var encode = function (source) { return source.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(quote === "'" ? /'/g : /"/g, quote === "'" ? "&#39;" : "&quot;"); };
            result.push({ kind: "inline", source: attr.value, start: loc.startOffset + (quoted ? prefix.length + 1 : 0), end: loc.endOffset - (quoted ? 1 : 0), encode: quoted ? encode : function (source) { return "".concat(prefix, "\"").concat(encode(source), "\""); } });
        };
        for (var _i = 0, _h = node.attrs || []; _i < _h.length; _i++) {
            var attr = _h[_i];
            _loop_3(attr);
        }
        if (node.tagName === "script") {
            var type = ((_e = (_d = node.attrs) === null || _d === void 0 ? void 0 : _d.find(function (attr) { return attr.name === "type"; })) === null || _e === void 0 ? void 0 : _e.value) || "";
            var loc = node.sourceCodeLocation;
            if ((!type || /^(?:module|(?:text|application)\/(?:java|ecma)script)$/i.test(type)) && (loc === null || loc === void 0 ? void 0 : loc.startTag)) {
                var start = loc.startTag.endOffset;
                var end = (_g = (_f = loc.endTag) === null || _f === void 0 ? void 0 : _f.startOffset) !== null && _g !== void 0 ? _g : loc.endOffset;
                result.push({ kind: "script", source: html.slice(start, end), start: start, end: end, encode: function (source) { return source; } });
            }
            return;
        }
        for (var _j = 0, _k = node.childNodes || []; _j < _k.length; _j++) {
            var child = _k[_j];
            walk(child);
        }
    };
    walk((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html, { sourceCodeLocationInfo: true }));
    return result;
}
function topLevelHandlers(parts) {
    var _a, _b, _c, _d, _e;
    var result = [];
    for (var _i = 0, parts_1 = parts; _i < parts_1.length; _i++) {
        var part = parts_1[_i];
        if (part.kind !== "script")
            continue;
        var list = tokens(part.source);
        var pairs = closingPairs(list);
        var _loop_4 = function (i) {
            if (list[i].text !== "function" || !/^[A-Za-z_$][\w$]*$/.test(((_a = list[i + 1]) === null || _a === void 0 ? void 0 : _a.text) || "") || ((_b = list[i + 2]) === null || _b === void 0 ? void 0 : _b.text) !== "(")
                return "continue";
            var start = ((_c = list[i - 1]) === null || _c === void 0 ? void 0 : _c.text) === "async" ? i - 1 : i;
            if (start > 0 && ![";", "}"].includes(list[start - 1].text))
                return "continue";
            if (__spreadArray([], pairs, true).some(function (_a) {
                var open = _a[0], close = _a[1];
                return open < start && close > start;
            }))
                return "continue";
            var body = ((_d = pairs.get(i + 2)) !== null && _d !== void 0 ? _d : -2) + 1;
            var end = ((_e = list[body]) === null || _e === void 0 ? void 0 : _e.text) === "{" ? pairs.get(body) : undefined;
            if (end === undefined)
                return "continue";
            result.push({ name: list[i + 1].text, source: part.source.slice(list[start].start, list[end].end), start: part.start + list[start].start, end: part.start + list[end].end, part: part });
        };
        for (var i = 0; i < list.length; i++) {
            _loop_4(i);
        }
    }
    return result;
}
function hasDynamicHandlerAccess(html, parts) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u;
    // Reachability cannot be proved across external scripts, code generation,
    // dynamic imports or discovery/aliasing of the global object.
    if (/<script\b[^>]*\bsrc\s*=/i.test(html) || /<script\b[^>]*\btype\s*=\s*["']?module\b/i.test(html))
        return true;
    for (var _i = 0, parts_2 = parts; _i < parts_2.length; _i++) {
        var part = parts_2[_i];
        var list = tokens(part.source);
        for (var i = 0; i < list.length; i++) {
            var token = list[i].text;
            if (["eval", "Function", "import"].includes(token))
                return true;
            if (["window", "globalThis", "self"].includes(token)) {
                var equalityBefore = ((_a = list[i - 1]) === null || _a === void 0 ? void 0 : _a.text) === "=" && ["=", "!"].includes((_b = list[i - 2]) === null || _b === void 0 ? void 0 : _b.text);
                var equalityAfter = ["=", "!"].includes((_c = list[i + 1]) === null || _c === void 0 ? void 0 : _c.text) && ((_d = list[i + 2]) === null || _d === void 0 ? void 0 : _d.text) === "=";
                if (((_e = list[i + 1]) === null || _e === void 0 ? void 0 : _e.text) !== "." && !equalityBefore && !equalityAfter)
                    return true;
                var end = i;
                while (((_f = list[end + 1]) === null || _f === void 0 ? void 0 : _f.text) === "." && /^[A-Za-z_$][\w$]*$/.test(((_g = list[end + 2]) === null || _g === void 0 ? void 0 : _g.text) || ""))
                    end += 2;
                if (["[", "?."].includes((_h = list[end + 1]) === null || _h === void 0 ? void 0 : _h.text))
                    return true;
            }
            if (token === "this" && ["[", "?."].includes((_j = list[i + 1]) === null || _j === void 0 ? void 0 : _j.text))
                return true;
            if (token === "constructor" && [".", "?."].includes((_k = list[i - 1]) === null || _k === void 0 ? void 0 : _k.text))
                return true;
            if (["Object", "Reflect"].includes(token) && ((_l = list[i + 1]) === null || _l === void 0 ? void 0 : _l.text) === "." && ["keys", "values", "entries", "getOwnPropertyNames", "getOwnPropertyDescriptors", "ownKeys", "get"].includes((_m = list[i + 2]) === null || _m === void 0 ? void 0 : _m.text))
                return true;
            if (["setTimeout", "setInterval"].includes(token) && ((_o = list[i + 1]) === null || _o === void 0 ? void 0 : _o.text) === "(") {
                var callback = ((_p = list[i + 2]) === null || _p === void 0 ? void 0 : _p.text) === "async" ? i + 3 : i + 2;
                var callbackEnd = ((_q = list[callback]) === null || _q === void 0 ? void 0 : _q.text) === "(" ? closingPairs(list).get(callback) : callback;
                if (((_r = list[callback]) === null || _r === void 0 ? void 0 : _r.text) !== "function" && (callbackEnd === undefined || ((_s = list[callbackEnd + 1]) === null || _s === void 0 ? void 0 : _s.text) !== "=>"))
                    return true;
            }
            if (token === "setAttribute" && ((_t = list[i + 1]) === null || _t === void 0 ? void 0 : _t.text) === "(" && /^on/i.test(((_u = list[i + 2]) === null || _u === void 0 ? void 0 : _u.string) || ""))
                return true;
        }
    }
    return false;
}
function mentionsOutside(html, name, ranges) {
    var _loop_5 = function (at) {
        if (!ranges.some(function (range) { return at >= range.start && at + name.length <= range.end; }))
            return { value: true };
    };
    // Deliberately include strings, generated HTML, URLs and comments. A false
    // positive leaves the function for the agent, never silently deletes it.
    for (var at = html.indexOf(name); at >= 0; at = html.indexOf(name, at + name.length)) {
        var state_2 = _loop_5(at);
        if (typeof state_2 === "object")
            return state_2.value;
    }
    return false;
}
function removeOrphanedInlineHandlers(before, after, removed, dollarLookup) {
    var previousParts = locatedParts(before);
    var nextParts = locatedParts(after);
    if (hasDynamicHandlerAccess(before, previousParts) || hasDynamicHandlerAccess(after, nextParts))
        return { html: after, removedHandlers: [] };
    var previous = topLevelHandlers(previousParts);
    var next = topLevelHandlers(nextParts);
    var removals = [];
    var _loop_6 = function (handler) {
        var old = previous.filter(function (item) { return item.name === handler.name; });
        if (old.length !== 1 || next.filter(function (item) { return item.name === handler.name; }).length !== 1 || old[0].source !== handler.source)
            return "continue";
        var list = tokens(handler.source);
        var refs = lookups(list, removed, dollarLookup);
        var pairs = closingPairs(list);
        if (!refs.some(function (ref) { var _a; return [".", "["].includes((_a = list[ref.end + 1]) === null || _a === void 0 ? void 0 : _a.text) && !guardedLookup(list, ref, refs, pairs); }))
            return "continue";
        var oldInlineEntries = previousParts.filter(function (part) { return part.kind === "inline" && tokens(part.source).some(function (token, index, all) { var _a; return token.text === handler.name && ((_a = all[index + 1]) === null || _a === void 0 ? void 0 : _a.text) === "("; }); });
        if (!oldInlineEntries.length || mentionsOutside(before, handler.name, __spreadArray([old[0]], oldInlineEntries, true)))
            return "continue";
        if (mentionsOutside(after, handler.name, [handler]))
            return "continue";
        // Never hide parse errors, or delete a partial declaration because of a
        // syntax shape the small static scanner did not understand.
        var remaining = handler.part.source.slice(0, handler.start - handler.part.start) + handler.part.source.slice(handler.end - handler.part.start);
        try {
            new Function(remaining);
        }
        catch (_c) {
            return "continue";
        }
        removals.push(handler);
    };
    for (var _i = 0, next_1 = next; _i < next_1.length; _i++) {
        var handler = next_1[_i];
        _loop_6(handler);
    }
    var html = after;
    for (var _a = 0, _b = __spreadArray([], removals, true).sort(function (a, b) { return b.start - a.start; }); _a < _b.length; _a++) {
        var item = _b[_a];
        html = html.slice(0, item.start) + html.slice(item.end);
    }
    return { html: html, removedHandlers: removals.map(function (item) { return item.name; }) };
}
var UI_PROPERTIES = new Set(["textContent", "innerText", "value", "checked", "disabled", "selected", "hidden", "readOnly", "placeholder", "title"]);
/** Explicit optional text fields and search selects with an 'all' value have
 * an empty fallback. Never infer defaults for submission fields from their ID. */
function optionalEmptyValueIds(html) {
    var ids = new Set();
    var attr = function (node, name) { var _a, _b; return (_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value; };
    var text = function (node) { return node.value || (node.childNodes || []).map(text).join(''); };
    var labels = new Map();
    var collectLabels = function (node) {
        var target = attr(node, 'for');
        if (node.tagName === 'label' && target)
            labels.set(target, __spreadArray(__spreadArray([], (labels.get(target) || []), true), [node], false));
        for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            collectLabels(child);
        }
    };
    var root = (0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html);
    collectLabels(root);
    var walk = function (node, searchForm) {
        var _a;
        if (searchForm === void 0) { searchForm = false; }
        if (node.tagName === 'form')
            searchForm = attr(node, 'role') === 'search' ||
                /(?:^|\s)(?:filters|filter-form|search-form)(?:\s|$)/.test(attr(node, 'class') || '');
        if (searchForm && node.tagName === 'select' && attr(node, 'id') &&
            attr(node, 'required') === undefined && attr(node, 'multiple') === undefined &&
            ((_a = node.childNodes) === null || _a === void 0 ? void 0 : _a.some(function (option) { return option.tagName === 'option' && attr(option, 'value') === '' &&
                /^(?:全部|所有|不限|all\b)/i.test(text(option).trim()); })))
            ids.add(attr(node, 'id'));
        var id = attr(node, 'id');
        var fieldLabels = id ? labels.get(id) || [] : [];
        var optionalText = __spreadArray([attr(node, 'placeholder'), attr(node, 'aria-label')], fieldLabels.map(text), true).filter(Boolean).join(' ');
        // An explicit optional text field can safely behave as an empty input
        // after deletion. Required/unmarked submission fields remain protected.
        if (id && (node.tagName === 'textarea' || (node.tagName === 'input' && ['text', 'search', ''].includes(attr(node, 'type') || ''))) &&
            attr(node, 'required') === undefined && attr(node, 'aria-required') !== 'true' &&
            !fieldLabels.some(function (label) { return /(?:^|\s)required(?:\s|$)/.test(attr(label, 'class') || '') || /必填/.test(text(label)); }) &&
            /选填|非必填|\boptional\b/i.test(optionalText))
            ids.add(id);
        for (var _i = 0, _b = node.childNodes || []; _i < _b.length; _i++) {
            var child = _b[_i];
            walk(child, searchForm);
        }
    };
    walk(root);
    return ids;
}
/** Repair standalone UI writes and explicitly optional empty-value reads.
 * The lookup and RHS/arguments are each evaluated once; other reads stay visible
 * to the agent repair loop. No placeholder DOM or broad exception swallowing. */
function repairRemovedPrototypeDomReferences(before, after) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x;
    if (!before || before === after)
        return { html: after, repairedIds: [], remainingReasons: [] };
    after = (0, prototypeOrphanedSurfaces_js_1.pruneNewlyOrphanedPrototypeSurfaces)(before, after).html;
    // A deleted heading can be selected by tag/class and cached in an alias, so
    // ID-only dependency repair cannot see its stale presentation focus.
    var focusEdits = locatedParts(after).map(function (part) { return ({ part: part, value: (0, prototypeFocusRepair_js_1.guardPrototypeDomFocus)(part.source) }); }).filter(function (e) { return e.value !== e.part.source; });
    for (var _i = 0, _y = focusEdits.sort(function (a, b) { return b.part.start - a.part.start; }); _i < _y.length; _i++) {
        var _z = _y[_i], part = _z.part, value = _z.value;
        after = after.slice(0, part.start) + part.encode(value) + after.slice(part.end);
    }
    var _0 = referenceContext(before, after), removed = _0.removed, dollarLookup = _0.dollarLookup;
    if (!removed.size)
        return { html: after, repairedIds: [], remainingReasons: [] };
    var optionalEmptyValues = optionalEmptyValueIds(before);
    var orphanRepair = removeOrphanedInlineHandlers(before, after, removed, dollarLookup);
    after = orphanRepair.html;
    var htmlEdits = [];
    var repairedIds = new Set();
    var _loop_7 = function (part) {
        var list = tokens(part.source);
        var refs = lookups(list, removed, dollarLookup);
        var pairs = closingPairs(list);
        var edits = [];
        var _loop_8 = function (ref) {
            if (guardedLookup(list, ref, refs, pairs))
                return "continue";
            // A removed optional filter means 'all', not a stale selection and not
            // an aborted query. Preserve lookup evaluation and remaining filters.
            if (optionalEmptyValues.has(ref.id) && ((_a = list[ref.end + 1]) === null || _a === void 0 ? void 0 : _a.text) === '.' && ((_b = list[ref.end + 2]) === null || _b === void 0 ? void 0 : _b.text) === 'value' &&
                ((_c = list[ref.start - 1]) === null || _c === void 0 ? void 0 : _c.text) !== 'delete' &&
                !(['+', '-'].includes((_d = list[ref.start - 1]) === null || _d === void 0 ? void 0 : _d.text) && ((_e = list[ref.start - 2]) === null || _e === void 0 ? void 0 : _e.text) === ((_f = list[ref.start - 1]) === null || _f === void 0 ? void 0 : _f.text)) &&
                (!list[ref.end + 3] || [',', ';', ')', '}', ']', '||', '&&', '?'].includes(list[ref.end + 3].text) ||
                    (((_g = list[ref.end + 3]) === null || _g === void 0 ? void 0 : _g.text) === '.' && ((_h = list[ref.end + 4]) === null || _h === void 0 ? void 0 : _h.text) === 'trim' && ((_j = list[ref.end + 5]) === null || _j === void 0 ? void 0 : _j.text) === '('))) {
                var lookup_1 = part.source.slice(list[ref.start].start, list[ref.end].end);
                edits.push({ start: list[ref.start].start, end: list[ref.end + 2].end, value: "(".concat(lookup_1, "?.value ?? '')"), id: ref.id });
                return "continue";
            }
            // Parentheses/brackets include for headers, conditions and nested calls.
            if (__spreadArray([], pairs, true).some(function (_a) {
                var start = _a[0], end = _a[1];
                return start < ref.start && end > ref.start && list[start].text !== "{";
            }))
                return "continue";
            if (ref.start > 0 && ![";", "{", "}"].includes(list[ref.start - 1].text))
                return "continue";
            if (((_k = list[ref.end + 1]) === null || _k === void 0 ? void 0 : _k.text) !== ".")
                return "continue";
            var lookup = part.source.slice(list[ref.start].start, list[ref.end].end);
            var end = -1;
            var replacement = "";
            var property = (_l = list[ref.end + 2]) === null || _l === void 0 ? void 0 : _l.text;
            if (UI_PROPERTIES.has(property) && ((_m = list[ref.end + 3]) === null || _m === void 0 ? void 0 : _m.text) === "=" && !["=", ">"].includes((_o = list[ref.end + 4]) === null || _o === void 0 ? void 0 : _o.text)) {
                var rhs_1 = ref.end + 4;
                var cursor = rhs_1;
                var sequence = false;
                for (; cursor < list.length; cursor++) {
                    if ([";", "}"].includes(list[cursor].text))
                        break;
                    if (list[cursor].text === ",")
                        sequence = true;
                    if (pairs.has(cursor))
                        cursor = pairs.get(cursor);
                }
                if (cursor === rhs_1 || sequence)
                    return "continue";
                end = cursor - 1;
                // A remaining deleted-node read inside the RHS needs semantic repair.
                if (refs.some(function (other) { var _a; return other.start >= rhs_1 && other.start <= end && [".", "["].includes((_a = list[other.end + 1]) === null || _a === void 0 ? void 0 : _a.text); }))
                    return "continue";
                var value = part.source.slice(list[rhs_1].start, list[end].end);
                replacement = "((__pmNode, __pmValue) => { if (__pmNode) __pmNode.".concat(property, " = __pmValue; })(").concat(lookup, ", (").concat(value, "))");
            }
            else if (property === "classList" && ((_p = list[ref.end + 3]) === null || _p === void 0 ? void 0 : _p.text) === "." && ["add", "remove", "toggle"].includes((_q = list[ref.end + 4]) === null || _q === void 0 ? void 0 : _q.text) && ((_r = list[ref.end + 5]) === null || _r === void 0 ? void 0 : _r.text) === "(") {
                end = (_s = pairs.get(ref.end + 5)) !== null && _s !== void 0 ? _s : -1;
                if (end < 0 || (end + 1 < list.length && ![";", "}"].includes(list[end + 1].text)))
                    return "continue";
                if (refs.some(function (other) { var _a; return other.start > ref.end && other.start < end && [".", "["].includes((_a = list[other.end + 1]) === null || _a === void 0 ? void 0 : _a.text); }))
                    return "continue";
                var args = part.source.slice(list[ref.end + 5].end, list[end].start);
                replacement = "((__pmNode, ...__pmArgs) => { if (__pmNode) __pmNode.classList.".concat(list[ref.end + 4].text, "(...__pmArgs); })(").concat(lookup).concat(args.trim() ? ", ".concat(args) : "", ")");
            }
            if (end >= 0 && replacement)
                edits.push({ start: list[ref.start].start, end: list[end].end, value: replacement, id: ref.id });
        };
        for (var _5 = 0, refs_3 = refs; _5 < refs_3.length; _5++) {
            var ref = refs_3[_5];
            _loop_8(ref);
        }
        for (var _6 = 0, _7 = dynamicRemovedLookups(list, removed, dollarLookup); _6 < _7.length; _6++) {
            var ref = _7[_6];
            if (((_t = list[ref.end + 1]) === null || _t === void 0 ? void 0 : _t.text) !== ".")
                continue;
            var property = (_u = list[ref.end + 2]) === null || _u === void 0 ? void 0 : _u.text;
            if (!property || !/^[\w$]+$/.test(property))
                continue;
            var lookup = part.source.slice(list[ref.start].start, list[ref.end].end);
            if (((_v = list[ref.end + 3]) === null || _v === void 0 ? void 0 : _v.text) === "(") {
                edits.push({ start: list[ref.end + 1].start, end: list[ref.end + 1].end, value: "?.", id: ref.id });
                continue;
            }
            if (((_w = list[ref.end + 3]) === null || _w === void 0 ? void 0 : _w.text) !== "=" || ["=", ">"].includes(((_x = list[ref.end + 4]) === null || _x === void 0 ? void 0 : _x.text) || ""))
                continue;
            var rhs = ref.end + 4;
            var cursor = rhs;
            var sequence = false;
            for (; cursor < list.length; cursor++) {
                if ([";", "}"].includes(list[cursor].text))
                    break;
                if (list[cursor].text === ",")
                    sequence = true;
                if (pairs.has(cursor))
                    cursor = pairs.get(cursor);
            }
            if (cursor === rhs || sequence)
                continue;
            var value = part.source.slice(list[rhs].start, list[cursor - 1].end);
            edits.push({
                start: list[ref.start].start,
                end: list[cursor - 1].end,
                value: "((__pmNode, __pmValue) => { if (__pmNode) __pmNode.".concat(property, " = __pmValue; })(").concat(lookup, ", (").concat(value, "))"),
                id: ref.id,
            });
        }
        if (!edits.length)
            return "continue";
        var updated = part.source;
        for (var _8 = 0, _9 = __spreadArray([], edits, true).sort(function (a, b) { return b.start - a.start; }); _8 < _9.length; _8++) {
            var edit = _9[_8];
            updated = updated.slice(0, edit.start) + edit.value + updated.slice(edit.end);
        }
        // Compilation is read-only and prevents unsupported ASI/module syntax from
        // turning a conservative rewrite into a syntax error. Nothing is executed.
        try {
            new Function(updated);
        }
        catch (_10) {
            return "continue";
        }
        htmlEdits.push({ start: part.start, end: part.end, value: part.encode(updated) });
        for (var _11 = 0, edits_1 = edits; _11 < edits_1.length; _11++) {
            var edit = edits_1[_11];
            repairedIds.add(edit.id);
        }
    };
    for (var _1 = 0, _2 = locatedParts(after); _1 < _2.length; _1++) {
        var part = _2[_1];
        _loop_7(part);
    }
    var html = after;
    for (var _3 = 0, _4 = htmlEdits.sort(function (a, b) { return b.start - a.start; }); _3 < _4.length; _3++) {
        var edit = _4[_3];
        html = html.slice(0, edit.start) + edit.value + html.slice(edit.end);
    }
    return __assign({ html: html, repairedIds: __spreadArray([], repairedIds, true), remainingReasons: validateRemovedPrototypeDomReferences(before, html) }, (orphanRepair.removedHandlers.length ? { removedHandlers: orphanRepair.removedHandlers } : {}));
}
/** AI may patch only script fragments that actually reference a removed ID. */
function prototypeDependencyRepairContext(before, after) {
    var removed = referenceContext(before, after).removed;
    return { removedIds: __spreadArray([], removed, true), reasons: validateRemovedPrototypeDomReferences(before, after),
        scripts: locatedParts(after).map(function (part, index) { return ({ index: index, source: part.source }); }) };
}
function applyPrototypeDependencyPatches(before, after, patches) {
    if (!Array.isArray(patches) || !patches.length || patches.length > 40)
        throw new Error('脚本修复未返回有效补丁，草稿已保留');
    after = (0, prototypeOrphanedSurfaces_js_1.pruneNewlyOrphanedPrototypeSurfaces)(before, after).html;
    var _a = referenceContext(before, after), removed = _a.removed, dollarLookup = _a.dollarLookup;
    var parts = locatedParts(after);
    var changes = new Map();
    var _loop_9 = function (patch) {
        var part = parts[patch === null || patch === void 0 ? void 0 : patch.index];
        if (!Number.isInteger(patch === null || patch === void 0 ? void 0 : patch.index) || !part || typeof patch.before !== 'string' || typeof patch.after !== 'string' ||
            !patch.before.trim() || patch.before.length > 6000 || patch.after.length > 12000 || /<\/script/i.test(patch.after))
            throw new Error('脚本修复补丁超出允许范围');
        var at = part.source.indexOf(patch.before);
        if (at < 0 || part.source.indexOf(patch.before, at + 1) >= 0 || !lookups(tokens(patch.before), removed, dollarLookup).length)
            throw new Error('脚本修复未精确匹配已删除节点的依赖');
        var edits = changes.get(patch.index) || [];
        if (edits.some(function (edit) { return at < edit.end && at + patch.before.length > edit.start; }))
            throw new Error('脚本修复补丁存在重叠');
        edits.push({ start: at, end: at + patch.before.length, value: patch.after });
        changes.set(patch.index, edits);
    };
    for (var _i = 0, patches_1 = patches; _i < patches_1.length; _i++) {
        var patch = patches_1[_i];
        _loop_9(patch);
    }
    var html = after;
    for (var _b = 0, _c = __spreadArray([], changes, true).sort(function (a, b) { return parts[b[0]].start - parts[a[0]].start; }); _b < _c.length; _b++) {
        var _d = _c[_b], index = _d[0], edits = _d[1];
        var part = parts[index];
        var source = part.source;
        for (var _e = 0, _f = edits.sort(function (a, b) { return b.start - a.start; }); _e < _f.length; _e++) {
            var edit = _f[_e];
            source = source.slice(0, edit.start) + edit.value + source.slice(edit.end);
        }
        try {
            new Function(source);
        }
        catch (_g) {
            throw new Error('修复后的脚本语法未通过校验，草稿已保留');
        }
        html = html.slice(0, part.start) + part.encode(source) + html.slice(part.end);
    }
    var remaining = validateRemovedPrototypeDomReferences(before, html);
    if (remaining.length)
        throw new Error(remaining.join('；'));
    return html;
}

"use strict";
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
exports.prototypeIdentityDigest = prototypeIdentityDigest;
exports.normalizePrototypeNodeIds = normalizePrototypeNodeIds;
exports.stampPrototypeNodeIds = stampPrototypeNodeIds;
var parse5_1 = require("parse5");
var NODE_ID_ATTR = 'data-pm-node-id';
var NON_VISUAL_TAGS = new Set(['html', 'head', 'body', 'style', 'script', 'link', 'meta', 'title', 'template', 'noscript']);
function attr(node, name) { var _a, _b, _c; return (_c = (_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === name; })) === null || _b === void 0 ? void 0 : _b.value) !== null && _c !== void 0 ? _c : null; }
function setAttr(node, name, value) { node.attrs || (node.attrs = []); var old = node.attrs.find(function (a) { return a.name === name; }); if (old)
    old.value = value;
else
    node.attrs.push({ name: name, value: value }); }
function isElement(node) { return Boolean(node.tagName); }
function parseSource(source) { return { root: (!/(?:<!doctype\s+html|<html\b)/i.test(source) ? (0, parse5_1.parseFragment)(source) : (0, parse5_1.parse)(source)) }; }
function serializeSource(root) { return (0, parse5_1.serialize)(root); }
/** Portable SHA-1 only for backwards-compatible node identity, not security. */
function prototypeIdentityDigest(value, length) {
    if (length === void 0) { length = 14; }
    var bytes = new TextEncoder().encode(value), size = Math.ceil((bytes.length + 9) / 64) * 64, data = new Uint8Array(size);
    data.set(bytes);
    data[bytes.length] = 128;
    var view = new DataView(data.buffer);
    view.setUint32(size - 8, Math.floor(bytes.length / 0x20000000));
    view.setUint32(size - 4, (bytes.length * 8) >>> 0);
    var h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    var w = new Uint32Array(80);
    var rol = function (n, b) { return (n << b) | (n >>> (32 - b)); };
    for (var offset = 0; offset < size; offset += 64) {
        for (var i = 0; i < 16; i++)
            w[i] = view.getUint32(offset + i * 4);
        for (var i = 16; i < 80; i++)
            w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
        var a = h0, b = h1, c = h2, d = h3, e = h4;
        for (var i = 0; i < 80; i++) {
            var f = i < 20 ? (b & c) | (~b & d) : i < 40 ? b ^ c ^ d : i < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d;
            var k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
            var t = (rol(a, 5) + f + e + k + w[i]) | 0;
            e = d;
            d = c;
            c = rol(b, 30);
            b = a;
            a = t;
        }
        h0 = (h0 + a) | 0;
        h1 = (h1 + b) | 0;
        h2 = (h2 + c) | 0;
        h3 = (h3 + d) | 0;
        h4 = (h4 + e) | 0;
    }
    return [h0, h1, h2, h3, h4].map(function (n) { return (n >>> 0).toString(16).padStart(8, '0'); }).join('').slice(0, length);
}
var digest = prototypeIdentityDigest;
function semanticIdentity(node) {
    var _a;
    for (var _i = 0, _b = [
        "id",
        "data-pm-block-id",
        "data-pm-mark-id",
        "data-scope-id",
        "data-scope",
    ]; _i < _b.length; _i++) {
        var name_1 = _b[_i];
        var value = (_a = attr(node, name_1)) === null || _a === void 0 ? void 0 : _a.trim();
        if (value)
            return "".concat(name_1, ":").concat(value);
    }
    return null;
}
/**
 * 为可编辑 DOM 节点补稳定身份。业务语义节点按自身稳定属性生成 ID；普通节点
 * 按源码树路径生成 ID。结构变化后只重排未被交互引用的路径型 ID；业务和交互节点 ID 保持稳定。
 */
function normalizePrototypeNodeIds(source) {
    var parsed = parseSource(String(source || ""));
    var used = new Set();
    var nodeIds = [];
    // A path identity used by executable code/CSS is a public interaction target.
    // Keep it stable even when a sibling is inserted. Reserve it before walking so
    // newly generated path identities cannot steal it from a later sibling.
    var referenced = new Set();
    var collectReferences = function (node) {
        var texts = (node.attrs || []).filter(function (a) { return a.name !== NODE_ID_ATTR; }).map(function (a) { return a.value; });
        if (node.tagName === "script" || node.tagName === "style") {
            texts.push.apply(texts, (node.childNodes || []).map(function (child) { return child.value || ""; }));
        }
        for (var _i = 0, texts_1 = texts; _i < texts_1.length; _i++) {
            var text = texts_1[_i];
            for (var _a = 0, _b = text.matchAll(/(?<![\w-])pm-path-[\w-]+(?![\w-])/g); _a < _b.length; _a++) {
                var match = _b[_a];
                referenced.add(match[0]);
            }
        }
        for (var _c = 0, _d = node.childNodes || []; _c < _d.length; _c++) {
            var child = _d[_c];
            collectReferences(child);
        }
    };
    collectReferences(parsed.root);
    var visit = function (parent, parentPath) {
        var _a;
        var elementIndex = 0;
        for (var _i = 0, _b = parent.childNodes || []; _i < _b.length; _i++) {
            var child = _b[_i];
            if (!isElement(child))
                continue;
            var pathParts = __spreadArray(__spreadArray([], parentPath, true), [elementIndex++], false);
            var tag = String(child.tagName || "").toLowerCase();
            if (!NON_VISUAL_TAGS.has(tag)) {
                var semantic = semanticIdentity(child);
                var current = ((_a = attr(child, NODE_ID_ATTR)) === null || _a === void 0 ? void 0 : _a.trim()) || "";
                var generated = semantic
                    ? "pm-node-".concat(digest("".concat(tag, ":").concat(semantic)))
                    : "pm-path-".concat(pathParts.join("-"));
                // 未被交互引用的路径 ID 仍随结构更新；被引用的 ID 属于交互契约。
                var nextId = current && (!current.startsWith("pm-path-") || referenced.has(current)) ? current : generated;
                if (used.has(nextId) || (referenced.has(nextId) && nextId !== current)) {
                    var base = "".concat(generated, "-").concat(digest(pathParts.join("/"), 6));
                    nextId = base;
                    var suffix = 1;
                    while (used.has(nextId) || referenced.has(nextId))
                        nextId = "".concat(base, "-").concat(suffix++);
                }
                used.add(nextId);
                setAttr(child, NODE_ID_ATTR, nextId);
                nodeIds.push(nextId);
            }
            visit(child, pathParts);
        }
    };
    visit(parsed.root, []);
    var html = serializeSource(parsed.root);
    return { html: html, changed: html !== String(source || ""), nodeIds: nodeIds };
}
/** Add host identity attributes using source offsets. Business markup, CSS and
 * scripts keep their original bytes; stamping happens before preview acceptance. */
function stampPrototypeNodeIds(source) {
    source = String(source || '');
    if (!source.trim())
        return { html: source, changed: false, nodeIds: [] };
    var normalized = normalizePrototypeNodeIds(source);
    var root = (!/(?:<!doctype\s+html|<html\b)/i.test(source) ? (0, parse5_1.parseFragment)(source, { sourceCodeLocationInfo: true }) : (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true }));
    var edits = [];
    var index = 0;
    var visit = function (parent) {
        var _a;
        for (var _i = 0, _b = parent.childNodes || []; _i < _b.length; _i++) {
            var child = _b[_i];
            if (!isElement(child))
                continue;
            if (!NON_VISUAL_TAGS.has(String(child.tagName).toLowerCase())) {
                var id = normalized.nodeIds[index++];
                var location_1 = child.sourceCodeLocation;
                if (id && attr(child, NODE_ID_ATTR) !== id && (location_1 === null || location_1 === void 0 ? void 0 : location_1.startTag)) {
                    var old = (_a = location_1.attrs) === null || _a === void 0 ? void 0 : _a[NODE_ID_ATTR];
                    if (old)
                        edits.push({ start: old.startOffset, end: old.endOffset, text: NODE_ID_ATTR + '="' + id + '"' });
                    else {
                        var end = location_1.startTag.endOffset - (source[location_1.startTag.endOffset - 2] === '/' ? 2 : 1);
                        edits.push({ start: end, end: end, text: ' ' + NODE_ID_ATTR + '="' + id + '"' });
                    }
                }
            }
            visit(child);
        }
    };
    visit(root);
    var html = source;
    for (var _i = 0, _a = edits.sort(function (a, b) { return b.start - a.start; }); _i < _a.length; _i++) {
        var edit = _a[_i];
        html = html.slice(0, edit.start) + edit.text + html.slice(edit.end);
    }
    return { html: html, changed: html !== source, nodeIds: normalized.nodeIds };
}

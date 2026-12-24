"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withPrototypeReadCache = withPrototypeReadCache;
exports.parsePrototypeReadOnly = parsePrototypeReadOnly;
exports.parsePrototypeFragmentReadOnly = parsePrototypeFragmentReadOnly;
var parse5_1 = require("parse5");
// Only pure readers may use this parser. Trees live for one synchronous validation,
// never across requests; mutation code must keep using its own parse5 tree.
var active = null;
var chars = 0;
var MAX_CHARS = 16000000;
function withPrototypeReadCache(work) {
    if (active)
        return work();
    active = new Map();
    chars = 0;
    try {
        return work();
    }
    finally {
        active = null;
        chars = 0;
    }
}
function read(source, fragment) {
    var key = (fragment ? 'f:' : 'd:') + source;
    var hit = active === null || active === void 0 ? void 0 : active.get(key);
    if (hit)
        return hit;
    var tree = fragment ? (0, parse5_1.parseFragment)(source, { sourceCodeLocationInfo: true }) : (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
    if (active && key.length <= MAX_CHARS) {
        while (active.size && (active.size >= 4 || chars + key.length > MAX_CHARS)) {
            var oldest = active.keys().next().value;
            chars -= oldest.length;
            active.delete(oldest);
        }
        active.set(key, tree);
        chars += key.length;
    }
    return tree;
}
function parsePrototypeReadOnly(source, _options) { return read(source, false); }
function parsePrototypeFragmentReadOnly(source, _options) { return read(source, true); }

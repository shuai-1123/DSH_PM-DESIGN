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
exports.validateChangedPrototypeContainerWrites = validateChangedPrototypeContainerWrites;
var parse5_1 = require("parse5");
function containers(html) {
    var result = new Map();
    var walk = function (node) {
        var _a, _b, _c, _d;
        var id = (_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === "id"; })) === null || _b === void 0 ? void 0 : _b.value;
        if (id && ((_c = node.childNodes) === null || _c === void 0 ? void 0 : _c.some(function (child) { return child.tagName; }))) {
            result.set(id, (0, parse5_1.serialize)(node));
        }
        (_d = node.childNodes) === null || _d === void 0 ? void 0 : _d.forEach(walk);
    };
    walk((0, parse5_1.parseFragment)(html));
    return result;
}
/** A legacy text setter destroys every child of a newly enhanced container.
 * This is a source-level check, not a claim that browser interactions passed.
 * Only inspect changed target containers, leaving unrelated legacy UI alone. */
function validateChangedPrototypeContainerWrites(beforeTarget, afterTarget, finalHtml) {
    if (!/\.(?:textContent|innerText)\s*=/.test(finalHtml))
        return null;
    var before = containers(beforeTarget);
    var changed = new Set(__spreadArray([], containers(afterTarget), true).filter(function (_a) {
        var id = _a[0], children = _a[1];
        return before.get(id) !== children;
    }).map(function (_a) {
        var id = _a[0];
        return id;
    }));
    if (!changed.size)
        return null;
    var scripts = __spreadArray([], finalHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), true).map(function (m) { return m[1]; });
    for (var _i = 0, scripts_1 = scripts; _i < scripts_1.length; _i++) {
        var script = scripts_1[_i];
        var writes = /\bdocument\s*\.\s*(getElementById|querySelector)\s*\(\s*(['"])([^'"\n]+)\2\s*\)\s*\.\s*(textContent|innerText)\s*=(?!=)/g;
        for (var _a = 0, _b = script.matchAll(writes); _a < _b.length; _a++) {
            var match = _b[_a];
            var id = match[1] === "querySelector" ? (/^#[\p{L}\p{N}_-]+$/u.test(match[3]) ? match[3].slice(1) : "") : match[3];
            if (changed.has(id)) {
                return "\u4EA4\u4E92\u811A\u672C\u4ECD\u5411 #".concat(id, ".").concat(match[4], " \u6574\u4F53\u8D4B\u503C\uFF0C\u4F1A\u5220\u9664\u672C\u8F6E\u65B0\u589E\u6216\u4FEE\u6539\u7684\u5B50\u5143\u7D20\u3002\u8BF7\u6539\u4E3A\u66F4\u65B0\u72EC\u7ACB\u6B63\u6587/\u5B57\u6BB5\u8282\u70B9\uFF0C\u5E76\u9A8C\u8BC1\u6253\u5F00\u3001\u5173\u95ED\u548C\u518D\u6B21\u6253\u5F00\u3002");
            }
        }
    }
    return null;
}

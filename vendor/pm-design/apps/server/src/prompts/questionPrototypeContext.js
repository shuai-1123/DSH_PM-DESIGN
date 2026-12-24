"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.questionPrototypeContext = questionPrototypeContext;
var parse5_1 = require("parse5");
/** Read-only review needs page structure and field labels, not megabytes of CSS. */
function questionPrototypeContext(html) {
    var document = (0, parse5_1.parse)(html);
    function prune(node) {
        if (node.attrs)
            node.attrs = node.attrs.filter(function (a) {
                return /^(?:id|class|title|name|type|value|placeholder|role|aria-label|data-scope|data-scope-id|data-title)$/.test(a.name);
            });
        if (node.childNodes) {
            node.childNodes = node.childNodes.filter(function (child) {
                return child.nodeName !== "#comment" && !["style", "script", "link", "meta", "svg"].includes(child.tagName);
            });
            for (var _i = 0, _a = node.childNodes; _i < _a.length; _i++) {
                var child = _a[_i];
                prune(child);
            }
        }
        if (node.content)
            prune(node.content);
    }
    prune(document);
    return (0, parse5_1.serialize)(document);
}

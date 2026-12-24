"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var node_fs_1 = require("node:fs");
var parse5_1 = require("parse5");
var node_vm_1 = require("node:vm");
var p = '/tmp/pm-parent-form/';
var source = node_fs_1.default.readFileSync(p + 'before.html', 'utf8');
var ast = (0, parse5_1.parse)(source, { sourceCodeLocationInfo: true });
var target;
function walk(n) { var _a; if ((_a = n.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return a.name === 'id' && a.value === 'pm-create-parent-view'; }))
    target = n; for (var _i = 0, _b = n.childNodes || []; _i < _b.length; _i++) {
    var c = _b[_i];
    walk(c);
} }
walk(ast);
if (!target)
    throw Error('Missing target');
var js = node_fs_1.default.readFileSync(p + 'behavior.js', 'utf8');
new node_vm_1.default.Script(js);
var fragment = node_fs_1.default.readFileSync(p + 'fragment.html', 'utf8') + '<script data-pm-local="parent-form-screenshot">' + js + '</script>';
var start = target.sourceCodeLocation.startTag.endOffset, end = target.sourceCodeLocation.endTag.startOffset;
var after = source.slice(0, start) + fragment + source.slice(end);
node_fs_1.default.writeFileSync(p + 'after.html', after);
node_fs_1.default.writeFileSync(p + 'index.html', after);
node_fs_1.default.writeFileSync(p + 'range.json', JSON.stringify({ start: start, end: end, beforeLength: source.length, afterLength: after.length }));
console.log(JSON.stringify({ before: source.length, after: after.length, onlyTargetInnerChanged: after.slice(0, start) === source.slice(0, start) && after.endsWith(source.slice(end)) }));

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
exports.scopedPrototypeContext = scopedPrototypeContext;
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var parse5_1 = require("parse5");
/** Keep complete selected surfaces and shared dependencies. Never cut HTML mid-node. */
function scopedPrototypeContext(html, scopes) {
    if (!html || !scopes.length)
        return html;
    var normalize = function (v) { return v.replace(/\s+/g, '').replace(/(?:页面|页)$/u, '').toLowerCase(); };
    var allowed = new Set(scopes.map(normalize)), surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html);
    var roots = surfaces.filter(function (surface) { return allowed.has(normalize(surface.scope || '')); });
    var rootIds = new Set(roots.map(function (s) { return s.id; }).filter(Boolean));
    var selected = surfaces.filter(function (surface) { return roots.includes(surface) || Boolean(surface.parentScreenId && rootIds.has(surface.parentScreenId)); });
    if (!selected.length)
        return html;
    var fragments = selected.filter(function (surface) { return !selected.some(function (parent) { return parent.start < surface.start && parent.start + parent.html.length >= surface.start + surface.html.length; }); }).map(function (surface) { return surface.html; });
    var shared = [];
    var root = (0, parse5_1.parse)(html, { sourceCodeLocationInfo: true });
    var walk = function (node, inSurface) {
        var _a, _b;
        var classes = String(((_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'class'; })) === null || _b === void 0 ? void 0 : _b.value) || '').split(/\s+/);
        var inside = inSurface || classes.some(function (c) { return ['screen', 'modal', 'drawer'].includes(c); });
        if (!inside && ['nav', 'aside', 'header'].includes(node.tagName) && node.sourceCodeLocation) {
            shared.push(html.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset));
            return;
        }
        for (var _i = 0, _c = node.childNodes || []; _i < _c.length; _i++) {
            var child = _c[_i];
            walk(child, inside);
        }
    };
    walk(root, false);
    var dependencies = __spreadArray([], html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>|<script\b[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/gi), true).map(function (m) { return m[0]; }).filter(function (source) { return !__spreadArray(__spreadArray([], fragments, true), shared, true).some(function (fragment) { return fragment.includes(source); }); });
    var directory = surfaces.filter(function (s) { return s.kind === 'screen'; }).map(function (s) { return ({ id: s.id, scope: s.scope }); });
    return "<!-- \u4EC5\u5F53\u524D\u76EE\u6807\u53EF\u4FEE\u6539\uFF1B\u5176\u5B83\u9875\u9762\u76EE\u5F55 ".concat(JSON.stringify(directory).replace(/--/g, '—'), " -->\n").concat(dependencies.join('\n'), "\n").concat(shared.join('\n'), "\n").concat(fragments.join('\n'));
}

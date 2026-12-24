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
exports.buildLibraryScopePackages = buildLibraryScopePackages;
var prototypeLibraryApply_js_1 = require("./prototypeLibraryApply.js");
var prototypePages_js_1 = require("../../shared/prototypePages.js");
var prototypeResourceDedupe_js_1 = require("./prototypeResourceDedupe.js");
var prototypeInteractionDependencies_js_1 = require("./prototypeInteractionDependencies.js");
var scopeBuilder_ts_1 = require("../../web/src/scopeBuilder.ts");
var parse5_1 = require("parse5");
var impactScope_ts_1 = require("../../web/src/impactScope.ts");
function walk(n, f) { if ("tagName" in n)
    f(n); if ("childNodes" in n)
    for (var _i = 0, _a = __spreadArray([], n.childNodes, true); _i < _a.length; _i++) {
        var c = _a[_i];
        walk(c, f);
    } }
var attr = function (el, key) { var _a; return ((_a = el.attrs.find(function (a) { return a.name === key; })) === null || _a === void 0 ? void 0 : _a.value) || ""; };
function buildLibraryScopePackages(source) {
    // Explicit library export/import may enumerate legacy source pages. This
    // creates package metadata only and never changes the saved project directory.
    var packageBindings = source.bindings.length ? source.bindings : (0, prototypePages_js_1.parsePrototypePages)(source.html).pages.filter(function (page) { return page.root && page.id; }).map(function (page) { return ({ scopeId: page.scopeId || "".concat(page.kind, "-").concat(page.id), title: page.scope || page.title, surfaceId: page.id, surfaceKind: page.kind, platform: page.platform, source: 'manual', manual: true }); });
    var scopes = (0, impactScope_ts_1.buildImpactScopes)(source.requirements, source.prd, source.html, packageBindings, source.navOrder);
    var originalModes = new Map();
    walk((0, parse5_1.parse)(source.html), function (el) { if (attr(el, "id"))
        originalModes.set(attr(el, "id"), attr(el, "data-pm-builder") === "1" ? "manual" : "ai"); });
    var preparedHtml = (0, scopeBuilder_ts_1.ensureBuilderAssets)(source.html);
    var rootIds = new Set(scopes.map(function (s) { return s.overlayId || s.screenId; }).filter(Boolean));
    return scopes.flatMap(function (scope) {
        var rootId = scope.overlayId || scope.screenId;
        if (!rootId)
            return [];
        var doc = (0, parse5_1.parse)(preparedHtml);
        var surfaces = new Map();
        walk(doc, function (el) { if ((el.tagName === "dialog" || attr(el, "role") === "dialog" || /(?:^|\s)(screen|modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(el, "class"))) && attr(el, "id"))
            surfaces.set(attr(el, "id"), el); });
        var root = surfaces.get(rootId);
        if (!root)
            return [];
        var included = new Set([rootId]);
        var dependencies = (0, prototypeInteractionDependencies_js_1.createInteractionDependencies)(doc);
        // Include owned detail pages, nested dialogs and explicit interaction targets,
        // but a navigation link to another impact scope does not import that scope.
        var changed = true;
        while (changed) {
            changed = false;
            var references = dependencies(__spreadArray([], included, true).map(function (id) { return surfaces.get(id); }).filter(Boolean));
            var _loop_1 = function (id, el) {
                if (included.has(id))
                    return "continue";
                // A child detail/dialog may also have an explicit scope binding. Its
                // structural ownership must win over the independent-scope guard.
                var structurallyOwned = included.has(attr(el, "data-parent-screen"));
                var parent_1 = el.parentNode;
                while (parent_1 && "tagName" in parent_1) {
                    if (included.has(attr(parent_1, "id")))
                        structurallyOwned = true;
                    parent_1 = parent_1.parentNode;
                }
                var classes = attr(el, "class");
                var mayBeOwnedInteraction = el.tagName === "dialog" || attr(el, "role") === "dialog" || attr(el, "data-pm-embedded") === "1" ||
                    /(?:^|\s)(?:modal|drawer)(?:\s|$)/.test(classes);
                // A plain link to another root is navigation, so keep that scope out.
                // Legacy embedded details/dialogs may lack data-parent-screen, so let
                // explicit interaction references below establish their ownership.
                if (rootIds.has(id) && id !== rootId && !structurallyOwned && !mayBeOwnedInteraction)
                    return "continue";
                var declaredHost = attr(el, "data-parent-screen") || attr(el, "data-host-screen");
                var inferredDialog = (el.tagName === "dialog" || attr(el, "role") === "dialog" || /(?:^|\s)(?:modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(classes))
                    && (!declaredHost || included.has(declaredHost)) && references.has(id);
                var owned = structurallyOwned || inferredDialog;
                for (var _d = 0, included_1 = included; _d < included_1.length; _d++) {
                    var activeId = included_1[_d];
                    var active = surfaces.get(activeId);
                    if (!active)
                        continue;
                    walk(active, function (node) {
                        for (var _i = 0, _a = node.attrs; _i < _a.length; _i++) {
                            var a = _a[_i];
                            if ((a.name.startsWith("on") || a.name.startsWith("data-") || a.name === "href") && (a.value === id || a.value === "#".concat(id) || a.value.includes("'".concat(id, "'")) || a.value.includes("\"".concat(id, "\""))))
                                owned = true;
                        }
                    });
                    if (id === activeId + "Overlay")
                        owned = true;
                }
                if (owned) {
                    included.add(id);
                    changed = true;
                }
            };
            for (var _i = 0, surfaces_1 = surfaces; _i < surfaces_1.length; _i++) {
                var _a = surfaces_1[_i], id = _a[0], el = _a[1];
                _loop_1(id, el);
            }
        }
        var _loop_2 = function (id, el) {
            if (included.has(id))
                return "continue";
            // Keep an ancestor only if the selected scope is an embedded modal.
            var ancestor = false;
            walk(el, function (n) { if (n === root)
                ancestor = true; });
            if (!ancestor && el.parentNode)
                el.parentNode.childNodes = el.parentNode.childNodes.filter(function (n) { return n !== el; });
        };
        for (var _b = 0, surfaces_2 = surfaces; _b < surfaces_2.length; _b++) {
            var _c = surfaces_2[_b], id = _c[0], el = _c[1];
            _loop_2(id, el);
        }
        walk(doc, function (el) {
            if (attr(el, "id").startsWith("pm-library-") && el.parentNode)
                el.parentNode.childNodes = el.parentNode.childNodes.filter(function (n) { return n !== el; });
        });
        var mode = originalModes.get(rootId) || "ai";
        root.attrs = root.attrs.filter(function (a) { return a.name !== "data-pm-builder"; });
        if (mode === "manual")
            root.attrs.push({ name: "data-pm-builder", value: "1" });
        var html = (0, prototypeLibraryApply_js_1.orderImportedPrototypeScripts)((0, parse5_1.serialize)(doc));
        html = (0, impactScope_ts_1.activatePrototypeScope)(html, { title: scope.title, screenId: scope.screenId, overlayId: scope.overlayId, parentScreenId: scope.parentScreenId, surfaceKind: scope.surfaceKind });
        if (!html.includes(prototypeResourceDedupe_js_1.LIBRARY_RUNTIME_SOURCE.trim()))
            html = html.replace(/<\/body>/i, "<script data-pm-library-runtime>".concat(prototypeResourceDedupe_js_1.LIBRARY_RUNTIME_SOURCE, "</script></body>"));
        html = (0, prototypeResourceDedupe_js_1.dedupePrototypeResources)(html).html;
        var binding = source.bindings.find(function (b) { return b.scopeId === scope.id; });
        // Library preview must not depend on the studio's builder stylesheet hydration.
        html = html.replace(/<\/head>/i, "<style data-pm-library-layout>html,body{margin:0;min-height:100%;} .screen[data-pm-builder=\"1\"].active{position:relative!important;inset:auto!important;width:100%!important;min-height:100vh!important;height:auto!important;} .screen.active{display:block!important;visibility:visible!important;}</style></head>");
        return [{ scopeId: scope.id, title: scope.title, surfaceId: rootId,
                kind: scope.surfaceKind || "screen", surfaceIds: __spreadArray([], included, true), html: html, mode: mode, binding: binding || null, platform: scope.platform || "web", rootHtml: (0, parse5_1.serializeOuter)(root) }];
    });
}

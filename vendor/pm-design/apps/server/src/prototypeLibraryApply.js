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
exports.prunePrototypeToBoundRoots = prunePrototypeToBoundRoots;
exports.orderImportedPrototypeScripts = orderImportedPrototypeScripts;
exports.prepareLibraryInsertion = prepareLibraryInsertion;
var prototypeResourceDedupe_js_1 = require("./prototypeResourceDedupe.js");
var prototypeInteractionDependencies_js_1 = require("./prototypeInteractionDependencies.js");
var cssScopeRules_js_1 = require("./cssScopeRules.js");
var parse5_1 = require("parse5");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
function walk(node, fn) {
    if ("tagName" in node)
        fn(node);
    if ("childNodes" in node)
        for (var _i = 0, _a = __spreadArray([], node.childNodes, true); _i < _a.length; _i++) {
            var child = _a[_i];
            walk(child, fn);
        }
}
function attr(node, name) { var _a; return ((_a = node.attrs.find(function (a) { return a.name === name; })) === null || _a === void 0 ? void 0 : _a.value) || ""; }
function set(node, name, value) {
    var found = node.attrs.find(function (a) { return a.name === name; });
    if (found)
        found.value = value;
    else
        node.attrs.push({ name: name, value: value });
}
function classHas(node, names) {
    return names.test(attr(node, "class"));
}
/** Remove top-level legacy shells whose root screens no longer have bindings. */
function prunePrototypeToBoundRoots(html, boundSurfaceIds, options) {
    if (options === void 0) { options = {}; }
    var source = String(html || "");
    if (!source.trim())
        return "";
    var bound = new Set(boundSurfaceIds.map(String).map(function (id) { return id.trim(); }).filter(Boolean));
    if (!bound.size)
        return "";
    var doc = (0, parse5_1.parse)(source);
    var body;
    walk(doc, function (node) { if (node.tagName === "body")
        body = node; });
    if (!body)
        return source;
    var _loop_1 = function (child) {
        if (!("tagName" in child))
            return "continue";
        if (["script", "style", "link"].includes(child.tagName))
            return "continue";
        if (options.managedOnly && !attr(child, "data-pm-library-owner") && !/^lib-/.test(attr(child, "id")))
            return "continue";
        var rootScreens = [];
        var hasBoundDescendant = false;
        var hasSharedShellMenu = classHas(child, /(?:^|\s)app(?:\s|$)/i);
        walk(child, function (node) {
            if (bound.has(attr(node, "id")))
                hasBoundDescendant = true;
            if (classHas(node, /(?:^|\s)(?:sidebar|sider|side-menu|side-nav)(?:\s|$)/i)) {
                hasSharedShellMenu = true;
            }
            if (classHas(node, /(?:^|\s)screen(?:\s|$)/i) &&
                attr(node, "data-pm-embedded") !== "1" &&
                !attr(node, "data-parent-screen"))
                rootScreens.push(node);
        });
        if (hasSharedShellMenu && !hasBoundDescendant) {
            body.childNodes = body.childNodes.filter(function (node) { return node !== child; });
            return "continue";
        }
        if (rootScreens.length && !rootScreens.some(function (node) { return bound.has(attr(node, "id")); })) {
            body.childNodes = body.childNodes.filter(function (node) { return node !== child; });
            return "continue";
        }
        var _loop_2 = function (screen_1) {
            if (bound.has(attr(screen_1, "id")))
                return "continue";
            if (screen_1.parentNode) {
                screen_1.parentNode.childNodes = screen_1.parentNode.childNodes.filter(function (node) { return node !== screen_1; });
            }
        };
        // A deleted screen can share a host with valid screens. Remove only that
        // stale root while keeping nested detail/dialog surfaces of bound roots.
        for (var _b = 0, rootScreens_1 = rootScreens; _b < rootScreens_1.length; _b++) {
            var screen_1 = rootScreens_1[_b];
            _loop_2(screen_1);
        }
    };
    for (var _i = 0, _a = __spreadArray([], body.childNodes, true); _i < _a.length; _i++) {
        var child = _a[_i];
        _loop_1(child);
    }
    // Resources may be shared by multiple retained pages in one library shell.
    // Only resources with explicit ownership can be removed safely.
    var liveOwners = new Set();
    walk(body, function (node) { var owner = attr(node, "data-pm-library-owner"); if (owner && !["script", "style", "link"].includes(node.tagName))
        liveOwners.add(owner); });
    walk(doc, function (node) { var owner = attr(node, "data-pm-library-owner"); if (owner && ["script", "style", "link"].includes(node.tagName) && !liveOwners.has(owner) && node.parentNode) {
        node.parentNode.childNodes = node.parentNode.childNodes.filter(function (child) { return child !== node; });
    } });
    return (0, parse5_1.serialize)(doc);
}
/** AI 页面有时把侧栏放在 screen 外的 body 级 .app 壳中。 */
function findSharedPageHost(body, selected) {
    var host = selected;
    while (host.parentNode && host.parentNode !== body) {
        if (!("tagName" in host.parentNode))
            return null;
        host = host.parentNode;
    }
    if (host === selected)
        return null;
    var selectedNodes = new Set();
    walk(selected, function (node) { return selectedNodes.add(node); });
    var hasExternalMenu = false;
    walk(host, function (node) {
        if (!selectedNodes.has(node) &&
            classHas(node, /(?:^|\s)(?:sidebar|sider|side-menu|side-nav)(?:\s|$)/i)) {
            hasExternalMenu = true;
        }
    });
    return hasExternalMenu ? host : null;
}
function scopeCssToSharedHost(css, hostId, hostClasses) {
    var root = "#".concat(hostId);
    var classSet = new Set(hostClasses.split(/\s+/).filter(Boolean));
    var scopeSelector = function (raw) {
        var selector = String(raw || "").trim();
        if (!selector)
            return "";
        // Library snapshots can already contain styles from earlier imports. Do
        // not recursively copy rules belonging to a different shared shell.
        if (/#lib-shell-[\w-]+/.test(selector) && !selector.includes(root))
            return "";
        selector = selector.replace(/^(?:(?:html|body|:root)(?:\.[\w-]+)?\s*(?:>\s*)?)+/i, "").trim();
        if (!selector)
            return root;
        if (selector.includes(root))
            return selector;
        var leadingClass = selector.match(/^\.([\w-]+)(?=[.#[:\s>+~]|$)/);
        if (leadingClass && classSet.has(leadingClass[1])) {
            return "".concat(root).concat(selector.slice(leadingClass[0].length));
        }
        return "".concat(root, " ").concat(selector);
    };
    return (0, cssScopeRules_js_1.mapCssRuleSelectors)(String(css || ""), scopeSelector);
}
/** Imports relocate portal DOM. Execute classic inline initialization only after
 * all imported nodes exist, preserving the original order of those scripts. */
function orderImportedPrototypeScripts(source) {
    var doc = (0, parse5_1.parse)(source);
    var body;
    var scripts = [];
    walk(doc, function (node) {
        if (node.tagName === "body")
            body = node;
        var type = attr(node, "type").toLowerCase();
        if (node.tagName === "script" && !attr(node, "src") && (!type || /^(?:text|application)\/(?:java|ecma)script$/.test(type)))
            scripts.push(node);
    });
    if (!body || !scripts.length)
        return source;
    var _loop_3 = function (script) {
        if (script.parentNode)
            script.parentNode.childNodes = script.parentNode.childNodes.filter(function (node) { return node !== script; });
        script.parentNode = body;
        body.childNodes.push(script);
    };
    for (var _i = 0, scripts_1 = scripts; _i < scripts_1.length; _i++) {
        var script = scripts_1[_i];
        _loop_3(script);
    }
    return (0, parse5_1.serialize)(doc);
}
/** Keep the selected surface and its dialogs, namespace source IDs before merging. */
function prepareLibraryInsertion(input) {
    var currentRoots = [];
    walk((0, parse5_1.parse)(input.currentHtml), function (node) { if (classHas(node, /(?:^|\s)screen(?:\s|$)/) && attr(node, "id"))
        currentRoots.push(attr(node, "id")); });
    if (currentRoots.length)
        input = __assign(__assign({}, input), { currentHtml: prunePrototypeToBoundRoots(input.currentHtml, currentRoots, { managedOnly: true }) });
    var doc = (0, parse5_1.parse)((0, prototypeResourceDedupe_js_1.dedupePrototypeResources)(input.libraryHtml).html);
    var target;
    var ids = new Map();
    var prefix = "lib-".concat(input.targetSurfaceId, "-");
    var previousPrefix = "lib-".concat(input.sourceSurfaceId, "-");
    var usedIds = new Set([input.targetSurfaceId]);
    var mapId = function (id, nodeIdentity) {
        if (nodeIdentity === void 0) { nodeIdentity = false; }
        if (ids.has(id))
            return;
        if (id === input.sourceSurfaceId) {
            ids.set(id, input.targetSurfaceId);
            return;
        }
        var nodePrefix = "pm-lib-".concat(input.sourceSurfaceId, "-");
        var suffix = nodeIdentity && id.startsWith(nodePrefix) ? id.slice(nodePrefix.length)
            : id.startsWith(previousPrefix) ? id.slice(previousPrefix.length) : id;
        var base = (nodeIdentity ? "pm-lib-".concat(input.targetSurfaceId, "-") : prefix) + suffix;
        var next = base, collision = 1;
        while (usedIds.has(next))
            next = "".concat(base, "-").concat(collision++);
        usedIds.add(next);
        ids.set(id, next);
    };
    walk(doc, function (node) {
        var id = attr(node, "id");
        if (id)
            mapId(id);
        var blockId = attr(node, "data-pm-block-id");
        if (blockId)
            mapId(blockId);
        if (id === input.sourceSurfaceId)
            target = node;
    });
    // Node identities are also interaction targets. Namespace them together with
    // their script/style/inline-handler references instead of silently deleting them.
    walk(doc, function (node) {
        var nodeId = attr(node, "data-pm-node-id");
        if (nodeId)
            mapId(nodeId, true);
    });
    if (!target)
        throw new Error("原型库条目中找不到对应页面");
    var selected = target;
    var body = doc.childNodes.flatMap(function (n) { return "childNodes" in n ? n.childNodes : []; }).find(function (n) { return "tagName" in n && n.tagName === "body"; });
    if (!body)
        throw new Error("原型库文档结构无效");
    var surfaceById = new Map();
    walk(doc, function (node) {
        var id = attr(node, "id");
        if (id && (node.tagName === "dialog" || attr(node, "role") === "dialog" || /(?:^|\s)(?:screen|modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(node, "class")))) {
            surfaceById.set(id, node);
        }
    });
    var scopeSurfaces = new Set(input.sourceSurfaceIds || [input.sourceSurfaceId]);
    scopeSurfaces.add(input.sourceSurfaceId);
    var sourceSharedHost = findSharedPageHost(body, selected);
    var sharedNavigationText = [];
    var sharedNavigationNodes = [];
    if (sourceSharedHost) {
        walk(sourceSharedHost, function (node) {
            if (classHas(node, /(?:^|\s)(?:sidebar|sider|side-menu|side-nav)(?:\s|$)/i)) {
                sharedNavigationText.push((0, parse5_1.serializeOuter)(node));
                sharedNavigationNodes.push(node);
            }
        });
    }
    // Older library records only stored the main surface id. Recover embedded
    // detail pages and dialogs from ownership metadata and references in the
    // included surfaces, without pulling in unrelated project pages.
    var dependencies = (0, prototypeInteractionDependencies_js_1.createInteractionDependencies)(doc);
    var discovered = true;
    while (discovered) {
        discovered = false;
        var references = dependencies(__spreadArray([], scopeSurfaces, true).map(function (id) { return surfaceById.get(id); }).filter(Boolean).concat(sharedNavigationNodes));
        var referencedText = __spreadArray([], scopeSurfaces, true).map(function (id) { return surfaceById.get(id); })
            .filter(function (node) { return Boolean(node); })
            .map(function (node) { return (0, parse5_1.serializeOuter)(node); })
            .concat(sharedNavigationText)
            .join("\n");
        for (var _i = 0, surfaceById_1 = surfaceById; _i < surfaceById_1.length; _i++) {
            var _a = surfaceById_1[_i], id = _a[0], node = _a[1];
            if (scopeSurfaces.has(id))
                continue;
            var parentId = attr(node, "data-parent-screen");
            var embedded = attr(node, "data-pm-embedded") === "1";
            var inferredDialog = (node.tagName === "dialog" || attr(node, "role") === "dialog" || /(?:^|\s)(?:modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(node, "class")))
                && (!parentId || scopeSurfaces.has(parentId)) && references.has(id);
            var explicitlyReferenced = inferredDialog || referencedText.includes(id);
            if ((parentId && scopeSurfaces.has(parentId)) || (embedded && explicitlyReferenced) || explicitlyReferenced) {
                scopeSurfaces.add(id);
                discovered = true;
            }
        }
    }
    // A packaged item can contain all project pages. Never copy the other scopes.
    walk(doc, function (node) {
        if (node !== selected && !scopeSurfaces.has(attr(node, "id")) && /(?:^|\s)screen(?:\s|$)/.test(attr(node, "class"))) {
            var containsTarget_1 = false;
            walk(node, function (child) { if (child === selected)
                containsTarget_1 = true; });
            if (!containsTarget_1 && node.parentNode) {
                node.parentNode.childNodes = node.parentNode.childNodes.filter(function (child) { return child !== node; });
            }
        }
    });
    // Remove preview-only boot code. It otherwise re-activates the source page on every load.
    walk(doc, function (node) {
        if (attr(node, "id").startsWith("pm-library-") && node.parentNode) {
            node.parentNode.childNodes = node.parentNode.childNodes.filter(function (child) { return child !== node; });
        }
    });
    // Rewrite original IDs in one pass. Per-ID scans of every style/attribute
    // become prohibitively expensive for snapshots with thousands of nodes.
    var referencePattern = new RegExp("([\"'`#=])(".concat(__spreadArray([], ids.keys(), true).sort(function (a, b) { return b.length - a.length; }).map(function (id) { return id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), ")(?=[\"'`\\s,.>:)+~\\]\\{\\\\]|$)"), "g");
    var replaceReferences = function (text) { return text.replace(referencePattern, function (_match, lead, id) { return lead + ids.get(id); }); };
    walk(doc, function (node) {
        for (var _i = 0, _a = node.attrs; _i < _a.length; _i++) {
            var a = _a[_i];
            if (a.name === "id")
                a.value = ids.get(a.value) || a.value;
            else if (["for", "aria-controls", "aria-labelledby", "aria-describedby", "data-parent-screen"].includes(a.name))
                a.value = a.value.split(" ").map(function (id) { return ids.get(id) || id; }).join(" ");
            else if (a.name.startsWith("data-") && ids.has(a.value))
                a.value = ids.get(a.value);
            else
                a.value = replaceReferences(a.value);
        }
        if (node.tagName === "script" || node.tagName === "style") {
            for (var _b = 0, _c = node.childNodes; _b < _c.length; _b++) {
                var child = _c[_b];
                if (child.nodeName === "#text")
                    child.value = replaceReferences(child.value);
            }
        }
    });
    set(selected, "data-scope", input.title);
    set(selected, "data-scope-id", input.scopeId);
    if (input.prototypeMode === "manual")
        set(selected, "data-pm-builder", "1");
    else
        selected.attrs = selected.attrs.filter(function (a) { return a.name !== "data-pm-builder"; });
    if (input.parentScreenId)
        set(selected, "data-parent-screen", input.parentScreenId);
    // 手拖页面只保留 screen；AI 页面若使用共享侧栏壳，则连同壳一起保留。
    var sharedHost = input.prototypeMode === "ai" && input.kind === "screen"
        ? findSharedPageHost(body, selected)
        : null;
    if (sharedHost && !attr(sharedHost, "id")) {
        set(sharedHost, "id", "lib-shell-".concat(input.targetSurfaceId));
    }
    var insertionRoot = sharedHost || selected;
    set(insertionRoot, "data-pm-library-owner", input.targetSurfaceId);
    set(selected, "data-pm-library-owner", input.targetSurfaceId);
    if (insertionRoot.parentNode !== body) {
        if (insertionRoot.parentNode)
            insertionRoot.parentNode.childNodes = insertionRoot.parentNode.childNodes.filter(function (n) { return n !== insertionRoot; });
        insertionRoot.parentNode = body;
        body.childNodes.push(insertionRoot);
    }
    var outsideOverlays = [];
    var excludedOverlays = [];
    walk(body, function (node) {
        var _a;
        if (node === selected || !(node.tagName === "dialog" || attr(node, "role") === "dialog" || /(?:^|\s)(modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(node, "class"))))
            return;
        var originalId = ((_a = __spreadArray([], ids, true).find(function (_a) {
            var value = _a[1];
            return value === attr(node, "id");
        })) === null || _a === void 0 ? void 0 : _a[0]) || "";
        if (originalId && !scopeSurfaces.has(originalId)) {
            excludedOverlays.push(node);
            return;
        }
        var parent = node.parentNode || undefined;
        var nested = false;
        while (parent && parent !== body) {
            if (parent === selected || ("tagName" in parent && /(?:^|\s)(modal|drawer)(?:\s|$)/.test(attr(parent, "class"))))
                nested = true;
            parent = "parentNode" in parent ? parent.parentNode || undefined : undefined;
        }
        if (!nested)
            outsideOverlays.push(node);
    });
    var _loop_4 = function (node) {
        if (node.parentNode)
            node.parentNode.childNodes = node.parentNode.childNodes.filter(function (n) { return n !== node; });
    };
    for (var _b = 0, excludedOverlays_1 = excludedOverlays; _b < excludedOverlays_1.length; _b++) {
        var node = excludedOverlays_1[_b];
        _loop_4(node);
    }
    var _loop_5 = function (node) {
        if (node.parentNode)
            node.parentNode.childNodes = node.parentNode.childNodes.filter(function (n) { return n !== node; });
        node.parentNode = body;
        body.childNodes.push(node);
    };
    for (var _c = 0, outsideOverlays_1 = outsideOverlays; _c < outsideOverlays_1.length; _c++) {
        var node = outsideOverlays_1[_c];
        _loop_5(node);
    }
    // Scope detail pages remain navigable inside the same imported library item.
    var scopePages = [];
    walk(doc, function (n) { var _a; if (n !== selected && scopeSurfaces.has(((_a = __spreadArray([], ids, true).find(function (_a) {
        var value = _a[1];
        return value === attr(n, "id");
    })) === null || _a === void 0 ? void 0 : _a[0]) || "") && /(?:^|\s)screen(?:\s|$)/.test(attr(n, "class")))
        scopePages.push(n); });
    var _loop_6 = function (page) {
        // Keep pages in their original shared main area. Moving them to body
        // detaches the detail from navigation, layout and host-scoped CSS.
        var ancestor = page.parentNode;
        while (ancestor && ancestor !== insertionRoot)
            ancestor = "parentNode" in ancestor ? ancestor.parentNode : null;
        if (!ancestor) {
            if (page.parentNode)
                page.parentNode.childNodes = page.parentNode.childNodes.filter(function (n) { return n !== page; });
            page.parentNode = body;
            body.childNodes.push(page);
        }
        set(page, "data-pm-embedded", "1");
        set(page, "data-parent-screen", input.targetSurfaceId);
    };
    for (var _d = 0, scopePages_1 = scopePages; _d < scopePages_1.length; _d++) {
        var page = scopePages_1[_d];
        _loop_6(page);
    }
    body.childNodes = body.childNodes.filter(function (n) { var _a; return n === insertionRoot || scopePages.includes(n) || ("tagName" in n && (n.tagName === "script" || n.tagName === "style" || ((n.tagName === "dialog" || attr(n, "role") === "dialog" || /(?:^|\s)(modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(n, "class"))) && scopeSurfaces.has(((_a = __spreadArray([], ids, true).find(function (_a) {
        var v = _a[1];
        return v === attr(n, "id");
    })) === null || _a === void 0 ? void 0 : _a[0]) || "")))); });
    // Scope only against retained DOM roots, not every modal nested in a screen.
    // A library snapshot can contain the whole source project's styles.
    var roots = body.childNodes.filter(function (n) { return "tagName" in n && !["style", "script", "link"].includes(n.tagName); });
    var idsUnder = function (root) {
        var result = new Set();
        walk(root, function (n) { if (attr(n, "id"))
            result.add(attr(n, "id")); });
        return result;
    };
    var retainedIds = new Set(roots.flatMap(function (root) { return __spreadArray([], idsUnder(root), true); }));
    var filterStyles = function (css, allowed) { return (0, cssScopeRules_js_1.mapCssRuleSelectors)(css, function (selector) {
        // IDs inside :not(), :is() or attribute values are not required ancestors.
        // Preserve those expressions; inspect only explicit outer ID constraints.
        if (selector.includes("\\"))
            return selector;
        var outer = selector.replace(/\[[^\]]*\]/g, "");
        while (/\([^()]*\)/.test(outer))
            outer = outer.replace(/\([^()]*\)/g, "");
        if (/[()]/.test(outer))
            return selector;
        return __spreadArray([], outer.matchAll(/#([\p{L}\p{N}_-]+)/gu), true).some(function (m) { return !allowed.has(m[1]); }) ? "" : selector;
    }); };
    walk(doc, function (n) {
        if (n.tagName !== "style")
            return;
        var text = n.childNodes.filter(function (c) { return c.nodeName === "#text"; }).map(function (c) { return c.value; }).join("");
        var filtered = filterStyles(text, retainedIds);
        var css = !input.currentHtml.trim() ? filtered : sharedHost
            ? scopeCssToSharedHost(filtered, attr(sharedHost, "id"), attr(sharedHost, "class"))
            : roots.map(function (root) {
                var local = filterStyles(filtered, idsUnder(root));
                // A dialog is not a .screen: keep screen selectors as descendants,
                // rather than rewriting .screen{display:none} onto the dialog root.
                var css = classHas(root, /(?:^|\s)screen(?:\s|$)/) ? local
                    : (0, cssScopeRules_js_1.mapCssRuleSelectors)(local, function (selector) { return selector.replace(/\.screen(?=[.#[:\s>+~]|$)/g, ':is(.screen)'); });
                return (0, prototypeSafety_js_1.scopeCssToSurfaceId)(css, attr(root, "id"));
            }).join("\n");
        n.childNodes = [{ nodeName: "#text", value: css, parentNode: n }];
    });
    walk(doc, function (node) { if (["script", "style", "link"].includes(node.tagName))
        set(node, "data-pm-library-owner", input.targetSurfaceId); });
    if (!input.currentHtml.trim())
        return orderImportedPrototypeScripts((0, prototypeResourceDedupe_js_1.dedupePrototypeResources)((0, parse5_1.serialize)(doc)).html);
    var result = (0, parse5_1.parse)(input.currentHtml);
    var existingIds = new Set();
    var resultBody, resultHead;
    walk(result, function (n) { if (attr(n, "id"))
        existingIds.add(attr(n, "id")); if (n.tagName === "body")
        resultBody = n; if (n.tagName === "head")
        resultHead = n; });
    if (existingIds.has(input.targetSurfaceId))
        throw new Error("目标原型已存在，不能覆盖");
    if (!resultBody || !resultHead)
        throw new Error("当前原型结构无效");
    walk(body, function (n) {
        var id = attr(n, "id");
        if (id && existingIds.has(id))
            throw new Error("原型节点冲突，请重新创建影响范围后重试");
    });
    // New-scope insertion is additive. Scope imported CSS instead of using the AI
    // replacement merger, which intentionally drops sibling pages and scripts.
    walk(doc, function (n) {
        if (n.tagName === "style") {
            var text = n.childNodes.filter(function (c) { return c.nodeName === "#text"; }).map(function (c) { return c.value; }).join("");
            var css = text;
            if (!css.trim())
                return;
            n.childNodes = [{ nodeName: "#text", value: css, parentNode: n }];
            var serialized = (0, parse5_1.serializeOuter)(n);
            if (!input.currentHtml.includes(serialized)) {
                n.parentNode = resultHead;
                resultHead.childNodes.push(n);
            }
        }
        else if (n.tagName === "link" && !input.currentHtml.includes((0, parse5_1.serializeOuter)(n))) {
            n.parentNode = resultHead;
            resultHead.childNodes.push(n);
        }
    });
    for (var _e = 0, _f = body.childNodes; _e < _f.length; _e++) {
        var node = _f[_e];
        if ("tagName" in node && (node.tagName === "style" || node.tagName === "link"))
            continue;
        node.parentNode = resultBody;
        resultBody.childNodes.push(node);
    }
    // Scripts in head also belong to this scope's dependencies.
    walk(doc, function (n) { if (n.tagName === "script" && !body.childNodes.includes(n) && !input.currentHtml.includes((0, parse5_1.serializeOuter)(n))) {
        n.parentNode = resultBody;
        resultBody.childNodes.push(n);
    } });
    return orderImportedPrototypeScripts((0, prototypeResourceDedupe_js_1.dedupePrototypeResources)((0, parse5_1.serialize)(result)).html);
}

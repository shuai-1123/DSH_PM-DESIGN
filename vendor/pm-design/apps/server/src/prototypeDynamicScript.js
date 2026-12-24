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
exports.hasSelectedDynamicRenderer = hasSelectedDynamicRenderer;
exports.mergeAuthorizedDynamicScripts = mergeAuthorizedDynamicScripts;
exports.mergeRenderedSurfaceScripts = mergeRenderedSurfaceScripts;
exports.dynamicScriptRepairInstruction = dynamicScriptRepairInstruction;
var parse5_1 = require("parse5");
var node_vm_1 = require("node:vm");
var node_crypto_1 = require("node:crypto");
var acorn_1 = require("acorn");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
function parseScript(source) {
    try {
        return (0, acorn_1.parse)(source, { ecmaVersion: "latest", sourceType: "script" });
    }
    catch (_a) {
        throw new Error("动态页面脚本语法校验失败");
    }
}
function functions(source) {
    var spans = [];
    function visit(node) {
        var _a;
        if (node.type === "ObjectExpression") {
            var properties = node.properties;
            // Only recognize a pure ID lookup owned by this very object. Do not use
            // helpers from another object, computed keys, getters or spread values.
            var helpers = properties.filter(function (p) {
                var _a, _b, _c, _d, _e;
                var f = p.value, body = (_a = f === null || f === void 0 ? void 0 : f.body) === null || _a === void 0 ? void 0 : _a.body;
                var call = (_b = body === null || body === void 0 ? void 0 : body[0]) === null || _b === void 0 ? void 0 : _b.argument;
                return p.type === "Property" && !p.computed && p.kind === "init" &&
                    (f === null || f === void 0 ? void 0 : f.type) === "FunctionExpression" && f.params.length === 1 &&
                    f.params[0].type === "Identifier" && (body === null || body === void 0 ? void 0 : body.length) === 1 &&
                    body[0].type === "ReturnStatement" && (call === null || call === void 0 ? void 0 : call.type) === "CallExpression" &&
                    ((_c = call.callee) === null || _c === void 0 ? void 0 : _c.type) === "MemberExpression" && !call.callee.computed &&
                    ((_d = call.callee.object) === null || _d === void 0 ? void 0 : _d.name) === "document" && ((_e = call.callee.property) === null || _e === void 0 ? void 0 : _e.name) === "getElementById" &&
                    call.arguments.length === 1 && call.arguments[0].type === "Identifier" &&
                    call.arguments[0].name === f.params[0].name;
            }).map(function (p) { return "this.".concat(p.key.name || p.key.value); });
            for (var _i = 0, properties_1 = properties; _i < properties_1.length; _i++) {
                var p = properties_1[_i];
                if (p.type === "Property" && !p.computed && p.kind === "init" &&
                    ((_a = p.value) === null || _a === void 0 ? void 0 : _a.type) === "FunctionExpression") {
                    spans.push({ name: String(p.key.name || p.key.value), start: p.start, end: p.end,
                        source: source.slice(p.start, p.end), helpers: helpers });
                }
            }
            return;
        }
        if (node.type === "FunctionDeclaration") {
            var declaration = node;
            if (declaration.id)
                spans.push({ name: declaration.id.name, start: node.start, end: node.end, source: source.slice(node.start, node.end) });
            return; // 外层函数拥有其完整源码，嵌套函数不能重复覆盖。
        }
        for (var _b = 0, _c = Object.values(node); _b < _c.length; _b++) {
            var value = _c[_b];
            if (Array.isArray(value)) {
                for (var _d = 0, value_1 = value; _d < value_1.length; _d++) {
                    var child = value_1[_d];
                    if (child && typeof child.type === "string")
                        visit(child);
                }
            }
            else if (value && typeof value === "object" && "type" in value) {
                visit(value);
            }
        }
    }
    visit(parseScript(source));
    return spans.sort(function (a, b) { return a.start - b.start; });
}
function scripts(html) {
    var tags = [];
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html);
    var re = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi;
    var match;
    var _loop_1 = function () {
        var bodyStart = match.index + match[0].indexOf(">") + 1;
        if (surfaces.some(function (surface) {
            return bodyStart >= surface.start && bodyStart < surface.start + surface.html.length;
        }))
            return "continue";
        tags.push({ body: match[1], bodyStart: bodyStart, bodyEnd: bodyStart + match[1].length });
    };
    while ((match = re.exec(html))) {
        _loop_1();
    }
    return tags;
}
function domIds(markup) {
    return __spreadArray([], markup.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi), true).map(function (match) { return match[1]; });
}
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
// Only trust a top-level, immutable shorthand whose entire expression is an ID
// lookup. A similarly named helper (e.g. jQuery) must not grant ownership.
var helperCache = new Map();
function idLookupHelpers(source) {
    var hit = helperCache.get(source);
    if (hit)
        return hit;
    var helpers = [];
    var pattern = /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\(\s*([A-Za-z_$][\w$]*)\s*\)|([A-Za-z_$][\w$]*))\s*=>\s*document\s*\.\s*getElementById\s*\(\s*([A-Za-z_$][\w$]*)\s*\)\s*(?=[,;]|$)/g;
    var tree = null;
    var _loop_2 = function (match) {
        if ((match[2] || match[3]) !== match[4])
            return "continue";
        var start = match.index;
        // AST 顶层声明才是可信别名；正则、注释和字符串中的伪声明均不认领。整份脚本只解析一次。
        tree || (tree = parseScript(source));
        var topLevel = tree.body.some(function (node) {
            return node.type === "VariableDeclaration" && node.start === start;
        });
        if (topLevel)
            helpers.push(match[1]);
    };
    for (var _i = 0, _a = source.matchAll(pattern); _i < _a.length; _i++) {
        var match = _a[_i];
        _loop_2(match);
    }
    if (helperCache.size > 6)
        helperCache.clear();
    helperCache.set(source, helpers);
    return helpers;
}
function referencesId(source, id, helpers) {
    if (helpers === void 0) { helpers = []; }
    if (source.includes("#".concat(id)) ||
        source.includes("getElementById('".concat(id, "')")) ||
        source.includes("getElementById(\"".concat(id, "\")")))
        return true;
    if (new RegExp("\\bgetElementById\\s*\\(\\s*(['\"])".concat(escapeRegExp(id), "\\1\\s*\\)")).test(source))
        return true;
    return helpers.some(function (helper) {
        var name = escapeRegExp(helper);
        // Do not infer an alias through parameters, local declarations or nested
        // arrow callbacks that can shadow the trusted top-level binding.
        var params = source.slice(0, source.indexOf("{"));
        var identifier = new RegExp("(^|[^\\w$])".concat(name, "(?![\\w$])"));
        if (identifier.test(params) ||
            new RegExp("\\b(?:const|let|var|function|class)\\s+".concat(name, "(?![\\w$])")).test(source) ||
            new RegExp("(?:\\([^)]*".concat(name, "[^)]*\\)|").concat(name, ")\\s*=>")).test(source) ||
            /\b(?:function|catch)\s*\([^)]*\)/.test(source.slice(source.indexOf("{") + 1)))
            return false;
        if (new RegExp("(^|[^\\w$.])".concat(name, "\\s*\\(\\s*(['\"])").concat(escapeRegExp(id), "\\2\\s*\\)")).test(source))
            return true;
        // $('creator-panel-'+name) 也算绑定 creator-panel-basic，不能因为没写死完整 id 就整单重写。
        return __spreadArray([], source.matchAll(new RegExp("(^|[^\\w$.])".concat(name, "\\s*\\(\\s*(['\"])([\\w-]{6,})\\2\\s*\\+"), "g")), true).some(function (match) { return id.startsWith(match[3]) && id.length > match[3].length && /[-_]$/.test(match[3]); });
    });
}
function hasSelectedDynamicRenderer(html, authorizedSurfaceHtml) {
    var ids = domIds(authorizedSurfaceHtml);
    try {
        return scripts(html).some(function (tag) {
            var helpers = idLookupHelpers(tag.body);
            return functions(tag.body).some(function (fn) { return ids.some(function (id) { return referencesId(fn.source, id, __spreadArray(__spreadArray([], helpers, true), (fn.helpers || []), true)); }); });
        });
    }
    catch (_a) {
        return false;
    }
}
/**
 * Admit only changes to existing named render functions that target an ID in
 * the selected surface. Every byte outside those functions stays unchanged.
 * The caller merges the regular HTML surfaces separately, then applies this
 * verified script delta to that merged document.
 */
function mergeAuthorizedDynamicScripts(input) {
    var _a, _b;
    var baseTags = scripts(input.baseHtml);
    var candidateTags = scripts(input.candidateHtml);
    var mergedTags = scripts(input.mergedHtml);
    var allowedIds = domIds(input.authorizedSurfaceHtml);
    var baseAllowedIds = domIds((_a = input.authorizedBaseSurfaceHtml) !== null && _a !== void 0 ? _a : input.authorizedSurfaceHtml);
    // New surfaces have no existing renderer to patch. Preserve their complete
    // state and initialization in a closure, and expose uniquely named handlers
    // so a new openModal/render function cannot replace another page's globals.
    if (input.allowNewSurfaceScripts && !((_b = input.authorizedBaseSurfaceHtml) === null || _b === void 0 ? void 0 : _b.trim())) {
        var additions = candidateTags.filter(function (tag) { return !baseTags.some(function (base) { return base.body === tag.body; }); });
        if (additions.length) {
            var source_1 = additions.map(function (tag) { return tag.body; }).join("\n;\n");
            var tree = parseScript(source_1);
            var declared_1 = tree.body.flatMap(function (node) { return node.type === "FunctionDeclaration" && node.id ? [node.id.name] :
                node.type === "VariableDeclaration" ? node.declarations.filter(function (d) { return d.id.type === "Identifier"; }).map(function (d) { return d.id.name; }) : []; });
            var functionsDeclared = tree.body.flatMap(function (node) { return node.type === "FunctionDeclaration" && node.id ? [node.id.name] :
                node.type === "VariableDeclaration" ? node.declarations.filter(function (d) {
                    var _a;
                    return d.id.type === "Identifier" &&
                        ["ArrowFunctionExpression", "FunctionExpression"].includes((_a = d.init) === null || _a === void 0 ? void 0 : _a.type);
                }).map(function (d) { return d.id.name; }) : []; });
            var members_1 = [], owned_1 = new Set();
            var memberName_1 = function (node) {
                var _a, _b, _c;
                return (node === null || node === void 0 ? void 0 : node.type) === "MemberExpression" &&
                    ["window", "globalThis"].includes((_a = node.object) === null || _a === void 0 ? void 0 : _a.name) ?
                    (!node.computed ? (_b = node.property) === null || _b === void 0 ? void 0 : _b.name : typeof ((_c = node.property) === null || _c === void 0 ? void 0 : _c.value) === "string" ? node.property.value : undefined) : undefined;
            };
            var visit_1 = function (node) {
                if (!node || typeof node !== "object")
                    return;
                if (node.type === "AssignmentExpression") {
                    var name_1 = memberName_1(node.left);
                    if (name_1 && /^[A-Za-z_$][\w$]*$/.test(name_1))
                        owned_1.add(name_1);
                }
                if (memberName_1(node))
                    members_1.push(node);
                for (var _i = 0, _a = Object.values(node); _i < _a.length; _i++) {
                    var value = _a[_i];
                    if (Array.isArray(value))
                        value.forEach(visit_1);
                    else if (value && typeof value === "object")
                        visit_1(value);
                }
            };
            visit_1(tree);
            // window.showToast / window.timer assignments are common authored code.
            // Convert their statically known properties to closure-local bindings,
            // rather than forbidding them or overwriting another page's globals.
            var localSource = source_1;
            for (var _i = 0, _c = members_1.filter(function (node) { return owned_1.has(memberName_1(node)); }).sort(function (a, b) { return b.start - a.start; }); _i < _c.length; _i++) {
                var member = _c[_i];
                localSource = localSource.slice(0, member.start) + memberName_1(member) + localSource.slice(member.end);
            }
            var localDeclarations = __spreadArray([], owned_1, true).filter(function (name) { return !declared_1.includes(name); });
            var names_1 = __spreadArray([], new Set(__spreadArray(__spreadArray([], functionsDeclared, true), owned_1, true)), true);
            var foreignIds_1 = domIds(input.otherSurfaceHtml || "").filter(function (id) { return !allowedIds.includes(id); });
            if (foreignIds_1.some(function (id) { return referencesId(source_1, id); }))
                throw new Error("新增页面脚本引用了其它页面，禁止覆盖");
            var prefix_1 = "__pm_" + (0, node_crypto_1.createHash)("sha256").update(input.authorizedSurfaceHtml).digest("hex").slice(0, 12) + "_";
            var rewrite = function (markup) { return markup.replace(/\bon[a-z]+\s*=\s*(["'])([\s\S]*?)\1/gi, function (attribute, quote, handler) {
                var next = handler;
                for (var _i = 0, names_2 = names_1; _i < names_2.length; _i++) {
                    var name_2 = names_2[_i];
                    next = next.replace(new RegExp("(?<![.\\w$])".concat(escapeRegExp(name_2), "(?=\\s*\\()"), "g"), prefix_1 + name_2);
                }
                return attribute.replace(handler, next);
            }); };
            var html_1 = input.mergedHtml;
            var authSurfaces_1 = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(input.authorizedSurfaceHtml);
            var roots = authSurfaces_1.filter(function (surface) {
                return !authSurfaces_1.some(function (parent) { return parent.start < surface.start && parent.start + parent.html.length > surface.start; });
            });
            // 合并后属性/空白可能已规范化，不能要求整段 HTML 字节级相等；
            // 按稳定 id 回找合并稿中的活表面，避免误报「未找到授权页面」并触发整轮重跑。
            var liveRoots_1 = roots.map(function (root) {
                if (!root.id) {
                    if (!html_1.includes(root.html)) {
                        throw new Error("新增页面脚本未找到对应的授权页面");
                    }
                    var start = html_1.indexOf(root.html);
                    return { root: root, start: start, html: root.html };
                }
                var live = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html_1).find(function (surface) { return surface.id === root.id && surface.kind === root.kind; });
                if (!live)
                    throw new Error("新增页面脚本未找到对应的授权页面");
                return { root: root, start: live.start, html: live.html };
            }).sort(function (a, b) { return b.start - a.start; });
            // A sibling backdrop is an owned dependency, not a screen/modal/drawer.
            // Rewrite its inline handlers along with the panel before exporting only
            // namespaced functions. Otherwise the isolated preview calls closeModal
            // while the only available export is __pm_<scope>_closeModal.
            var backdropRoots_1 = [];
            var collectBackdrops_1 = function (node) {
                var attrs = new Map((node.attrs || []).map(function (a) { return [a.name, a.value]; }));
                var loc = node.sourceCodeLocation;
                if ((loc === null || loc === void 0 ? void 0 : loc.endTag) && allowedIds.includes(attrs.get('id') || '') &&
                    /(?:^|\s)(?:modal-overlay|drawer-overlay)(?:\s|$)/.test(attrs.get('class') || '') &&
                    !liveRoots_1.some(function (root) { return loc.startOffset >= root.start && loc.endOffset <= root.start + root.html.length; })) {
                    backdropRoots_1.push({ start: loc.startOffset, html: html_1.slice(loc.startOffset, loc.endOffset) });
                    return;
                }
                for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
                    var child = _a[_i];
                    collectBackdrops_1(child);
                }
            };
            collectBackdrops_1((0, parse5_1.parse)(html_1, { sourceCodeLocationInfo: true }));
            for (var _d = 0, _e = __spreadArray(__spreadArray([], liveRoots_1, true), backdropRoots_1, true).sort(function (a, b) { return b.start - a.start; }); _d < _e.length; _d++) {
                var live = _e[_d];
                html_1 = "".concat(html_1.slice(0, live.start)).concat(rewrite(live.html)).concat(html_1.slice(live.start + live.html.length));
            }
            var exports_1 = names_1.map(function (name) { return "window.".concat(prefix_1).concat(name, " = ").concat(name, ";"); }).join("\n");
            var body = "(function(){\n".concat(localDeclarations.length ? "let " + localDeclarations.join(",") + ";" : "", "\n").concat(rewrite(localSource), "\n").concat(exports_1, "\n})();");
            try {
                new node_vm_1.default.Script(body);
            }
            catch (_f) {
                throw new Error("动态页面脚本语法校验失败");
            }
            var surfaceId = allowedIds[0] || "";
            var tag_1 = "<script data-pm-surface-id=\"".concat(surfaceId.replace(/[&"<>]/g, function (c) { return ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" }[c]); }), "\" data-pm-surface-script=\"").concat(prefix_1, "\">\n").concat(body, "\n</script>");
            html_1 = /<\/body\s*>/i.test(html_1) ? html_1.replace(/<\/body\s*>/i, function () { return tag_1 + "\n</body>"; }) : html_1 + "\n" + tag_1;
            return { html: html_1, changed: true };
        }
        return { html: input.mergedHtml, changed: false };
    }
    // Cleanup functions may still guard a removed node; the DOM-reference repair
    // runs after this merge. Such IDs must come from the selected base, never from
    // another surface or from an arbitrary candidate script.
    var cleanupIds = __spreadArray([], new Set(__spreadArray(__spreadArray([], baseAllowedIds, true), allowedIds, true)), true);
    if (baseTags.length !== candidateTags.length) {
        // Existing local modal scripts and newly bound overlays may be hoisted by
        // HTML normalization. Their normal surface merge owns them; this helper
        // only owns pre-existing global renderers for an authorized DOM target.
        var linkedGlobalRenderer = baseTags.some(function (tag) {
            return functions(tag.body).some(function (fn) { return baseAllowedIds.some(function (id) { return referencesId(fn.source, id, __spreadArray(__spreadArray([], idLookupHelpers(tag.body), true), (fn.helpers || []), true)); }); });
        });
        if (linkedGlobalRenderer) {
            throw new Error("全局渲染脚本数量变化，无法安全合并动态页面修改");
        }
        return { html: input.mergedHtml, changed: false };
    }
    if (baseTags.every(function (tag, index) { return tag.body === candidateTags[index].body; })) {
        return { html: input.mergedHtml, changed: false };
    }
    var foreignIds = domIds(input.otherSurfaceHtml || "").filter(function (id) { return !baseAllowedIds.includes(id); });
    var changed = false;
    var replacements = [];
    var _loop_3 = function (index) {
        var before = baseTags[index].body;
        var after = candidateTags[index].body;
        if (before === after)
            return "continue";
        var matchingMerged = mergedTags.filter(function (tag) { return tag.body === before; });
        if (matchingMerged.length !== 1) {
            throw new Error("正式稿中未唯一找到需修改的全局脚本");
        }
        var oldFunctions = functions(before);
        var newFunctions = functions(after);
        if (oldFunctions.length !== newFunctions.length ||
            oldFunctions.some(function (fn, i) { return fn.name !== newFunctions[i].name; })) {
            throw new Error("脚本函数结构变化，无法证明只修改所选页面");
        }
        var modified = oldFunctions.flatMap(function (fn, i) { return fn.source === newFunctions[i].source ? [] : [{ before: fn, after: newFunctions[i] }]; });
        if (!modified.length)
            throw new Error("脚本函数之外发生修改，超出所选页面范围");
        var restored = after;
        for (var _j = 0, _k = __spreadArray([], modified, true).reverse(); _j < _k.length; _j++) {
            var pair = _k[_j];
            restored = restored.slice(0, pair.after.start) + pair.before.source + restored.slice(pair.after.end);
        }
        if (restored !== before)
            throw new Error("脚本函数之外发生修改，超出所选页面范围");
        var _loop_4 = function (pair) {
            // Compare ownership against each revision, not a common surviving node.
            // E.g. clearErrors can move from a removed imageError to offerForm.
            if (!baseAllowedIds.some(function (id) { return referencesId(pair.before.source, id, __spreadArray(__spreadArray([], idLookupHelpers(before), true), (pair.before.helpers || []), true)); }) ||
                !cleanupIds.some(function (id) { return referencesId(pair.after.source, id, __spreadArray(__spreadArray([], idLookupHelpers(after), true), (pair.after.helpers || []), true)); })) {
                throw new Error("\u6E32\u67D3\u51FD\u6570 ".concat(pair.before.name, " \u65E0\u6CD5\u7ED1\u5B9A\u5230\u6240\u9009\u9875\u9762\uFF0C\u7981\u6B62\u4FEE\u6539\u516C\u5171\u811A\u672C"));
            }
            if (foreignIds.some(function (id) { return referencesId(pair.before.source, id, __spreadArray(__spreadArray([], idLookupHelpers(before), true), (pair.before.helpers || []), true)) || referencesId(pair.after.source, id, __spreadArray(__spreadArray([], idLookupHelpers(after), true), (pair.after.helpers || []), true)); })) {
                throw new Error("\u6E32\u67D3\u51FD\u6570 ".concat(pair.before.name, " \u540C\u65F6\u5F15\u7528\u5176\u5B83\u9875\u9762\uFF0C\u7981\u6B62\u5C40\u90E8\u8986\u76D6"));
            }
        };
        for (var _l = 0, modified_1 = modified; _l < modified_1.length; _l++) {
            var pair = modified_1[_l];
            _loop_4(pair);
        }
        try {
            new node_vm_1.default.Script(after);
        }
        catch (_m) {
            throw new Error("动态页面脚本语法校验失败");
        }
        var mergedBody = matchingMerged[0].body;
        for (var _o = 0, _p = __spreadArray([], modified, true).reverse(); _o < _p.length; _o++) {
            var pair = _p[_o];
            var found = mergedBody.indexOf(pair.before.source);
            if (found < 0 || mergedBody.indexOf(pair.before.source, found + 1) >= 0) {
                throw new Error("\u6E32\u67D3\u51FD\u6570 ".concat(pair.before.name, " \u5728\u6B63\u5F0F\u811A\u672C\u4E2D\u672A\u552F\u4E00\u5339\u914D"));
            }
            mergedBody = mergedBody.slice(0, found) + pair.after.source + mergedBody.slice(found + pair.before.source.length);
        }
        replacements.push({ tag: matchingMerged[0], body: mergedBody });
        changed = true;
    };
    for (var index = 0; index < baseTags.length; index += 1) {
        _loop_3(index);
    }
    if (!changed)
        return { html: input.mergedHtml, changed: false };
    var html = input.mergedHtml;
    for (var _g = 0, _h = replacements.sort(function (a, b) { return b.tag.bodyStart - a.tag.bodyStart; }); _g < _h.length; _g++) {
        var replacement = _h[_g];
        html = html.slice(0, replacement.tag.bodyStart) + replacement.body + html.slice(replacement.tag.bodyEnd);
    }
    return { html: html, changed: true };
}
/**
 * 聊天稿若带了全局脚本，就把已绑定所选表面的函数合并进正式稿。
 * 只改了画面、没有交脚本时保持正式脚本不变。
 */
function mergeRenderedSurfaceScripts(input) {
    var authorized = input.authorizedSurfaceHtml.trim();
    if (!authorized || !hasSelectedDynamicRenderer(input.baseHtml, authorized) || !/<script\b/i.test(input.candidateHtml)) {
        return { html: input.mergedHtml, changed: false };
    }
    var authorizedIds = new Set(domIds(authorized));
    var others = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(input.baseHtml)
        .filter(function (surface) { return !surface.id || !authorizedIds.has(surface.id); })
        .map(function (surface) { return surface.html; })
        .join("\n");
    var mergeInput = {
        baseHtml: input.baseHtml,
        candidateHtml: input.candidateHtml,
        mergedHtml: input.mergedHtml,
        authorizedSurfaceHtml: authorized,
        authorizedBaseSurfaceHtml: authorized,
        otherSurfaceHtml: others,
    };
    try {
        return mergeAuthorizedDynamicScripts(mergeInput);
    }
    catch (error) {
        var message = error instanceof Error ? error.message : String(error);
        // 模型只交回改过的函数时，不必把整份脚本再写一遍。
        if (!/全局渲染脚本数量变化|脚本函数结构变化|脚本函数之外发生修改/.test(message))
            throw error;
        return spliceChangedRenderFunctions(mergeInput);
    }
}
function spliceChangedRenderFunctions(input) {
    var allowedIds = domIds(input.authorizedSurfaceHtml);
    var foreignIds = domIds(input.otherSurfaceHtml).filter(function (id) { return !allowedIds.includes(id); });
    var baseFunctions = scripts(input.baseHtml).flatMap(function (tag) {
        var helpers = __spreadArray([], idLookupHelpers(tag.body), true);
        return functions(tag.body).map(function (fn) { return (__assign(__assign({}, fn), { helpers: __spreadArray(__spreadArray([], helpers, true), (fn.helpers || []), true) })); });
    });
    var candidateFunctions = scripts(input.candidateHtml).flatMap(function (tag) {
        var helpers = __spreadArray([], idLookupHelpers(tag.body), true);
        return functions(tag.body).map(function (fn) { return (__assign(__assign({}, fn), { helpers: __spreadArray(__spreadArray([], helpers, true), (fn.helpers || []), true) })); });
    });
    if (!candidateFunctions.length) {
        throw new Error("脚本函数结构变化，无法证明只修改所选页面");
    }
    var html = input.mergedHtml;
    var changed = false;
    var _loop_5 = function (next) {
        var matches = baseFunctions.filter(function (fn) { return fn.name === next.name; });
        // 回复里多出来的新函数先跳过。已有同名函数仍按原规则合并，不能因此整单重写。
        if (!matches.length)
            return "continue";
        if (matches.length !== 1) {
            throw new Error("\u6E32\u67D3\u51FD\u6570 ".concat(next.name, " \u65E0\u6CD5\u7ED1\u5B9A\u5230\u6240\u9009\u9875\u9762\uFF0C\u7981\u6B62\u4FEE\u6539\u516C\u5171\u811A\u672C"));
        }
        var prev = matches[0];
        if (prev.source === next.source)
            return "continue";
        // 模型通常只交回函数体，不会把 const $ = getElementById 再写一遍。
        // 合并后这个别名仍在正式脚本里，所以沿用底稿里的别名判断归属。
        var afterHelpers = __spreadArray([], new Set(__spreadArray(__spreadArray([], prev.helpers, true), next.helpers, true)), true);
        if (!allowedIds.some(function (id) { return referencesId(prev.source, id, prev.helpers); }) ||
            !allowedIds.some(function (id) { return referencesId(next.source, id, afterHelpers); })) {
            throw new Error("\u6E32\u67D3\u51FD\u6570 ".concat(prev.name, " \u65E0\u6CD5\u7ED1\u5B9A\u5230\u6240\u9009\u9875\u9762\uFF0C\u7981\u6B62\u4FEE\u6539\u516C\u5171\u811A\u672C"));
        }
        if (foreignIds.some(function (id) { return referencesId(prev.source, id, prev.helpers) || referencesId(next.source, id, afterHelpers); })) {
            throw new Error("\u6E32\u67D3\u51FD\u6570 ".concat(prev.name, " \u540C\u65F6\u5F15\u7528\u5176\u5B83\u9875\u9762\uFF0C\u7981\u6B62\u5C40\u90E8\u8986\u76D6"));
        }
        var found = html.indexOf(prev.source);
        if (found < 0 || html.indexOf(prev.source, found + 1) >= 0) {
            throw new Error("\u6E32\u67D3\u51FD\u6570 ".concat(prev.name, " \u5728\u6B63\u5F0F\u811A\u672C\u4E2D\u672A\u552F\u4E00\u5339\u914D"));
        }
        html = html.slice(0, found) + next.source + html.slice(found + prev.source.length);
        changed = true;
    };
    for (var _i = 0, candidateFunctions_1 = candidateFunctions; _i < candidateFunctions_1.length; _i++) {
        var next = candidateFunctions_1[_i];
        _loop_5(next);
    }
    if (!changed)
        return { html: input.mergedHtml, changed: false };
    return { html: html, changed: true };
}
/** A rejected shared dispatcher must be restored, never authorized from its call sites. */
function dynamicScriptRepairInstruction(reason) {
    var match = reason.match(/渲染函数\s+([\w$]+)\s+(?:无法绑定到所选页面|同时引用其它页面)/);
    if (!match)
        return '';
    return "\u3010\u516C\u5171\u811A\u672C\u7EA0\u9519\u3011\u5C06\u51FD\u6570 ".concat(match[1], " \u6062\u590D\u4E3A\u6B63\u5F0F\u5E95\u7A3F\u4E2D\u7684\u539F\u59CB\u6E90\u7801\uFF0C\u9010\u5B57\u4FDD\u6301\u5176\u53C2\u6570\u3001\u51FD\u6570\u4F53\u4E0E\u5168\u5C40\u8C03\u7528\u4E0D\u53D8\u3002\u4E0D\u80FD\u56E0\u6240\u9009\u9875\u9762\u8C03\u7528\u4E86\u8BE5\u51FD\u6570\u5C31\u4FEE\u6539\u5176\u516C\u5171\u5B9E\u73B0\u3002\u590D\u7528\u539F\u6709 openModal/closeModal \u7B49\u5165\u53E3\uFF0C\u5728\u6388\u6743\u9875\u9762\u6216\u5F39\u7A97\u5185\u4FEE\u6539 DOM\u3001\u4E8B\u4EF6\u53C2\u6570\u548C\u5B57\u6BB5\uFF1B\u82E5\u9700\u52A8\u6001\u6E32\u67D3\uFF0C\u53EA\u4FEE\u6539\u5DF2\u7ECF\u76F4\u63A5\u7ED1\u5B9A\u6388\u6743\u5143\u7D20 ID \u7684\u73B0\u6709\u51FD\u6570\u3002\u4E0D\u8981\u4FEE\u6539\u5176\u5B83\u9875\u9762\u3001\u5168\u5C40\u9009\u62E9\u5668\u6216\u516C\u5171\u8C03\u5EA6\u903B\u8F91\u3002");
}

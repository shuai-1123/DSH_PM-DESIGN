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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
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
exports.MAX_PROTOTYPE_SOURCE_HISTORY_BYTES = exports.MAX_PROTOTYPE_SOURCE_VERSIONS = exports.normalizePrototypeNodeIds = void 0;
exports.isValidPrototypeNodeId = isValidPrototypeNodeId;
exports.prototypeNodeText = prototypeNodeText;
exports.prototypeNodeAttributes = prototypeNodeAttributes;
exports.applyScopedPrototypeTextRenames = applyScopedPrototypeTextRenames;
exports.normalizePrototypeStyleName = normalizePrototypeStyleName;
exports.applyPrototypeNodeOperations = applyPrototypeNodeOperations;
exports.pruneAllPrototypeSourceHistories = pruneAllPrototypeSourceHistories;
exports.prunePrototypeSourceHistoriesInBackground = prunePrototypeSourceHistoriesInBackground;
exports.commitPrototypeSourceFile = commitPrototypeSourceFile;
exports.listPrototypeSourceVersions = listPrototypeSourceVersions;
exports.readCanonicalPrototypeSource = readCanonicalPrototypeSource;
exports.readPrototypeSourceVersion = readPrototypeSourceVersion;
var prototypeNodeIdentity_js_1 = require("../../web/src/prototypeNodeIdentity.js");
var prototypeNodeIdentity_js_2 = require("../../web/src/prototypeNodeIdentity.js");
Object.defineProperty(exports, "normalizePrototypeNodeIds", { enumerable: true, get: function () { return prototypeNodeIdentity_js_2.normalizePrototypeNodeIds; } });
var prototypeDynamicText_js_1 = require("../../web/src/prototypeDynamicText.js");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var parse5_1 = require("parse5");
var config_js_1 = require("./config.js");
var NODE_ID_ATTR = "data-pm-node-id";
var PROTECTED_ATTRIBUTES = new Set([
    "id",
    "data-parent-screen",
    "data-scope",
    "data-scope-id",
    "data-pm-id",
    "data-pm-block-id",
    "data-pm-mark-id",
    NODE_ID_ATTR,
]);
var NON_VISUAL_TAGS = new Set([
    "html",
    "head",
    "body",
    "style",
    "script",
    "link",
    "meta",
    "title",
    "template",
    "noscript",
]);
/**
 * 节点 ID 的兼容语法。
 *
 * 新稿由系统生成 pm-node / pm-path / pm-manual 前缀；历史原型还存在
 * pm-业务名-* 形式。这里只校验它是安全、有限长的 pm-* token，真正能否
 * 修改仍由 applyPrototypeNodeOperations 的“源码唯一命中 + 影响范围”校验决定。
 */
function isValidPrototypeNodeId(value) {
    var id = String(value || "").trim();
    return id.length > 3 && id.length <= 180 && /^pm-[A-Za-z0-9_-]+$/.test(id);
}
function attr(node, name) {
    var _a, _b, _c;
    return (_c = (_b = (_a = node.attrs) === null || _a === void 0 ? void 0 : _a.find(function (item) { return item.name === name; })) === null || _b === void 0 ? void 0 : _b.value) !== null && _c !== void 0 ? _c : null;
}
function setAttr(node, name, value) {
    node.attrs || (node.attrs = []);
    var existing = node.attrs.find(function (item) { return item.name === name; });
    if (existing)
        existing.value = value;
    else
        node.attrs.push({ name: name, value: value });
}
function removeAttr(node, name) {
    if (!node.attrs)
        return;
    node.attrs = node.attrs.filter(function (item) { return item.name !== name; });
}
function isElement(node) {
    return Boolean(node.tagName);
}
function parseSource(source) {
    var fragment = !/(?:<!doctype\s+html|<html\b)/i.test(source);
    return {
        root: (fragment ? (0, parse5_1.parseFragment)(source) : (0, parse5_1.parse)(source)),
        fragment: fragment,
    };
}
function serializeSource(root) {
    return (0, parse5_1.serialize)(root);
}
function findNodes(root, nodeId) {
    var matches = [];
    var visit = function (node) {
        if (isElement(node) && attr(node, NODE_ID_ATTR) === nodeId)
            matches.push(node);
        for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            visit(child);
        }
    };
    visit(root);
    return matches;
}
function visibleNodeText(node) {
    if (node.nodeName === "#text")
        return node.value || "";
    var tag = String(node.tagName || "").toLowerCase();
    if (tag === "style" || tag === "script" || tag === "template")
        return "";
    return (node.childNodes || []).map(visibleNodeText).join(" ");
}
/**
 * 读取稳定节点在某一版正式源码中的可见文字。
 *
 * 返回 null 代表该 ID 在这一版不存在或不是唯一命中。操作回执会在每次节点补丁
 * 前后各读取一次，避免结构删除后的路径 ID 重排被误认为“节点仍然存在”。
 */
function prototypeNodeText(source, nodeId) {
    var id = String(nodeId || "").trim();
    if (!id)
        return null;
    var parsed = parseSource(String(source || ""));
    var matches = findNodes(parsed.root, id);
    if (matches.length !== 1)
        return null;
    return visibleNodeText(matches[0]).replace(/\s+/g, " ").trim();
}
/**
 * 读取稳定节点的真实 HTML 属性，供结构化修改的事务回执验收使用。
 *
 * placeholder、title、aria-label 等用户可见文案不属于 DOM 可见文本节点；
 * 若只记录 prototypeNodeText，属性已经成功写入也会被最终验收误判为失败。
 */
function prototypeNodeAttributes(source, nodeId) {
    var id = String(nodeId || "").trim();
    if (!id)
        return null;
    var parsed = parseSource(String(source || ""));
    var matches = findNodes(parsed.root, id);
    if (matches.length !== 1)
        return null;
    return Object.fromEntries((matches[0].attrs || []).map(function (item) { return [item.name, item.value]; }));
}
function normalizeScopeKey(value) {
    return String(value || "")
        .replace(/\s+/g, "")
        .replace(/(?:页面|页)$/u, "")
        .toLowerCase();
}
function classTokens(node) {
    return new Set(String(attr(node, "class") || "")
        .split(/\s+/)
        .map(function (item) { return item.trim(); })
        .filter(Boolean));
}
function isPrototypeSurfaceNode(node) {
    var classes = classTokens(node);
    return classes.has("screen") || classes.has("modal") || classes.has("drawer");
}
function closestPrototypeSurface(node) {
    var current = node;
    while (current) {
        if (isPrototypeSurfaceNode(current))
            return current;
        current = current.parentNode;
    }
    return null;
}
/** Imported shells can place their header beside a single screen. Never use
 * the active screen to authorize changes to a shared multi-page shell. */
function ownedShellSurface(target) {
    var _loop_1 = function (host) {
        if (["body", "html"].includes(host.tagName || ""))
            return "break";
        var classes = classTokens(host);
        if (!["app", "pm-page-shell", "layout-shell"].some(function (name) { return classes.has(name); }) && !attr(host, "data-pm-shell"))
            return "continue";
        var screens = [];
        var visit = function (node) {
            if (classTokens(node).has("screen")) {
                screens.push(node);
                return;
            }
            if (["script", "style", "template"].includes(node.tagName || ""))
                return;
            for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
                var child = _a[_i];
                visit(child);
            }
        };
        visit(host);
        if (screens.length !== 1)
            return { value: null };
        for (var parent_1 = screens[0]; parent_1; parent_1 = parent_1.parentNode) {
            if (parent_1 === target)
                return { value: null };
            if (parent_1 === host)
                break;
        }
        return { value: screens[0] };
    };
    for (var host = target.parentNode; host; host = host.parentNode) {
        var state_1 = _loop_1(host);
        if (typeof state_1 === "object")
            return state_1.value;
        if (state_1 === "break")
            break;
    }
    return null;
}
function assertOperationTargetAllowed(target, operation, options) {
    var allowedIds = new Set((options.allowedSurfaceIds || [])
        .map(function (item) { return String(item || "").trim(); })
        .filter(Boolean));
    var allowedScopes = new Set((options.allowedScopes || [])
        .map(function (item) { return normalizeScopeKey(String(item || "")); })
        .filter(Boolean));
    if (!allowedIds.size && !allowedScopes.size)
        return;
    var surface = closestPrototypeSurface(target) || ownedShellSurface(target);
    if (!surface)
        throw new Error("目标节点不在可编辑的原型页面或弹窗内");
    var surfaceId = String(attr(surface, "id") || "").trim();
    var parentSurfaceId = String(attr(surface, "data-parent-screen") ||
        attr(surface, "data-host-screen") ||
        "").trim();
    var surfaceScope = normalizeScopeKey(attr(surface, "data-scope"));
    var allowed = allowedIds.size
        ? Boolean((surfaceId && allowedIds.has(surfaceId)) ||
            (parentSurfaceId && allowedIds.has(parentSurfaceId)))
        : Boolean(surfaceScope && allowedScopes.has(surfaceScope));
    if (!allowed)
        throw new Error("目标节点不属于当前影响范围");
    // 第一版可视化编辑只处理表面内部字段；禁止借删除/插入操作改写整屏根节点。
    if (surface === target && operation.op !== "set_style" && (operation.op !== "set_attributes" || Object.keys(operation.attributes).some(function (name) { return !["title", "aria-label"].includes(name); })) && operation.op !== "set_dynamic_text" && !(operation.op === "set_text" && operation.textTarget)) {
        throw new Error("\u4E0D\u80FD\u901A\u8FC7 ".concat(operation.op, " \u4FEE\u6539\u9875\u9762\u6216\u5F39\u7A97\u6839\u8282\u70B9"));
    }
    var tag = String(target.tagName || "").toLowerCase();
    if (NON_VISUAL_TAGS.has(tag)) {
        throw new Error("\u4E0D\u80FD\u53EF\u89C6\u5316\u7F16\u8F91 ".concat(tag || "非可视", " \u8282\u70B9"));
    }
    if (operation.op === "set_text" &&
        !operation.textTarget &&
        !isRequiredTextLabel(target) &&
        !(target.childNodes || []).some(function (child) { var _a; return child.nodeName === "#text" && ((_a = child.value) === null || _a === void 0 ? void 0 : _a.trim()); }) &&
        (target.childNodes || []).some(function (child) {
            return Boolean(child.tagName) &&
                !NON_VISUAL_TAGS.has(String(child.tagName).toLowerCase());
        })) {
        throw new Error("请选择需要修改的具体文字，系统会保留该区域的子组件");
    }
}
/**
 * 在授权 screen/modal/drawer 的可见文本节点内做确定性改名。
 * 仅供 Agent 未写文件时的简单文案兜底；不会触碰属性、脚本、样式或其它表面。
 */
function applyScopedPrototypeTextRenames(source, renames, options) {
    var original = String(source || "");
    try {
        var parsed = parseSource(original);
        var allowedIds_1 = new Set((options.allowedSurfaceIds || []).map(String).map(function (item) { return item.trim(); }).filter(Boolean));
        var allowedScopes_1 = new Set((options.allowedScopes || []).map(function (item) { return normalizeScopeKey(String(item)); }));
        if (!allowedIds_1.size && !allowedScopes_1.size) {
            throw new Error("确定性文案替换缺少授权表面");
        }
        var textNodes_2 = [];
        var visit_1 = function (node, inheritedAuthorised) {
            var _a;
            var authorised = inheritedAuthorised;
            if (isElement(node) && isPrototypeSurfaceNode(node)) {
                var id = ((_a = attr(node, "id")) === null || _a === void 0 ? void 0 : _a.trim()) || "";
                var scope = normalizeScopeKey(attr(node, "data-scope"));
                // 遇到新的 surface 必须重新判权，不能因嵌套在授权 screen 内而放行未选弹窗。
                authorised = Boolean((id && allowedIds_1.has(id)) || (scope && allowedScopes_1.has(scope)));
            }
            if (node.nodeName === "#text" && authorised) {
                textNodes_2.push(node);
                return;
            }
            var tag = String(node.tagName || "").toLowerCase();
            // 完整文档由 parse5 包装为 html/head/body。html 与 body 是遍历容器，
            // 不能像 style/script 一样提前截断，否则文件级源码兜底永远看不到正文。
            if (tag === "head" ||
                tag === "style" ||
                tag === "script" ||
                tag === "template" ||
                tag === "noscript") {
                return;
            }
            for (var _i = 0, _b = node.childNodes || []; _i < _b.length; _i++) {
                var child = _b[_i];
                visit_1(child, authorised);
            }
        };
        visit_1(parsed.root, false);
        var normalizedRenames = renames
            .map(function (item) { return ({ from: String(item.from || "").trim(), to: String(item.to || "").trim() }); })
            .filter(function (item) { return item.from.length >= 2 && item.to && item.from !== item.to; });
        if (!normalizedRenames.length)
            throw new Error("没有可执行的文案改名");
        var replacements = 0;
        for (var _i = 0, normalizedRenames_1 = normalizedRenames; _i < normalizedRenames_1.length; _i++) {
            var rename = normalizedRenames_1[_i];
            var visible = textNodes_2.map(function (node) { return node.value || ""; }).join("\n");
            var anchor = visible.includes(rename.from) ? rename.from : "";
            if (!anchor) {
                // “列表操作查看会话改为…”这类自然语言带有位置前缀；只在授权表面
                // 内选取最长可见后缀，避免把“列表操作”误当成 UI 文案。
                var chars = Array.from(rename.from);
                for (var index = 1; index <= chars.length - 2; index += 1) {
                    var suffix = chars.slice(index).join("").trim();
                    if (suffix.length >= 2 && visible.includes(suffix)) {
                        anchor = suffix;
                        break;
                    }
                }
            }
            if (!anchor) {
                throw new Error("\u6388\u6743\u8868\u9762\u4E2D\u627E\u4E0D\u5230\u5F85\u6539\u6587\u6848\u201C".concat(rename.from, "\u201D"));
            }
            var matched = 0;
            for (var _a = 0, textNodes_1 = textNodes_2; _a < textNodes_1.length; _a++) {
                var node = textNodes_1[_a];
                var before = node.value || "";
                if (!before.includes(anchor))
                    continue;
                var parts = before.split(anchor);
                matched += Math.max(0, parts.length - 1);
                node.value = parts.join(rename.to);
            }
            if (!matched)
                throw new Error("\u5F85\u6539\u6587\u6848\u201C".concat(anchor, "\u201D\u672A\u547D\u4E2D\u53EF\u89C1\u6587\u672C\u8282\u70B9"));
            replacements += matched;
        }
        var html = serializeSource(parsed.root);
        return { ok: true, html: html, changed: html !== original, replacements: replacements };
    }
    catch (error) {
        return {
            ok: false,
            html: original,
            reason: error instanceof Error ? error.message : String(error),
        };
    }
}
function fragmentElements(html, context) {
    var root = ((context === null || context === void 0 ? void 0 : context.tagName)
        ? (0, parse5_1.parseFragment)(context, String(html || ""), {})
        : (0, parse5_1.parseFragment)(String(html || "")));
    var meaningful = (root.childNodes || []).filter(function (node) { var _a; return isElement(node) || (node.nodeName === "#text" && ((_a = node.value) === null || _a === void 0 ? void 0 : _a.trim())); });
    if (!meaningful.length || meaningful.some(function (node) { return !isElement(node); })) {
        throw new Error("源码片段必须包含 HTML 根节点，不能只有文字");
    }
    return meaningful;
}
function adopt(nodes, parent) {
    for (var _i = 0, nodes_1 = nodes; _i < nodes_1.length; _i++) {
        var node = nodes_1[_i];
        node.parentNode = parent;
    }
}
function replaceChild(parent, before, replacements) {
    var _a;
    var index = (parent.childNodes || []).indexOf(before);
    if (index < 0)
        throw new Error("目标节点已脱离源码树");
    adopt(replacements, parent);
    (_a = parent.childNodes).splice.apply(_a, __spreadArray([index, 1], replacements, false));
}
function stableAttributes(node) {
    return (node.attrs || []).filter(function (item) { return PROTECTED_ATTRIBUTES.has(item.name); });
}
function validateAndInheritIdentity(before, after) {
    for (var _i = 0, _a = stableAttributes(before); _i < _a.length; _i++) {
        var item = _a[_i];
        // The matched stable node determines identity. Scope labels and directory
        // markers are authoritative metadata from the formal source, never a reason
        // to reject an otherwise valid replacement or to transfer its ownership.
        if (item.name === "data-scope" || item.name === "data-scope-id") {
            setAttr(after, item.name, item.value);
            continue;
        }
        var actual = attr(after, item.name);
        if (actual != null && actual !== item.value) {
            throw new Error("\u66FF\u6362\u6E90\u7801\u4FEE\u6539\u4E86\u7A33\u5B9A\u5C5E\u6027 ".concat(item.name));
        }
        if (actual == null)
            setAttr(after, item.name, item.value);
    }
}
function normalizePrototypeStyleName(value) {
    var name = value.trim();
    if (name.startsWith('--'))
        return name;
    if (name === name.toUpperCase())
        return name.toLowerCase();
    return name.replace(/[A-Z]/g, function (letter) { return '-' + letter.toLowerCase(); }).replace(/^ms-/, '-ms-');
}
function keepAddedTableActionsVisible(node) {
    var cell = node;
    while (cell && cell.tagName !== 'td' && cell.tagName !== 'th')
        cell = cell.parentNode;
    if (!cell || cell.tagName === 'th')
        return;
    var controls = (cell.childNodes || []).filter(function (child) { return ['button', 'a'].includes(child.tagName || ''); });
    if (controls.length < 2)
        return;
    var style = parseStyle(attr(cell, 'style'));
    style.set('white-space', 'normal');
    setAttr(cell, 'style', serializeStyle(style));
}
function parseStyle(value) {
    var result = new Map();
    for (var _i = 0, _a = String(value || "").split(";"); _i < _a.length; _i++) {
        var item = _a[_i];
        var at = item.indexOf(":");
        if (at <= 0)
            continue;
        var name_1 = item.slice(0, at).trim().toLowerCase();
        var val = item.slice(at + 1).trim();
        if (name_1 && val)
            result.set(name_1, val);
    }
    return result;
}
function serializeStyle(style) {
    return __spreadArray([], style.entries(), true).map(function (_a) {
        var name = _a[0], value = _a[1];
        return "".concat(name, ": ").concat(value);
    }).join("; ");
}
/** 必填标记不是子组件；编辑标签文字时保留其节点和样式。 */
function isRequiredTextLabel(node) {
    var elements = (node.childNodes || []).filter(function (child) { return child.tagName; });
    return node.tagName === "label" && elements.length > 0 && elements.every(function (child) {
        return child.tagName === "span" && (child.childNodes || []).every(function (n) { return n.nodeName === "#text"; }) &&
            (child.childNodes || []).map(function (n) { return n.value || ""; }).join("").trim() === "*";
    });
}
/** 在 parse5 DOM 上执行节点级源码补丁；任一操作失败则返回原文，不产生半成品。 */
function applyPrototypeNodeOperations(source, operations, options) {
    var _a;
    var _b, _c;
    if (options === void 0) { options = {}; }
    var original = String(source || "");
    try {
        var working = (options === null || options === void 0 ? void 0 : options.normalizeBefore) === false
            ? original
            : (0, prototypeNodeIdentity_js_1.normalizePrototypeNodeIds)(original).html;
        var parsed = parseSource(working);
        var matchedOperation = false;
        var _loop_2 = function (operation) {
            var _d;
            var matches = findNodes(parsed.root, operation.nodeId);
            // Process the entire batch: an absent target is skipped, not a reason
            // to abandon later edits. Ambiguous matches still fail atomically.
            if (matches.length === 0)
                return "continue";
            if (matches.length !== 1) {
                throw new Error("\u8282\u70B9 ".concat(operation.nodeId, " \u547D\u4E2D ").concat(matches.length, " \u6B21\uFF0C\u65E0\u6CD5\u5B89\u5168\u7F16\u8F91"));
            }
            matchedOperation = true;
            var target = matches[0];
            assertOperationTargetAllowed(target, operation, options);
            if (operation.op === "set_dynamic_text") {
                var locator_1 = operation.target;
                if (!locator_1 || !Array.isArray(locator_1.path) || !locator_1.path.length || locator_1.path.length > 40 ||
                    !locator_1.path.every(function (i) { return Number.isInteger(i) && i >= 0 && i < 10000; }) ||
                    !/^[a-z][a-z0-9-]{0,60}$/.test(locator_1.tag) || NON_VISUAL_TAGS.has(locator_1.tag) ||
                    typeof locator_1.originalText !== "string" || locator_1.originalText.length > 5000 ||
                    (locator_1.textPath !== undefined && !validTextPath(locator_1.textPath)) ||
                    typeof operation.text !== "string" || operation.text.length > 5000) {
                    throw new Error("动态文字定位无效");
                }
                var rules = JSON.parse(attr(target, "data-pm-text-overrides") || "[]");
                var previous = rules.find(function (rule) { return JSON.stringify([rule.path, rule.textPath]) === JSON.stringify([locator_1.path, locator_1.textPath]); });
                var next = rules.filter(function (rule) { return JSON.stringify([rule.path, rule.textPath]) !== JSON.stringify([locator_1.path, locator_1.textPath]); });
                next.push(__assign(__assign({}, locator_1), { originalText: (_b = previous === null || previous === void 0 ? void 0 : previous.originalText) !== null && _b !== void 0 ? _b : locator_1.originalText, text: operation.text }));
                setAttr(target, "data-pm-text-overrides", JSON.stringify(next));
            }
            else if (operation.op === "set_text") {
                var styleTarget = target;
                var text_1 = { nodeName: "#text", value: operation.text, parentNode: target };
                if (operation.textTarget) {
                    var locator = operation.textTarget;
                    if (!validTextPath(locator.path) || typeof locator.originalText !== "string")
                        throw new Error("文字定位无效");
                    var leaf = target;
                    for (var _e = 0, _f = locator.path; _e < _f.length; _e++) {
                        var index = _f[_e];
                        if (leaf && ["script", "style", "template", "noscript"].includes(leaf.tagName || ""))
                            throw new Error("不能编辑非界面文字");
                        leaf = (_c = leaf === null || leaf === void 0 ? void 0 : leaf.childNodes) === null || _c === void 0 ? void 0 : _c[index];
                    }
                    if (!leaf || leaf.nodeName !== "#text" || leaf.value !== locator.originalText)
                        throw new Error("文字内容已变化，请重新选择后修改");
                    if (leaf.parentNode)
                        assertOperationTargetAllowed(leaf.parentNode, operation, options);
                    leaf.value = operation.text;
                    styleTarget = leaf.parentNode || target;
                }
                else if (isRequiredTextLabel(target) || (target.childNodes || []).some(function (child) { return child.tagName; })) {
                    var inserted_1 = false;
                    target.childNodes = (target.childNodes || []).flatMap(function (child) {
                        if (child.nodeName !== "#text")
                            return [child];
                        if (inserted_1)
                            return [];
                        inserted_1 = true;
                        return [text_1];
                    });
                    if (!inserted_1)
                        target.childNodes.push(text_1);
                }
                else
                    target.childNodes = [text_1];
                if (operation.text.includes("\n")) {
                    var style = parseStyle(attr(styleTarget, "style"));
                    style.set("white-space", "pre-wrap !important");
                    setAttr(styleTarget, "style", serializeStyle(style));
                }
            }
            else if (operation.op === "set_attributes") {
                for (var _g = 0, _h = Object.entries(operation.attributes); _g < _h.length; _g++) {
                    var _j = _h[_g], name_2 = _j[0], value = _j[1];
                    var normalizedName = name_2.trim().toLowerCase();
                    if (!normalizedName || PROTECTED_ATTRIBUTES.has(normalizedName)) {
                        // Repeating the canonical identity is an idempotent operation,
                        // not an attempt to rename the target node.
                        if (normalizedName && (value == null ? null : String(value)) === attr(target, normalizedName))
                            continue;
                        throw new Error("\u4E0D\u80FD\u901A\u8FC7 set_attributes \u4FEE\u6539\u7A33\u5B9A\u5C5E\u6027 ".concat(name_2));
                    }
                    if (value == null)
                        removeAttr(target, normalizedName);
                    else
                        setAttr(target, normalizedName, String(value));
                    if (normalizedName === "value" && target.tagName === "textarea") {
                        // A textarea's persisted value is its text, not a value attribute.
                        target.childNodes = [{ nodeName: "#text", value: value == null ? "" : String(value), parentNode: target }];
                        removeAttr(target, "value");
                    }
                }
            }
            else if (operation.op === "set_style") {
                var style = parseStyle(attr(target, "style"));
                for (var _k = 0, _l = Object.entries(operation.style); _k < _l.length; _k++) {
                    var _m = _l[_k], name_3 = _m[0], value = _m[1];
                    var normalizedName = normalizePrototypeStyleName(name_3);
                    if (!normalizedName)
                        continue;
                    if (value == null)
                        style.delete(normalizedName);
                    else
                        style.set(normalizedName, String(value).trim());
                }
                var next = serializeStyle(style);
                if (next)
                    setAttr(target, "style", next);
                else
                    removeAttr(target, "style");
            }
            else if (operation.op === "set_outer_html") {
                var nodes = fragmentElements(operation.html, target.parentNode);
                // Some API models supply a cell's contents as outerHTML. Preserve the
                // table cell and its identity; never insert loose buttons under a tr.
                if (['td', 'th'].includes(target.tagName || '') &&
                    nodes.every(function (node) { return ['button', 'a', 'span', 'div', 'label', 'input', 'select', 'textarea', 'p', 'strong', 'em', 'small', 'br', 'i', 'b'].includes(node.tagName || ''); })) {
                    var replacement_1 = __assign(__assign({}, target), { attrs: (target.attrs || []).map(function (a) { return (__assign({}, a)); }), childNodes: nodes });
                    adopt(nodes, replacement_1);
                    nodes = [replacement_1];
                }
                if (nodes.length !== 1)
                    throw new Error("set_outer_html 必须返回单一根节点；替换表格单元格时必须包含原 td/th 根标签，多个按钮请放在该根标签内部");
                var replacement = nodes[0];
                validateAndInheritIdentity(target, replacement);
                if (!target.parentNode)
                    throw new Error("不能替换源码文档根节点");
                replaceChild(target.parentNode, target, [replacement]);
                keepAddedTableActionsVisible(replacement);
            }
            else if (operation.op === "remove_node") {
                if (!target.parentNode)
                    throw new Error("不能删除源码文档根节点");
                replaceChild(target.parentNode, target, []);
            }
            else if (operation.op === "append_child") {
                var nodes = fragmentElements(operation.html, target);
                target.childNodes || (target.childNodes = []);
                adopt(nodes, target);
                (_d = target.childNodes).push.apply(_d, nodes);
                keepAddedTableActionsVisible(target);
            }
            else {
                if (!target.parentNode)
                    throw new Error("不能在源码文档根节点旁插入内容");
                var nodes = fragmentElements(operation.html, target.parentNode);
                var siblings = target.parentNode.childNodes || [];
                var at = siblings.indexOf(target);
                adopt(nodes, target.parentNode);
                siblings.splice.apply(siblings, __spreadArray([operation.op === "insert_before" ? at : at + 1, 0], nodes, false));
                keepAddedTableActionsVisible(target);
            }
        };
        for (var _i = 0, operations_1 = operations; _i < operations_1.length; _i++) {
            var operation = operations_1[_i];
            _loop_2(operation);
        }
        if (operations.some(function (operation) { return operation.op === "set_dynamic_text"; })) {
            // Persist the small replay runtime with the prototype so reloads, library
            // imports and exported previews retain edits after the author's rerenders.
            var ensureRuntime_1 = function (node) {
                if (attr(node, "id") === "pm-dynamic-text-runtime") {
                    node.childNodes = [{ nodeName: "#text", value: prototypeDynamicText_js_1.DYNAMIC_TEXT_RUNTIME, parentNode: node }];
                    return true;
                }
                return (node.childNodes || []).some(ensureRuntime_1);
            };
            if (!ensureRuntime_1(parsed.root)) {
                var findBody_1 = function (node) { return node.tagName === "body" ? node :
                    (node.childNodes || []).map(findBody_1).find(Boolean); };
                var host = findBody_1(parsed.root) || parsed.root;
                var nodes = fragmentElements("<script id=\"pm-dynamic-text-runtime\">".concat(prototypeDynamicText_js_1.DYNAMIC_TEXT_RUNTIME, "</script>"));
                adopt(nodes, host);
                host.childNodes || (host.childNodes = []);
                (_a = host.childNodes).push.apply(_a, nodes);
            }
        }
        if (!matchedOperation)
            return { ok: true, html: original, changed: false };
        var serialized = serializeSource(parsed.root);
        var restamped = (options === null || options === void 0 ? void 0 : options.restampAfter) === false
            ? serialized
            : (0, prototypeNodeIdentity_js_1.normalizePrototypeNodeIds)(serialized).html;
        return { ok: true, html: restamped, changed: restamped !== original };
    }
    catch (error) {
        return {
            ok: false,
            html: original,
            reason: error instanceof Error ? error.message : String(error),
        };
    }
}
function validTextPath(path) {
    return Array.isArray(path) && path.length > 0 && path.length <= 80 && path.every(function (index) { return Number.isInteger(index) && index >= 0 && index < 10000; });
}
/** 源码级历史只用于细粒度撤销；正式历史由 versions 长期保存。 */
exports.MAX_PROTOTYPE_SOURCE_VERSIONS = 100;
exports.MAX_PROTOTYPE_SOURCE_HISTORY_BYTES = 100 * 1024 * 1024;
var MIN_PROTOTYPE_SOURCE_VERSIONS = 10;
function selectRetainedSourceVersions(versions, historyDir) {
    var retained = [];
    var bytes = 0;
    for (var _i = 0, _a = __spreadArray([], versions, true).reverse(); _i < _a.length; _i++) {
        var version = _a[_i];
        if (retained.length >= exports.MAX_PROTOTYPE_SOURCE_VERSIONS)
            break;
        var size = 0;
        try {
            size = node_fs_1.default.statSync(node_path_1.default.join(historyDir, node_path_1.default.basename(version.file))).size;
        }
        catch ( /* ignore */_b) { /* ignore */ }
        if (retained.length >= MIN_PROTOTYPE_SOURCE_VERSIONS &&
            bytes + size > exports.MAX_PROTOTYPE_SOURCE_HISTORY_BYTES)
            break;
        retained.push(version);
        bytes += size;
    }
    return retained.reverse();
}
function pruneProjectPrototypeSourceHistory(projectId) {
    var removed = 0;
    var paths = sourcePaths(projectId);
    if (!node_fs_1.default.existsSync(paths.manifest))
        return 0;
    try {
        var manifest = JSON.parse(node_fs_1.default.readFileSync(paths.manifest, "utf8"));
        var retained = selectRetainedSourceVersions(manifest.versions || [], paths.history);
        var retainedFiles = new Set(retained.map(function (item) { return node_path_1.default.basename(item.file); }));
        for (var _i = 0, _a = node_fs_1.default.readdirSync(paths.history); _i < _a.length; _i++) {
            var name_4 = _a[_i];
            if (!/^r.+\.html$/.test(name_4) || retainedFiles.has(name_4))
                continue;
            node_fs_1.default.unlinkSync(node_path_1.default.join(paths.history, name_4));
            removed += 1;
        }
        if (retained.length !== (manifest.versions || []).length) {
            atomicWrite(paths.manifest, "".concat(JSON.stringify(__assign(__assign({}, manifest), { versions: retained }), null, 2), "\n"));
        }
    }
    catch ( /* 单个历史目录损坏不影响其他项目 */_b) { /* 单个历史目录损坏不影响其他项目 */ }
    return removed;
}
function pruneAllPrototypeSourceHistories() {
    var removed = 0;
    if (!node_fs_1.default.existsSync(config_js_1.PROJECTS_DIR))
        return { removed: removed };
    for (var _i = 0, _a = node_fs_1.default.readdirSync(config_js_1.PROJECTS_DIR); _i < _a.length; _i++) {
        var projectId = _a[_i];
        removed += pruneProjectPrototypeSourceHistory(projectId);
    }
    return { removed: removed };
}
/** Keep per-project mutations atomic, but serve pending requests between projects. */
function prunePrototypeSourceHistoriesInBackground() {
    return __awaiter(this, void 0, void 0, function () {
        var projectIds, _a, removed, _i, projectIds_1, projectId;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _b.trys.push([0, 2, , 3]);
                    return [4 /*yield*/, node_fs_1.default.promises.readdir(config_js_1.PROJECTS_DIR)];
                case 1:
                    projectIds = _b.sent();
                    return [3 /*break*/, 3];
                case 2:
                    _a = _b.sent();
                    return [2 /*return*/, { removed: 0 }];
                case 3:
                    removed = 0;
                    _i = 0, projectIds_1 = projectIds;
                    _b.label = 4;
                case 4:
                    if (!(_i < projectIds_1.length)) return [3 /*break*/, 7];
                    projectId = projectIds_1[_i];
                    return [4 /*yield*/, new Promise(function (resolve) { return setImmediate(resolve); })];
                case 5:
                    _b.sent();
                    removed += pruneProjectPrototypeSourceHistory(projectId);
                    _b.label = 6;
                case 6:
                    _i++;
                    return [3 /*break*/, 4];
                case 7: return [2 /*return*/, { removed: removed }];
            }
        });
    });
}
function atomicWrite(target, content) {
    node_fs_1.default.mkdirSync(node_path_1.default.dirname(target), { recursive: true });
    var temporary = "".concat(target, ".tmp-").concat(process.pid, "-").concat(Date.now());
    node_fs_1.default.writeFileSync(temporary, content);
    node_fs_1.default.renameSync(temporary, target);
}
function sourcePaths(projectId) {
    var project = node_path_1.default.join(config_js_1.PROJECTS_DIR, projectId);
    var history = node_path_1.default.join(project, ".prototype-source");
    return {
        source: node_path_1.default.join(project, "prototype.html"),
        history: history,
        manifest: node_path_1.default.join(history, "manifest.json"),
    };
}
function commitPrototypeSourceFile(input) {
    // Preserve exactly what the save pipeline accepted, including its digest seal.
    var normalized = input.html;
    var paths = sourcePaths(input.projectId);
    var manifest = {
        format: 1,
        currentRevision: 0,
        currentDigest: "",
        versions: [],
    };
    try {
        manifest = JSON.parse(node_fs_1.default.readFileSync(paths.manifest, "utf8"));
    }
    catch (_a) {
        // 首次迁移：prototype.html 会在下面成为第一个受管版本。
    }
    var sourceDigest = (0, node_crypto_1.createHash)("sha256").update(normalized).digest("hex");
    if (manifest.currentDigest === sourceDigest &&
        manifest.currentRevision === input.revision) {
        atomicWrite(paths.source, normalized);
        return { html: normalized, version: null };
    }
    var createdAt = new Date().toISOString();
    var id = "r".concat(input.revision, "-").concat(createdAt.replace(/[^0-9]/g, "").slice(0, 17), "-").concat(sourceDigest.slice(0, 8));
    var filename = "".concat(id, ".html");
    var version = {
        id: id,
        revision: input.revision,
        digest: sourceDigest,
        parentDigest: manifest.currentDigest || null,
        createdAt: createdAt,
        actorId: input.actorId || null,
        reason: input.reason || "prototype-write",
        file: filename,
    };
    atomicWrite(node_path_1.default.join(paths.history, filename), normalized);
    atomicWrite(paths.source, normalized);
    var allVersions = __spreadArray(__spreadArray([], (manifest.versions || []), true), [version], false);
    var retainedVersions = selectRetainedSourceVersions(allVersions, paths.history);
    var retainedFiles = new Set(retainedVersions.map(function (item) { return item.file; }));
    for (var _i = 0, allVersions_1 = allVersions; _i < allVersions_1.length; _i++) {
        var stale = allVersions_1[_i];
        if (retainedFiles.has(stale.file))
            continue;
        try {
            node_fs_1.default.unlinkSync(node_path_1.default.join(paths.history, node_path_1.default.basename(stale.file)));
        }
        catch ( /* 已不存在时无需阻断正式原型保存 */_b) { /* 已不存在时无需阻断正式原型保存 */ }
    }
    manifest = {
        format: 1,
        currentRevision: input.revision,
        currentDigest: sourceDigest,
        versions: retainedVersions,
    };
    atomicWrite(paths.manifest, "".concat(JSON.stringify(manifest, null, 2), "\n"));
    return { html: normalized, version: version };
}
function listPrototypeSourceVersions(projectId) {
    try {
        var manifest = JSON.parse(node_fs_1.default.readFileSync(sourcePaths(projectId).manifest, "utf8"));
        return __spreadArray([], (manifest.versions || []), true).reverse();
    }
    catch (_a) {
        return [];
    }
}
/**
 * 读取受 manifest 管理的当前源码。只有 revision 与 digest 同时吻合才采用；
 * 临时文件、人工写坏或未完成的覆盖不会进入正式预览。
 */
function readCanonicalPrototypeSource(projectId, expectedRevision) {
    var paths = sourcePaths(projectId);
    try {
        var manifest = JSON.parse(node_fs_1.default.readFileSync(paths.manifest, "utf8"));
        if (manifest.currentRevision !== expectedRevision || !manifest.currentDigest) {
            return null;
        }
        var html = node_fs_1.default.readFileSync(paths.source, "utf8");
        var actual = (0, node_crypto_1.createHash)("sha256").update(html).digest("hex");
        return actual === manifest.currentDigest ? html : null;
    }
    catch (_a) {
        return null;
    }
}
function readPrototypeSourceVersion(projectId, versionId) {
    var paths = sourcePaths(projectId);
    var version = listPrototypeSourceVersions(projectId).find(function (item) { return item.id === versionId; });
    if (!version || node_path_1.default.basename(version.file) !== version.file)
        return null;
    try {
        return node_fs_1.default.readFileSync(node_path_1.default.join(paths.history, version.file), "utf8");
    }
    catch (_a) {
        return null;
    }
}

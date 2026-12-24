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
exports.validateMobilePrototypeAcceptance = validateMobilePrototypeAcceptance;
exports.mobilePrototypeRepairInstruction = mobilePrototypeRepairInstruction;
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
var attr = function (n, key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ""; };
var has = function (n, key) { var _a; return (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return a.name === key; }); };
var classes = function (n) { return attr(n, "class").split(/\s+/); };
var screen = function (n) { return classes(n).includes("screen"); };
var overlay = function (n) { return classes(n).some(function (c) { return ["modal", "drawer"].includes(c); }) || attr(n, "role") === "dialog"; };
var identity = function (n) { return "".concat(attr(n, "class"), " ").concat(attr(n, "id"), " ").concat(attr(n, "data-pm-mobile-role")); };
var text = function (n) { return ["script", "style", "template"].includes(n.tagName || "") ? "" : (n.value || "") + (n.childNodes || []).map(text).join(""); };
function descendants(n) {
    return (n.childNodes || []).flatMap(function (c) { return screen(c) || overlay(c) || ["script", "style", "template"].includes(c.tagName || "") ? [] : __spreadArray([c], descendants(c), true); });
}
function all(n) { return __spreadArray([n], (n.childNodes || []).flatMap(all), true); }
var isBack = function (n) { return /(?:^|[\s_-])back(?:$|[\s_-])/.test(identity(n)) && !/back-slot/.test(identity(n)) || /^(返回|后退|back)$/i.test(attr(n, "aria-label")) || /^(返回|后退|[‹←❮])$/.test(text(n).trim()); };
// Conservative static CSS evidence, not a browser/computed-style substitute.
// Match compound selectors and descendant/child combinators against actual DOM;
// unrelated screen rules and CSS declarations/comments cannot count as coverage.
function compound(n, s) {
    var rest = s.replace(/\[([\w-]+)(?:\s*=\s*["']?([^\]"']+)["']?)?\]/g, function (_, key, value) {
        if (!has(n, key) || value !== undefined && attr(n, key) !== value.trim())
            return "!";
        return "";
    });
    rest = rest.replace(/([.#])([\w-]+)/g, function (_, kind, name) { return (kind === "." ? classes(n).includes(name) : attr(n, "id") === name) ? "" : "!"; });
    return rest === "" || rest === "*" || rest.toLowerCase() === n.tagName;
}
function matches(n, selector) {
    if (/[:+~|\\]/.test(selector))
        return false;
    var tokens = selector.trim().replace(/\s*>\s*/g, " > ").split(/\s+(?![^\[]*\])/);
    var visit = function (node, i) {
        if (!node || !compound(node, tokens[i]))
            return false;
        if (i === 0)
            return true;
        if (tokens[i - 1] === ">")
            return visit(node.parentNode, i - 2);
        for (var p = node.parentNode; p; p = p.parentNode)
            if (visit(p, i - 1))
                return true;
        return false;
    };
    return visit(n, tokens.length - 1);
}
// Evaluate simple mobile media queries at the studio's 375px portrait viewport.
// Unknown conditional groups are omitted rather than treated as unconditional CSS.
function mobileCss(css) {
    var out = "", cursor = 0;
    var blocks = /@(media|supports|keyframes|font-face|container|layer)[^{]*\{/g;
    var match;
    while ((match = blocks.exec(css))) {
        out += css.slice(cursor, match.index);
        var depth = 1, end = blocks.lastIndex;
        while (end < css.length && depth) {
            if (css[end] === "{")
                depth++;
            if (css[end] === "}")
                depth--;
            end++;
        }
        var condition = match[0].slice(6, -1).trim();
        var applicable = match[1] === "layer" || match[1] === "media" && condition.split(",").some(function (query) {
            if (/print|not|prefers-|resolution/.test(query))
                return false;
            if (/landscape/.test(query))
                return false;
            var sizes = __spreadArray([], query.matchAll(/(min|max)-width\s*:\s*([\d.]+)px/g), true);
            if (sizes.some(function (m) { return m[1] === "min" ? 375 < Number(m[2]) : 375 > Number(m[2]); }))
                return false;
            return !query.replace(/\((?:min|max)-width\s*:\s*[\d.]+px\)|\(orientation\s*:\s*portrait\)|\b(?:screen|all|only|and)\b/g, "").trim();
        });
        if (applicable)
            out += mobileCss(css.slice(blocks.lastIndex, end - 1));
        cursor = end;
        blocks.lastIndex = end;
    }
    return out + css.slice(cursor);
}
function rules(html) {
    var css = __spreadArray([], html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), true).map(function (m) { return m[1]; }).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
    return __spreadArray([], mobileCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g), true).flatMap(function (m) { return m[1].trim().startsWith("@") ? [] : m[1].split(",").map(function (selector) { return ({
        selector: selector.trim(), body: m[2],
        weight: (selector.match(/#[\w-]+/g) || []).length * 100 + (selector.match(/\.[\w-]+|\[[^\]]+\]/g) || []).length * 10 + (selector.match(/(?:^|[\s>])[a-z][\w-]*/g) || []).length,
    }); }); });
}
function style(n, css, pseudo) {
    var _a;
    if (pseudo === void 0) { pseudo = ""; }
    var values = new Map();
    var apply = function (body, weight) {
        var _a, _b;
        for (var _i = 0, _c = body.split(";"); _i < _c.length; _i++) {
            var declaration = _c[_i];
            var colon = declaration.indexOf(":");
            if (colon < 0)
                continue;
            var name_1 = declaration.slice(0, colon).trim().toLowerCase();
            var value = declaration.slice(colon + 1).trim();
            var rank = weight + (/!important/i.test(value) ? 10000 : 0);
            if (((_b = (_a = values.get(name_1)) === null || _a === void 0 ? void 0 : _a.weight) !== null && _b !== void 0 ? _b : -1) <= rank)
                values.set(name_1, { value: value.replace(/\s*!important/i, "").trim(), weight: rank });
        }
    };
    for (var _i = 0, css_1 = css; _i < css_1.length; _i++) {
        var rule = css_1[_i];
        var suffix = ((_a = rule.selector.match(/::?(before|after)$/)) === null || _a === void 0 ? void 0 : _a[0]) || "";
        if ((pseudo ? suffix.replace(/^:+/, "") === pseudo : !suffix) && matches(n, suffix ? rule.selector.slice(0, -suffix.length) : rule.selector))
            apply(rule.body, rule.weight);
    }
    if (!pseudo)
        apply(attr(n, "style"), 1000);
    return new Map(__spreadArray([], values, true).map(function (_a) {
        var key = _a[0], item = _a[1];
        return [key, item.value];
    }));
}
function hidden(n, root, css) {
    for (var p = n; p; p = p.parentNode) {
        var s = style(p, css);
        // Inactive screens are deliberately hidden until selected in preview.
        if (p !== root && (has(p, "hidden") || s.get("display") === "none" || /^(hidden|collapse)$/.test(s.get("visibility") || "") || s.get("opacity") === "0"))
            return true;
        if (p === root)
            break;
    }
    return false;
}
function graphic(n, root, css) {
    return __spreadArray([n], descendants(n), true).some(function (el) {
        var _a;
        if (hidden(el, root, css))
            return false;
        if (el.tagName === "svg" && descendants(el).some(function (c) { return ["path", "polyline", "line", "use"].includes(c.tagName || ""); }))
            return true;
        if (el.tagName === "img" && attr(el, "src"))
            return true;
        if ((_a = el.value) === null || _a === void 0 ? void 0 : _a.trim())
            return true;
        return [style(el, css), style(el, css, "before"), style(el, css, "after")].some(function (s) {
            var content = s.get("content");
            return Boolean(content && !/^(none|normal|["']{2})$/.test(content)) ||
                Boolean((s.get("border-left") || s.get("border-right")) && (s.get("border-bottom") || s.get("border-top"))) ||
                Boolean(s.get("background-image") || s.get("mask-image"));
        });
    });
}
/** Run on the FINAL merged candidate, regardless of screenshot presence or delivery protocol. */
function validateMobilePrototypeAcceptance(html, options) {
    var _a, _b;
    if (options === void 0) { options = {}; }
    var document = (0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html);
    var css = rules(html);
    var previous = all((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(options.beforeHtml || "")).filter(screen);
    var failures = [];
    var _loop_1 = function (root) {
        var id = attr(root, "id"), scope = attr(root, "data-scope");
        if (((_a = options.allowedSurfaceIds) === null || _a === void 0 ? void 0 : _a.length) ? !options.allowedSurfaceIds.includes(id) : ((_b = options.allowedScopes) === null || _b === void 0 ? void 0 : _b.length) && !options.allowedScopes.includes(scope))
            return "continue";
        if (has(root, "data-pm-embedded") || attr(root, "data-pm-navigation") === "none")
            return "continue";
        var rootStyle = style(root, css);
        for (var _d = 0, _e = [["width", 375], ["max-width", 375], ["height", 812], ["max-height", 812]]; _d < _e.length; _d++) {
            var _f = _e[_d], property = _f[0], viewport = _f[1];
            var value = rootStyle.get(property) || "";
            if (/^\d+(?:\.\d+)?px$/.test(value) && Number.parseFloat(value) !== viewport)
                failures.push("\u79FB\u52A8\u7AEF\u300C".concat(scope || id, "\u300D\u6839\u9875\u9762 ").concat(property, ":").concat(value, " \u4E0E ").concat(viewport, "px \u9884\u89C8\u89C6\u53E3\u4E0D\u5339\u914D\uFF1B\u6839\u9875\u9762\u5BBD\u5EA6\u4F7F\u7528100%\uFF0C\u9AD8\u5EA6\u4F7F\u7528100dvh/100vh\uFF0C\u6B63\u6587\u72EC\u7ACB\u6EDA\u52A8\uFF0C\u4E0D\u8981\u5728\u624B\u673A\u6846\u5185\u518D\u56FA\u5B9A\u4E00\u5C42\u624B\u673A\u753B\u5E03"));
        }
        var nodes = descendants(root);
        var nav = nodes.find(function (n) { return n.tagName === "header" || /(?:^|[\s_-])(?:topbar|navbar|top-nav|app-bar|mobile-nav)(?:$|[\s_-])/.test(identity(n)) || attr(n, "data-pm-mobile-role") === "navigation"; });
        var label = "\u79FB\u52A8\u7AEF\u300C".concat(scope || id, "\u300D");
        if (!nav) {
            failures.push("".concat(label, "\u7F3A\u5C11\u9875\u5185\u9876\u90E8\u5BFC\u822A\u548C\u53EF\u89C1\u6807\u9898\uFF08\u6587\u6863 title \u4E0D\u7B97\u9875\u9762\u6807\u9898\uFF09"));
            return "continue";
        }
        var navNodes = descendants(nav);
        var title = navNodes.find(function (n) { return /^(h1|h2|h3)$/.test(n.tagName || "") || /(?:^|[\s_-])title(?:$|[\s_-])/.test(identity(n)); }) || navNodes.find(function (n) { return n.tagName && !isBack(n) && /[\p{L}\p{N}]/u.test(text(n)); });
        if (!title || !text(title).trim() || hidden(title, root, css))
            failures.push("".concat(label, "\u5BFC\u822A\u6807\u9898\u7F3A\u5931\u3001\u4E3A\u7A7A\u6216\u88AB\u9690\u85CF"));
        var navStyle = style(nav, css);
        var titleStyle = title ? style(title, css) : new Map();
        // A mobile header may stack a status bar and a separate title row. Only
        // ancestors of the actual title count; a flex sibling is not evidence.
        var titleContainers = [];
        for (var parent_1 = title === null || title === void 0 ? void 0 : title.parentNode; parent_1; parent_1 = parent_1.parentNode) {
            titleContainers.push(style(parent_1, css));
            if (parent_1 === nav)
                break;
        }
        var containers = titleContainers.length ? titleContainers : [navStyle];
        if (!containers.some(function (s) { return /^(flex|inline-flex|grid|inline-grid)$/.test(s.get("display") || "") || s.get("text-align") === "center"; }) && !/^(absolute|fixed)$/.test(titleStyle.get("position") || ""))
            failures.push("".concat(label, "\u5BFC\u822A\u7F3A\u5C11\u5339\u914D\u5F53\u524D DOM \u7684\u5E03\u5C40 CSS\uFF08").concat(attr(nav, "class") || nav.tagName, "\uFF09\uFF0C\u8BF7\u540C\u6B65 class \u4E0E\u6837\u5F0F\u5E76\u5C45\u4E2D\u6807\u9898"));
        if (title && !__spreadArray([titleStyle.get("text-align"), titleStyle.get("justify-self")], containers.flatMap(function (s) { return [s.get("text-align"), s.get("justify-content")]; }), true).includes("center") && !(titleStyle.get("left") === "50%" && /translate/.test(titleStyle.get("transform") || "")))
            failures.push("".concat(label, "\u5BFC\u822A\u6807\u9898\u7F3A\u5C11\u5C45\u4E2D\u6837\u5F0F\uFF0C\u8BF7\u4F7F\u7528\u5BF9\u79F0\u5BFC\u822A\u5217\u53CA text-align:center\uFF0C\u907F\u514D\u5DE6\u53F3\u6309\u94AE\u6324\u504F\u6807\u9898"));
        var backs = navNodes.filter(isBack);
        var old = previous.find(function (n) { return attr(n, "id") === id; });
        var requiresBack = Boolean(attr(root, "data-parent-screen")) || /详情|编辑|新建|新增/.test(scope) || /返回|后退|back button/i.test(options.userIntent || "") || Boolean(old && descendants(old).some(isBack));
        if (requiresBack && !backs.length)
            failures.push("".concat(label, "\u7F3A\u5C11\u8FD4\u56DE\u6309\u94AE\uFF1B\u4FDD\u7559\u6216\u8FDE\u63A5\u771F\u5B9E\u7684\u4E0A\u7EA7\u9875\u9762"));
        for (var _g = 0, _h = backs.filter(function (n) { return !n.parentNode || !backs.includes(n.parentNode); }); _g < _h.length; _g++) {
            var back = _h[_g];
            if (!graphic(back, root, css))
                failures.push("".concat(label, "\u8FD4\u56DE\u6309\u94AE\u6CA1\u6709\u53EF\u89C1\u7BAD\u5934/\u6587\u5B57\uFF08").concat(attr(back, "class") || back.tagName, "\uFF09\uFF1B\u7A7A span \u6216 aria-label \u4E0D\u80FD\u663E\u793A\u7BAD\u5934\uFF0C\u8BF7\u4F7F\u7528 SVG\u3001\u6587\u5B57\u6216\u6709\u6548 CSS"));
            if (hidden(back, root, css))
                failures.push("".concat(label, "\u8FD4\u56DE\u6309\u94AE\u88AB\u9690\u85CF"));
        }
        if (hidden(nav, root, css))
            failures.push("".concat(label, "\u9876\u90E8\u5BFC\u822A\u88AB\u9690\u85CF"));
    };
    for (var _i = 0, _c = all(document).filter(function (n) { return screen(n) && attr(n, "data-pm-platform") === "mobile"; }); _i < _c.length; _i++) {
        var root = _c[_i];
        _loop_1(root);
    }
    return failures.length ? "\u3010\u79FB\u52A8\u7AEF\u9A8C\u6536\u5931\u8D25\u3011".concat(failures.slice(0, 6).join("；"), "\u3002\u53EA\u4FEE\u590D\u6388\u6743\u9875\u9762\uFF0C\u518D\u63D0\u4EA4\u5B8C\u6574\u5019\u9009\u7A3F\u9A8C\u6536\u3002") : null;
}
/** Shared by file/artifact/operation retries; do not invent a host or change other screens. */
function mobilePrototypeRepairInstruction(reason) {
    if (!reason.includes("【移动端验收失败】"))
        return "";
    return "\n【移动端定向自动修复】读取当前候选稿和正式源码，逐项修复上述导航缺陷。标题必须在页内可见并居中；返回控件必须有真实可见的 SVG/文字/CSS 箭头和足够触控区域，沿用实际上级页面及返回交互，不得编造目标或仅补 aria-label。修改 class 时同步对应 CSS，不能只沿用旧类样式。文件/HTML 模式将新增样式限定在授权 screen；结构化节点操作用 set_style 和 SVG/文字节点，禁止越权修改公共样式。根页面和手机壳宽度使用100%、高度跟随视口，清除旧的固定 width/max-width/height/max-height 及居中外边距，正文独立滚动。首页不强加返回键或底部导航。完成后重新提交验收；未通过不得宣称已修复或保存。";
}

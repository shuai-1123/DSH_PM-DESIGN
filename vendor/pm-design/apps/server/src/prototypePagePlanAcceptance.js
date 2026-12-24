"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateConfirmedPrototypePages = validateConfirmedPrototypePages;
var parse5_1 = require("parse5");
var prototypePagePlan_js_1 = require("../../shared/prototypePagePlan.js");
/** Additional assertions inside common source acceptance; no separate save path. */
function validateConfirmedPrototypePages(html, raw, options) {
    var plan = (0, prototypePagePlan_js_1.validatePrototypePagePlan)(raw), doc = (0, parse5_1.parse)(html), nodes = [];
    var attr = function (n, k) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ""; };
    var classes = function (n) { return attr(n, "class").split(/\s+/); };
    var walk = function (n) { if (n.tagName)
        nodes.push(n); for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var c = _a[_i];
        walk(c);
    } };
    walk(doc);
    var errors = [];
    var _loop_1 = function (page) {
        var matches = nodes.filter(function (n) { return attr(n, "id") === page.id; });
        if (matches.length !== 1) {
            errors.push(page.title + "：" + (matches.length ? "页面 ID 重复" : "缺少页面") + "（" + page.id + "）");
            return "continue";
        }
        var node = matches[0];
        var expectedPlatform = page.platform || plan.platform || "web";
        var actualPlatform = attr(node, "data-pm-platform");
        if (actualPlatform && actualPlatform !== expectedPlatform || expectedPlatform === "mobile" && actualPlatform !== "mobile")
            errors.push(page.title + "：页面端口与确认清单不一致");
        if (options === null || options === void 0 ? void 0 : options.scopeOnly)
            return "continue";
        if (!classes(node).includes("screen") || classes(node).some(function (c) { return c === "modal" || c === "drawer"; })) {
            errors.push(page.title + "：必须是独立主页面，不能用弹窗或菜单代替");
            return "continue";
        }
        var parent_1 = node.parentNode;
        while (parent_1) {
            if (classes(parent_1).some(function (c) { return ["screen", "modal", "drawer"].includes(c); })) {
                errors.push(page.title + "：主页面不能嵌套");
                break;
            }
            parent_1 = parent_1.parentNode;
        }
        if (attr(node, "data-scope") !== page.title)
            errors.push(page.title + "：data-scope 与确认名称不一致");
        var business = [];
        var visit = function (n) {
            if (n !== node && (["script", "style", "nav", "aside", "header", "template"].includes(n.tagName) || classes(n).some(function (c) { return ["screen", "modal", "drawer"].includes(c); })))
                return;
            if (n !== node)
                business.push(n);
            for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
                var c = _a[_i];
                visit(c);
            }
        };
        visit(node);
        var text = business.filter(function (n) { return n.nodeName === "#text"; }).map(function (n) { return n.value; }).join("").replace(/\s/g, "");
        var controls = business.some(function (n) { return ["input", "select", "textarea", "table", "form", "article", "dl", "ul", "ol", "canvas", "svg"].includes(n.tagName); });
        if (!controls && text.replaceAll(page.title, "").length < 20)
            errors.push(page.title + "：缺少实际业务内容");
    };
    for (var _i = 0, _a = plan.pages; _i < _a.length; _i++) {
        var page = _a[_i];
        _loop_1(page);
    }
    if (errors.length)
        throw new Error("已确认页面清单验收失败：" + errors.join("；") + "。保留已完成页面，在候选中修复后重新走通用验收");
}

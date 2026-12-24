"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureRequestedDialogTrigger = ensureRequestedDialogTrigger;
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
var attr = function (n, k) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value) || ""; };
var text = function (n) { return n.tagName === 'script' || n.tagName === 'style' ? '' : n.value || (n.childNodes || []).map(text).join(''); };
var escape = function (s) { return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
/** Repair only an explicit quoted click label and one bound dialog/host pair.
 * No title guessing, no unrelated screen edits, no overwriting existing logic. */
function ensureRequestedDialogTrigger(html, intent, allowedSurfaceIds, allowedScopes) {
    var _a;
    var match = intent.match(/点击\s*[【「“"]([^】」”"\n]{1,80})[】」”"][^\n。]{0,40}(?:弹窗|弹出|对话框)/u);
    if (!match)
        return { html: html, changed: false };
    var nodes = [];
    var walk = function (n) { nodes.push(n); for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
        var c = _a[_i];
        walk(c);
    } };
    walk((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(html, { sourceCodeLocationInfo: true }));
    var overlays = nodes.filter(function (n) { return /\b(modal|drawer)\b/.test(attr(n, 'class')) && attr(n, 'id') && allowedScopes.includes(attr(n, 'data-scope')); });
    var selected = overlays.filter(function (n) { return allowedSurfaceIds.includes(attr(n, 'id')); });
    var candidates = selected.length ? selected : overlays.filter(function (n) { return allowedSurfaceIds.includes(attr(n, 'data-parent-screen')); });
    if (candidates.length !== 1)
        throw new Error('点击弹窗验收失败：无法唯一确定目标弹窗，请明确弹窗范围');
    var dialog = candidates[0], id = attr(dialog, 'id'), hostId = attr(dialog, 'data-parent-screen');
    var host = nodes.find(function (n) { return attr(n, 'id') === hostId && /\bscreen\b/.test(attr(n, 'class')); });
    if (!host)
        throw new Error('点击弹窗验收失败：目标弹窗缺少有效宿主页面');
    var label = match[1].replace(/\s+/g, '');
    var isTrigger = function (n) { return /^(button|a|div|span|label)$/.test(n.tagName || '') && text(n).replace(/\s+/g, '') === label; };
    var triggers = nodes.filter(function (n) {
        var _a;
        if (!isTrigger(n) || ((_a = n.childNodes) === null || _a === void 0 ? void 0 : _a.some(function (c) { return c.tagName && isTrigger(c); })))
            return false;
        var p = n;
        while (p && p !== host) {
            if (p === dialog)
                return false;
            p = p.parentNode;
        }
        return p === host;
    });
    if (triggers.length !== 1)
        throw new Error("\u70B9\u51FB\u5F39\u7A97\u9A8C\u6536\u5931\u8D25\uFF1A\u5BBF\u4E3B\u9875\u9762\u4E2D\u201C".concat(match[1], "\u201D\u5165\u53E3\u4E0D\u5B58\u5728\u6216\u4E0D\u552F\u4E00"));
    var trigger = triggers[0];
    var click = attr(trigger, 'onclick');
    if (click) {
        if (click.includes(JSON.stringify(id)) || click.includes("'" + id + "'"))
            return { html: html, changed: false };
        throw new Error("\u70B9\u51FB\u5F39\u7A97\u9A8C\u6536\u5931\u8D25\uFF1A\u201C".concat(match[1], "\u201D\u5DF2\u6709\u5176\u5B83\u70B9\u51FB\u903B\u8F91\uFF0C\u9700\u660E\u786E\u8FDE\u63A5\u76EE\u6807"));
    }
    var location = trigger.sourceCodeLocation;
    if (!(location === null || location === void 0 ? void 0 : location.startTag))
        throw new Error('点击弹窗验收失败：入口源码不完整');
    var overlayId = id + 'Overlay';
    var overlay = nodes.find(function (n) { return attr(n, 'id') === overlayId; });
    var handler = "var m=document.getElementById(".concat(JSON.stringify(id), ");if(m){m.classList.add('show');}") +
        (overlay ? "var o=document.getElementById(".concat(JSON.stringify(overlayId), ");if(o){o.classList.add('show');}") : '');
    var additions = " onclick=\"".concat(escape(handler), "\"");
    if (!['button', 'a'].includes(trigger.tagName || '')) {
        if (!attr(trigger, 'role'))
            additions += ' role="button"';
        if (!((_a = trigger.attrs) === null || _a === void 0 ? void 0 : _a.some(function (a) { return a.name === 'tabindex'; })))
            additions += ' tabindex="0"';
        if (!attr(trigger, 'onkeydown'))
            additions += ' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click();}"';
    }
    var end = location.startTag.endOffset - 1;
    return { html: html.slice(0, end) + additions + html.slice(end), changed: true };
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.repairNonappealMessage = repairNonappealMessage;
var prototypePatch_js_1 = require("./prototypePatch.js");
/** Targeted migration for the legacy nonappeal detail prototype. Do not apply to
 * other prototypes or replace a user's newer interaction implementation. */
function repairNonappealMessage(html) {
    var stale = "document.getElementById('nonappealMsgContent').textContent=msg;";
    if (!html.includes(stale))
        return html;
    if (!html.includes('data-pm-node-id="pm-nonappeal-avatar"') || !html.includes('data-pm-node-id="pm-nonappeal-chat-time"')) {
        throw new Error("目标弹窗结构已变化，不能自动修复");
    }
    var marker = html.indexOf('data-pm-node-id="pm-nonappeal-mail-card"');
    var start = html.lastIndexOf('<div', marker);
    var card = start >= 0 ? (0, prototypePatch_js_1.extractBalancedElement)(html, start) : null;
    if (!card || marker < 0)
        throw new Error("消息卡片不存在");
    var open = card.slice(0, card.indexOf('>') + 1);
    var replacement = "".concat(open, "<div id=\"nonappealMessageText\" style=\"white-space:pre-wrap;line-height:1.7;overflow-wrap:anywhere;\">\u8BF7\u9009\u62E9\u6D88\u606F\u67E5\u770B\u5185\u5BB9</div></div>");
    var next = html.slice(0, start) + replacement + html.slice(start + card.length);
    next = next.replace('data-pm-node-id="pm-nonappeal-chat-time"', 'id="nonappealMessageTime" data-pm-node-id="pm-nonappeal-chat-time"');
    next = next.replace(stale, "document.getElementById('nonappealMessageText').textContent=msg;document.getElementById('nonappealMessageTime').textContent='发送时间：'+(tds[2]?tds[2].innerText.trim():'—');");
    return next;
}

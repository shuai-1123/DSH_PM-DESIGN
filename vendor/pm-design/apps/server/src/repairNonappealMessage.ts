import { extractBalancedElement } from "./prototypePatch.js";

/** Targeted migration for the legacy nonappeal detail prototype. Do not apply to
 * other prototypes or replace a user's newer interaction implementation. */
export function repairNonappealMessage(html: string): string {
  const stale = "document.getElementById('nonappealMsgContent').textContent=msg;";
  if (!html.includes(stale)) return html;
  if (!html.includes('data-pm-node-id="pm-nonappeal-avatar"') || !html.includes('data-pm-node-id="pm-nonappeal-chat-time"')) {
    throw new Error("目标弹窗结构已变化，不能自动修复");
  }
  const marker = html.indexOf('data-pm-node-id="pm-nonappeal-mail-card"');
  const start = html.lastIndexOf('<div', marker);
  const card = start >= 0 ? extractBalancedElement(html, start) : null;
  if (!card || marker < 0) throw new Error("消息卡片不存在");
  const open = card.slice(0, card.indexOf('>') + 1);
  const replacement = `${open}<div id="nonappealMessageText" style="white-space:pre-wrap;line-height:1.7;overflow-wrap:anywhere;">请选择消息查看内容</div></div>`;
  let next = html.slice(0, start) + replacement + html.slice(start + card.length);
  next = next.replace('data-pm-node-id="pm-nonappeal-chat-time"', 'id="nonappealMessageTime" data-pm-node-id="pm-nonappeal-chat-time"');
  next = next.replace(stale, "document.getElementById('nonappealMessageText').textContent=msg;document.getElementById('nonappealMessageTime').textContent='发送时间：'+(tds[2]?tds[2].innerText.trim():'—');");
  return next;
}

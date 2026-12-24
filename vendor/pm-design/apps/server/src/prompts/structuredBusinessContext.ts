type Message = { role: string; content: string };
const protocol = /^\s*\[(?:form answers|next|patch|change)\s*[—–\-−]/i;
const discovery = /^\s*\[form answers\s*[—–\-−]\s*discovery\]/i;
const clarify = /^\s*\[form answers\s*[—–\-−]\s*req_clarify\]/i;
const marker = "【本轮业务上下文，不受最近对话截断影响】";

/** A new discovery starts a new business flow, including its preceding user brief. */
export function currentBusinessFlow(history: Message[], currentMessage = ""): Message[] {
  let boundary = discovery.test(currentMessage) ? history.length : -1;
  if (boundary < 0) {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === "user" && discovery.test(history[i].content)) { boundary = i; break; }
    }
  }
  if (boundary < 0) return history;
  let start = boundary;
  for (let i = boundary - 1; i >= 0; i--) {
    if (history[i].role !== "user") continue;
    if (protocol.test(history[i].content)) break;
    start = i;
  }
  return history.slice(start);
}

export function currentBusinessBrief(history: Message[], currentMessage = ""): string {
  return currentBusinessFlow(history, currentMessage)
    .filter(item => item.role === "user" && item.content.trim() && !protocol.test(item.content))
    .map(item => item.content.replace(/<!--pm-execution:[^\r\n]*?-->/g, "").trim()).join("\n\n");
}

/** Protect user facts for discovery/clarification/requirements; document and scoped-edit
 * stages have their own canonical documents/intent, and must not inherit old tasks. */
export function withStructuredBusinessContext(message: string, history: Message[], originalMessage = message): string {
  if (message.includes(marker)) return message;
  if (!discovery.test(originalMessage) && !clarify.test(originalMessage) &&
      !/^\s*\[next\s*[—–\-−]\s*generate_requirements\]/i.test(originalMessage)) return message;
  const flow = currentBusinessFlow(history, originalMessage);
  const brief = currentBusinessBrief(history, originalMessage);
  const answers = flow.filter(item => item.role === "user" && clarify.test(item.content)).map(item => item.content.trim());
  if (!brief && !answers.length) return message;
  return message + "\n\n" + marker + "\n【用户原始业务需求与补充】\n" + (brief || "未找到原始需求，禁止从样式示例推断业务。") +
    (answers.length ? "\n【本轮已提交的澄清答案；跳过项不视为确认，冲突以较新回答为准】\n" + answers.join("\n\n") : "") +
    "\n仅处理本轮用户业务，当前提交的回答优先。样式模板中的菜单、页签、字段及示例数据只说明视觉风格，不是业务需求；禁止用样式预览代替业务原型。";
}

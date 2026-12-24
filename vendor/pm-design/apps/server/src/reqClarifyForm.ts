import { currentBusinessFlow } from "./prompts/structuredBusinessContext.js";
/** 需求访谈答案与最终需求分析文档之间的确定性协议处理。 */
import { isClarifyPipeline } from "./chatTurnPolicy.js";

export function isClarifiedRequirementsContext(history: Array<{ role: string; content: string }>, message = ""): boolean {
  const turns = [...history, { role: "user", content: message }];
  const discovery = turns.filter(item => item.role === "user" && /^\s*\[form answers\s*[—–-]\s*discovery\]/.test(item.content)).at(-1);
  if (discovery) return isClarifyPipeline(discovery.content);
  return turns.some(item => item.role === "user" && isReqClarifyFormAnswers(item.content));
}

/** 已澄清模式不保留补充问题章节，同时保留后续同级章节及代码块。 */
export function stripPendingRequirementsQuestions(markdown: string): string {
  let skippedLevel = 0;
  let fence = "";
  const kept: string[] = [];
  for (const line of markdown.split("\n")) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = "";
      if (!skippedLevel) kept.push(line);
      continue;
    }
    const heading = !fence && line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      if (skippedLevel && heading[1].length <= skippedLevel) skippedLevel = 0;
      const title = heading[2].replace(/[*#]/g, "").replace(/^(?:[一二三四五六七八九十]+|\d+)[、.．)）]\s*/, "").trim();
      if (/^(?:待补充问题|待确认问题|待澄清问题)(?:\s*[（(].*[）)])?$/.test(title)) skippedLevel = heading[1].length;
    }
    if (!skippedLevel) kept.push(line);
  }
  return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export type ReqClarifyAnswerRow = { question: string; answer: string };

export function isReqClarifyFormAnswers(message: string): boolean {
  return String(message || "")
    .trim()
    .startsWith("[form answers — req_clarify]");
}

/** 汇总历史和当前轮的全部访谈答案，供多轮判断及最终文档使用。 */
export function collectReqClarifyAnswerMessages(
  history: Array<{ role: string; content: string }>,
  currentMessage = "",
): string {
  return [
    ...currentBusinessFlow(history, currentMessage)
      .filter(
        (item) =>
          item.role === "user" && isReqClarifyFormAnswers(item.content),
      )
      .map((item) => item.content.trim()),
    ...(isReqClarifyFormAnswers(currentMessage)
      ? [String(currentMessage).trim()]
      : []),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** 从前端统一的表单答案消息中提取 AI 动态生成的问题和用户回复。 */
export function parseReqClarifyAnswerRows(
  message: string,
): ReqClarifyAnswerRow[] {
  const source = String(message || "").trim();
  if (!isReqClarifyFormAnswers(source)) return [];
  const rows: ReqClarifyAnswerRow[] = [];
  let active: ReqClarifyAnswerRow | null = null;
  for (const rawLine of source.split(/\r?\n/).slice(1)) {
    if (/^\s*\[form answers — req_clarify\]\s*$/.test(rawLine)) {
      active = null;
      continue;
    }
    const match = rawLine.match(/^\s*-\s+(.+?):\s*(.*)$/);
    if (match) {
      const question = match[1].trim();
      const answer = match[2]
        .replace(/\s*\[value:\s*[^\]]+\]\s*$/i, "")
        .trim();
      active =
        question && answer && answer !== "(skipped)"
          ? { question, answer }
          : null;
      if (active) rows.push(active);
      continue;
    }
    if (active && rawLine.trim()) {
      active.answer = `${active.answer}\n${rawLine.trim()}`;
    }
  }
  return rows;
}

function escapeMarkdownCell(value: string): string {
  return String(value || "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, "<br>")
    .trim();
}

/** AI 问题清单使用独立页签展示，需求分析正文中不再保留该章节。 */
export function stripAiQuestionChecklist(markdown: string): string {
  return String(markdown || "")
    .replace(
      /(?:^|\n+)##\s*AI\s*问题清单\s*\n[\s\S]*?(?=\n+##\s+|$)/gi,
      "\n",
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 把动态访谈记录固定放到需求分析文档末尾，避免依赖模型是否正确输出。 */
export function appendAiQuestionChecklist(
  requirementsMarkdown: string,
  answerMessage: string,
): string {
  const rows = parseReqClarifyAnswerRows(answerMessage);
  if (!rows.length) return String(requirementsMarkdown || "").trim();
  const withoutPrevious = stripAiQuestionChecklist(requirementsMarkdown);
  const table = [
    "## AI 问题清单",
    "",
    "| 问题 | 回复内容 |",
    "| --- | --- |",
    ...rows.map(
      ({ question, answer }) =>
        `| ${escapeMarkdownCell(question)} | ${escapeMarkdownCell(answer)} |`,
    ),
  ].join("\n");
  return `${withoutPrevious}\n\n${table}`.trim();
}

/** 需求分析生成完成后，剥掉模型误带的第二份访谈表单。 */
export function stripReqClarifyFormFromAssistantText(
  assistantText: string,
): string {
  return String(assistantText || "")
    .replace(
      /\n*<question-form[^>]*\bid\s*=\s*["']req_clarify["'][^>]*>[\s\S]*?<\/question-form>\s*/gi,
      "\n",
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

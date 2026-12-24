import {classificationTimeoutMs} from './agents/classificationTimeout.js';
/**
 * 对话意图由 AI 判断；显式 UI 命令直接执行；分类失败转入对话澄清，不猜测修改需求。
 */

import { runGeneration } from "./agents/runner.js";
import {
  isCommandUserMessage,
  type ChatIntent,
} from "./chatTurnPolicy.js";
import { type AgentId } from "./agents/settings.js";

export function buildChatIntentClassifyPrompt(input: {
  message: string;
  hasRequirements: boolean;
  hasPrd: boolean;
  hasPrototype: boolean;
  scopeTitles: string[];
}): string {
  const scopes = (input.scopeTitles || [])
    .map((t) => String(t || "").trim())
    .filter(Boolean)
    .slice(0, 40);
  return [
    "你是产品设计对话的意图分类器。只判断用户这一句要走哪条路径。",
    "禁止解释、禁止提问、禁止输出表单或 HTML。只输出一行 JSON。",
    "",
    "可选 intent：",
    '- "new_work"：要新做 / 新输出需求分析、PRD 或原型页面（如「输出委托申请单页面」「直接设计页面」「做一个XX系统」「只要画原型」）。即使话说得短，只要是在要页面/产品稿，也算 new_work。',
    '- "modify"：要改已有产品（改字段、样式、布局、加减功能、纠正已生成内容）。通常项目里已有页面或文档。',
    '- "other"：闲聊寒暄、纯问答解释、与做稿无关（如「在吗」「PRD 里验收写了什么」）。',
    "",
    "规则：",
    "- 项目几乎空白，用户要页面/原型/PRD/需求分析 → new_work。",
    "- 项目已有影响范围或原型，用户要改现有内容 → modify。",
    "- 用户说「新的页面原型 / 再做一个XX页」且项目已有产物 → 优先 modify（在现有需求上加页/改页）；若明确「从零 / 全新需求」→ new_work。",
    "- 拿不准且像要做稿 → new_work；拿不准且像闲聊 → other。",
    "",
    "【项目情况】",
    `- 需求分析：${input.hasRequirements ? "有" : "无"}`,
    `- PRD：${input.hasPrd ? "有" : "无"}`,
    `- 原型：${input.hasPrototype ? "有" : "无"}`,
    `- 影响范围数量：${scopes.length}`,
    scopes.length
      ? `- 影响范围名称：${scopes.join("、")}`
      : "- 影响范围名称：（无）",
    "",
    "【用户原话】",
    String(input.message || "").trim(),
    "",
    '只输出：{"intent":"new_work"} 或 {"intent":"modify"} 或 {"intent":"other"}',
  ].join("\n");
}

/** 从模型回复中抽出 intent */
export function parseChatIntentFromAiText(raw: string): ChatIntent | null {
  const text = String(raw || "")
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .trim();
  if (!text) return null;

  const jsonMatch = text.match(
    /\{\s*["']?intent["']?\s*:\s*["'](new_work|modify|other)["']\s*\}/i,
  );
  if (jsonMatch?.[1]) {
    return jsonMatch[1].toLowerCase() as ChatIntent;
  }

  const lineMatch = text.match(
    /(?:^|\n)\s*(?:intent\s*[:=]\s*)["']?(new_work|modify|other)["']?\s*(?:\n|$)/i,
  );
  if (lineMatch?.[1]) {
    return lineMatch[1].toLowerCase() as ChatIntent;
  }

  // 整段几乎只有一个词
  const only = text.replace(/["'\s]/g, "");
  if (only === "new_work" || only === "modify" || only === "other") {
    return only;
  }
  return null;
}

function substantiveDoc(
  kind: "requirements" | "prd" | "prototype",
  raw: string | null | undefined,
): boolean {
  const t = String(raw || "").trim();
  if (!t) return false;
  if (kind === "prototype") {
    return (
      (/<(?:html|section|div|body)\b/i.test(t) && t.length > 80) || t.length > 200
    );
  }
  return t.length > 40;
}

/** Classify natural language with the selected agent; never silently infer edits on failure. */
export async function resolveChatIntentWithAi(opts: {
  agent: AgentId | null | undefined;
  message: string;
  requirements?: string | null;
  prd?: string | null;
  prototype?: string | null;
  scopeTitles?: string[];
  signal?: AbortSignal;
  /** 测试/内嵌分类器注入；生产默认调用当前所选模型或 Agent。 */
  classifyText?: (prompt: string) => Promise<string>;
}): Promise<{ intent: ChatIntent; source: "ai" | "unavailable" | "skip" }> {
  const message = String(opts.message || "").trim();
  const scopeTitles = (opts.scopeTitles || [])
    .map((t) => String(t || "").trim())
    .filter(Boolean);
  if (!message || isCommandUserMessage(message)) {
    return { intent: "other", source: "skip" };
  }
  const agent = opts.agent;
  if (
    !opts.classifyText &&
    (!agent || agent === "demo")
  ) {
    return { intent: "other", source: "unavailable" };
  }
  if (opts.signal?.aborted) {
    return { intent: "other", source: "unavailable" };
  }

  const prompt = buildChatIntentClassifyPrompt({
    message,
    hasRequirements: substantiveDoc("requirements", opts.requirements),
    hasPrd: substantiveDoc("prd", opts.prd),
    hasPrototype: substantiveDoc("prototype", opts.prototype),
    scopeTitles,
  });

  let full = "";
  try {
    if (opts.classifyText) {
      full = await opts.classifyText(prompt);
    } else {
      for await (const event of runGeneration({
        agent: agent!,
        kind: "requirements",
        prompt,
        // 专用标记：runner 里走 1 回合 + clarify，且勿当自由 HTML
        brief: "[pm-intent-classify]",
        streamOnly: false,
        hermesSessionId: null,
        timeoutMs: classificationTimeoutMs(agent!),
        classifyOnly: true,
        signal: opts.signal,
      })) {
        if (opts.signal?.aborted) break;
        if (event.type === "delta" && event.text) full += event.text;
        if (event.type === "artifact" && event.content) full += event.content;
        if (event.type === "error") {
          console.warn(`[chat-intent] ai error: ${event.message}`);
          break;
        }
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[chat-intent] ai failed: ${msg}`);
    return { intent: "other", source: "unavailable" };
  }

  const parsed = parseChatIntentFromAiText(full);
  if (!parsed) {
    console.warn(
      `[chat-intent] parse miss → clarification raw=${full.slice(0, 120)}`,
    );
    return { intent: "other", source: "unavailable" };
  }

  // 无法出改范围表单时，勿死锁在 modify
  if (parsed === "modify" && scopeTitles.length === 0) {
    const hasSome =
      substantiveDoc("requirements", opts.requirements) ||
      substantiveDoc("prd", opts.prd) ||
      substantiveDoc("prototype", opts.prototype);
    const adjusted: ChatIntent = hasSome ? "other" : "new_work";
    console.log(
      `[chat-intent] ai=modify but no scopes → ${adjusted}`,
    );
    return { intent: adjusted, source: "ai" };
  }

  console.log(
    `[chat-intent] ai=${parsed} msg=${message.slice(0, 48)}`,
  );
  return { intent: parsed, source: "ai" };
}

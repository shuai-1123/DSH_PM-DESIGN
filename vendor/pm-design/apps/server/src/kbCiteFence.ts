/**
 * 与前端 kbCite.ts 对齐的 pm-kb-cite 围栏（服务端落库用）。
 */

export type PmKbCitePayload = {
  query: string;
  answer: string;
};

function fenceTicksFor(body: string): string {
  let longest = 2;
  const matches = String(body || "").match(/`+/g);
  if (matches) {
    for (const m of matches) longest = Math.max(longest, m.length);
  }
  return "`".repeat(longest + 1);
}

/** 生成可写入需求分析 / PRD 的 Markdown 围栏 */
export function toPmKbCiteFence(payload: PmKbCitePayload): string {
  const query = String(payload.query || "").trim();
  const answer = String(payload.answer || "").trim();
  const head = query ? `query: ${query}\n\n` : "";
  const body = `${head}${answer}`.replace(/\s+$/, "");
  const ticks = fenceTicksFor(body);
  return `${ticks}pm-kb-cite\n${body}\n${ticks}`;
}

const KB_SECTION_RE =
  /\n*##\s*知识库引用\s*\n[\s\S]*$/i;

/** 去掉文末「## 知识库引用」整节（含围栏） */
export function stripRequirementsKbSection(md: string): string {
  return String(md || "")
    .replace(KB_SECTION_RE, "")
    .replace(/\s+$/, "");
}

/** 取出已有「## 知识库引用」节（含标题） */
export function extractRequirementsKbSection(md: string): string {
  const m = String(md || "").match(KB_SECTION_RE);
  return m ? m[0].replace(/^\n+/, "") : "";
}

/** 在需求分析末尾写入 / 替换「## 知识库引用」目录与引用围栏 */
export function appendRequirementsKbSection(
  requirementsMd: string,
  cites: PmKbCitePayload[],
  opts?: { kind?: "impact_points" | "manual" },
): string {
  if (!cites.length) return String(requirementsMd || "");
  const base = stripRequirementsKbSection(requirementsMd);
  const fences = cites.map((c) => toPmKbCiteFence(c)).join("\n\n");
  const kind = opts?.kind || "impact_points";
  const intro =
    kind === "manual"
      ? "以下为用户确认引用的知识库内容；预览中点击蓝色「知识库引用」可查看全文。"
      : "以下为知识库中**可能涉及的影响点**（仅列示参考，正文需求分析未强制引用知识库）。预览中点击蓝色「知识库引用」可查看详情。";
  return `${base}\n\n## 知识库引用\n\n${intro}\n\n${fences}\n`;
}

/**
 * 更新需求分析时：若新稿没有「知识库引用」节、旧稿有，则保留旧节，
 * 避免 req_clarify 回写冲掉自动引用。
 */
export function preserveRequirementsKbSection(
  nextMd: string,
  prevMd: string,
): string {
  const next = String(nextMd || "");
  if (/##\s*知识库引用\s*$/m.test(next) || /##\s*知识库引用\s*\n/i.test(next)) {
    return next;
  }
  const prevSection = extractRequirementsKbSection(prevMd);
  if (!prevSection) return next;
  return `${next.replace(/\s+$/, "")}\n\n${prevSection.replace(/^\n+/, "")}`;
}

/**
 * 把已落库的需求分析（含「知识库引用」）写回助手消息里的 artifact，
 * 否则右侧预览只显示模型原文、看不到自动引用。
 */
export function syncRequirementsArtifactInAssistantText(
  assistantText: string,
  requirementsMd: string,
): string {
  const md = String(requirementsMd || "").trim();
  const text = String(assistantText || "");
  if (!md || !text) return text;
  const re =
    /<artifact\s+type=["']requirements["']\s*>[\s\S]*?<\/artifact>/i;
  if (!re.test(text)) return text;
  return text.replace(
    re,
    `<artifact type="requirements">\n${md}\n</artifact>`,
  );
}

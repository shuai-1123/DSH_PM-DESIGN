/**
 * 需求分析里常见「箭头步骤」代码块 → mermaid，便于预览画成流程图。
 * 也识别未标明 language、但正文已是 mermaid 的围栏。
 */

/** 已是 mermaid 源码（无 language 标签时） */
export function looksLikeMermaidSource(raw: string): boolean {
  const head = String(raw || "")
    .trim()
    .split(/\r?\n/)
    .find((l) => l.trim())
    ?.trim();
  if (!head) return false;
  return /^(flowchart|graph|sequenceDiagram|stateDiagram|classDiagram|erDiagram|journey|gantt|pie|mindmap)\b/i.test(
    head,
  );
}

/** 像「A → B → C」或「异常：… → …」的步骤流 */
export function looksLikeArrowProcessFlow(raw: string): boolean {
  const text = String(raw || "").trim();
  if (!text || text.length > 4000) return false;
  if (looksLikeMermaidSource(text)) return false;
  // 排除明显不是流程的代码
  if (
    /^(import |export |function |const |let |var |SELECT |CREATE |\{)/m.test(
      text,
    )
  ) {
    return false;
  }
  const arrows = (text.match(/→|->|⇒|➜|➔/g) || []).length;
  if (arrows < 1) return false;
  // 至少一行有箭头，且中文/步骤感强
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const flowLines = lines.filter((l) => /→|->|⇒|➜|➔/.test(l));
  if (!flowLines.length) return false;
  return flowLines.length >= 1 && arrows >= 1;
}

function sanitizeNodeLabel(label: string): string {
  return String(label || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/"/g, "'")
    .replace(/[\[\]]/g, "")
    .slice(0, 80);
}

function splitFlowSteps(line: string): string[] {
  // 去掉行首「创建订单：」「异常分支：」等前缀标签，保留后面步骤
  let s = line.replace(/^\s*[-*•]\s*/, "").trim();
  s = s.replace(
    /^(?:主流程|异常(?:分支|流程)?|流程|步骤|创建\S*?|更新\S*?)[：:]\s*/i,
    "",
  );
  // 续行常以 → 开头
  s = s.replace(/^(?:→|->|⇒|➜|➔)\s*/, "");
  return s
    .split(/\s*(?:→|->|⇒|➜|➔)\s*/)
    .map((p) => sanitizeNodeLabel(p))
    .filter((p) => p.length >= 1);
}

/**
 * 把箭头步骤文案转成 mermaid flowchart。
 * 失败返回 null（调用方回退为普通代码块）。
 */
export function arrowProcessFlowToMermaid(raw: string): string | null {
  const text = String(raw || "").trim();
  if (!looksLikeArrowProcessFlow(text)) return null;

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const nodeIds = new Map<string, string>();
  let seq = 0;
  const idOf = (label: string) => {
    const key = label.toLowerCase();
    let id = nodeIds.get(key);
    if (!id) {
      seq += 1;
      id = `n${seq}`;
      nodeIds.set(key, id);
    }
    return id;
  };

  const edges: string[] = [];
  const decls: string[] = [];
  const declared = new Set<string>();
  let lastMainNodeId: string | null = null;

  const ensureDecl = (label: string) => {
    const id = idOf(label);
    if (!declared.has(id)) {
      declared.add(id);
      // 方括号步骤用矩形；带「？/是否」用菱形感但统一矩形更稳
      decls.push(`  ${id}["${label}"]`);
    }
    return id;
  };

  for (const line of lines) {
    if (!/→|->|⇒|➜|➔/.test(line)) continue;
    const isContinuation = /^\s*(?:→|->|⇒|➜|➔)/.test(line);
    const isException = /异常/.test(line);
    const steps = splitFlowSteps(line);
    if (steps.length < 1) continue;

    // 「  → 备货 → 完成」续行：接到主流程上一节点
    if (isContinuation && !isException && lastMainNodeId && steps.length >= 1) {
      const first = ensureDecl(steps[0]!);
      edges.push(`  ${lastMainNodeId} --> ${first}`);
      for (let i = 0; i < steps.length - 1; i++) {
        const a = ensureDecl(steps[i]!);
        const b = ensureDecl(steps[i + 1]!);
        edges.push(`  ${a} --> ${b}`);
      }
      lastMainNodeId = ensureDecl(steps[steps.length - 1]!);
      continue;
    }

    if (steps.length < 2) continue;
    for (let i = 0; i < steps.length - 1; i++) {
      const a = ensureDecl(steps[i]!);
      const b = ensureDecl(steps[i + 1]!);
      edges.push(`  ${a} --> ${b}`);
    }
    if (!isException) {
      lastMainNodeId = ensureDecl(steps[steps.length - 1]!);
    }
  }

  if (edges.length < 1 || decls.length < 2) return null;

  // 纵向更适合中文长步骤
  return ["flowchart TD", ...decls, ...edges].join("\n");
}

/** 无 language 的代码块：若可画流程图则返回 mermaid 源码 */
export function resolveMermaidFromFencelessCode(
  raw: string,
): string | null {
  const text = String(raw || "").trim();
  if (!text) return null;
  if (looksLikeMermaidSource(text)) return text;
  return arrowProcessFlowToMermaid(text);
}

/** Markdown code 渲染入口：只有独立代码块允许自动转流程图。 */
export function resolveMermaidFromMarkdownCode(
  raw: string,
  isCodeBlock: boolean,
): string | null {
  return isCodeBlock ? resolveMermaidFromFencelessCode(raw) : null;
}

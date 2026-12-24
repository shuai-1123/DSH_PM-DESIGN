/**
 * 分享上传不能只看 PRD 和原型。
 * 需求背景、流程图、思维导图有正文时，也算这份项目可以分享。
 */

function visibleText(content: string): string {
  return String(content || "")
    .replace(/\u00a0/g, " ")
    .replace(/（在此编辑，或用对话生成）/g, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^#{1,6}\s+.*$/gm, "")
    .replace(/[#>*_~|[\]()`-]/g, " ")
    .replace(/\s+/g, "");
}

function diagramHasNodes(content: string): boolean {
  const text = String(content || "").trim();
  if (!text) return false;
  try {
    const data = JSON.parse(text) as { nodes?: unknown };
    if (Array.isArray(data.nodes)) return data.nodes.length > 0;
  } catch {
    return true;
  }
  return false;
}

export function shareSnapshotHasContent(input: {
  requirements?: string;
  prd?: string;
  prototype?: string;
  bindings?: unknown[];
}): boolean {
  if (String(input.prototype || "").trim()) return true;
  if (String(input.prd || "").trim()) return true;
  const requirementsOk = visibleText(input.requirements || "").length > 0;
  if (requirementsOk) return true;
  for (const raw of input.bindings || []) {
    if (!raw || typeof raw !== "object") continue;
    const binding = raw as Record<string, unknown>;
    const kind = binding.pageKind;
    const pageContent = String(binding.pageContent || "");
    if (kind === "background") {
      if (binding.assetKey === "requirements" && requirementsOk) return true;
      if (visibleText(pageContent).length > 0) return true;
      continue;
    }
    if (kind === "board") {
      try { const data=JSON.parse(pageContent); if (data?.v===1&&Array.isArray(data.items)&&data.items.length>0) return true; } catch { /* Invalid boards cannot publish an empty snapshot. */ }
      continue;
    }
    if ((kind === "flowchart" || kind === "mindmap") && diagramHasNodes(pageContent)) {
      return true;
    }
  }
  return false;
}

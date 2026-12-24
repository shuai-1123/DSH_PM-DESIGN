/** Keep user-authored diagrams as editable embeds in generated documents. */
function flowBlocks(markdown: string): Array<{ block: string; ids: string }> {
  const result: Array<{ block: string; ids: string }> = [];
  const fences = /^[ \t]*(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm;
  for (const match of markdown.matchAll(fences)) {
    if (match[2].trim() !== "pm-flow") continue;
    try {
      const doc = JSON.parse(match[3]);
      if (doc.v !== 1 || !Array.isArray(doc.nodes) || !doc.nodes.length || !Array.isArray(doc.edges)) continue;
      result.push({ block: match[0], ids: JSON.stringify(doc.nodes.map((n: { id: string }) => n.id).sort()) });
    } catch { /* Ignore incomplete model output. */ }
  }
  return result;
}

export function embedReferencedFlows(
  content: string,
  kind: "requirements" | "prd",
  sources: string[],
): string {
  if (!content.trim()) return content;
  const seen = new Set(flowBlocks(content).map((flow) => flow.ids));
  const missing: string[] = [];
  for (const source of sources) {
    for (const flow of flowBlocks(source)) {
      if (seen.has(flow.ids)) continue;
      seen.add(flow.ids);
      missing.push(flow.block);
    }
  }
  if (!missing.length) return content;
  const embed = missing.join("\n\n");
  // Ignore headings inside fenced code, including embedded diagram labels.
  const headings: Array<{ start: number; end: number; level: number; title: string }> = [];
  let fence = "";
  let offset = 0;
  for (const line of content.split("\n")) {
    const mark = line.match(/^\s*(`{3,}|~{3,})/);
    if (mark) {
      if (!fence) fence = mark[1];
      else if (mark[1][0] === fence[0] && mark[1].length >= fence.length) fence = "";
    } else if (!fence) {
      const h = line.match(/^(#{1,6})\s+(.+)/);
      if (h) headings.push({ start: offset, end: offset + line.length, level: h[1].length, title: h[2] });
    }
    offset += line.length + 1;
  }
  const flowHeading = headings.find((h) => /功能流程|业务流程|流程说明/.test(h.title));
  if (flowHeading) {
    const next = headings.find((h) => h.start > flowHeading.start && h.level <= flowHeading.level);
    const end = next?.start ?? content.length;
    // Replace a generated approximation within the flow section, retaining its prose.
    const section = content.slice(flowHeading.end, end).replace(/^[ \t]*```mermaid[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm, "").trim();
    return `${content.slice(0, flowHeading.end)}\n\n${embed}\n\n${section ? section + "\n\n" : ""}${content.slice(end)}`.trimEnd();
  }
  if (kind === "requirements") {
    const overview = headings.find((h) => /需求全貌/.test(h.title));
    const next = overview && headings.find((h) => h.start > overview.start && h.level <= overview.level);
    const at = next?.start ?? content.length;
    return `${content.slice(0, at).trimEnd()}\n\n### 功能流程\n\n${embed}\n\n${content.slice(at)}`.trimEnd();
  }
  // A cross-page source diagram belongs before the per-page PRD chapters.
  const at = headings.find((h) => h.level === 2)?.start ?? content.length;
  return `${content.slice(0, at).trimEnd()}\n\n## 业务流程图\n\n${embed}\n\n${content.slice(at)}`.trim();
}

type MindmapBlock = { block: string; identity: string };

function mindmapBlocks(markdown: string): MindmapBlock[] {
  const result: MindmapBlock[] = [];
  const fences = /^[ \t]*(`{3,}|~{3,})pm-mindmap[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gim;
  for (const match of markdown.matchAll(fences)) {
    try {
      const doc = JSON.parse(match[2]);
      if (doc.v !== 1 || !doc.rootId || !Array.isArray(doc.nodes) || !doc.nodes.some((n: { id?: string }) => n.id === doc.rootId)) continue;
      const identity = String(doc.rootId) + ":" + doc.nodes.map((n: { id?: string }) => n.id).sort().join(",");
      result.push({ block: match[0], identity });
    } catch { /* Ignore invalid or incomplete blocks. */ }
  }
  return result;
}

export function embedReferencedMindmaps(content: string, kind: "requirements" | "prd", sources: string[]): string {
  if (!content.trim()) return content;
  const seen = new Set(mindmapBlocks(content).map((item) => item.identity));
  const missing: string[] = [];
  for (const source of sources) {
    for (const item of mindmapBlocks(source)) {
      if (seen.has(item.identity)) continue;
      seen.add(item.identity);
      missing.push(item.block);
    }
  }
  if (!missing.length) return content;
  const section = `${kind === "requirements" ? "###" : "##"} 需求思维导图\n\n${missing.join("\n\n")}`;
  const headings = [...content.matchAll(/^##\s+.+$/gm)];
  if (kind === "requirements") {
    const overview = headings.find((h) => /需求全貌/.test(h[0]));
    const next = overview && headings.find((h) => (h.index || 0) > (overview.index || 0));
    const overviewEnd = next?.index ?? content.length;
    const overviewBody = content.slice(overview?.index ?? 0, overviewEnd);
    const flowHeading = overviewBody.match(/^###\s+.*(?:功能流程|业务流程|流程说明).*$/m);
    const at = flowHeading?.index != null ? (overview?.index ?? 0) + flowHeading.index : overviewEnd;
    return `${content.slice(0, at).trimEnd()}\n\n${section}\n\n${content.slice(at)}`.trimEnd();
  }
  const at = headings[0]?.index ?? content.length;
  return `${content.slice(0, at).trimEnd()}\n\n${section}\n\n${content.slice(at)}`.trim();
}

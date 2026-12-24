/** Only unwrap transport envelopes; Markdown whitespace is meaningful. */
export function normalizeAdviceMarkdown(text: string): string {
  let content = text.trim();
  const artifact = content.match(/^<artifact\b[^>]*>([\s\S]*)<\/artifact>$/i);
  if (artifact) content = artifact[1].trim();
  const fenced = content.match(/^(`{3,}|~{3,})(?:markdown|md)?[ \t]*\r?\n([\s\S]*?)\r?\n\1$/i);
  if (fenced) content = fenced[2].trim();
  return content;
}

export function collectAdviceMarkdown(current: string, event: {type: string; text?: string; content?: string}): string {
  if (event.type === "artifact" && event.content?.trim()) return normalizeAdviceMarkdown(event.content);
  if (event.type === "delta") return current + (event.text || "");
  return current;
}

import { mapCssRuleSelectors } from "./cssScopeRules.js";

/** Remove only selectors that cannot match: conflicting IDs on one element.
 * Keep descendant selectors: scripts may legitimately reparent elements.
 * Repeated scope merges used to prefix unrelated screen IDs onto existing CSS. */
export function pruneImpossiblePrototypeCss(html: string): string {
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
  if (styles.reduce((n, m) => n + m[1].length, 0) < 256_000) return html;
  const withoutStyles = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  const knownIds = new Set<string>();
  for (const pattern of [
    /\bid\s*=\s*["']([^"']+)["']/gi,
    /\.id\s*=\s*["']([^"']+)["']/g,
    /setAttribute\(\s*["']id["']\s*,\s*["']([^"']+)["']/g,
    /getElementById\(\s*["']([^"']+)["']/g,
  ]) {
    for (const match of withoutStyles.matchAll(pattern)) knownIds.add(match[1]);
  }
  const inspect = (selector: string) => {
    // Escaped identifiers need a full CSS parser. Preserve them conservatively.
    if (selector.includes("\\")) return { impossible: false, ids: [] as string[] };
    const plain = selector.replace(/\/\*[\s\S]*?\*\//g, " ");
    let quote = "", brackets = 0, functions = 0, compoundId = "";
    const ident = /[\p{L}\p{N}_-]/u;
    const ids: string[] = [];
    for (let i = 0; i < plain.length; i++) {
      const ch = plain[i];
      if (quote) { if (ch === quote) quote = ""; continue; }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === "[") { brackets++; continue; }
      if (ch === "]" && brackets) { brackets--; continue; }
      if (brackets) continue;
      if (ch === "(") { functions++; continue; }
      if (ch === ")" && functions) { functions--; continue; }
      // IDs inside :is/:not/:has are independent selector arguments. Outer
      // generated prefixes remain visible and can still be proven impossible.
      if (functions) continue;
      if (/\s/.test(ch) || ch === ">" || ch === "+" || ch === "~") {
        compoundId = "";
        continue;
      }
      if (ch !== "#") continue;
      let end = i + 1;
      while (end < plain.length && ident.test(plain[end])) end++;
      const id = plain.slice(i + 1, end);
      if (!id) continue;
      ids.push(id);
      if (compoundId && compoundId !== id) return { impossible: true, ids };
      compoundId = id;
      i = end - 1;
    }
    return { impossible: false, ids };
  };
  return html.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (full, open, css: string, close) => {
      if (css.length < 256_000) return full;
      const next = mapCssRuleSelectors(css, (selector) => {
        const result = inspect(selector);
        if (result.impossible) return "";
        // A selector constrained by a static ID absent from markup and every
        // ID-producing script can never match this self-contained prototype.
        if (result.ids.some((id) => !knownIds.has(id))) return "";
        return selector;
      });
      return `${open}${next}${close}`;
    },
  );
}

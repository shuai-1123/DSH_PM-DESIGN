/** Rewrite rule selectors without flattening conditional CSS or keyframes. */
export function mapCssRuleSelectors(css: string, transform: (selector: string, context: string, declarations: string) => string): string {
  // Delimiters inside comments, strings, attributes and functions are not rules.
  function boundary(start: number, end: number, stops: string): number {
    let quote = '', depth = 0;
    for (let i = start; i < end; i++) {
      const ch = css[i];
      if (ch === '\\') { i++; continue; }
      if (quote) { if (ch === quote) quote = ''; continue; }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === '/' && css[i + 1] === '*') { const close = css.indexOf('*/', i + 2); i = close < 0 ? end : close + 1; continue; }
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      else if (!depth && stops.includes(ch)) return i;
    }
    return end;
  }
  function rules(start: number, end: number, context = ""): string {
    const out: string[] = [];
    let pos = start;
    while (pos < end) {
      const open = boundary(pos, end, '{;');
      if (open === end) break;
      const header = css.slice(pos, open).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (css[open] === ';') { if (header.startsWith('@')) out.push(header + ';'); pos = open + 1; continue; }
      let close = open + 1, level = 1;
      while (level && close < end) { close = boundary(close, end, '{}'); if (close === end) break; level += css[close] === '{' ? 1 : -1; if (level) close++; }
      if (level) break; // Do not turn malformed conditional rules into global CSS.
      const body = css.slice(open + 1, close);
      if (/^@(?:media|supports|container|layer|document|scope|starting-style)\b/i.test(header)) {
        out.push(`${header}{${rules(open + 1, close, context + "\n" + header)}}`);
      } else if (header.startsWith('@')) {
        out.push(`${header}{${body}}`);
      } else {
        const selectors: string[] = [];
        let from = pos;
        while (from < open) {
          const comma = boundary(from, open, ',');
          const scoped = transform(css.slice(from, comma).replace(/\/\*[\s\S]*?\*\//g, '').trim(), context, body);
          if (scoped) selectors.push(scoped);
          from = comma + 1;
        }
        if (selectors.length) out.push(`${selectors.join(', ')}{${body}}`);
      }
      pos = close + 1;
    }
    return out.join('\n');
  }
  return rules(0, css.length);
}

/** Remove exact repeated rule blocks at their earlier positions, keeping cascade order.
 * Layer declarations and unknown at-rules remain untouched because first appearance
 * can be significant. Never merge declarations or selectors with different bodies. */
export function dedupeCssRuleBlocks(css: string): string {
  const chunks: Array<{ text: string; key: string | null }> = [];
  let start = 0, depth = 0, quote = '', comment = false, brackets = 0;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (comment) { if (ch === '*' && css[i + 1] === '/') { comment = false; i++; } continue; }
    if (ch === '\\') { i++; continue; }
    if (quote) { if (ch === quote) quote = ''; continue; }
    if (ch === '/' && css[i + 1] === '*') { comment = true; i++; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(' || ch === '[') brackets++;
    if (ch === ')' || ch === ']') brackets--;
    if (brackets) continue;
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    if (depth < 0 || brackets < 0) return css;
    if (depth === 0 && (ch === '}' || ch === ';')) {
      const text = css.slice(start, i + 1).trim();
      const key = text.replace(/^(?:\s*\/\*[\s\S]*?\*\/)+\s*/, '').trim();
      const safe = ch === '}' && (!key.startsWith('@') || /^@(media|supports|container)\b/i.test(key) && !/@(?:layer|import|namespace|property)\b/i.test(key));
      chunks.push({ text, key: safe ? key : null });
      start = i + 1;
    }
  }
  if (depth || brackets || quote || comment) return css;
  const seen = new Set<string>();
  const kept: string[] = [];
  for (let i = chunks.length - 1; i >= 0; i--) {
    const {text, key} = chunks[i];
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    kept.push(text);
  }
  if (kept.length === chunks.length) return css;
  return kept.reverse().join('\n') + css.slice(start);
}

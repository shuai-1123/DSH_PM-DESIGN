/** Only remove empty text/paragraph wrappers; never images, metadata or embeds. */
export function isTableWhitespace(node: Node): boolean {
  if (node.nodeType === 3) return /^[\s\u200b\ufeff]*$/.test(node.textContent || "");
  if (!(node instanceof HTMLElement)) return false;
  if (!/^(P|DIV|SPAN|BR)$/.test(node.tagName)) return false;
  if (node.matches('[contenteditable="false"], [data-type], [data-pm-system-meta]')) return false;
  return Array.from(node.childNodes).every(isTableWhitespace);
}

function adjacentTableWhitespace(table: HTMLTableElement, root: HTMLElement, direction: "previousSibling" | "nextSibling"): Node[] {
  const blanks: Node[] = [];
  let anchor: Node = table;
  while (anchor.parentNode && anchor !== root) {
    let previous = anchor[direction];
    while (previous && isTableWhitespace(previous)) {
      blanks.push(previous);
      previous = previous[direction];
    }
    if (previous || anchor.parentNode === root) break;
    const parent = anchor.parentNode;
    // Walk only transparent wrappers, never out of a cell, list or callout.
    if (!(parent instanceof HTMLElement) || parent.tagName !== "DIV" ||
        parent.matches('[data-type], [contenteditable="false"]')) break;
    anchor = parent;
  }
  return blanks;
}

export function tableWhitespaceAround(table: HTMLTableElement, root: HTMLElement): Node[] {
  return [...adjacentTableWhitespace(table, root, "previousSibling"),
    ...adjacentTableWhitespace(table, root, "nextSibling")];
}

import { parse, serialize } from "parse5";

/** Read-only review needs page structure and field labels, not megabytes of CSS. */
export function questionPrototypeContext(html: string): string {
  const document = parse(html);
  function prune(node: any): void {
    if (node.attrs) node.attrs = node.attrs.filter((a: {name: string}) =>
      /^(?:id|class|title|name|type|value|placeholder|role|aria-label|data-scope|data-scope-id|data-title)$/.test(a.name));
    if (node.childNodes) {
      node.childNodes = node.childNodes.filter((child: any) =>
        child.nodeName !== "#comment" && !["style", "script", "link", "meta", "svg"].includes(child.tagName));
      for (const child of node.childNodes) prune(child);
    }
    if (node.content) prune(node.content);
  }
  prune(document);
  return serialize(document);
}

import { parseFragment, serialize } from "parse5";

type Node = { tagName?: string; attrs?: { name: string; value: string }[]; childNodes?: Node[] };
function containers(html: string) {
  const result = new Map<string, string>();
  const walk = (node: Node) => {
    const id = node.attrs?.find((a) => a.name === "id")?.value;
    if (id && node.childNodes?.some((child) => child.tagName)) {
      result.set(id, serialize(node as never));
    }
    node.childNodes?.forEach(walk);
  };
  walk(parseFragment(html) as unknown as Node);
  return result;
}

/** A legacy text setter destroys every child of a newly enhanced container.
 * This is a source-level check, not a claim that browser interactions passed.
 * Only inspect changed target containers, leaving unrelated legacy UI alone. */
export function validateChangedPrototypeContainerWrites(
  beforeTarget: string,
  afterTarget: string,
  finalHtml: string,
): string | null {
  if (!/\.(?:textContent|innerText)\s*=/.test(finalHtml)) return null;
  const before = containers(beforeTarget);
  const changed = new Set([...containers(afterTarget)]
    .filter(([id, children]) => before.get(id) !== children).map(([id]) => id));
  if (!changed.size) return null;
  const scripts = [...finalHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  for (const script of scripts) {
    const writes = /\bdocument\s*\.\s*(getElementById|querySelector)\s*\(\s*(['"])([^'"\n]+)\2\s*\)\s*\.\s*(textContent|innerText)\s*=(?!=)/g;
    for (const match of script.matchAll(writes)) {
      const id = match[1] === "querySelector" ? (/^#[\p{L}\p{N}_-]+$/u.test(match[3]) ? match[3].slice(1) : "") : match[3];
      if (changed.has(id)) {
        return `交互脚本仍向 #${id}.${match[4]} 整体赋值，会删除本轮新增或修改的子元素。请改为更新独立正文/字段节点，并验证打开、关闭和再次打开。`;
      }
    }
  }
  return null;
}

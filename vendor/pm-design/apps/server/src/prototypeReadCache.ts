import { parse, parseFragment } from 'parse5';

// Only pure readers may use this parser. Trees live for one synchronous validation,
// never across requests; mutation code must keep using its own parse5 tree.
let active: Map<string, ReturnType<typeof parse> | ReturnType<typeof parseFragment>> | null = null;
let chars = 0;
const MAX_CHARS = 16_000_000;
export function withPrototypeReadCache<T>(work: () => T): T {
  if (active) return work();
  active = new Map(); chars = 0;
  try { return work(); } finally { active = null; chars = 0; }
}
function read(source: string, fragment: boolean) {
  const key = (fragment ? 'f:' : 'd:') + source;
  const hit = active?.get(key);
  if (hit) return hit;
  const tree = fragment ? parseFragment(source, { sourceCodeLocationInfo: true }) : parse(source, { sourceCodeLocationInfo: true });
  if (active && key.length <= MAX_CHARS) {
    while (active.size && (active.size >= 4 || chars + key.length > MAX_CHARS)) {
      const oldest = active.keys().next().value!;
      chars -= oldest.length; active.delete(oldest);
    }
    active.set(key, tree); chars += key.length;
  }
  return tree;
}
export function parsePrototypeReadOnly(source: string, _options?: unknown) { return read(source, false) as ReturnType<typeof parse>; }
export function parsePrototypeFragmentReadOnly(source: string, _options?: unknown) { return read(source, true) as ReturnType<typeof parseFragment>; }

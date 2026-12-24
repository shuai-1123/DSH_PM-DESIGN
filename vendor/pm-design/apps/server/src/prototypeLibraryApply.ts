import {dedupePrototypeResources} from './prototypeResourceDedupe.js';
import { createInteractionDependencies } from "./prototypeInteractionDependencies.js";
import { mapCssRuleSelectors } from "./cssScopeRules.js";
import { parse, serialize, serializeOuter, type DefaultTreeAdapterMap } from "parse5";
import { scopeCssToSurfaceId } from "./prototypeSafety.js";

type Node = DefaultTreeAdapterMap["node"];
type Element = DefaultTreeAdapterMap["element"];
function walk(node: Node, fn: (node: Element) => void) {
  if ("tagName" in node) fn(node);
  if ("childNodes" in node) for (const child of [...node.childNodes]) walk(child, fn);
}
function attr(node: Element, name: string) { return node.attrs.find(a => a.name === name)?.value || ""; }
function set(node: Element, name: string, value: string) {
  const found = node.attrs.find(a => a.name === name);
  if (found) found.value = value; else node.attrs.push({name, value});
}

function classHas(node: Element, names: RegExp) {
  return names.test(attr(node, "class"));
}

/** Remove top-level legacy shells whose root screens no longer have bindings. */
export function prunePrototypeToBoundRoots(html: string, boundSurfaceIds: string[], options: {managedOnly?: boolean} = {}) {
  const source = String(html || "");
  if (!source.trim()) return "";
  const bound = new Set(boundSurfaceIds.map(String).map(id => id.trim()).filter(Boolean));
  if (!bound.size) return "";
  const doc = parse(source);
  let body: Element | undefined;
  walk(doc, node => { if (node.tagName === "body") body = node; });
  if (!body) return source;
  for (const child of [...body.childNodes]) {
    if (!("tagName" in child)) continue;
    if (["script", "style", "link"].includes(child.tagName)) continue;
    if(options.managedOnly && !attr(child,"data-pm-library-owner") && !/^lib-/.test(attr(child,"id"))) continue;
    const rootScreens: Element[] = [];
    let hasBoundDescendant = false;
    let hasSharedShellMenu = classHas(child, /(?:^|\s)app(?:\s|$)/i);
    walk(child, node => {
      if (bound.has(attr(node, "id"))) hasBoundDescendant = true;
      if (classHas(node, /(?:^|\s)(?:sidebar|sider|side-menu|side-nav)(?:\s|$)/i)) {
        hasSharedShellMenu = true;
      }
      if (
        classHas(node, /(?:^|\s)screen(?:\s|$)/i) &&
        attr(node, "data-pm-embedded") !== "1" &&
        !attr(node, "data-parent-screen")
      ) rootScreens.push(node);
    });
    if (hasSharedShellMenu && !hasBoundDescendant) {
      body.childNodes = body.childNodes.filter(node => node !== child);
      continue;
    }
    if (rootScreens.length && !rootScreens.some(node => bound.has(attr(node, "id")))) {
      body.childNodes = body.childNodes.filter(node => node !== child);
      continue;
    }
    // A deleted screen can share a host with valid screens. Remove only that
    // stale root while keeping nested detail/dialog surfaces of bound roots.
    for (const screen of rootScreens) {
      if (bound.has(attr(screen, "id"))) continue;
      if (screen.parentNode) {
        screen.parentNode.childNodes = screen.parentNode.childNodes.filter(node => node !== screen);
      }
    }
  }
  // Resources may be shared by multiple retained pages in one library shell.
  // Only resources with explicit ownership can be removed safely.
  const liveOwners=new Set<string>();
  walk(body,node=>{const owner=attr(node,"data-pm-library-owner");if(owner&&!["script","style","link"].includes(node.tagName))liveOwners.add(owner);});
  walk(doc,node=>{const owner=attr(node,"data-pm-library-owner");if(owner&&["script","style","link"].includes(node.tagName)&&!liveOwners.has(owner)&&node.parentNode){node.parentNode.childNodes=node.parentNode.childNodes.filter(child=>child!==node);}});
  return serialize(doc);
}

/** AI 页面有时把侧栏放在 screen 外的 body 级 .app 壳中。 */
function findSharedPageHost(body: Element, selected: Element): Element | null {
  let host = selected;
  while (host.parentNode && host.parentNode !== body) {
    if (!("tagName" in host.parentNode)) return null;
    host = host.parentNode;
  }
  if (host === selected) return null;
  const selectedNodes = new Set<Element>();
  walk(selected, (node) => selectedNodes.add(node));
  let hasExternalMenu = false;
  walk(host, (node) => {
    if (
      !selectedNodes.has(node) &&
      classHas(node, /(?:^|\s)(?:sidebar|sider|side-menu|side-nav)(?:\s|$)/i)
    ) {
      hasExternalMenu = true;
    }
  });
  return hasExternalMenu ? host : null;
}

function scopeCssToSharedHost(css: string, hostId: string, hostClasses: string) {
  const root = `#${hostId}`;
  const classSet = new Set(hostClasses.split(/\s+/).filter(Boolean));
  const scopeSelector = (raw: string) => {
    let selector = String(raw || "").trim();
    if (!selector) return "";
    // Library snapshots can already contain styles from earlier imports. Do
    // not recursively copy rules belonging to a different shared shell.
    if (/#lib-shell-[\w-]+/.test(selector) && !selector.includes(root)) return "";
    selector = selector.replace(/^(?:(?:html|body|:root)(?:\.[\w-]+)?\s*(?:>\s*)?)+/i, "").trim();
    if (!selector) return root;
    if (selector.includes(root)) return selector;
    const leadingClass = selector.match(/^\.([\w-]+)(?=[.#[:\s>+~]|$)/);
    if (leadingClass && classSet.has(leadingClass[1])) {
      return `${root}${selector.slice(leadingClass[0].length)}`;
    }
    return `${root} ${selector}`;
  };
  return mapCssRuleSelectors(String(css || ""), scopeSelector);
}

/** Imports relocate portal DOM. Execute classic inline initialization only after
 * all imported nodes exist, preserving the original order of those scripts. */
export function orderImportedPrototypeScripts(source: string): string {
  const doc = parse(source); let body: Element | undefined; const scripts: Element[] = [];
  walk(doc, node => {
    if (node.tagName === "body") body = node;
    const type = attr(node, "type").toLowerCase();
    if (node.tagName === "script" && !attr(node,"src") && (!type || /^(?:text|application)\/(?:java|ecma)script$/.test(type))) scripts.push(node);
  });
  if (!body || !scripts.length) return source;
  for (const script of scripts) {
    if (script.parentNode) script.parentNode.childNodes = script.parentNode.childNodes.filter(node => node !== script);
    script.parentNode = body; body.childNodes.push(script);
  }
  return serialize(doc);
}

/** Keep the selected surface and its dialogs, namespace source IDs before merging. */
export function prepareLibraryInsertion(input: {
  currentHtml: string; libraryHtml: string; sourceSurfaceId: string;
  targetSurfaceId: string; scopeId: string; title: string; kind: string;
  sourceSurfaceIds?: string[];
  parentScreenId?: string | null; prototypeMode: "ai" | "manual";
}) {
  const currentRoots:string[]=[];
  walk(parse(input.currentHtml),node=>{if(classHas(node,/(?:^|\s)screen(?:\s|$)/)&&attr(node,"id"))currentRoots.push(attr(node,"id"));});
  if(currentRoots.length)input={...input,currentHtml:prunePrototypeToBoundRoots(input.currentHtml,currentRoots,{managedOnly:true})};
  const doc = parse(dedupePrototypeResources(input.libraryHtml).html);
  let target: Element | undefined;
  const ids = new Map<string, string>();
  const prefix = `lib-${input.targetSurfaceId}-`;
  const previousPrefix = `lib-${input.sourceSurfaceId}-`;
  const usedIds = new Set([input.targetSurfaceId]);
  const mapId = (id: string, nodeIdentity = false) => {
    if (ids.has(id)) return;
    if (id === input.sourceSurfaceId) { ids.set(id, input.targetSurfaceId); return; }
    const nodePrefix = `pm-lib-${input.sourceSurfaceId}-`;
    const suffix = nodeIdentity && id.startsWith(nodePrefix) ? id.slice(nodePrefix.length)
      : id.startsWith(previousPrefix) ? id.slice(previousPrefix.length) : id;
    const base = (nodeIdentity ? `pm-lib-${input.targetSurfaceId}-` : prefix) + suffix;
    let next = base, collision = 1;
    while (usedIds.has(next)) next = `${base}-${collision++}`;
    usedIds.add(next);
    ids.set(id, next);
  };
  walk(doc, node => {
    const id = attr(node, "id");
    if (id) mapId(id);
    const blockId = attr(node, "data-pm-block-id");
    if (blockId) mapId(blockId);
    if (id === input.sourceSurfaceId) target = node;
  });
  // Node identities are also interaction targets. Namespace them together with
  // their script/style/inline-handler references instead of silently deleting them.
  walk(doc, node => {
    const nodeId = attr(node, "data-pm-node-id");
    if (nodeId) mapId(nodeId, true);
  });
  if (!target) throw new Error("原型库条目中找不到对应页面");
  const selected = target;
  const body = doc.childNodes.flatMap(n => "childNodes" in n ? n.childNodes : []).find(n => "tagName" in n && n.tagName === "body") as Element | undefined;
  if (!body) throw new Error("原型库文档结构无效");
  const surfaceById = new Map<string, Element>();
  walk(doc, node => {
    const id = attr(node, "id");
    if (id && (node.tagName === "dialog" || attr(node,"role") === "dialog" || /(?:^|\s)(?:screen|modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(node, "class")))) {
      surfaceById.set(id, node);
    }
  });
  const scopeSurfaces = new Set(input.sourceSurfaceIds || [input.sourceSurfaceId]);
  scopeSurfaces.add(input.sourceSurfaceId);
  const sourceSharedHost = findSharedPageHost(body, selected);
  const sharedNavigationText: string[] = [];
  const sharedNavigationNodes: Element[] = [];
  if (sourceSharedHost) {
    walk(sourceSharedHost, node => {
      if (classHas(node, /(?:^|\s)(?:sidebar|sider|side-menu|side-nav)(?:\s|$)/i)) {
        sharedNavigationText.push(serializeOuter(node));
        sharedNavigationNodes.push(node);
      }
    });
  }
  // Older library records only stored the main surface id. Recover embedded
  // detail pages and dialogs from ownership metadata and references in the
  // included surfaces, without pulling in unrelated project pages.
  const dependencies = createInteractionDependencies(doc);
  let discovered = true;
  while (discovered) {
    discovered = false;
    const references = dependencies([...scopeSurfaces].map(id => surfaceById.get(id)!).filter(Boolean).concat(sharedNavigationNodes));
    const referencedText = [...scopeSurfaces]
      .map(id => surfaceById.get(id))
      .filter((node): node is Element => Boolean(node))
      .map(node => serializeOuter(node))
      .concat(sharedNavigationText)
      .join("\n");
    for (const [id, node] of surfaceById) {
      if (scopeSurfaces.has(id)) continue;
      const parentId = attr(node, "data-parent-screen");
      const embedded = attr(node, "data-pm-embedded") === "1";
      const inferredDialog = (node.tagName === "dialog" || attr(node,"role") === "dialog" || /(?:^|\s)(?:modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(node, "class")))
        && (!parentId || scopeSurfaces.has(parentId)) && references.has(id);
      const explicitlyReferenced = inferredDialog || referencedText.includes(id);
      if ((parentId && scopeSurfaces.has(parentId)) || (embedded && explicitlyReferenced) || explicitlyReferenced) {
        scopeSurfaces.add(id);
        discovered = true;
      }
    }
  }
  // A packaged item can contain all project pages. Never copy the other scopes.
  walk(doc, node => {
    if (node !== selected && !scopeSurfaces.has(attr(node,"id")) && /(?:^|\s)screen(?:\s|$)/.test(attr(node, "class"))) {
      let containsTarget = false;
      walk(node, child => { if (child === selected) containsTarget = true; });
      if (!containsTarget && node.parentNode) {
        node.parentNode.childNodes = node.parentNode.childNodes.filter(child => child !== node);
      }
    }
  });
  // Remove preview-only boot code. It otherwise re-activates the source page on every load.
  walk(doc, node => {
    if (attr(node, "id").startsWith("pm-library-") && node.parentNode) {
      node.parentNode.childNodes = node.parentNode.childNodes.filter(child => child !== node);
    }
  });
  // Rewrite original IDs in one pass. Per-ID scans of every style/attribute
  // become prohibitively expensive for snapshots with thousands of nodes.
  const referencePattern = new RegExp(`(["'\`#=])(${[...ids.keys()].sort((a,b) => b.length-a.length).map(id => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?=["'\`\\s,.>:)+~\\]\\{\\\\]|$)`, "g");
  const replaceReferences = (text: string) => text.replace(referencePattern, (_match, lead, id) => lead + ids.get(id));
  walk(doc, node => {
    for (const a of node.attrs) {
      if (a.name === "id") a.value = ids.get(a.value) || a.value;
      else if (["for", "aria-controls", "aria-labelledby", "aria-describedby", "data-parent-screen"].includes(a.name)) a.value = a.value.split(" ").map(id => ids.get(id) || id).join(" ");
      else if (a.name.startsWith("data-") && ids.has(a.value)) a.value = ids.get(a.value)!;
      else a.value = replaceReferences(a.value);
    }
    if (node.tagName === "script" || node.tagName === "style") {
      for (const child of node.childNodes) if (child.nodeName === "#text") (child as DefaultTreeAdapterMap["textNode"]).value = replaceReferences((child as DefaultTreeAdapterMap["textNode"]).value);
    }
  });
  set(selected, "data-scope", input.title);
  set(selected, "data-scope-id", input.scopeId);
  if (input.prototypeMode === "manual") set(selected, "data-pm-builder", "1");
  else selected.attrs = selected.attrs.filter(a => a.name !== "data-pm-builder");
  if (input.parentScreenId) set(selected, "data-parent-screen", input.parentScreenId);
  // 手拖页面只保留 screen；AI 页面若使用共享侧栏壳，则连同壳一起保留。
  const sharedHost =
    input.prototypeMode === "ai" && input.kind === "screen"
      ? findSharedPageHost(body, selected)
      : null;
  if (sharedHost && !attr(sharedHost, "id")) {
    set(sharedHost, "id", `lib-shell-${input.targetSurfaceId}`);
  }
  const insertionRoot = sharedHost || selected;
  set(insertionRoot,"data-pm-library-owner",input.targetSurfaceId);
  set(selected,"data-pm-library-owner",input.targetSurfaceId);
  if (insertionRoot.parentNode !== body) {
    if (insertionRoot.parentNode) insertionRoot.parentNode.childNodes = insertionRoot.parentNode.childNodes.filter(n => n !== insertionRoot);
    insertionRoot.parentNode = body;
    body.childNodes.push(insertionRoot);
  }
  const outsideOverlays: Element[] = [];
  const excludedOverlays: Element[] = [];
  walk(body, node => {
    if (node === selected || !(node.tagName === "dialog" || attr(node,"role") === "dialog" || /(?:^|\s)(modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(node, "class")))) return;
    const originalId = [...ids].find(([, value]) => value === attr(node, "id"))?.[0] || "";
    if (originalId && !scopeSurfaces.has(originalId)) {
      excludedOverlays.push(node);
      return;
    }
    let parent: Node | undefined = node.parentNode || undefined;
    let nested = false;
    while (parent && parent !== body) {
      if (parent === selected || ("tagName" in parent && /(?:^|\s)(modal|drawer)(?:\s|$)/.test(attr(parent, "class")))) nested = true;
      parent = "parentNode" in parent ? parent.parentNode || undefined : undefined;
    }
    if (!nested) outsideOverlays.push(node);
  });
  for (const node of excludedOverlays) {
    if (node.parentNode) node.parentNode.childNodes = node.parentNode.childNodes.filter(n => n !== node);
  }
  for (const node of outsideOverlays) {
    if (node.parentNode) node.parentNode.childNodes = node.parentNode.childNodes.filter(n => n !== node);
    node.parentNode = body; body.childNodes.push(node);
  }
  // Scope detail pages remain navigable inside the same imported library item.
  const scopePages: Element[] = [];
  walk(doc, n=>{ if(n!==selected && scopeSurfaces.has([...ids].find(([,value])=>value===attr(n,"id"))?.[0] || "") && /(?:^|\s)screen(?:\s|$)/.test(attr(n,"class"))) scopePages.push(n); });
  for(const page of scopePages) {
    // Keep pages in their original shared main area. Moving them to body
    // detaches the detail from navigation, layout and host-scoped CSS.
    let ancestor: Node | null = page.parentNode;
    while (ancestor && ancestor !== insertionRoot) ancestor = "parentNode" in ancestor ? ancestor.parentNode : null;
    if (!ancestor) {
      if(page.parentNode) page.parentNode.childNodes=page.parentNode.childNodes.filter(n=>n!==page);
      page.parentNode=body; body.childNodes.push(page);
    }
    set(page,"data-pm-embedded","1"); set(page,"data-parent-screen",input.targetSurfaceId);
  }
  body.childNodes = body.childNodes.filter(n => n === insertionRoot || scopePages.includes(n as Element) || ("tagName" in n && (n.tagName === "script" || n.tagName === "style" || ((n.tagName === "dialog" || attr(n,"role") === "dialog" || /(?:^|\s)(modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(n, "class"))) && scopeSurfaces.has([...ids].find(([,v])=>v===attr(n,"id"))?.[0] || "")))));
  // Scope only against retained DOM roots, not every modal nested in a screen.
  // A library snapshot can contain the whole source project's styles.
  const roots = body.childNodes.filter((n): n is Element => "tagName" in n && !["style", "script", "link"].includes(n.tagName));
  const idsUnder = (root: Element) => {
    const result = new Set<string>();
    walk(root, n => { if (attr(n, "id")) result.add(attr(n, "id")); });
    return result;
  };
  const retainedIds = new Set(roots.flatMap(root => [...idsUnder(root)]));
  const filterStyles = (css: string, allowed: Set<string>) => mapCssRuleSelectors(css, selector => {
    // IDs inside :not(), :is() or attribute values are not required ancestors.
    // Preserve those expressions; inspect only explicit outer ID constraints.
    if (selector.includes("\\")) return selector;
    let outer = selector.replace(/\[[^\]]*\]/g, "");
    while (/\([^()]*\)/.test(outer)) outer = outer.replace(/\([^()]*\)/g, "");
    if (/[()]/.test(outer)) return selector;
    return [...outer.matchAll(/#([\p{L}\p{N}_-]+)/gu)].some(m => !allowed.has(m[1])) ? "" : selector;
  });
  walk(doc, n => {
    if (n.tagName !== "style") return;
    const text = n.childNodes.filter(c => c.nodeName === "#text").map(c => (c as DefaultTreeAdapterMap["textNode"]).value).join("");
    const filtered = filterStyles(text, retainedIds);
    const css = !input.currentHtml.trim() ? filtered : sharedHost
      ? scopeCssToSharedHost(filtered, attr(sharedHost, "id"), attr(sharedHost, "class"))
       : roots.map(root => {
        const local = filterStyles(filtered, idsUnder(root));
        // A dialog is not a .screen: keep screen selectors as descendants,
        // rather than rewriting .screen{display:none} onto the dialog root.
        const css = classHas(root, /(?:^|\s)screen(?:\s|$)/) ? local
          : mapCssRuleSelectors(local, selector => selector.replace(/\.screen(?=[.#[:\s>+~]|$)/g, ':is(.screen)'));
        return scopeCssToSurfaceId(css, attr(root, "id"));
      }).join("\n");
    n.childNodes = [{ nodeName: "#text", value: css, parentNode: n }];
  });
  walk(doc,node=>{if(["script","style","link"].includes(node.tagName))set(node,"data-pm-library-owner",input.targetSurfaceId);});
  if (!input.currentHtml.trim()) return orderImportedPrototypeScripts(dedupePrototypeResources(serialize(doc)).html);
  const result = parse(input.currentHtml);
  const existingIds = new Set<string>();
  let resultBody: Element | undefined, resultHead: Element | undefined;
  walk(result, n=>{ if(attr(n,"id"))existingIds.add(attr(n,"id")); if(n.tagName==="body")resultBody=n; if(n.tagName==="head")resultHead=n; });
  if (existingIds.has(input.targetSurfaceId)) throw new Error("目标原型已存在，不能覆盖");
  if (!resultBody || !resultHead) throw new Error("当前原型结构无效");
  walk(body,n=>{
    const id=attr(n,"id");
    if(id && existingIds.has(id)) throw new Error("原型节点冲突，请重新创建影响范围后重试");
  });
  // New-scope insertion is additive. Scope imported CSS instead of using the AI
  // replacement merger, which intentionally drops sibling pages and scripts.
  walk(doc,n=>{
    if(n.tagName==="style") {
      const text=n.childNodes.filter(c=>c.nodeName==="#text").map(c=>(c as DefaultTreeAdapterMap["textNode"]).value).join("");
      const css = text;
      if (!css.trim()) return;
      n.childNodes=[{nodeName:"#text",value:css,parentNode:n}];
      const serialized = serializeOuter(n);
      if (!input.currentHtml.includes(serialized)) {
        n.parentNode=resultHead!;resultHead!.childNodes.push(n);
      }
    } else if(n.tagName==="link" && !input.currentHtml.includes(serializeOuter(n))) {
      n.parentNode=resultHead!;resultHead!.childNodes.push(n);
    }
  });
  for (const node of body.childNodes) {
    if ("tagName" in node && (node.tagName==="style" || node.tagName==="link")) continue;
    node.parentNode=resultBody; resultBody.childNodes.push(node);
  }
  // Scripts in head also belong to this scope's dependencies.
  walk(doc,n=>{if(n.tagName==="script" && !body.childNodes.includes(n) && !input.currentHtml.includes(serializeOuter(n))){n.parentNode=resultBody!;resultBody!.childNodes.push(n);}});
  return orderImportedPrototypeScripts(dedupePrototypeResources(serialize(result)).html);
}

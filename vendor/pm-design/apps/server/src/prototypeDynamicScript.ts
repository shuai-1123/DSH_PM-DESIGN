import {parse as parseHtml} from "parse5";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { parse, type Node } from "acorn";
import { listPrototypeSurfacesDeep } from "./prototypeSafety.js";

type Span = { name: string; start: number; end: number; source: string; helpers?: string[] };
type ScriptTag = { body: string; bodyStart: number; bodyEnd: number };

function parseScript(source: string) {
  try {
    return parse(source, { ecmaVersion: "latest", sourceType: "script" });
  } catch {
    throw new Error("动态页面脚本语法校验失败");
  }
}

function functions(source: string): Span[] {
  const spans: Span[] = [];
  function visit(node: Node) {
    if (node.type === "ObjectExpression") {
      const properties = (node as any).properties as any[];
      // Only recognize a pure ID lookup owned by this very object. Do not use
      // helpers from another object, computed keys, getters or spread values.
      const helpers = properties.filter(p => {
        const f = p.value, body = f?.body?.body;
        const call = body?.[0]?.argument;
        return p.type === "Property" && !p.computed && p.kind === "init" &&
          f?.type === "FunctionExpression" && f.params.length === 1 &&
          f.params[0].type === "Identifier" && body?.length === 1 &&
          body[0].type === "ReturnStatement" && call?.type === "CallExpression" &&
          call.callee?.type === "MemberExpression" && !call.callee.computed &&
          call.callee.object?.name === "document" && call.callee.property?.name === "getElementById" &&
          call.arguments.length === 1 && call.arguments[0].type === "Identifier" &&
          call.arguments[0].name === f.params[0].name;
      }).map(p => `this.${p.key.name || p.key.value}`);
      for (const p of properties) {
        if (p.type === "Property" && !p.computed && p.kind === "init" &&
            p.value?.type === "FunctionExpression") {
          spans.push({name: String(p.key.name || p.key.value), start:p.start, end:p.end,
            source:source.slice(p.start,p.end), helpers});
        }
      }
      return;
    }
    if (node.type === "FunctionDeclaration") {
      const declaration = node as Node & { id: { name: string } | null };
      if (declaration.id) spans.push({ name: declaration.id.name, start: node.start, end: node.end, source: source.slice(node.start, node.end) });
      return; // 外层函数拥有其完整源码，嵌套函数不能重复覆盖。
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child && typeof child.type === "string") visit(child);
      } else if (value && typeof value === "object" && "type" in value) {
        visit(value as Node);
      }
    }
  }
  visit(parseScript(source));
  return spans.sort((a, b) => a.start - b.start);
}

function scripts(html: string): ScriptTag[] {
  const tags: ScriptTag[] = [];
  const surfaces = listPrototypeSurfacesDeep(html);
  const re = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const bodyStart = match.index + match[0].indexOf(">") + 1;
    if (surfaces.some(surface =>
      bodyStart >= surface.start && bodyStart < surface.start + surface.html.length,
    )) continue;
    tags.push({ body: match[1], bodyStart, bodyEnd: bodyStart + match[1].length });
  }
  return tags;
}

function domIds(markup: string): string[] {
  return [...markup.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(match => match[1]);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Only trust a top-level, immutable shorthand whose entire expression is an ID
// lookup. A similarly named helper (e.g. jQuery) must not grant ownership.
const helperCache = new Map<string, string[]>();
function idLookupHelpers(source: string): string[] {
  const hit = helperCache.get(source);
  if (hit) return hit;
  const helpers: string[] = [];
  const pattern = /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\(\s*([A-Za-z_$][\w$]*)\s*\)|([A-Za-z_$][\w$]*))\s*=>\s*document\s*\.\s*getElementById\s*\(\s*([A-Za-z_$][\w$]*)\s*\)\s*(?=[,;]|$)/g;
  let tree: ReturnType<typeof parseScript> | null = null;
  for (const match of source.matchAll(pattern)) {
    if ((match[2] || match[3]) !== match[4]) continue;
    const start = match.index!;
    // AST 顶层声明才是可信别名；正则、注释和字符串中的伪声明均不认领。整份脚本只解析一次。
    tree ||= parseScript(source);
    const topLevel = tree.body.some(node =>
      node.type === "VariableDeclaration" && node.start === start,
    );
    if (topLevel) helpers.push(match[1]);
  }
  if (helperCache.size > 6) helperCache.clear();
  helperCache.set(source, helpers);
  return helpers;
}

function referencesId(source: string, id: string, helpers: string[] = []): boolean {
  if (source.includes(`#${id}`) ||
      source.includes(`getElementById('${id}')`) ||
      source.includes(`getElementById("${id}")`)) return true;
  if (new RegExp(`\\bgetElementById\\s*\\(\\s*(['"])${escapeRegExp(id)}\\1\\s*\\)`).test(source)) return true;
  return helpers.some(helper => {
    const name = escapeRegExp(helper);
    // Do not infer an alias through parameters, local declarations or nested
    // arrow callbacks that can shadow the trusted top-level binding.
    const params = source.slice(0, source.indexOf("{"));
    const identifier = new RegExp(`(^|[^\\w$])${name}(?![\\w$])`);
    if (identifier.test(params) ||
        new RegExp(`\\b(?:const|let|var|function|class)\\s+${name}(?![\\w$])`).test(source) ||
        new RegExp(`(?:\\([^)]*${name}[^)]*\\)|${name})\\s*=>`).test(source) ||
        /\b(?:function|catch)\s*\([^)]*\)/.test(source.slice(source.indexOf("{") + 1))) return false;
    if (new RegExp(`(^|[^\\w$.])${name}\\s*\\(\\s*(['"])${escapeRegExp(id)}\\2\\s*\\)`).test(source)) return true;
    // $('creator-panel-'+name) 也算绑定 creator-panel-basic，不能因为没写死完整 id 就整单重写。
    return [...source.matchAll(new RegExp(`(^|[^\\w$.])${name}\\s*\\(\\s*(['"])([\\w-]{6,})\\2\\s*\\+`, "g"))]
      .some(match => id.startsWith(match[3]) && id.length > match[3].length && /[-_]$/.test(match[3]));
  });
}

export function hasSelectedDynamicRenderer(html: string, authorizedSurfaceHtml: string): boolean {
  const ids = domIds(authorizedSurfaceHtml);
  try {
    return scripts(html).some(tag => {
      const helpers = idLookupHelpers(tag.body);
      return functions(tag.body).some(fn => ids.some(id => referencesId(fn.source, id, [...helpers, ...(fn.helpers || [])])));
    });
  } catch {
    return false;
  }
}

/**
 * Admit only changes to existing named render functions that target an ID in
 * the selected surface. Every byte outside those functions stays unchanged.
 * The caller merges the regular HTML surfaces separately, then applies this
 * verified script delta to that merged document.
 */
export function mergeAuthorizedDynamicScripts(input: {
  baseHtml: string;
  candidateHtml: string;
  mergedHtml: string;
  authorizedSurfaceHtml: string;
  /** Selected surfaces from the trusted base, before any nodes were removed. */
  authorizedBaseSurfaceHtml?: string;
  otherSurfaceHtml?: string;
  /** Only the workspace may grant creation of a previously absent surface. */
  allowNewSurfaceScripts?: boolean;
}): { html: string; changed: boolean } {
  const baseTags = scripts(input.baseHtml);
  const candidateTags = scripts(input.candidateHtml);
  const mergedTags = scripts(input.mergedHtml);
  const allowedIds = domIds(input.authorizedSurfaceHtml);
  const baseAllowedIds = domIds(input.authorizedBaseSurfaceHtml ?? input.authorizedSurfaceHtml);
  // New surfaces have no existing renderer to patch. Preserve their complete
  // state and initialization in a closure, and expose uniquely named handlers
  // so a new openModal/render function cannot replace another page's globals.
  if (input.allowNewSurfaceScripts && !input.authorizedBaseSurfaceHtml?.trim()) {
    const additions = candidateTags.filter(tag => !baseTags.some(base => base.body === tag.body));
    if (additions.length) {
      const source = additions.map(tag => tag.body).join("\n;\n");
      const tree = parseScript(source);
      const declared = tree.body.flatMap((node: any) => node.type === "FunctionDeclaration" && node.id ? [node.id.name] :
        node.type === "VariableDeclaration" ? node.declarations.filter((d: any) => d.id.type === "Identifier").map((d: any) => d.id.name) : []);
      const functionsDeclared = tree.body.flatMap((node: any) => node.type === "FunctionDeclaration" && node.id ? [node.id.name] :
        node.type === "VariableDeclaration" ? node.declarations.filter((d: any) => d.id.type === "Identifier" &&
          ["ArrowFunctionExpression", "FunctionExpression"].includes(d.init?.type)).map((d: any) => d.id.name) : []);
      const members: any[] = [], owned = new Set<string>();
      const memberName = (node: any) => node?.type === "MemberExpression" &&
        ["window", "globalThis"].includes(node.object?.name) ?
        (!node.computed ? node.property?.name : typeof node.property?.value === "string" ? node.property.value : undefined) : undefined;
      const visit = (node: any) => {
        if (!node || typeof node !== "object") return;
        if (node.type === "AssignmentExpression") {
          const name = memberName(node.left);
          if (name && /^[A-Za-z_$][\w$]*$/.test(name)) owned.add(name);
        }
        if (memberName(node)) members.push(node);
        for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === "object") visit(value);
      };
      visit(tree);
      // window.showToast / window.timer assignments are common authored code.
      // Convert their statically known properties to closure-local bindings,
      // rather than forbidding them or overwriting another page's globals.
      let localSource = source;
      for (const member of members.filter(node => owned.has(memberName(node))).sort((a,b) => b.start-a.start))
        localSource = localSource.slice(0, member.start) + memberName(member) + localSource.slice(member.end);
      const localDeclarations = [...owned].filter(name => !declared.includes(name));
      const names = [...new Set([...functionsDeclared, ...owned])];
      const foreignIds = domIds(input.otherSurfaceHtml || "").filter(id => !allowedIds.includes(id));
      if (foreignIds.some(id => referencesId(source, id))) throw new Error("新增页面脚本引用了其它页面，禁止覆盖");
      const prefix = "__pm_" + createHash("sha256").update(input.authorizedSurfaceHtml).digest("hex").slice(0, 12) + "_";
      const rewrite = (markup: string) => markup.replace(/\bon[a-z]+\s*=\s*(["'])([\s\S]*?)\1/gi, (attribute, quote, handler) => {
        let next = handler;
        for (const name of names) next = next.replace(new RegExp(`(?<![.\\w$])${escapeRegExp(name)}(?=\\s*\\()`, "g"), prefix + name);
        return attribute.replace(handler, next);
      });
      let html = input.mergedHtml;
      const authSurfaces = listPrototypeSurfacesDeep(input.authorizedSurfaceHtml);
      const roots = authSurfaces.filter(surface =>
        !authSurfaces.some(parent => parent.start < surface.start && parent.start + parent.html.length > surface.start));
      // 合并后属性/空白可能已规范化，不能要求整段 HTML 字节级相等；
      // 按稳定 id 回找合并稿中的活表面，避免误报「未找到授权页面」并触发整轮重跑。
      const liveRoots = roots.map((root) => {
        if (!root.id) {
          if (!html.includes(root.html)) {
            throw new Error("新增页面脚本未找到对应的授权页面");
          }
          const start = html.indexOf(root.html);
          return { root, start, html: root.html };
        }
        const live = listPrototypeSurfacesDeep(html).find(
          (surface) => surface.id === root.id && surface.kind === root.kind,
        );
        if (!live) throw new Error("新增页面脚本未找到对应的授权页面");
        return { root, start: live.start, html: live.html };
      }).sort((a, b) => b.start - a.start);
      // A sibling backdrop is an owned dependency, not a screen/modal/drawer.
      // Rewrite its inline handlers along with the panel before exporting only
      // namespaced functions. Otherwise the isolated preview calls closeModal
      // while the only available export is __pm_<scope>_closeModal.
      const backdropRoots: Array<{start:number;html:string}> = [];
      const collectBackdrops = (node:any) => {
        const attrs = new Map<string,string>((node.attrs||[]).map((a:any)=>[a.name,a.value]));
        const loc=node.sourceCodeLocation;
        if(loc?.endTag && allowedIds.includes(attrs.get('id')||'') &&
          /(?:^|\s)(?:modal-overlay|drawer-overlay)(?:\s|$)/.test(attrs.get('class')||'') &&
          !liveRoots.some(root=>loc.startOffset>=root.start&&loc.endOffset<=root.start+root.html.length)) {
          backdropRoots.push({start:loc.startOffset,html:html.slice(loc.startOffset,loc.endOffset)});
          return;
        }
        for(const child of node.childNodes||[])collectBackdrops(child);
      };
      collectBackdrops(parseHtml(html,{sourceCodeLocationInfo:true}));
      for (const live of [...liveRoots,...backdropRoots].sort((a,b)=>b.start-a.start)) {
        html = `${html.slice(0, live.start)}${rewrite(live.html)}${html.slice(live.start + live.html.length)}`;
      }
      const exports = names.map(name => `window.${prefix}${name} = ${name};`).join("\n");
      const body = `(function(){\n${localDeclarations.length ? "let " + localDeclarations.join(",") + ";" : ""}\n${rewrite(localSource)}\n${exports}\n})();`;
      try { new vm.Script(body); } catch { throw new Error("动态页面脚本语法校验失败"); }
      const surfaceId = allowedIds[0] || "";
      const tag = `<script data-pm-surface-id="${surfaceId.replace(/[&"<>]/g, c => ({"&":"&amp;", '"':"&quot;","<":"&lt;",">":"&gt;"}[c]!))}" data-pm-surface-script="${prefix}">\n${body}\n</script>`;
      html = /<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>/i, () => tag + "\n</body>") : html + "\n" + tag;
      return { html, changed: true };
    }
    return { html: input.mergedHtml, changed: false };
  }
  // Cleanup functions may still guard a removed node; the DOM-reference repair
  // runs after this merge. Such IDs must come from the selected base, never from
  // another surface or from an arbitrary candidate script.
  const cleanupIds = [...new Set([...baseAllowedIds, ...allowedIds])];
  if (baseTags.length !== candidateTags.length) {
    // Existing local modal scripts and newly bound overlays may be hoisted by
    // HTML normalization. Their normal surface merge owns them; this helper
    // only owns pre-existing global renderers for an authorized DOM target.
    const linkedGlobalRenderer = baseTags.some(tag =>
      functions(tag.body).some(fn => baseAllowedIds.some(id => referencesId(fn.source, id, [...idLookupHelpers(tag.body), ...(fn.helpers || [])]))),
    );
    if (linkedGlobalRenderer) {
      throw new Error("全局渲染脚本数量变化，无法安全合并动态页面修改");
    }
    return { html: input.mergedHtml, changed: false };
  }
  if (baseTags.every((tag, index) => tag.body === candidateTags[index].body)) {
    return { html: input.mergedHtml, changed: false };
  }
  const foreignIds = domIds(input.otherSurfaceHtml || "").filter(id => !baseAllowedIds.includes(id));
  let changed = false;
  const replacements: Array<{ tag: ScriptTag; body: string }> = [];
  for (let index = 0; index < baseTags.length; index += 1) {
    const before = baseTags[index].body;
    const after = candidateTags[index].body;
    if (before === after) continue;
    const matchingMerged = mergedTags.filter(tag => tag.body === before);
    if (matchingMerged.length !== 1) {
      throw new Error("正式稿中未唯一找到需修改的全局脚本");
    }
    const oldFunctions = functions(before);
    const newFunctions = functions(after);
    if (oldFunctions.length !== newFunctions.length ||
        oldFunctions.some((fn, i) => fn.name !== newFunctions[i].name)) {
      throw new Error("脚本函数结构变化，无法证明只修改所选页面");
    }
    const modified = oldFunctions.flatMap((fn, i) => fn.source === newFunctions[i].source ? [] : [{ before: fn, after: newFunctions[i] }]);
    if (!modified.length) throw new Error("脚本函数之外发生修改，超出所选页面范围");
    let restored = after;
    for (const pair of [...modified].reverse()) {
      restored = restored.slice(0, pair.after.start) + pair.before.source + restored.slice(pair.after.end);
    }
    if (restored !== before) throw new Error("脚本函数之外发生修改，超出所选页面范围");
    for (const pair of modified) {
      // Compare ownership against each revision, not a common surviving node.
      // E.g. clearErrors can move from a removed imageError to offerForm.
      if (!baseAllowedIds.some(id => referencesId(pair.before.source, id, [...idLookupHelpers(before), ...(pair.before.helpers || [])])) ||
          !cleanupIds.some(id => referencesId(pair.after.source, id, [...idLookupHelpers(after), ...(pair.after.helpers || [])]))) {
        throw new Error(`渲染函数 ${pair.before.name} 无法绑定到所选页面，禁止修改公共脚本`);
      }
      if (foreignIds.some(id => referencesId(pair.before.source, id, [...idLookupHelpers(before), ...(pair.before.helpers || [])]) || referencesId(pair.after.source, id, [...idLookupHelpers(after), ...(pair.after.helpers || [])]))) {
        throw new Error(`渲染函数 ${pair.before.name} 同时引用其它页面，禁止局部覆盖`);
      }
    }
    try { new vm.Script(after); } catch {
      throw new Error("动态页面脚本语法校验失败");
    }
    let mergedBody = matchingMerged[0].body;
    for (const pair of [...modified].reverse()) {
      const found = mergedBody.indexOf(pair.before.source);
      if (found < 0 || mergedBody.indexOf(pair.before.source, found + 1) >= 0) {
        throw new Error(`渲染函数 ${pair.before.name} 在正式脚本中未唯一匹配`);
      }
      mergedBody = mergedBody.slice(0, found) + pair.after.source + mergedBody.slice(found + pair.before.source.length);
    }
    replacements.push({ tag: matchingMerged[0], body: mergedBody });
    changed = true;
  }
  if (!changed) return { html: input.mergedHtml, changed: false };
  let html = input.mergedHtml;
  for (const replacement of replacements.sort((a, b) => b.tag.bodyStart - a.tag.bodyStart)) {
    html = html.slice(0, replacement.tag.bodyStart) + replacement.body + html.slice(replacement.tag.bodyEnd);
  }
  return { html, changed: true };
}

/**
 * 聊天稿若带了全局脚本，就把已绑定所选表面的函数合并进正式稿。
 * 只改了画面、没有交脚本时保持正式脚本不变。
 */
export function mergeRenderedSurfaceScripts(input: {
  baseHtml: string;
  candidateHtml: string;
  mergedHtml: string;
  authorizedSurfaceHtml: string;
}): { html: string; changed: boolean } {
  const authorized = input.authorizedSurfaceHtml.trim();
  if (!authorized || !hasSelectedDynamicRenderer(input.baseHtml, authorized) || !/<script\b/i.test(input.candidateHtml)) {
    return { html: input.mergedHtml, changed: false };
  }
  const authorizedIds = new Set(domIds(authorized));
  const others = listPrototypeSurfacesDeep(input.baseHtml)
    .filter(surface => !surface.id || !authorizedIds.has(surface.id))
    .map(surface => surface.html)
    .join("\n");
  const mergeInput = {
    baseHtml: input.baseHtml,
    candidateHtml: input.candidateHtml,
    mergedHtml: input.mergedHtml,
    authorizedSurfaceHtml: authorized,
    authorizedBaseSurfaceHtml: authorized,
    otherSurfaceHtml: others,
  };
  try {
    return mergeAuthorizedDynamicScripts(mergeInput);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // 模型只交回改过的函数时，不必把整份脚本再写一遍。
    if (!/全局渲染脚本数量变化|脚本函数结构变化|脚本函数之外发生修改/.test(message)) throw error;
    return spliceChangedRenderFunctions(mergeInput);
  }
}

function spliceChangedRenderFunctions(input: {
  baseHtml: string;
  candidateHtml: string;
  mergedHtml: string;
  authorizedSurfaceHtml: string;
  otherSurfaceHtml: string;
}): { html: string; changed: boolean } {
  const allowedIds = domIds(input.authorizedSurfaceHtml);
  const foreignIds = domIds(input.otherSurfaceHtml).filter(id => !allowedIds.includes(id));
  const baseFunctions = scripts(input.baseHtml).flatMap(tag => {
    const helpers = [...idLookupHelpers(tag.body)];
    return functions(tag.body).map(fn => ({ ...fn, helpers: [...helpers, ...(fn.helpers || [])] }));
  });
  const candidateFunctions = scripts(input.candidateHtml).flatMap(tag => {
    const helpers = [...idLookupHelpers(tag.body)];
    return functions(tag.body).map(fn => ({ ...fn, helpers: [...helpers, ...(fn.helpers || [])] }));
  });
  if (!candidateFunctions.length) {
    throw new Error("脚本函数结构变化，无法证明只修改所选页面");
  }
  let html = input.mergedHtml;
  let changed = false;
  for (const next of candidateFunctions) {
    const matches = baseFunctions.filter(fn => fn.name === next.name);
    // 回复里多出来的新函数先跳过。已有同名函数仍按原规则合并，不能因此整单重写。
    if (!matches.length) continue;
    if (matches.length !== 1) {
      throw new Error(`渲染函数 ${next.name} 无法绑定到所选页面，禁止修改公共脚本`);
    }
    const prev = matches[0];
    if (prev.source === next.source) continue;
    // 模型通常只交回函数体，不会把 const $ = getElementById 再写一遍。
    // 合并后这个别名仍在正式脚本里，所以沿用底稿里的别名判断归属。
    const afterHelpers = [...new Set([...prev.helpers, ...next.helpers])];
    if (!allowedIds.some(id => referencesId(prev.source, id, prev.helpers)) ||
        !allowedIds.some(id => referencesId(next.source, id, afterHelpers))) {
      throw new Error(`渲染函数 ${prev.name} 无法绑定到所选页面，禁止修改公共脚本`);
    }
    if (foreignIds.some(id => referencesId(prev.source, id, prev.helpers) || referencesId(next.source, id, afterHelpers))) {
      throw new Error(`渲染函数 ${prev.name} 同时引用其它页面，禁止局部覆盖`);
    }
    const found = html.indexOf(prev.source);
    if (found < 0 || html.indexOf(prev.source, found + 1) >= 0) {
      throw new Error(`渲染函数 ${prev.name} 在正式脚本中未唯一匹配`);
    }
    html = html.slice(0, found) + next.source + html.slice(found + prev.source.length);
    changed = true;
  }
  if (!changed) return { html: input.mergedHtml, changed: false };
  return { html, changed: true };
}

/** A rejected shared dispatcher must be restored, never authorized from its call sites. */
export function dynamicScriptRepairInstruction(reason: string): string {
 const match=reason.match(/渲染函数\s+([\w$]+)\s+(?:无法绑定到所选页面|同时引用其它页面)/);
 if(!match)return '';
 return `【公共脚本纠错】将函数 ${match[1]} 恢复为正式底稿中的原始源码，逐字保持其参数、函数体与全局调用不变。不能因所选页面调用了该函数就修改其公共实现。复用原有 openModal/closeModal 等入口，在授权页面或弹窗内修改 DOM、事件参数和字段；若需动态渲染，只修改已经直接绑定授权元素 ID 的现有函数。不要修改其它页面、全局选择器或公共调度逻辑。`;
}

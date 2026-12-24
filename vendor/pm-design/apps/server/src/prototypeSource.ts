import {prototypeHtmlDocuments,documentForSurface,replaceHtmlDocument} from '../../shared/prototypeHtmlDocuments.js';
import {normalizePrototypeNodeIds} from '../../web/src/prototypeNodeIdentity.js';
export {normalizePrototypeNodeIds} from '../../web/src/prototypeNodeIdentity.js';
import { DYNAMIC_TEXT_RUNTIME, type DynamicTextTarget, type PrototypeTextTarget } from "../../web/src/prototypeDynamicText.js";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parse, parseFragment, serialize } from "parse5";

import { PROJECTS_DIR } from "./config.js";

type Attr = { name: string; value: string };
type Node = {
  nodeName: string;
  tagName?: string;
  attrs?: Attr[];
  childNodes?: Node[];
  parentNode?: Node;
  value?: string;
};

export type PrototypeNodeOperation =
  | { op: "set_dynamic_text"; nodeId: string; text: string; target: DynamicTextTarget }
  | { op: "set_text"; nodeId: string; text: string; textTarget?: PrototypeTextTarget; planItemIds?: string[] }
  | {
      op: "set_attributes";
      nodeId: string;
      attributes: Record<string, string | null>;
      planItemIds?: string[];
    }
  | { op: "set_style"; nodeId: string; style: Record<string, string | null>; planItemIds?: string[] }
  | { op: "set_outer_html"; nodeId: string; html: string; planItemIds?: string[] }
  | { op: "remove_node"; nodeId: string; planItemIds?: string[] }
  | {
      op: "insert_before" | "insert_after" | "append_child";
      nodeId: string;
      html: string;
      planItemIds?: string[];
    };

export type PrototypeNodeOperationOptions = {
  normalizeBefore?: boolean;
  restampAfter?: boolean;
  /** 可视化编辑时只允许修改绑定到当前影响范围的表面。 */
  allowedSurfaceIds?: string[];
  allowedScopes?: string[];
};

const NODE_ID_ATTR = "data-pm-node-id";
const PROTECTED_ATTRIBUTES = new Set([
  "id",
  "data-parent-screen",
  "data-scope",
  "data-scope-id",
  "data-pm-id",
  "data-pm-block-id",
  "data-pm-mark-id",
  NODE_ID_ATTR,
]);
const NON_VISUAL_TAGS = new Set([
  "html",
  "head",
  "body",
  "style",
  "script",
  "link",
  "meta",
  "title",
  "template",
  "noscript",
]);

/**
 * 节点 ID 的兼容语法。
 *
 * 新稿由系统生成 pm-node / pm-path / pm-manual 前缀；历史原型还存在
 * pm-业务名-* 形式。这里只校验它是安全、有限长的 pm-* token，真正能否
 * 修改仍由 applyPrototypeNodeOperations 的“源码唯一命中 + 影响范围”校验决定。
 */
export function isValidPrototypeNodeId(value: unknown): boolean {
  const id = String(value || "").trim();
  return id.length > 3 && id.length <= 180 && /^pm-[A-Za-z0-9_-]+$/.test(id);
}


function attr(node: Node, name: string): string | null {
  return node.attrs?.find((item) => item.name === name)?.value ?? null;
}

function setAttr(node: Node, name: string, value: string) {
  node.attrs ||= [];
  const existing = node.attrs.find((item) => item.name === name);
  if (existing) existing.value = value;
  else node.attrs.push({ name, value });
}

function removeAttr(node: Node, name: string) {
  if (!node.attrs) return;
  node.attrs = node.attrs.filter((item) => item.name !== name);
}

function isElement(node: Node): boolean {
  return Boolean(node.tagName);
}

function parseSource(source: string): { root: Node; fragment: boolean } {
  const fragment = !/(?:<!doctype\s+html|<html\b)/i.test(source);
  return {
    root: (fragment ? parseFragment(source) : parse(source)) as unknown as Node,
    fragment,
  };
}

function serializeSource(root: Node): string {
  return serialize(root as never);
}


function findNodes(root: Node, nodeId: string): Node[] {
  const matches: Node[] = [];
  const visit = (node: Node) => {
    if (isElement(node) && attr(node, NODE_ID_ATTR) === nodeId) matches.push(node);
    for (const child of node.childNodes || []) visit(child);
  };
  visit(root);
  return matches;
}

function visibleNodeText(node: Node): string {
  if (node.nodeName === "#text") return node.value || "";
  const tag = String(node.tagName || "").toLowerCase();
  if (tag === "style" || tag === "script" || tag === "template") return "";
  return (node.childNodes || []).map(visibleNodeText).join(" ");
}

/**
 * 读取稳定节点在某一版正式源码中的可见文字。
 *
 * 返回 null 代表该 ID 在这一版不存在或不是唯一命中。操作回执会在每次节点补丁
 * 前后各读取一次，避免结构删除后的路径 ID 重排被误认为“节点仍然存在”。
 */
export function prototypeNodeText(source: string, nodeId: string): string | null {
  const id = String(nodeId || "").trim();
  if (!id) return null;
  const parsed = parseSource(String(source || ""));
  const matches = findNodes(parsed.root, id);
  if (matches.length !== 1) return null;
  return visibleNodeText(matches[0]!).replace(/\s+/g, " ").trim();
}

/**
 * 读取稳定节点的真实 HTML 属性，供结构化修改的事务回执验收使用。
 *
 * placeholder、title、aria-label 等用户可见文案不属于 DOM 可见文本节点；
 * 若只记录 prototypeNodeText，属性已经成功写入也会被最终验收误判为失败。
 */
export function prototypeNodeAttributes(
  source: string,
  nodeId: string,
): Record<string, string> | null {
  const id = String(nodeId || "").trim();
  if (!id) return null;
  const parsed = parseSource(String(source || ""));
  const matches = findNodes(parsed.root, id);
  if (matches.length !== 1) return null;
  return Object.fromEntries(
    (matches[0]!.attrs || []).map((item) => [item.name, item.value]),
  );
}

export type ScopedPrototypeTextRename = {
  from: string;
  to: string;
};

function normalizeScopeKey(value: string | null): string {
  return String(value || "")
    .replace(/\s+/g, "")
    .replace(/(?:页面|页)$/u, "")
    .toLowerCase();
}

function classTokens(node: Node): Set<string> {
  return new Set(
    String(attr(node, "class") || "")
      .split(/\s+/)
      .map((item) => item.trim())
      .filter(Boolean),
  );
}

function isPrototypeSurfaceNode(node: Node): boolean {
  const classes = classTokens(node);
  return classes.has("screen") || classes.has("modal") || classes.has("drawer");
}

function closestPrototypeSurface(node: Node): Node | null {
  let current: Node | undefined = node;
  while (current) {
    if (isPrototypeSurfaceNode(current)) return current;
    current = current.parentNode;
  }
  return null;
}

/** Imported shells can place their header beside a single screen. Never use
 * the active screen to authorize changes to a shared multi-page shell. */
function ownedShellSurface(target: Node): Node | null {
  for (let host = target.parentNode; host; host = host.parentNode) {
    if (["body", "html"].includes(host.tagName || "")) break;
    const classes = classTokens(host);
    if (!["app", "pm-page-shell", "layout-shell"].some(name => classes.has(name)) && !attr(host, "data-pm-shell")) continue;
    const screens: Node[] = [];
    const visit = (node: Node) => {
      if (classTokens(node).has("screen")) { screens.push(node); return; }
      if (["script", "style", "template"].includes(node.tagName || "")) return;
      for (const child of node.childNodes || []) visit(child);
    };
    visit(host);
    if (screens.length !== 1) return null;
    for (let parent: Node | undefined = screens[0]; parent; parent = parent.parentNode) {
      if (parent === target) return null;
      if (parent === host) break;
    }
    return screens[0]!;
  }
  return null;
}

function assertOperationTargetAllowed(
  target: Node,
  operation: PrototypeNodeOperation,
  options: PrototypeNodeOperationOptions,
) {
  const allowedIds = new Set(
    (options.allowedSurfaceIds || [])
      .map((item) => String(item || "").trim())
      .filter(Boolean),
  );
  const allowedScopes = new Set(
    (options.allowedScopes || [])
      .map((item) => normalizeScopeKey(String(item || "")))
      .filter(Boolean),
  );
  if (!allowedIds.size && !allowedScopes.size) return;

  let surface = closestPrototypeSurface(target) || ownedShellSurface(target);
  // Resolve an explicitly bound generic root or anonymous child by ancestry,
  // without adding classes/IDs/scope attributes to the authored document.
  if(!surface||(!attr(surface,'id')&&!attr(surface,'data-scope')&&!attr(surface,'data-parent-screen')&&!attr(surface,'data-host-screen'))){
    for(let n:Node|undefined=target;n;n=n.parentNode){
      const id=attr(n,'id')||'';if(allowedIds.has(id)){surface=n;break;}
      if(isPrototypeSurfaceNode(n)&&(id||attr(n,'data-scope')))break;
    }
  }
  if (!surface) throw new Error("目标节点不在可编辑的原型页面或弹窗内");
  const surfaceId = String(attr(surface, "id") || "").trim();
  const parentSurfaceId = String(
    attr(surface, "data-parent-screen") ||
      attr(surface, "data-host-screen") ||
      "",
  ).trim();
  const surfaceScope = normalizeScopeKey(attr(surface, "data-scope"));
  const allowed = allowedIds.size
    ? Boolean(
        (surfaceId && allowedIds.has(surfaceId)) ||
          (parentSurfaceId && allowedIds.has(parentSurfaceId)),
      )
    : Boolean(surfaceScope && allowedScopes.has(surfaceScope));
  if (!allowed) throw new Error("目标节点不属于当前影响范围");

  // 第一版可视化编辑只处理表面内部字段；禁止借删除/插入操作改写整屏根节点。
  if (surface === target && operation.op !== "set_style" && (operation.op !== "set_attributes" || Object.keys(operation.attributes).some(name=>!["title","aria-label"].includes(name))) && operation.op !== "set_dynamic_text" && !(operation.op === "set_text" && operation.textTarget)) {
    throw new Error(`不能通过 ${operation.op} 修改页面或弹窗根节点`);
  }
  const tag = String(target.tagName || "").toLowerCase();
  if (NON_VISUAL_TAGS.has(tag)) {
    throw new Error(`不能可视化编辑 ${tag || "非可视"} 节点`);
  }
  if (
    operation.op === "set_text" &&
    !operation.textTarget &&
    !isRequiredTextLabel(target) &&
    !(target.childNodes || []).some(child => child.nodeName === "#text" && child.value?.trim()) &&
    (target.childNodes || []).some(
      (child) =>
        Boolean(child.tagName) &&
        !NON_VISUAL_TAGS.has(String(child.tagName).toLowerCase()),
    )
  ) {
    throw new Error("请选择需要修改的具体文字，系统会保留该区域的子组件");
  }
}

/**
 * 在授权 screen/modal/drawer 的可见文本节点内做确定性改名。
 * 仅供 Agent 未写文件时的简单文案兜底；不会触碰属性、脚本、样式或其它表面。
 */
export function applyScopedPrototypeTextRenames(
  source: string,
  renames: ScopedPrototypeTextRename[],
  options: { allowedScopes?: string[]; allowedSurfaceIds?: string[] },
): { ok: true; html: string; changed: boolean; replacements: number } | { ok: false; html: string; reason: string } {
  const original = String(source || "");
  try {
    const parsed = parseSource(original);
    const allowedIds = new Set(
      (options.allowedSurfaceIds || []).map(String).map((item) => item.trim()).filter(Boolean),
    );
    const allowedScopes = new Set(
      (options.allowedScopes || []).map((item) => normalizeScopeKey(String(item))),
    );
    if (!allowedIds.size && !allowedScopes.size) {
      throw new Error("确定性文案替换缺少授权表面");
    }

    const textNodes: Node[] = [];
    const visit = (node: Node, inheritedAuthorised: boolean) => {
      let authorised = inheritedAuthorised;
      if (isElement(node) && isPrototypeSurfaceNode(node)) {
        const id = attr(node, "id")?.trim() || "";
        const scope = normalizeScopeKey(attr(node, "data-scope"));
        // 遇到新的 surface 必须重新判权，不能因嵌套在授权 screen 内而放行未选弹窗。
        authorised = Boolean(
          (id && allowedIds.has(id)) || (scope && allowedScopes.has(scope)),
        );
      }
      if (node.nodeName === "#text" && authorised) {
        textNodes.push(node);
        return;
      }
      const tag = String(node.tagName || "").toLowerCase();
      // 完整文档由 parse5 包装为 html/head/body。html 与 body 是遍历容器，
      // 不能像 style/script 一样提前截断，否则文件级源码兜底永远看不到正文。
      if (
        tag === "head" ||
        tag === "style" ||
        tag === "script" ||
        tag === "template" ||
        tag === "noscript"
      ) {
        return;
      }
      for (const child of node.childNodes || []) visit(child, authorised);
    };
    visit(parsed.root, false);

    const normalizedRenames = renames
      .map((item) => ({ from: String(item.from || "").trim(), to: String(item.to || "").trim() }))
      .filter((item) => item.from.length >= 2 && item.to && item.from !== item.to);
    if (!normalizedRenames.length) throw new Error("没有可执行的文案改名");

    let replacements = 0;
    for (const rename of normalizedRenames) {
      const visible = textNodes.map((node) => node.value || "").join("\n");
      let anchor = visible.includes(rename.from) ? rename.from : "";
      if (!anchor) {
        // “列表操作查看会话改为…”这类自然语言带有位置前缀；只在授权表面
        // 内选取最长可见后缀，避免把“列表操作”误当成 UI 文案。
        const chars = Array.from(rename.from);
        for (let index = 1; index <= chars.length - 2; index += 1) {
          const suffix = chars.slice(index).join("").trim();
          if (suffix.length >= 2 && visible.includes(suffix)) {
            anchor = suffix;
            break;
          }
        }
      }
      if (!anchor) {
        throw new Error(`授权表面中找不到待改文案“${rename.from}”`);
      }
      let matched = 0;
      for (const node of textNodes) {
        const before = node.value || "";
        if (!before.includes(anchor)) continue;
        const parts = before.split(anchor);
        matched += Math.max(0, parts.length - 1);
        node.value = parts.join(rename.to);
      }
      if (!matched) throw new Error(`待改文案“${anchor}”未命中可见文本节点`);
      replacements += matched;
    }

    const html = serializeSource(parsed.root);
    return { ok: true, html, changed: html !== original, replacements };
  } catch (error) {
    return {
      ok: false,
      html: original,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

function fragmentElements(html: string, context?: Node): Node[] {
  const root = (context?.tagName
    ? parseFragment(context as never, String(html || ""), {})
    : parseFragment(String(html || ""))) as unknown as Node;
  const meaningful = (root.childNodes || []).filter(
    (node) => isElement(node) || (node.nodeName === "#text" && node.value?.trim()),
  );
  if (!meaningful.length || meaningful.some((node) => !isElement(node))) {
    throw new Error("源码片段必须包含 HTML 根节点，不能只有文字");
  }
  return meaningful;
}

function adopt(nodes: Node[], parent: Node) {
  for (const node of nodes) node.parentNode = parent;
}

function replaceChild(parent: Node, before: Node, replacements: Node[]) {
  const index = (parent.childNodes || []).indexOf(before);
  if (index < 0) throw new Error("目标节点已脱离源码树");
  adopt(replacements, parent);
  parent.childNodes!.splice(index, 1, ...replacements);
}

function stableAttributes(node: Node): Attr[] {
  return (node.attrs || []).filter((item) => PROTECTED_ATTRIBUTES.has(item.name));
}

function validateAndInheritIdentity(before: Node, after: Node) {
  for (const item of stableAttributes(before)) {
    // The matched stable node determines identity. Scope labels and directory
    // markers are authoritative metadata from the formal source, never a reason
    // to reject an otherwise valid replacement or to transfer its ownership.
    if (item.name === "data-scope" || item.name === "data-scope-id") {
      setAttr(after, item.name, item.value);
      continue;
    }
    const actual = attr(after, item.name);
    if (actual != null && actual !== item.value) {
      throw new Error(`替换源码修改了稳定属性 ${item.name}`);
    }
    if (actual == null) setAttr(after, item.name, item.value);
  }
}

export function normalizePrototypeStyleName(value: string): string {
  const name=value.trim();
  if(name.startsWith('--')) return name;
  if(name===name.toUpperCase()) return name.toLowerCase();
  return name.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase()).replace(/^ms-/,'-ms-');
}

function keepAddedTableActionsVisible(node: Node) {
  let cell: Node | undefined=node;
  while(cell && cell.tagName!=='td' && cell.tagName!=='th') cell=cell.parentNode;
  if(!cell || cell.tagName==='th') return;
  const controls=(cell.childNodes || []).filter(child=>['button','a'].includes(child.tagName || ''));
  if(controls.length<2) return;
  const style=parseStyle(attr(cell,'style'));
  style.set('white-space','normal');
  setAttr(cell,'style',serializeStyle(style));
}

function parseStyle(value: string | null): Map<string, string> {
  const result = new Map<string, string>();
  for (const item of String(value || "").split(";")) {
    const at = item.indexOf(":");
    if (at <= 0) continue;
    const name = item.slice(0, at).trim().toLowerCase();
    const val = item.slice(at + 1).trim();
    if (name && val) result.set(name, val);
  }
  return result;
}

function serializeStyle(style: Map<string, string>): string {
  return [...style.entries()].map(([name, value]) => `${name}: ${value}`).join("; ");
}

/** 必填标记不是子组件；编辑标签文字时保留其节点和样式。 */
function isRequiredTextLabel(node: Node): boolean {
  const elements = (node.childNodes || []).filter(child => child.tagName);
  return node.tagName === "label" && elements.length > 0 && elements.every(child =>
    child.tagName === "span" && (child.childNodes || []).every(n => n.nodeName === "#text") &&
    (child.childNodes || []).map(n => n.value || "").join("").trim() === "*"
  );
}

/** 在 parse5 DOM 上执行节点级源码补丁；任一操作失败则返回原文，不产生半成品。 */
export function applyPrototypeNodeOperations(
  source: string,
  operations: PrototypeNodeOperation[],
  options: PrototypeNodeOperationOptions = {},
): { ok: true; html: string; changed: boolean } | { ok: false; html: string; reason: string } {
  const original = String(source || "");
  const documents=prototypeHtmlDocuments(original);
  if(documents){
    const target=documentForSurface(documents,options.allowedSurfaceIds?.[0]);
    if(!target)return {ok:false,html:source,reason:'未找到原型文档'};
    const applied=applyPrototypeNodeOperations(target.html,operations,{...options,normalizeBefore:true,allowedSurfaceIds:[],allowedScopes:[]});
    return applied.ok?{...applied,html:replaceHtmlDocument(original,target.id,applied.html)}:{...applied,html:source};
  }
  try {
    const working =
      options?.normalizeBefore === false
        ? original
        : normalizePrototypeNodeIds(original).html;
    const parsed = parseSource(working);
    let matchedOperation = false;
    for (const operation of operations) {
      const matches = findNodes(parsed.root, operation.nodeId);
      // Process the entire batch: an absent target is skipped, not a reason
      // to abandon later edits. Ambiguous matches still fail atomically.
      if (matches.length === 0) continue;
      if (matches.length !== 1) {
        throw new Error(`节点 ${operation.nodeId} 命中 ${matches.length} 次，无法安全编辑`);
      }
      matchedOperation = true;
      const target = matches[0]!;
      assertOperationTargetAllowed(target, operation, options);
      if (operation.op === "set_dynamic_text") {
        const locator = operation.target;
        if (!locator || !Array.isArray(locator.path) || !locator.path.length || locator.path.length > 40 ||
            !locator.path.every(i => Number.isInteger(i) && i >= 0 && i < 10000) ||
            !/^[a-z][a-z0-9-]{0,60}$/.test(locator.tag) || NON_VISUAL_TAGS.has(locator.tag) ||
            typeof locator.originalText !== "string" || locator.originalText.length > 5000 ||
            (locator.textPath !== undefined && !validTextPath(locator.textPath)) ||
            typeof operation.text !== "string" || operation.text.length > 5000) {
          throw new Error("动态文字定位无效");
        }
        const rules = JSON.parse(attr(target, "data-pm-text-overrides") || "[]") as Array<DynamicTextTarget & { text: string }>;
        const previous = rules.find(rule => JSON.stringify([rule.path, rule.textPath]) === JSON.stringify([locator.path, locator.textPath]));
        const next = rules.filter(rule => JSON.stringify([rule.path, rule.textPath]) !== JSON.stringify([locator.path, locator.textPath]));
        next.push({ ...locator, originalText: previous?.originalText ?? locator.originalText, text: operation.text });
        setAttr(target, "data-pm-text-overrides", JSON.stringify(next));
      } else if (operation.op === "set_text") {
        let styleTarget = target;
        const text: Node = { nodeName: "#text", value: operation.text, parentNode: target };
        if (operation.textTarget) {
          const locator = operation.textTarget;
          if (!validTextPath(locator.path) || typeof locator.originalText !== "string") throw new Error("文字定位无效");
          let leaf: Node | undefined = target;
          for (const index of locator.path) {
            if (leaf && ["script", "style", "template", "noscript"].includes(leaf.tagName || "")) throw new Error("不能编辑非界面文字");
            leaf = leaf?.childNodes?.[index];
          }
          if (!leaf || leaf.nodeName !== "#text" || leaf.value !== locator.originalText) throw new Error("文字内容已变化，请重新选择后修改");
          if (leaf.parentNode) assertOperationTargetAllowed(leaf.parentNode, operation, options);
          leaf.value = operation.text;
          styleTarget = leaf.parentNode || target;
        } else if (isRequiredTextLabel(target) || (target.childNodes || []).some(child => child.tagName)) {
          let inserted = false;
          target.childNodes = (target.childNodes || []).flatMap(child => {
            if (child.nodeName !== "#text") return [child];
            if (inserted) return [];
            inserted = true;
            return [text];
          });
          if (!inserted) target.childNodes.push(text);
        } else target.childNodes = [text];
        if (operation.text.includes("\n")) {
          const style = parseStyle(attr(styleTarget, "style"));
          style.set("white-space", "pre-wrap !important");
          setAttr(styleTarget, "style", serializeStyle(style));
        }
      } else if (operation.op === "set_attributes") {
        for (const [name, value] of Object.entries(operation.attributes)) {
          const normalizedName = name.trim().toLowerCase();
          if (!normalizedName || PROTECTED_ATTRIBUTES.has(normalizedName)) {
            // Repeating the canonical identity is an idempotent operation,
            // not an attempt to rename the target node.
            if (normalizedName && (value == null ? null : String(value)) === attr(target, normalizedName)) continue;
            throw new Error(`不能通过 set_attributes 修改稳定属性 ${name}`);
          }
          if (value == null) removeAttr(target, normalizedName);
          else setAttr(target, normalizedName, String(value));
          if (normalizedName === "value" && target.tagName === "textarea") {
            // A textarea's persisted value is its text, not a value attribute.
            target.childNodes = [{ nodeName: "#text", value: value == null ? "" : String(value), parentNode: target }];
            removeAttr(target, "value");
          }
        }
      } else if (operation.op === "set_style") {
        const style = parseStyle(attr(target, "style"));
        for (const [name, value] of Object.entries(operation.style)) {
          const normalizedName = normalizePrototypeStyleName(name);
          if (!normalizedName) continue;
          if (value == null) style.delete(normalizedName);
          else style.set(normalizedName, String(value).trim());
        }
        const next = serializeStyle(style);
        if (next) setAttr(target, "style", next);
        else removeAttr(target, "style");
      } else if (operation.op === "set_outer_html") {
        let nodes = fragmentElements(operation.html, target.parentNode);
        // Some API models supply a cell's contents as outerHTML. Preserve the
        // table cell and its identity; never insert loose buttons under a tr.
        if (['td','th'].includes(target.tagName || '') &&
            nodes.every(node=>['button','a','span','div','label','input','select','textarea','p','strong','em','small','br','i','b'].includes(node.tagName || ''))) {
          const replacement={...target,attrs:(target.attrs||[]).map(a=>({...a})),childNodes:nodes};
          adopt(nodes,replacement);
          nodes=[replacement];
        }
        if (nodes.length !== 1) throw new Error("set_outer_html 必须返回单一根节点；替换表格单元格时必须包含原 td/th 根标签，多个按钮请放在该根标签内部");
        const replacement = nodes[0]!;
        validateAndInheritIdentity(target, replacement);
        if (!target.parentNode) throw new Error("不能替换源码文档根节点");
        replaceChild(target.parentNode, target, [replacement]);
        keepAddedTableActionsVisible(replacement);
      } else if (operation.op === "remove_node") {
        if (!target.parentNode) throw new Error("不能删除源码文档根节点");
        replaceChild(target.parentNode, target, []);
      } else if (operation.op === "append_child") {
        const nodes = fragmentElements(operation.html, target);
        target.childNodes ||= [];
        adopt(nodes, target);
        target.childNodes.push(...nodes);
        keepAddedTableActionsVisible(target);
      } else {
        if (!target.parentNode) throw new Error("不能在源码文档根节点旁插入内容");
        const nodes = fragmentElements(operation.html, target.parentNode);
        const siblings = target.parentNode.childNodes || [];
        const at = siblings.indexOf(target);
        adopt(nodes, target.parentNode);
        siblings.splice(operation.op === "insert_before" ? at : at + 1, 0, ...nodes);
        keepAddedTableActionsVisible(target);
      }
    }
    if (operations.some(operation => operation.op === "set_dynamic_text")) {
      // Persist the small replay runtime with the prototype so reloads, library
      // imports and exported previews retain edits after the author's rerenders.
      const ensureRuntime = (node: Node): boolean => {
        if (attr(node, "id") === "pm-dynamic-text-runtime") {
          node.childNodes = [{ nodeName: "#text", value: DYNAMIC_TEXT_RUNTIME, parentNode: node }];
          return true;
        }
        return (node.childNodes || []).some(ensureRuntime);
      };
      if (!ensureRuntime(parsed.root)) {
        const findBody = (node: Node): Node | undefined => node.tagName === "body" ? node :
          (node.childNodes || []).map(findBody).find(Boolean);
        const host = findBody(parsed.root) || parsed.root;
        const nodes = fragmentElements(`<script id="pm-dynamic-text-runtime">${DYNAMIC_TEXT_RUNTIME}</script>`);
        adopt(nodes, host);
        host.childNodes ||= [];
        host.childNodes.push(...nodes);
      }
    }
    if (!matchedOperation) return { ok: true, html: original, changed: false };
    const serialized = serializeSource(parsed.root);
    const restamped =
      options?.restampAfter === false
        ? serialized
        : normalizePrototypeNodeIds(serialized).html;
    return { ok: true, html: restamped, changed: restamped !== original };
  } catch (error) {
    return {
      ok: false,
      html: original,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

function validTextPath(path: unknown): path is number[] {
  return Array.isArray(path) && path.length > 0 && path.length <= 80 && path.every(index => Number.isInteger(index) && index >= 0 && index < 10000);
}

export type PrototypeSourceVersion = {
  id: string;
  revision: number;
  digest: string;
  parentDigest: string | null;
  createdAt: string;
  actorId: string | null;
  reason: string;
  file: string;
};

type PrototypeSourceManifest = {
  format: 1;
  currentRevision: number;
  currentDigest: string;
  versions: PrototypeSourceVersion[];
};

/** 源码级历史只用于细粒度撤销；正式历史由 versions 长期保存。 */
export const MAX_PROTOTYPE_SOURCE_VERSIONS = 100;
export const MAX_PROTOTYPE_SOURCE_HISTORY_BYTES = 100 * 1024 * 1024;
const MIN_PROTOTYPE_SOURCE_VERSIONS = 10;

function selectRetainedSourceVersions(
  versions: PrototypeSourceVersion[],
  historyDir: string,
): PrototypeSourceVersion[] {
  const retained: PrototypeSourceVersion[] = [];
  let bytes = 0;
  for (const version of [...versions].reverse()) {
    if (retained.length >= MAX_PROTOTYPE_SOURCE_VERSIONS) break;
    let size = 0;
    try { size = fs.statSync(path.join(historyDir, path.basename(version.file))).size; } catch { /* ignore */ }
    if (
      retained.length >= MIN_PROTOTYPE_SOURCE_VERSIONS &&
      bytes + size > MAX_PROTOTYPE_SOURCE_HISTORY_BYTES
    ) break;
    retained.push(version);
    bytes += size;
  }
  return retained.reverse();
}

function pruneProjectPrototypeSourceHistory(projectId: string): number {
  let removed = 0;
    const paths = sourcePaths(projectId);
    if (!fs.existsSync(paths.manifest)) return 0;
    try {
      const manifest = JSON.parse(fs.readFileSync(paths.manifest, "utf8")) as PrototypeSourceManifest;
      const retained = selectRetainedSourceVersions(manifest.versions || [], paths.history);
      const retainedFiles = new Set(retained.map((item) => path.basename(item.file)));
      for (const name of fs.readdirSync(paths.history)) {
        if (!/^r.+\.html$/.test(name) || retainedFiles.has(name)) continue;
        fs.unlinkSync(path.join(paths.history, name));
        removed += 1;
      }
      if (retained.length !== (manifest.versions || []).length) {
        atomicWrite(paths.manifest, `${JSON.stringify({ ...manifest, versions: retained }, null, 2)}\n`);
      }
    } catch { /* 单个历史目录损坏不影响其他项目 */ }
  return removed;
}

export function pruneAllPrototypeSourceHistories(): { removed: number } {
  let removed = 0;
  if (!fs.existsSync(PROJECTS_DIR)) return {removed};
  for (const projectId of fs.readdirSync(PROJECTS_DIR)) removed += pruneProjectPrototypeSourceHistory(projectId);
  return {removed};
}

/** Keep per-project mutations atomic, but serve pending requests between projects. */
export async function prunePrototypeSourceHistoriesInBackground(): Promise<{removed:number}> {
  let projectIds:string[];
  try { projectIds = await fs.promises.readdir(PROJECTS_DIR); } catch { return {removed:0}; }
  let removed = 0;
  for (const projectId of projectIds) {
    await new Promise<void>(resolve => setImmediate(resolve));
    removed += pruneProjectPrototypeSourceHistory(projectId);
  }
  return {removed};
}

function atomicWrite(target: string, content: string) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporary, content);
  fs.renameSync(temporary, target);
}

function sourcePaths(projectId: string) {
  const project = path.join(PROJECTS_DIR, projectId);
  const history = path.join(project, ".prototype-source");
  return {
    source: path.join(project, "prototype.html"),
    history,
    manifest: path.join(history, "manifest.json"),
  };
}

export function commitPrototypeSourceFile(input: {
  projectId: string;
  html: string;
  revision: number;
  actorId?: string | null;
  reason?: string;
}): { html: string; version: PrototypeSourceVersion | null } {
  // Preserve exactly what the save pipeline accepted, including its digest seal.
  const normalized = input.html;
  const paths = sourcePaths(input.projectId);
  let manifest: PrototypeSourceManifest = {
    format: 1,
    currentRevision: 0,
    currentDigest: "",
    versions: [],
  };
  try {
    manifest = JSON.parse(fs.readFileSync(paths.manifest, "utf8")) as PrototypeSourceManifest;
  } catch {
    // 首次迁移：prototype.html 会在下面成为第一个受管版本。
  }
  const sourceDigest = createHash("sha256").update(normalized).digest("hex");
  if (
    manifest.currentDigest === sourceDigest &&
    manifest.currentRevision === input.revision
  ) {
    atomicWrite(paths.source, normalized);
    return { html: normalized, version: null };
  }
  const createdAt = new Date().toISOString();
  const id = `r${input.revision}-${createdAt.replace(/[^0-9]/g, "").slice(0, 17)}-${sourceDigest.slice(0, 8)}`;
  const filename = `${id}.html`;
  const version: PrototypeSourceVersion = {
    id,
    revision: input.revision,
    digest: sourceDigest,
    parentDigest: manifest.currentDigest || null,
    createdAt,
    actorId: input.actorId || null,
    reason: input.reason || "prototype-write",
    file: filename,
  };
  atomicWrite(path.join(paths.history, filename), normalized);
  atomicWrite(paths.source, normalized);
  const allVersions = [...(manifest.versions || []), version];
  const retainedVersions = selectRetainedSourceVersions(allVersions, paths.history);
  const retainedFiles = new Set(retainedVersions.map((item) => item.file));
  for (const stale of allVersions) {
    if (retainedFiles.has(stale.file)) continue;
    try {
      fs.unlinkSync(path.join(paths.history, path.basename(stale.file)));
    } catch { /* 已不存在时无需阻断正式原型保存 */ }
  }
  manifest = {
    format: 1,
    currentRevision: input.revision,
    currentDigest: sourceDigest,
    versions: retainedVersions,
  };
  atomicWrite(paths.manifest, `${JSON.stringify(manifest, null, 2)}\n`);
  return { html: normalized, version };
}

export function listPrototypeSourceVersions(projectId: string): PrototypeSourceVersion[] {
  try {
    const manifest = JSON.parse(
      fs.readFileSync(sourcePaths(projectId).manifest, "utf8"),
    ) as PrototypeSourceManifest;
    return [...(manifest.versions || [])].reverse();
  } catch {
    return [];
  }
}

/**
 * 读取受 manifest 管理的当前源码。只有 revision 与 digest 同时吻合才采用；
 * 临时文件、人工写坏或未完成的覆盖不会进入正式预览。
 */
export function readCanonicalPrototypeSource(
  projectId: string,
  expectedRevision: number,
): string | null {
  const paths = sourcePaths(projectId);
  try {
    const manifest = JSON.parse(
      fs.readFileSync(paths.manifest, "utf8"),
    ) as PrototypeSourceManifest;
    if (manifest.currentRevision !== expectedRevision || !manifest.currentDigest) {
      return null;
    }
    const html = fs.readFileSync(paths.source, "utf8");
    const actual = createHash("sha256").update(html).digest("hex");
    return actual === manifest.currentDigest ? html : null;
  } catch {
    return null;
  }
}

export function readPrototypeSourceVersion(projectId: string, versionId: string): string | null {
  const paths = sourcePaths(projectId);
  const version = listPrototypeSourceVersions(projectId).find((item) => item.id === versionId);
  if (!version || path.basename(version.file) !== version.file) return null;
  try {
    return fs.readFileSync(path.join(paths.history, version.file), "utf8");
  } catch {
    return null;
  }
}

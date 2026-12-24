import {readHtmlDocuments,writeHtmlDocuments} from '../../shared/prototypeHtmlDocuments.js';
import type {PrototypePagePlan} from '../../shared/prototypePagePlan.js';
import {parseBoard} from '../../shared/board.js';
import {listPrdSections} from './prdMerge.js';
/** 项目级：影响范围 ↔ PRD ↔ 原型 手动绑定 */

import {
  buildImpactScopes,
  hasPrdImpactScopeSection,
  parsePrdPageScopes,
  repairScreenScopeBindings,
} from "../../web/src/impactScope.ts";
import {
  ensureStudioDocumentPages,
  isStudioDocumentPage,
  isStudioPageKind,
  type StudioPageKind,
} from "../../web/src/studioPages.ts";
import { createHash } from "node:crypto";
import { parseImpactScopeTitles } from "./impactScopes.js";
import { listPrototypeSurfacesDeep } from "./prototypeSafety.js";

export type ScopeBindingSurfaceKind = "screen" | "modal" | "drawer";

export type ScopeBinding = {
  directoryConfirmed?: boolean;
  scopeId: string;
  title: string;
  /** 覆盖 PRD 章节标题（与 ## / ### 标题对齐） */
  prdTitle?: string | null;
  /** 覆盖原型表面类型 */
  surfaceKind?: ScopeBindingSurfaceKind | null;
  /** 覆盖原型表面 id（.screen / .modal / .drawer 的 id） */
  surfaceId?: string | null;
  /** 用户是否手动指定过（为 true 时优先于自动匹配） */
  manual: boolean;
  /** 目录来源 */
  source?: "requirements" | "manual";
  parentScreenId?: string | null;
  /** 搭建器区块 JSON */
  blocks?: unknown[];
  /** 图片转原型时填写的需求描述（生成 PRD 用） */
  brief?: string | null;
  /** 端类型 */
  platform?: "web" | "mobile" | null;
  /** 原型创作模式；ai = AI 绘制，manual = 手动拖拽。 */
  prototypeMode?: "ai" | "manual" | null;
  /**
   * 左侧「页面」类型。空着就是原来的影响范围。
   * background = 需求背景，flowchart = 流程图，mindmap = 思维导图。
   */
  pageKind?: StudioPageKind | null;
  /** 流程图 / 思维导图 / 手建需求背景的正文。需求背景若来自需求分析则为空，直接读需求分析。 */
  pageContent?: string | null;
  /** 自动页面的稳定标记，避免重复新建 */
  assetKey?: string | null;
};

export type ScopeBindingsDoc = {
  revision: number;
  bindings: ScopeBinding[];
  /** 左侧影响范围目录顺序（scopeId 列表） */
  navOrder: string[];
  updatedAt: string;
};

export type ScopeNavigationLabelEdit = { from: string; to: string };

/**
 * 将已经在正式 HTML 中成功执行的导航改名同步到搭建器元数据。
 *
 * 系统组件页预览会用 bindings.blocks 重绘侧栏；若只改 HTML、不改 bindings，
 * 旧菜单会覆盖新源码，形成“数据库已保存、页面看起来没改”的假成功。
 * 这里只处理本轮授权 surface 下、标题精确命中的 menu block，不做模糊匹配。
 */
export function applyNavigationLabelEditsToBindings(
  bindings: ScopeBinding[],
  edits: ScopeNavigationLabelEdit[],
  targetSurfaceIds: string[],
): { bindings: ScopeBinding[]; changed: boolean; applied: ScopeNavigationLabelEdit[] } {
  const targets = new Set(
    targetSurfaceIds.map((id) => String(id || "").trim()).filter(Boolean),
  );
  const normalizedEdits = edits
    .map((edit) => ({
      from: String(edit.from || "").trim(),
      to: String(edit.to || "").trim(),
    }))
    .filter((edit) => edit.from && edit.to && edit.from !== edit.to);
  if (!targets.size || !normalizedEdits.length) {
    return { bindings, changed: false, applied: [] };
  }

  let changed = false;
  const applied: ScopeNavigationLabelEdit[] = [];
  const next = bindings.map((binding) => {
    if (!targets.has(String(binding.surfaceId || "").trim())) return binding;
    let bindingChanged = false;
    const blocks = (binding.blocks || []).map((block) => {
      if (!block || typeof block !== "object") return block;
      const item = block as Record<string, unknown>;
      if (item.type !== "menu") return block;
      const title = String(item.title || "").trim();
      const edit = normalizedEdits.find((candidate) => candidate.from === title);
      if (!edit) return block;
      bindingChanged = true;
      changed = true;
      if (!applied.some((hit) => hit.from === edit.from && hit.to === edit.to)) {
        applied.push(edit);
      }
      return { ...item, title: edit.to };
    });
    return bindingChanged ? { ...binding, blocks } : binding;
  });
  return { bindings: next, changed, applied };
}

function isSurfaceKind(v: unknown): v is ScopeBindingSurfaceKind {
  return v === "screen" || v === "modal" || v === "drawer";
}

export function normalizeBindings(raw: unknown): ScopeBinding[] {
  if (!Array.isArray(raw)) return [];
  const out: ScopeBinding[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const scopeId = String(o.scopeId || "").trim();
    const title = String(o.title || "").trim();
    if (!scopeId || !title) continue;
    if (seen.has(scopeId)) continue;
    seen.add(scopeId);
    const source =
      o.source === "manual" || o.source === "requirements"
        ? o.source
        : undefined;
    let pageKind:StudioPageKind|null=isStudioPageKind(o.pageKind)?o.pageKind:null;
    // Older running servers preserved the payload but erased the new page kind.
    if(!pageKind&&/^page-manual-board-/.test(scopeId)&&typeof o.pageContent==='string'){
      try{parseBoard(o.pageContent);pageKind='board';}catch{/* Never infer a board from an unrelated or invalid payload. */}
    }
    out.push({
      scopeId,
      title,
      ...(o.directoryConfirmed===true?{directoryConfirmed:true}:{}),
      prdTitle:
        o.prdTitle == null || o.prdTitle === ""
          ? null
          : String(o.prdTitle).trim(),
      surfaceKind: isSurfaceKind(o.surfaceKind) ? o.surfaceKind : null,
      surfaceId:
        o.surfaceId == null || o.surfaceId === ""
          ? null
          : String(o.surfaceId).trim(),
      manual: Boolean(o.manual) || source === "manual",
      source,
      parentScreenId:
        o.parentScreenId == null || o.parentScreenId === ""
          ? null
          : String(o.parentScreenId).trim(),
      blocks: Array.isArray(o.blocks) ? o.blocks : undefined,
      brief:
        o.brief == null || o.brief === ""
          ? null
          : String(o.brief).trim(),
      platform:
        o.platform === "web" || o.platform === "mobile" ? o.platform : null,
      prototypeMode:
        o.prototypeMode === "ai" || o.prototypeMode === "manual"
          ? o.prototypeMode
          : null,
      pageKind,
      pageContent: typeof o.pageContent === "string" ? o.pageContent : null,
      assetKey:
        o.assetKey == null || String(o.assetKey).trim() === ""
          ? null
          : String(o.assetKey).trim(),
    });
  }
  return out;
}

/** 规范化目录顺序：去空、去重，保持首次出现顺序 */
export function normalizeNavOrder(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const id = String(item || "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * 将旧版按原型表面生成的目录 id 迁移到稳定 scope_id。
 *
 * 旧版本曾把 `screen-${surfaceId}` / `modal-${surfaceId}` 直接写进
 * navOrder，而 bindings 已经使用 `scope-${hash}`。两套 id 同时存在时，
 * 前端按精确 scope_id 排序会把旧条目当成不存在，表现为拖拽顺序失效。
 * 这里只允许唯一表面或唯一标题匹配；多解直接丢弃旧 id，再按绑定顺序补齐，
 * 不做模糊的第一项回退。
 */
export function canonicalizeNavOrder(
  bindings: ScopeBinding[],
  raw: unknown,
): string[] {
  const normalizedBindings = normalizeBindings(bindings);
  const bindingIds = normalizedBindings.map((binding) => binding.scopeId);
  const idSet = new Set(bindingIds);
  const out: string[] = [];
  const seen = new Set<string>();

  const resolveLegacyId = (rawId: string): string | null => {
    const id = String(rawId || "").trim();
    if (!id) return null;
    if (idSet.has(id)) return id;

    const surfaceMatch = id.match(/^(?:screen|modal|drawer)-(.+)$/i);
    if (surfaceMatch) {
      const surfaceId = surfaceMatch[1];
      const matches = normalizedBindings.filter(
        (binding) => String(binding.surfaceId || "").trim() === surfaceId,
      );
      if (matches.length === 1) return matches[0]!.scopeId;
    }

    const manualMatch = id.match(/^manual-(.+)$/i);
    if (manualMatch) {
      const surfaceId = manualMatch[1];
      const matches = normalizedBindings.filter(
        (binding) => String(binding.surfaceId || "").trim() === surfaceId,
      );
      if (matches.length === 1) return matches[0]!.scopeId;
    }

    // 旧的 prd-impact-* / scope-title-* id 只允许唯一标题匹配。
    const titleCandidate = id
      .replace(/^(?:prd-impact|scope-title|impact)-/i, "")
      .trim();
    if (titleCandidate) {
      const key = scopeTitleKey(titleCandidate);
      const matches = normalizedBindings.filter(
        (binding) =>
          scopeTitleKey(binding.title) === key ||
          scopeTitleKey(String(binding.prdTitle || "")) === key,
      );
      if (matches.length === 1) return matches[0]!.scopeId;
    }
    return null;
  };

  for (const rawId of normalizeNavOrder(raw)) {
    const resolved = resolveLegacyId(rawId);
    if (!resolved || seen.has(resolved)) continue;
    seen.add(resolved);
    out.push(resolved);
  }
  for (const bindingId of bindingIds) {
    if (seen.has(bindingId)) continue;
    seen.add(bindingId);
    out.push(bindingId);
  }
  return out;
}

/**
 * 兼容旧数据：bindings_json 曾是纯数组；
 * 新格式为 `{ bindings, navOrder }`。
 */
export function parseBindingsJson(raw: string | unknown): {
  bindings: ScopeBinding[];
  navOrder: string[];
} {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw || "[]");
    } catch {
      parsed = [];
    }
  }
  if (Array.isArray(parsed)) {
    const bindings = normalizeBindings(parsed);
    return { bindings, navOrder: canonicalizeNavOrder(bindings, []) };
  }
  if (parsed && typeof parsed === "object") {
    const o = parsed as Record<string, unknown>;
    const bindings = normalizeBindings(o.bindings);
    return {
      bindings,
      navOrder: canonicalizeNavOrder(bindings, o.navOrder),
    };
  }
  return { bindings: [], navOrder: [] };
}

export function serializeBindingsJson(
  bindings: ScopeBinding[],
  navOrder: string[],
): string {
  const normalizedBindings = normalizeBindings(bindings);
  return JSON.stringify({
    bindings: normalizedBindings,
    navOrder: canonicalizeNavOrder(normalizedBindings, navOrder),
  });
}

/**
 * 插件回填 / 分享前：把误绑到详情弹窗的整页范围纠正回一级 screen。
 */
export function repairBindingsAgainstPrototype(
  prototypeHtml: string,
  bindings: ScopeBinding[],
  navOrder: string[] = [],
): { bindings: ScopeBinding[]; navOrder: string[]; changed: boolean; repaired: string[] } {
  const repairedTitles: string[] = [];
  const { bindings: next, changed } = repairScreenScopeBindings(
    String(prototypeHtml || ""),
    normalizeBindings(bindings),
  );
  if (changed) {
    for (let i = 0; i < bindings.length; i += 1) {
      const before = String(bindings[i]?.surfaceId || "").trim();
      const after = String(next[i]?.surfaceId || "").trim();
      if (before && after && before !== after) {
        repairedTitles.push(String(next[i]?.title || next[i]?.scopeId || after));
      }
    }
  }
  return {
    bindings: next,
    navOrder: canonicalizeNavOrder(next, navOrder),
    changed,
    repaired: repairedTitles,
  };
}

/**
 * 合并目录顺序：优先保留用户已拖拽的 prevNav；
 * 新生成的 id 追加末尾；去掉已不存在的 id。
 * 禁止用「本次编译顺序」整表覆盖用户顺序。
 */
export function mergeNavOrderPreferExisting(
  prevNav: string[] | null | undefined,
  bindingIds: string[],
  compiledNav?: string[] | null,
): string[] {
  const ids = normalizeNavOrder(bindingIds);
  const idSet = new Set(ids);
  const prev = normalizeNavOrder(prevNav).filter((id) => idSet.has(id));
  if (prev.length) {
    const kept = new Set(prev);
    for (const id of normalizeNavOrder(compiledNav)) {
      if (idSet.has(id) && !kept.has(id)) {
        prev.push(id);
        kept.add(id);
      }
    }
    for (const id of ids) {
      if (!kept.has(id)) {
        prev.push(id);
        kept.add(id);
      }
    }
    return prev;
  }
  // 尚无用户顺序：优先用本次编译顺序，再补全缺失 id
  const fromCompiled = normalizeNavOrder(compiledNav).filter((id) =>
    idSet.has(id),
  );
  if (fromCompiled.length) {
    const kept = new Set(fromCompiled);
    for (const id of ids) {
      if (!kept.has(id)) fromCompiled.push(id);
    }
    return fromCompiled;
  }
  return ids;
}

/** 将系统组件编译器生成的 screen-* 绑定合并回已有稳定 scope_id。 */
export function mergeCompiledBindingsPreferStableIds(
  previous: ScopeBinding[],
  compiled: ScopeBinding[],
): ScopeBinding[] {
  if(previous.some(binding=>binding.directoryConfirmed))return normalizeBindings(previous);
  const byId = new Map(normalizeBindings(previous).map((b) => [b.scopeId, b]));
  const existing = [...byId.values()];
  for (const incoming of normalizeBindings(compiled)) {
    const sameSurface = incoming.surfaceId
      ? existing.filter(
          (binding) =>
            binding.surfaceId === incoming.surfaceId &&
            (binding.surfaceKind || "screen") ===
              (incoming.surfaceKind || "screen"),
        )
      : [];
    const sameTitle = existing.filter(
      (binding) =>
        !isStudioDocumentPage(binding) &&
        (scopeTitleKey(binding.title) === scopeTitleKey(incoming.title) ||
          scopeTitleKey(String(binding.prdTitle || "")) ===
            scopeTitleKey(String(incoming.prdTitle || incoming.title))),
    );
    const match = byId.get(incoming.scopeId) || (
      sameSurface.length === 1
        ? sameSurface[0]
        : sameSurface.length === 0 && sameTitle.length === 1
          ? sameTitle[0]
          : undefined);
    // 已有目录后，AI 编译结果只能续绑；新增范围由显式新增接口负责。
    if (!match && previous.length) continue;
    const scopeId = match?.scopeId || incoming.scopeId;
    byId.set(scopeId, {
      ...incoming,
      platform: match?.platform || incoming.platform,
      scopeId,
      manual: match?.manual ?? incoming.manual,
      source: match?.source || incoming.source,
      blocks: incoming.blocks?.length ? incoming.blocks : match?.blocks,
      prototypeMode:
        incoming.prototypeMode || match?.prototypeMode || null,
    });
  }
  return normalizeBindings([...byId.values()]);
}

/** PRD 只初始化尚无顺序的目录；普通文档保存不得覆盖已固化的用户顺序。 */
export function reorderNavOrderFromPrd(
  prd: string,
  bindings: ScopeBinding[],
  currentNav: string[],
): string[] {
  const bindingIdSet = new Set(bindings.map((binding) => binding.scopeId));
  if (normalizeNavOrder(currentNav).some((id) => bindingIdSet.has(id))) {
    // Reordering is an explicit /scope-bindings/reorder operation. PRD text,
    // including a stale impact-module table, is not a new ordering request.
    return canonicalizeNavOrder(bindings, currentNav);
  }
  const titles = parseImpactScopeTitles(prd, {});
  // 无“影响范围”章节的手写 PRD，以页面级标题作为首次顺序来源。
  // 一旦章节存在但结构为空，保持现有顺序，交给严格校验/联动设置处理，
  // 不能把任意小标题静默提升为影响范围。
  const titleFallback = !hasPrdImpactScopeSection(prd)
    ? parsePrdPageScopes(prd).map((page) => page.title)
    : [];
  const orderedTitles = titles.length >= 2 ? titles : titleFallback;
  const bindingIds = bindings.map((binding) => binding.scopeId);
  if (orderedTitles.length < 2) {
    return mergeNavOrderPreferExisting(currentNav, bindingIds);
  }
  const compiled: string[] = [];
  for (const title of orderedTitles) {
    const key = scopeTitleKey(title);
    const matches = bindings.filter(
      (binding) =>
        scopeTitleKey(binding.title) === key ||
        scopeTitleKey(String(binding.prdTitle || "")) === key,
    );
    if (matches.length !== 1) {
      return mergeNavOrderPreferExisting(currentNav, bindingIds);
    }
    compiled.push(matches[0]!.scopeId);
  }
  const compiledSet = new Set(compiled);
  const rest = bindingIds.filter((id) => !compiledSet.has(id));
  return normalizeNavOrder([...compiled, ...rest]);
}

function scopeTitleKey(value: string): string {
  return String(value || "")
    .replace(/[#*_`\s]/g, "")
    .replace(/^[一二三四五六七八九十百零\d]+[、,.．]\s*/, "")
    .replace(/(?:主页|页面|页)$/u, "")
    .toLowerCase();
}

function stableScopeId(title: string): string {
  return `scope-${createHash("sha1").update(title.trim()).digest("hex").slice(0, 12)}`;
}

/** AI 整页接管后，系统组件 blocks 不再拥有该表面。 */
export function isAiOwnedPrototypeSurface(
  prototypeHtml: string,
  surfaceId: string | null | undefined,
): boolean {
  const id = String(surfaceId || "").trim();
  if (!id) return false;
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const open = String(prototypeHtml || "").match(
    new RegExp(
      `<(?:section|div)\\b(?=[^>]*\\bid=["']${escaped}["'])[^>]*>`,
      "i",
    ),
  )?.[0];
  return Boolean(open && /\bdata-pm-ai-page\s*=\s*["']?1["']?/i.test(open));
}

/** 读取章节上的持久 ID；标题改名时，只要标记保留就继续复用原 ID。 */
function readPrdScopeMarkers(prd: string): Map<string, string> {
  const markers = new Map<string, string>();
  const lines = String(prd || "").split(/\r?\n/);
  for (let index = 0; index < lines.length; index++) {
    const heading = lines[index].match(/^#{2,6}\s+(.+?)\s*$/);
    if (!heading) continue;
    for (let cursor = index + 1; cursor < Math.min(index + 4, lines.length); cursor++) {
      const line = lines[cursor].trim();
      if (!line) continue;
      const marker = line.match(/^<!--\s*scope-id\s*:\s*([\w.-]+)\s*-->$/i);
      if (marker) markers.set(scopeTitleKey(heading[1]), marker[1]);
      break;
    }
  }
  return markers;
}

/** 原型落库后：按 PRD 影响范围 + HTML 表面自动回填 bindings（自由 HTML 也适用） */
/** Host-owned identity for an empty page, also retained by autonomous file tasks. */
export function generatedPageIdentityContext(html: string, bindings: ScopeBinding[], scopeId?: string): string {
  const current = bindings.find(binding => binding.scopeId === scopeId && !isStudioDocumentPage(binding));
  if (!current?.surfaceId) return "";
  const kind = current.surfaceKind || "screen";
  if (listPrototypeSurfacesDeep(html).some(surface => surface.id === current.surfaceId && surface.kind === kind)) return "";
  return `【当前空白页面的宿主身份】${JSON.stringify({scopeId:current.scopeId,surfaceId:current.surfaceId,title:current.title,kind,platform:current.platform||"web"})}
用户当前页面尚无原型。本轮创建该页面时，在完整 prototype.html 中新增独立根表面，使用以上 surfaceId 作为 id、scopeId 作为 data-scope-id、title 作为 data-scope；保留其它页面及其 ID、交互与绑定，不能把其它页面的根表面当成本页。需要共用业务时自行处理依赖，最终交付包含原有页面及新增页面的完整文件。`;
}

/** Index the authored page carrying the current scope's preassigned identity. */
export function indexGeneratedScopePage(
  prototypeHtml: string,
  bindings: ScopeBinding[],
  scopeId?: string,
): string {
  const scope = bindings.find(binding => binding.scopeId === scopeId);
  if (!scope?.surfaceId || (scope.surfaceKind && scope.surfaceKind !== "screen") || isStudioDocumentPage(scope)) return prototypeHtml;
  const documents = readHtmlDocuments(prototypeHtml);
  if (!documents) return prototypeHtml;
  const surfaceId = scope.surfaceId;
  const matches = documents.flatMap(document => listPrototypeSurfacesDeep(document.html)
    .filter(surface => surface.id === surfaceId)
    .map(surface => ({ document, surface })));
  if (matches.length !== 1 || matches[0].surface.kind !== "screen" || matches[0].surface.parentScreenId) {
    throw new Error(`当前页面“${scope.title}”缺少唯一的生成表面，未提交源码与绑定`);
  }
  const owner = matches[0].document;
  const indexed = documents.filter(document => document.surfaceId === surfaceId || document.aliases?.includes(surfaceId));
  if (indexed.some(document => document !== owner)) throw new Error(`当前页面“${scope.title}”的页面索引与源码冲突`);
  if (indexed.length) {
    const rebuilt = writeHtmlDocuments(documents);
    const prefix = (html: string) => html.split(/<script\b[^>]*data-pm-html-documents="1"/i, 1)[0];
    return prefix(rebuilt) === prefix(prototypeHtml) ? prototypeHtml : rebuilt;
  }
  return writeHtmlDocuments(documents.map(document => document === owner
    ? { ...document, aliases: [...(document.aliases || []), surfaceId] }
    : document));
}

/** Resolve the generated surface against the current directory identity before title sync.
 * This changes only host binding metadata, preserving complete-file delivery bytes. */
export function bindGeneratedPrototypeToCurrentPage(
  prototypeHtml: string,
  previousPrototypeHtml: string,
  prev: { bindings: ScopeBinding[]; navOrder: string[] },
  target?: { scopeId?: string; scopeTitle?: string },
): { bindings: ScopeBinding[]; navOrder: string[] } {
  const pages = prev.bindings.filter(binding => !isStudioDocumentPage(binding));
  const titleMatches = pages.filter(binding => binding.title === target?.scopeTitle);
  const current = target?.scopeId
    ? pages.find(binding => binding.scopeId === target.scopeId)
    : titleMatches.length === 1 ? titleMatches[0] : pages.length === 1 ? pages[0] : undefined;
  if (!current) return prev;
  const surfaces = listPrototypeSurfacesDeep(prototypeHtml);
  const kind = current.surfaceKind || "screen";
  if (surfaces.some(surface => surface.id === current.surfaceId && surface.kind === kind)) return prev;
  const claimed = new Set(pages.filter(binding => binding.scopeId !== current.scopeId).map(binding => binding.surfaceId));
  const candidates = surfaces.filter(surface => surface.id && surface.kind === kind && !claimed.has(surface.id));
  const exact = candidates.filter(surface => surface.scope === current.title || surface.title === current.title);
  const oldIds = new Set(listPrototypeSurfacesDeep(previousPrototypeHtml).map(surface => surface.id));
  const added = candidates.filter(surface => !oldIds.has(surface.id));
  const selected = exact.length === 1 ? exact[0] : added.length === 1 ? added[0] : candidates.length === 1 ? candidates[0] : undefined;
  if (!selected) throw new Error(`当前页面“${current.title}”缺少唯一的生成表面，未提交源码与绑定`);
  return {
    bindings: prev.bindings.map(binding => binding.scopeId === current.scopeId
      ? { ...binding, surfaceId: selected.id, surfaceKind: selected.kind, parentScreenId: selected.parentScreenId || null, prototypeMode: "ai" }
      : binding),
    navOrder: [...prev.navOrder],
  };
}

export function syncScopeBindingsFromPrototype(
  requirements: string,
  prd: string,
  prototypeHtml: string,
  prev: { bindings: ScopeBinding[]; navOrder: string[] },
): { bindings: ScopeBinding[]; navOrder: string[] } {
  if(prev.bindings.some(binding=>binding.directoryConfirmed)){
   const surfaces=listPrototypeSurfacesDeep(prototypeHtml);
   return {bindings:normalizeBindings(prev.bindings.map(binding=>{
    if(!binding.directoryConfirmed||binding.surfaceId)return binding;
    const matches=surfaces.filter(surface=>surface.kind==='screen'&&scopeTitleKey(surface.scope||'')===scopeTitleKey(binding.title));
    return matches.length===1?{...binding,surfaceId:matches[0].id}:binding;
   })),navOrder:[...prev.navOrder]};
  }
  // 首次没有绑定时，从 PRD 的影响功能模块编译候选模块；若 PRD 没有
  // 影响范围章节，则按页面级标题建立候选。随后始终复用已固化 binding
  // 的 scopeId，标题只用于首次/迁移匹配，不能在重命名后重建 id。
  const scopes = buildImpactScopes(
    requirements,
    prd,
    prototypeHtml,
    [],
    prev.navOrder,
  );
  const prototypeSurfaces = listPrototypeSurfacesDeep(prototypeHtml);
  const exactPrototypeSurfaceForBinding = (binding: ScopeBinding) => {
    const surfaceId = String(binding.surfaceId || "").trim();
    const expectedKind = binding.surfaceKind || "screen";
    if (surfaceId) {
      const byStableId = prototypeSurfaces.filter(
        (surface) =>
          surface.id === surfaceId && surface.kind === expectedKind,
      );
      if (byStableId.length === 1) return byStableId[0];
    }
    // 仅凭标题续绑时，旧 binding 标题本身也必须唯一；否则两个历史同名
    // binding 会同时认领同一页面，反而掩盖真正需要人工确认的多解。
    const sameBindingTitleCount = prev.bindings.filter(
      (candidate) =>
        scopeTitleKey(candidate.title) === scopeTitleKey(binding.title),
    ).length;
    if (sameBindingTitleCount !== 1) return null;
    const byExactScope = prototypeSurfaces.filter(
      (surface) =>
        surface.kind === expectedKind &&
        scopeTitleKey(String(surface.scope || "")) ===
          scopeTitleKey(binding.title),
    );
    return byExactScope.length === 1 ? byExactScope[0] : null;
  };
  // 旧版本可能把“影响点/章节标题”误写成同名绑定。仅在同名组中，
  // 该绑定既没有原型表面、其 prdTitle 又无法对应当前范围时视为失效；
  // 两条都有效时仍阻断迁移并要求人工确认。
  const currentScopeKeys = new Set(
    scopes.flatMap((scope) => [
      scopeTitleKey(scope.title),
      scopeTitleKey(scope.matchedPrdTitle || ""),
    ]),
  );
  const prdMarkers = readPrdScopeMarkers(prd);
  const markerScopeIds = new Set(
    scopes
      .map((scope) =>
        prdMarkers.get(scopeTitleKey(scope.matchedPrdTitle || scope.title)),
      )
      .filter((scopeId): scopeId is string => Boolean(scopeId)),
  );
  const duplicateTitleCounts = new Map<string, number>();
  for (const binding of prev.bindings) {
    if (binding.manual) continue;
    const key = scopeTitleKey(binding.title);
    duplicateTitleCounts.set(key, (duplicateTitleCounts.get(key) || 0) + 1);
  }
  const effectiveBindings = prev.bindings.filter((binding) => {
    if (binding.manual) return true;
    // 明确存在“影响功能模块”目录时，弹窗/抽屉只是页面内可选修改表面，
    // 不能因为原型里存在同 ID overlay 就自动晋升为一级影响范围。自动
    // screen 仍兼容旧数据续绑；手动弹窗在上方 manual 分支中继续保留。
    const exactSurface = exactPrototypeSurfaceForBinding(binding);
    if (
      exactSurface &&
      (!hasPrdImpactScopeSection(prd) || exactSurface.kind === "screen")
    ) {
      return true;
    }
    const titleKey = scopeTitleKey(binding.title);
    const prdKey = scopeTitleKey(String(binding.prdTitle || ""));
    // PRD 已明确提供“影响功能模块”时，它就是自动目录的唯一事实来源。
    // 用户从表中删除模块后，旧自动 binding 应同步退役，而不是被误报成
    // “无法唯一迁移”。标题改名仍通过章节内隐藏的 scope-id 延续旧身份。
    if (
      hasPrdImpactScopeSection(prd) &&
      !currentScopeKeys.has(titleKey) &&
      !currentScopeKeys.has(prdKey) &&
      !markerScopeIds.has(binding.scopeId)
    ) {
      return false;
    }
    if ((duplicateTitleCounts.get(titleKey) || 0) < 2) return true;
    const hasPrdTitle = Boolean(prdKey);
    const hasResolvedPrdTitle = hasPrdTitle && currentScopeKeys.has(prdKey);
    const hasSurface = Boolean(String(binding.surfaceId || "").trim());
    // 没有 prdTitle 的更老数据无法自动判定，继续走人工确认；只有明确
    // 指向已不存在章节且没有原型表面的记录才视为可安全清理。
    return !hasPrdTitle || hasResolvedPrdTitle || hasSurface;
  });
  const effectivePrev = {
    bindings: effectiveBindings,
    navOrder: prev.navOrder.filter((id) =>
      effectiveBindings.some((binding) => binding.scopeId === id),
    ),
  };
  if (scopes.length && effectivePrev.bindings.length) {
    for (const scope of scopes) {
      const markedScopeId = prdMarkers.get(
        scopeTitleKey(scope.matchedPrdTitle || scope.title),
      );
      if (markedScopeId) continue;
      const legacyMatches = effectivePrev.bindings.filter(
        (binding) =>
          !isStudioDocumentPage(binding) &&
          !binding.manual &&
          scopeTitleKey(binding.title) === scopeTitleKey(scope.title),
      );
      if (legacyMatches.length > 1) {
        throw new Error(
          `旧影响范围“${scope.title}”存在 ${legacyMatches.length} 个同名或仅差“页/页面”后缀的绑定，请在联动设置中人工确认。`,
        );
      }
    }
    const unresolvedLegacy = effectivePrev.bindings.filter(
      (binding) =>
        !isStudioDocumentPage(binding) &&
        !binding.manual &&
        !markerScopeIds.has(binding.scopeId) &&
        !exactPrototypeSurfaceForBinding(binding) &&
        !scopes.some(
          (scope) => scopeTitleKey(scope.title) === scopeTitleKey(binding.title),
        ),
    );
    if (unresolvedLegacy.length) {
      throw new Error(
        `旧影响范围无法唯一迁移到“影响功能模块”：${unresolvedLegacy
          .slice(0, 4)
          .map((binding) => binding.title)
          .join("、")}。请在联动设置中人工确认后重试。`,
      );
    }
  }
  const byId = new Map(effectivePrev.bindings.map((b) => [b.scopeId, b] as const));
  for (const s of scopes) {
    // 弹窗/抽屉必须绑定自身 overlayId；旧逻辑优先 screenId，导致多个弹层范围
    // 都绑定到同一个宿主页，切换目录时看起来原型完全没有变化。
    const sid =
      s.surfaceKind === "modal" || s.surfaceKind === "drawer"
        ? s.overlayId
        : s.screenId || s.overlayId;
    const markedScopeId = prdMarkers.get(
      scopeTitleKey(s.matchedPrdTitle || s.title),
    );
    const generatedScopeId = stableScopeId(s.title);
    const existing =
      (markedScopeId ? byId.get(markedScopeId) : undefined) ||
      byId.get(s.id) ||
      // buildImpactScopes 的运行时 id 可能是 prd-impact-*；持久身份则是
      // stableScopeId(title)。必须同时按稳定 id 查找，否则同 key 的旧绑定
      // 会在下面被“新建”结果静默覆盖，连同已绑定 surface 一起清空。
      byId.get(generatedScopeId) ||
      (sid ? effectivePrev.bindings.find(
        (binding) => !isStudioDocumentPage(binding) &&
          binding.surfaceId === sid &&
          (binding.surfaceKind || "screen") === (s.surfaceKind || "screen"),
      ) : undefined) ||
      effectivePrev.bindings.find(
        (binding) =>
          !isStudioDocumentPage(binding) &&
          scopeTitleKey(binding.title) === scopeTitleKey(s.title),
      );
    // 用原始目录判断是否首次，不能因候选标题变化或过滤后为空而重新初始化。
    if (!existing && prev.bindings.length) continue;
    const scopeId = existing?.scopeId || generatedScopeId;
    const existingSurface = existing
      ? exactPrototypeSurfaceForBinding(existing)
      : null;
    // 目录标题可能已在左侧改名，但 PRD 的“影响功能模块”尚未同步改名。
    // 此时二者仍通过同一个稳定 scopeId 表示同一范围。若正式原型中存在
    // 与新目录标题精确对应的页面，而 PRD 候选没有自己的页面，必须保留
    // 已固化标题与 surface；否则一次后台重算就会把 surfaceId 清空，下一轮
    // 又误报“旧影响范围无法唯一迁移”。PRD 真正改名并生成了新页面时 sid
    // 有值，仍会正常采用 PRD 新标题和新表面。
    const candidateSurface = sid
      ? prototypeSurfaces.find((surface) => surface.id === sid)
      : null;
    const candidateOwnsSurface = Boolean(
      candidateSurface &&
        scopeTitleKey(String(candidateSurface.scope || "")) ===
          scopeTitleKey(s.title),
    );
    const preserveExistingSurface = Boolean(
      existing &&
        existingSurface?.id &&
        !candidateOwnsSurface &&
        scopeTitleKey(existing.title) !== scopeTitleKey(s.title),
    );
    if (existing?.manual) {
      byId.set(scopeId, {
        ...existing,
        title: preserveExistingSurface ? existing.title : s.title,
        prdTitle: s.matchedPrdTitle || s.title || existing.prdTitle,
        // manual 只表示目录项由用户创建，不表示永远冻结页面绑定。首次
        // 生成该范围原型后必须把解析到的稳定 surface 写回来，否则页面
        // 已生成但下一轮仍会提示“尚未绑定原型页面”。
        surfaceId: preserveExistingSurface
          ? existingSurface!.id
          : sid || existingSurface?.id || existing.surfaceId || null,
        surfaceKind:
          s.surfaceKind === "drawer"
            ? "drawer"
            : s.surfaceKind === "modal"
              ? "modal"
              : existing.surfaceKind || "screen",
        parentScreenId:
          s.parentScreenId || existing.parentScreenId || null,
        platform: existing.platform || (
          s.platform === "mobile"
            ? "mobile"
            : s.platform === "web"
              ? "web"
              : null),
      });
      continue;
    }
    byId.set(scopeId, {
      scopeId,
      title: preserveExistingSurface ? existing!.title : s.title,
      prdTitle: s.matchedPrdTitle || s.title,
      surfaceKind:
        s.surfaceKind === "drawer"
          ? "drawer"
          : s.surfaceKind === "modal"
            ? "modal"
            : "screen",
      surfaceId: preserveExistingSurface
        ? existingSurface!.id
        : sid || existingSurface?.id || existing?.surfaceId || null,
      manual: false,
      source: existing?.source || "requirements",
      parentScreenId: s.parentScreenId || null,
      blocks: Array.isArray(existing?.blocks) ? existing!.blocks : [],
      brief: existing?.brief ?? null,
      platform: existing?.platform || (s.platform === "mobile" ? "mobile" : s.platform === "web" ? "web" : null),
    });
  }
  // PRD 影响功能模块之外的已有稳定范围，只能凭“唯一、精确同标题”的
  // prototype surface 续绑；绝不使用包含/后缀等模糊匹配。续绑后标为
  // manual，避免后续再次被当作待迁移的自动旧范围。
  for (const binding of [...byId.values()]) {
    if (isStudioDocumentPage(binding)) continue;
    const alreadyRepresented = scopes.some(
      (scope) =>
        scope.id === binding.scopeId ||
        stableScopeId(scope.title) === binding.scopeId ||
        scopeTitleKey(scope.title) === scopeTitleKey(binding.title),
    );
    if (alreadyRepresented) continue;
    const surface = exactPrototypeSurfaceForBinding(binding);
    if (!surface?.id) continue;
    const platform = surface.html.match(
      /\bdata-pm-platform\s*=\s*(["'])(web|mobile)\1/i,
    )?.[2] as "web" | "mobile" | undefined;
    byId.set(binding.scopeId, {
      ...binding,
      surfaceKind: surface.kind,
      surfaceId: surface.id,
      parentScreenId: surface.parentScreenId || null,
      manual: true,
      source: "manual",
      platform: binding.platform || platform || null,
    });
  }
  const nextBindings = normalizeBindings(
    [...byId.values()].map((binding) =>
      isAiOwnedPrototypeSurface(prototypeHtml, binding.surfaceId)
        ? { ...binding, blocks: [] }
        : binding,
    ),
  );
  const withDocumentPages = ensureStudioDocumentPages(requirements, {
    bindings: nextBindings,
    navOrder: mergeNavOrderPreferExisting(
      effectivePrev.navOrder,
      nextBindings.map((b) => b.scopeId),
    scopes.map((s) => {
      const markedScopeId = prdMarkers.get(
        scopeTitleKey(s.matchedPrdTitle || s.title),
      );
      const existing =
        (markedScopeId ? byId.get(markedScopeId) : undefined) ||
        effectivePrev.bindings.find(
          (binding) =>
            !isStudioDocumentPage(binding) &&
            scopeTitleKey(binding.title) === scopeTitleKey(s.title),
        );
      return existing?.scopeId || stableScopeId(s.title);
    }),
  ),
  });
  return {
    bindings: withDocumentPages.bindings,
    navOrder: withDocumentPages.navOrder,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 给 PRD 对应章节写入稳定 scope_id；标题可改名，ID 不变。 */
export function stampPrdScopeIds(
  prd: string,
  bindings: ScopeBinding[],
): string {
  let next = String(prd || "").replace(
    /^\s*<!--\s*scope-id\s*:\s*[^>]+-->\s*$/gim,
    "",
  );
  for (const binding of bindings) {
    if (isStudioDocumentPage(binding)) continue;
    const candidates = [binding.prdTitle, binding.title]
      .map((value) => String(value || "").trim())
      .filter(Boolean);
    for (const title of candidates) {
      const bare = title.replace(/^[一二三四五六七八九十百零\d]+[、,.．]\s*/, "");
      const re = new RegExp(
        `^(#{2,6}\\s+(?:[一二三四五六七八九十百零\\d]+[、,.．]\\s*)?${escapeRegExp(bare)}\\s*)$`,
        "mi",
      );
      if (!re.test(next)) continue;
      next = next.replace(re, `$1\n<!-- scope-id: ${binding.scopeId} -->`);
      break;
    }
  }
  return next.replace(/\n{3,}/g, "\n\n");
}

/** 给原型主表面写入同一个稳定 scope_id，不改 data-scope 展示标题。 */
export function stampPrototypeScopeIds(
  html: string,
  bindings: ScopeBinding[],
): string {
  let next = String(html || "");
  for (const binding of bindings) {
    if (isStudioDocumentPage(binding)) continue;
    const surfaceId = String(binding.surfaceId || "").trim();
    if (!surfaceId) continue;
    const tagRe = new RegExp(
      `(<(?:section|div)\\b(?=[^>]*\\bid=["']${escapeRegExp(surfaceId)}["'])[^>]*)(>)`,
      "i",
    );
    next = next.replace(tagRe, (full, start: string, end: string) => {
      const cleaned = start.replace(/\sdata-scope-id=["'][^"']*["']/i, "");
      return `${cleaned} data-scope-id="${binding.scopeId}"${end}`;
    });
  }
  return next;
}

/** Register only user-confirmed new scopes after their requested artifacts exist.
 * Returned bindings join the same atomic document/binding commit. */
export function ensureConfirmedProjectScopeBindings(previous:{bindings:ScopeBinding[];navOrder:string[]},titles:string[],prototype:string,prd:string,target:'prototype_only'|'prd_only'|'both',mode:'free'|'components'|'library'){
 const bindings=[...previous.bindings],navOrder=[...previous.navOrder];
 const sections=listPrdSections(prd);
 for(const title of titles){
  if(bindings.some(b=>b.title===title))continue;
  const surfaces=listPrototypeSurfacesDeep(prototype).filter(s=>s.kind==='screen'&&s.scope===title);
  if(target!=='prd_only'&&surfaces.length!==1)throw new Error(`新增影响范围「${title}」尚未生成唯一的正式原型页面`);
  const prdTitle=sections.find(section=>scopeTitleKey(section.title)===scopeTitleKey(title))?.title;
  if(target!=='prototype_only'&&!prdTitle)throw new Error(`新增影响范围「${title}」尚未生成对应 PRD 章节`);
  const surface=surfaces[0];const scopeId=stableScopeId(title);
  if(bindings.some(b=>b.scopeId===scopeId))throw new Error('新增影响范围身份冲突，请调整名称');
  bindings.push({scopeId,title,manual:true,source:'manual',...(prdTitle?{prdTitle}:{}),...(surface?.id?{surfaceId:surface.id,surfaceKind:'screen' as const,platform:/data-pm-platform=["']mobile["']/.test(surface.html.slice(0,surface.html.indexOf('>')))?'mobile' as const:'web' as const,prototypeMode:mode==='components'?'manual' as const:'ai' as const}:{})});
  navOrder.push(scopeId);
 }
 return {bindings,navOrder};
}

/** A confirmed directory is user-owned; generated HTML only supplies page content. */
export function confirmPrototypeDirectory(previous:{bindings:ScopeBinding[];navOrder:string[]},plan:PrototypePagePlan){
 const ids=new Set<string>(),titles=new Set<string>();
 if(!plan.pages?.length)throw new Error('请确认至少一个页面');
 const bindings=plan.pages.map(page=>{
  const key=scopeTitleKey(page.title);if(!page.id||!key||ids.has(page.id)||titles.has(key))throw new Error('页面名称和标识不能重复');ids.add(page.id);titles.add(key);
  const prior=previous.bindings.find(binding=>binding.surfaceId===page.id)||previous.bindings.find(binding=>scopeTitleKey(binding.title)===key);
  return {...prior,scopeId:prior?.scopeId||stableScopeId(page.title),title:page.title,manual:true,source:'manual' as const,surfaceId:page.id,surfaceKind:'screen' as const,platform:page.platform||plan.platform||'web',directoryConfirmed:true};
 });
 const selected=new Set(bindings.map(binding=>binding.scopeId));
 const combined=[...previous.bindings.filter(binding=>!selected.has(binding.scopeId)),...bindings];
 return {bindings:normalizeBindings(combined),navOrder:[...previous.navOrder,...bindings.map(binding=>binding.scopeId).filter(id=>!previous.navOrder.includes(id))]};
}

export type RequestedScopeAddition={title:string;surfaceId?:string;unbound?:boolean};
/** Only explicit AI-recognized directory requests enter here. Never promote all HTML screens. */
export function prepareRequestedScopeBindings(previous:{bindings:ScopeBinding[];navOrder:string[]},requests:RequestedScopeAddition[],prototypeHtml:string){
 const bindings=[...previous.bindings],navOrder=[...previous.navOrder];
 const documents=readHtmlDocuments(prototypeHtml);
 const leaves=documents?.map(document=>listPrototypeSurfacesDeep(document.html));
 const surfaces=leaves?.flat()??listPrototypeSurfacesDeep(prototypeHtml);
 const indexedIds=new Set(documents?.flatMap(document=>[document.surfaceId,...(document.aliases||[])]));
 const newIdsByDocument=new Map<number,string[]>();
 for(const request of requests){
  const title=request.title.trim(),key=scopeTitleKey(title);
  if(!key)throw Error('新增影响范围名称为空');
  if(request.unbound){
   if(request.surfaceId!==undefined)throw Error('未绑定的影响范围不能指定页面');
   const existing=bindings.filter(binding=>scopeTitleKey(binding.title)===key);
   if(existing.length>1)throw Error('新增影响范围「'+title+'」与多个既有目录项同名');
   if(existing.length)continue;
   const scopeId=stableScopeId(title);
   if(bindings.some(binding=>binding.scopeId===scopeId))throw Error('新增影响范围身份冲突');
   bindings.push({scopeId,title,manual:true,source:'manual',directoryConfirmed:true,platform:'web',prototypeMode:'ai'});
   if(!navOrder.includes(scopeId))navOrder.push(scopeId);
   continue;
  }
  const byId=request.surfaceId?surfaces.filter(surface=>surface.id===request.surfaceId):[];
  const matches=request.surfaceId?byId:surfaces.filter(surface=>surface.kind==='screen'&&(scopeTitleKey(surface.scope||'')===key||scopeTitleKey(surface.title||'')===key));
  const surface=matches[0];
  if(matches.length!==1||!surface?.id||surface.kind!=='screen'||surface.parentScreenId)throw Error('新增影响范围「'+title+'」未找到唯一对应页面，请提供或生成可唯一定位的页面');
  const surfaceId=surface.id;
  if(surfaces.filter(item=>item.id===surfaceId).length!==1)throw Error('新增影响范围「'+title+'」的页面标识重复');
  const old=bindings.filter(binding=>scopeTitleKey(binding.title)===key);
  if(old.length>1)throw Error('新增影响范围「'+title+'」与多个既有目录项同名');
  if(old[0]?.surfaceId&&old[0].surfaceId!==surfaceId)throw Error('影响范围「'+title+'」已绑定其它页面，不能作为新增项覆盖');
  if(leaves&&!indexedIds.has(surfaceId)){
   const index=leaves.findIndex(items=>items.includes(surface));
   newIdsByDocument.set(index,[...(newIdsByDocument.get(index)||[]),surfaceId]);
   indexedIds.add(surfaceId);
  }
  // Reusing a page must not rewrite its existing binding metadata.
  if(bindings.some(binding=>binding.surfaceId===surfaceId))continue;
  if(old.length)throw Error('影响范围「'+title+'」已存在，需要明确授权才能调整绑定');
  const scopeId=stableScopeId(title);
  if(!old.length&&bindings.some(binding=>binding.scopeId===scopeId))throw Error('新增影响范围身份冲突');
  const platform=/data-pm-platform=["']mobile["']/.test(surface.html.slice(0,surface.html.indexOf('>')))?'mobile' as const:'web' as const;
  const binding:ScopeBinding={...old[0],scopeId,title,manual:true,source:'manual',directoryConfirmed:true,surfaceId:surfaceId,surfaceKind:surface.kind,platform,prototypeMode:old[0]?.prototypeMode||'ai',...(surface.parentScreenId?{parentScreenId:surface.parentScreenId}:{})};
  bindings.push(binding);
  if(!navOrder.includes(scopeId))navOrder.push(scopeId);
 }
 const content=documents&&newIdsByDocument.size
  ?writeHtmlDocuments(documents.map((document,index)=>newIdsByDocument.has(index)
   ?{...document,aliases:[...(document.aliases||[]),...newIdsByDocument.get(index)!]}
   :document))
  :prototypeHtml;
 return {bindings,navOrder,content};
}

export function registerRequestedScopeBindings(previous:{bindings:ScopeBinding[];navOrder:string[]},requests:RequestedScopeAddition[],prototypeHtml:string){
 const {bindings,navOrder}=prepareRequestedScopeBindings(previous,requests,prototypeHtml);
 return {bindings,navOrder};
}

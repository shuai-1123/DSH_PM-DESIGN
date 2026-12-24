import type {PrototypePagePlan} from "../../shared/prototypePagePlan.js";
/**
 * 「用系统组件生成」：AI 只产出结构化 pages/blocks JSON，
 * 本机用手建同一套渲染器编译成可交互高保真 HTML，并自动绑定操作→表单。
 */
import type { ScopeBindingOverride } from "./impactScope";
import {
  appendUnmarkedHtmlToSurfaceMain,
  applyQueryFieldCanonicalization,
  createDefaultBlock,
  dedupeListPageBuilderBlocks,
  ensureBuilderShellAssets,
  normalizeBlocks,
  repairMissingBoundSurfaceTargets,
  sortBlocksForScreen,
  stableScopeId,
  upsertPrototypeSurface,
  type BuilderBlock,
  type FreeHtmlSlot,
  type ScopePlatform,
} from "./scopeBuilder";

export type ComponentsPrototypePage = {
  title: string;
  platform?: ScopePlatform | null;
  kind?: "screen" | "modal";
  /** 内嵌表单/详情（不占左侧影响范围） */
  embedded?: boolean;
  parentTitle?: string | null;
  blocks?: unknown[];
  /** 系统组件表达不了的口袋 HTML（会标 data-pm-ai，默认不可删） */
  freeHtml?: string;
  /** 自由区插入位置；省略则按文案与页面结构自动推断 */
  freeHtmlPlace?: FreeHtmlSlot | "auto";
};

export type ComponentsPrototypeSpec = {
  pages: ComponentsPrototypePage[];
};

export type CompileComponentsResult = {
  html: string;
  bindings: ScopeBindingOverride[];
  navOrder: string[];
  pageCount: number;
  freeRegionCount: number;
};

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/** 同一编译过程内：标题 → 稳定表面 id（可防重名） */
export function createSurfaceIdAllocator(pages: Array<{id:string;title:string}> = []) {
  const byTitle = new Map<string, string>(pages.map(p=>[p.title,p.id]));
  const used = new Set<string>(pages.map(p=>p.id));
  return {
    idForTitle(title: string): string {
      const key = String(title || "").trim();
      if (!key) return stableScopeId("scope");
      const hit = byTitle.get(key);
      if (hit) return hit;
      let id = stableScopeId(key);
      if (used.has(id)) {
        let n = 2;
        while (used.has(`${id}-${n}`)) n += 1;
        id = `${id}-${n}`;
      }
      used.add(id);
      byTitle.set(key, id);
      return id;
    },
    map: byTitle,
  };
}

/** 识别组件模式 JSON（非完整 HTML） */
export function looksLikeComponentsPrototypeJson(raw: string): boolean {
  const t = String(raw || "").trim();
  if (!t || /<!DOCTYPE html|<html[\s>]/i.test(t)) return false;
  // 去掉可能的 markdown 围栏
  const body = t
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  if (!body.startsWith("{") && !body.startsWith("[")) return false;
  try {
    const j = JSON.parse(body) as unknown;
    if (Array.isArray(j)) return j.some((p) => p && typeof p === "object");
    if (j && typeof j === "object") {
      const o = j as Record<string, unknown>;
      return Array.isArray(o.pages) || Array.isArray(o.scopes);
    }
  } catch {
    return false;
  }
  return false;
}

export function parseComponentsPrototypeSpec(
  raw: string,
): ComponentsPrototypeSpec | null {
  const t = String(raw || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  if (!t) return null;
  let j: unknown;
  try {
    j = JSON.parse(t);
  } catch {
    return null;
  }
  let pages: unknown[] = [];
  if (Array.isArray(j)) pages = j;
  else if (j && typeof j === "object") {
    const o = j as Record<string, unknown>;
    if (Array.isArray(o.pages)) pages = o.pages;
    else if (Array.isArray(o.scopes)) pages = o.scopes;
  }
  const out: ComponentsPrototypePage[] = [];
  for (const item of pages) {
    if (!item || typeof item !== "object") continue;
    const p = item as Record<string, unknown>;
    const title = String(p.title || p.name || "").trim();
    if (!title) continue;
    const place = String(p.freeHtmlPlace || p.freePlace || "").trim();
    const freeHtmlPlace = (
      [
        "start",
        "afterQuery",
        "beforeTable",
        "afterTable",
        "end",
        "auto",
      ] as const
    ).includes(place as FreeHtmlSlot | "auto")
      ? (place as FreeHtmlSlot | "auto")
      : "auto";
    out.push({
      title,
      platform: p.platform === "mobile" ? "mobile" : "web",
      kind: p.kind === "modal" ? "modal" : "screen",
      embedded: Boolean(p.embedded),
      parentTitle:
        p.parentTitle == null || p.parentTitle === ""
          ? null
          : String(p.parentTitle).trim(),
      blocks: Array.isArray(p.blocks) ? p.blocks : [],
      freeHtml: p.freeHtml == null ? "" : String(p.freeHtml),
      freeHtmlPlace,
    });
  }
  return out.length ? { pages: out } : null;
}

/** 把 AI 自由口袋包成不可删标记区 */
export function wrapAiFreeHtml(freeHtml: string): string {
  const inner = String(freeHtml || "").trim();
  if (!inner) return "";
  if (/\bdata-pm-ai=["']1["']/i.test(inner)) return inner;
  return `<div class="pm-ai-free" data-pm-ai="1" data-pm-ai-label="AI生成" title="AI生成（不可删除）">${inner}</div>`;
}

function isCreateActionTitle(t: string): boolean {
  return /^(新增|新建|创建|添加)/.test(String(t || "").trim());
}

function isEditActionTitle(t: string): boolean {
  return /编辑|修改/.test(String(t || "").trim());
}

function isDetailActionTitle(t: string): boolean {
  return /详情|查看|更多|预览/.test(String(t || "").trim());
}

/** 按 PRD 粗判编辑/详情用弹窗还是整页；默认真：编辑=弹窗，详情=整页 */
function preferInteractType(
  actionLabel: string,
  prd: string,
  pageTitle: string,
): "page" | "modal" {
  const chunk = String(prd || "");
  const title = String(pageTitle || "");
  const nearby = (() => {
    const idx = chunk.indexOf(title);
    if (idx < 0) return chunk.slice(0, 4000);
    return chunk.slice(Math.max(0, idx - 200), idx + 2500);
  })();
  if (isCreateActionTitle(actionLabel)) return "page";
  if (/弹窗|对话框|浮层/.test(nearby) && isEditActionTitle(actionLabel)) {
    return "modal";
  }
  if (/整页|独立页|跳转/.test(nearby) && isEditActionTitle(actionLabel)) {
    return "page";
  }
  if (isEditActionTitle(actionLabel)) return "modal";
  if (isDetailActionTitle(actionLabel)) return "page";
  return "page";
}

function defaultDetailFieldsFromTable(
  table?: Extract<BuilderBlock, { type: "table" }>,
): Extract<BuilderBlock, { type: "detail" }>["fields"] {
  const cols = (table?.columns || []).filter(
    (c) => c.label && !/操作/.test(c.label),
  );
  if (!cols.length) {
    const d = createDefaultBlock("detail");
    return d.type === "detail" ? d.fields : [];
  }
  return cols.slice(0, 8).map((c, i) => ({
    id: `f-${i}`,
    label: c.label,
    control: i === 0 ? ("disabled" as const) : ("input" as const),
    required: false,
  }));
}

function makeDetailBlock(input: {
  title: string;
  interactType: "page" | "modal";
  table?: Extract<BuilderBlock, { type: "table" }>;
  bindActionKey?: string;
  surfaceId?: string;
}): Extract<BuilderBlock, { type: "detail" }> {
  const base = createDefaultBlock("detail");
  if (base.type !== "detail") {
    throw new Error("createDefaultBlock(detail) failed");
  }
  return {
    ...base,
    id: uid("d"),
    title: input.title,
    interactType: input.interactType,
    fields: defaultDetailFieldsFromTable(input.table),
    actions:
      input.interactType === "page"
        ? ["返回", "保存"]
        : ["取消", "保存"],
    bindActionKey: input.bindActionKey || null,
    surfaceId: input.surfaceId || null,
  };
}

/**
 * 自动补齐并绑定：新建→整页表单；编辑/详情→按 PRD 弹窗或整页。
 * 表面 id 必须经 allocator 分配，保证与后续 upsert 一致。
 */
export function autoWireListActionsToForms(
  pages: ComponentsPrototypePage[],
  prd = "",
  allocator = createSurfaceIdAllocator(),
): ComponentsPrototypePage[] {
  const list = pages.map((p) => ({
    ...p,
    blocks: dedupeListPageBuilderBlocks(normalizeBlocks(p.blocks)),
  }));
  const byTitle = new Map(list.map((p) => [p.title, p]));

  const ensureFormPage = (input: {
    title: string;
    parentTitle: string;
    platform: ScopePlatform;
    interactType: "page" | "modal";
    table?: Extract<BuilderBlock, { type: "table" }>;
    bindActionKey?: string;
  }): { surfaceId: string; page: ComponentsPrototypePage } => {
    const surfaceId = allocator.idForTitle(input.title);
    const existing = byTitle.get(input.title);
    if (existing) {
      let blocks = normalizeBlocks(existing.blocks);
      const hasDetail = blocks.some((b) => b.type === "detail");
      if (!hasDetail) {
        blocks.push(
          makeDetailBlock({
            title: input.title,
            interactType: input.interactType,
            table: input.table,
            bindActionKey: input.bindActionKey,
            surfaceId,
          }),
        );
      } else {
        blocks = blocks.map((b) =>
          b.type === "detail" ? { ...b, surfaceId } : b,
        );
      }
      existing.blocks = blocks;
      existing.embedded = true;
      existing.parentTitle = input.parentTitle;
      existing.platform = input.platform;
      existing.kind = input.interactType === "modal" ? "modal" : "screen";
      return { surfaceId, page: existing };
    }
    const detail = makeDetailBlock({
      title: input.title,
      interactType: input.interactType,
      table: input.table,
      bindActionKey: input.bindActionKey,
      surfaceId,
    });
    const page: ComponentsPrototypePage & { blocks: BuilderBlock[] } = {
      title: input.title,
      platform: input.platform,
      kind: input.interactType === "modal" ? "modal" : "screen",
      embedded: true,
      parentTitle: input.parentTitle,
      blocks: [detail],
      freeHtml: "",
    };
    list.push(page);
    byTitle.set(page.title, page);
    return { surfaceId, page };
  };

  for (const page of [...list]) {
    if (page.embedded) continue;
    // 宿主页也预先占住稳定 id
    allocator.idForTitle(page.title);
    const blocks = dedupeListPageBuilderBlocks(normalizeBlocks(page.blocks));
    const table = blocks.find((b) => b.type === "table") as
      | Extract<BuilderBlock, { type: "table" }>
      | undefined;
    const isListPage = Boolean(
      table || blocks.some((b) => b.type === "query"),
    );
    if (!isListPage) {
      page.blocks = blocks;
      continue;
    }

    // 工具栏「新建」→ 整页
    for (const b of blocks) {
      if (b.type !== "action") continue;
      if (!isCreateActionTitle(b.title)) continue;
      const formTitle = `${page.title.replace(/列表$/, "")}新建`.replace(
        /新建新建/,
        "新建",
      );
      const title =
        /新建|新增/.test(formTitle) && formTitle.length > 2
          ? formTitle
          : `新建${page.title.replace(/列表$/, "")}`;
      const { surfaceId } = ensureFormPage({
        title,
        parentTitle: page.title,
        platform: page.platform === "mobile" ? "mobile" : "web",
        interactType: "page",
        table,
        bindActionKey: `action:${b.id}`,
      });
      // 即使 AI 已写了错误 modalSurfaceId，也强制改成稳定 id
      b.modalSurfaceId = surfaceId;
    }

    // 列表行内 编辑/详情
    if (table) {
      const actions = [...(table.actions || [])];
      const modals = { ...(table.actionModals || {}) };
      for (const name of actions) {
        if (
          !isCreateActionTitle(name) &&
          !isEditActionTitle(name) &&
          !isDetailActionTitle(name)
        ) {
          continue;
        }
        const interact = preferInteractType(name, prd, page.title);
        const base = page.title.replace(/列表$/, "");
        let formTitle = `${base}${name}`;
        if (isCreateActionTitle(name)) formTitle = `新建${base}`;
        if (isEditActionTitle(name)) formTitle = `编辑${base}`;
        if (isDetailActionTitle(name)) formTitle = `${base}详情`;
        const { surfaceId } = ensureFormPage({
          title: formTitle,
          parentTitle: page.title,
          platform: page.platform === "mobile" ? "mobile" : "web",
          interactType: isCreateActionTitle(name) ? "page" : interact,
          table,
          bindActionKey: `table:${table.id}:${name}`,
        });
        modals[name] = surfaceId;
      }
      table.actionModals = modals;
      table.actions = actions;
    }

    page.blocks = sortBlocksForScreen(blocks);
  }

  return list.map((p) => ({
    ...p,
    blocks: dedupeListPageBuilderBlocks(normalizeBlocks(p.blocks)),
  }));
}

function emptyShellHtml(): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>原型</title>
</head>
<body>
</body>
</html>`;
}

/**
 * 将组件 JSON 编译为手建同款 HTML + 影响范围绑定。
 */
export function compileComponentsPrototype(
  raw: string | ComponentsPrototypeSpec,
  opts?: { prd?: string; confirmedPagePlan?: PrototypePagePlan },
): CompileComponentsResult {
  const spec =
    typeof raw === "string" ? parseComponentsPrototypeSpec(raw) : raw;
  if (!spec?.pages?.length) {
    throw new Error("组件原型 JSON 无效：缺少 pages");
  }

  const allocator = createSurfaceIdAllocator(opts?.confirmedPagePlan?.pages);
  // 先占位宿主标题，保证顺序稳定
  for (const p of spec.pages) allocator.idForTitle(p.title);
  const wired = autoWireListActionsToForms(
    spec.pages,
    opts?.prd || "",
    allocator,
  );
  let html = ensureBuilderShellAssets(emptyShellHtml());
  const bindings: ScopeBindingOverride[] = [];
  const navOrder: string[] = [];
  let freeRegionCount = 0;

  // 先宿主屏，再内嵌
  const hosts = wired.filter((p) => !p.embedded);
  const embeds = wired.filter((p) => p.embedded);
  const ordered = [...hosts, ...embeds];

  let firstHost = true;
  for (const p of ordered) {
    const platform: ScopePlatform =
      (opts?.confirmedPagePlan?.pages.find(page=>page.title===(p.parentTitle||p.title))?.platform || opts?.confirmedPagePlan?.platform || p.platform) === "mobile" ? "mobile" : "web";
    const surfaceId = allocator.idForTitle(p.title);
    const parentTitle = String(p.parentTitle || "").trim();
    const parentScreenId = parentTitle
      ? allocator.idForTitle(parentTitle)
      : null;
    // 弹窗表单：modal 表面；整页表单：screen + embedded
    let blocksNorm = applyQueryFieldCanonicalization(
      dedupeListPageBuilderBlocks(normalizeBlocks(p.blocks)),
    );
    // 表单块带上稳定 surfaceId，避免编辑时再随机生成
    blocksNorm = blocksNorm.map((b) =>
      b.type === "detail" || b.type === "modal"
        ? { ...b, surfaceId }
        : b,
    );
    const detail = blocksNorm.find((b) => b.type === "detail");
    const detailIsPage =
      detail?.type === "detail" &&
      (detail.interactType || "modal") === "page";
    const useKind: "screen" | "modal" =
      p.embedded && detail && !detailIsPage
        ? "modal"
        : p.kind === "modal"
          ? "modal"
          : "screen";

    let blocks = sortBlocksForScreen(blocksNorm);
    if (platform === "mobile" && useKind === "screen" && !p.embedded) {
      if (!blocks.some((b) => b.type === "pageTitle")) {
        blocks = [
          { ...createDefaultBlock("pageTitle"), title: p.title },
          ...blocks,
        ];
      }
    }

    html = upsertPrototypeSurface(html, {
      surfaceId,
      title: p.title,
      kind: useKind,
      parentScreenId: p.embedded ? parentScreenId : null,
      blocks,
      makeActive: !p.embedded && useKind === "screen" && firstHost,
      platform,
      embedded: Boolean(p.embedded),
      embeddedKind:
        p.embedded && detail?.type === "detail" ? "detail" : undefined,
    });
    if (!p.embedded && useKind === "screen") firstHost = false;

    const free = wrapAiFreeHtml(p.freeHtml || "");
    if (free) {
      freeRegionCount += 1;
      html = appendUnmarkedHtmlToSurfaceMain(
        html,
        surfaceId,
        free,
        p.freeHtmlPlace || "auto",
      );
    }

    // 内嵌表单不进左侧影响范围目录
    if (p.embedded) continue;

    const scopeId = `screen-${surfaceId}`;
    navOrder.push(scopeId);
    bindings.push({
      scopeId,
      title: p.title,
      manual: false,
      source: "requirements",
      surfaceKind: "screen",
      surfaceId,
      parentScreenId: null,
      blocks,
      brief: null,
      prdTitle: p.title,
      platform,
    });
  }

  html = repairMissingBoundSurfaceTargets(html);

  const hostPages = ordered.filter((p) => !p.embedded);
  const emptyHosts = hostPages.filter((p) => {
    const blocksNorm = dedupeListPageBuilderBlocks(normalizeBlocks(p.blocks));
    const hasBlock = blocksNorm.some((b) =>
      ["query", "table", "cardList", "detail", "action", "shortcut", "card", "chart"].includes(
        b.type,
      ),
    );
    const hasFree = String(p.freeHtml || "").trim().length > 0;
    return !hasBlock && !hasFree;
  });
  if (emptyHosts.length === hostPages.length && hostPages.length > 0) {
    const names = emptyHosts.map((p) => p.title).join("、");
    throw new Error(
      `组件 JSON 未生成有效内容（${names} 的 blocks 为空且无 freeHtml）。请重试或改用「AI 自由生成」。`,
    );
  }

  return {
    html,
    bindings,
    navOrder,
    pageCount: ordered.length,
    freeRegionCount,
  };
}

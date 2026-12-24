/**
 * 将本站原型 + PRD 打包为 Figma 插件可导入的 JSON，
 * 再经官方 Axure 插件粘贴进 Axure RP。
 */

import {
  activatePrototypeScope,
  buildImpactScopes,
  extractPrdSectionByTitle,
  parsePrototypeScreens,
  parsePrototypeSurfaces,
  type PrototypeSurfaceKind,
} from "./impactScope";

export const PM_FIGMA_EXPORT_VERSION = 1 as const;
export const PM_FIGMA_EXPORT_MIME = "application/x-pm-design-figma+json";

export type PmFigmaScreenExport = {
  id: string;
  title: string;
  /** 单屏独立 HTML（备份；图层转换失败时可手动导入） */
  html: string;
  /** 对应 PRD 章节（纯文本，便于粘贴） */
  prdSection: string;
  /** 网页端 html→figma 图层树（插件优先用这个） */
  layers?: unknown;
  /** 表面类型：整页 / 弹窗 / 抽屉 */
  surfaceKind?: PrototypeSurfaceKind;
};

export type PmFigmaExportPayload = {
  version: typeof PM_FIGMA_EXPORT_VERSION;
  kind: "pm-design-figma-export";
  projectId: string;
  projectName: string;
  exportedAt: string;
  /** 完整 PRD Markdown */
  prd: string;
  screens: PmFigmaScreenExport[];
  /** 给用户看的下一步（中文） */
  nextSteps: string[];
};

/** 从完整原型抽出单屏可预览 HTML（含弹窗/抽屉打开态） */
export function buildStandaloneScreenHtml(
  fullHtml: string,
  screenId: string,
  screenTitle: string,
  scope?: {
    surfaceKind?: "screen" | "modal" | "drawer";
    overlayId?: string;
    parentScreenId?: string;
  },
): string {
  const surfaceKind = scope?.surfaceKind || "screen";
  const hostId = scope?.parentScreenId || screenId;
  const overlayId =
    surfaceKind === "modal" || surfaceKind === "drawer"
      ? scope?.overlayId
      : undefined;

  const activated = activatePrototypeScope(fullHtml, {
    screenId: hostId,
    title: screenTitle,
    surfaceKind,
    overlayId,
    parentScreenId: scope?.parentScreenId || hostId,
  });
  const styleBlocks = Array.from(
    activated.matchAll(/<style[^>]*>[\s\S]*?<\/style>/gi),
  ).map((m) => m[0]);
  const headLinks = Array.from(
    activated.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi),
  ).map((m) => m[0]);

  let bodyInner = activated;
  const bodyMatch = activated.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (bodyMatch) bodyInner = bodyMatch[1];

  const hostEsc = cssEscape(hostId);
  const overlayEsc = overlayId ? cssEscape(overlayId) : "";

  // 静态强制显隐：转 Figma 图层时不依赖脚本时机
  const hideOthers = `
<style data-pm-figma-solo>
  .screen:not(.active):not([id="${hostEsc}"]) { display: none !important; }
  .screen.active,
  .screen[id="${hostEsc}"] {
    visibility: visible !important;
    pointer-events: auto !important;
  }
  /* 默认藏起其它弹层 */
  .modal:not(.show):not(.active),
  .drawer:not(.show):not(.active),
  .modal-overlay:not(.show):not(.active),
  .drawer-overlay:not(.show):not(.active) {
    display: none !important;
  }
  ${
    overlayEsc
      ? `
  /* 当前导出的弹窗/抽屉强制显示 */
  [id="${overlayEsc}"] {
    display: flex !important;
    visibility: visible !important;
    opacity: 1 !important;
    pointer-events: auto !important;
  }
  [id="${overlayEsc}"].modal-overlay,
  [id="${overlayEsc}"].drawer-overlay {
    display: flex !important;
    align-items: center;
    justify-content: center;
  }
  `
      : `
  .modal, .drawer, .modal-overlay, .drawer-overlay {
    display: none !important;
  }
  `
  }
  body { margin: 0; background: #f5f5f5; }
</style>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(screenTitle)}</title>
${headLinks.join("\n")}
${styleBlocks.join("\n")}
${hideOthers}
</head>
<body data-pm-screen="${escapeHtml(hostId)}" data-pm-scope="${escapeHtml(screenTitle)}"${
    overlayId ? ` data-pm-overlay="${escapeHtml(overlayId)}"` : ""
  }>
${bodyInner}
</body>
</html>`;
}

function cssEscape(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function surfaceExportTitle(
  kind: PrototypeSurfaceKind,
  title: string,
): string {
  if (kind === "modal") return title.includes("弹窗") ? title : `${title} · 弹窗`;
  if (kind === "drawer")
    return title.includes("抽屉") ? title : `${title} · 抽屉`;
  return title;
}

export function buildPmFigmaExport(input: {
  projectId: string;
  projectName: string;
  prototypeHtml: string;
  prd: string;
  requirements?: string;
}): PmFigmaExportPayload {
  const { projectId, projectName, prototypeHtml, prd, requirements = "" } =
    input;

  const scopes = buildImpactScopes(requirements, prd, prototypeHtml);
  const surfaces = parsePrototypeSurfaces(prototypeHtml);
  const parsedScreens = parsePrototypeScreens(prototypeHtml);

  const screens: PmFigmaScreenExport[] = [];
  const seen = new Set<string>();

  const pushExport = (opts: {
    id: string;
    title: string;
    hostId: string;
    surfaceKind: PrototypeSurfaceKind;
    overlayId?: string;
    parentScreenId?: string;
    prdSection: string;
  }) => {
    const key = `${opts.surfaceKind}:${opts.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    screens.push({
      id: opts.id,
      title: surfaceExportTitle(opts.surfaceKind, opts.title),
      surfaceKind: opts.surfaceKind,
      html: buildStandaloneScreenHtml(
        prototypeHtml,
        opts.hostId,
        opts.title,
        {
          surfaceKind: opts.surfaceKind,
          overlayId: opts.overlayId,
          parentScreenId: opts.parentScreenId || opts.hostId,
        },
      ),
      prdSection: opts.prdSection,
    });
  };

  // 1) 先按影响范围/PRD 导出（保留用户熟悉的顺序与 PRD 章节）
  for (const scope of scopes) {
    const targetId = scope.overlayId || scope.screenId;
    if (!targetId) continue;
    const kind = scope.surfaceKind || "screen";
    const hostId =
      scope.parentScreenId || scope.screenId || targetId;
    pushExport({
      id: targetId,
      title: scope.title,
      hostId,
      surfaceKind: kind,
      overlayId: scope.overlayId,
      parentScreenId: scope.parentScreenId,
      prdSection:
        scope.prdMarkdown ||
        extractPrdSectionByTitle(prd, scope.title) ||
        "",
    });
  }

  // 2) 补全原型里有、但影响范围没写的屏 / 弹窗 / 抽屉（列表点进去的页、弹层等）
  const screenList = surfaces.filter((s) => s.kind === "screen");
  for (const surface of surfaces) {
    const hostId =
      surface.kind === "screen"
        ? surface.id
        : surface.parentScreenId ||
          screenList[0]?.id ||
          surface.id;
    pushExport({
      id: surface.id,
      title: surface.title || surface.id,
      hostId,
      surfaceKind: surface.kind,
      overlayId:
        surface.kind === "modal" || surface.kind === "drawer"
          ? surface.id
          : undefined,
      parentScreenId: surface.parentScreenId || hostId,
      prdSection:
        extractPrdSectionByTitle(prd, surface.title) ||
        extractPrdSectionByTitle(prd, surface.id) ||
        "",
    });
  }

  // 影响范围里没有屏时，退回解析到的全部屏
  if (!screens.length && parsedScreens.length) {
    for (const s of parsedScreens) {
      pushExport({
        id: s.id,
        title: s.title,
        hostId: s.id,
        surfaceKind: "screen",
        prdSection: extractPrdSectionByTitle(prd, s.title) || "",
      });
    }
  }

  // 仍无屏：整份原型当一屏
  if (!screens.length && prototypeHtml.trim()) {
    screens.push({
      id: "full",
      title: projectName || "完整原型",
      surfaceKind: "screen",
      html: prototypeHtml.startsWith("<!")
        ? prototypeHtml
        : `<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body>${prototypeHtml}</body></html>`,
      prdSection: prd,
    });
  }

  return {
    version: PM_FIGMA_EXPORT_VERSION,
    kind: "pm-design-figma-export",
    projectId,
    projectName: projectName || "未命名项目",
    exportedAt: new Date().toISOString(),
    prd,
    screens,
    nextSteps: [
      "在侧栏「设置」下载 Figma 插件 zip，解压后 Import plugin from manifest",
      "打开插件 → 选择本导出的 .pm-figma.json 文件 → 导入",
      "画布上每一屏、弹窗、抽屉各一块（左原型 / 右 PRD）",
      "安装官方 Axure 插件 → 选中「… / 原型」→ Copy Selection for RP → Axure 粘贴",
    ],
  };
}

export function downloadPmFigmaExport(payload: PmFigmaExportPayload) {
  const nameSafe = (payload.projectName || "export")
    .replace(/[^\w\u4e00-\u9fff\-]+/g, "_")
    .slice(0, 40);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nameSafe}-figma.pm-figma.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function copyPmFigmaExport(payload: PmFigmaExportPayload) {
  const text = JSON.stringify(payload);
  await navigator.clipboard.writeText(text);
}

type HtmlToFigmaApi = {
  htmlToFigma: (el: Element | string, useFrames?: boolean) => unknown;
};

let cachedApi: HtmlToFigmaApi | null = null;

async function loadHtmlToFigmaApi(): Promise<HtmlToFigmaApi> {
  if (cachedApi) return cachedApi;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(
      "script[data-pm-html-to-figma]",
    ) as HTMLScriptElement | null;
    if (existing && (window as unknown as { htmlToFigma?: HtmlToFigmaApi }).htmlToFigma) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = "/vendor/html-to-figma-browser.js";
    s.async = true;
    s.dataset.pmHtmlToFigma = "1";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("无法加载 HTML→Figma 转换脚本"));
    document.head.appendChild(s);
  });
  const api = (window as unknown as { htmlToFigma?: HtmlToFigmaApi }).htmlToFigma;
  if (!api?.htmlToFigma) {
    throw new Error("HTML→Figma 转换脚本未就绪");
  }
  cachedApi = api;
  return api;
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** 在隐藏 iframe 里渲染单屏 HTML，转成 Figma 图层 JSON */
export async function convertScreenHtmlToLayers(
  html: string,
): Promise<unknown | null> {
  const iframe=document.createElement("iframe");
  iframe.setAttribute("sandbox","allow-scripts");
  iframe.style.cssText="position:fixed;left:-10000px;top:0;width:1280px;height:800px;opacity:0;pointer-events:none;border:0";
  const id=crypto.randomUUID();
  const vendor=JSON.stringify(`${window.location.origin}/vendor/html-to-figma-browser.js`).replace(/</g,"\\u003c");
  const runtime=`<script>(async function(){try{await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=${vendor};s.onload=resolve;s.onerror=()=>reject(Error('转换脚本加载失败'));document.head.appendChild(s)});await new Promise(r=>setTimeout(r,350));await Promise.all(Array.from(document.images).map(i=>Promise.race([i.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1500))])));const result=window.htmlToFigma.htmlToFigma(document.body,true);parent.postMessage({type:'pm-figma-result',id:${JSON.stringify(id)},result},'*')}catch(e){parent.postMessage({type:'pm-figma-result',id:${JSON.stringify(id)},error:String(e)},'*')}})();</script>`;
  try{return await new Promise<unknown>((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',receive);};
    const receive=(event:MessageEvent)=>{if(event.source!==iframe.contentWindow||event.data?.type!=='pm-figma-result'||event.data.id!==id)return;cleanup();event.data.error?reject(new Error(event.data.error)):resolve(event.data.result);};
    const timer=setTimeout(()=>{cleanup();reject(new Error('Figma转换超时'));},60000);
    window.addEventListener('message',receive);
    iframe.srcdoc=/<\/body>/i.test(html)?html.replace(/<\/body>/i,runtime+'</body>'):html+runtime;
    document.body.appendChild(iframe);
  });}finally{iframe.remove();}
}

/** 为导出包补齐每屏 layers（下载/复制前调用） */
export async function enrichExportWithLayers(
  payload: PmFigmaExportPayload,
  onProgress?: (done: number, total: number) => void,
): Promise<PmFigmaExportPayload> {
  const screens = [];
  const total = payload.screens.length;
  for (let i = 0; i < total; i++) {
    const s = payload.screens[i];
    onProgress?.(i, total);
    const layers = await convertScreenHtmlToLayers(s.html);
    screens.push({ ...s, layers: layers ?? undefined });
  }
  onProgress?.(total, total);
  return { ...payload, screens };
}

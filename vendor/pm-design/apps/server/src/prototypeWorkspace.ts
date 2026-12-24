import {PROTOTYPE_VISUAL_CONTINUITY_RULE} from '../../shared/prototypeVisualStyle.js';
import {prototypeVisualReferences} from './prototypeVisualStyleReference.js';
import {prototypeDesignSupplement} from './prototypeDesignSupplement.js';
import {prototypeHtmlDocuments,documentForSurface,replaceHtmlDocument,resolveHtmlDocument} from '../../shared/prototypeHtmlDocuments.js';
import {PROGRESSIVE_PROTOTYPE_DELIVERY} from './prototypeProgressiveDelivery.js';
import {freeChatExecutionTask} from './freeChatExecutionPolicy.js';
import {buildPrototypeSourceIndex} from './prototypeSourceIndex.js';
import {stampPrototypeNodeIds} from '../../web/src/prototypeNodeIdentity.js';
import {validateInteractionPlan,aiManagedInteractionPlan} from './prototypeInteractionPlan.js';
import {isApiProvider} from '../../shared/apiProviders.js';
import {sealPrototypeSource,stripAcceptedSeal} from './prototypeAcceptedContent.js';
import {prototypeEditPlanPrompt,validatePrototypeEditPlan,type PrototypeEditPlan} from './prototypeEditPlan.js';
import {validateConfirmedPrototypePages} from "./prototypePagePlanAcceptance.js";
import type {PrototypePagePlan} from "../../shared/prototypePagePlan.js";
import {carryPrototypeBackdrops} from "../../web/src/prototypeOverlayOwnership.js";
import {repairDuplicateAutoActionBindings} from "../../web/src/prototypeAutoActionRepair.js";
import { missingFinalPrototypeHandlers } from "./prototypeFinalInteractions.js";
import {annotatePrototypeStyleComponents} from './prototypeStyleMapping.js';
import {parseFragment} from 'parse5';
import {hasSelectedVisualStyle, buildPrototypeTaskRules, PROTOTYPE_EXECUTION_DISCIPLINE} from './prototypePromptPolicy.js';
import {compactPrototypeSystemText} from './prototypePromptCompaction.js';

import {buildAcceptancePreviews} from './prototypePreviewAcceptance.js';
import { withPrototypeReadCache } from "./prototypeReadCache.js";
import { Script } from "node:vm";
import { ensureRequestedDialogTrigger } from "./prototypeDialogTrigger.js";
import { validateMobilePrototypeAcceptance } from "./prototypeMobileAcceptance.js";
import { repairRemovedPrototypeDomReferences } from "./prototypeDomReferences.js";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { PROJECTS_DIR } from "./config.js";
import { validateChangedPrototypeContainerWrites } from "./prototypeInteractionSafety.js";
import { mergeAuthorizedDynamicScripts } from "./prototypeDynamicScript.js";
import { looksLikePrototypeHtmlSurface } from "./prototypeGenerationMode.js";
import {
  extractPrototypeIntentAssertions,
  isNonLiteralVisualPrototypeLabel,
  isVisualReferencePrototypeIntent,
  prototypeControlRequirementSatisfied,
  prototypeIntentControlKind,
  prototypeIntentSemanticAnchor,
} from "./prototypeOperations.js";
import { sanitizePrototypeCandidateSource } from "./prototypeSanitize.js";
import { repairPrototypeScriptNestedQuotes } from "./prototypeScriptQuoteRepair.js";
import {
  filterScriptsForSurfaceMarkup,
  isPrototypeContentRemovalIntent,
  isPrototypePageChromeAdditionIntent,
  listPrototypeSurfacesDeep,
  listPrototypeSurfaces,
  mergePrototypeByAllowedScopes,
  validateCanonicalPrototypeEdit,
  validatePrototypeSafeUpdate,
  validatePrototypeInlineInteractions,
  repairMissingPrototypeSurfaceHandlers,
  validatePrototypeStructureComplete,
} from "./prototypeSafety.js";
import {
  normalizePrototypeNodeIds,
} from "./prototypeSource.js";

export type PrototypeSourceWorkspace = {
  documentId?: string;
  documentBaseHtml?: string;
  autonomousEdit?: boolean;
  completeFileDelivery?: boolean;
  /** Brief-only creation does not materialize project documents. */
  omitProjectDocuments?: boolean;
  root: string;
  sourcePath: string;
  previewPath: string;
  visualReferencePath?: string;
  taskPath: string;
  prdPath: string;
  manifestPath: string;
  baseRevision: number;
  baseDigest: string;
  baseHtml: string;
  basePrd: string;
  generationMode?: "free" | "components" | "library";
  hadBaseSource: boolean;
  allowedScopes: string[];
  allowedSurfaceIds: string[];
  /** 用户实际点名的表面。随页面带上的其它弹窗可以不出现在模型回复里。 */
  explicitSurfaceIds?: string[];
  userIntent: string;
  /** Selected from the actual task, not a brittle heading spelling. */
  selectedVisualStyle?: boolean;
  /** 本轮是否真实附带了参考图片；不能仅根据文案里的“截图”推断。 */
  hasImageReference: boolean;
  confirmedPagePlan?: PrototypePagePlan;
  /** 未引用样式修改，且当前影响范围已有原型页：沿用该页样式，不另起视觉。 */
  inheritExistingPageStyle?: boolean;
  requiredPageChrome?: boolean;
  isolatedNewPage?: boolean;
  editPlan?: PrototypeEditPlan;
  allowFullPageReplacement: boolean;
  allowMissingSurfaceCreation: boolean;
  /** 联合修改时 PRD.md 也是本轮必须落地并由 Host 读取的正式候选。 */
  requirePrdUpdate: boolean;
};

type WorkspaceManifest = {
  executionPolicy?: 'ai-autonomous'|'scoped';
  format: 1;
  projectId: string;
  runId: string;
  baseRevision: number;
  baseDigest: string;
  allowedScopes: string[];
  allowedSurfaceIds: string[];
  createdAt: string;
  status: "editing" | "validated" | "rejected";
  candidateDigest?: string;
  failureReason?: string;
  /** 中文意图覆盖仅用于诊断，不参与正式源码提交判定。 */
  advisoryReasons?: string[];
};

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/** Initial creation has no existing target to edit. Normalize only a unique NEW
 * page; a candidate reusing an existing page id can never acquire that authority. */
export function normalizeInitialPrototypeCandidate(workspace:Pick<PrototypeSourceWorkspace,'allowMissingSurfaceCreation'|'allowedScopes'|'allowedSurfaceIds'>,base:string,candidate:string):string {
 if(!workspace.allowMissingSurfaceCreation || workspace.allowedSurfaceIds.length || workspace.allowedScopes.length!==1)return candidate;
 const normalize=(value:string|null)=>String(value||'').replace(/\s+/g,'').replace(/(?:页面|页)$/u,'').toLowerCase();
 const scope=workspace.allowedScopes[0];
 const before=listPrototypeSurfacesDeep(base);
 if(before.some(surface=>normalize(surface.scope)===normalize(scope)))return candidate;
 const baseIds=new Set(before.map(surface=>surface.id).filter(Boolean));
 const surfaces=listPrototypeSurfacesDeep(candidate);
 const pages=surfaces.filter(surface=>surface.kind==='screen' && !surfaces.some(parent=>parent!==surface && parent.start<surface.start && surface.start+surface.html.length<=parent.start+parent.html.length));
 const matching=pages.filter(page=>normalize(page.scope)===normalize(scope)&&(!page.id||!baseIds.has(page.id)));
 const fresh=pages.filter(page=>!page.id || !baseIds.has(page.id));
 if(matching.length>1||(!matching.length&&fresh.length!==1))return candidate;
 const page=matching[0]||fresh[0];
 const escaped=scope.replace(/[&"<>]/g,char=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[char]!));
 let fragment=page.html.replace(/^<[^>]+>/,opening=>/\bdata-scope\s*=/.test(opening)
  ? opening.replace(/\bdata-scope\s*=\s*(["'])[\s\S]*?\1/,`data-scope="${escaped}"`)
  : opening.replace(/>$/,` data-scope="${escaped}">`));
 if(before.length && !/\bdata-pm-independent-page=/.test(fragment.slice(0,fragment.indexOf('>'))))fragment=fragment.replace(/^<[^>]+>/,opening=>opening.replace(/>$/,' data-pm-independent-page="1">'));
 if(!page.id){
  const id='pm-scope-'+createHash('sha256').update(scope).digest('hex').slice(0,16);
  if(baseIds.has(id))return candidate;
  fragment=fragment.replace(/^<([a-z][\w:-]*)\b/i,`<$1 id="${id}"`);
 }
 return candidate.slice(0,page.start)+fragment+candidate.slice(page.start+page.html.length);
}

function escapeHtmlAttr(value: string): string {
  return String(value || "").replace(/[&"<>]/g, (char) =>
    ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[char]!,
  );
}

/**
 * DeepSeek 等模型常把 data-scope 写在遮罩层，或只给 class="modal" 面板、漏写
 * data-scope。验收认的是 .modal / .drawer 根节点。对嵌在已授权页面内、且
 * 缺少 data-scope 的新弹窗/抽屉，按宿主页范围自动补齐，避免无谓重试失败。
 */
export function stampAuthorizedOverlayScopes(
  html: string,
  allowedScopes: string[],
  allowedSurfaceIds: string[] = [],
): string {
  const scopes = (allowedScopes || []).map((s) => String(s || "").trim()).filter(Boolean);
  if (!scopes.length || !String(html || "").trim()) return html;
  const normalize = (value: string | null) =>
    String(value || "")
      .replace(/\s+/g, "")
      .replace(/(?:页面|页)$/u, "")
      .toLowerCase();
  const allowedKeys = new Set(scopes.map(normalize));
  const allowedIds = new Set(
    (allowedSurfaceIds || []).map((id) => String(id || "").trim()).filter(Boolean),
  );
  const surfaces = listPrototypeSurfacesDeep(html);
  const screens = surfaces.filter((surface) => surface.kind === "screen");
  const patches: Array<{ start: number; end: number; next: string }> = [];

  for (const surface of surfaces) {
    if (surface.kind !== "modal" && surface.kind !== "drawer") continue;
    if (String(surface.scope || "").trim()) continue;
    const host =
      screens.find(
        (screen) =>
          screen.start < surface.start &&
          surface.start + surface.html.length <=
            screen.start + screen.html.length,
      ) ||
      (surface.parentScreenId
        ? screens.find((screen) => screen.id === surface.parentScreenId)
        : undefined);
    let scopeName = "";
    if (host?.scope && allowedKeys.has(normalize(host.scope))) {
      scopeName = String(host.scope).trim();
    } else if (
      host &&
      ((host.id && allowedIds.has(host.id)) || scopes.length === 1)
    ) {
      // 宿主已授权但展示名尚未写上，或本轮只有一个影响范围：用授权范围名。
      scopeName = scopes[0];
    } else if (!host && scopes.length === 1) {
      scopeName = scopes[0];
    }
    if (!scopeName) continue;

    const openEnd = surface.html.indexOf(">");
    if (openEnd < 0) continue;
    let opening = surface.html.slice(0, openEnd + 1);
    const escaped = escapeHtmlAttr(scopeName);
    if (/\bdata-scope\s*=/.test(opening)) {
      opening = opening.replace(
        /\bdata-scope\s*=\s*(["'])[\s\S]*?\1/i,
        `data-scope="${escaped}"`,
      );
    } else {
      opening = opening.replace(/>$/, ` data-scope="${escaped}">`);
    }
    const parentId = String(
      surface.parentScreenId || host?.id || "",
    ).trim();
    if (parentId && !/\bdata-parent-screen\s*=/.test(opening)) {
      opening = opening.replace(
        />$/,
        ` data-parent-screen="${escapeHtmlAttr(parentId)}">`,
      );
    }
    patches.push({
      start: surface.start,
      end: surface.start + openEnd + 1,
      next: opening,
    });
  }

  if (!patches.length) return html;
  patches.sort((a, b) => b.start - a.start);
  let next = html;
  for (const patch of patches) {
    next = `${next.slice(0, patch.start)}${patch.next}${next.slice(patch.end)}`;
  }
  return next;
}

/** Validate the selected page itself, never count another scope's app shell. */
export function requiredPrototypePageChromeError(workspace: Pick<PrototypeSourceWorkspace,'requiredPageChrome'|'allowedScopes'|'allowedSurfaceIds'|'allowMissingSurfaceCreation'>, html: string): string | null {
 if(!workspace.requiredPageChrome)return null;
 const normalize=(value:string|null)=>String(value||'').replace(/\s+/g,'').replace(/(?:页面|页)$/u,'');
 const pages=listPrototypeSurfacesDeep(html).filter(page=>page.kind==='screen' &&
  (workspace.allowedSurfaceIds.length?Boolean(page.id&&workspace.allowedSurfaceIds.includes(page.id)):!workspace.allowedScopes.length||workspace.allowedScopes.some(scope=>normalize(page.scope)===normalize(scope))));
 for(const page of pages){
  const opening=page.html.slice(0,page.html.indexOf('>')+1);
  if(/data-pm-platform=["']mobile["']|data-pm-embedded=["']1["']/.test(opening))continue;
  if(!workspace.allowMissingSurfaceCreation&&!/data-pm-independent-page=["']1["']/.test(opening))continue;
  // Presence check only: authors choose the container and item markup freely.
  // Menu semantics are evidence, never a required tag/class/item structure.
  const attr=(node:any,name:string)=>node.attrs?.find((a:any)=>a.name===name)?.value||'';
  const hasContent=(node:any):boolean=>{
   if(['script','style','template'].includes(node.tagName))return false;
   if(node.nodeName==='#text')return !!node.value?.trim();
   if(['svg','img'].includes(node.tagName))return true;
   return (node.childNodes||[]).some(hasContent);
  };
  const findMenu=(node:any):boolean=>{
   const semantics=[attr(node,'id'),attr(node,'class'),attr(node,'aria-label'),attr(node,'data-region')].join(' ');
   const identified=['aside','nav','menu'].includes(node.tagName)||['navigation','menu','menubar','menuitem','tree','treeitem'].includes(attr(node,'role'))||attr(node,'aria-current')==='page'||/menu|nav|sidebar|sider|侧栏|导航|菜单/i.test(semantics);
   if(identified&&hasContent(node))return true;
   return (node.childNodes||[]).some(findMenu);
  };
  const hasMenu=findMenu(parseFragment(page.html));
  const hasHeader=/<header\b|\brole=["']tablist["']|\bclass=["'][^"']*\b(?:topbar|top-bar|header|page-tabs|page-tab-bar|tab-bar|tabs)\b/i.test(page.html);
  if(!hasMenu||!hasHeader)return `当前独立页面「${page.scope||page.id}」未完整实现独立 Web 页面规范：缺少${[!hasMenu?'本页侧栏菜单':'',!hasHeader?'本页顶部页签栏':''].filter(Boolean).join('、')}。请保留现有业务内容，在该 screen 根节点内补齐一次完整布局；其它影响范围或根节点外的旧菜单不能复用，不得修改它们。`;
 }
 return null;
}

/** Chrome repairs need a full page, not node operations. Qwen invents update-content and drops version. */
export function draftPrototypeRepairInstruction(reason: string): string {
  if (!/设计草稿或 HTML 占位/u.test(String(reason || ""))) return "";
  return "【页面重交】请返回一份完整的 <artifact type=\"prototype\"> HTML。页码里的 <span>...</span> 可以保留，不能用省略号代替整页。侧栏和页签写在 section.screen 里面。不要返回 prototype-operations，也不要自造 update-content 或 modify。";
}

export function webPageChromeRepairInstruction(reason: string): string {
  if (!/未完整实现独立 Web 页面规范/u.test(String(reason || ""))) return "";
  return "【页面骨架自动修复】侧栏菜单和顶部页签必须写在报错里点名的那个 section.screen 根节点里面，不能写在 screen 外面的 body 或 .app 上。保留该页已有的查询、表格和按钮，其它页面不要改。本轮不要返回 prototype-operations，也不要自造 update-content。能改文件就直接改 prototype.html；不能改文件就只返回一份完整的 <artifact type=\"prototype\"> HTML。";
}

export function stripStructuredPrototypeProtocol(message: string): string {
  return String(message || "")
    .replace(/\n*【原型修改事务协议（最高优先级）】[\s\S]*$/u, "")
    .replace(/\n*【只调整样式，禁止删除和重画整页】[\s\S]*$/u, "")
    .trim();
}

function compactVisibleText(value: string): string {
  return String(value || "")
    .replace(/<!--[^]*?-->/g, " ")
    .replace(/<(?:style|script)\b[^>]*>[^]*?<\/(?:style|script)\s*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function semanticValues(value: string): string[] {
  const source = String(value || "")
    .replace(/<!--[^]*?-->/g, " ")
    .replace(/<(?:style|script)\b[^>]*>[^]*?<\/(?:style|script)\s*>/gi, " ");
  const values = source
    .split(/<[^>]+>/g)
    .map(compactVisibleText)
    .filter(Boolean);
  for (const match of source.matchAll(
    /\b(?:placeholder|title|aria-label|value|data-section|data-region|data-label)\s*=\s*(["'])([^"']*)\1/gi,
  )) {
    const normalized = compactVisibleText(match[2] || "");
    if (normalized) values.push(normalized);
  }
  return values;
}

/**
 * “页眉”描述的是结构而不是必须展示在页面上的文字。文件源码模式里 Agent
 * 通常会写成 <header>、role="banner" 或 .page-header；若仍用可见文案
 * includes("页眉") 验收，会把正确产物误判为未完成。
 */
function countPageHeaderStructures(value: string): number {
  const openingTags = String(value || "").match(/<[a-z][^>]*>/gi) || [];
  return openingTags.filter((tag) => {
    if (/^<header\b/i.test(tag)) return true;
    if (/\brole\s*=\s*(["'])banner\1/i.test(tag)) return true;
    const identity = [...tag.matchAll(/\b(?:class|id)\s*=\s*(["'])([^"']+)\1/gi)]
      .map((match) => match[2] || "")
      .join(" ")
      .toLowerCase();
    return /(?:^|[\s_-])(?:page[-_]?header|header|top[-_]?bar|top[-_]?nav|navbar|app[-_]?bar|masthead)(?:$|[\s_-])/.test(
      identity,
    );
  }).length;
}

function isPageHeaderRequirement(label: string): boolean {
  return /^(?:新增|增加|添加|加上)?(?:页面)?(?:页眉|顶部栏|顶栏|页面头部|header|topbar)$/i.test(
    compactVisibleText(label),
  );
}

/** Authorize existing owned descendants from the trusted base, including details
 * migrated from drawers to screens. A selected child never authorizes its parent
 * or siblings; independent and other-scope screens are not inferred as owned. */
function withOwnedPageSurfaces(baseHtml: string, selectedIds: string[]): string[] {
  const surfaces = listPrototypeSurfacesDeep(baseHtml);
  const ids = new Set(selectedIds);
  let changed=true;
  while(changed){
    changed=false;
    for(const surface of surfaces){
      if(!surface.id||ids.has(surface.id)||!surface.parentScreenId)continue;
      const parents=surfaces.filter(parent=>parent.id===surface.parentScreenId);
      if(parents.length!==1||!ids.has(surface.parentScreenId))continue;
      if(surface.kind==='screen'&&(!surface.scope||surface.scope!==parents[0].scope))continue;
      ids.add(surface.id);changed=true;
    }
  }
  return [...ids];
}

function workspaceTargetSource(
  workspace: PrototypeSourceWorkspace,
  html: string,
): string {
  const surfaces = listPrototypeSurfacesDeep(html).sort((a, b) => a.start - b.start);
  const ids = new Set(workspace.allowedSurfaceIds);
  const normalizeScope = (value: string | null) =>
    String(value || "")
      .replace(/\s+/g, "")
      .replace(/(?:页面|页)$/u, "")
      .toLowerCase();
  const scopeKeys = new Set(workspace.allowedScopes.map(normalizeScope));
  const selected = surfaces.filter((surface) =>
    ids.size
      ? Boolean(surface.id && ids.has(surface.id))
      : scopeKeys.has(normalizeScope(surface.scope)),
  );
  const nonOverlapping = selected.filter(
    (surface, index) =>
      !selected.slice(0, index).some(
        (parent) =>
          parent.start < surface.start &&
          surface.start + surface.html.length <= parent.start + parent.html.length,
      ),
  );
  return nonOverlapping.map((surface) => surface.html).join("\n");
}

function screenshotVisualStyleError(
  workspace: PrototypeSourceWorkspace,
  beforeTarget: string,
  afterTarget: string,
  candidateHtml: string,
): string | null {
  if (!workspace.hasImageReference) return null;
  const classNames = (html: string) => {
    const names = new Set<string>();
    for (const match of String(html || "").matchAll(/\bclass\s*=\s*(["'])([^"']+)\1/gi)) {
      for (const name of String(match[2] || "").split(/\s+/)) {
        if (name) names.add(name);
      }
    }
    return names;
  };
  const beforeClasses = classNames(beforeTarget);
  const ignored = new Set(["screen", "active", "show", "hidden", "selected", "disabled"]);
  const targetClasses = [...classNames(afterTarget)].filter(
    (name) => !ignored.has(name),
  );
  const added = targetClasses.filter(
    (name) => !beforeClasses.has(name) && !ignored.has(name),
  );
  // 首次无样式回填后，重新生成可能复用同一批 class；因此不能只检查新增 class。
  // 有大量新增类时检查新增类，否则检查目标页全部类在候选文档中的实际 CSS 覆盖。
  const checked = added.length >= 5 ? added : targetClasses;
  if (checked.length < 5) return null;
  const availableCss = [...String(candidateHtml || "").matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => String(match[1] || ""))
    .join("\n");
  const covered = new Set<string>();
  for (const name of checked) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\.${escaped}(?![\\w-])`).test(availableCss)) covered.add(name);
    const inline = new RegExp(
      `<[^>]*\\bclass=["'][^"']*\\b${escaped}\\b[^"']*["'][^>]*\\bstyle=["'][^"']+`,
      "i",
    );
    if (inline.test(afterTarget)) covered.add(name);
  }
  if (covered.size / checked.length >= 0.6) return null;
  const missing = checked.filter((name) => !covered.has(name)).slice(0, 8);
  return `截图页面包含 ${checked.length} 个需要检查的自定义 class，但只有 ${covered.size} 个具有有效 CSS 或内联样式。请在授权 .screen 内补充完整 <style>，至少覆盖布局、间距、颜色、卡片和分栏；当前缺少：${missing.join("、")}`;
}

function explicitInputAutofillInteractionError(
  workspace: PrototypeSourceWorkspace,
  targetHtml: string,
  candidateHtml: string,
): string | null {
  const intent = String(workspace.userIntent || "");
  if (
    !/(?:点击|选择)[^。；;\n]{0,50}(?:自动)?(?:带入|填入|写入|回填)[^。；;\n]{0,30}输入框/.test(
      intent,
    )
  ) {
    return null;
  }
  const selectionButtons = [
    ...String(targetHtml || "").matchAll(
      /<button\b([^>]*)>\s*(?:选择|选用|使用)\s*<\/button>/gi,
    ),
  ];
  if (!selectionButtons.length) return "自动带入输入框缺少“选择”操作按钮";
  if (!selectionButtons.every((match) => /\bonclick\s*=/.test(match[1] || ""))) {
    return "自动带入输入框的“选择”按钮缺少点击事件";
  }
  if (!/<(?:input|textarea)\b/i.test(targetHtml)) {
    return "自动带入输入框缺少目标 input/textarea 节点";
  }
  if (!/\.value\s*=|setAttribute\s*\(\s*["']value["']/i.test(candidateHtml)) {
    return "自动带入输入框的点击事件没有写入目标输入值";
  }
  return null;
}

export type PrototypeScriptSyntaxCheckOptions = {
  /** 按影响范围保存时，只验收这些范围相关的脚本。 */
  allowedScopes?: string[];
  /** 按稳定表面 id 保存时，只验收这些表面相关的脚本。 */
  allowedSurfaceIds?: string[];
  /** 有底稿时：范围外、且正文未改动的旧脚本直接跳过。 */
  baseHtml?: string;
};

function normalizeScopeKey(value: string | null | undefined): string {
  return String(value || "")
    .replace(/\s+/g, "")
    .replace(/(?:页面|页)$/u, "")
    .toLowerCase();
}

function scriptBodies(html: string): Set<string> {
  const bodies = new Set<string>();
  for (const match of String(html || "").matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    const type = match[1]
      .match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]
      ?.toLowerCase();
    if (type && !["text/javascript", "application/javascript"].includes(type)) {
      continue;
    }
    const body = String(match[2] || "").trim();
    if (body) bodies.add(body);
  }
  return bodies;
}

/**
 * 脚本语法验收。
 * - 整页/无范围：检查全部脚本
 * - 按影响范围保存：只检查当前范围表面内的脚本、绑到当前表面的脚本、
 *   以及相对底稿有改动的新脚本；其它旧页脚本不拦本次保存
 */
export function prototypeScriptSyntaxError(
  html: string,
  options: PrototypeScriptSyntaxCheckOptions = {},
): string | null {
  const allowedIds = new Set(
    (options.allowedSurfaceIds || [])
      .map((id) => String(id || "").trim())
      .filter(Boolean),
  );
  const allowedScopes = new Set(
    (options.allowedScopes || [])
      .map((scope) => normalizeScopeKey(scope))
      .filter(Boolean),
  );
  const scoped = allowedIds.size > 0 || allowedScopes.size > 0;
  const baseBodies = scoped && options.baseHtml
    ? scriptBodies(options.baseHtml)
    : null;
  const surfaces = scoped ? listPrototypeSurfacesDeep(html) : [];

  const scriptBelongsToCurrentScope = (
    attrs: string,
    body: string,
    bodyStart: number,
  ): boolean => {
    if (!scoped) return true;

    const surfaceId = attrs
      .match(/\bdata-pm-surface-id=["']([^"']+)["']/i)?.[1]
      ?.trim();
    if (surfaceId) {
      if (allowedIds.has(surfaceId)) return true;
      const bound = surfaces.find((surface) => surface.id === surfaceId);
      if (
        bound &&
        allowedScopes.has(normalizeScopeKey(bound.scope))
      ) {
        return true;
      }
      // 明确绑到其它表面的旧脚本：跳过
      return false;
    }

    const owner = surfaces.find(
      (surface) =>
        surface.start <= bodyStart &&
        bodyStart < surface.start + surface.html.length,
    );
    if (owner) {
      if (owner.id && allowedIds.has(owner.id)) return true;
      if (
        owner.parentScreenId &&
        allowedIds.has(owner.parentScreenId)
      ) {
        return true;
      }
      if (allowedScopes.has(normalizeScopeKey(owner.scope))) return true;
      return false;
    }

    // 无归属的全局脚本：底稿里原样存在的旧脚本跳过；本轮新增/改过的仍要验。
    if (baseBodies) return !baseBodies.has(String(body || "").trim());
    return true;
  };

  let index = 0;
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const type = match[1].match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (type && !["text/javascript", "application/javascript"].includes(type)) continue;
    if (!match[2].trim()) continue;
    index++;
    const bodyStart = match.index! + match[0].indexOf(">") + 1;
    if (!scriptBelongsToCurrentScope(match[1], match[2], bodyStart)) continue;
    try { new Script(match[2], {filename:`prototype-script-${index}.js`}); }
    catch(error) { return `原型第 ${index} 段脚本语法错误：${error instanceof Error ? error.message : String(error)}。请修复语法并保留原有交互，不能删除脚本规避验收。`; }
  }
  return null;
}

/** Free generation may open overlays with any helper name/class. Do not reject
 * on openModal/showModal/openDrawer target lists — that was a fixed-API gate. */
export function missingPrototypeInteractionTargets(
  _before: string,
  _target: string,
  _document: string,
  _checkExisting = false,
): string | null {
  return null;
}

function attachNewBoundOverlaysToAuthorizedPages(
  baseHtml: string,
  candidateHtml: string,
  selected: ReturnType<typeof listPrototypeSurfacesDeep>,
  allowedSurfaceIds: Set<string>,
  allowedScopes: string[],
) {
  if (!allowedSurfaceIds.size) return selected;
  const baseIds = new Set(
    listPrototypeSurfacesDeep(baseHtml)
      .map((surface) => surface.id)
      .filter(Boolean) as string[],
  );
  const normalizeScope = (value: string | null) =>
    String(value || "")
      .replace(/\s+/g, "")
      .replace(/(?:页面|页)$/u, "")
      .toLowerCase();
  const scopeKeys = new Set(allowedScopes.map(normalizeScope));
  const newOverlays = listPrototypeSurfacesDeep(candidateHtml).filter(
    (surface) =>
      (surface.kind === "modal" || surface.kind === "drawer") &&
      Boolean(surface.id && !baseIds.has(surface.id)) &&
      !selected.some(parent => parent.start < surface.start && surface.start + surface.html.length <= parent.start + parent.html.length) &&
      Boolean(surface.parentScreenId && allowedSurfaceIds.has(surface.parentScreenId)) &&
      scopeKeys.has(normalizeScope(surface.scope)),
  );
  if (!newOverlays.length) return selected;

  const scriptBodies = [
    ...candidateHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),
  ].map((match) => String(match[1] || ""));
  return selected.map((surface) => {
    if (surface.kind !== "screen" || !surface.id) return surface;
    const related = newOverlays.filter(
      (overlay) => overlay.parentScreenId === surface.id,
    );
    if (!related.length) return surface;
    const overlayBackdrops = related
      .map((overlay) => {
        if (!overlay.id) return "";
        const escaped = overlay.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return (
          candidateHtml.match(
            new RegExp(
              `<div\\b(?=[^>]*\\bid=["']${escaped}Overlay["'])[^>]*>[\\s\\S]*?<\\/div>`,
              "i",
            ),
          )?.[0] || ""
        );
      })
      .filter(Boolean);
    const relatedHtml = [...overlayBackdrops, ...related.map((overlay) => overlay.html)].join("\n");
    const interactionScript = filterScriptsForSurfaceMarkup(
      scriptBodies,
      `${surface.html}\n${relatedHtml}`,
    );
    const additions = `${relatedHtml}${
      interactionScript ? `\n<script>${interactionScript}</script>` : ""
    }`;
    const rootTag = surface.html.match(/^\s*<([A-Za-z][\w:-]*)\b/)?.[1];
    const close = rootTag
      ? surface.html.toLowerCase().lastIndexOf(`</${rootTag.toLowerCase()}>`)
      : -1;
    if (close < 0) return surface;
    return {
      ...surface,
      html: `${surface.html.slice(0, close)}\n${additions}\n${surface.html.slice(close)}`,
    };
  });
}

function chineseCount(value: string): number | null {
  const raw = String(value || "").trim();
  if (/^\d+$/.test(raw)) return Number(raw);
  const digits: Record<string, number> = {
    一: 1,
    二: 2,
    两: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
    十: 10,
  };
  if (raw in digits) return digits[raw];
  const ten = raw.match(/^十([一二三四五六七八九])?$/);
  if (ten) return 10 + (digits[ten[1]] || 0);
  return null;
}

/**
 * 编译通过只说明 HTML 可运行，不代表用户要求真实落在授权表面。
 * 这里核对可确定的文案、表格列与行数，并阻止“只改了范围外源码，合并后
 * 正式稿完全没变”仍被当成成功。
 */
function validateWorkspaceIntentOutcome(
  workspace: PrototypeSourceWorkspace,
  beforeHtml: string,
  afterHtml: string,
): string | null {
  const beforeTarget = workspaceTargetSource(workspace, beforeHtml);
  const afterTarget = workspaceTargetSource(workspace, afterHtml);
  const beforeText = compactVisibleText(beforeTarget);
  const afterText = compactVisibleText(afterTarget);
  const beforeValues = semanticValues(beforeTarget);
  const afterValues = semanticValues(afterTarget);
  const failures: string[] = [];
  let checkCount = 0;
  const visualReferenceIntent = Boolean(
    workspace.hasImageReference &&
      isVisualReferencePrototypeIntent(workspace.userIntent),
  );
  const targetChanged = digest(afterTarget) !== digest(beforeTarget);
  if (visualReferenceIntent) {
    checkCount += 1;
    if (!targetChanged) failures.push("参考图对应的授权区域未发生变化");
  }

  for (const assertion of extractPrototypeIntentAssertions(workspace.userIntent)) {
    if (
      visualReferenceIntent &&
      assertion.kind === "add" &&
      isNonLiteralVisualPrototypeLabel(assertion.label)
    ) {
      // “新增一个区块，如截图”描述的是视觉结构；不能要求页面出现
      // “一个区块/截图区域”这些并不存在于参考图中的文字。
      continue;
    }
    checkCount += 1;
    if (assertion.kind === "rename") {
      const from = compactVisibleText(assertion.from);
      const to = compactVisibleText(assertion.to);
      const controlKind = prototypeIntentControlKind(assertion.to);
      if (controlKind) {
        if (
          !targetChanged ||
          !prototypeControlRequirementSatisfied(
            afterTarget,
            assertion.from,
            assertion.to,
          )
        ) {
          failures.push(`“${assertion.from}”改为“${assertion.to}”控件`);
        }
        continue;
      }
      const beforeHadExact = beforeValues.some((value) => value === from);
      const afterHasExactOld = afterValues.some((value) => value === from);
      const afterHasNew = afterValues.some((value) => value.includes(to));
      if (!afterHasNew || (beforeHadExact && afterHasExactOld)) {
        failures.push(`“${assertion.from}”改为“${assertion.to}”`);
      }
    } else if (assertion.kind === "remove") {
      const label = compactVisibleText(assertion.label);
      if (beforeText.includes(label) && afterText.includes(label)) {
        failures.push(`删除“${assertion.label}”`);
      }
    } else {
      const label = compactVisibleText(assertion.label);
      if (/弹窗|对话框|弹层|浮层|模态框|抽屉/.test(assertion.label)) {
        const beforeKinds = listPrototypeSurfacesDeep(beforeTarget).filter(
          (surface) => surface.kind === "modal" || surface.kind === "drawer",
        ).length;
        const afterKinds = listPrototypeSurfacesDeep(afterTarget).filter(
          (surface) => surface.kind === "modal" || surface.kind === "drawer",
        ).length;
        const semantic = compactVisibleText(
          assertion.label.replace(/弹窗|对话框|弹层|浮层|模态框|抽屉/g, ""),
        );
        if (
          afterKinds <= beforeKinds &&
          (!semantic || !afterText.includes(semantic))
        ) {
          failures.push(`新增“${assertion.label}”`);
        }
      } else if (isPageHeaderRequirement(assertion.label)) {
        const beforeHeaders = countPageHeaderStructures(beforeTarget);
        const afterHeaders = countPageHeaderStructures(afterTarget);
        if (afterHeaders <= beforeHeaders) {
          failures.push(`新增“${assertion.label}”`);
        }
      } else {
        // 文件级源码验收核对稳定业务锚点，而不是把自然语言组件类型当成
        // 必须展示的文案。“BM订单缺陷率的卡片”只要求新增节点精确包含
        // “BM订单缺陷率”；这样既不会误杀正确卡片，也不会让 FBM 冒充 BM。
        const semanticLabel = prototypeIntentSemanticAnchor(assertion.label);
        const semanticAnchor = compactVisibleText(semanticLabel);
        const beforeMatches = beforeValues.filter(
          (value) => value === semanticAnchor,
        ).length;
        const afterMatches = afterValues.filter(
          (value) => value === semanticAnchor,
        ).length;
        if (afterMatches <= beforeMatches) {
          failures.push(
            semanticAnchor !== label
              ? `新增组件缺少业务标题“${semanticLabel}”`
              : `新增“${assertion.label}”`,
          );
        }
      }
    }
  }

  const columnLabels: string[] = [];
  const columnPattern =
    /第[一二三四五六七八九十两\d]+列(?:为|是|展示|显示)\s*[「『“"']?([^，。；;\n」』”"']{1,40})/g;
  for (const match of workspace.userIntent.matchAll(columnPattern)) {
    const label = String(match[1] || "").trim();
    if (label && !columnLabels.includes(label)) columnLabels.push(label);
  }
  if (columnLabels.length) {
    checkCount += columnLabels.length;
    const modalSource = listPrototypeSurfacesDeep(afterTarget)
      .filter((surface) => surface.kind === "modal")
      .map((surface) => surface.html)
      .join("\n");
    const expectedSource = /弹窗|对话框|弹层|浮层|模态框/.test(workspace.userIntent)
      ? modalSource
      : afterTarget;
    const expectedText = compactVisibleText(expectedSource);
    for (const label of columnLabels) {
      if (!expectedText.includes(compactVisibleText(label))) {
        failures.push(`表格列“${label}”`);
      }
    }
    if (!/<table\b/i.test(expectedSource)) failures.push("弹窗内表格");
  }

  const rowMatch = workspace.userIntent.match(
    /(?:一共|共|合计)\s*([一二三四五六七八九十两\d]+)\s*行/,
  );
  const rowCount = chineseCount(rowMatch?.[1] || "");
  if (rowCount != null && rowCount > 0) {
    checkCount += 1;
    const modalSource = listPrototypeSurfacesDeep(afterTarget)
      .filter((surface) => surface.kind === "modal")
      .map((surface) => surface.html)
      .join("\n");
    const expectedSource = /弹窗|对话框|弹层|浮层|模态框/.test(workspace.userIntent)
      ? modalSource
      : afterTarget;
    const actualRows = (expectedSource.match(/<tr\b/gi) || []).length;
    if (actualRows < rowCount) failures.push(`表格至少 ${rowCount} 行`);
  }

  if (failures.length) {
    return `源码预览未覆盖明确要求：${[...new Set(failures)].join("、")}`;
  }
  if (digest(afterHtml) === digest(beforeHtml) && checkCount === 0) {
    return "Agent 的改动未进入授权页面或弹窗，正式原型没有发生变化";
  }
  return null;
}

function safeSegment(value: string, fallback: string) {
  const next = String(value || "")
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
  return next || fallback;
}

function atomicWrite(target: string, content: string) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporary, content, "utf8");
  fs.renameSync(temporary, target);
}

/**
 * 文件级源码编辑不能继续携带旧 artifact / prototype-operations 交付协议。
 * 同一 Prompt 出现两种互斥交付方式时，Hermes 会偶发只回复文字而不写文件。
 */
export function normalizePrototypeSourceWorkspaceTask(
  task: string,
  opts?: { requirePrdUpdate?: boolean },
): string {
  // 调用方与 prepare 都会做一次规范化；先移除已有尾部契约，保证幂等，
  // 避免 TASK.md 重复两份交付规则干扰 Agent 判断。
  const source = String(task || "").replace(
    /\n*【文件级源码交付契约】[\s\S]*$/u,
    "",
  );
  const kept = source
    .split(/\r?\n/)
    .filter(
      (line) =>
        !/prototype-operations/i.test(line) &&
        !/(?:输出|返回|粘贴).{0,24}(?:prototype\s*)?artifact/i.test(line) &&
        !/markdown.{0,20}artifact/i.test(line) &&
        !/先用一两句中文说明.{0,30}artifact/i.test(line),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return [
    kept,
    "",
    "【文件级源码交付契约】",
    opts?.requirePrdUpdate
      ? "- 本轮正式产物是当前工作目录中的 prototype.html 与 PRD.md；禁止只完成其中一份。"
      : "- 唯一正式产物是当前工作目录中的 prototype.html。",
    opts?.requirePrdUpdate
      ? "- 必须使用文件工具实际修改并重新读取 prototype.html 与 PRD.md；只回复文字视为未完成。"
      : "- 必须使用文件工具实际修改并重新读取 prototype.html；只回复文字视为未完成。",
    "- 最终回复只写执行摘要，不得在回复中交付任何源码或结构化操作。",
  ]
    .filter(Boolean)
    .join("\n");
}

function writeManifest(
  workspace: PrototypeSourceWorkspace,
  patch: Partial<WorkspaceManifest>,
) {
  let current = {} as WorkspaceManifest;
  try {
    current = JSON.parse(
      fs.readFileSync(workspace.manifestPath, "utf8"),
    ) as WorkspaceManifest;
  } catch {
    // prepare writes the first manifest; keep this defensive for interrupted runs.
  }
  atomicWrite(
    workspace.manifestPath,
    `${JSON.stringify({ ...current, ...patch }, null, 2)}\n`,
  );
}

/** 新建 Web 页默认要有菜单和顶部栏。改已有页面、手机页不因此重画整页。 */
function defaultRequireWebPageChrome(input: {
  generationMode?: string;
  task?: string;
  userIntent?: string;
  currentHtml?: string | null;
  allowMissingSurfaceCreation?: boolean;
}): boolean {
  if (input.generationMode !== "free") return false;
  const brief = `${input.task || ""}\n${input.userIntent || ""}`;
  if (/移动端|手机端|小程序/.test(brief)) return false;
  if (hasSelectedVisualStyle(brief) && /Web 独立业务页面采用左侧固定深色侧栏/.test(brief)) return true;
  return input.allowMissingSurfaceCreation === true || !String(input.currentHtml || "").trim();
}

/**
 * Materialise an isolated, run-scoped source tree. The Agent may only edit
 * prototype.html in this directory; the canonical project source and SQLite row
 * remain untouched until the normal document transaction commits.
 */
export function preparePrototypeSourceWorkspace(input: {
  projectId: string;
  runId: string;
  baseRevision: number;
  currentHtml?: string | null;
  task: string;
  generationMode?: "free" | "components" | "library";
  prd?: string | null;
  allowedScopes?: string[];
  allowedSurfaceIds?: string[];
  userIntent?: string;
  /** 本轮真实附带参考图，启用视觉修改的非字面验收。 */
  hasImageReference?: boolean;
  confirmedPagePlan?: PrototypePagePlan;
  /** 未引用样式修改且所选范围已有原型页时，要求沿用该页样式。 */
  inheritExistingPageStyle?: boolean;
  /** Independent Web generation requires its own menu even without a style Skill. */
  requirePageChrome?: boolean;
  editPlan?: PrototypeEditPlan;
  allowFullPageReplacement?: boolean;
  /** 已有项目原型中尚无该范围时，允许 Agent 新增首个授权页面。 */
  allowMissingSurfaceCreation?: boolean;
  /** 原型与 PRD 联合修改：要求 Agent 同时编辑工作区 PRD.md。 */
  requirePrdUpdate?: boolean;
  autonomousEdit?: boolean;
  completeFileDelivery?: boolean;
  /** Brief-only creation does not materialize project documents. */
  omitProjectDocuments?: boolean;
  /** Test/embedded override; production defaults to the managed project tree. */
  workspaceRoot?: string;
}): PrototypeSourceWorkspace {
  const projectId = safeSegment(input.projectId, "project");
  const runId = safeSegment(input.runId, `run-${Date.now()}`);
  const root = path.join(
    input.workspaceRoot || PROJECTS_DIR,
    projectId,
    ".prototype-workspaces",
    runId,
  );
  fs.mkdirSync(root, { recursive: true });
  const currentHtml = input.omitProjectDocuments ? "" : String(input.currentHtml || "");
  const allowedScopes = [...new Set((input.allowedScopes || []).map(String).map((s) => s.trim()).filter(Boolean))];
  const explicitSurfaceIds = [
    ...new Set(
      (input.allowedSurfaceIds || [])
        .map(String)
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];
  const allowedSurfaceIds = withOwnedPageSurfaces(currentHtml, explicitSurfaceIds);
  const documents=prototypeHtmlDocuments(currentHtml);
  const selectedDocument=documents ? documentForSurface(documents,explicitSurfaceIds[0]) : undefined;
  const workspace: PrototypeSourceWorkspace = {
    documentId:selectedDocument?.id,
    documentBaseHtml:selectedDocument?.html,
    root,
    autonomousEdit: input.autonomousEdit === true,
    completeFileDelivery: input.completeFileDelivery === true,
    omitProjectDocuments: input.omitProjectDocuments === true,
    sourcePath: path.join(root, "prototype.html"),
    previewPath: path.join(root, "preview.html"),
    taskPath: path.join(root, "TASK.md"),
    prdPath: path.join(root, "PRD.md"),
    manifestPath: path.join(root, "workspace.json"),
    baseRevision: input.baseRevision,
    baseDigest: digest(currentHtml),
    baseHtml: currentHtml,
    basePrd: input.omitProjectDocuments ? "" : String(input.prd || "").trim(),
    generationMode: input.generationMode,
    hadBaseSource: Boolean(currentHtml.trim()),
    allowedScopes,
    allowedSurfaceIds,
    explicitSurfaceIds,
    userIntent: String(input.userIntent || input.task || "").trim(),
    selectedVisualStyle: hasSelectedVisualStyle(input.task,input.userIntent),
    requiredPageChrome: input.requirePageChrome ?? defaultRequireWebPageChrome(input),
    hasImageReference: input.hasImageReference === true,
    confirmedPagePlan: input.confirmedPagePlan,
    inheritExistingPageStyle: input.inheritExistingPageStyle === true,
    editPlan: input.editPlan,
    allowFullPageReplacement: input.allowFullPageReplacement === true,
    allowMissingSurfaceCreation:
      input.allowMissingSurfaceCreation === true,
    requirePrdUpdate: input.requirePrdUpdate === true,
  };
  if(workspace.autonomousEdit){workspace.editPlan={references:[],presentationChanges:[]};workspace.allowedScopes=[];workspace.allowedSurfaceIds=[];workspace.explicitSurfaceIds=[];workspace.confirmedPagePlan=undefined;}
  if(workspace.completeFileDelivery&&workspace.editPlan?.interactions){
    const authorizedIds=allowedSurfaceIds.length?allowedSurfaceIds:listPrototypeSurfacesDeep(currentHtml).filter(surface=>allowedScopes.includes(surface.scope||'')).map(surface=>surface.id).filter((id):id is string=>Boolean(id));
    workspace.editPlan.interactions=aiManagedInteractionPlan(workspace.editPlan.interactions,authorizedIds);
  }
  const existingScopes = new Set(listPrototypeSurfacesDeep(currentHtml).map(surface => String(surface.scope || "").replace(/\s+/g, "").replace(/(?:页面|页)$/u, "")));
  workspace.isolatedNewPage = !workspace.completeFileDelivery && workspace.allowMissingSurfaceCreation && workspace.generationMode === "free" && !allowedSurfaceIds.length && allowedScopes.length > 0 && allowedScopes.every(scope => !existingScopes.has(scope.replace(/\s+/g, "").replace(/(?:页面|页)$/u, "")));
  // Give a new scope only its own workfile. The trusted full base remains in
  // memory for the final authorized merge, never as a model editing template.
  atomicWrite(workspace.sourcePath, workspace.isolatedNewPage ? "" : selectedDocument?.html ?? currentHtml);
  {
    const visualReferences=prototypeVisualReferences(String(input.currentHtml||''));
    if(Object.keys(visualReferences).length){workspace.visualReferencePath=path.join(root,'VISUAL_REFERENCES.json');atomicWrite(workspace.visualReferencePath,JSON.stringify(visualReferences));}
  }
  let documentCatalogue='';
  if(documents?.length&&workspace.autonomousEdit){
    const directory=path.join(root,'pages');fs.mkdirSync(directory,{recursive:true});
    const rows=documents.map((document,index)=>{const file=`pages/${index+1}.html`;atomicWrite(path.join(root,file),document.html);return {file,id:document.id,surfaceId:document.surfaceId,title:document.title,aliases:document.aliases||[]};});
    documentCatalogue='\n【项目独立页面目录】'+JSON.stringify(rows)+'\nprototype.html 只是当前页面工作稿，项目其他页面在上述 pages 文件中。根据本轮需求自行选择正确页面，读取并编辑其完整 HTML 后，将本轮最终交付的完整页面写回 prototype.html；宿主按页面稳定 ID 保存到对应独立文档。不要读取正式项目文件寻找旧副本，不要将 data-pm-html-documents 存储容器作为业务页面交付。';
  }
  let normalizedTask = workspace.autonomousEdit ? freeChatExecutionTask(workspace.userIntent,workspace.requirePrdUpdate?'both':'prototype_only',true) : normalizePrototypeSourceWorkspaceTask(compactPrototypeSystemText(input.task), {
    requirePrdUpdate: workspace.requirePrdUpdate,
  });
  normalizedTask+=documentCatalogue+'\n'+PROTOTYPE_VISUAL_CONTINUITY_RULE+(workspace.visualReferencePath?'\n【只读视觉参考】先读取 VISUAL_REFERENCES.json 中本轮目标端的已有 HTML/CSS，新增范围沿用同端基准，修改页仍优先沿用自身风格；此文件不授权编辑其它范围。':'');
  if (!workspace.autonomousEdit) normalizedTask += '\n'+PROGRESSIVE_PROTOTYPE_DELIVERY;
  if (!workspace.autonomousEdit && workspace.completeFileDelivery && !workspace.omitProjectDocuments) normalizedTask += '\n【完整文件交付】prototype.html 是正式全文的隔离副本。保留范围外内容；新页面也必须追加到本文件，不得用独立片段替换已有全文。Host 不对比修改前后的 HTML/CSS/脚本范围，也不提取或重新合并源码；完整候选 HTML 原样保存展示，不执行结构匹配、交互验收或自动补内容。允许完成授权目标必要的样式、入口、遮罩、关闭和返回逻辑；公共函数保留其他目标的旧行为，新增目标专用分支。最终交付完整 HTML 文件。';
  const taskWithReplacementAuthority = !workspace.autonomousEdit && workspace.allowFullPageReplacement
    ? `${normalizedTask}\n\n【授权整页生成 — 最高优先级】\n- 本轮允许完整重做授权页面的内部内容；这不是只改一个节点的小修。\n- 必须保留授权根表面的 id、data-scope-id、data-scope、data-pm-platform 与根 class。\n- 可以替换该根节点内部原有正文和样式；允许创建完成本页新增、编辑、导入、删除所必需的 modal/drawer 与遮罩，data-scope 必须与本页相同，data-parent-screen 必须指向本页稳定 id；这些是同一业务范围的关联表面，不是新的影响范围。禁止修改已有未选表面；公共脚本只允许本目标必要的专用分支，其他行为保持不变。`
    : normalizedTask;
  atomicWrite(
    workspace.taskPath,
    `${taskWithReplacementAuthority}\n`,
  );
  if(!workspace.omitProjectDocuments)atomicWrite(workspace.prdPath, `${workspace.basePrd}\n`);
  const manifest: WorkspaceManifest = {
    format: 1,
    projectId: input.projectId,
    runId: input.runId,
    baseRevision: input.baseRevision,
    baseDigest: workspace.baseDigest,
    executionPolicy:workspace.autonomousEdit?'ai-autonomous':'scoped',
    allowedScopes:workspace.allowedScopes,
    allowedSurfaceIds:workspace.allowedSurfaceIds,
    createdAt: new Date().toISOString(),
    status: "editing",
  };
  atomicWrite(workspace.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return workspace;
}

export function prototypeWorkspaceSourceMap(workspace: PrototypeSourceWorkspace): string {
  if (workspace.omitProjectDocuments) return "从空白 prototype.html 创建本轮确认的页面；业务依据为当前需求、确认答案和页面清单，样式按本轮所选 Skill。不继承旧需求分析、PRD 或原型业务内容；已有同端视觉只通过只读视觉参考沿用，本轮明确的特殊视觉要求优先。";
  if (workspace.isolatedNewPage) return `新建独立范围：${workspace.allowedScopes.join("、")}。prototype.html 是本范围独立工作稿；其它范围的业务源码不授权修改；只读视觉参考允许读取，以继承同端风格。先写可展示的完整文档骨架，再逐步补齐 HTML/CSS/JS，修复时只读取当前候选涉及的片段。` ;
  const html = workspace.baseHtml;
  const lineAt = (offset: number) => html.slice(0, offset).split("\n").length;
  const targets = listPrototypeSurfacesDeep(html).filter(surface =>
    workspace.allowedSurfaceIds.includes(surface.id || ""));
  const rows = targets.flatMap(surface => {
    const summary = [`surface ${surface.id}: lines ${lineAt(surface.start)}-${lineAt(surface.start + surface.html.length)}`];
    for (const table of surface.html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table\s*>/gi)) {
      const headers = [...table[0].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th\s*>/gi)].map(item => item[1].replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,80));
      const body = table[0].match(/<tbody\b([^>]*)>([\s\S]*?)<\/tbody\s*>/i);
      const id = body?.[1].match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1] || "(anonymous)";
      const rowCount = body ? [...body[2].matchAll(/<tr\b/gi)].length : 0;
      summary.push(`table tbody=${id}; initial rows=${rowCount}; columns=${headers.length}: ${headers.join(" | ")}`);
    }
    return summary;
  });
  const re = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const tag = match[0].slice(0,match[0].indexOf(">")+1);
    const generated = tag.match(/\bdata-pm-generated\s*=\s*["']([^"']+)["']/i)?.[1];
    rows.push(`script lines ${lineAt(match.index)}-${lineAt(match.index + match[0].length)}${generated ? `; generated=${generated}` : ""}: see dependency index`);
  }
  const index=buildPrototypeSourceIndex(html,workspace.allowedSurfaceIds,workspace.allowedScopes,workspace.baseRevision);
  return "[Target and dependency index; full file remains available]\n"+index+"\n"+rows.slice(0,80).join("\n");
}

export function buildPrototypeSourceWorkspacePrompt(workspace: PrototypeSourceWorkspace): string {
  const visualReference=PROTOTYPE_VISUAL_CONTINUITY_RULE+(workspace.visualReferencePath?'\n【只读视觉参考】先读取 VISUAL_REFERENCES.json 中目标端的已有 HTML/CSS；仅用于继承视觉，不编辑参考页或扩大业务范围。':'');
  if(workspace.autonomousEdit)return visualReference+'\n'+freeChatExecutionTask(workspace.userIntent,workspace.requirePrdUpdate?'both':'prototype_only',true)+'\n【文件参考】TASK.md 为原始要求；prototype.html 为当前项目完整候选；PRD.md 为当前完整业务参考。';
  const ids=workspace.explicitSurfaceIds?.length?workspace.explicitSurfaceIds:workspace.allowedSurfaceIds;
  const targets=listPrototypeSurfacesDeep(workspace.baseHtml).filter(surface=>surface.id && ids.includes(surface.id));
  const creating=!workspace.hadBaseSource||workspace.allowFullPageReplacement||workspace.allowMissingSurfaceCreation;
  const mobile=targets.length>0&&targets.every(surface=>/data-pm-platform=["']mobile["']/.test(surface.html.slice(0,surface.html.indexOf('>'))));
  const rules=buildPrototypeTaskRules({task:workspace.userIntent,prd:workspace.basePrd,interactionPlan:workspace.editPlan?.interactions,targetKinds:targets.map(surface=>surface.kind),targetLabels:targets.length ? targets.map(surface=>surface.title||surface.scope||'') : workspace.allowedScopes,selectedStyle:workspace.selectedVisualStyle??hasSelectedVisualStyle(workspace.userIntent),inheritStyle:workspace.inheritExistingPageStyle,hasImageReference:workspace.hasImageReference,creating,pageChrome:workspace.requiredPageChrome,mobile:mobile || undefined});
  return [prototypeEditPlanPrompt(workspace.editPlan),
    "【原型源码工作区 — 最高优先级】",
    prototypeWorkspaceSourceMap(workspace),
    `【授权范围】${JSON.stringify({scopes:workspace.allowedScopes,surfaceIds:workspace.allowedSurfaceIds,baseRevision:workspace.baseRevision})}。只在这些范围内执行本轮要求，不新增未授权业务。`,
    rules,
    visualReference,
    prototypeDesignSupplement({task:workspace.userIntent,creating:!workspace.hadBaseSource||workspace.allowMissingSurfaceCreation,mobile:mobile||undefined}),
    PROGRESSIVE_PROTOTYPE_DELIVERY,
    workspace.requirePrdUpdate
      ? "【文件交付】同时编辑 prototype.html 与 PRD.md，只改授权范围，PRD 按同名章节合并；其它章节保留。聊天只回执行摘要，不输出源码、artifact 或 operations，不声称数据库已保存。"
      : "【文件交付】直接编辑当前目录 prototype.html，聊天只回执行摘要；不输出源码、artifact 或 operations，不声称数据库已保存。",
    workspace.omitProjectDocuments
      ? "当前文件为空，先写完整文档骨架，再按真实阶段补齐 HTML/CSS/JS；不读取旧业务文档、不继承旧原型业务内容；视觉仍按同端基准继承规则和本轮明确特殊要求执行。完成后使用同一候选验收和保存流程。"
      : workspace.completeFileDelivery
      ? '【完整文件交付】直接编辑隔离文件，系统不会再拆分合并。保留未授权 DOM、样式和脚本；允许修改目标专用交互及必要公共函数分支，但必须保留其他目标行为。新页面追加到已有全文，保留全部旧页面。完成后返回摘要，不再返回片段。'
      : workspace.isolatedNewPage
      ? "当前文件是本范围独立空白工作稿；写完整自包含 HTML/CSS/JS。其它范围由 Host 保留并合回，不复制其业务；只读视觉参考仍须按目标端读取。"
      : workspace.hadBaseSource
        ? workspace.allowFullPageReplacement
          ? "可完整重做授权根表面内部，但保留根 id、data-scope-id、data-scope、data-pm-platform 与根 class；未授权源码保持不变。"
          : "仅修改源码索引中被点名的根节点和必要局部依赖。沿用既有框架；不得重画整页、改写 openModal/closeModal 等公共函数或扩大授权。"
        : "当前文件为空，写完整、独立、可在 iframe 中运行的 HTML 原型。",
    workspace.basePrd.trim()?"【业务事实来源】必须读取 PRD.md 的授权范围全部章节；长文分段读到末尾，不能用样式示例或页面标题替代业务。":"",
    workspace.hasImageReference?"参考图是视觉结构、布局和层级依据；视觉修改必须同时写 CSS，使用 scope-local 样式，不把截图描述写成业务文案。":"",
    workspace.generationMode==='free'?"本轮选中 AI 自由生成，不套系统组件骨架，按所选样式与本轮规则实现。":"生成模式保持不变，新增组件按当前组件或原型库协议实现，每个字段必须是独立子元素。",
    workspace.omitProjectDocuments ? "" : PROTOTYPE_EXECUTION_DISCIPLINE,
    "【提交前检查】真实源码不得以省略号或 same shell 替代整段，分页省略号除外。核对授权表面、字段、点击入口与脚本语法；已通过项不重复验证。",
  ].filter(Boolean).join("\n");
}

export type PrototypeWorkspacePrdCandidate =
  | { ok: true; content: string }
  | { ok: false; reason: string };

/** 联合修改的 PRD 文件验收；章节隔离仍由 chat 提交阶段统一合并校验。 */
export function validatePrototypeSourceWorkspacePrd(
  workspace: PrototypeSourceWorkspace,
): PrototypeWorkspacePrdCandidate {
  if (!workspace.requirePrdUpdate) {
    return { ok: true, content: workspace.basePrd };
  }
  try {
    const content = fs.readFileSync(workspace.prdPath, "utf8").trim();
    if (!content) return { ok: false, reason: "Agent 没有写入 PRD.md" };
    if (content === workspace.basePrd) {
      return { ok: false, reason: "Agent 没有修改 PRD.md" };
    }
    return { ok: true, content };
  } catch {
    return { ok: false, reason: "无法读取 Agent 生成的 PRD.md" };
  }
}

/** 切换 Agent 前恢复正式底稿，防止后一个 Agent 接着修改前一轮半成品。 */
export function resetPrototypeSourceWorkspace(
  workspace: PrototypeSourceWorkspace,
): void {
  successfulWorkspaceValidation.delete(workspace);
  atomicWrite(workspace.sourcePath, workspace.documentBaseHtml ?? workspace.baseHtml);
  if(!workspace.omitProjectDocuments)atomicWrite(workspace.prdPath, `${workspace.basePrd}\n`);
  try {
    fs.rmSync(workspace.previewPath, { force: true });
  } catch {
    // preview 可能尚未生成。
  }
  writeManifest(workspace, {
    status: "editing",
    failureReason: undefined,
    advisoryReasons: undefined,
    candidateDigest: undefined,
  });
}

/**
 * 非文件交付兜底：把同一 Agent 返回的 prototype artifact 暂存为候选源码。
 * 后续仍必须经过 validatePrototypeSourceWorkspace，不能绕过范围和预览验收。
 */
export function stagePrototypeSourceWorkspaceCandidate(
  workspace: PrototypeSourceWorkspace,
  candidateHtml: string,
): void {
  successfulWorkspaceValidation.delete(workspace);
  const candidate = String(candidateHtml || "").trim();
  if (!candidate) throw new Error("非文件路径未返回原型 HTML");
  atomicWrite(workspace.sourcePath, candidate);
  writeManifest(workspace, {
    status: "editing",
    failureReason: undefined,
    advisoryReasons: undefined,
    candidateDigest: undefined,
  });
}

export type PrototypeWorkspaceCandidate =
  | {
      ok: true;
      html: string;
      digest: string;
      previewPath: string;
      /** 非阻断中文语义诊断；硬安全验收通过后仍允许提交。 */
      advisories: string[];
    }
  | { ok: false; reason: string };

export type PrototypeCandidateValidationOptions = {
  /** 最终提交前可传数据库中的最新正式稿，避免并行对话沿用旧快照。 */
  baseHtml?: string;
  /** 是否生成隔离 preview.html；默认生成。 */
  writePreview?: boolean;
};

/**
 * Agent 无关的唯一候选源码验收器。
 *
 * 文件型 Agent 直接提交 prototype.html；DeepSeek/结构化操作、系统组件和
 * 兼容 artifact 先转换成完整 HTML。交付协议可以不同，但最终都在这里执行
 * 同一套授权范围、结构、隔离预览、业务断言与安全合并。
 */
export function validatePrototypeCandidate(
  workspace: PrototypeSourceWorkspace,
  candidateSource: string,
  options: PrototypeCandidateValidationOptions = {},
): PrototypeWorkspaceCandidate {
  return withPrototypeReadCache(() => validatePrototypeCandidateUncached(workspace, candidateSource, options));
}

function validatePrototypeCandidateUncached(
  workspace: PrototypeSourceWorkspace,
  candidateSource: string,
  options: PrototypeCandidateValidationOptions = {},
): PrototypeWorkspaceCandidate {
  const advisories: string[] = [];
  try {
    let raw = String(candidateSource || "");
    if (!raw.trim()) throw new Error("Agent 没有写入 prototype.html");
    const baseHtml =
      options.baseHtml === undefined
        ? workspace.baseHtml
        : String(options.baseHtml || "");
    // Also cover workspaces created before the ownership fix; never infer this
    // extension from candidate-provided data-parent-screen attributes.
    workspace = { ...workspace, allowedSurfaceIds: withOwnedPageSurfaces(baseHtml, workspace.allowedSurfaceIds) };
    const baseDigest = digest(baseHtml);
    const hadBaseSource = Boolean(baseHtml.trim());
    let candidateDigest = digest(raw);
    if (!workspace.completeFileDelivery && !workspace.autonomousEdit && hadBaseSource && (candidateDigest === baseDigest || digest(stripAcceptedSeal(raw)) === digest(stripAcceptedSeal(baseHtml)))) {
      throw new Error("Agent 没有修改 prototype.html，请根据本轮需求完成授权修改后重新交付");
    }
    if (!workspace.completeFileDelivery && !workspace.autonomousEdit &&
      /\bsame\s+shell\b|<(?:div|section|main|table)[^>]*>\s*(?:\.{3,}|…+)\s*<\//i.test(
        raw,
      )
    ) {
      throw new Error("prototype.html 仍包含伪代码或占位内容");
    }
    if (workspace.completeFileDelivery || workspace.autonomousEdit) {
      if(options.baseHtml!==undefined&&digest(baseHtml)!==workspace.baseDigest)throw new Error('正式原型已变化，完整文件不能覆盖最新版本，请基于最新版本重试');
      if(!/<html\b/i.test(raw)||!/<body\b/i.test(raw)||!/<\/body\s*>/i.test(raw)||!/<\/html\s*>/i.test(raw))throw new Error('请交付包含 html 和 body 的完整 HTML 文件，不能只交付页面片段');
      // Preserve AI business bytes without structure matching or content repair.
      const authored=stripAcceptedSeal(raw);
      const html=sealPrototypeSource(workspace.documentId?replaceHtmlDocument(baseHtml,workspace.documentId,authored,workspace.autonomousEdit):authored);
      if(options.writePreview!==false)atomicWrite(workspace.previewPath,authored);
      writeManifest(workspace,{status:'validated',candidateDigest:digest(html),failureReason:'',advisoryReasons:[]});
      return {ok:true,html,digest:digest(html),previewPath:workspace.previewPath,advisories:[]};
    }
    raw = normalizeInitialPrototypeCandidate(workspace,baseHtml,raw);
    let html = sanitizePrototypeCandidateSource(raw);
    if (!looksLikePrototypeHtmlSurface(html)) {
      throw new Error("prototype.html 中没有可预览的 HTML 屏");
    }
    // 补齐嵌在授权页内却漏写 data-scope 的 .modal/.drawer（DeepSeek 常见写法）
    html = stampAuthorizedOverlayScopes(
      html,
      workspace.allowedScopes,
      workspace.allowedSurfaceIds,
    );
    const pageChromeError = requiredPrototypePageChromeError(workspace, html);
    if (pageChromeError) advisories.push(pageChromeError);
    const structureError = validatePrototypeStructureComplete(
      html,
      workspace.allowedScopes.length ? workspace.allowedScopes : undefined,
      {allowMinimalContent: hadBaseSource,allowRepeatedTitles:true},
    );
    if (structureError) throw new Error(structureError);
    html = normalizePrototypeNodeIds(html).html;

    // 像 Open Design 一样以统一源码为事实源：候选先抽取授权表面，再外科
    // 合回当前正式底稿。若页面由全局命名函数动态渲染，只额外合并能绑定
    // 到授权 DOM id 的函数改动；范围外改动不会进入预览或数据库。
    if (
      hadBaseSource &&
      (workspace.allowedScopes.length || workspace.allowedSurfaceIds.length)
    ) {
      const base = normalizePrototypeNodeIds(baseHtml).html;
      const deepBaseSurfaces = listPrototypeSurfacesDeep(base);
      const shallowBaseIds = new Set(
        listPrototypeSurfaces(base)
          .map((surface) => surface.id)
          .filter(Boolean),
      );
      // 历史手建空白页可能被错误嵌套在其它 screen 内。整页生成通常按 scope
      // 合并并允许候选改写临时 id；但对这类“深层存在、顶层不可见”的旧页面，
      // 必须保留稳定 surface_id 才能定位正式目标，不能误报目标表面不存在。
      const hasNestedAllowedSurface = workspace.allowedSurfaceIds.some(
        (id) =>
          deepBaseSurfaces.some((surface) => surface.id === id) &&
          !shallowBaseIds.has(id),
      );
      const candidateSurfaces = listPrototypeSurfacesDeep(html);
      const hasStableTargets = workspace.allowedSurfaceIds.some(id => deepBaseSurfaces.some(surface => surface.id === id) && candidateSurfaces.some(surface => surface.id === id));
      const effectiveSurfaceIds =
        workspace.allowFullPageReplacement && !hasNestedAllowedSurface && !hasStableTargets
          ? []
          : workspace.allowedSurfaceIds;
      const allowedIds = new Set(effectiveSurfaceIds);
      const normalizeScope = (value: string | null) =>
        String(value || "")
          .replace(/\s+/g, "")
          .replace(/(?:页面|页)$/u, "")
          .toLowerCase();
      const allowedScopeKeys = new Set(
        workspace.allowedScopes.map((scope) => normalizeScope(scope)),
      );
      const matchingSurfaces = listPrototypeSurfacesDeep(html).filter(
        (surface) =>
          allowedIds.size > 0
            ? Boolean(surface.id && allowedIds.has(surface.id)) || Boolean(workspace.allowMissingSurfaceCreation && allowedScopeKeys.has(normalizeScope(surface.scope)) && !deepBaseSurfaces.some(old=>normalizeScope(old.scope)===normalizeScope(surface.scope)))
            : allowedScopeKeys.has(normalizeScope(surface.scope)),
      );
      let targetSurfaces = matchingSurfaces
        .sort((a, b) => a.start - b.start)
        .filter(
          (surface, index, all) =>
            !all.slice(0, index).some(
              (parent) =>
                parent.start < surface.start &&
                surface.start + surface.html.length <=
                  parent.start + parent.html.length,
            ),
        );
      targetSurfaces = attachNewBoundOverlaysToAuthorizedPages(
        base,
        html,
        targetSurfaces,
        allowedIds,
        workspace.allowedScopes,
      );
      if (!targetSurfaces.length) {
        throw new Error(workspace.allowMissingSurfaceCreation
          ? `新增影响范围「${workspace.allowedScopes.join('、')}」尚无原型，AI 本轮未返回该范围的新页面；不能用已有页面冒充新页面。请为新范围生成独立 screen，使用新的唯一 id 和准确的 data-scope。`
          : "Agent 修改稿中没有授权的目标页面或弹窗");
      }
      const targetFragment = carryPrototypeBackdrops(html, targetSurfaces
        .map((surface) => surface.html)
        .join("\n"));
      const autofillInteractionError = explicitInputAutofillInteractionError(
        workspace,
        targetFragment,
        html,
      );
      if (autofillInteractionError) advisories.push(autofillInteractionError);
      const visualStyleError = screenshotVisualStyleError(
        workspace,
        workspaceTargetSource(workspace, base),
        targetFragment,
        html,
      );
      if (visualStyleError) advisories.push(visualStyleError);
      const canonical = validateCanonicalPrototypeEdit(
        base,
        targetFragment,
        workspace.allowedScopes,
        workspace.userIntent,
        {
          allowAuthorizedTargetChanges: true,
          editPlan: workspace.editPlan,
          allowFullPageReplacement: workspace.allowFullPageReplacement,
          allowMissingSurfaceCreation: workspace.allowMissingSurfaceCreation,
          targetSurfaceIds: effectiveSurfaceIds,
          optionalSurfaceIds: new Set(workspace.explicitSurfaceIds || []).size
            ? effectiveSurfaceIds.filter((id) => !(workspace.explicitSurfaceIds || []).includes(id))
            : [],
        },
      );
      if (!canonical.ok) {
        throw new Error(canonical.reasons.slice(0, 3).join("；"));
      }
      const merged = mergePrototypeByAllowedScopes(
        base,
        // sanitizePrototypeContent 会把 screen 内的 <style> 规范化到 head。
        // 只传 targetFragment 会让 DOM 被合回、CSS 却在预览/落库时丢失；
        // 但传完整候选又会扩大同级页面/弹窗的 DOM 范围。因此只附加全局
        // style 标签，样式仍由合并器绑定到授权 surface，DOM 仍严格限于目标。
        `${[...html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/gi)]
          .map((match) => match[0])
          .join("\n")}\n${targetFragment}`,
        workspace.allowedScopes,
        {
          allowFullPageReplacement: workspace.allowFullPageReplacement,
          allowMissingSurfaceCreation: workspace.allowMissingSurfaceCreation,
          replacementSurfaceIds: effectiveSurfaceIds,
          allowPageChromeAddition: true,
          targetSurfaceIds: effectiveSurfaceIds,
          allowMoreStyles: true,
          deferDomReferenceRepair: true,
        },
      );
      if (!merged.ok) {
        throw new Error(merged.reason || "未能将授权源码合回正式底稿");
      }
      // 页面改动以 HTML 为准。已有页面不再按绘制函数验收或合并；只有全新页面才隔离它自带的脚本。
      const baseHasSelectedSurface = deepBaseSurfaces.some(surface =>
        targetSurfaces.some(target => target.id && target.id === surface.id));
      const dynamicScript = workspace.allowMissingSurfaceCreation && !baseHasSelectedSurface
        ? mergeAuthorizedDynamicScripts({
            allowNewSurfaceScripts: true,
            baseHtml: base,
            candidateHtml: raw,
            mergedHtml: merged.html,
            authorizedSurfaceHtml: targetFragment,
            authorizedBaseSurfaceHtml: "",
            otherSurfaceHtml: deepBaseSurfaces.map(surface => surface.html).join("\n"),
          })
        : { html: merged.html, changed: false };
      html = normalizePrototypeNodeIds(repairRemovedPrototypeDomReferences(base, dynamicScript.html).html).html;
      // Business field selection belongs to the agent. Host never invents fields after its self-check.
      const identityError = validatePrototypeEditPlan(html, workspace.editPlan, true, false);
      if (identityError) throw new Error(identityError);
      const safety = validatePrototypeSafeUpdate(base, html, {
        allowedScopes: workspace.allowedScopes,
        // The merge above already isolated every incoming style to a selected ID.
        allowMoreStyles: true,
        allowSurfaceRemovalWithinScopes: workspace.allowFullPageReplacement,
        allowLargeRemovalWithinScopes: effectiveSurfaceIds.length > 0 || isPrototypeContentRemovalIntent(
          workspace.userIntent,
        ),
      });
      if (!safety.ok) throw new Error(safety.reasons.slice(0, 3).join("；"));

      // 合并器将局部 CSS 提升到 head，DOM 不变并不等于没有修改。
      // 只认可通过作用域过滤、隔离并实际合入的 CSS；不能按整份候选差异放行。
      // 是否真正修改授权表面是可确定的源码事实，继续作为硬校验。
      // 中文字段/文案是否覆盖需求属于语义推断，只记录诊断，不能阻断回填。
      const triggerRepair = ensureRequestedDialogTrigger(html, workspace.userIntent, workspace.allowedSurfaceIds, workspace.allowedScopes);
      html = triggerRepair.html;
      const beforeTarget = workspaceTargetSource(workspace, base);
      const afterTarget = workspaceTargetSource(workspace, html);
      const interactionError = validateChangedPrototypeContainerWrites(beforeTarget, afterTarget, html);
      if (interactionError) throw new Error(interactionError);
      if (digest(beforeTarget) === digest(afterTarget) && !merged.scopedStylesChanged && !triggerRepair.changed && !dynamicScript.changed) {
        throw new Error("Agent 的改动未进入授权页面或弹窗，正式原型没有发生变化");
      }
      const intentError = validateWorkspaceIntentOutcome(
        { ...workspace, baseHtml, baseDigest, hadBaseSource },
        base,
        html,
      );
      if (intentError) advisories.push(intentError);
    }
    // Retire legacy auto-dialog prefixes after the complete authored targets
    // are available, so partial delivery cannot manufacture a second action.
    html = repairDuplicateAutoActionBindings(html);
    // The same repair also applies to full-document agents without scoped targets.
    const interactionRepair = repairRemovedPrototypeDomReferences(baseHtml, html);
    html = interactionRepair.html;
    if (interactionRepair.remainingReasons.length) throw new Error(interactionRepair.remainingReasons.slice(0, 3).join("；"));
    const interactionTargetsError = missingPrototypeInteractionTargets(
      workspaceTargetSource(workspace, baseHtml), workspaceTargetSource(workspace, html), html,
      workspace.allowMissingSurfaceCreation || workspace.allowFullPageReplacement || !hadBaseSource,
    );
    if (interactionTargetsError) throw new Error(interactionTargetsError);
    // A scoped candidate can omit the unchanged shared script. Validate only
    // after authorized HTML has been merged with the current formal document:
    // checking the fragment rejects valid edits; checking the raw full candidate
    // could instead accept scripts that the scope merge intentionally discards.
    html = repairMissingPrototypeSurfaceHandlers(baseHtml, html);
    const interactionPlanError=validateInteractionPlan(html,workspace.editPlan?.interactions,{deferControlResolution:true});
    if(interactionPlanError)throw new Error(interactionPlanError);
    const existingMissingHandlers = new Set(missingFinalPrototypeHandlers(baseHtml));
    const missingHandlers = missingFinalPrototypeHandlers(html, workspaceTargetSource(workspace, html))
      .filter(name => !existingMissingHandlers.has(name));
    if (missingHandlers.length) throw new Error(`最终交互验收失败：缺少函数 ${missingHandlers.join("、")} 的实现。请保留已完成改动并补全交互后重新验收`);
    const existingMissingScripts = new Set(validatePrototypeInlineInteractions(baseHtml));
    const missingScripts = validatePrototypeInlineInteractions(html).filter(reason => !existingMissingScripts.has(reason));
    if (missingScripts.length) throw new Error(missingScripts.slice(0, 3).join("；"));
    // 合并会带回底稿里旧脚本；先尽量自愈，再按「当前影响范围」做语法验收，
    // 其它旧页的坏脚本不拦本次保存。
    html = repairPrototypeScriptNestedQuotes(html);
    const syntaxError = prototypeScriptSyntaxError(html, {
      allowedScopes: workspace.allowedScopes,
      allowedSurfaceIds: workspace.allowedSurfaceIds,
      baseHtml: hadBaseSource ? baseHtml : undefined,
    });
    if (syntaxError) throw new Error(syntaxError);
    const mobileError = validateMobilePrototypeAcceptance(html, {
      beforeHtml: baseHtml,
      allowedSurfaceIds: workspace.allowedSurfaceIds,
      allowedScopes: workspace.allowedScopes,
      userIntent: workspace.userIntent,
    });
    if (mobileError) advisories.push(mobileError);
    html = normalizePrototypeNodeIds(annotatePrototypeStyleComponents(html, {surfaceIds:workspace.allowedSurfaceIds,scopes:workspace.allowedScopes})).html;
    if (workspace.confirmedPagePlan) {
      validateConfirmedPrototypePages(html, workspace.confirmedPagePlan, {scopeOnly:true});
      try { validateConfirmedPrototypePages(html, workspace.confirmedPagePlan); } catch(error) {advisories.push(error instanceof Error?error.message:String(error));}
    }
    buildAcceptancePreviews(html,{validationMode:"scope",editPlan:workspace.editPlan,scopes:workspace.allowedScopes,surfaceIds:workspace.allowedSurfaceIds});
    if (options.writePreview !== false) {
      atomicWrite(workspace.previewPath, html);
    }
    writeManifest(workspace, {
      status: "validated",
      candidateDigest: digest(html),
      failureReason: "",
      advisoryReasons: advisories,
    });
    return {
      ok: true,
      html,
      digest: digest(html),
      previewPath: workspace.previewPath,
      advisories,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    writeManifest(workspace, { status: "rejected", failureReason: reason });
    return { ok: false, reason };
  }
}

const successfulWorkspaceValidation = new WeakMap<PrototypeSourceWorkspace, {source:string;policy:string;result:Extract<PrototypeWorkspaceCandidate,{ok:true}>}>();

/** Compile/sanitise the edited source into preview.html without touching formal data. */
export function validatePrototypeSourceWorkspace(
  workspace: PrototypeSourceWorkspace,
): PrototypeWorkspaceCandidate {
  try {
    const raw = fs.readFileSync(workspace.sourcePath, "utf8");
    const policy = JSON.stringify([workspace.autonomousEdit,workspace.completeFileDelivery,workspace.editPlan,workspace.baseHtml,workspace.baseDigest,workspace.baseRevision,workspace.allowedScopes,workspace.allowedSurfaceIds,workspace.userIntent,workspace.hasImageReference,workspace.requiredPageChrome,workspace.confirmedPagePlan,workspace.isolatedNewPage,workspace.allowFullPageReplacement,workspace.allowMissingSurfaceCreation,workspace.requirePrdUpdate,workspace.previewPath,workspace.manifestPath]);
    const cached = successfulWorkspaceValidation.get(workspace);
    if(cached && cached.source === raw && cached.policy === policy && fs.existsSync(workspace.previewPath) && fs.existsSync(workspace.manifestPath))return {...cached.result};
    const result = validatePrototypeCandidate(workspace, raw);
    if (result.ok && result.html !== raw) {
      atomicWrite(workspace.sourcePath, result.html);
    }
    if(result.ok) successfulWorkspaceValidation.set(workspace,{source:result.html,policy,result:{...result}});
    else successfulWorkspaceValidation.delete(workspace);
    return result;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    writeManifest(workspace, { status: "rejected", failureReason: reason });
    return { ok: false, reason };
  }
}

export function agentSupportsPrototypeSourceWorkspace(agent: string): boolean {
  if(process.env.PM_MOBILE_AI_EXECUTOR==='1')return false;
  return isApiProvider(agent) || agent === "codebuddy" || agent === "harness" || agent === "codex" || agent === "hermes" || agent === "cursor" || agent === "openclaw";
}

/**
 * 文件型 Agent 已正常结束、但完全没有触碰 prototype.html 时，重复启动同一
 * 文件任务通常只会再次得到相同结果。已有正式表面可以安全切到结构化节点
 * 操作；首次创建没有可定位目标，仍必须留在文件/完整 HTML 路径。
 */
export function shouldFallbackPrototypeWorkspaceToOperations(input: {
  workspace: PrototypeSourceWorkspace | null;
  failureReason: string;
  targetCount: number;
}): boolean {
  return Boolean(
    input.workspace?.hadBaseSource &&
      !input.workspace.allowFullPageReplacement &&
      input.targetCount > 0 &&
      /Agent\s*没有修改\s*prototype\.html/u.test(
        String(input.failureReason || ""),
      ),
  );
}

// Existing authorized surfaces use local operations regardless of scripts,
// screenshots, description length or a simultaneous PRD update.
export function preferPrototypeOperationsForLocalEdit(input: {
  html: string; intent: string; surfaceIds: string[]; scopes: string[];
  allowFullPageReplacement: boolean; hasImages: boolean; prototypeOnly: boolean;
}): boolean {
  if (!input.prototypeOnly || input.allowFullPageReplacement || !input.html.trim()) return false;
  const targets = listPrototypeSurfacesDeep(input.html).filter(surface =>
    input.surfaceIds.length ? input.surfaceIds.includes(surface.id || "") :
      input.scopes.includes(surface.scope || ""));
  return targets.length > 0;
}

/** Existing pages are edited locally; only creation and explicit redraw need full HTML. */
export function deliverPrototypeAsFullHtml(input: {
  hasExistingPrototype: boolean;
  redrawRequested: boolean;
  usesSourceWorkspace: boolean;
}): boolean {
  return !input.usesSourceWorkspace && (!input.hasExistingPrototype || input.redrawRequested);
}

export function shouldRequireStructuredPrototypeOperations(input: {
  targetCount: number;
  usesSourceWorkspace: boolean;
  fullHtmlArtifact: boolean;
}): boolean {
  return input.targetCount > 0 && !input.usesSourceWorkspace && !input.fullHtmlArtifact;
}

/** Select an actual delivery, never silently prefer an unchanged baseline file
 * over a complete HTML artifact emitted by the same agent. */
export function validatePrototypeWorkspaceDelivery(workspace:PrototypeSourceWorkspace,artifact?:string):PrototypeWorkspaceCandidate{
 const delivered=String(artifact||'');
 let current='';try{current=fs.readFileSync(workspace.sourcePath,'utf8');}catch{}
 if(workspace.completeFileDelivery&&delivered.trim()&&digest(stripAcceptedSeal(current))===digest(stripAcceptedSeal(workspace.baseHtml))&&digest(stripAcceptedSeal(delivered))!==digest(stripAcceptedSeal(workspace.baseHtml))){
  const candidate=validatePrototypeCandidate(workspace,delivered);
  if(candidate.ok)fs.writeFileSync(workspace.sourcePath,stripAcceptedSeal(candidate.html),'utf8');
  return candidate;
 }
 return validatePrototypeSourceWorkspace(workspace);
}

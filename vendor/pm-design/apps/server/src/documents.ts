import {INITIAL_DOCUMENT_CONTENT,normalizeDocumentInitialization} from '../../shared/documentInitialization.js';
import type {PlatformBinding} from '../../shared/prototypePlatformSource';
import {prepareHostPlatformWrite,platformBindingsFromJson} from './prototypeHostPlatform';
import {assertAcceptedPrototype,hasAcceptedPrototypeSeal,prototypeContentDigest,preparePrototypeForPersistence} from './prototypeAcceptedContent.js';
import fs from "node:fs";
import path from "node:path";
import { PROJECTS_DIR } from "./config.js";
import {
  bridgeGetDocument,
  bridgeSaveDocument,
  getCloudBridge,
} from "./cloudDataBridge.js";
import { getDb, nowIso, type DocType, isDocType } from "./db.js";
import { sanitizePrototypeContent } from "./prototypeSanitize.js";
import { listPrototypeSurfacesDeep } from "./prototypeSafety.js";
import {
  commitPrototypeSourceFile,
  readCanonicalPrototypeSource,
} from "./prototypeSource.js";
import { looksLikePrototypeHtmlSurface } from "./prototypeGenerationMode.js";
import { looksLikeComponentsPrototypeJson } from "../../web/src/compileComponentsPrototype.ts";
import {
  prototypeSurfaceHasSubstance,
} from "../../web/src/scopeBuilder.ts";

// 大原型的读时迁移会同步占用 Node 主线程，令需求池、登录等无关请求一起超时。
// 保留已保存的正式稿；重型清理只能在显式编辑/保存流程中执行。
export const MAX_READ_TIME_PROTOTYPE_REPAIR_CHARS = 2_000_000;

export function ensureProjectDocuments(
  projectId: string,
  userId?: string,
  opts?: { projectKind?: "project" | "mini" },
) {
  // 混合模式：文档已在云端，跳过本机建表
  if (getCloudBridge()) return;

  const db = getDb();
  const t = nowIso();
  // New documents contain only their title, without instructional body text.
  const defaults: Record<DocType,string> = INITIAL_DOCUMENT_CONTENT;
  for (const type of Object.keys(defaults) as DocType[]) {
    const row = db
      .prepare(`SELECT project_id FROM documents WHERE project_id = ? AND type = ?`)
      .get(projectId, type);
    if (!row) {
      db.prepare(
        `INSERT INTO documents (project_id, type, content, updated_by, updated_at, revision)
         VALUES (?, ?, ?, ?, ?, 1)`,
      ).run(projectId, type, defaults[type], userId || null, t);
    }
  }
}

export function getDocument(projectId: string, type: DocType) {
  const bridged = bridgeGetDocument(projectId, type);
  if (bridged) return {...bridged,content:normalizeDocumentInitialization(type,bridged.content)};
  if (getCloudBridge()) return undefined;

  const row = getDb()
    .prepare(
      `SELECT project_id as projectId, type, content, updated_by as updatedBy,
              updated_at as updatedAt, revision
       FROM documents WHERE project_id = ? AND type = ?`,
    )
    .get(projectId, type) as
    | {
        origin?: "xiaop";
        projectId: string;
        type: DocType;
        content: string;
        updatedBy: string | null;
        updatedAt: string;
        revision: number;
      }
    | undefined;
  if (!row) return undefined;
  row.content=normalizeDocumentInitialization(type,row.content);
  if (row.type === "prototype") {
    // 文件级架构：受 manifest 校验的 prototype.html 是本机正式读取源；
    // SQLite 文档行保留 revision/CAS、云同步和检索能力。
    const managedSource = readCanonicalPrototypeSource(projectId, row.revision);
    // GET must not migrate, reserialize or overwrite persisted source.
    // Legacy mirrors may have invalidated a seal by reserializing accepted HTML.
    if (managedSource != null && managedSource !== row.content &&
        !(hasAcceptedPrototypeSeal(row.content) && !hasAcceptedPrototypeSeal(managedSource))) {
      row.content = managedSource;
    }
  }
  if(type==='requirements'&&getDb().prepare("SELECT 1 FROM document_origins WHERE project_id=? AND type=? AND origin='xiaop'").get(projectId,type))row.origin='xiaop';
  return row;
}

function escapeRegExp(value: string): string {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 清洗后仍以 id 属性留在文档里，即视为页面还在（解析边界收紧不算丢页）。 */
function prototypeSurfaceIdStillPresent(html: string, id: string): boolean {
  const safe = String(id || "").trim();
  if (!safe) return false;
  return new RegExp(`\\bid=["']${escapeRegExp(safe)}["']`, "i").test(String(html || ""));
}

export function assertPrototypeCleanupPreservesSurfaces(current: string, next: string) {
  const nextIds = new Set(listPrototypeSurfacesDeep(next).map(surface => surface.id));
  const lost = listPrototypeSurfacesDeep(current).filter(surface => {
    const id = String(surface.id || "").trim();
    if (!id) return false;
    if (nextIds.has(id)) return false;
    // 半截标签修好后，表面边界常会从「吞掉后面多页」收成正常一页；
    // 解析列表里暂时认不出，但 id 还在文档里，不能当丢页拦读请求（否则 500）。
    if (prototypeSurfaceIdStillPresent(next, id)) return false;
    return true;
  });
  if (lost.length) {
    throw new Error("原型自动修复会丢失已有页面，已阻止回写。请从完整源码历史恢复。");
  }
}

export function saveDocumentContent(
  projectId: string,
  type: DocType,
  content: string,
  userId: string,
  options?: {
    acceptedPrototypeDigest?: string;
    platformBindings?: PlatformBinding[];
    autoVersion?: boolean;
    expectedRevision?: number;
    /** 用户明确执行版本/快照恢复时允许回到结构更少的历史原型。 */
    allowPrototypeRollback?: boolean;
  },
) {
  let acceptedDigest=options?.acceptedPrototypeDigest || (type==='prototype'&&hasAcceptedPrototypeSeal(content)?prototypeContentDigest(content):undefined);
  // 原型：落库前还原 JSON 过转义 / 误嵌的 snapshot 字段，避免脏数据扩散
  if(type==='prototype')assertAcceptedPrototype(content,acceptedDigest);

  if(type==='prototype'){
    const bridge=getCloudBridge();
    const json=bridge?.scopeBindingsJson || (!bridge && getDb().prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='scope_bindings'").get() ? (getDb().prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(projectId) as {bindings_json:string}|undefined)?.bindings_json : '') || '[]';
    const prepared=prepareHostPlatformWrite(content,acceptedDigest,options?.platformBindings||platformBindingsFromJson(json));content=prepared.content;acceptedDigest=prepared.acceptedPrototypeDigest;
  }
  if (getCloudBridge()) {
    const current = bridgeGetDocument(projectId, type);
    if (
      options?.expectedRevision != null &&
      current?.revision !== options.expectedRevision
    ) {
      throw new Error(
        `生成期间云端文档已更新（基础版本 ${options.expectedRevision}，当前版本 ${current?.revision ?? "未知"}），已阻止旧结果覆盖。请刷新后重试。`,
      );
    }
    if (type === "prototype" && current && !options?.allowPrototypeRollback) {
      content = preparePrototypeForPersistence(current.content,content,acceptedDigest);
    }
    return bridgeSaveDocument(projectId, type, content, userId);
  }

  ensureProjectDocuments(projectId, userId);
  const t = nowIso();
  // 用库内原文比较，避免 getDocument 已内存消毒后误判「无变化」而不回写修复结果
  const current = getDb()
    .prepare(
      `SELECT project_id as projectId, type, content, updated_by as updatedBy,
              updated_at as updatedAt, revision
       FROM documents WHERE project_id = ? AND type = ?`,
    )
    .get(projectId, type) as
    | {
        projectId: string;
        type: DocType;
        content: string;
        updatedBy: string | null;
        updatedAt: string;
        revision: number;
      }
    | undefined;
  if (!current) throw new Error("文档不存在");
  if (
    options?.expectedRevision != null &&
    current.revision !== options.expectedRevision
  ) {
    throw new Error(
      `生成期间文档已更新（基础版本 ${options.expectedRevision}，当前版本 ${current.revision}），已阻止旧结果覆盖。请基于最新版本重新生成。`,
    );
  }
  if (type === "prototype" && !options?.allowPrototypeRollback) {
    assertNoCatastrophicPrototypeSurfaceLoss(current.content, content);
    content = preparePrototypeForPersistence(current.content,content,acceptedDigest);
  }
  const unchanged = current.content === content;
  const nextRevision = unchanged ? current.revision : current.revision + 1;
  if (!unchanged) {
    try {
      const updated = getDb()
        .prepare(
          `UPDATE documents SET content = ?, updated_by = ?, updated_at = ?, revision = ?
           WHERE project_id = ? AND type = ?${
             options?.expectedRevision != null ? " AND revision = ?" : ""
           }`,
        )
        .run(
          content,
          userId,
          t,
          nextRevision,
          projectId,
          type,
          ...(options?.expectedRevision != null
            ? [options.expectedRevision]
            : []),
        );
      if (updated.changes !== 1) {
        throw new Error(
          "生成结果提交时文档版本已变化，已阻止过期结果覆盖。请刷新后重试。",
        );
      }
      getDb()
        .prepare(`UPDATE projects SET updated_at = ? WHERE id = ?`)
        .run(t, projectId);
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code || "")
          : "";
      if (code === "SQLITE_CORRUPT" || /malformed/i.test(String(err))) {
        throw new Error(
          "本地数据库已损坏，无法保存。请重启应用；若仍失败，从 data/backups 恢复备份库。项目若放在 iCloud 目录，建议把数据目录改到本机非同步路径（PM_DESIGN_DATA_DIR）。",
        );
      }
      throw err;
    }

    // Markdown 仍写项目镜像；prototype.html 同时是受 manifest 管理的正式
    // 源码文件。文件写失败不能把已经成功提交的 CAS 事务伪装成“原型未保存”，
    // 下次读取会从数据库缓存重新构建受管源码。
    try {
      writeProjectDocumentMirror(projectId, type, content, {
        revision: nextRevision,
        actorId: userId,
        reason: options?.allowPrototypeRollback ? "source-restore" : "source-write",
      });
    } catch (mirrorErr) {
      console.warn("[documents] project mirror write failed", mirrorErr);
    }
    // 版本改为在「分享上传 / 重新上传」成功后记录，见 recordVersionAfterShareUpload
  }

  return {
    ...current,
    content,
    updatedBy: unchanged ? current.updatedBy : userId,
    updatedAt: unchanged ? current.updatedAt : t,
    revision: nextRevision,
  };
}

/** 将文档表的最新正文同步到本地项目目录（原子排序保存也复用）。 */
export function writeProjectDocumentMirror(
  projectId: string,
  type: DocType,
  content: string,
  metadata?: { revision?: number; actorId?: string | null; reason?: string },
) {
  if (getCloudBridge()) return;
  if (type === "prototype" && metadata?.revision != null) {
    commitPrototypeSourceFile({
      projectId,
      html: content,
      revision: metadata.revision,
      actorId: metadata.actorId,
      reason: metadata.reason,
    });
    return;
  }
  fs.mkdirSync(path.join(PROJECTS_DIR, projectId), { recursive: true });
  const filename =
    type === "requirements"
      ? "requirements.md"
      : type === "prd"
        ? "prd.md"
        : "prototype.html";
  const target = path.join(PROJECTS_DIR, projectId, filename);
  const temporary = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temporary, content);
  fs.renameSync(temporary, target);
}

function countPrototypeModalTags(html: string): number {
  return (
    String(html || "").match(
      /<(?:div|section|aside)\b[^>]*\bclass=["'][^"']*\bmodal\b[^"']*["'][^>]*>/gi,
    ) || []
  ).length;
}

function missingBoundSurfaceIds(html: string): string[] {
  const text = String(html || "");
  const ids = new Set(
    [...text.matchAll(/(?<![A-Za-z0-9_-])id=["']([^"']+)["']/gi)].map(
      (m) => m[1],
    ),
  );
  const refs = new Set<string>();
  for (const m of text.matchAll(
    /\b(?:pmOpenBoundSurface|openModal)\s*\(\s*["']([^"']+)["']/gi,
  )) {
    refs.add(m[1]);
  }
  return [...refs].filter((id) => !ids.has(id));
}

/** 阻止旧标签页/错误组件同步一次性删掉整份原型的大量弹窗。 */
export function assertNoCatastrophicPrototypeSurfaceLoss(
  currentHtml: string,
  nextHtml: string,
) {
  const before = countPrototypeModalTags(currentHtml);
  const after = countPrototypeModalTags(nextHtml);
  if (before < 4 || after * 2 >= before) return;
  const missing = missingBoundSurfaceIds(nextHtml);
  if (missing.length < 2) return;
  throw new Error(
    `已阻止异常原型回写：弹窗从 ${before} 个骤降到 ${after} 个，且仍有 ${missing.length} 个操作绑定找不到目标。请刷新页面后重试，现有原型未被修改。`,
  );
}

function findClosedArtifactTags(text: string): Array<{
  attrs: Record<string, string>;
  body: string;
}> {
  const src = String(text || "");
  const skip: Array<[number, number]> = [];
  const fenceRe = /^```[^\n]*\n[\s\S]*?^```\s*$/gm;
  let range: RegExpExecArray | null;
  while ((range = fenceRe.exec(src))) {
    skip.push([range.index, range.index + range[0].length]);
  }
  const inlineRe = /`[^`\n]*`/g;
  while ((range = inlineRe.exec(src))) {
    skip.push([range.index, range.index + range[0].length]);
  }
  const isSkipped = (pos: number) =>
    skip.some(([start, end]) => pos >= start && pos < end);

  const out: Array<{ attrs: Record<string, string>; body: string }> = [];
  const openRe = /<artifact\b/gi;
  const closeRe = /<\/artifact\s*>/gi;
  let open: RegExpExecArray | null;
  while ((open = openRe.exec(src))) {
    if (isSkipped(open.index)) continue;
    const gt = src.indexOf(">", open.index + open[0].length);
    if (gt === -1) break;
    closeRe.lastIndex = gt + 1;
    let close: RegExpExecArray | null = null;
    while ((close = closeRe.exec(src))) {
      if (!isSkipped(close.index)) break;
    }
    if (!close) break;

    const attrs: Record<string, string> = {};
    const attrsRe = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    const openTag = src.slice(open.index, gt + 1);
    let attr: RegExpExecArray | null;
    while ((attr = attrsRe.exec(openTag))) {
      attrs[attr[1]] = attr[2] ?? attr[3] ?? "";
    }
    out.push({ attrs, body: src.slice(gt + 1, close.index) });
    openRe.lastIndex = closeRe.lastIndex;
  }
  return out;
}

export function looksLikePrdMarkdown(text: string): boolean {
  const t = String(text || "").trim();
  if (t.length < 120) return false;
  if (
    looksLikeComponentsPrototypeJson(t) ||
    looksLikePrototypeHtmlSurface(t) ||
    /<!DOCTYPE html|<html[\s>]/i.test(t)
  ) {
    return false;
  }
  const headings = (t.match(/^#{1,3}\s+\S/gm) || []).length;
  const numbered = (
    t.match(
      /^(?:#{1,6}\s*)?(?:\d+|[一二三四五六七八九十]+)[、.．]\s*(?:业务背景|需求背景|背景与目标|用户与场景|影响范围|产品解决方案|功能说明|功能入口|功能列表|查询条件|数据需求|风险|操作说明|全局规则)/gm,
    ) || []
  ).length;
  const sections =
    /背景与目标|影响范围|功能入口|功能列表|查询条件|数据需求|风险与待决|操作说明|产品解决方案|业务背景|需求背景/.test(
      t,
    );
  const tables = /^\|.+\|/m.test(t);
  if (headings >= 2 && (sections || tables)) return true;
  if (numbered >= 2 && sections) return true;
  if (headings >= 1 && sections && t.length >= 400) return true;
  if (tables && sections && t.length >= 400) return true;
  return false;
}

export function looksLikeRequirementsMarkdown(text: string): boolean {
  const t = String(text || "").trim();
  if (t.length < 80) return false;
  if (
    looksLikeComponentsPrototypeJson(t) ||
    looksLikePrototypeHtmlSurface(t) ||
    /<!DOCTYPE html|<html[\s>]/i.test(t)
  ) {
    return false;
  }
  return (
    /需求清单|需求本质|一句话目标|需求全貌|功能流程/.test(t) &&
    (/^#{1,3}\s+\S/m.test(t) || /^[-*]\s+\S/m.test(t))
  );
}

function hasTypedArtifact(text: string, type: string): boolean {
  return new RegExp(
    `<artifact\\b[^>]*\\btype=["']${type}["']`,
    "i",
  ).test(String(text || ""));
}

function closeUnclosedTypedArtifact(
  text: string,
  type: "prd" | "requirements",
): string {
  const src = String(text || "");
  const open = src.match(
    new RegExp(`<artifact\\b[^>]*\\btype=["']${type}["'][^>]*>`, "i"),
  );
  if (!open) return src;
  const from = src.indexOf(open[0]) + open[0].length;
  if (/<\/artifact\s*>/i.test(src.slice(from))) return src;
  return `${src.trim()}\n</artifact>`;
}

function extractFencedDocumentMarkdown(text: string): string {
  const fences = [
    ...String(text || "").matchAll(/```(?:markdown|md)?\s*\n([\s\S]*?)\n```/gi),
  ];
  let best = "";
  for (const hit of fences) {
    const inner = String(hit[1] || "").trim();
    if (
      (looksLikePrdMarkdown(inner) || looksLikeRequirementsMarkdown(inner)) &&
      inner.length > best.length
    ) {
      best = inner;
    }
  }
  return best;
}

function extractDocumentCandidate(
  text: string,
  type: "prd" | "requirements",
): string {
  const fenced = extractFencedDocumentMarkdown(text);
  if (fenced) return fenced;
  const stripped = stripArtifactBlocksByType(text, [
    "prototype",
    "prd_review",
    type === "prd" ? "requirements" : "prd",
  ]).text.trim();
  const headingAt = stripped.search(/^#{1,3}\s+\S/m);
  if (headingAt > 0 && headingAt < stripped.length / 2) {
    return stripped.slice(headingAt).trim();
  }
  return stripped;
}

/** 模型漏写标签时，按 DeepSeek 一样把整份正文当成正式产物（仅限已像文档的回复）。 */
export function wrapBareDocumentArtifact(
  text: string,
  type: "prd" | "requirements",
): string {
  let value = String(text || "").trim();
  if (!value) return value;
  value = closeUnclosedTypedArtifact(value, type);
  if (hasTypedArtifact(value, type) && /<\/artifact\s*>/i.test(value)) {
    return value;
  }
  const candidate = extractDocumentCandidate(value, type);
  const looks =
    type === "prd"
      ? looksLikePrdMarkdown(candidate)
      : looksLikeRequirementsMarkdown(candidate);
  if (!looks) return value;
  if (candidate === value) {
    return `<artifact type="${type}">\n${value}\n</artifact>`;
  }
  return `${value}\n\n<artifact type="${type}">\n${candidate}\n</artifact>`;
}

export function ensureExpectedDocumentArtifacts(
  text: string,
  expected: Array<"prd" | "requirements" | "prototype">,
): string {
  let next = String(text || "");
  // Only recover an explicit expected delivery, never guess from an example
  // fragment. Acceptance/authorization still runs after artifact parsing.
  if (expected.includes("prototype") && !hasTypedArtifact(next, "prototype")) {
    const complete = (value: string) => /^(?:<!doctype\s+html[^>]*>\s*)?<html\b/i.test(value.trim()) &&
      /<body\b[\s\S]*<\/body\s*>\s*<\/html\s*>$/i.test(value.trim());
    const fences = [...next.matchAll(/^(`{3,}|~{3,})(?:html)?[ \t]*\r?\n([\s\S]*?)^\1[ \t]*$/gim)];
    const candidates = fences.filter(match => complete(match[2]));
    if (candidates.length === 1 && fences.length === 1) {
      const match = candidates[0];
      next = next.slice(0, match.index) + `<artifact type="prototype">\n${match[2].trim()}\n</artifact>` + next.slice(match.index! + match[0].length);
    } else if (!fences.length && complete(next)) {
      next = `<artifact type="prototype">\n${next.trim()}\n</artifact>`;
    }
  }
  if (expected.includes("prd")) next = wrapBareDocumentArtifact(next, "prd");
  if (expected.includes("requirements")) {
    next = wrapBareDocumentArtifact(next, "requirements");
  }
  return next;
}

export function inferBareArtifactType(inner: string): DocType | null {
  const t = String(inner || "").trim();
  if (!t) return null;
  if (
    looksLikeComponentsPrototypeJson(t) ||
    looksLikePrototypeHtmlSurface(t) ||
    /<!DOCTYPE html|<html[\s>]/i.test(t)
  ) {
    return "prototype";
  }
  if (looksLikePrdMarkdown(t)) return "prd";
  if (looksLikeRequirementsMarkdown(t)) return "requirements";
  return null;
}

export function parseArtifactBlocks(
  text: string,
): Array<{ type: DocType; content: string }> {
  const out: Array<{ type: DocType; content: string }> = [];
  // 保存层采用严格门禁：只接受 Markdown 代码之外、已闭合且明确标注类型的
  // artifact。缺标签/缺闭合一律让交付校验重试，绝不再按正文猜类型。
  for (const hit of findClosedArtifactTags(text)) {
    const rawType = String(hit.attrs.type || "").toLowerCase();
    if (
      rawType === "prototype-patch" ||
      rawType === "prototype_patch" ||
      rawType === "prd_review" ||
      rawType === "prd-review"
    ) {
      // 需求评审报告只进对话，不落库覆盖 PRD
      continue;
    }
    let type: DocType | null = isDocType(rawType) ? rawType : null;
    if (!type) continue;
    const content = hit.body.trim();
    if (!content) continue;
    const looksProto =
      looksLikeComponentsPrototypeJson(content) ||
      looksLikePrototypeHtmlSurface(content) ||
      /<!DOCTYPE html|<html[\s>]/i.test(content);
    if (
      (type === "prd" || type === "requirements") &&
      looksProto
    ) {
      // 错标成文档、正文却是原型：纠正，避免污染需求分析/PRD
      type = "prototype";
    }
    out.push({ type, content });
  }

  return preferRenderablePrototypeBlocks(out);
}

/**
 * 同一回复里常有「提示词回显 / 占位 section / 真 HTML」多个 prototype。
 * 只保留最可渲染的一份，避免假稿先失败并挡住真稿落库提示。
 */
export function preferRenderablePrototypeBlocks(
  blocks: Array<{ type: DocType; content: string }>,
): Array<{ type: DocType; content: string }> {
  const protos = blocks.filter((b) => b.type === "prototype");
  if (protos.length <= 1) return blocks;

  const score = (raw: string): number => {
    const c = sanitizePrototypeContent(raw);
    const t = c.trim();
    if (!t || /^<section\s+\.\.\.>/i.test(t)) return 0;
    if (looksLikeComponentsPrototypeJson(c)) return 2_000_000 + c.length;
    if (!looksLikePrototypeHtmlSurface(c)) return 0;

    const head = c.slice(0, 800);
    const hasId = /\bid\s*=\s*["'][^"']+["']/i.test(head);
    const hasScope = /\bdata-scope\s*=\s*["'][^"']+["']/i.test(head);
    // 说明文字里举例的 <section class="screen">… 不是可合并真屏
    const exampleProse =
      /markup with classes|presumably|Skill\s+template|Key\s+requirements|I(?:'ll| will| need)|可以只含这些表面|不必整站/i.test(
        c.slice(0, 2500),
      );
    if (exampleProse && !(hasId && hasScope)) {
      return 1_000 + Math.min(c.length, 500);
    }

    let s = 1_000_000 + c.length;
    if (hasId) s += 80_000;
    if (hasScope) s += 80_000;
    if (/<(button|table|input|select|form|aside|nav)\b/i.test(c)) s += 40_000;
    if (prototypeSurfaceHasSubstance(c)) s += 600_000;
    else if (looksLikePrototypeHtmlSurface(c)) s -= 400_000;
    return s;
  };

  // 同分时取更靠后的（真 HTML 通常在思考假稿之后）
  let best = protos[0];
  let bestScore = score(best.content);
  let bestIdx = 0;
  for (let i = 1; i < protos.length; i++) {
    const s = score(protos[i].content);
    if (s > bestScore || (s === bestScore && s > 0)) {
      best = protos[i];
      bestScore = s;
      bestIdx = i;
    }
  }
  void bestIdx;

  const out: Array<{ type: DocType; content: string }> = [];
  let inserted = false;
  for (const b of blocks) {
    if (b.type !== "prototype") {
      out.push(b);
      continue;
    }
    if (!inserted) {
      out.push(best);
      inserted = true;
    }
  }
  return out;
}

/** 从助手回复中去掉指定 type 的 artifact（保留其它正文） */
export function stripArtifactBlocksByType(
  text: string,
  types: string[],
): { text: string; removed: string[] } {
  const want = new Set(types.map((t) => t.toLowerCase()));
  const removed: string[] = [];
  const next = String(text || "").replace(
    /<artifact\b([^>]*)>([\s\S]*?)<\/artifact>/gi,
    (full, attrsRaw: string) => {
      const t = String(
        String(attrsRaw || "").match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1] ||
          "",
      ).toLowerCase();
      if (want.has(t)) {
        removed.push(t || "unknown");
        return "";
      }
      return full;
    },
  );
  return {
    text: next.replace(/\n{3,}/g, "\n\n").trim(),
    removed,
  };
}

export { isDocType };

// HARNESS_STRUCTURE_CONFIRMATION
import {registerStructureRoutes} from '../../../../../../src/structure-server.mjs';
import {registerDocumentVersionsRoute} from '../../../../../../src/document-versions-server.mjs';
import {deliverXiaopPrototype,xiaopConversationProject} from '../xiaopPrototypeDelivery.js';
import {wouldErasePrdBody} from "../../../shared/prdDraftSafety.js";
import {prototypeHtmlDocuments} from '../../../shared/prototypeHtmlDocuments.js';
import {parsePrototypePages} from '../../../shared/prototypePages.js';
import {deleteOwnedPrototypeCode} from '../prototypeOwnedDeletion.js';
import {pluginImportPreviews,prepareCompleteFileImport} from '../pluginImportPreview.js';
import {UNVERIFIED_PREVIEW_NOTICE,type GeneratedPreviewSession} from '../prototypePreviewAvailability.js';
import {isMissingPrototypeNode,PROTOTYPE_NO_CHANGE_MESSAGE} from '../prototypeNoChange.js';
import {preparePrototypeScopeDeletion} from '../prototypeScopeDeletion.js';
import {normalizePrototypeForAcceptance,prototypeContentDigest,sealPrototypeSource} from '../prototypeAcceptedContent.js';
import {preparePrototypeForSave} from '../prototypeSavePreparation.js';
import {loadCloudBridgeStore,runWithCloudBridge,getCloudBridge,bridgeSaveDocument,bridgeGetDocument,flushCloudDocumentPuts} from '../cloudDataBridge.js';
import {mergePrdByScopeTitles} from '../prdMerge.js';
import {validatePrdImpactScopeStructure} from '../impactScopes.js';
import {createHash} from 'node:crypto';
import {buildLibraryScopePackages} from '../prototypeLibraryScopes.js';
import {prepareLibraryInsertion} from '../prototypeLibraryApply.js';
import {validateXiaopDraft} from '../xiaopDraft.js';
import { listPrototypeSurfacesDeep } from "../prototypeSafety.js";
import { repairRemovedPrototypeDomReferences } from "../prototypeDomReferences.js";
import { repairPrototypeDependenciesWithAgent } from "../prototypeDependencyRepair.js";
import { prepareImportedPrototype } from "../prototypeImport.js";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { nanoid } from "nanoid";
import { authMiddleware, getMemberRole, requireProjectRole } from "../auth.js";
import { addActivity, listActivities } from "../activity.js";
import { getDb, nowIso, type DocType, type Role } from "../db.js";
import { PROJECTS_DIR } from "../config.js";
import { seedProjectFormsFromUser } from "../userFlowForms.js";
import { seedMiniProjectScope } from "../initialProjectScope.js";
import {
  assertSameTeamUser,
  getActiveTeamId,
  getProjectTeamId,
} from "../teams.js";
import {
  ensureProjectDocuments,
  assertNoCatastrophicPrototypeSurfaceLoss,
  getDocument,
  isDocType,
} from "../documents.js";
import { isChinaMobile, normalizeChinaMobile } from "../phone.js";
import {
  parseBindingsJson,
  repairBindingsAgainstPrototype,
  reorderNavOrderFromPrd,
  serializeBindingsJson,
  stampPrdScopeIds,
  syncScopeBindingsFromPrototype,
} from "../scopeBindings.js";
import {
  collectOwnedPrototypeSurfaceIds,
  commitLocalDocumentMutation,
  findBoundPrototypeSurfaceConflicts,
  findUnrelatedPrototypeSurfaceLoss,
} from "../documentMutation.js";
import { ensureProjectChatThread, type ChatThreadRow } from "../chatThreads.js";
import { removePrdImpactScopeModules, removePrdScopeSection } from "../impactScopes.js";
import {
  applyPrototypeNodeOperations,
  isValidPrototypeNodeId,
  type PrototypeNodeOperation,
} from "../prototypeSource.js";

export const projectsRouter = Router();
projectsRouter.use(authMiddleware);
registerStructureRoutes(projectsRouter,{requireProjectRole,getDb});
projectsRouter.get('/xiaop-conversations/:conversationId',(req,res)=>{try{res.json({project:xiaopConversationProject(req.user!.id,req.params.conversationId)});}catch(error:any){res.status(error.status||400).json({error:error.message});}});
projectsRouter.post('/xiaop-prototype-delivery',(req,res)=>{try{res.json(deliverXiaopPrototype(req.user!.id,req.body));}catch(error:any){res.status(error.status||400).json({error:error.message});}});


function prototypeMarkupWithoutStyleBodies(source: string) {
  return source.replace(
    /(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi,
    "$1__PM_DESIGN_STYLE_BODY__$2",
  );
}

const VISUAL_EDIT_ATTRIBUTES = new Set([
  "placeholder",
  "value",
  "title",
  "aria-label",
  "src", "alt", "href", "checked", "selected", "disabled",
]);

function parseVisualPrototypeOperations(raw: unknown): PrototypeNodeOperation[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("没有可保存的可视化修改");
  }
  if (raw.length > 80) throw new Error("单次可视化修改过多，请分批保存");
  return raw.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`第 ${index + 1} 个可视化操作无效`);
    }
    const input = item as Record<string, unknown>;
    const op = String(input.op || "").trim();
    const nodeId = String(input.nodeId || "").trim();
    if (!isValidPrototypeNodeId(nodeId)) {
      throw new Error(`第 ${index + 1} 个操作缺少有效 nodeId`);
    }
    if (op === "set_dynamic_text") {
      const target = input.target as { path?: unknown; tag?: unknown; originalText?: unknown; textPath?: unknown } | undefined;
      if (!target || !Array.isArray(target.path) || !target.path.length || target.path.length > 40 ||
          !target.path.every(i => Number.isInteger(i) && i >= 0 && i < 10000) ||
          typeof target.tag !== "string" || typeof target.originalText !== "string") {
        throw new Error("动态文字定位无效");
      }
      const text = String(input.text ?? "");
      if (text.length > 5000 || target.originalText.length > 5000) throw new Error("字段文字过长");
      if (target.textPath !== undefined && (!Array.isArray(target.textPath) || !target.textPath.length || target.textPath.length > 80 || !target.textPath.every(i => Number.isInteger(i) && i >= 0 && i < 10000))) throw new Error("文字定位无效");
      return { op, nodeId, text, target: { path: target.path, tag: target.tag, originalText: target.originalText, ...(target.textPath ? { textPath: target.textPath as number[] } : {}) } };
    }
    if (op === "set_text") {
      const text = String(input.text ?? "");
      if (text.length > 5000) throw new Error("字段文字过长");
      if (input.textTarget !== undefined) {
        const target = input.textTarget as { path?: unknown; originalText?: unknown } | null;
        if (!target || !Array.isArray(target.path) || !target.path.length || target.path.length > 80 ||
            !target.path.every(i => Number.isInteger(i) && i >= 0 && i < 10000) || typeof target.originalText !== "string" || target.originalText.length > 5000) throw new Error("文字定位无效");
        return { op, nodeId, text, textTarget: { path: target.path, originalText: target.originalText } };
      }
      return { op, nodeId, text };
    }
    if (op === "set_attributes") {
      if (!input.attributes || typeof input.attributes !== "object") {
        throw new Error("字段属性格式无效");
      }
      const attributes: Record<string, string | null> = {};
      for (const [name, value] of Object.entries(
        input.attributes as Record<string, unknown>,
      )) {
        const normalizedName = name.trim().toLowerCase();
        if (!VISUAL_EDIT_ATTRIBUTES.has(normalizedName)) {
          throw new Error(`可视化编辑不允许修改属性 ${name}`);
        }
        const normalizedValue = value == null ? null : String(value);
        if (normalizedValue != null && normalizedValue.length > (normalizedName === "src" ? 2_000_000 : 5000)) {
          throw new Error(`属性 ${name} 内容过长`);
        }
        if(normalizedValue&&['src','href'].includes(normalizedName)&&(/^\s*(?:javascript|vbscript):/i.test(normalizedValue)||(normalizedName==='href'&&/^\s*data:/i.test(normalizedValue))))throw new Error('链接地址格式无效');
        attributes[normalizedName] = normalizedValue;
      }
      return { op, nodeId, attributes };
    }
    if(op==='set_style'){
      if(!input.style||typeof input.style!=='object'||Array.isArray(input.style))throw new Error('样式格式无效');
      const style:Record<string,string|null>={};const entries=Object.entries(input.style as Record<string,unknown>);
      if(entries.length>200)throw new Error('样式属性过多');
      for(const [name,value]of entries){if(!/^(?:--)?[a-zA-Z][a-zA-Z0-9-]{0,100}$/.test(name)||value!==null&&typeof value!=='string')throw new Error('样式属性无效');if(typeof value==='string'&&value.length>2000)throw new Error('样式内容过长');style[name]=value as string|null;}
      return {op,nodeId,style};
    }
    if(op==='set_outer_html'){
      const html=String(input.html||'').trim();if(!html||html.length>500000)throw new Error('元素结构为空或过大');
      if(/<(?:script|style|link|meta|iframe|object|embed|html|head|body)\b/i.test(html)||/javascript\s*:/i.test(html))throw new Error('请通过编辑源码修改脚本和文档结构');
      return {op,nodeId,html};
    }
    if (op === "remove_node") return { op, nodeId };
    if (
      op === "insert_before" ||
      op === "insert_after" ||
      op === "append_child"
    ) {
      const html = String(input.html || "").trim();
      if (!html || html.length > 20_000) {
        throw new Error("新增字段源码为空或过大");
      }
      if (
        /<(?:script|style|link|meta|iframe|object|embed|html|head|body)\b/i.test(
          html,
        ) ||
        /\son[a-z]+\s*=|javascript\s*:/i.test(html) ||
        /\bdata-scope(?:-id)?\s*=|\bclass\s*=\s*["'][^"']*\b(?:screen|modal|drawer)\b/i.test(
          html,
        )
      ) {
        throw new Error("新增字段包含不安全标签、事件脚本或受保护表面标记");
      }
      return { op, nodeId, html };
    }
    throw new Error(`不支持的可视化操作：${op || "空"}`);
  });
}

projectsRouter.get("/", (req, res) => {
  const activeTeamId = getActiveTeamId(req.user!.id);
  // Keep legacy unpaged consumers intact; bound the home-page read before loading document blobs/members.
  const paged = req.query.pageSize !== undefined;
  const pageSize = Math.min(100, Math.max(1, Math.floor(Number(req.query.pageSize) || 12)));
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const rows = getDb()
    .prepare(
      `SELECT p.id, p.name, p.description, p.updated_at as updatedAt, p.created_at as createdAt,
              p.created_by as createdById,
              COALESCE(p.project_kind, 'project') as projectKind,
              p.createdByName, p.role,
              (SELECT COUNT(*) FROM project_members m WHERE m.project_id = p.id) as memberCount,
              (SELECT COUNT(*) FROM versions v WHERE v.project_id = p.id) as versionCount,
              COALESCE(
                (SELECT CASE WHEN length(trim(d.content)) > 0 THEN 1 ELSE 0 END
                 FROM documents d
                 WHERE d.project_id = p.id AND d.type = 'prototype'),
                0
              ) as hasPrototype
       FROM (
       SELECT p.*, COALESCE(u.display_name, u.username, '未知') as createdByName,
              COALESCE(pm.role, 'editor') as role
       FROM projects p
       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
       LEFT JOIN teams t ON t.id=p.team_id
       LEFT JOIN team_members tm ON tm.team_id=p.team_id AND tm.user_id=?
       LEFT JOIN users u ON u.id = p.created_by
       WHERE p.team_id = ?
         AND (pm.user_id IS NOT NULL OR (t.kind='org' AND tm.user_id IS NOT NULL))
         AND COALESCE(p.description, '') != '__pm_team_kb_anchor__'
       ORDER BY p.updated_at DESC, p.id
       LIMIT ? OFFSET ?
       ) p
       ORDER BY p.updated_at DESC, p.id`,
    )
    .all(req.user!.id, req.user!.id, activeTeamId, paged ? pageSize : -1, paged ? (page - 1) * pageSize : 0) as Array<Record<string, unknown>>;

  res.json({
    projects: rows.map((row) => {
      const members = getDb()
        .prepare(
          `SELECT u.id, u.display_name as displayName
           FROM project_members pm
           JOIN users u ON u.id = pm.user_id
           WHERE pm.project_id = ?
           ORDER BY CASE pm.role WHEN 'owner' THEN 0 WHEN 'editor' THEN 1 ELSE 2 END, u.display_name
           LIMIT 6`,
        )
        .all(row.id) as Array<{ id: string; displayName: string }>;
      return {
        ...row,
        projectKind: row.projectKind === "mini" ? "mini" : "project",
        hasPrototype: Boolean(row.hasPrototype),
        members,
      };
    }),
  });
});

projectsRouter.post("/", (req, res) => {
  const name = String(req.body?.name || "").trim();
  const description = String(req.body?.description || "").trim();
  const projectKind =
    String(req.body?.projectKind || req.body?.kind || "project").trim() ===
    "mini"
      ? "mini"
      : "project";
  if (!name) return res.status(400).json({ error: "请填写项目名称" });
  if (projectKind === "project" && !description) {
    return res.status(400).json({ error: "项目需求请填写需求描述" });
  }

  const id = nanoid();
  const t = nowIso();
  const teamId = getActiveTeamId(req.user!.id);
  const db = getDb();
  let initialThread: ChatThreadRow | null = null;
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO projects (id, name, description, created_by, created_at, updated_at, project_kind, team_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, name, description, req.user!.id, t, t, projectKind, teamId);
    db.prepare(
      `INSERT INTO project_members (project_id, user_id, role, created_at)
       VALUES (?, ?, 'owner', ?)`,
    ).run(id, req.user!.id, t);
    if (projectKind === "mini" && req.body?.seedInitialScope !== false) seedMiniProjectScope(id, name, db);
    if (projectKind === "project") {
      initialThread = ensureProjectChatThread(
        { projectId: id, createdBy: req.user!.id },
        db,
      );
    }
  });
  tx();

  fs.mkdirSync(path.join(PROJECTS_DIR, id), { recursive: true });
  ensureProjectDocuments(id, req.user!.id, { projectKind });
  seedProjectFormsFromUser(id, req.user!.id);
  addActivity(id, req.user!.id, "创建项目", `${name}（${projectKind === "mini" ? "小需求" : "项目需求"}）`);
  res.status(201).json({ id, name, description, projectKind, initialThread });
});

projectsRouter.get(
  "/:projectId",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const project = getDb()
      .prepare(
        `SELECT id, name, description,
                COALESCE(project_kind, 'project') as projectKind,
                created_at as createdAt, updated_at as updatedAt
         FROM projects WHERE id = ?`,
      )
      .get(req.params.projectId) as
      | {
          id: string;
          name: string;
          description: string;
          projectKind: string;
          createdAt: string;
          updatedAt: string;
        }
      | undefined;
    if (!project) return res.status(404).json({ error: "项目不存在" });
    ensureProjectDocuments(req.params.projectId);
    // 项目元信息不需要读取、清洗或迁移完整原型，尤其避免大 HTML 阻塞其它文档请求。
    const prototypePresence = getDb()
      .prepare("SELECT length(trim(content)) > 0 AS present FROM documents WHERE project_id = ? AND type = 'prototype'")
      .get(req.params.projectId) as { present: number } | undefined;
    const hasPrototype = Boolean(prototypePresence?.present);
    const role = getMemberRole(req.params.projectId, req.user!.id);
    const projectKind = project.projectKind === "mini" ? "mini" : "project";
    res.json({
      project: { ...project, projectKind },
      role,
      hasPrototype,
      projectKind,
    });
  },
);

projectsRouter.patch(
  "/:projectId",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const name = String(req.body?.name || "").trim();
    if (!name) return res.status(400).json({ error: "请填写项目名称" });
    if (name.length > 120) {
      return res.status(400).json({ error: "项目名称过长（最多 120 字）" });
    }

    const t = nowIso();
    const result = getDb()
      .prepare(`UPDATE projects SET name = ?, updated_at = ? WHERE id = ?`)
      .run(name, t, req.params.projectId);
    if (result.changes === 0) {
      return res.status(404).json({ error: "项目不存在" });
    }

    addActivity(req.params.projectId, req.user!.id, "重命名项目", name);
    res.json({
      project: {
        id: req.params.projectId,
        name,
        updatedAt: t,
      },
    });
  },
);

/** 删除项目（仅所有者）：库表级联 + 磁盘目录 */
projectsRouter.delete(
  "/:projectId",
  requireProjectRole("owner"),
  (req, res) => {
    const projectId = req.params.projectId;
    const row = getDb()
      .prepare(`SELECT id, name FROM projects WHERE id = ?`)
      .get(projectId) as { id: string; name: string } | undefined;
    if (!row) return res.status(404).json({ error: "项目不存在" });

    getDb().prepare(`DELETE FROM projects WHERE id = ?`).run(projectId);

    const dir = path.join(PROJECTS_DIR, projectId);
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // 磁盘目录缺失不影响删除成功
    }

    res.json({ ok: true, id: projectId, name: row.name });
  },
);

projectsRouter.get(
  "/:projectId/documents/:type",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    if (!isDocType(req.params.type)) {
      return res.status(400).json({ error: "文档类型无效" });
    }
    ensureProjectDocuments(req.params.projectId);
    const doc = getDocument(req.params.projectId, req.params.type);
    res.json({ document: doc });
  },
);

/**
 * 原型画布可视化编辑：前端只提交稳定 nodeId 对应的确定性节点操作。
 * 服务端始终从数据库最新正式稿重放、校验影响范围并以 revision CAS 原子提交，
 * 不接收 iframe 运行时 outerHTML，避免选中框、脚本产物和弹窗状态污染正式稿。
 */
projectsRouter.post(
  "/:projectId/prototype-visual-edit",
  requireProjectRole("owner", "editor"),
  async (req, res) => {
   const runEdit=async()=>{
    try {
      const expectedRevision = Number(req.body?.revision);
      const scopeId = String(req.body?.scopeId || "").trim();
      if (!Number.isFinite(expectedRevision)) {
        return res.status(400).json({ error: "缺少原型 revision" });
      }
      if (!scopeId) {
        return res.status(400).json({ error: "缺少当前影响范围 scope_id" });
      }
      const operations = parseVisualPrototypeOperations(req.body?.operations);

      ensureProjectDocuments(req.params.projectId, req.user!.id);
      const current = getDocument(req.params.projectId, "prototype");
      if (!current) return res.status(404).json({ error: "原型文档不存在" });
      if (current.revision !== expectedRevision) {
        return res.status(409).json({
          error: "原型已被其它对话更新，请刷新后重新编辑",
          document: current,
        });
      }

      const cloudStore=getCloudBridge();
      const bindingRow = cloudStore?{bindingsJson:cloudStore.scopeBindingsJson}:getDb()
        .prepare(
          `SELECT bindings_json as bindingsJson
           FROM scope_bindings WHERE project_id = ?`,
        )
        .get(req.params.projectId) as { bindingsJson: string } | undefined;
      const binding = parseBindingsJson(
        bindingRow?.bindingsJson || "[]",
      ).bindings.find((item) => item.scopeId === scopeId);
      if (!binding) {
        return res.status(400).json({ error: "当前影响范围绑定不存在，请刷新后重试" });
      }

      const applied = applyPrototypeNodeOperations(current.content, operations, {
        // getDocument already supplies canonical IDs; address that exact version.
        normalizeBefore: false,
        allowedSurfaceIds: binding.surfaceId ? [binding.surfaceId] : [],
        allowedScopes: [binding.title],
      });
      if (!applied.ok) {
        if (isMissingPrototypeNode(applied.reason)) return res.json({ document: current, unchanged: true, message: PROTOTYPE_NO_CHANGE_MESSAGE });
        const staleNode = /节点 .+ 命中 \d+ 次，无法安全编辑/.test(applied.reason);
        return res.status(staleNode ? 409 : 400).json({
          error: staleNode
            ? "编辑节点已失效，或已被本次操作中的前一步移除。此次修改未保存，请退出编辑并重新选择节点后修改"
            : "本次修改尚未全部完成，原型保持不变，可继续处理。",
          ...(staleNode ? { code: "PROTOTYPE_EDIT_NODE_STALE" } : {}),
        });
      }
      if (!applied.changed) {
        return res.json({ document: current, unchanged: true, message: PROTOTYPE_NO_CHANGE_MESSAGE });
      }

      const repaired = {html:applied.html,remainingReasons:[] as string[]};
      let content = repaired.html;
      if (repaired.remainingReasons.length) {
        if (req.body?.repairDependencies !== true) return res.status(422).json({
          code: 'PROTOTYPE_DEPENDENCY_REPAIR_REQUIRED',
          error: '删除的控件仍被交互脚本引用，修改尚未保存。可以同步修改交互脚本后再保存。',
          dependencies: ["部分控件仍有关联交互，正在同步处理。"],
        });
        const abort = new AbortController();
        const onClose = () => { if (!res.writableEnded) abort.abort(); };
        res.on('close', onClose);
        try { content = await repairPrototypeDependenciesWithAgent(current.content, content, abort.signal); }
        finally { res.off('close', onClose); }
        if (abort.signal.aborted) return;
      }

      // Node edits already replay against canonical source. Do not reapply AI
      // baseline CSS at commit: that silently restyles untouched controls/pages.
      content = sealPrototypeSource(content);
      const validationAbort = new AbortController();
      const onValidationClose = () => { if (!res.writableEnded) validationAbort.abort(); };
      res.on('close', onValidationClose);
      try {
        await preparePrototypeForSave(content, {
          validationMode:"scope",
          surfaceIds: binding.surfaceId ? [binding.surfaceId] : undefined,
          scopes: [binding.title], preserveSource: true, signal: validationAbort.signal,
        });
      } finally { res.off('close', onValidationClose); }
      if (validationAbort.signal.aborted) return;
      const acceptedPrototypeDigest = prototypeContentDigest(content);

      let document = cloudStore?bridgeSaveDocument(req.params.projectId,"prototype",content,req.user!.id):commitLocalDocumentMutation({
        projectId: req.params.projectId,
        userId: req.user!.id,
        writes: [
          {
            type: "prototype",
            content,
            expectedRevision,
            acceptedPrototypeDigest,
          },
        ],
      }).documents[0]!;
      if(cloudStore){await flushCloudDocumentPuts(cloudStore);document=bridgeGetDocument(req.params.projectId,"prototype")!;}
      addActivity(
        req.params.projectId,
        req.user!.id,
        "可视化编辑原型",
        `${binding.title}（${operations.length} 项）`,
      );
      res.json({ document });
    } catch (err) {
      const message = err instanceof Error ? err.message : "可视化编辑保存失败";
      console.warn("[prototype-visual-edit]", {projectId:req.params.projectId, reason:message});
      const status = /版本|revision|已更新|过期/.test(message) ? 409 : 400;
      res.status(status).json({ error: status === 409 ? "原型已有更新，正在同步最新版本，请确认后继续修改。" : "本次修改尚未全部完成，原型保持不变，可继续处理。" });
    }
   };
   if(req.cloudDataBase&&req.cloudToken&&req.user){
    try{const store=await loadCloudBridgeStore(req.cloudDataBase,req.cloudToken,req.user,req.params.projectId);await runWithCloudBridge(store,runEdit);}
    catch(error){res.status(400).json({error:error instanceof Error?error.message:'读取团队原型失败'});}
   }else await runEdit();
  },
);

/**
 * 本机 AI 写回云端时的原子入口：多份文档和 scope_bindings 必须一次提交。
 * 任一 revision 过期时整批回滚，避免 PRD 已更新但原型/目录仍是旧版本。
 */
projectsRouter.post(
  "/:projectId/documents/mutation",
  requireProjectRole("owner", "editor"),
  async (req, res) => {
    try {
      if (req.body?.dryRun !== true) ensureProjectDocuments(req.params.projectId, req.user!.id);
      const rawWrites = Array.isArray(req.body?.writes) ? req.body.writes : [];
      if (!rawWrites.length && !req.body?.binding) {
        return res.status(400).json({ error: "缺少待提交文档" });
      }
      const writes: Array<{ type: DocType; content: string; expectedRevision: number; acceptedPrototypeDigest?:string }> = rawWrites.map((raw: Record<string, unknown>) => {
        const type = String(raw?.type || "");
        const revision = Number(raw?.revision);
        if (!isDocType(type) || !Number.isFinite(revision)) {
          throw new Error("文档类型或 revision 无效");
        }
        return {
          type: type as DocType,
          content: String(raw?.content ?? ""),
          expectedRevision: revision,
        };
      });
      const bindingBody = req.body?.binding;
      let binding = bindingBody
        ? {
            bindingsJson: serializeBindingsJson(
              bindingBody.bindings,
              bindingBody.navOrder,
            ),
            expectedRevision: Number(bindingBody.revision),
          }
        : null;
      if (binding && !Number.isFinite(binding.expectedRevision)) {
        return res.status(400).json({ error: "影响范围 revision 无效" });
      }
      const mutationReason = String(req.body?.reason || "").trim();
      const importReports: Array<{ type: string; characters: number; editable?: boolean; surfaces?: number; scopeRepairs?: number; surfaceIdsAdded?: number; interactionRepairs?: string[]; bindingSurfaceRepairs?: string[] }> = [];
      const completeImport=req.body?.importProtocol===2;
      if(mutationReason==='pm_design_plugin_import'&&!completeImport)throw new Error('插件回填协议已更新，请安装 PM Design 插件 0.4.6 或更新版本后重新预检');
      let importWarning:string|undefined;
      let importBrowserVerified=true;
      const receiptId=String(req.body?.previewId||'');
      if(completeImport){
        if(!['pm_design_plugin_import','message_channel','prototype_css_repair'].includes(mutationReason))throw new Error('完整文件回填协议用途无效');
        if(req.body?.dryRun!==true){
          const verified=pluginImportPreviews.read(receiptId,req.user!.id,req.params.projectId,req.body);
          writes.splice(0,writes.length,...verified.writes);binding=verified.binding;
          importWarning=verified.warning;importBrowserVerified=verified.browserVerified;
        }else{
          const session:GeneratedPreviewSession={};
          const abort=new AbortController();const onClose=()=>{if(!res.writableEnded)abort.abort();};res.on('close',onClose);
          try{
            for(const write of writes){
              const current=getDb().prepare('SELECT content, revision FROM documents WHERE project_id = ? AND type = ?').get(req.params.projectId,write.type) as {content:string;revision:number}|undefined;
              if(Number(current?.revision||0)!==write.expectedRevision)throw new Error('文档版本已变化，请读取最新版本后重新生成和预检');
              if(write.type==='prototype'){
                if(mutationReason==='prototype_css_repair'&&(binding||writes.length!==1||prototypeMarkupWithoutStyleBodies(current?.content||'')!==prototypeMarkupWithoutStyleBodies(write.content)))throw new Error('CSS 修复包含非样式改动');
                write.content=prepareCompleteFileImport(current?.content||'',write.content,req.body?.prototypeScope);
                const receipts=await preparePrototypeForSave(write.content,{preserveSource:true,generatedSession:session,validationMode:'scope',surfaceIds:req.body?.prototypeScope?.surfaceIds,scopes:req.body?.prototypeScope?.scopes,signal:abort.signal});
                importBrowserVerified=receipts.every(r=>r.browserVerified);
                write.acceptedPrototypeDigest=prototypeContentDigest(write.content);
              }
              importReports.push({type:write.type,characters:write.content.length});
            }
            if(binding){const current=getDb().prepare('SELECT revision FROM scope_bindings WHERE project_id=?').get(req.params.projectId) as {revision:number}|undefined;if(Number(current?.revision||0)!==binding.expectedRevision)throw new Error('影响范围版本已变化，请重新预检');}
            if(session.unavailable)importWarning=UNVERIFIED_PREVIEW_NOTICE;
            const receipt=pluginImportPreviews.issue(req.user!.id,req.params.projectId,req.body,{writes,binding,reports:importReports,warning:importWarning,browserVerified:importBrowserVerified});
            return res.json({ok:true,dryRun:true,importProtocol:2,...receipt,reports:importReports,warning:importWarning,browserVerified:importBrowserVerified});
          }finally{res.off('close',onClose);}
        }
      } else if (mutationReason === "prototype_css_repair") {
        if (binding || writes.some((write) => write.type !== "prototype")) {
          throw new Error("CSS 修复只允许更新原型文档，不能修改影响范围或其它文档");
        }
        for (const write of writes) {
          const current = getDb().prepare('SELECT content, revision FROM documents WHERE project_id = ? AND type = ?').get(req.params.projectId, write.type) as {content:string;revision:number}|undefined;
          if (!current || current.revision !== write.expectedRevision) throw new Error('文档版本已变化，请重新预览导入');
          if (prototypeMarkupWithoutStyleBodies(current.content) !== prototypeMarkupWithoutStyleBodies(write.content)) {
            throw new Error("CSS 修复被阻止：候选稿包含样式以外的内容变化");
          }
          importReports.push({type: write.type, characters: write.content.length});
        }
        if (req.body?.dryRun === true) return res.json({ok:true, dryRun:true, reports:importReports});
      } else if (mutationReason === "pm_design_plugin_import" || mutationReason === "message_channel") {
        const bindingRow = getDb().prepare(
          'SELECT bindings_json as bindingsJson, revision FROM scope_bindings WHERE project_id = ?',
        ).get(req.params.projectId) as {bindingsJson:string;revision:number}|undefined;
        let importBindingsDoc = parseBindingsJson(binding?.bindingsJson || bindingRow?.bindingsJson || '[]');
        let bindingSurfaceRepairs: string[] = [];
        for (const write of writes) {
          const current = getDb().prepare('SELECT content, revision FROM documents WHERE project_id = ? AND type = ?').get(req.params.projectId, write.type) as {content:string;revision:number}|undefined;
          if (!current || current.revision !== write.expectedRevision) throw new Error('文档版本已变化，请重新预览导入');
          if (write.type === 'prototype') {
            const prepared = prepareImportedPrototype(write.content, importBindingsDoc.bindings);
            write.content = prepared.content;
            assertNoCatastrophicPrototypeSurfaceLoss(current.content, write.content);
            write.content=sealPrototypeSource(write.content);
            await preparePrototypeForSave(write.content);
            write.acceptedPrototypeDigest=prototypeContentDigest(write.content);
            const repairedBindings = repairBindingsAgainstPrototype(
              write.content,
              importBindingsDoc.bindings,
              importBindingsDoc.navOrder,
            );
            if (repairedBindings.changed) {
              importBindingsDoc = {
                bindings: repairedBindings.bindings,
                navOrder: repairedBindings.navOrder,
              };
              bindingSurfaceRepairs = repairedBindings.repaired;
              const repairedJson = serializeBindingsJson(
                repairedBindings.bindings,
                repairedBindings.navOrder,
              );
              // 插件未带 binding 时也要落库：纠正不能只停在预检报告。
              if (binding) {
                binding.bindingsJson = repairedJson;
              } else {
                binding = {
                  bindingsJson: repairedJson,
                  expectedRevision: Number(bindingRow?.revision || 0),
                };
              }
            }
            importReports.push({
              type: write.type,
              characters: write.content.length,
              ...prepared.report,
              interactionRepairs: [],
              bindingSurfaceRepairs,
            });
          } else importReports.push({type: write.type, characters: write.content.length});
        }
        if (req.body?.dryRun === true) return res.json({ok:true, dryRun:true, reports:importReports});
      } else if (req.body?.dryRun === true) {
        return res.status(400).json({error:'仅插件或消息渠道回填支持预检'});
      }
      const deletedScopeId = String(req.body?.scopeId || "").trim();
      let allowPrototypeSurfaceDeletion = false;
      let allowedDeletedSurfaceIds: string[] = [];
      let prototypePreserved = false;
      if (mutationReason === "delete_scope") {
        if (!deletedScopeId || !bindingBody) {
          return res.status(400).json({ error: "删除影响范围缺少 scope_id 或绑定数据" });
        }
        const currentBindingRow = getDb()
          .prepare(
            `SELECT bindings_json as bindingsJson
             FROM scope_bindings WHERE project_id = ?`,
          )
          .get(req.params.projectId) as { bindingsJson: string } | undefined;
        const currentBindings = parseBindingsJson(
          currentBindingRow?.bindingsJson || "[]",
        ).bindings;
        const currentDeletedBinding = currentBindings.find(
          (item) => item.scopeId === deletedScopeId,
        );
        const nextBindings = parseBindingsJson(
          serializeBindingsJson(bindingBody.bindings, bindingBody.navOrder),
        ).bindings;
        const currentIds = new Set(currentBindings.map((item) => item.scopeId));
        const nextIds = new Set(nextBindings.map((item) => item.scopeId));
        const removedIds = [...currentIds].filter((id) => !nextIds.has(id));
        const deletedPersistedBinding = currentIds.has(deletedScopeId);
        const validPersistedDelete =
          deletedPersistedBinding &&
          removedIds.length === 1 &&
          removedIds[0] === deletedScopeId;
        // 首次固化前目录可能仍来自初始化解析：允许本次同时固化其它范围，
        // 但绝不能借删除一项之名移除任何其它已持久化 scope_id。
        const validBootstrapDelete =
          !deletedPersistedBinding && removedIds.length === 0;
        if (
          nextIds.has(deletedScopeId) ||
          (!validPersistedDelete && !validBootstrapDelete)
        ) {
          return res.status(400).json({
            error: "删除影响范围校验失败：本次只能删除指定的一个 scope_id",
          });
        }
        const scopeTitle = String(
          currentDeletedBinding?.prdTitle ||
            currentDeletedBinding?.title ||
            req.body?.scopeTitle ||
            "",
        ).trim();
        if (scopeTitle && req.body?.preservePrd !== true) {
          const prdRow = getDb()
            .prepare(
              `SELECT content, revision FROM documents
               WHERE project_id = ? AND type = 'prd'`,
            )
            .get(req.params.projectId) as
            | { content: string; revision: number }
            | undefined;
          if (prdRow && !writes.some((write) => write.type === "prd")) {
            const titles = [
              scopeTitle,
              currentDeletedBinding?.title || "",
            ];
            const withoutDirectory = removePrdImpactScopeModules(prdRow.content, titles);
            const nextPrd = removePrdScopeSection(withoutDirectory.content, deletedScopeId, titles);
            if (nextPrd.content !== prdRow.content) {
              writes.push({
                type: "prd",
                content: nextPrd.content,
                expectedRevision: prdRow.revision,
              });
            }
          }
        }
        const prototypeRow = getDb().prepare(
          "SELECT content FROM documents WHERE project_id = ? AND type = 'prototype'",
        ).get(req.params.projectId) as { content: string } | undefined;
        const surfaces = listPrototypeSurfacesDeep(prototypeRow?.content || "");
        const boundId = currentDeletedBinding?.surfaceId;
        if (boundId) {
          allowedDeletedSurfaceIds = collectOwnedPrototypeSurfaceIds(
            prototypeRow?.content || "",
            [boundId],
          );
        } else {
          // Bootstrap scope identity must be present in the source, never inferred
          // from a title or a caller-supplied list of page IDs.
          const bootstrapRootIds = surfaces.filter(surface => {
            const opening = surface.html.slice(0, surface.html.indexOf(">") + 1);
            const scopeId = opening.match(/\bdata-scope-id=["']([^"']+)["']/)?.[1];
            return scopeId === deletedScopeId || (surface.id && `${surface.kind}-${surface.id}` === deletedScopeId);
          }).map(surface => surface.id).filter((id): id is string => Boolean(id));
          allowedDeletedSurfaceIds = collectOwnedPrototypeSurfaceIds(
            prototypeRow?.content || "",
            bootstrapRootIds,
          );
        }
        // Server derives deletion from persisted identity, never client tag heuristics.
        if(boundId&&parsePrototypePages(prototypeRow?.content||'').pages.some(page=>page.id===boundId)){
          const ownedDeletion=deleteOwnedPrototypeCode(prototypeRow?.content||'',boundId,deletedScopeId);
          allowedDeletedSurfaceIds=[...new Set([...allowedDeletedSurfaceIds,...ownedDeletion.ownedIds])];
          const write=writes.find(write=>write.type==='prototype');
          if(write)write.content=!parsePrototypePages(ownedDeletion.content).pages.some(page=>page.kind==='screen')&&parsePrototypePages(prototypeRow?.content||'').pages.some(page=>page.id===boundId&&page.kind==='screen')?'':ownedDeletion.content;
        }
        if(boundId&&!parsePrototypePages(prototypeRow?.content||'').pages.some(page=>page.id===boundId)){
          const index=writes.findIndex(write=>write.type==='prototype');if(index>=0)writes.splice(index,1);
          allowedDeletedSurfaceIds=[];prototypePreserved=true;
        }
        if(!prototypeHtmlDocuments(prototypeRow?.content||'') && nextBindings.some(b=>b.surfaceId)){const index=writes.findIndex(write=>write.type==='prototype');if(index>=0)writes.splice(index,1);allowedDeletedSurfaceIds=[];prototypePreserved=true;}
        const blockingBindings = findBoundPrototypeSurfaceConflicts(
          allowedDeletedSurfaceIds,
          nextBindings,
          deletedScopeId,
        );
        const prototypeWriteIndex = writes.findIndex(write => write.type === "prototype");
        const unrelatedLoss = prototypeWriteIndex < 0 ? [] : findUnrelatedPrototypeSurfaceLoss(
          prototypeRow?.content || "",
          writes[prototypeWriteIndex].content,
          allowedDeletedSurfaceIds,
        );
        if (blockingBindings.length || unrelatedLoss.length) {
          // The page is shared or its removal would delete other prototype
          // surfaces. Keep the existing HTML, but still delete this scope/PRD.
          if (prototypeWriteIndex >= 0) writes.splice(prototypeWriteIndex, 1);
          allowedDeletedSurfaceIds = [];
          prototypePreserved = true;
        } else {
          allowPrototypeSurfaceDeletion = true;
          if (prototypeWriteIndex >= 0) {
            const abort = new AbortController();
            const onClose = () => { if (!res.writableEnded) abort.abort(); };
            res.on('close', onClose);
            try {
              const prepared = await preparePrototypeScopeDeletion(
                prototypeRow?.content || '', writes[prototypeWriteIndex].content, {explicitScopeDeletion:true,signal: abort.signal,boundSurfaceIds:nextBindings.map(item=>item.surfaceId||'').filter(Boolean)},
              );
              Object.assign(writes[prototypeWriteIndex], prepared);
            } finally { res.off('close', onClose); }
            if (abort.signal.aborted) return;
          }
        }
      }
      const committed = commitLocalDocumentMutation({
        projectId: req.params.projectId,
        userId: req.user!.id,
        writes,
        binding,
        allowPrototypeSurfaceDeletion,
        allowedDeletedSurfaceIds,
      });
      if(completeImport)pluginImportPreviews.consume(receiptId);
      addActivity(
        req.params.projectId,
        req.user!.id,
        mutationReason === "delete_scope" ? "删除影响范围" : "AI 原子回填",
        mutationReason === "delete_scope"
          ? deletedScopeId
          : committed.documents.map((doc) => doc.type).join("、"),
      );
      res.json({
        documents: committed.documents,
        bindingRevision: committed.bindingRevision,
        updatedAt: committed.updatedAt,
        prototypePreserved,
        ...(completeImport?{importProtocol:2,warning:importWarning,browserVerified:importBrowserVerified}:{}),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "原子回填失败";
      const status = /版本|revision|已更新|过期/.test(message) ? 409 : 400;
      res.status(status).json({ error: message });
    }
  },
);

projectsRouter.put(
  "/:projectId/documents/:type",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    try {
      if (!isDocType(req.params.type)) {
        return res.status(400).json({ error: "文档类型无效" });
      }
      let content = String(req.body?.content ?? "");
      const expectedRevision = Number(req.body?.revision);
      if (!Number.isFinite(expectedRevision)) {
        return res.status(400).json({ error: "缺少 revision" });
      }

      ensureProjectDocuments(req.params.projectId, req.user!.id);
      const current = getDocument(req.params.projectId, req.params.type);
      if (!current) return res.status(404).json({ error: "文档不存在" });
      if (current.revision !== expectedRevision) {
        return res.status(409).json({
          error: "他人已更新，请先刷新后再保存",
          document: {
            content: current.content,
            revision: current.revision,
          },
        });
      }

      // A delayed editor/hydration write must never turn a real PRD into a title.
      if (req.params.type === "prd" && wouldErasePrdBody(current.content, content) && req.body?.allowClearPrd !== true) {
        return res.status(400).json({error:"已阻止空白草稿覆盖 PRD 正文，请刷新页面核对；如需清空，请在编辑器中明确确认。"});
      }

      // 工作室组件编辑必须提交完整原型。曾有旧标签页/错误基线把单个
      // <section class="screen"> 当成整份文档保存，直接冲掉其它所有页面。
      if (req.params.type === "prototype") {
        const countScreens = (html: string) =>
          (String(html || "").match(
            /<section\b[^>]*\bclass=["'][^"']*\bscreen\b[^"']*["'][^>]*>/gi,
          ) || []).length;
        const beforeScreens = countScreens(current.content);
        const nextScreens = countScreens(content);
        const nextIsDocument = /<!doctype\s+html|<html\b|<head\b/i.test(content);
        if (beforeScreens >= 2 && nextScreens <= 1 && !nextIsDocument) {
          return res.status(400).json({
            error:
              "已阻止用单页片段覆盖完整原型，请刷新页面后重试。现有原型未被修改。",
          });
        }
      }

      // 手写 PRD 可能没有“影响范围”章节。首次保存时按 PRD 页面标题
      // 建立稳定 scope_id 并固化到 scope_bindings，后续所有入口只读绑定表。
      // 已有绑定时不重新扫描标题，避免改名/排序时重建 ID。
      let bindingWrite:
        | { bindingsJson: string; expectedRevision: number }
        | null = null;
      if (req.params.type === "prd") {
        const bindingRow = getDb()
          .prepare(
            `SELECT bindings_json as bindingsJson, revision
             FROM scope_bindings WHERE project_id = ?`,
          )
          .get(req.params.projectId) as
          | { bindingsJson: string; revision: number }
          | undefined;
        const parsed = parseBindingsJson(bindingRow?.bindingsJson || "[]");
        let nextBindings = parsed.bindings;
        let nextNavOrder = parsed.navOrder;
        if (!parsed.bindings.length) {
          const requirementsDoc = getDocument(
            req.params.projectId,
            "requirements",
          );
          const prototypeDoc = getDocument(req.params.projectId, "prototype");
          const synced = syncScopeBindingsFromPrototype(
            requirementsDoc?.content || "",
            content,
            prototypeDoc?.content || "",
            parsed,
          );
          if (synced.bindings.length) {
            content = stampPrdScopeIds(content, synced.bindings);
            nextBindings = synced.bindings;
            nextNavOrder = synced.navOrder;
          }
        } else {
          // 影响范围先建、PRD 后写时也把同一 scope_id 写回章节；
          // 绑定表已有数据时只补标记，不重新创建或改写 scope_id。
          content = stampPrdScopeIds(content, parsed.bindings);
        }
        if (nextBindings.length) {
          nextNavOrder = reorderNavOrderFromPrd(
            content,
            nextBindings,
            nextNavOrder,
          );
          const bindingsJson = serializeBindingsJson(nextBindings, nextNavOrder);
          if (bindingsJson !== (bindingRow?.bindingsJson || "")) {
            bindingWrite = {
              bindingsJson,
              expectedRevision: bindingRow?.revision || 0,
            };
          }
        }
      }
      const documentType=req.params.type;
      const document = getDb().transaction(()=>{const saved=commitLocalDocumentMutation({
        projectId: req.params.projectId,
        userId: req.user!.id,
        writes: [
          {
            type: documentType,
            content,
            expectedRevision,
          },
        ],
        binding: bindingWrite,
      }).documents[0]!;
       if(req.params.type==='requirements'&&req.body?.origin==='xiaop')getDb().prepare("INSERT OR REPLACE INTO document_origins(project_id,type,origin) VALUES(?,?,'xiaop')").run(req.params.projectId,'requirements');
       return getDocument(req.params.projectId,documentType)||saved;
      })();
      const label =
        req.params.type === "requirements"
          ? "需求分析"
          : req.params.type === "prd"
            ? "PRD"
            : "原型";
      addActivity(req.params.projectId, req.user!.id, "保存文档", label);
      res.json({ document });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "保存失败";
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code || "")
          : "";
      const status =
        code === "SQLITE_CORRUPT" || /数据库已损坏|malformed/i.test(msg)
          ? 503
          : 500;
      console.error("[documents] save failed", err);
      res.status(status).json({ error: msg });
    }
  },
);

projectsRouter.get(
  "/:projectId/members",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const members = getDb()
      .prepare(
        `SELECT u.id, u.username, u.display_name as displayName, pm.role, pm.created_at as joinedAt
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
         WHERE pm.project_id = ?
         ORDER BY pm.created_at ASC`,
      )
      .all(req.params.projectId);
    res.json({ members });
  },
);

projectsRouter.post(
  "/:projectId/members",
  requireProjectRole("owner"),
  (req, res) => {
    const username = normalizeChinaMobile(String(req.body?.username || ""));
    const role = String(req.body?.role || "editor") as Role;
    if (!["owner", "editor", "viewer"].includes(role)) {
      return res.status(400).json({ error: "角色无效" });
    }
    if (!isChinaMobile(username)) {
      return res.status(400).json({ error: "请输入正确的中国大陆手机号" });
    }
    const user = getDb()
      .prepare(`SELECT id, username, display_name as displayName FROM users WHERE username = ?`)
      .get(username) as { id: string; username: string; displayName: string } | undefined;
    if (!user) return res.status(404).json({ error: "找不到该用户，请对方先注册" });

    const exists = getMemberRole(req.params.projectId, user.id);
    if (exists) return res.status(409).json({ error: "该用户已在项目中" });

    const teamId = getProjectTeamId(req.params.projectId);
    if (!teamId) {
      return res.status(400).json({ error: "项目未绑定团队" });
    }
    try {
      assertSameTeamUser(teamId, user.id);
    } catch (e) {
      return res.status(400).json({
        error: e instanceof Error ? e.message : "对方不在当前团队",
      });
    }

    getDb()
      .prepare(
        `INSERT INTO project_members (project_id, user_id, role, created_at) VALUES (?, ?, ?, ?)`,
      )
      .run(req.params.projectId, user.id, role, nowIso());
    addActivity(req.params.projectId, req.user!.id, "邀请成员", `${user.displayName}（${role}）`);
    res.status(201).json({ member: { ...user, role } });
  },
);

projectsRouter.patch(
  "/:projectId/members/:userId",
  requireProjectRole("owner"),
  (req, res) => {
    const role = String(req.body?.role || "") as Role;
    if (!["owner", "editor", "viewer"].includes(role)) {
      return res.status(400).json({ error: "角色无效" });
    }
    const result = getDb()
      .prepare(`UPDATE project_members SET role = ? WHERE project_id = ? AND user_id = ?`)
      .run(role, req.params.projectId, req.params.userId);
    if (result.changes === 0) return res.status(404).json({ error: "成员不存在" });
    addActivity(req.params.projectId, req.user!.id, "修改角色", `${req.params.userId} → ${role}`);
    res.json({ ok: true });
  },
);

projectsRouter.delete(
  "/:projectId/members/:userId",
  requireProjectRole("owner"),
  (req, res) => {
    if (req.params.userId === req.user!.id) {
      return res.status(400).json({ error: "不能移除自己，请先转让所有者" });
    }
    getDb()
      .prepare(`DELETE FROM project_members WHERE project_id = ? AND user_id = ?`)
      .run(req.params.projectId, req.params.userId);
    addActivity(req.params.projectId, req.user!.id, "移除成员", req.params.userId);
    res.json({ ok: true });
  },
);

projectsRouter.get(
  "/:projectId/activities",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    res.json({ activities: listActivities(req.params.projectId) });
  },
);


projectsRouter.post('/:projectId/xiaop-prototype',requireProjectRole('owner','editor'),(req,res)=>{
 try {
  const projectId=req.params.projectId,html=req.body?.content,requestId=req.body?.requestId;
  if(typeof requestId!=='string'||requestId.length>100||!requestId)return res.status(400).json({error:'保存标识无效'});
  const invalid=validateXiaopDraft('prototype',html,'component');
  if(invalid)return res.status(400).json({error:invalid});
  const current=getDocument(projectId,'prototype');
  if(!current)return res.status(404).json({error:'需求不存在'});
  const row=getDb().prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(projectId) as {bindings_json:string;revision:number}|undefined;
  let parsed=parseBindingsJson(row?.bindings_json||'[]');
  if(!parsed.bindings.length)parsed=syncScopeBindingsFromPrototype(getDocument(projectId,'requirements')?.content||'',getDocument(projectId,'prd')?.content||'',current.content,parsed);
  const packages=buildLibraryScopePackages({html,requirements:'',prd:'',bindings:[],navOrder:[]});
  if(!packages.length)return res.status(400).json({error:'原型缺少可识别的页面，请先生成带有独立 screen 和 id 的原型'});
  const prefix='xiaop-'+createHash('sha256').update(projectId+requestId+html).digest('hex').slice(0,20);
  const existing=parsed.bindings.filter(b=>b.scopeId.startsWith(prefix+'-'));
  if(existing.length===packages.length)return res.json({scopes:existing.map(b=>({id:b.scopeId,title:b.title})),alreadySaved:true});
  let content=current.content;
  const scopes:{id:string;title:string}[]=[];
  for(const [i,item] of packages.entries()){
   const scopeId=prefix+'-'+i,surfaceId=scopeId+'-screen';
   let title=item.title||String(req.body.name||'新原型'),n=2;
   const original=title;while(parsed.bindings.some(b=>b.title===title))title=original+'（'+n+++'）';
   content=prepareLibraryInsertion({currentHtml:content,libraryHtml:item.html,sourceSurfaceId:item.surfaceId,sourceSurfaceIds:item.surfaceIds,targetSurfaceId:surfaceId,scopeId,title,kind:item.kind,prototypeMode:'ai'});
   parsed.bindings.push({scopeId,title,surfaceId,surfaceKind:item.kind,manual:true,source:'manual',platform:item.platform,prototypeMode:'ai',blocks:[]});
   parsed.navOrder.push(scopeId);scopes.push({id:scopeId,title});
  }
  const committed=commitLocalDocumentMutation({projectId,userId:req.user!.id,writes:[{type:'prototype',content,expectedRevision:current.revision}],binding:{bindingsJson:serializeBindingsJson(parsed.bindings,parsed.navOrder),expectedRevision:row?.revision||0}});
  res.json({scopes,revision:committed.documents[0].revision});
 }catch(error){res.status(400).json({error:error instanceof Error?error.message:'保存失败'});}
});

projectsRouter.post('/:projectId/xiaop-prd',requireProjectRole('owner','editor'),(req,res)=>{
 try{
  const projectId=req.params.projectId,draft=req.body?.content;
  const invalid=validateXiaopDraft('prd',draft);if(invalid)return res.status(400).json({error:invalid});
  const current=getDocument(projectId,'prd');if(!current)return res.status(404).json({error:'需求不存在'});
  if(current.revision!==req.body.revision)return res.status(409).json({error:'PRD 已更新，请重新选择后保存'});
  const titles=validatePrdImpactScopeStructure(draft).modules;
  let content=!validatePrdImpactScopeStructure(current.content).ok?current.content.trim().replace(/^#\s+[^\n]+$/,'')+'\n\n'+draft:mergePrdByScopeTitles(current.content,draft,titles);
  const row=getDb().prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(projectId) as {bindings_json:string;revision:number}|undefined;
  let parsed=parseBindingsJson(row?.bindings_json||'[]');
  if(!parsed.bindings.length)parsed=syncScopeBindingsFromPrototype(getDocument(projectId,'requirements')?.content||'',current.content,getDocument(projectId,'prototype')?.content||'',parsed);
  const added=syncScopeBindingsFromPrototype('',draft,'',{bindings:[],navOrder:[]});
  for(const binding of added.bindings){if(!parsed.bindings.some(b=>b.title===binding.title||b.prdTitle===binding.title)){parsed.bindings.push(binding);parsed.navOrder.push(binding.scopeId);}}
  content=stampPrdScopeIds(content,parsed.bindings);
  if(content===current.content)return res.json({scopes:titles.map(title=>({title})),alreadySaved:true});
  const committed=commitLocalDocumentMutation({projectId,userId:req.user!.id,writes:[{type:'prd',content,expectedRevision:current.revision}],binding:{bindingsJson:serializeBindingsJson(parsed.bindings,parsed.navOrder),expectedRevision:row?.revision||0}});
  res.json({scopes:titles.map(title=>({title})),revision:committed.documents[0].revision});
 }catch(e){res.status(400).json({error:e instanceof Error?e.message:'保存 PRD 失败'});}
});

// HARNESS_DOCUMENT_VERSIONS
registerDocumentVersionsRoute(projectsRouter,{requireProjectRole,getDb});

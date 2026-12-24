import {sharePublicationError} from '../../../share-server/src/sharePreflight.js';
import {registerShareAssets,readShareAsset,validateShareAssets} from '../../../share-server/src/shareAssets.js';
import {registerShareAccess,shareHasPassword,shareDownloadAllowed,shareFileDenied} from '../../../share-server/src/shareAccess.js';
import {publishKeyMatches,sendShareFile,sendShareJson,snapshotReferencesAttachment} from '../../../share-server/src/shareTransport.js';
import {requireShareOwner} from "../../../share-server/src/publishAuth.js";
import {stripPrdChangeLog} from "../../../share-server/src/prdChangeLog.js";
import { syncSharedPrototypeLibrary } from "../prototypeLibrary.js";
import { Router } from "express";
import { nanoid } from "nanoid";
import {
  normalizeShareAttachments,
  readAttachmentFile,
  rewriteAttachmentUrlsForShare,
  listProjectFileAttachments,
  type ShareAttachmentBlob,
} from "../attachments.js";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { addActivity } from "../activity.js";
import {
  PUBLIC_SHARE_BASE_URL,
  SHARE_PUBLISH_SECRET,
} from "../config.js";
import { getDb, nowIso } from "../db.js";
import {
  disableDocumentShareByProject,
  isLocalShareUrl,
  upsertDocumentShare,
} from "../documentLibrary.js";
import { ensureProjectDocuments, getDocument } from "../documents.js";
import { parseBindingsJson } from "../scopeBindings.js";

/** 仅当链接不是本机地址时，才写入文档库（对外可访问的分享链接） */
function registerPublicShareInLibrary(opts: {
  projectId: string;
  projectName: string;
  token: string;
  url: string;
  path: string;
  mode: "project" | "snapshot";
  createdBy: string;
  bumpCreatedAt?: boolean;
}) {
  if (isLocalShareUrl(opts.url)) return;
  upsertDocumentShare(opts);
}

type DocPayload = { content: string; revision: number };

type SnapshotPayload = {
  documents: {
    requirements: DocPayload;
    prd: DocPayload;
    prototype: DocPayload;
  };
  bindings: unknown[];
  navOrder?: string[];
  scopes: unknown[];
  /** 文档内图片等附件（远程分享不依赖本机项目文件） */
  attachments?: Record<string, ShareAttachmentBlob>;
  /** 需求附件清单（分享页下载入口） */
  projectFiles?: Array<{
    id: string;
    filename: string;
    mime: string;
    size: number;
  }>;
};

function emptyDoc(): DocPayload {
  return { content: "", revision: 1 };
}

function normalizeProjectFiles(
  raw: unknown,
): NonNullable<SnapshotPayload["projectFiles"]> {
  if (!Array.isArray(raw)) return [];
  const out: NonNullable<SnapshotPayload["projectFiles"]> = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const id = String(o.id || "").trim();
    if (!id || seen.has(id) || id === "__pm_project_files__") continue;
    seen.add(id);
    out.push({
      id,
      filename: String(o.filename || id).slice(0, 200),
      mime: String(o.mime || "application/octet-stream").slice(0, 120),
      size: Math.max(0, Number(o.size) || 0),
    });
  }
  return out;
}

const PM_PROJECT_FILES_META_ID = "__pm_project_files__";

function isLikelyMediaAttachment(blob: {
  filename?: string;
  mime?: string;
}): boolean {
  if (/^image\//i.test(String(blob.mime || ""))) return true;
  return /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(
    String(blob.filename || ""),
  );
}

function deriveProjectFiles(
  payload: SnapshotPayload,
): NonNullable<SnapshotPayload["projectFiles"]> {
  const listed = normalizeProjectFiles(payload.projectFiles);
  if (listed.length) return listed;

  const meta = payload.attachments?.[PM_PROJECT_FILES_META_ID];
  if (meta?.contentBase64) {
    try {
      const json = Buffer.from(meta.contentBase64, "base64").toString("utf8");
      const fromMeta = normalizeProjectFiles(JSON.parse(json) as unknown);
      if (fromMeta.length) return fromMeta;
    } catch {
      /* ignore */
    }
  }

  const out: NonNullable<SnapshotPayload["projectFiles"]> = [];
  for (const [id, blob] of Object.entries(payload.attachments || {})) {
    if (!id || id === PM_PROJECT_FILES_META_ID) continue;
    if (!blob?.contentBase64) continue;
    if (blob.kind === "media") continue;
    if (blob.kind !== "file" && isLikelyMediaAttachment(blob)) continue;
    out.push({
      id,
      filename: String(blob.filename || id).slice(0, 200),
      mime: String(blob.mime || "application/octet-stream").slice(0, 120),
      size: Math.max(0, Math.floor((blob.contentBase64.length * 3) / 4)),
    });
  }
  return out;
}

function normalizeDoc(raw: unknown): DocPayload {
  if (!raw || typeof raw !== "object") return emptyDoc();
  const o = raw as Record<string, unknown>;
  return {
    content: String(o.content ?? ""),
    revision: Number(o.revision) > 0 ? Number(o.revision) : 1,
  };
}

function readPublishKey(req: { header: (name: string) => string | undefined; body?: unknown }) {
  const fromHeader =
    req.header("x-share-publish-key") ||
    req.header("X-Share-Publish-Key") ||
    "";
  if (fromHeader.trim()) return fromHeader.trim();
  const body = req.body as { publishKey?: string } | undefined;
  return String(body?.publishKey || "").trim();
}

function assertPublishKey(req: {
  header: (name: string) => string | undefined;
  body?: unknown;
}): string | null {
  if (!SHARE_PUBLISH_SECRET) {
    return "服务器未配置 SHARE_PUBLISH_SECRET，无法接收远程分享。请在服务器环境变量中设置后再试。";
  }
  const key = readPublishKey(req);
  if (!publishKeyMatches(key, SHARE_PUBLISH_SECRET)) {
    return "发布密钥不正确";
  }
  return null;
}

function publicBaseFromRequest(req: {
  protocol: string;
  get: (name: string) => string | undefined;
}): string {
  if (PUBLIC_SHARE_BASE_URL) return PUBLIC_SHARE_BASE_URL;
  const host = req.get("x-forwarded-host") || req.get("host") || "localhost";
  const proto =
    req.get("x-forwarded-proto") ||
    (String(host).includes("localhost") ? "http" : "https");
  return `${proto}://${host}`.replace(/\/$/, "");
}

function snapshotResponse(token: string, createdAt: string, baseUrl: string) {
  return {
    share: {
      token,
      createdAt,
      path: `/share/${token}`,
      url: `${baseUrl}/share/${token}`,
      mode: "snapshot" as const,
    },
  };
}

function mintUniqueSnapshotToken(): string {
  const db = getDb();
  for (let i = 0; i < 12; i += 1) {
    const token = nanoid(22);
    const hit = db
      .prepare(`SELECT 1 as ok FROM share_snapshots WHERE token = ?`)
      .get(token) as { ok: number } | undefined;
    if (!hit) return token;
  }
  throw new Error("无法生成唯一分享链接，请重试");
}

function rewriteDocPayload(doc: DocPayload, token: string): DocPayload {
  return {
    content: rewriteAttachmentUrlsForShare(doc.content, token),
    revision: doc.revision,
  };
}

function rewriteScopesForShare(scopes: unknown[], token: string): unknown[] {
  return scopes.map((item) => {
    if (!item || typeof item !== "object") return item;
    const o = item as Record<string, unknown>;
    const next = { ...o };
    if (typeof o.prdMarkdown === "string") {
      next.prdMarkdown = rewriteAttachmentUrlsForShare(
        stripPrdChangeLog(o.prdMarkdown),
        token,
      );
    }
    return next;
  });
}

function parseSnapshotPayload(raw: string): SnapshotPayload {
  const empty: SnapshotPayload = {
    documents: {
      requirements: emptyDoc(),
      prd: emptyDoc(),
      prototype: emptyDoc(),
    },
    bindings: [],
    scopes: [],
    attachments: {},
    projectFiles: [],
  };
  try {
    const parsed = JSON.parse(raw || "{}") as Partial<SnapshotPayload>;
    return {
      documents: {
        requirements: normalizeDoc(parsed.documents?.requirements),
        prd: normalizeDoc(parsed.documents?.prd),
        prototype: normalizeDoc(parsed.documents?.prototype),
      },
      bindings: Array.isArray(parsed.bindings) ? parsed.bindings : [],
      navOrder: Array.isArray(parsed.navOrder)
        ? parsed.navOrder.map((x) => String(x || "").trim()).filter(Boolean)
        : [],
      scopes: Array.isArray(parsed.scopes) ? parsed.scopes : [],
      attachments: normalizeShareAttachments(parsed.attachments),
      projectFiles: normalizeProjectFiles(parsed.projectFiles),
    };
  } catch {
    return empty;
  }
}

/** 公开分享：/api/share/:token ；远程发布：POST /api/share/publish */
export const sharePublicRouter = Router();
registerShareAssets(sharePublicRouter,getDb,assertPublishKey);
registerShareAccess(sharePublicRouter,getDb,assertPublishKey);

/** 远程/桌面端：上传只读快照到本服务器（按账号归属隔离） */
sharePublicRouter.post("/publish", requireShareOwner, (req, res) => {
  const authErr = assertPublishKey(req);
  if (authErr) return res.status(401).json({ error: authErr });

  const body = (req.body || {}) as {
    token?: string;
    prototypeOnly?: boolean;
    ownerUserId?: string;
    projectId?: string;
    projectName?: string;
    projectDescription?: string;
    documents?: {
      requirements?: unknown;
      prd?: unknown;
      prototype?: unknown;
    };
    bindings?: unknown;
    navOrder?: unknown;
    scopes?: unknown;
    attachments?: unknown;
    projectFiles?: unknown;
  };

  const ownerUserId = String(res.locals.shareOwner);
  if (!ownerUserId) {
    return res.status(400).json({
      error: "缺少账号标识 ownerUserId，无法按账号隔离分享链接",
    });
  }

  const projectName = String(body.projectName || "").trim() || "未命名项目";
  const projectDescription = String(body.projectDescription || "").trim();
  const projectId = String(body.projectId || "").trim();
  const payload: SnapshotPayload = {
    documents: {
      requirements: normalizeDoc(body.documents?.requirements),
      prd: normalizeDoc(body.documents?.prd),
      prototype: normalizeDoc(body.documents?.prototype),
    },
    bindings: Array.isArray(body.bindings) ? body.bindings : [],
    navOrder: Array.isArray(body.navOrder)
      ? body.navOrder.map((x: unknown) => String(x || "").trim()).filter(Boolean)
      : [],
    scopes: Array.isArray(body.scopes) ? body.scopes : [],
    attachments: normalizeShareAttachments(body.attachments),
    projectFiles: normalizeProjectFiles(body.projectFiles),
  };

  const assetError=validateShareAssets(getDb(),ownerUserId,payload.attachments||{});
  if(assetError)return res.status(400).json({error:assetError});
  const db = getDb();
  const t = nowIso();
  let token = String(body.token || "").trim();

  // 同账号 + 同项目：永远复用最早那条链接
  if (ownerUserId && projectId) {
    const canonical = db
      .prepare(
        `SELECT token FROM share_snapshots
         WHERE owner_user_id = ? AND source_project_id = ?
           AND enabled = 1
         ORDER BY created_at ASC
         LIMIT 1`,
      )
      .get(ownerUserId, projectId) as { token: string } | undefined;
    if (canonical?.token) {
      token = canonical.token;
    }
  }

  if (token) {
    const row = db
      .prepare(
        `SELECT token, owner_user_id as ownerUserId,
                source_project_id as sourceProjectId, payload_json as payloadJson
         FROM share_snapshots WHERE token = ?`,
      )
      .get(token) as
      | {
          token: string;
          ownerUserId: string;
          sourceProjectId: string;
          payloadJson: string;
        }
      | undefined;
    if (row) {
      const ownerOk = row.ownerUserId === ownerUserId;
      const projectOk =
        !row.sourceProjectId ||
        !projectId ||
        row.sourceProjectId === projectId;
      if (ownerOk && projectOk) {
        // Channel-generated previews update the canonical link without wiping
        // PRD, requirement text or attachments previously shared from the editor.
        if (body.prototypeOnly === true) {
          const previous = JSON.parse(row.payloadJson);
          payload.documents.requirements = normalizeDoc(previous.documents?.requirements);
          payload.documents.prd = normalizeDoc(previous.documents?.prd);
          payload.attachments = {...normalizeShareAttachments(previous.attachments),...payload.attachments};
          payload.projectFiles = normalizeProjectFiles(previous.projectFiles);
        }
        payload.documents.prd.content = stripPrdChangeLog(payload.documents.prd.content);
        const preflightError=sharePublicationError(payload,key=>readShareAsset(getDb(),ownerUserId,key)?.bytes);
        if(preflightError)return res.status(400).json({error:preflightError});
        const payloadJson=JSON.stringify(payload);

        const updated = db.prepare(
          `UPDATE share_snapshots
           SET project_name = ?, project_description = ?,
               baseline_payload_json = CASE
                 WHEN TRIM(baseline_payload_json) = '' THEN
                   CASE WHEN TRIM(previous_payload_json) <> ''
                     THEN previous_payload_json ELSE payload_json END
                 ELSE baseline_payload_json END,
               baseline_created_at = CASE
                 WHEN TRIM(baseline_created_at) = '' THEN
                   CASE WHEN TRIM(previous_updated_at) <> ''
                     THEN previous_updated_at ELSE created_at END
                 ELSE baseline_created_at END,
               previous_payload_json = payload_json,
               previous_updated_at = updated_at,
               payload_json = ?,
               updated_at = ?, enabled = 1,
               owner_user_id = ?, source_project_id = ?
           WHERE token = ? AND payload_json = ?`,
        ).run(
          projectName,
          projectDescription,
          payloadJson,
          t,
          ownerUserId,
          projectId || row.sourceProjectId || "",
          token,
          row.payloadJson,
        );
        if (!updated.changes) return res.status(409).json({error:"分享已被另一请求更新，请重新上传以汇总最新修改"});
        const created = db
          .prepare(
            `SELECT created_at as createdAt FROM share_snapshots WHERE token = ?`,
          )
          .get(token) as { createdAt: string };
        return res.json(
          snapshotResponse(token, created.createdAt, publicBaseFromRequest(req)),
        );
      }
      token = "";
    }
  }

  try {
    token = mintUniqueSnapshotToken();
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "生成链接失败",
    });
  }

  payload.documents.prd.content = stripPrdChangeLog(payload.documents.prd.content);
        const preflightError=sharePublicationError(payload,key=>readShareAsset(getDb(),ownerUserId,key)?.bytes);
        if(preflightError)return res.status(400).json({error:preflightError});
        const payloadJson=JSON.stringify(payload);
  db.prepare(
    `INSERT INTO share_snapshots
      (token, project_name, project_description, payload_json, created_at, updated_at, enabled,
       owner_user_id, source_project_id, baseline_payload_json, baseline_created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
  ).run(
    token,
    projectName,
    projectDescription,
    payloadJson,
    t,
    t,
    ownerUserId,
    projectId,
    payloadJson,
    t,
  );

  res.status(201).json(snapshotResponse(token, t, publicBaseFromRequest(req)));
});

/** 用发布密钥关闭远程快照分享 */
sharePublicRouter.delete("/:token", requireShareOwner, (req, res) => {
  const authErr = assertPublishKey(req);
  if (authErr) return res.status(401).json({ error: authErr });

  const token = String(req.params.token || "").trim();
  if (!token) return res.status(400).json({ error: "无效链接" });

  const result = getDb()
    .prepare(`UPDATE share_snapshots SET enabled = 0, updated_at = ? WHERE token = ? AND enabled = 1 AND owner_user_id = ?`)
    .run(nowIso(), token, res.locals.shareOwner);

  if (result.changes === 0) {
    return res.status(404).json({ error: "分享不存在或已关闭" });
  }
  res.json({ ok: true });
});

/** 分享页图片 / 需求附件下载：快照内嵌附件，或本机项目附件 */
function sendLocalShareFile(
  res: import("express").Response,
  file: { filename: string; mime: string; bytes: Buffer },
  asDownload: boolean,
  token: string,
) {
  if(shareFileDenied(getDb(),token,file,asDownload))return res.status(403).json({error:"分享者已关闭附件下载"});
  return sendShareFile(res,file,asDownload);
}

function handleShareAttachmentGet(
  req: import("express").Request,
  res: import("express").Response,
) {
  const token = String(req.params.token || "").trim();
  const attachmentId = String(req.params.attachmentId || "").trim();
  if (!token || !attachmentId) {
    return res.status(400).json({ error: "无效链接" });
  }
  const asDownload = String(req.query.download || "") === "1";

  const db = getDb();
  const snap = db
    .prepare(
      `SELECT payload_json as payloadJson, enabled,
              source_project_id as sourceProjectId, owner_user_id as ownerUserId
       FROM share_snapshots WHERE token = ?`,
    )
    .get(token) as
    | {
        payloadJson: string;
        enabled: number;
        sourceProjectId: string;
        ownerUserId: string;
      }
    | undefined;

  if (snap) {
    if (!snap.enabled) return res.status(404).json({error:"分享不存在或已关闭"});
    const payload = parseSnapshotPayload(snap.payloadJson);
    const blob = payload.attachments?.[attachmentId];
    if(blob?.assetKey){const asset=readShareAsset(db,snap.ownerUserId,blob.assetKey);if(asset)return sendLocalShareFile(res,asset,asDownload,token);return res.status(404).json({error:"附件资源不存在"});}
    if (blob?.contentBase64) {
      try {
        const bytes = Buffer.from(blob.contentBase64, "base64");
        return sendLocalShareFile(
          res,
          {
            filename: blob.filename || attachmentId,
            mime: blob.mime || "application/octet-stream",
            bytes,
          },
          asDownload, token,
        );
      } catch {
        /* fall through */
      }
    }
    if (snap.sourceProjectId && snapshotReferencesAttachment({...payload,projectFiles:deriveProjectFiles(payload)},snap.sourceProjectId,token,attachmentId)) {
      const file = readAttachmentFile(snap.sourceProjectId, attachmentId);
      if (file) {
        return sendLocalShareFile(res, file, asDownload,token);
      }
    }
    return res.status(404).json({error:"附件不在此分享快照中"});
  }

  const live = db
    .prepare(
      `SELECT project_id as projectId, enabled FROM project_shares WHERE token = ?`,
    )
    .get(token) as { projectId: string; enabled: number } | undefined;
  if (live?.enabled) {
    const file = readAttachmentFile(live.projectId, attachmentId);
    if (file) {
      return sendLocalShareFile(res, file, asDownload,token);
    }
  }

  return res.status(404).json({ error: "附件不存在" });
}

sharePublicRouter.get(
  "/:token/attachments/:attachmentId",
  handleShareAttachmentGet,
);
sharePublicRouter.get(
  "/:token/attachments/:attachmentId/file",
  handleShareAttachmentGet,
);

sharePublicRouter.get("/:token", (req, res) => {
  const token = String(req.params.token || "").trim();
  if (!token) return res.status(400).json({ error: "无效链接" });

  const db = getDb();

  // 1) 远程上传的快照（不依赖本机项目）
  const snap = db
    .prepare(
      `SELECT token, project_name as projectName, project_description as projectDescription,
              payload_json as payloadJson,
              created_at as createdAt, enabled
       FROM share_snapshots WHERE token = ?`,
    )
    .get(token) as
    | {
        token: string;
        projectName: string;
        projectDescription: string;
        payloadJson: string;
        createdAt: string;
        enabled: number;
      }
    | undefined;

  if (snap) {
    if (!snap.enabled) {
      return res.status(404).json({ error: "分享不存在或已关闭" });
    }
    const payload = parseSnapshotPayload(snap.payloadJson);
    return sendShareJson(req,res,{
      share: { token: snap.token, createdAt: snap.createdAt, mode: "snapshot", passwordProtected:shareHasPassword(getDb(),snap.token),allowDownloads:shareDownloadAllowed(getDb(),snap.token) },
      project: {
        id: `snap-${snap.token}`,
        name: snap.projectName,
        description: snap.projectDescription,
      },
      documents: {
        requirements: rewriteDocPayload(payload.documents.requirements, token),
        prd: rewriteDocPayload(
          {
            ...payload.documents.prd,
            content: stripPrdChangeLog(payload.documents.prd.content),
          },
          token,
        ),
        prototype: rewriteDocPayload(payload.documents.prototype, token),
      },
      bindings: payload.bindings,
      navOrder: payload.navOrder || [],
      scopes: rewriteScopesForShare(payload.scopes, token),
      projectFiles: shareDownloadAllowed(getDb(),snap.token)?deriveProjectFiles(payload):[],
    });
  }

  // 2) 本机项目分享（原逻辑）
  const share = db
    .prepare(
      `SELECT s.token, s.project_id as projectId, s.created_at as createdAt, s.enabled,
              p.name as projectName, p.description as projectDescription
       FROM project_shares s
       JOIN projects p ON p.id = s.project_id
       WHERE s.token = ?`,
    )
    .get(token) as
    | {
        token: string;
        projectId: string;
        createdAt: string;
        enabled: number;
        projectName: string;
        projectDescription: string;
      }
    | undefined;

  if (!share || !share.enabled) {
    return res.status(404).json({ error: "分享不存在或已关闭" });
  }

  ensureProjectDocuments(share.projectId);
  const requirements = getDocument(share.projectId, "requirements");
  const prd = getDocument(share.projectId, "prd");
  const prototype = getDocument(share.projectId, "prototype");

  const bindingRow = db
    .prepare(
      `SELECT bindings_json as bindingsJson FROM scope_bindings WHERE project_id = ?`,
    )
    .get(share.projectId) as { bindingsJson?: string } | undefined;
  let bindings: unknown[] = [];
  let navOrder: string[] = [];
  try {
    const parsed = parseBindingsJson(bindingRow?.bindingsJson || "[]");
    bindings = parsed.bindings;
    navOrder = parsed.navOrder;
  } catch {
    bindings = [];
    navOrder = [];
  }

  sendShareJson(req,res,{
    share: {
      token: share.token,
      createdAt: share.createdAt,
      mode: "project",
    },
    project: {
      id: share.projectId,
      name: share.projectName,
      description: share.projectDescription,
    },
    documents: {
      requirements: requirements
        ? {
            content: rewriteAttachmentUrlsForShare(
              requirements.content,
              token,
            ),
            revision: requirements.revision,
          }
        : emptyDoc(),
      prd: prd
        ? {
            content: rewriteAttachmentUrlsForShare(
              stripPrdChangeLog(prd.content),
              token,
            ),
            revision: prd.revision,
          }
        : emptyDoc(),
      prototype: prototype
        ? {
            content: rewriteAttachmentUrlsForShare(prototype.content, token),
            revision: prototype.revision,
          }
        : emptyDoc(),
    },
    bindings,
    navOrder,
    projectFiles: listProjectFileAttachments(share.projectId).map((a) => ({
      id: a.id,
      filename: a.filename,
      mime: a.mime,
      size: a.size,
    })),
  });
});

/** 项目内分享管理：挂在 /api/projects/:projectId/share */
export const shareProjectRouter = Router({ mergeParams: true });
shareProjectRouter.use(authMiddleware);



shareProjectRouter.get(
  "/",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const projectId = req.params.projectId;
    const db = getDb();
    const row = db
      .prepare(
        `SELECT token, created_at as createdAt, created_by as createdBy, enabled
         FROM project_shares WHERE project_id = ?`,
      )
      .get(projectId) as
      | {
          token: string;
          createdAt: string;
          createdBy: string;
          enabled: number;
        }
      | undefined;

    if (!row || !row.enabled) {
      return res.json({ share: null });
    }
    const projectRow = db
      .prepare(`SELECT name FROM projects WHERE id = ?`)
      .get(projectId) as { name: string } | undefined;
    const path = `/share/${row.token}`;
    const base = publicBaseFromRequest(req);
    const url = `${base}${path}`;
    registerPublicShareInLibrary({
      projectId,
      projectName: projectRow?.name || "未命名项目",
      token: row.token,
      url,
      path,
      mode: "project",
      createdBy: row.createdBy || req.user!.id,
    });
    res.json({
      share: {
        token: row.token,
        createdAt: row.createdAt,
        path,
        url,
        mode: "project",
      },
    });
  },
);

shareProjectRouter.post(
  "/",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const projectId = req.params.projectId;
    const db = getDb();
    const existing = db
      .prepare(
        `SELECT token, created_at as createdAt, enabled
         FROM project_shares WHERE project_id = ?`,
      )
      .get(projectId) as
      | { token: string; createdAt: string; enabled: number }
      | undefined;

    const projectRow = db
      .prepare(`SELECT name FROM projects WHERE id = ?`)
      .get(projectId) as { name: string } | undefined;
    const projectName = projectRow?.name || "未命名项目";
    const base = publicBaseFromRequest(req);

    syncSharedPrototypeLibrary(req.user!.id, projectId);
    if (existing) {
      let createdAt = existing.createdAt;
      if (!existing.enabled) {
        createdAt = nowIso();
        db.prepare(
          `UPDATE project_shares SET enabled = 1, created_by = ?, created_at = ? WHERE project_id = ?`,
        ).run(req.user!.id, createdAt, projectId);
      }
      const token = existing.token;
      const path = `/share/${token}`;
      registerPublicShareInLibrary({
        projectId,
        projectName,
        token,
        url: `${base}${path}`,
        path,
        mode: "project",
        createdBy: req.user!.id,
        bumpCreatedAt: !existing.enabled,
      });
      addActivity(projectId, req.user!.id, "开启分享", token.slice(0, 8));
      return res.json({
        share: {
          token,
          createdAt,
          path,
          url: `${base}${path}`,
          mode: "project",
        },
      });
    }

    const t = nowIso();
    const token = nanoid(22);
    // 主键保证唯一；若极端碰撞则重试
    let inserted = false;
    let finalToken = token;
    for (let i = 0; i < 8 && !inserted; i += 1) {
      finalToken = i === 0 ? token : nanoid(22);
      try {
        db.prepare(
          `INSERT INTO project_shares (token, project_id, created_by, created_at, enabled)
           VALUES (?, ?, ?, ?, 1)`,
        ).run(finalToken, projectId, req.user!.id, t);
        inserted = true;
      } catch {
        inserted = false;
      }
    }
    if (!inserted) {
      return res.status(500).json({ error: "无法生成唯一分享链接，请重试" });
    }
    const path = `/share/${finalToken}`;
    registerPublicShareInLibrary({
      projectId,
      projectName,
      token: finalToken,
      url: `${base}${path}`,
      path,
      mode: "project",
      createdBy: req.user!.id,
    });
    addActivity(projectId, req.user!.id, "创建分享", finalToken.slice(0, 8));
    res.status(201).json({
      share: {
        token: finalToken,
        createdAt: t,
        path,
        url: `${base}${path}`,
        mode: "project",
      },
    });
  },
);

shareProjectRouter.delete(
  "/",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const result = getDb()
      .prepare(
        `UPDATE project_shares SET enabled = 0 WHERE project_id = ? AND enabled = 1`,
      )
      .run(req.params.projectId);
    if (result.changes > 0) {
      disableDocumentShareByProject(req.params.projectId, "project");
      addActivity(req.params.projectId, req.user!.id, "关闭分享", "");
    }
    res.json({ ok: true });
  },
);

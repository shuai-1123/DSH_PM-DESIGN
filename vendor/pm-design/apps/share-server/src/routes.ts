import {sharePublicationError} from './sharePreflight.js';
import {registerShareAssets,readShareAsset,validateShareAssets} from './shareAssets.js';
import {registerShareAccess,shareHasPassword,shareDownloadAllowed,shareFileDenied} from './shareAccess.js';
import {publishKeyMatches,sendShareFile,sendShareJson} from './shareTransport.js';
import {requireShareOwner} from "./publishAuth.js";
import { shareSnapshotHasContent } from "./publishContent.js";
import {stripPrdChangeLog} from "./prdChangeLog.js";
import { Router } from "express";
import { nanoid } from "nanoid";
import {
  PUBLIC_SHARE_BASE_URL,
  SHARE_PUBLISH_SECRET,
} from "./config.js";
import { getDb, nowIso } from "./db.js";
import {
  DESKTOP_DOWNLOAD_METRIC,
  incrementSiteMetric,
  readSiteMetric,
} from "./siteMetrics.js";

type DocPayload = { content: string; revision: number };

type SnapshotPayload = {
  projectId?: string;
  documents: {
    requirements: DocPayload;
    prd: DocPayload;
    prototype: DocPayload;
  };
  bindings: unknown[];
  navOrder?: string[];
  scopes: Array<{
    id: string;
    title: string;
    prdMarkdown: string;
    screenId?: string;
    overlayId?: string;
    surfaceKind?: string;
    parentScreenId?: string;
    prototypeHtml?: string;
    platform?: "web" | "mobile" | null;
    linkStatus?: string;
    bindingMode?: "auto" | "manual";
    isManualScope?: boolean;
  }>;
  attachments?: Record<
    string,
    {
      filename: string;
      mime: string;
      contentBase64: string;
      assetKey?: string;
      kind?: "media" | "file";
    }
  >;
  /** 需求附件（分享页下载入口） */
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

function normalizeDoc(raw: unknown): DocPayload {
  if (!raw || typeof raw !== "object") return emptyDoc();
  const o = raw as Record<string, unknown>;
  return {
    content: String(o.content ?? ""),
    revision: Number(o.revision) > 0 ? Number(o.revision) : 1,
  };
}

function normalizeShareAttachments(
  raw: unknown,
): NonNullable<SnapshotPayload["attachments"]> {
  if (!raw || typeof raw !== "object") return {};
  const out: NonNullable<SnapshotPayload["attachments"]> = {};
  for (const [id, val] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(id || "").trim();
    if (!key || !val || typeof val !== "object") continue;
    const o = val as Record<string, unknown>;
    const contentBase64 = String(o.contentBase64 || o.content || "").trim();
    const assetKey=typeof o.assetKey==='string'&&/^[a-f0-9]{64}$/.test(o.assetKey)?o.assetKey:undefined;
    if (!contentBase64&&!assetKey) continue;
    out[key] = {
      filename: String(o.filename || key).slice(0, 200),
      mime: String(o.mime || "application/octet-stream").slice(0, 120),
      ...(assetKey?{assetKey}:{}),
      contentBase64: contentBase64.replace(/^data:[^;]+;base64,/, ""),
      ...(o.kind === "file" || o.kind === "media" ? { kind: o.kind } : {}),
    };
  }
  return out;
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

/** GET 分享：优先用 projectFiles；否则读元数据附件；再否则从非图片附件推断 */
function deriveProjectFiles(
  payload: SnapshotPayload,
): NonNullable<SnapshotPayload["projectFiles"]> {
  const listed = normalizeProjectFiles(payload.projectFiles);
  if (listed.length) return listed;

  const meta = payload.attachments?.[PM_PROJECT_FILES_META_ID];
  if (meta?.contentBase64) {
    try {
      const json = Buffer.from(meta.contentBase64, "base64").toString("utf8");
      const parsed = JSON.parse(json) as unknown;
      const fromMeta = normalizeProjectFiles(parsed);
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

export function rewriteAttachmentUrlsForShare(
  text: string,
  shareToken: string,
): string {
  if (!text || !shareToken) return text;
  const token = encodeURIComponent(shareToken);
  let out = text.replace(
    /(?:https?:\/\/[^/\s)"']+)?\/api\/projects\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)\/file(?:\?[^)\s"'\\]*)?/gi,
    `/api/share/${token}/attachments/$1/file`,
  );
  out = out.replace(
    /(?:https?:\/\/[^/\s)"']+)?\/api\/share\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)(?:\/file)?(?:\?[^)\s"'\\]*)?/gi,
    `/api/share/${token}/attachments/$1/file`,
  );
  return out;
}

/** 入库前改写，避免旧版 GET 未改写时分享页图片失效 */
function rewritePayloadForShare(
  payload: SnapshotPayload,
  shareToken: string,
): SnapshotPayload {
  if (!shareToken) return payload;
  return {
    ...payload,
    documents: {
      requirements: {
        ...payload.documents.requirements,
        content: rewriteAttachmentUrlsForShare(
          payload.documents.requirements.content,
          shareToken,
        ),
      },
      prd: {
        ...payload.documents.prd,
        content: rewriteAttachmentUrlsForShare(
          payload.documents.prd.content,
          shareToken,
        ),
      },
      prototype: {
        ...payload.documents.prototype,
        content: rewriteAttachmentUrlsForShare(
          payload.documents.prototype.content,
          shareToken,
        ),
      },
    },
    scopes: payload.scopes.map((s) => ({
      ...s,
      prdMarkdown: rewriteAttachmentUrlsForShare(s.prdMarkdown, shareToken),
    })),
  };
}

function normalizeNavOrder(raw: unknown): string[] {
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

function normalizeScopes(raw: unknown): SnapshotPayload["scopes"] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const o = item as Record<string, unknown>;
      const title = String(o.title || "").trim();
      if (!title) return null;
      const platform =
        o.platform === "web" || o.platform === "mobile" ? o.platform : null;
      const bindingMode =
        o.bindingMode === "manual" || o.bindingMode === "auto"
          ? o.bindingMode
          : undefined;
      return {
        id: String(o.id || title),
        title,
        prdMarkdown: String(o.prdMarkdown || ""),
        screenId: o.screenId ? String(o.screenId) : undefined,
        overlayId: o.overlayId ? String(o.overlayId) : undefined,
        surfaceKind: o.surfaceKind ? String(o.surfaceKind) : undefined,
        parentScreenId: o.parentScreenId
          ? String(o.parentScreenId)
          : undefined,
        prototypeHtml: o.prototypeHtml ? String(o.prototypeHtml) : undefined,
        platform,
        linkStatus: o.linkStatus ? String(o.linkStatus) : undefined,
        bindingMode,
        isManualScope:
          typeof o.isManualScope === "boolean" ? o.isManualScope : undefined,
      };
    })
    .filter(Boolean) as SnapshotPayload["scopes"];
}

function readPublishKey(req: {
  header: (name: string) => string | undefined;
  body?: unknown;
}) {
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
    return "未配置 SHARE_PUBLISH_SECRET，拒绝接收上传。请在 .env 中设置后再启动。";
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

/** nanoid(22) + 主键；极低碰撞概率下仍做探测，保证绝不复用他人 token */
function mintUniqueToken(): string {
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

export const shareRouter = Router();
registerShareAssets(shareRouter,getDb,assertPublishKey);
registerShareAccess(shareRouter,getDb,assertPublishKey);

shareRouter.get("/health", (_req, res) => {
  res.json({
    ok: true,
    name: "PM Design Share Host",
    version: "0.1.0",
    publishEnabled: Boolean(SHARE_PUBLISH_SECRET),
    features: {
      prdPreviousSnapshotDiff: false,
      prebuiltServerBundle: true,
    },
  });
});

/** 官网首页社会证明数字：公开只读，不缓存，避免展示旧值。 */
shareRouter.get("/site-metrics/downloads", (_req, res) => {
  const metric = readSiteMetric(getDb(), DESKTOP_DOWNLOAD_METRIC);
  res.setHeader("Cache-Control", "no-store");
  res.json({
    count: metric.value,
    updatedAt: metric.updatedAt || null,
    counting: "desktop_download_clicks",
  });
});

/** 安装包真实下载链接被点击时计数；仅做聚合，不保存 IP、UA 或用户标识。 */
shareRouter.post("/site-metrics/downloads", (_req, res) => {
  const metric = incrementSiteMetric(getDb(), DESKTOP_DOWNLOAD_METRIC);
  res.setHeader("Cache-Control", "no-store");
  res.status(201).json({
    count: metric.value,
    updatedAt: metric.updatedAt,
    counting: "desktop_download_clicks",
  });
});

/** 桌面端/本机上传只读快照（按账号归属；禁止覆盖他人链接） */
shareRouter.post("/publish", requireShareOwner, (req, res) => {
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
    projectId: projectId || undefined,
    documents: {
      requirements: normalizeDoc(body.documents?.requirements),
      prd: normalizeDoc(body.documents?.prd),
      prototype: normalizeDoc(body.documents?.prototype),
    },
    bindings: Array.isArray(body.bindings) ? body.bindings : [],
    navOrder: normalizeNavOrder(body.navOrder),
    scopes: normalizeScopes(body.scopes),
    attachments: normalizeShareAttachments(body.attachments),
    projectFiles: normalizeProjectFiles(body.projectFiles),
  };

  if (
    !shareSnapshotHasContent({
      requirements: payload.documents.requirements.content,
      prd: payload.documents.prd.content,
      prototype: payload.documents.prototype.content,
      bindings: payload.bindings,
    })
  ) {
    return res.status(400).json({
      error:
        "上传内容为空：需求背景、流程图、思维导图、PRD 和原型都没有正文，已拒绝覆盖。请先写好内容再分享。",
    });
  }

  const assetError=validateShareAssets(getDb(),ownerUserId,payload.attachments||{});
  if(assetError)return res.status(400).json({error:assetError});
  const db = getDb();
  const t = nowIso();
  let token = String(body.token || "").trim();

  /**
   * 同账号 + 同项目永远复用「最早创建」的那条链接。
   * 避免本机 localStorage 丢失或误生成新 token 后，同项目又冒出一条新分享地址。
   */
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
                source_project_id as sourceProjectId, enabled, payload_json as payloadJson
         FROM share_snapshots WHERE token = ?`,
      )
      .get(token) as
      | {
          token: string;
          ownerUserId: string;
          sourceProjectId: string;
          payloadJson: string;
          enabled: number;
        }
      | undefined;

    if (row) {
      const ownerOk =
        row.ownerUserId === ownerUserId;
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

        const stored = rewritePayloadForShare(payload, token);
        const storedJson=JSON.stringify(stored);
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
          storedJson,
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
      // 归属不一致：绝不覆盖，改为新建独立链接
      token = "";
    }
  }

  try {
    token = mintUniqueToken();
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "生成链接失败",
    });
  }

  payload.documents.prd.content = stripPrdChangeLog(payload.documents.prd.content);
        const preflightError=sharePublicationError(payload,key=>readShareAsset(getDb(),ownerUserId,key)?.bytes);
        if(preflightError)return res.status(400).json({error:preflightError});
  const stored = rewritePayloadForShare(payload, token);
        const storedJson=JSON.stringify(stored);
  db.prepare(
    `INSERT INTO share_snapshots
      (token, project_name, project_description, payload_json, created_at, updated_at, enabled,
       owner_user_id, source_project_id, baseline_payload_json, baseline_created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
  ).run(
    token,
    projectName,
    projectDescription,
    storedJson,
    t,
    t,
    ownerUserId,
    projectId,
    storedJson,
    t,
  );

  res.status(201).json(snapshotResponse(token, t, publicBaseFromRequest(req)));
});

shareRouter.delete("/:token", requireShareOwner, (req, res) => {
  const authErr = assertPublishKey(req);
  if (authErr) return res.status(401).json({ error: authErr });

  const token = String(req.params.token || "").trim();
  if (!token) return res.status(400).json({ error: "无效链接" });

  const result = getDb()
    .prepare(
      `UPDATE share_snapshots SET enabled = 0, updated_at = ? WHERE token = ? AND enabled = 1 AND owner_user_id = ?`,
    )
    .run(nowIso(), token, res.locals.shareOwner);

  if (result.changes === 0) {
    return res.status(404).json({ error: "分享不存在或已关闭" });
  }
  res.json({ ok: true });
});

function sendShareAttachment(
  res: import("express").Response,
  blob: { filename: string; mime: string; contentBase64: string },
  attachmentId: string,
  asDownload = false,
) {
  try {
    const bytes = Buffer.from(blob.contentBase64, "base64");
    let mime = blob.mime || "application/octet-stream";
    // 部分快照 mime 写成 octet-stream，按扩展名纠正，避免浏览器不渲染
    if (!/^image\//i.test(mime)) {
      const name = String(blob.filename || "").toLowerCase();
      if (/\.png$/i.test(name)) mime = "image/png";
      else if (/\.jpe?g$/i.test(name)) mime = "image/jpeg";
      else if (/\.gif$/i.test(name)) mime = "image/gif";
      else if (/\.webp$/i.test(name)) mime = "image/webp";
      else if (/\.svg$/i.test(name)) mime = "image/svg+xml";
      else if (bytes.length >= 8) {
        if (bytes[0] === 0x89 && bytes[1] === 0x50) mime = "image/png";
        else if (bytes[0] === 0xff && bytes[1] === 0xd8) mime = "image/jpeg";
        else if (bytes[0] === 0x47 && bytes[1] === 0x49) mime = "image/gif";
        else if (bytes[0] === 0x52 && bytes[1] === 0x49) mime = "image/webp";
      }
    }
    return sendShareFile(res,{filename:blob.filename||attachmentId,mime,bytes},asDownload);
  } catch {
    return res.status(404).json({ error: "附件损坏" });
  }
}

function readShareAttachmentBlob(token: string, attachmentId: string) {
  const snap = getDb()
    .prepare(
      `SELECT payload_json as payloadJson, enabled, owner_user_id as ownerUserId FROM share_snapshots WHERE token = ?`,
    )
    .get(token) as { payloadJson: string; enabled: number; ownerUserId:string } | undefined;
  if (!snap?.enabled) return { error: 404 as const, message: "分享不存在或已关闭" };
  let attachments: NonNullable<SnapshotPayload["attachments"]> = {};
  try {
    const parsed = JSON.parse(snap.payloadJson || "{}") as Partial<SnapshotPayload>;
    attachments = normalizeShareAttachments(parsed.attachments);
  } catch {
    /* empty */
  }
  const blob = attachments[attachmentId];
  if(blob?.assetKey){const asset=readShareAsset(getDb(),snap.ownerUserId,blob.assetKey);if(asset)return {asset};}
  if (!blob?.contentBase64) {
    return { error: 404 as const, message: "附件不存在" };
  }
  return { blob };
}

shareRouter.get("/:token/attachments/:attachmentId", (req, res) => {
  const token = String(req.params.token || "").trim();
  const attachmentId = String(req.params.attachmentId || "").trim();
  if (!token || !attachmentId) {
    return res.status(400).json({ error: "无效链接" });
  }
  const hit = readShareAttachmentBlob(token, attachmentId);
  if ("error" in hit) {
    return res.status(hit.error ?? 404).json({ error: hit.message });
  }
  const asDownload = String(req.query.download || "") === "1";
  const file="asset" in hit?hit.asset:hit.blob;
  if(file&&shareFileDenied(getDb(),token,file,asDownload))return res.status(403).json({error:"分享者已关闭附件下载"});
  if("asset" in hit && hit.asset)return sendShareFile(res,hit.asset,asDownload);
  return sendShareAttachment(res, hit.blob!, attachmentId, asDownload);
});

/** 兼容带 /file 后缀（与工作台附件路径形状一致） */
shareRouter.get("/:token/attachments/:attachmentId/file", (req, res) => {
  const token = String(req.params.token || "").trim();
  const attachmentId = String(req.params.attachmentId || "").trim();
  if (!token || !attachmentId) {
    return res.status(400).json({ error: "无效链接" });
  }
  const hit = readShareAttachmentBlob(token, attachmentId);
  if ("error" in hit) {
    return res.status(hit.error ?? 404).json({ error: hit.message });
  }
  const asDownload = String(req.query.download || "") === "1";
  const file="asset" in hit?hit.asset:hit.blob;
  if(file&&shareFileDenied(getDb(),token,file,asDownload))return res.status(403).json({error:"分享者已关闭附件下载"});
  if("asset" in hit && hit.asset)return sendShareFile(res,hit.asset,asDownload);
  return sendShareAttachment(res, hit.blob!, attachmentId, asDownload);
});

shareRouter.get("/:token", (req, res) => {
  const token = String(req.params.token || "").trim();
  if (!token) return res.status(400).json({ error: "无效链接" });

  // 禁止中间层/浏览器把不同 token 的快照当成同一份缓存
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");

  const snap = getDb()
    .prepare(
      `SELECT token, project_name as projectName, project_description as projectDescription,
              payload_json as payloadJson,
              created_at as createdAt, enabled, baseline_payload_json as baselinePayloadJson, previous_payload_json as previousPayloadJson
       FROM share_snapshots WHERE token = ?`,
    )
    .get(token) as
    | {
        token: string;
        projectName: string;
        projectDescription: string;
        payloadJson: string;
        baselinePayloadJson: string;
        previousPayloadJson: string;
        createdAt: string;
        enabled: number;
      }
    | undefined;

  if (!snap || !snap.enabled) {
    return res.status(404).json({ error: "分享不存在或已关闭" });
  }

  let payload: SnapshotPayload = {
    documents: {
      requirements: emptyDoc(),
      prd: emptyDoc(),
      prototype: emptyDoc(),
    },
    bindings: [],
    scopes: [],
    attachments: {},
  };
  try {
    const parsed = JSON.parse(snap.payloadJson || "{}") as Partial<SnapshotPayload>;
    payload = {
      projectId: parsed.projectId ? String(parsed.projectId) : undefined,
      documents: {
        requirements: normalizeDoc(parsed.documents?.requirements),
        prd: normalizeDoc(parsed.documents?.prd),
        prototype: normalizeDoc(parsed.documents?.prototype),
      },
      bindings: Array.isArray(parsed.bindings) ? parsed.bindings : [],
      navOrder: normalizeNavOrder(parsed.navOrder),
      scopes: normalizeScopes(parsed.scopes).map((s) => ({
        ...s,
        prdMarkdown: rewriteAttachmentUrlsForShare(
          stripPrdChangeLog(s.prdMarkdown),
          token,
        ),
      })),
      attachments: normalizeShareAttachments(parsed.attachments),
      projectFiles: normalizeProjectFiles(parsed.projectFiles),
    };
  } catch {
    /* keep empty */
  }

  const comparisonPayloadJson = snap.baselinePayloadJson?.trim() || snap.previousPayloadJson?.trim();
  let previous: {documents: SnapshotPayload["documents"]} | null = null;
  try {
    if(comparisonPayloadJson) {
      const baseline=JSON.parse(comparisonPayloadJson);
      const previousPrd = normalizeDoc(baseline.documents?.prd);
      previous={documents:{requirements:normalizeDoc(baseline.documents?.requirements),prd:{...previousPrd,content:stripPrdChangeLog(previousPrd.content)},prototype:normalizeDoc(baseline.documents?.prototype)}};
    }
  } catch { /* A malformed historical snapshot must not break the current preview. */ }
  sendShareJson(req,res,{
    comparisonMode: "cumulative",
    previous: previous,
    share: { token: snap.token, createdAt: snap.createdAt, mode: "snapshot", passwordProtected:shareHasPassword(getDb(),snap.token),allowDownloads:shareDownloadAllowed(getDb(),snap.token) },
    project: {
      id: payload.projectId || `snap-${snap.token}`,
      name: snap.projectName,
      description: snap.projectDescription,
    },
    documents: {
      requirements: {
        content: rewriteAttachmentUrlsForShare(
          payload.documents.requirements.content,
          token,
        ),
        revision: payload.documents.requirements.revision,
      },
      prd: {
        content: rewriteAttachmentUrlsForShare(
          stripPrdChangeLog(payload.documents.prd.content),
          token,
        ),
        revision: payload.documents.prd.revision,
      },
      prototype: {
        content: rewriteAttachmentUrlsForShare(
          payload.documents.prototype.content,
          token,
        ),
        revision: payload.documents.prototype.revision,
      },
    },
    bindings: payload.bindings,
    navOrder: payload.navOrder || [],
    scopes: payload.scopes,
    projectFiles: shareDownloadAllowed(getDb(),snap.token)?deriveProjectFiles(payload):[],
  });
});

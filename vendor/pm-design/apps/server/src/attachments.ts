import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { nanoid } from "nanoid";
import { PROJECTS_DIR } from "./config.js";
import { getDb, nowIso } from "./db.js";

export type AttachmentRow = {
  id: string;
  projectId: string;
  filename: string;
  mime: string;
  size: number;
  extractedText: string;
  createdAt: string;
  /** media=插图/聊天；file=需求附件 */
  kind?: "media" | "file";
  /** 相对项目 attachments 目录的文件名 */
  storagePath?: string;
};

function attachmentsDir(projectId: string) {
  return path.join(PROJECTS_DIR, projectId, "attachments");
}

export function getAttachmentAbsolutePath(
  projectId: string,
  storagePath: string,
): string {
  return path.join(attachmentsDir(projectId), storagePath);
}

/** 是否为图片附件（可走 CLI --image） */
export function isImageAttachment(row: {
  filename: string;
  mime?: string;
}): boolean {
  if (/^image\//i.test(String(row.mime || ""))) return true;
  return /\.(png|jpe?g|webp|gif|bmp|heic|tiff?)$/i.test(
    String(row.filename || ""),
  );
}

/**
 * 解析本轮图片附件的本机绝对路径，供 Hermes/Codex --image 使用。
 * Hermes 再复制一份到 ~/.hermes/images，提高识图成功率。
 */
export function resolveChatImagePaths(
  projectId: string,
  rows: AttachmentRow[],
  opts?: { forHermes?: boolean },
): string[] {
  const out: string[] = [];
  for (const row of rows) {
    if (!isImageAttachment(row)) continue;
    const storage =
      row.storagePath ||
      (
        getDb()
          .prepare(
            `SELECT storage_path as storagePath FROM attachments WHERE project_id = ? AND id = ?`,
          )
          .get(projectId, row.id) as { storagePath?: string } | undefined
      )?.storagePath;
    if (!storage) continue;
    const abs = getAttachmentAbsolutePath(projectId, storage);
    if (!fs.existsSync(abs)) continue;

    if (opts?.forHermes) {
      try {
        const hermesDir = path.join(os.homedir(), ".hermes", "images");
        fs.mkdirSync(hermesDir, { recursive: true });
        const dest = path.join(
          hermesDir,
          `pm-chat-${row.id}_${path.basename(row.filename)}`,
        );
        fs.copyFileSync(abs, dest);
        out.push(dest);
        continue;
      } catch {
        /* 退回项目内路径 */
      }
    }
    out.push(abs);
  }
  return out;
}

function ensureAttachmentTables() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      filename TEXT NOT NULL,
      mime TEXT NOT NULL DEFAULT 'application/octet-stream',
      size INTEGER NOT NULL DEFAULT 0,
      storage_path TEXT NOT NULL,
      extracted_text TEXT NOT NULL DEFAULT '',
      created_by TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
  `);
  const cols = db.prepare(`PRAGMA table_info(attachments)`).all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === "kind")) {
    // media=聊天/正文插图；file=需求附件（可上传删除、分享下载）
    db.exec(
      `ALTER TABLE attachments ADD COLUMN kind TEXT NOT NULL DEFAULT 'media'`,
    );
  }
}

function isTextish(filename: string, mime: string) {
  const lower = filename.toLowerCase();
  if (/\.(md|markdown|txt|text|csv|json|ts|tsx|js|jsx|css|html|xml|yml|yaml|log)$/.test(lower)) {
    return true;
  }
  return /^text\//.test(mime) || mime === "application/json";
}

export function saveAttachment(opts: {
  projectId: string;
  userId: string;
  filename: string;
  mime?: string;
  /** UTF-8 文本，或 base64（binaryBase64=true） */
  content: string;
  binaryBase64?: boolean;
  /** file=需求附件；默认 media */
  kind?: "media" | "file";
}): AttachmentRow {
  ensureAttachmentTables();
  const filename = path
    .basename(opts.filename || "file")
    .replace(/[^\w.\u4e00-\u9fff()-]+/g, "_");
  const mime = (opts.mime || "application/octet-stream").slice(0, 120);
  const kind = opts.kind === "file" ? "file" : "media";
  const dir = attachmentsDir(opts.projectId);
  fs.mkdirSync(dir, { recursive: true });

  let bytes: Buffer;
  if (opts.binaryBase64) {
    bytes = Buffer.from(opts.content.replace(/^data:[^;]+;base64,/, ""), "base64");
  } else {
    bytes = Buffer.from(opts.content, "utf8");
  }
  if (bytes.length > 8 * 1024 * 1024) {
    throw new Error("附件请控制在 8MB 以内");
  }

  const id = nanoid();
  const storagePath = `${id}_${filename}`;
  fs.writeFileSync(path.join(dir, storagePath), bytes);

  let extracted = "";
  if (isTextish(filename, mime) && !opts.binaryBase64) {
    extracted = opts.content.slice(0, 100_000);
  } else if (isTextish(filename, mime) && opts.binaryBase64) {
    try {
      extracted = bytes.toString("utf8").slice(0, 100_000);
    } catch {
      extracted = "";
    }
  }

  const t = nowIso();
  getDb()
    .prepare(
      `INSERT INTO attachments
       (id, project_id, filename, mime, size, storage_path, extracted_text, created_by, created_at, kind)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      opts.projectId,
      filename,
      mime,
      bytes.length,
      storagePath,
      extracted,
      opts.userId,
      t,
      kind,
    );

  return {
    id,
    projectId: opts.projectId,
    filename,
    mime,
    size: bytes.length,
    extractedText: extracted,
    createdAt: t,
    kind,
  };
}

/** 列出项目需求附件（kind=file） */
export function listProjectFileAttachments(projectId: string): AttachmentRow[] {
  ensureAttachmentTables();
  return getDb()
    .prepare(
      `SELECT id, project_id as projectId, filename, mime, size,
              storage_path as storagePath,
              extracted_text as extractedText, created_at as createdAt, kind
       FROM attachments
       WHERE project_id = ? AND kind = 'file'
       ORDER BY created_at DESC`,
    )
    .all(projectId) as AttachmentRow[];
}

/** 删除附件（含磁盘文件） */
export function deleteAttachment(
  projectId: string,
  attachmentId: string,
): boolean {
  ensureAttachmentTables();
  const row = getDb()
    .prepare(
      `SELECT storage_path as storagePath FROM attachments
       WHERE project_id = ? AND id = ?`,
    )
    .get(projectId, attachmentId) as { storagePath?: string } | undefined;
  if (!row) return false;
  getDb()
    .prepare(`DELETE FROM attachments WHERE project_id = ? AND id = ?`)
    .run(projectId, attachmentId);
  if (row.storagePath) {
    try {
      const abs = getAttachmentAbsolutePath(projectId, row.storagePath);
      if (fs.existsSync(abs)) fs.unlinkSync(abs);
    } catch {
      /* ignore */
    }
  }
  return true;
}

export function getAttachmentsByIds(
  projectId: string,
  ids: string[],
): AttachmentRow[] {
  ensureAttachmentTables();
  if (!ids.length) return [];
  const db = getDb();
  const stmt = db.prepare(
    `SELECT id, project_id as projectId, filename, mime, size,
            storage_path as storagePath,
            extracted_text as extractedText, created_at as createdAt
     FROM attachments WHERE project_id = ? AND id = ?`,
  );
  const out: AttachmentRow[] = [];
  for (const id of ids) {
    const row = stmt.get(projectId, id) as AttachmentRow | undefined;
    if (row) out.push(row);
  }
  return out;
}

/** 读取附件文件字节，供 HTTP 下载 / 分享页展示 */
export function readAttachmentFile(
  projectId: string,
  attachmentId: string,
): { filename: string; mime: string; bytes: Buffer } | null {
  ensureAttachmentTables();
  const row = getDb()
    .prepare(
      `SELECT filename, mime, storage_path as storagePath
       FROM attachments WHERE project_id = ? AND id = ?`,
    )
    .get(projectId, attachmentId) as
    | { filename: string; mime: string; storagePath: string }
    | undefined;
  if (!row?.storagePath) return null;
  const abs = getAttachmentAbsolutePath(projectId, row.storagePath);
  if (!fs.existsSync(abs)) return null;
  return {
    filename: row.filename,
    mime: row.mime || "application/octet-stream",
    bytes: fs.readFileSync(abs),
  };
}

export type ShareAttachmentBlob = {
  filename: string;
  mime: string;
  /** base64，不含 data: 前缀 */
  contentBase64: string;
  assetKey?: string;
  kind?: "media" | "file";
};

/** 规范化分享快照里的附件表 */
export function normalizeShareAttachments(
  raw: unknown,
): Record<string, ShareAttachmentBlob> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, ShareAttachmentBlob> = {};
  for (const [id, val] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(id || "").trim();
    if (!key || !val || typeof val !== "object") continue;
    const o = val as Record<string, unknown>;
    const contentBase64 = String(o.contentBase64 || o.content || "").trim();
    const assetKey=typeof o.assetKey==='string'&&/^[a-f0-9]{64}$/.test(o.assetKey)?o.assetKey:undefined;
    if (!contentBase64&&!assetKey) continue;
    const kind =
      o.kind === "file" || o.kind === "media" ? o.kind : undefined;
    out[key] = {
      filename: String(o.filename || key).slice(0, 200),
      mime: String(o.mime || "application/octet-stream").slice(0, 120),
      ...(assetKey?{assetKey}:{}),
      contentBase64: contentBase64.replace(/^data:[^;]+;base64,/, ""),
      ...(kind ? { kind } : {}),
    };
  }
  return out;
}

/** 文档里的项目附件链接 → 公开分享链接 */
export function rewriteAttachmentUrlsForShare(
  text: string,
  shareToken: string,
): string {
  if (!text || !shareToken) return text;
  return text.replace(
    /\/api\/projects\/[^/\s)"']+\/attachments\/([A-Za-z0-9_-]+)\/file(?:\?[^)\s"'\\]*)?/g,
    `/api/share/${encodeURIComponent(shareToken)}/attachments/$1`,
  );
}

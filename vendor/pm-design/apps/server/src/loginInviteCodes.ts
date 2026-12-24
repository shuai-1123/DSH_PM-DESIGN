import { getDb, nowIso } from "./db.js";

/** 规范化邀请码：去空格、统一大写 */
export function normalizeInviteCode(raw: string): string {
  return String(raw || "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}

/** 从环境变量 PM_DESIGN_INVITE_CODES=CODE1,CODE2 同步到库（已存在则跳过） */
export function seedInviteCodesFromEnv(): void {
  const raw = String(process.env.PM_DESIGN_INVITE_CODES || "").trim();
  if (!raw) return;
  const db = getDb();
  const insert = db.prepare(
    `INSERT OR IGNORE INTO login_invite_codes (code, note, created_at)
     VALUES (?, 'env', ?)`,
  );
  const createdAt = nowIso();
  for (const part of raw.split(/[,;\n]+/)) {
    const code = normalizeInviteCode(part);
    if (!code) continue;
    insert.run(code, createdAt);
  }
}

type InviteRow = {
  code: string;
  expiresAt: string | null;
  revokedAt: string | null;
  maxUses: number | null;
  useCount: number;
};

function loadInviteRow(code: string): InviteRow | undefined {
  return getDb()
    .prepare(
      `SELECT code,
              expires_at as expiresAt,
              revoked_at as revokedAt,
              max_uses as maxUses,
              use_count as useCount
       FROM login_invite_codes
       WHERE code = ?`,
    )
    .get(code) as InviteRow | undefined;
}

function isInviteRowActive(row: InviteRow): boolean {
  if (row.revokedAt) return false;
  if (row.expiresAt) {
    const t = Date.parse(row.expiresAt);
    if (!Number.isNaN(t) && t < Date.now()) return false;
  }
  if (row.maxUses != null && row.useCount >= row.maxUses) return false;
  return true;
}

/** 邀请码是否可用于登录 */
export function isValidLoginInviteCode(raw: string): boolean {
  const code = normalizeInviteCode(raw);
  if (!code) return false;
  const row = loadInviteRow(code);
  return !!row && isInviteRowActive(row);
}

/** 登录成功后记一次使用（有次数上限时才需要） */
export function recordLoginInviteCodeUse(raw: string): void {
  const code = normalizeInviteCode(raw);
  if (!code) return;
  getDb()
    .prepare(
      `UPDATE login_invite_codes
       SET use_count = use_count + 1
       WHERE code = ?`,
    )
    .run(code);
}

/** 写入/更新一条邀请码（供脚本或后续管理端使用） */
export function upsertLoginInviteCode(
  raw: string,
  opts?: { note?: string; maxUses?: number | null; expiresAt?: string | null },
): string {
  const code = normalizeInviteCode(raw);
  if (!code) throw new Error("邀请码不能为空");
  const db = getDb();
  const existing = loadInviteRow(code);
  if (existing) {
    db.prepare(
      `UPDATE login_invite_codes
       SET note = COALESCE(?, note),
           max_uses = ?,
           expires_at = ?,
           revoked_at = NULL
       WHERE code = ?`,
    ).run(
      opts?.note ?? null,
      opts?.maxUses === undefined ? existing.maxUses : opts.maxUses,
      opts?.expiresAt === undefined ? existing.expiresAt : opts.expiresAt,
      code,
    );
  } else {
    db.prepare(
      `INSERT INTO login_invite_codes (code, note, max_uses, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(
      code,
      opts?.note || "",
      opts?.maxUses ?? null,
      opts?.expiresAt ?? null,
      nowIso(),
    );
  }
  return code;
}

import { nanoid } from "nanoid";
import { getDb, nowIso } from "./db.js";
import {
  normalizeStyleTokens,
  tokensToPrompt,
  type StyleTokens,
} from "./styleTokenSchema.js";
import { getActiveTeamId } from "./teams.js";

export type StyleTemplateRow = {
  id: string;
  name: string;
  summary: string;
  suitedFor: string;
  tokens: StyleTokens;
  extraCode: string;
  prompt: string;
  createdAt: string;
  updatedAt: string;
};

type DbRow = {
  id: string;
  name: string;
  summary: string;
  suited_for: string;
  tokens_json: string;
  extra_code: string;
  created_at: string;
  updated_at: string;
};

function mapRow(row: DbRow): StyleTemplateRow {
  let tokens: StyleTokens = normalizeStyleTokens({});
  try {
    tokens = normalizeStyleTokens(JSON.parse(row.tokens_json || "{}"));
  } catch {
    tokens = normalizeStyleTokens({});
  }
  const extraCode = row.extra_code || "";
  return {
    id: row.id,
    name: row.name,
    summary: row.summary || "",
    suitedFor: row.suited_for || "",
    tokens,
    extraCode,
    prompt: tokensToPrompt(row.name, tokens, extraCode),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listStyleTemplates(userId: string): StyleTemplateRow[] {
  const tid = getActiveTeamId(userId);
  const rows = getDb()
    .prepare(
      `SELECT id, name, summary, suited_for, tokens_json, extra_code, created_at, updated_at
       FROM style_templates
       WHERE team_id = ?
       ORDER BY updated_at DESC`,
    )
    .all(tid) as DbRow[];
  return rows.map(mapRow);
}

export function getStyleTemplate(
  userId: string,
  id: string,
): StyleTemplateRow | null {
  const tid = getActiveTeamId(userId);
  const row = getDb()
    .prepare(
      `SELECT id, name, summary, suited_for, tokens_json, extra_code, created_at, updated_at
       FROM style_templates
       WHERE id = ? AND team_id = ?`,
    )
    .get(id, tid) as DbRow | undefined;
  return row ? mapRow(row) : null;
}

export function createStyleTemplate(
  userId: string,
  input: {
    name: string;
    summary?: string;
    suitedFor?: string;
    tokens?: unknown;
    extraCode?: string;
  },
): StyleTemplateRow {
  const tid = getActiveTeamId(userId);
  const name = input.name.trim();
  if (!name) throw new Error("请填写样式名称");
  const tokens = normalizeStyleTokens(input.tokens);
  const extraCode = String(input.extraCode || "");
  const id = nanoid();
  const t = nowIso();
  getDb()
    .prepare(
      `INSERT INTO style_templates
        (id, created_by, name, summary, suited_for, tokens_json, extra_code, created_at, updated_at, team_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      userId,
      name,
      String(input.summary || "").trim(),
      String(input.suitedFor || "").trim(),
      JSON.stringify(tokens),
      extraCode,
      t,
      t,
      tid,
    );
  const created = getStyleTemplate(userId, id);
  if (!created) throw new Error("创建失败");
  return created;
}

export function updateStyleTemplate(
  userId: string,
  id: string,
  input: {
    name?: string;
    summary?: string;
    suitedFor?: string;
    tokens?: unknown;
    extraCode?: string;
  },
): StyleTemplateRow {
  const tid = getActiveTeamId(userId);
  const existing = getStyleTemplate(userId, id);
  if (!existing) throw new Error("样式模版不存在");

  const name =
    input.name != null ? String(input.name).trim() : existing.name;
  if (!name) throw new Error("请填写样式名称");

  const tokens =
    input.tokens != null
      ? normalizeStyleTokens(input.tokens)
      : existing.tokens;
  const summary =
    input.summary != null
      ? String(input.summary).trim()
      : existing.summary;
  const suitedFor =
    input.suitedFor != null
      ? String(input.suitedFor).trim()
      : existing.suitedFor;
  const extraCode =
    input.extraCode != null ? String(input.extraCode) : existing.extraCode;
  const t = nowIso();

  getDb()
    .prepare(
      `UPDATE style_templates
       SET name = ?, summary = ?, suited_for = ?, tokens_json = ?, extra_code = ?, updated_at = ?
       WHERE id = ? AND team_id = ?`,
    )
    .run(
      name,
      summary,
      suitedFor,
      JSON.stringify(tokens),
      extraCode,
      t,
      id,
      tid,
    );

  const updated = getStyleTemplate(userId, id);
  if (!updated) throw new Error("更新失败");
  return updated;
}

export function deleteStyleTemplate(userId: string, id: string): boolean {
  const tid = getActiveTeamId(userId);
  const r = getDb()
    .prepare(`DELETE FROM style_templates WHERE id = ? AND team_id = ?`)
    .run(id, tid);
  return r.changes > 0;
}

import {FREE_REQUIREMENTS_GENERATION_ID,FREE_REQUIREMENTS_GENERATION_NAME,FREE_REQUIREMENTS_GENERATION_PROMPT} from '../../shared/requirementsFreeGeneration.js';
import {FREE_PRD_GENERATION_ID,FREE_PRD_GENERATION_NAME,FREE_PRD_GENERATION_PROMPT} from '../../shared/prdFreeGeneration.js';
import {normalizePrototypeNavigationPolicy} from './prototypeNavigationPolicy.js';
import {SCREENSHOT_RECONSTRUCTION_ID,SCREENSHOT_RECONSTRUCTION_PROMPT} from '../../shared/prototypeScreenshotReconstruction.js';
import {FREE_PROTOTYPE_DESIGN_ID,FREE_PROTOTYPE_DESIGN_NAME,FREE_PROTOTYPE_DESIGN_PROMPT} from '../../shared/prototypeFreeDesign.js';
import {ensureOfficialSkillSchema,markOfficialSkill,migrateOfficialSkillRow,officialSkillUpdateInfo,migrateOfficialSkillCatalog} from './officialSkillUpdates.js';
import {editableSavedSkillPackage,splitSavedSkillFiles} from '../../shared/legacySkillFileView.js';
import {officialSkillPackageForContent} from './officialSkillPackages.js';
import {storedSkillPackage,validateSkillPackageFiles,compileSkillPackage,recoverLegacySkillPackage,type SkillPackageFiles} from '../../shared/skillPackageFiles.js';
import {ensureUnifiedPrototypeSkills} from './unifiedPrototypeSkills.js';
import {assertNativeSkillUse} from './nativeSkillUses.js';
import {isNativeSkillId,readNativeSkill} from './nativeSkills.js';
import fs from "node:fs";
import path from "node:path";
import { nanoid } from "nanoid";
import { getCloudBridge } from "./cloudDataBridge.js";
import { SKILLS_DIR } from "./config.js";
import { getDb, nowIso } from "./db.js";
import { loadSkill, loadSkillPackage, type SkillKind } from "./skills.js";
import { getActiveTeamId } from "./teams.js";

export type SkillTemplateKind =
  | "requirements"
  | "prd"
  | "prototype"
  | "prd_review";

export const SKILL_TEMPLATE_KINDS: SkillTemplateKind[] = [
  "requirements",
  "prd",
  "prototype",
  "prd_review",
];

export type SkillTemplateRow = {
  packageFiles?:SkillPackageFiles;
  packageFilesDerived?:boolean;
  officialUpdate?:ReturnType<typeof officialSkillUpdateInfo>;
  id: string;
  projectId: string | null;
  kind: SkillTemplateKind;
  name: string;
  description: string;
  content: string;
  isBuiltin: number;
  isDefault: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

const KIND_LABELS: Record<SkillTemplateKind, string> = {
  requirements: "需求分析",
  prd: "PRD",
  prototype: "原型",
  prd_review: "需求评审",
};

/** Skill 保留分析逻辑和内容输出规则；系统保护层只兜底不可变协议。 */
export function normalizeSelectedSkillContent(kind: SkillTemplateKind, content: string): string {
  const text=String(content || "").trim();
  return kind==='prototype'?normalizePrototypeNavigationPolicy(text):text;
}

function mapRow(r: Record<string, unknown>): SkillTemplateRow {
  const row: SkillTemplateRow = {
    officialUpdate:officialSkillUpdateInfo(r as any),
    id: String(r.id),
    projectId: r.project_id != null ? String(r.project_id) : null,
    kind: r.kind as SkillTemplateKind,
    name: String(r.name),
    description: String(r.description || ""),
    content: String(r.content),
    ...editableSavedSkillPackage(String(r.kind),r.package_files_json,String(r.content)),
    isBuiltin: Number(r.is_builtin || 0),
    isDefault: Number(r.is_default || 0),
    createdBy: r.created_by != null ? String(r.created_by) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
  return row;
}

/** 从 skills/*.md 读取默认内容（仅用于初始化用户模版，不共享给他人） */
function defaultSkillSeed(kind:SkillTemplateKind){const packageFiles=loadSkillPackage(kind);return {name:kind==='prototype'?'PM Design 官方 Skill':KIND_LABELS[kind],description:'官方 Skill，按文件维护规则与模板',content:compileSkillPackage(packageFiles),packageFiles};}

/**
 * 兼容旧数据：仍写入全局 builtin 行（不再展示给用户）。
 * 用户模版以 created_by + project_id IS NULL 为准。
 */
const officialCatalogMigrated=new WeakSet<object>();
export function seedBuiltinSkillTemplates() {
  const db = getDb();
  const t = nowIso();
  for (const kind of SKILL_TEMPLATE_KINDS) {
    const id = `builtin-${kind}`;
    const seed = defaultSkillSeed(kind);
    const exists = db
      .prepare(`SELECT id FROM skill_templates WHERE id = ?`)
      .get(id);
    if (exists) {
      db.prepare(
        `UPDATE skill_templates SET content = ?, name = ?, updated_at = ?, package_files_json = ?
         WHERE id = ? AND is_builtin = 1 AND created_by IS NULL`,
      ).run(seed.content, seed.name, t, JSON.stringify(seed.packageFiles), id);
      continue;
    }
    db.prepare(
      `INSERT INTO skill_templates
       (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, package_files_json)
       VALUES (?, NULL, ?, ?, ?, ?, 1, 0, NULL, ?, ?, ?)`,
    ).run(id, kind, seed.name, "系统种子内容", seed.content, t, t, JSON.stringify(seed.packageFiles));
  }
  if(!officialCatalogMigrated.has(db)){db.transaction(()=>migrateOfficialSkillCatalog(db))();officialCatalogMigrated.add(db);}
}

/**
 * 按团队初始化四种默认 Skill；用户新增的同类型 Skill 必须保留。
 */
export function ensureTeamSkillTemplates(teamId: string, actorUserId: string) {
  if (!teamId) return;
  const db = getDb();
  ensureOfficialSkillSchema(db);
  seedBuiltinSkillTemplates();
  const t = nowIso();

  for (const kind of SKILL_TEMPLATE_KINDS) {
    const seed = defaultSkillSeed(kind);
    const rows = db
      .prepare(
        `SELECT id, project_id, is_default, updated_at, created_by
         FROM skill_templates
         WHERE team_id = ? AND is_builtin = 0 AND kind = ?
         ORDER BY
           CASE WHEN project_id IS NULL THEN 0 ELSE 1 END,
           is_default DESC,
           updated_at DESC`,
      )
      .all(teamId, kind) as Array<{
      id: string;
      project_id: string | null;
      is_default: number;
      updated_at: string;
      created_by: string | null;
    }>;

    if (!rows.length) {
      const id = nanoid();
      db.prepare(
        `INSERT INTO skill_templates
         (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id, package_files_json)
         VALUES (?, NULL, ?, ?, ?, ?, 0, 1, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        kind,
        seed.name,
        seed.description,
        seed.content,
        actorUserId,
        t,
        t,
        teamId,
        JSON.stringify(seed.packageFiles),
      );
      markOfficialSkill(db,id,'official');
      continue;
    }

    const keepId = rows.find((row) => row.is_default === 1)?.id || rows[0].id;
    db.prepare(`UPDATE skill_templates SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE team_id = ? AND kind = ? AND is_builtin = 0`).run(keepId, teamId, kind);
    db.prepare(
      `UPDATE skill_templates
       SET project_id = NULL,
           is_default = 1,
           team_id = ?,
           name = CASE
             WHEN name IS NULL OR trim(name) = '' THEN ?
             WHEN trim(name) = '需求清单' THEN ?
             ELSE name
           END
       WHERE id = ? AND is_builtin = 0`,
    ).run(teamId, seed.name, seed.name, keepId);

  }
  ensureUnifiedPrototypeSkills(teamId,actorUserId);
  db.transaction(()=>{for(const row of db.prepare("SELECT * FROM skill_templates WHERE team_id=? AND is_builtin=0").all(teamId) as any[])migrateOfficialSkillRow(db,row);})();
}

/** 兼容：按用户当前活跃团队初始化 */
export function ensureUserSkillTemplates(userId: string) {
  if (!userId) return;
  const teamId = getActiveTeamId(userId);
  ensureTeamSkillTemplates(teamId, userId);
}

/** @deprecated 使用 ensureUserSkillTemplates(userId) */
export function ensureProjectSkillTemplates(_projectId: string, userId?: string) {
  if (userId) ensureUserSkillTemplates(userId);
  else seedBuiltinSkillTemplates();
}

/** 只返回当前团队的模版（不含全局内置） */
export function listSkillTemplates(
  _projectId: string | undefined,
  userId: string,
  kind?: SkillTemplateKind,
  teamId?: string,
) {
  const tid = teamId || getActiveTeamId(userId);
  ensureTeamSkillTemplates(tid, userId);
  const db = getDb();
  let sql = `
    SELECT id, project_id, kind, name, description, content,
           is_builtin, is_default, created_by, created_at, updated_at, package_files_json, official_state_json
    FROM skill_templates
    WHERE team_id = ? AND project_id IS NULL AND is_builtin = 0
  `;
  const params: unknown[] = [tid];
  if (kind) {
    sql += ` AND kind = ?`;
    params.push(kind);
  }
  sql += ` ORDER BY CASE kind
    WHEN 'requirements' THEN 0
    WHEN 'prd' THEN 1
    WHEN 'prototype' THEN 2
    WHEN 'prd_review' THEN 3
    ELSE 4 END, updated_at DESC`;
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(mapRow);
}

export function getSkillTemplate(
  _projectId: string | undefined,
  templateId: string,
  userId?: string,
  teamId?: string,
) {
  if (!userId) return null;
  ensureOfficialSkillSchema(getDb());
  const tid = teamId || getActiveTeamId(userId);
  const row = getDb()
    .prepare(
      `SELECT id, project_id, kind, name, description, content,
              is_builtin, is_default, created_by, created_at, updated_at, package_files_json, official_state_json
       FROM skill_templates
       WHERE id = ? AND team_id = ? AND is_builtin = 0`,
    )
    .get(templateId, tid) as Record<string, unknown> | undefined;
  return row ? mapRow(row) : null;
}

/** selectedSkill 只需提供有意义的分析方法或内容要求。 */
function skillContentUsable(kind: SkillKind, content: string): boolean {
  const c = String(content || "").trim();
  void kind;
  return c.length >= 20;
}

export function resolveSkillContent(
  _projectId: string,
  kind: SkillKind,
  templateId?: string,
  userId?: string,
  agent?: string,
): string {
  if(templateId===FREE_REQUIREMENTS_GENERATION_ID){if(kind!=="requirements")throw new Error("需求分析自由生成仅适用于需求分析");return FREE_REQUIREMENTS_GENERATION_PROMPT;}
  if(templateId===FREE_PRD_GENERATION_ID){if(kind!=="prd")throw new Error("自由生成 PRD 仅适用于 PRD");return FREE_PRD_GENERATION_PROMPT;}
  if(templateId===SCREENSHOT_RECONSTRUCTION_ID){if(kind!=="prototype")throw new Error("截图还原仅适用于原型");return SCREENSHOT_RECONSTRUCTION_PROMPT;}
  if(templateId===FREE_PROTOTYPE_DESIGN_ID){if(kind!=="prototype")throw new Error("自由设计仅适用于原型");return FREE_PROTOTYPE_DESIGN_PROMPT;}
  if(isNativeSkillId(templateId)){assertNativeSkillUse(userId,templateId!,kind);return normalizeSelectedSkillContent(kind,readNativeSkill(templateId!,agent).content);}
  const builtin = () => normalizeSelectedSkillContent(kind, loadSkill(kind));
  const bridge=getCloudBridge();
  if(bridge){
    const templates=bridge.skillTemplates||[];
    const byId=templateId?templates.find(t=>t.id===templateId):undefined;
    if(templateId&&!byId)throw new Error("团队 Skill 不存在，不能使用个人模板");
    if (byId && byId.kind !== kind) throw new Error("所选 Skill 不适用于本次文档类型");
    const selected=byId?.kind===kind?byId:templates.find(t=>t.kind===kind&&t.isDefault===1)||templates.find(t=>t.kind===kind);
    if(!selected?.content?.trim())throw new Error('团队 Skill 不存在或服务器版本过旧，请刷新 Skill 列表并更新团队部署包');
    return normalizeSelectedSkillContent(kind,selected.content);
  }
  if (!userId) return builtin();

  if (
    kind === "requirements" ||
    kind === "prd" ||
    kind === "prototype" ||
    kind === "prd_review"
  ) {
    const tid = getActiveTeamId(userId);
    ensureTeamSkillTemplates(tid, userId);
    const db = getDb();

    const pick = (content: string | undefined | null): string | null => {
      const c = String(content || "").trim();
      if (!c) return null;
      if (!skillContentUsable(kind, c)) {
        console.warn(
          `[skill] team template unusable kind=${kind} chars=${c.length} → builtin SKILL.md`,
        );
        return builtin();
      }
      return normalizeSelectedSkillContent(kind, c);
    };

    if (templateId) {
      const row = getSkillTemplate(undefined, templateId, userId, tid);
      if (!row) throw new Error('所选 Skill 已不存在，请刷新列表后重新选择');
      if (row.kind === kind) {
        if(!row.content.trim())throw new Error('所选 Skill 内容为空，请完善后重试');
        return normalizeSelectedSkillContent(kind,row.content);
      }
      throw new Error("所选 Skill 不适用于本次文档类型");
    }

    const mine = db
      .prepare(
        `SELECT content FROM skill_templates
         WHERE kind = ? AND is_default = 1 AND team_id = ?
           AND project_id IS NULL AND is_builtin = 0
         LIMIT 1`,
      )
      .get(kind, tid) as { content: string } | undefined;
    const fromMine = pick(mine?.content);
    if (fromMine) return fromMine;

    const any = db
      .prepare(
        `SELECT content FROM skill_templates
         WHERE kind = ? AND team_id = ?
           AND project_id IS NULL AND is_builtin = 0
         ORDER BY updated_at DESC
         LIMIT 1`,
      )
      .get(kind, tid) as { content: string } | undefined;
    const fromAny = pick(any?.content);
    if (fromAny) return fromAny;
  }

  return builtin();
}


export function createSkillTemplate(
  _projectId: string | undefined,
  userId: string,
  input: {
    kind: SkillTemplateKind;
    name: string;
    description?: string;
    content: string;
    setDefault?: boolean;
    packageFiles?:SkillPackageFiles;
  },
) {
  const packageFiles=input.packageFiles?validateSkillPackageFiles(input.packageFiles):undefined;
  const compiled=packageFiles?compileSkillPackage(packageFiles):input.content;
  const tid = getActiveTeamId(userId);
  ensureTeamSkillTemplates(tid, userId);
  const db = getDb();
  const id = nanoid();
  const t = nowIso();
  db.prepare(
    `INSERT INTO skill_templates
     (id, project_id, kind, name, description, content, is_builtin, is_default, created_by, created_at, updated_at, team_id, package_files_json)
     VALUES (?, NULL, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.kind,
    input.name.trim(),
    String(input.description || "").trim(),
    compiled.trim(),
    input.setDefault ? 1 : 0,
    userId,
    t,
    t,
    tid,
    JSON.stringify(packageFiles||{}),
  );
  markOfficialSkill(db,id,'imported');
  if (input.setDefault) {
    db.prepare(`UPDATE skill_templates SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE team_id = ? AND kind = ? AND is_builtin = 0`).run(id, tid, input.kind);
  }
  return getSkillTemplate(undefined, id, userId, tid)!;
}

export function updateSkillTemplate(
  _projectId: string | undefined,
  templateId: string,
  userId: string,
  input: {
    name?: string;
    description?: string;
    content?: string;
    kind?: SkillTemplateKind;
    setDefault?: boolean;
    packageFiles?:SkillPackageFiles;
  },
) {
  const tid = getActiveTeamId(userId);
  const current = getSkillTemplate(undefined, templateId, userId, tid);
  if (!current) throw new Error("模版不存在");
  if (input.kind && input.kind !== current.kind) {
    throw new Error("模版类型不可更改");
  }
  let packageFiles=input.packageFiles?validateSkillPackageFiles(input.packageFiles):current.packageFilesDerived?undefined:current.packageFiles;
  if(!input.packageFiles&&packageFiles&&input.content!==undefined){packageFiles=validateSkillPackageFiles({...packageFiles,...(recoverLegacySkillPackage(input.content)||{'SKILL.md':{encoding:'utf8',content:input.content}})});}
  const compiled=packageFiles?compileSkillPackage(packageFiles):input.content;
  const db = getDb();
  const t = nowIso();
  if (input.setDefault) {
    db.prepare(`UPDATE skill_templates SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE team_id = ? AND kind = ? AND is_builtin = 0`).run(templateId, tid, current.kind);
  }
  db.prepare(
    `UPDATE skill_templates SET
       name = COALESCE(?, name),
       description = COALESCE(?, description),
       content = COALESCE(?, content),
       package_files_json = ?,
       is_default = CASE WHEN ? THEN 1 ELSE is_default END,
       updated_at = ?
     WHERE id = ? AND team_id = ?`,
  ).run(
    input.name?.trim() ?? null,
    input.description?.trim() ?? null,
    compiled?.trim() ?? null,
    JSON.stringify(packageFiles||{}),
    input.setDefault ? 1 : 0,
    t,
    templateId,
    tid,
  );
  return getSkillTemplate(undefined, templateId, userId, tid)!;
}

export function deleteSkillTemplate(
  _projectId: string | undefined,
  _templateId: string,
  _userId: string,
) {
  const tid = getActiveTeamId(_userId);
  const current = getSkillTemplate(undefined, _templateId, _userId, tid);
  if (!current) throw new Error("Skill 不存在");
  const row = getDb().prepare(`SELECT count(*) AS n FROM skill_templates WHERE team_id = ? AND kind = ? AND is_builtin = 0`).get(tid, current.kind) as { n: number };
  if (Number(row.n) <= 1) throw new Error("每种类型至少保留一个默认 Skill");
  if (current.isDefault) throw new Error("默认 Skill 不能删除，请先切换默认 Skill");
  getDb().prepare(`DELETE FROM skill_templates WHERE id = ? AND team_id = ? AND is_builtin = 0`).run(_templateId, tid);
}

export function duplicateSkillTemplate(
  _projectId: string | undefined,
  _userId: string,
  _templateId: string,
  _name?: string,
) {
  const current = getSkillTemplate(undefined, _templateId, _userId);
  if (!current) throw new Error("Skill 不存在");
  return createSkillTemplate(undefined, _userId, {
    kind: current.kind,
    name: _name?.trim() || `${current.name} 副本`,
    description: current.description,
    content: current.content,
    packageFiles:current.packageFilesDerived?undefined:current.packageFiles,
    setDefault: false,
  });
}

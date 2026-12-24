import { nanoid } from "nanoid";
import { getDb, nowIso } from "./db.js";
import { FLOW_NODES, getFlowNode } from "./workflow/nodes.js";
import type { FlowFormDefinition, FormQuestion } from "./workflow/formTypes.js";
import { getActiveTeamId } from "./teams.js";

type UserFormRow = {
  id: string;
  created_by: string;
  team_id?: string;
  title: string;
  description: string;
  attach_node_id: string;
  position: "before" | "after";
  enabled: number;
  sort_order: number;
  questions_json: string;
  created_at: string;
  updated_at: string;
};

/** 账号级默认「快速确认」表单（无项目时也能编辑） */
function defaultUserFormQuestions(): FormQuestion[] {
  return [
    {
      id: "output",
      label: "我们在做什么？",
      type: "radio",
      required: true,
      defaultValue: "web_proto",
      options: [
        { label: "单页 Web 原型 / 落地页", value: "web_proto" },
        { label: "多屏 App 原型", value: "app_proto" },
        { label: "后台 / 仪表盘", value: "dashboard" },
        { label: "主要写 PRD", value: "prd_only" },
      ],
    },
    {
      id: "audience",
      label: "给谁用？",
      type: "text",
      placeholder: "例如：校园学生、B 端采购、内部评审",
      defaultValue: "",
    },
    {
      id: "brand",
      label: "品牌 / 视觉方向",
      type: "radio",
      defaultValue: "pick_direction",
      options: [
        { label: "你帮我选方向", value: "pick_direction" },
        { label: "我有品牌规范（稍后补充）", value: "brand_spec" },
        { label: "对齐某参考站 / 截图", value: "reference_match" },
      ],
    },
    {
      id: "scale",
      label: "大概规模？",
      type: "text",
      placeholder: "例如：4 个主屏幕、1 落地页 + 3 子页",
    },
    {
      id: "constraints",
      label: "重要约束",
      type: "textarea",
      placeholder: "必须有 / 不要有 / 平台 / 时限…",
    },
  ];
}

function rowToForm(row: UserFormRow): FlowFormDefinition {
  return {
    id: row.id,
    projectId: "",
    title: row.title,
    description: row.description,
    attachNodeId: row.attach_node_id,
    position: row.position,
    enabled: Boolean(row.enabled),
    sortOrder: row.sort_order,
    questions: JSON.parse(row.questions_json || "[]") as FormQuestion[],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 每团队至少有一份默认表单模版 */
export function ensureTeamFlowForms(teamId: string, actorUserId: string) {
  if (!teamId) return;
  const db = getDb();
  const count = db
    .prepare(`SELECT COUNT(*) as c FROM user_flow_forms WHERE team_id = ?`)
    .get(teamId) as { c: number };
  if (count.c > 0) return;

  const t = nowIso();
  db.prepare(
    `INSERT INTO user_flow_forms
      (id, created_by, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at, team_id)
     VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?)`,
  ).run(
    nanoid(),
    actorUserId,
    "快速确认 · 30 秒",
    "快速确认：预填可直接提交，也可改完再继续。",
    "discovery",
    "before",
    JSON.stringify(defaultUserFormQuestions()),
    t,
    t,
    teamId,
  );
}

/** 兼容：按用户当前活跃团队初始化 */
export function ensureUserFlowForms(userId: string) {
  if (!userId) return;
  ensureTeamFlowForms(getActiveTeamId(userId), userId);
}

export function listUserFlowForms(userId: string): FlowFormDefinition[] {
  const tid = getActiveTeamId(userId);
  ensureTeamFlowForms(tid, userId);
  const rows = getDb()
    .prepare(
      `SELECT * FROM user_flow_forms WHERE team_id = ?
       ORDER BY sort_order ASC, created_at ASC`,
    )
    .all(tid) as UserFormRow[];
  return rows.map(rowToForm);
}

export function createUserFlowForm(
  userId: string,
  input: {
    title: string;
    description?: string;
    attachNodeId: string;
    position: "before" | "after";
    enabled?: boolean;
    sortOrder?: number;
    questions: FormQuestion[];
  },
): FlowFormDefinition {
  const tid = getActiveTeamId(userId);
  ensureTeamFlowForms(tid, userId);
  const title = String(input.title || "").trim();
  if (!title) throw new Error("请填写表单标题");
  if (!getFlowNode(input.attachNodeId)) {
    throw new Error("挂载节点无效");
  }
  if (input.position !== "before" && input.position !== "after") {
    throw new Error("position 必须是 before 或 after");
  }
  if (!Array.isArray(input.questions) || input.questions.length === 0) {
    throw new Error("至少添加一个问题");
  }
  if (input.questions.length > 8) {
    throw new Error("单表最多 8 个问题");
  }
  const id = nanoid();
  const t = nowIso();
  getDb()
    .prepare(
      `INSERT INTO user_flow_forms
        (id, created_by, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at, team_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      userId,
      title,
      String(input.description || "").trim(),
      input.attachNodeId,
      input.position,
      input.enabled === false ? 0 : 1,
      Number(input.sortOrder ?? 0),
      JSON.stringify(input.questions),
      t,
      t,
      tid,
    );
  return listUserFlowForms(userId).find((f) => f.id === id)!;
}

export function updateUserFlowForm(
  userId: string,
  formId: string,
  input: {
    title?: string;
    description?: string;
    attachNodeId?: string;
    position?: "before" | "after";
    enabled?: boolean;
    sortOrder?: number;
    questions?: FormQuestion[];
  },
): FlowFormDefinition {
  const tid = getActiveTeamId(userId);
  const existing = listUserFlowForms(userId).find((f) => f.id === formId);
  if (!existing) throw new Error("表单不存在");
  if (input.attachNodeId && !getFlowNode(input.attachNodeId)) {
    throw new Error("挂载节点无效");
  }
  if (
    input.position &&
    input.position !== "before" &&
    input.position !== "after"
  ) {
    throw new Error("position 必须是 before 或 after");
  }
  if (input.questions) {
    if (!Array.isArray(input.questions) || input.questions.length === 0) {
      throw new Error("至少添加一个问题");
    }
    if (input.questions.length > 8) {
      throw new Error("单表最多 8 个问题");
    }
  }
  const t = nowIso();
  getDb()
    .prepare(
      `UPDATE user_flow_forms SET
         title = COALESCE(?, title),
         description = COALESCE(?, description),
         attach_node_id = COALESCE(?, attach_node_id),
         position = COALESCE(?, position),
         enabled = COALESCE(?, enabled),
         sort_order = COALESCE(?, sort_order),
         questions_json = COALESCE(?, questions_json),
         updated_at = ?
       WHERE id = ? AND team_id = ?`,
    )
    .run(
      input.title?.trim() ?? null,
      input.description != null ? String(input.description).trim() : null,
      input.attachNodeId ?? null,
      input.position ?? null,
      input.enabled == null ? null : input.enabled ? 1 : 0,
      input.sortOrder == null ? null : Number(input.sortOrder),
      input.questions ? JSON.stringify(input.questions) : null,
      t,
      formId,
      tid,
    );
  return listUserFlowForms(userId).find((f) => f.id === formId)!;
}

export function deleteUserFlowForm(userId: string, formId: string) {
  const tid = getActiveTeamId(userId);
  const r = getDb()
    .prepare(`DELETE FROM user_flow_forms WHERE id = ? AND team_id = ?`)
    .run(formId, tid);
  if (r.changes === 0) throw new Error("表单不存在");
}

/** 新建项目时：从当前团队模版复制 */
export function seedProjectFormsFromUser(projectId: string, userId: string) {
  const db = getDb();
  const existing = db
    .prepare(`SELECT COUNT(*) as c FROM flow_forms WHERE project_id = ?`)
    .get(projectId) as { c: number };
  if (existing.c > 0) return;

  const tid = getActiveTeamId(userId);
  ensureTeamFlowForms(tid, userId);
  const templates = listUserFlowForms(userId);
  const t = nowIso();
  for (const form of templates) {
    db.prepare(
      `INSERT INTO flow_forms
        (id, project_id, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      nanoid(),
      projectId,
      form.title,
      form.description,
      form.attachNodeId,
      form.position,
      form.enabled ? 1 : 0,
      form.sortOrder,
      JSON.stringify(form.questions),
      t,
      t,
    );
  }
}

export function listFlowNodes() {
  return FLOW_NODES;
}

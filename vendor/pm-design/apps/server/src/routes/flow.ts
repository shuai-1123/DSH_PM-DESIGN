import { Router } from "express";
import { nanoid } from "nanoid";
import { authMiddleware, requireProjectRole } from "../auth.js";
import { addActivity } from "../activity.js";
import { getDb, nowIso } from "../db.js";
import { FLOW_NODES, getFlowNode, type FlowNodeId } from "../workflow/nodes.js";
import {
  formatFormAnswers,
  type FlowFormDefinition,
  type FormAnswersMap,
  type FormQuestion,
} from "../workflow/formTypes.js";
import { seedDefaultFlowForms } from "../workflow/seed.js";
import type { AgentId } from "../agents/settings.js";

export const flowRouter = Router({ mergeParams: true });
flowRouter.use(authMiddleware);

type FormRow = {
  id: string;
  project_id: string;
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

function rowToForm(row: FormRow): FlowFormDefinition {
  return {
    id: row.id,
    projectId: row.project_id,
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

function listForms(projectId: string): FlowFormDefinition[] {
  seedDefaultFlowForms(projectId);
  const rows = getDb()
    .prepare(
      `SELECT * FROM flow_forms WHERE project_id = ?
       ORDER BY sort_order ASC, created_at ASC`,
    )
    .all(projectId) as FormRow[];
  return rows.map(rowToForm);
}

flowRouter.get(
  "/nodes",
  requireProjectRole("owner", "editor", "viewer"),
  (_req, res) => {
    res.json({ nodes: FLOW_NODES });
  },
);

flowRouter.get(
  "/forms",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    res.json({ forms: listForms(req.params.projectId) });
  },
);

flowRouter.post("/forms", requireProjectRole("owner", "editor"), (req, res) => {
  const title = String(req.body?.title || "").trim();
  const description = String(req.body?.description || "").trim();
  const attachNodeId = String(req.body?.attachNodeId || "");
  const position = String(req.body?.position || "before") as "before" | "after";
  const questions = (req.body?.questions || []) as FormQuestion[];
  const enabled = req.body?.enabled !== false;
  const sortOrder = Number(req.body?.sortOrder ?? 0);

  if (!title) return res.status(400).json({ error: "请填写表单标题" });
  if (!getFlowNode(attachNodeId)) {
    return res.status(400).json({ error: "挂载节点无效" });
  }
  if (position !== "before" && position !== "after") {
    return res.status(400).json({ error: "position 必须是 before 或 after" });
  }
  if (!Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: "至少添加一个问题" });
  }
  if (questions.length > 8) {
    return res.status(400).json({ error: "单表最多 8 个问题" });
  }

  const id = nanoid();
  const t = nowIso();
  getDb()
    .prepare(
      `INSERT INTO flow_forms
        (id, project_id, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      req.params.projectId,
      title,
      description,
      attachNodeId,
      position,
      enabled ? 1 : 0,
      sortOrder,
      JSON.stringify(questions),
      t,
      t,
    );
  addActivity(req.params.projectId, req.user!.id, "创建流程表单", title);
  const form = listForms(req.params.projectId).find((f) => f.id === id)!;
  res.status(201).json({ form });
});

flowRouter.put(
  "/forms/:formId",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const row = getDb()
      .prepare(`SELECT * FROM flow_forms WHERE id = ? AND project_id = ?`)
      .get(req.params.formId, req.params.projectId) as FormRow | undefined;
    if (!row) return res.status(404).json({ error: "表单不存在" });

    const title = String(req.body?.title ?? row.title).trim();
    const description = String(req.body?.description ?? row.description);
    const attachNodeId = String(req.body?.attachNodeId ?? row.attach_node_id);
    const position = String(req.body?.position ?? row.position) as "before" | "after";
    const questions = (req.body?.questions ??
      JSON.parse(row.questions_json)) as FormQuestion[];
    const enabled =
      req.body?.enabled === undefined ? Boolean(row.enabled) : Boolean(req.body.enabled);
    const sortOrder = Number(req.body?.sortOrder ?? row.sort_order);

    if (!title) return res.status(400).json({ error: "请填写表单标题" });
    if (!getFlowNode(attachNodeId)) {
      return res.status(400).json({ error: "挂载节点无效" });
    }
    if (position !== "before" && position !== "after") {
      return res.status(400).json({ error: "position 无效" });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: "至少添加一个问题" });
    }

    const t = nowIso();
    getDb()
      .prepare(
        `UPDATE flow_forms SET
          title = ?, description = ?, attach_node_id = ?, position = ?,
          enabled = ?, sort_order = ?, questions_json = ?, updated_at = ?
         WHERE id = ? AND project_id = ?`,
      )
      .run(
        title,
        description,
        attachNodeId,
        position,
        enabled ? 1 : 0,
        sortOrder,
        JSON.stringify(questions),
        t,
        req.params.formId,
        req.params.projectId,
      );
    addActivity(req.params.projectId, req.user!.id, "更新流程表单", title);
    const form = listForms(req.params.projectId).find((f) => f.id === req.params.formId)!;
    res.json({ form });
  },
);

flowRouter.delete(
  "/forms/:formId",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const result = getDb()
      .prepare(`DELETE FROM flow_forms WHERE id = ? AND project_id = ?`)
      .run(req.params.formId, req.params.projectId);
    if (result.changes === 0) return res.status(404).json({ error: "表单不存在" });
    addActivity(req.params.projectId, req.user!.id, "删除流程表单", req.params.formId);
    res.json({ ok: true });
  },
);

type RunRow = {
  id: string;
  project_id: string;
  status: string;
  current_node_id: string;
  current_phase: string;
  brief: string;
  agent: string;
  answers_json: string;
  created_by: string;
  created_at: string;
  updated_at: string;
};

function parseAnswers(json: string): Record<string, FormAnswersMap> {
  try {
    return JSON.parse(json || "{}") as Record<string, FormAnswersMap>;
  } catch {
    return {};
  }
}

function runToDto(row: RunRow, forms: FlowFormDefinition[]) {
  const answersByForm = parseAnswers(row.answers_json);
  const nodeIndex = FLOW_NODES.findIndex((n) => n.id === row.current_node_id);
  const node = FLOW_NODES[Math.max(0, nodeIndex)] || FLOW_NODES[0];
  const phase = row.current_phase === "after" ? "after" : "before";

  const pendingForms = forms.filter(
    (f) =>
      f.enabled &&
      f.attachNodeId === node.id &&
      f.position === phase &&
      !answersByForm[f.id],
  );

  const answersText = forms
    .filter((f) => answersByForm[f.id])
    .map((f) =>
      formatFormAnswers(f.id, f.title, f.questions, answersByForm[f.id]),
    )
    .join("\n\n");

  return {
    run: {
      id: row.id,
      projectId: row.project_id,
      status: row.status,
      currentNodeId: node.id,
      currentPhase: phase,
      brief: row.brief,
      agent: row.agent,
      answersByForm,
      answersText,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
    node,
    pendingForms,
    nodes: FLOW_NODES,
  };
}

function advanceRun(row: RunRow, forms: FlowFormDefinition[]): RunRow {
  let nodeIndex = FLOW_NODES.findIndex((n) => n.id === row.current_node_id);
  if (nodeIndex < 0) nodeIndex = 0;
  let phase: "before" | "after" =
    row.current_phase === "after" ? "after" : "before";
  const answersByForm = parseAnswers(row.answers_json);

  const hasPending = (nIdx: number, p: "before" | "after") =>
    forms.some(
      (f) =>
        f.enabled &&
        f.attachNodeId === FLOW_NODES[nIdx].id &&
        f.position === p &&
        !answersByForm[f.id],
    );

  // 当前相位若仍有未答表单，不前进
  if (hasPending(nodeIndex, phase)) return row;

  if (phase === "before") {
    // 执行节点动作由前端触发；服务端只推进相位
    phase = "after";
    if (hasPending(nodeIndex, "after")) {
      return { ...row, current_phase: "after" };
    }
    // after 也无表单 → 下一节点 before
    nodeIndex += 1;
    phase = "before";
  } else {
    nodeIndex += 1;
    phase = "before";
  }

  if (nodeIndex >= FLOW_NODES.length) {
    return {
      ...row,
      status: "completed",
      current_node_id: FLOW_NODES[FLOW_NODES.length - 1].id,
      current_phase: "after",
    };
  }

  // 跳过没有挂表单且动作为 none 的纯空节点？不跳过——前端仍展示节点并点「继续」
  return {
    ...row,
    current_node_id: FLOW_NODES[nodeIndex].id,
    current_phase: phase,
  };
}

flowRouter.get(
  "/run/active",
  requireProjectRole("owner", "editor", "viewer"),
  (req, res) => {
    const forms = listForms(req.params.projectId);
    const row = getDb()
      .prepare(
        `SELECT * FROM flow_runs
         WHERE project_id = ? AND status = 'active'
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(req.params.projectId) as RunRow | undefined;
    if (!row) return res.json({ run: null, nodes: FLOW_NODES, forms });
    res.json({ ...runToDto(row, forms), forms });
  },
);

flowRouter.post("/run", requireProjectRole("owner", "editor"), (req, res) => {
  const brief = String(req.body?.brief || "").trim();
  const agent = String(req.body?.agent || "demo") as AgentId;
  if (!brief) return res.status(400).json({ error: "请先填写 Brief" });
  if (!["hermes", "codex", "cursor", "harness", "codebuddy", "openclaw", "demo"].includes(agent)) {
    return res.status(400).json({ error: "不支持的 Agent" });
  }

  // 结束旧 run
  getDb()
    .prepare(
      `UPDATE flow_runs SET status = 'aborted', updated_at = ?
       WHERE project_id = ? AND status = 'active'`,
    )
    .run(nowIso(), req.params.projectId);

  const forms = listForms(req.params.projectId);
  const id = nanoid();
  const t = nowIso();
  let row: RunRow = {
    id,
    project_id: req.params.projectId,
    status: "active",
    current_node_id: "brief" as FlowNodeId,
    current_phase: "before",
    brief,
    agent,
    answers_json: "{}",
    created_by: req.user!.id,
    created_at: t,
    updated_at: t,
  };

  getDb()
    .prepare(
      `INSERT INTO flow_runs
        (id, project_id, status, current_node_id, current_phase, brief, agent, answers_json, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      row.id,
      row.project_id,
      row.status,
      row.current_node_id,
      row.current_phase,
      row.brief,
      row.agent,
      row.answers_json,
      row.created_by,
      row.created_at,
      row.updated_at,
    );

  // brief 节点 before 若无表单，自动推进到可填位置
  row = autoSkipEmpty(row, forms);
  persistRun(row);
  addActivity(req.params.projectId, req.user!.id, "开始流程运行", brief.slice(0, 40));
  res.status(201).json(runToDto(row, forms));
});

/**
 * 自动跳过「当前相位无待填表单」的空步。
 * 停在：有待填表单，或节点 before 且需要执行 action（生成 PRD/原型等）。
 */
function autoSkipEmpty(row: RunRow, forms: FlowFormDefinition[]): RunRow {
  let guard = 0;
  let cur = { ...row };
  while (guard++ < 40 && cur.status === "active") {
    const dto = runToDto(cur, forms);
    if (dto.pendingForms.length > 0) return cur;

    // 需要前端执行 AI / 打版本提示：停在 before
    if (dto.node.action !== "none" && dto.run.currentPhase === "before") {
      return cur;
    }

    const next = advanceRun(cur, forms);
    if (
      next.status === "completed" ||
      (next.current_node_id === cur.current_node_id &&
        next.current_phase === cur.current_phase)
    ) {
      return { ...next, updated_at: nowIso() };
    }
    cur = { ...next, updated_at: nowIso() };
  }
  return cur;
}

function persistRun(row: RunRow) {
  getDb()
    .prepare(
      `UPDATE flow_runs SET
        status = ?, current_node_id = ?, current_phase = ?,
        brief = ?, agent = ?, answers_json = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(
      row.status,
      row.current_node_id,
      row.current_phase,
      row.brief,
      row.agent,
      row.answers_json,
      row.updated_at || nowIso(),
      row.id,
    );
}

flowRouter.post(
  "/run/:runId/answer",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const row = getDb()
      .prepare(`SELECT * FROM flow_runs WHERE id = ? AND project_id = ?`)
      .get(req.params.runId, req.params.projectId) as RunRow | undefined;
    if (!row || row.status !== "active") {
      return res.status(404).json({ error: "没有进行中的流程" });
    }
    const formId = String(req.body?.formId || "");
    const answers = (req.body?.answers || {}) as FormAnswersMap;
    const skipped = Boolean(req.body?.skipped);
    const forms = listForms(req.params.projectId);
    const form = forms.find((f) => f.id === formId);
    if (!form) return res.status(404).json({ error: "表单不存在" });

    if (!skipped) {
      for (const q of form.questions) {
        if (!q.required) continue;
        const v = answers[q.id];
        const empty =
          v === undefined ||
          v === "" ||
          (Array.isArray(v) && v.length === 0);
        if (empty) {
          return res.status(400).json({ error: `请填写：${q.label}` });
        }
      }
    }

    const answersByForm = parseAnswers(row.answers_json);
    answersByForm[formId] = skipped ? {} : answers;
    let next: RunRow = {
      ...row,
      answers_json: JSON.stringify(answersByForm),
      updated_at: nowIso(),
    };

    // 若当前相位所有表单已答完，推进
    const dto = runToDto(next, forms);
    if (dto.pendingForms.length === 0) {
      // 停在节点 before 且有动作时，先不跳过动作——由 continue/action-done 推进
      if (!(dto.node.action !== "none" && dto.run.currentPhase === "before")) {
        next = autoSkipEmpty(
          { ...advanceRun(next, forms), updated_at: nowIso() },
          forms,
        );
      }
    }

    persistRun(next);
    addActivity(
      req.params.projectId,
      req.user!.id,
      skipped ? "跳过流程表单" : "提交流程表单",
      form.title,
    );
    res.json(runToDto(next, forms));
  },
);

/** 节点动作完成后调用（如 AI 生成结束），进入 after / 下一节点 */
flowRouter.post(
  "/run/:runId/action-done",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const row = getDb()
      .prepare(`SELECT * FROM flow_runs WHERE id = ? AND project_id = ?`)
      .get(req.params.runId, req.params.projectId) as RunRow | undefined;
    if (!row || row.status !== "active") {
      return res.status(404).json({ error: "没有进行中的流程" });
    }
    const forms = listForms(req.params.projectId);
    let next: RunRow = {
      ...row,
      current_phase: "after",
      updated_at: nowIso(),
    };
    next = autoSkipEmpty(next, forms);
    // after 无表单则继续推进
    if (runToDto(next, forms).pendingForms.length === 0) {
      next = autoSkipEmpty(
        { ...advanceRun(next, forms), updated_at: nowIso() },
        forms,
      );
    }
    persistRun(next);
    res.json(runToDto(next, forms));
  },
);

/** 无动作节点点「继续」 */
flowRouter.post(
  "/run/:runId/continue",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    const row = getDb()
      .prepare(`SELECT * FROM flow_runs WHERE id = ? AND project_id = ?`)
      .get(req.params.runId, req.params.projectId) as RunRow | undefined;
    if (!row || row.status !== "active") {
      return res.status(404).json({ error: "没有进行中的流程" });
    }
    const forms = listForms(req.params.projectId);
    const dto = runToDto(row, forms);
    if (dto.pendingForms.length > 0) {
      return res.status(400).json({ error: "请先完成当前表单" });
    }
    let next = advanceRun(row, forms);
    next = { ...next, updated_at: nowIso() };
    next = autoSkipEmpty(next, forms);
    persistRun(next);
    res.json(runToDto(next, forms));
  },
);

flowRouter.post(
  "/run/:runId/abort",
  requireProjectRole("owner", "editor"),
  (req, res) => {
    getDb()
      .prepare(
        `UPDATE flow_runs SET status = 'aborted', updated_at = ? WHERE id = ? AND project_id = ?`,
      )
      .run(nowIso(), req.params.runId, req.params.projectId);
    res.json({ ok: true });
  },
);

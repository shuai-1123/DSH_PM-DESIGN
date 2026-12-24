import { nanoid } from "nanoid";
import { getDb, nowIso } from "../db.js";
import type { FormQuestion } from "./formTypes.js";

/** 新项目默认挂一个「快速确认」表单在 discovery 节点前（对齐 OD Quick brief） */
export function seedDefaultFlowForms(projectId: string) {
  const db = getDb();
  const existing = db
    .prepare(`SELECT COUNT(*) as c FROM flow_forms WHERE project_id = ?`)
    .get(projectId) as { c: number };
  if (existing.c > 0) return;

  const questions: FormQuestion[] = [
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

  const t = nowIso();
  db.prepare(
    `INSERT INTO flow_forms
      (id, project_id, title, description, attach_node_id, position, enabled, sort_order, questions_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)`,
  ).run(
    nanoid(),
    projectId,
    "快速确认 · 30 秒",
    "快速确认：预填可直接提交，也可改完再继续。",
    "discovery",
    "before",
    JSON.stringify(questions),
    t,
    t,
  );
}

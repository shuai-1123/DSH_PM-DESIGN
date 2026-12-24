import type { DocType } from "./questionFormParse";

/** 对话 / 右侧预览等面向用户的文档名称（内部 type 仍为 requirements） */
export const DOC_DISPLAY_LABELS: Record<DocType, string> = {
  requirements: "需求分析",
  prd: "PRD",
  prototype: "原型",
};

export const PIPELINE_MODE_LABELS: Record<string, string> = {
  clarify_pipeline: "澄清需求 → 需求分析 → PRD → 原型",
  full_pipeline: "需求分析 → PRD → 原型",
  req_only: "只要需求分析",
  prd_from_brief: "需求分析 → PRD（不生成原型）",
  proto_only: "只需画原型",
};

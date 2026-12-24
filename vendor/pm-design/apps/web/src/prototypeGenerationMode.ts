/**
 * 前端：原型生成模式（与服务端 prototypeGenerationMode 对齐）
 */

export type PrototypeGenerationMode = "library" | "components" | "free";

export const DEFAULT_PROTOTYPE_GENERATION_MODE: PrototypeGenerationMode =
  "free";

export const PROTOTYPE_GENERATION_MODE_OPTIONS: Array<{
  value: PrototypeGenerationMode;
  label: string;
  help: string;
}> = [
  {
    value: "components",
    label: "用系统组件生成",
    help: "优先用查询/列表/表单等已有组件；没有对应组件时自动改用 AI 自由生成",
  },
  {
    value: "free",
    label: "AI自由生成",
    help: "由 AI 直接画 HTML；在工作室里会覆盖当前选中的影响范围并刷新左侧预览",
  },
];

export function generationModeLabel(mode: PrototypeGenerationMode): string {
  if (mode === "free") return "AI自由生成";
  if (mode === "library") return "用已有原型库生成";
  return "用系统组件生成";
}

export function formatGenerationModeBlock(
  mode: PrototypeGenerationMode,
): string {
  return `【生成模式】generationMode=${mode}（${generationModeLabel(mode)}）`;
}

export function normalizePrototypeGenerationMode(
  raw: unknown,
): PrototypeGenerationMode {
  const s = String(raw || "")
    .trim()
    .toLowerCase();
  if (s === "free" || /自由/.test(String(raw || ""))) return "free";
  if (s === "library" || /原型库|已有原型/.test(String(raw || ""))) {
    return "library";
  }
  return "components";
}

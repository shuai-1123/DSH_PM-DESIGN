export type QuestionType =
  | "radio"
  | "checkbox"
  | "select"
  | "text"
  | "textarea"
  | "switch";

export type FormOption = { label: string; value: string };

export type FormQuestion = {
  id: string;
  label: string;
  type: QuestionType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: FormOption[];
  optionsByScope?: Record<string, FormOption[]>;
  defaultValue?: string | string[] | boolean;
  maxSelections?: number;
  allowCustom?: boolean;
  designDefaultsByScope?: Record<string, {platform: "web" | "mobile"; hasPrototype: boolean}>;
  lockedModesByScope?: Record<string, "free" | "components">;
};

export type FlowForm = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  attachNodeId: string;
  position: "before" | "after";
  enabled: boolean;
  sortOrder: number;
  questions: FormQuestion[];
};

export type FlowNode = {
  id: string;
  label: string;
  description: string;
  action: "none" | "generate_prd" | "generate_prototype" | "snapshot_hint";
};

export type FormAnswersMap = Record<string, string | string[] | boolean>;

export type FlowRunState = {
  run: {
    id: string;
    projectId: string;
    status: string;
    currentNodeId: string;
    currentPhase: "before" | "after";
    brief: string;
    agent: string;
    answersByForm: Record<string, FormAnswersMap>;
    answersText: string;
  };
  node: FlowNode;
  pendingForms: FlowForm[];
  nodes: FlowNode[];
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  radio: "单选",
  checkbox: "多选",
  select: "下拉",
  text: "单行文本",
  textarea: "多行文本",
  switch: "开关",
};

export function newQuestion(type: QuestionType = "radio"): FormQuestion {
  const id = `q_${Math.random().toString(36).slice(2, 8)}`;
  const base: FormQuestion = {
    id,
    label: "新问题",
    type,
    required: false,
  };
  if (type === "radio" || type === "checkbox" || type === "select") {
    base.options = [
      { label: "选项 A", value: "a" },
      { label: "选项 B", value: "b" },
    ];
    base.defaultValue = type === "checkbox" ? ["a"] : "a";
  }
  if (type === "switch") base.defaultValue = true;
  return base;
}

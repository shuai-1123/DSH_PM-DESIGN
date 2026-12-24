export type QuestionType =
  | "radio"
  | "checkbox"
  | "select"
  | "text"
  | "textarea"
  | "switch";

export type FormOption = {
  label: string;
  value: string;
};

export type FormQuestion = {
  id: string;
  label: string;
  type: QuestionType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: FormOption[];
  defaultValue?: string | string[] | boolean;
  maxSelections?: number;
  allowCustom?: boolean;
};

export type FlowFormDefinition = {
  id: string;
  projectId: string;
  title: string;
  description: string;
  /** 挂载到哪个流程节点 */
  attachNodeId: string;
  /** 节点前 / 节点后 */
  position: "before" | "after";
  enabled: boolean;
  sortOrder: number;
  questions: FormQuestion[];
  createdAt: string;
  updatedAt: string;
};

export type FormAnswersMap = Record<string, string | string[] | boolean>;

/** 序列化成 Agent 可读的 [form answers — id] 文本（对齐 OD） */
export function formatFormAnswers(
  formId: string,
  title: string,
  questions: FormQuestion[],
  answers: FormAnswersMap,
): string {
  const lines = [`[form answers — ${formId}]`, `表单：${title}`];
  for (const q of questions) {
    const v = answers[q.id];
    let display: string;
    if (Array.isArray(v)) {
      display = v.length
        ? v
            .map((value) => {
              const opt = q.options?.find((o) => o.value === value || o.label === value);
              if (!opt) return String(value);
              return opt.value === opt.label
                ? opt.label
                : `${opt.label} [value: ${opt.value}]`;
            })
            .join(", ")
        : "(skipped)";
    } else if (typeof v === "boolean") {
      display = v ? "是" : "否";
    } else if (typeof v === "string" && v.trim()) {
      const opt = q.options?.find((o) => o.value === v || o.label === v);
      display = opt
        ? opt.value === opt.label
          ? opt.label
          : `${opt.label} [value: ${opt.value}]`
        : v.trim();
    } else {
      display = "(skipped)";
    }
    lines.push(`- ${q.label}: ${display}`);
  }
  return lines.join("\n");
}

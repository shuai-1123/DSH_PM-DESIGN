import type { DocType } from "../questionFormParse";
import { DOC_DISPLAY_LABELS } from "../docLabels";
import type { SkillTemplateKind } from "../skillTypes";
import { SkillTemplatePicker } from "./SkillTemplatePicker";
import { useState } from "react";

type Props = {
  selectedAgent?: string;
  type: DocType;
  projectId: string;
  onOpen: () => void;
  onNext?: Array<{
    label: string;
    icon?: string;
    templateKind?: SkillTemplateKind;
    onClick: (templateId?: string) => void;
  }>;
  canNext?: boolean;
};

/** 对话内仅提示产物已就绪，编辑在右侧预览 / 原型页完成 */
export function DocReadyCard({ selectedAgent, projectId, type, onOpen, onNext, canNext }: Props) {
  const [templateIds, setTemplateIds] = useState<Record<string, string>>({});
  const [templateNames, setTemplateNames] = useState<Record<string, string>>({});
  const openLabel =
    type === "prototype" ? "进入原型预览页" : "在右侧打开";
  const openDesc =
    type === "prototype"
      ? "左侧原型、右侧 PRD，可继续对话"
      : "在右侧预览与修改，这里只做下一步";

  return (
    <div className="inline-form-card doc-card">
      <button type="button" className="doc-ready-open" onClick={onOpen}>
        <div className="inline-form-head">
          <h2 className="inline-form-title">{DOC_DISPLAY_LABELS[type]} 已生成</h2>
          <p className="inline-form-desc">{openDesc}</p>
        </div>
        <div className="inline-form-row">
          <span className="inline-form-row-icon" aria-hidden>
            ◫
          </span>
          <span className="inline-form-row-label">{openLabel}</span>
          <span className="inline-form-row-chevron">›</span>
        </div>
      </button>

      {onNext?.length ? (
        <div className="inline-form-options" style={{ marginTop: 6 }}>
          {onNext.map((item) => {
            const templateId = templateIds[item.label] || "";
            return <div key={item.label} className="doc-ready-next-with-skill">
              {item.templateKind ? <SkillTemplatePicker agent={selectedAgent} projectId={projectId} kind={item.templateKind} value={templateId} onChange={(id) => setTemplateIds((all) => ({ ...all, [item.label]: id }))} onSelectedNameChange={(name) => setTemplateNames((all) => all[item.label] === name ? all : ({ ...all, [item.label]: name }))} disabled={!canNext} label={`${item.templateKind === "prd" ? "PRD" : "原型"} Skill`} /> : null}
              <button type="button" className="inline-form-row" disabled={!canNext || Boolean(item.templateKind && !templateId)} onClick={() => item.onClick(templateId || undefined)}>
                <span className="inline-form-row-icon">{item.icon || "›"}</span><span className="inline-form-row-label">{item.label}{item.templateKind && templateNames[item.label] ? <small className="doc-ready-skill-name">Skill：{templateNames[item.label]}</small> : null}</span><span className="inline-form-row-chevron">›</span>
              </button>
            </div>;
          })}
        </div>
      ) : null}
    </div>
  );
}

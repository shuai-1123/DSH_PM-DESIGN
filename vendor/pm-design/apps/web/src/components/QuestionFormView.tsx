import {FREE_PROTOTYPE_DESIGN_ID} from '../../../shared/prototypeFreeDesign';
import './ConversationForm.css';
import {SkillTemplatePicker} from './SkillTemplatePicker';
import {supportsReasoningMode} from '../../../shared/reasoningModes';
import {withReasoningMode} from "../questionFormReasoning";
import { Fragment, useEffect, useMemo, useState } from "react";
import type { FlowForm, FormAnswersMap } from "../flowTypes";
import {
  withProjectScopeCreation,
  projectScopeCreationAnswers,
  isMultiSelectQuestion,
  prototypeQuestionForScopes,
  changeScopeAnswers,
  selectedValues,
  customAnswerOption,
  resolveCustomAnswers,
  noActionOption,
  withClarificationChoices,
} from "../questionFormAnswers";

type Props = {
  initialSkillTemplateId?:string;
  selectedAgent?: string;
  form: FlowForm;
  canEdit: boolean;
  onSubmit: (answers: FormAnswersMap) => void;
  onCompleteClarification?: (answers: FormAnswersMap) => void;
  onSkip?: () => void;
  busy?: boolean;
  /** inline：嵌在对话气泡内；panel：侧栏 */
  variant?: "inline" | "panel";
  onAnswersChange?: (answers: FormAnswersMap) => void;
};

export function QuestionFormView({
  form: sourceForm,
  selectedAgent,
  initialSkillTemplateId,
  canEdit,
  onSubmit,
  onCompleteClarification,
  onSkip,
  busy,
  variant = "panel",
  onAnswersChange,
}: Props) {
  const showReasoningMode = supportsReasoningMode(selectedAgent);
  const baseForm = useMemo(() => withReasoningMode(withClarificationChoices(sourceForm),selectedAgent), [sourceForm,selectedAgent]);
  // 同类表单会连续出现，不能只按固定 change_scope ID 初始化。
  const sourceFormKey = JSON.stringify(sourceForm);
  const [answers, setAnswers] = useState<FormAnswersMap>({});
  const form = useMemo(()=>withProjectScopeCreation(baseForm,answers),[baseForm,answers.newScopes]);
  useEffect(()=>{if(showReasoningMode)setAnswers(previous=>({...previous,reasoningMode:previous.reasoningMode || "light"}));},[showReasoningMode]);
  const [error, setError] = useState("");
  const [prototypeSkillId,setPrototypeSkillId]=useState(initialSkillTemplateId||FREE_PROTOTYPE_DESIGN_ID);
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    const init: FormAnswersMap = {};
    for (const q of form.questions) {
      if (q.defaultValue !== undefined) init[q.id] = q.defaultValue;
      else if (q.type === "checkbox") init[q.id] = [];
      else if (isMultiSelectQuestion(q)) {
        init[q.id] = [];
      } else if (q.type === "switch") init[q.id] = false;
      else init[q.id] = "";
    }
    setAnswers(init);
    setPrototypeSkillId(initialSkillTemplateId||FREE_PROTOTYPE_DESIGN_ID);
    setCustomAnswers({});
    setError("");
  }, [form.id, sourceFormKey]);

  useEffect(() => {
    onAnswersChange?.(answers);
  }, [answers, onAnswersChange]);

  const modeQuestion = form.questions.find(q => q.id === "generationMode");
  const selectedScopeNames = selectedValues(answers.scopes);
  const design = selectedScopeNames.map(title => modeQuestion?.designDefaultsByScope?.[title]);
  const targetPlatforms = [...new Set(design.map(item=>item?.platform||"web"))];
  const targetPlatform = targetPlatforms[0] || "web";
  const selectedModes = [...new Set(selectedValues(answers.scopes).map(title => modeQuestion?.lockedModesByScope?.[title]).filter(Boolean))];
  const lockedMode = selectedModes[0];
  useEffect(() => {
    if (lockedMode) setAnswers(prev => prev.generationMode === lockedMode ? prev : { ...prev, generationMode: lockedMode });
  }, [lockedMode]);

  function setValue(id: string, value: string | string[] | boolean) {
    setAnswers((prev) => {
      if(id === "newScopes" && typeof value === "string")return projectScopeCreationAnswers(baseForm,prev,value);
      const question = form.questions.find(q => q.id === id);
      const none = question && noActionOption(form, question);
      if (none && Array.isArray(value) && value.includes(none.value)) {
        value = selectedValues(prev[id]).includes(none.value) && value.length > 1
          ? value.filter(item => item !== none.value)
          : [none.value];
      }
      return id === "scopes" && typeof value !== "boolean"
        ? changeScopeAnswers(form, prev, value)
        : { ...prev, [id]: value };
    });
  }

  function toggleCheckbox(id: string, value: string, max?: number) {
    let cur = Array.isArray(answers[id]) ? ([...answers[id]] as string[]) : [];
    const question = form.questions.find(q => q.id === id);
    const none = question && noActionOption(form, question);
    if (none && value !== none.value) cur = cur.filter(item => item !== none.value);
    if (none && value === none.value && !cur.includes(value)) {
      setValue(id, [value]);
      return;
    }
    const idx = cur.indexOf(value);
    if (idx >= 0) cur.splice(idx, 1);
    else {
      if (max && cur.length >= max) return;
      cur.push(value);
    }
    setValue(id, cur);
  }

  function submit(completeClarification = false) {
    setError("");
    const effectiveAnswers = {...answers};
    if(form.id === "change_scope" && showReasoningMode)effectiveAnswers.reasoningMode ||= "light";
    else delete effectiveAnswers.reasoningMode;
    let normalizedAnswers: FormAnswersMap;
    try {
      normalizedAnswers = resolveCustomAnswers(form, effectiveAnswers, customAnswers);
    } catch (error) {
      setError(error instanceof Error ? error.message : "请填写其他内容");
      return;
    }
    if (selectedModes.length > 1 && answers.changeTarget !== "prd_only") {
      setError("所选影响范围的绘制模式不同，请分别提交修改");
      return;
    }
    if (lockedMode) normalizedAnswers.generationMode = lockedMode;
    if (form.id === "change_scope") {
      // Scope ownership is the edit boundary; stale page defaults must not narrow it.
      normalizedAnswers.prototypeSurfaceIds = [];
    }
    for (const q of form.questions) {
      if (completeClarification) continue;
      if (form.id === "change_scope" && q.id === "prototypeSurfaceIds") continue;
      if (!q.required) continue;
      const v = answers[q.id];
      const empty =
        v === undefined ||
        v === "" ||
        (Array.isArray(v) && v.length === 0);
      if (empty) {
        setError(`请填写：${q.label}`);
        return;
      }
    }
    if (form.id === "change_scope" && answers.changeTarget !== "prd_only") {
      if(!prototypeSkillId){setError('请选择原型 Skill');return;}
      normalizedAnswers.prototypeSkillTemplateId=prototypeSkillId;
      normalizedAnswers.useStyleSkill=false;
      delete normalizedAnswers.prototypeVisualStyle;
    }
    if (completeClarification && onCompleteClarification) {
      onCompleteClarification(normalizedAnswers);
    } else {
      onSubmit(normalizedAnswers);
    }
  }

  const inline = variant === "inline";
  const isChangeScope = form.id === "change_scope";

  return (
    <div
      className={[
        "conversation-form",
        inline ? "inline-form-card" : "panel question-form",
        isChangeScope ? "change-scope-form" : "",
        form.id === "req_clarify" ? "clarification-form" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={inline ? "inline-form-head" : undefined}>
        <h2 className={inline ? "inline-form-title" : undefined}>
          {inline ? form.title || "下一步" : form.title}
        </h2>
        {form.description && !(form.id === "change_scope" && form.description.startsWith("先确认页面影响范围")) ? (
          <p className={inline ? "inline-form-desc" : "meta"}>{form.description}</p>
        ) : null}
      </div>

      {!inline ? (
        <div className="chip" style={{ width: "fit-content" }}>
          挂载：{form.attachNodeId} ·{" "}
          {form.position === "before" ? "节点前" : "节点后"}
        </div>
      ) : null}

      {form.questions.map((q, questionIndex) => {
        if (isChangeScope && q.id === "prototypeSurfaceIds") return null;
        if (isChangeScope) q = prototypeQuestionForScopes(q, selectedScopeNames);
        const otherOption = customAnswerOption(form, q);
        if (otherOption && !q.options?.some(option => option.value === otherOption.value)) {
          q = { ...q, options: [...(q.options ?? []), otherOption] };
        }
        const noneOption = noActionOption(form, q);
        if (noneOption && !q.options?.some(option => option.value === noneOption.value)) {
          q = { ...q, options: [...(q.options ?? []), noneOption] };
        }
        const otherSelected = otherOption && selectedValues(answers[q.id]).includes(otherOption.value);
        const questionLocked = q.id === "generationMode" && Boolean(lockedMode);
        if (q.id === "generationMode" && form.id === "change_scope") {
          q = { ...q, options: q.options?.filter(o => o.value !== "library") };
        }
        const isMultiSelect = isMultiSelectQuestion(q);
        const isScopeMulti =
          q.id === "scopes" ||
          isMultiSelect;
        const isChoiceCards =
          isChangeScope &&
          (q.id === "changeTarget" || q.id === "generationMode");
        return (
        <Fragment key={q.id}>
        <div
          className={[
            inline ? "inline-form-field" : "field",
            isChangeScope ? "change-scope-field" : "",
            isScopeMulti ? "is-scopes" : "",
            isChoiceCards ? "is-choice-cards" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          key={q.id}
        >
          <label>
            {form.id === "req_clarify" ? <span className="clarification-question-number">{questionIndex + 1}</span> : null}
            {(q.required || (isChangeScope && q.id === "prototypeSurfaceIds" && answers.changeTarget !== "prd_only")) ? <span className="question-required-mark" aria-label="必填">*</span> : null}
            {q.label}{questionLocked ? "（已锁定）" : ""}
          </label>
          {q.help && !(isChangeScope && (["generationMode", "prototypeSurfaceIds", "reasoningMode", "userIntent"].includes(q.id) || (q.id === "scopes" && /页面的影响范围|当前仅有一个影响范围/.test(q.help)))) ? <div className="meta change-scope-help">{q.help}</div> : null}

          {q.type === "text" ? (
            <input
              type="text"
              value={String(answers[q.id] ?? "")}
              disabled={!canEdit || questionLocked}
              placeholder={q.placeholder}
              onChange={(e) => setValue(q.id, e.target.value)}
            />
          ) : null}

          {q.type === "textarea" ? (
            <textarea
              value={String(answers[q.id] ?? "")}
              disabled={!canEdit || questionLocked}
              placeholder={q.placeholder}
              onChange={(e) => setValue(q.id, e.target.value)}
            />
          ) : null}

          {q.type === "switch" ? (
            <label className="meta">
              <input
                type="checkbox"
                checked={Boolean(answers[q.id])}
                disabled={!canEdit || questionLocked}
                onChange={(e) => setValue(q.id, e.target.checked)}
              />{" "}
              {Boolean(answers[q.id]) ? "开" : "关"}
            </label>
          ) : null}

          {isChangeScope && q.id === "scopes" && !q.options?.length ? <p className="form-error" role="alert">当前没有可选影响范围。请先创建或恢复左侧范围目录，再重新发送需求；此旧表单无法提交。</p> : null}

          {(q.type === "radio" || q.type === "select") && q.options ? (
            q.type === "select" && isMultiSelect ? (
              // 下拉多选：用可多选列表（选项多时比 Cmd+点原生 select 更清晰）
              inline ? (
                <div className="inline-form-options">
                  {q.options.map((o) => {
                    const selected = Array.isArray(answers[q.id])
                      ? (answers[q.id] as string[]).includes(o.value)
                      : false;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        className={`inline-form-row ${selected ? "selected" : ""}`}
                        disabled={!canEdit || questionLocked}
                        onClick={() =>
                          toggleCheckbox(q.id, o.value, q.maxSelections)
                        }
                      >
                        <span className="inline-form-row-icon" aria-hidden>
                          {selected ? "☑" : "☐"}
                        </span>
                        <span className="inline-form-row-label">{o.label}</span>
                        <span className="inline-form-row-chevron" aria-hidden>
                          ›
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <select
                  multiple
                  className="select-multi"
                  size={Math.min(8, Math.max(3, q.options.length))}
                  value={
                    Array.isArray(answers[q.id])
                      ? (answers[q.id] as string[])
                      : []
                  }
                  disabled={!canEdit || questionLocked}
                  onChange={(e) => {
                    let selected = Array.from(
                      e.target.selectedOptions,
                      (opt) => opt.value,
                    );
                    if (noneOption && selected.includes(noneOption.value)) {
                      selected = selectedValues(answers[q.id]).includes(noneOption.value) && selected.length > 1
                        ? selected.filter(value => value !== noneOption.value)
                        : [noneOption.value];
                    }
                    const max = q.maxSelections;
                    setValue(
                      q.id,
                      max && selected.length > max
                        ? selected.slice(0, max)
                        : selected,
                    );
                  }}
                >
                  {q.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )
            ) : q.type === "select" ? (
              <select
                value={String(answers[q.id] ?? "")}
                disabled={!canEdit || questionLocked}
                onChange={(e) => setValue(q.id, e.target.value)}
              >
                <option value="">请选择</option>
                {q.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : inline ? (
              <div className="inline-form-options">
                {q.options.map((o) => {
                  const selected = answers[q.id] === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      className={`inline-form-row ${selected ? "selected" : ""}`}
                      disabled={!canEdit || questionLocked}
                      onClick={() => setValue(q.id, o.value)}
                    >
                      <span className="inline-form-row-icon" aria-hidden>
                        {selected ? "●" : "○"}
                      </span>
                      <span className="inline-form-row-label">{o.label}</span>
                      <span className="inline-form-row-chevron" aria-hidden>
                        ›
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="option-list">
                {q.options.map((o) => (
                  <label key={o.value} className="option-chip">
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === o.value}
                      disabled={!canEdit || questionLocked}
                      onChange={() => setValue(q.id, o.value)}
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            )
          ) : null}

          {q.type === "checkbox" && q.options ? (
            inline ? (
              <div className="inline-form-options">
                {q.options.map((o) => {
                  const selected = Array.isArray(answers[q.id])
                    ? (answers[q.id] as string[]).includes(o.value)
                    : false;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      className={`inline-form-row ${selected ? "selected" : ""}`}
                      disabled={!canEdit || questionLocked}
                      onClick={() =>
                        toggleCheckbox(q.id, o.value, q.maxSelections)
                      }
                    >
                      <span className="inline-form-row-icon" aria-hidden>
                        {selected ? "☑" : "☐"}
                      </span>
                      <span className="inline-form-row-label">{o.label}</span>
                      <span className="inline-form-row-chevron" aria-hidden>
                        ›
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="option-list">
                {q.options.map((o) => {
                  const selected = Array.isArray(answers[q.id])
                    ? (answers[q.id] as string[]).includes(o.value)
                    : false;
                  return (
                    <label key={o.value} className="option-chip">
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={!canEdit || questionLocked}
                        onChange={() =>
                          toggleCheckbox(q.id, o.value, q.maxSelections)
                        }
                      />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            )
          ) : null}
          {otherSelected ? (
            <label className="question-custom-answer">
              <span>其他，请说明 <span aria-hidden>*</span></span>
              <textarea
                aria-label={`${q.label}：其他内容`}
                placeholder="请输入你的实际情况或补充选项"
                value={customAnswers[q.id] ?? ""}
                disabled={!canEdit || questionLocked || busy}
                onChange={event => setCustomAnswers(previous => ({ ...previous, [q.id]: event.target.value }))}
              />
            </label>
          ) : null}
        </div>
        {isChangeScope && q.id === "changeTarget" && answers.changeTarget !== "prd_only" && (
          <>
          <div className={`${inline ? "inline-form-field" : "field"} change-scope-field`}>
            <SkillTemplatePicker agent={selectedAgent} kind="prototype" value={prototypeSkillId} onChange={setPrototypeSkillId} disabled={!canEdit||busy} label="原型 Skill"/>
          </div>
          </>
        )}
        </Fragment>
        );
      })}

      {error ? <div className="error">{error}</div> : null}

      {canEdit ? (
        <div
          className={
            inline
              ? `inline-form-actions${isChangeScope ? " change-scope-actions" : ""}`
              : "toolbar"
          }
        >
          <button
            className={inline ? "landing-send" : "btn btn-primary"}
            disabled={busy}
            onClick={() => submit()}
            type="button"
          >
            {busy ? "提交中…" : isChangeScope ? "确认并继续" : "继续"}
          </button>
          {form.id === "req_clarify" && onCompleteClarification ? (
            <button
              className="btn btn-ghost"
              type="button"
              disabled={busy}
              title="汇总已填写的答案，生成 AI 问题清单，不再继续追问"
              onClick={() => submit(true)}
            >
              需求澄清完成
            </button>
          ) : null}
          {onSkip ? (
            <button
              className="btn btn-ghost"
              disabled={busy}
              onClick={onSkip}
              type="button"
            >
              跳过
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

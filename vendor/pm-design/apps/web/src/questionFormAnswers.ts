import {projectNewScopeTitles,newScopeChoiceId} from '../../shared/projectChangeScopes';
import type { FlowForm, FormQuestion, FormOption, FormAnswersMap } from "./flowTypes";

/** 旧访谈输入题没有可恢复的业务选项，只提供明确的兜底选择，不编造答案。 */
export function withClarificationChoices(form: FlowForm): FlowForm {
  if (form.id !== "req_clarify") return form;
  return { ...form, questions: form.questions.map(question => {
    if (question.type !== "text" && question.type !== "textarea") return question;
    const saved = typeof question.defaultValue === "string" ? question.defaultValue.trim() : "";
    return {
      ...question,
      type: "radio" as const,
      options: question.options?.length ? question.options : saved ? [{ label: saved, value: saved }] : [],
    };
  }) };
}

export function noActionOption(form: FlowForm, question: FormQuestion): FormOption | null {
  if (form.id !== "req_clarify" || !["radio", "checkbox", "select"].includes(question.type)) return null;
  return question.options?.find(option => option.label.trim() === "无需处理")
    ?? { label: "无需处理", value: "无需处理" };
}

export function customAnswerOption(form: FlowForm, question: FormQuestion): FormOption | null {
  if (form.id !== "req_clarify" && !question.allowCustom) return null;
  if (!["radio", "checkbox", "select"].includes(question.type)) return null;
  return question.options?.find(option =>
    /^其他(?:$|[（(:：\s]|\/)/.test(option.label.trim()) || /^(other|others)$/i.test(option.value),
  ) ?? { label: "其他", value: `__custom_${question.id}__` };
}

export function resolveCustomAnswers(form: FlowForm, answers: FormAnswersMap, custom: Record<string, string>): FormAnswersMap {
  const result = { ...answers };
  for (const question of form.questions) {
    const option = customAnswerOption(form, question);
    if (!option || !selectedValues(answers[question.id]).includes(option.value)) continue;
    const text = custom[question.id]?.trim();
    if (!text) throw new Error(`请补充「${question.label}」的其他内容`);
    const value = `其他：${text}`;
    const answer = answers[question.id];
    result[question.id] = Array.isArray(answer)
      ? answer.map(item => item === option.value ? value : item)
      : value;
  }
  return result;
}

/** 原型表面即使只有一个选项也必须保持数组协议，避免 UI 已选但提交被判空。 */
export function isMultiSelectQuestion(question: FormQuestion): boolean {
  return (
    question.type === "select" &&
    (question.id === "prototypeSurfaceIds" ||
      (question.maxSelections ?? 1) > 1)
  );
}

export function selectedValues(
  value: string | string[] | boolean | undefined,
): string[] {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

function isDocumentPendingValue(value: string): boolean {
  return /^pending-scope:page-manual-(?:background|flowchart|mindmap|board)-/.test(value);
}

/**
 * 兼容已经落进历史对话的空“原型修改范围”。
 * 需求背景、流程图、思维导图不是原型页面。当前影响范围还没有页面时，补上待创建页面。
 * 服务端会在首次创建时把这个占位换成新页面授权。
 */
export function withPendingPrototypeSurfaceChoice(
  form: FlowForm | null,
  scope: { scopeId: string; title: string } | null,
): FlowForm | null {
  if (!form || form.id !== "change_scope" || !scope?.scopeId || !scope.title) {
    return form;
  }
  const surfaceQuestion = form.questions.find(
    (question) => question.id === "prototypeSurfaceIds",
  );
  const scopeQuestion = form.questions.find((question) => question.id === "scopes");
  if (!surfaceQuestion || !scopeQuestion) return form;
  const byScope = surfaceQuestion.optionsByScope;
  const documentTitle = (title: string) =>
    (byScope?.[title] || []).some((option) => isDocumentPendingValue(option.value));
  const scopeOptions = (scopeQuestion.options || []).filter(
    (option) => !documentTitle(option.value),
  );
  const selectedScopes = selectedValues(scopeQuestion.defaultValue).filter((title) =>
    scopeOptions.some((option) => option.value === title),
  );
  const focusTitle = scope.title.trim();
  const focusIsOption = scopeOptions.some((option) => option.value === focusTitle);
  const selectFocus = focusIsOption && selectedScopes.length === 0;
  const activeScopes = selectFocus ? [focusTitle] : selectedScopes;
  const pendingId = `pending-scope:${scope.scopeId}`;
  const pendingOption = {
    label: `待创建页面｜${scope.title}`,
    value: pendingId,
  };
  const nextByScope = byScope
    ? Object.fromEntries(
        Object.entries(byScope).filter(([title]) => !documentTitle(title)),
      )
    : undefined;
  const currentChoices = nextByScope?.[focusTitle] || [];
  const needsPending = focusIsOption && currentChoices.length === 0;
  if (needsPending && nextByScope) nextByScope[focusTitle] = [pendingOption];
  const scopedOptions = nextByScope
    ? [...new Map(activeScopes.flatMap((title) => nextByScope[title] || []).map((option) => [option.value, option])).values()]
    : [];
  const legacyEmpty =
    !byScope &&
    (surfaceQuestion.options || []).length === 0 &&
    activeScopes.length === 1 &&
    activeScopes[0] === focusTitle;
  const options = byScope
    ? scopedOptions
    : legacyEmpty
      ? [pendingOption]
      : surfaceQuestion.options || [];
  const changed =
    scopeOptions.length !== (scopeQuestion.options || []).length ||
    selectFocus ||
    needsPending ||
    legacyEmpty;
  if (!changed) return form;
  return {
    ...form,
    questions: form.questions.map((question) => {
      if (question.id === "scopes") {
        return {
          ...question,
          options: scopeOptions,
          defaultValue: activeScopes,
        };
      }
      if (question.id !== "prototypeSurfaceIds") return question;
      const visibleDefaults = selectedValues(question.defaultValue).filter((value) =>
        options.some((option) => option.value === value) && !isDocumentPendingValue(value),
      );
      return {
        ...question,
        options,
        optionsByScope: nextByScope || question.optionsByScope,
        defaultValue: visibleDefaults.length
          ? visibleDefaults
          : options.length === 1
            ? [options[0].value]
            : [],
        maxSelections: Math.max(1, options.length || 1),
        help: needsPending || legacyEmpty
          ? "当前影响范围还没有原型页面；已选择待创建页面，确认后将首次生成。"
          : question.help,
      };
    }),
  };
}

/** 按当前所选目录解析原型选项；旧表单仍兼容静态 options。 */
export function prototypeQuestionForScopes(question: FormQuestion, scopes: string[]): FormQuestion {
  if (question.id !== "prototypeSurfaceIds" || !question.optionsByScope) return question;
  const visibleScopes = scopes.length ? scopes : Object.keys(question.optionsByScope);
  const options = [...new Map(visibleScopes.flatMap(scope => question.optionsByScope?.[scope] || [])
    .map(option => [option.value, option])).values()];
  return {...question, options, maxSelections: Math.max(1, options.length)};
}

export function changeScopeAnswers(form: FlowForm, answers: FormAnswersMap, value: string | string[]): FormAnswersMap {
  const next = {...answers, scopes: value};
  const question = form.questions.find(q => q.id === "prototypeSurfaceIds");
  if (form.id !== "change_scope" || !question?.optionsByScope) return next;
  if (!selectedValues(value).length) return {...next, prototypeSurfaceIds: []};
  const options = prototypeQuestionForScopes(question, selectedValues(value)).options || [];
  const retained = selectedValues(answers.prototypeSurfaceIds).filter(id => options.some(option => option.value === id));
  return {...next, prototypeSurfaceIds: retained.length ? retained : options.length === 1 ? [options[0].value] : []};
}

/** Historical forms must not offer overlays removed from the current saved source. */
export function reconcilePrototypeSurfaceOptions(form: FlowForm | null, surfaces: Array<{id:string;kind:string}> | null): FlowForm | null {
  if (!form || form.id !== 'change_scope' || surfaces === null) return form;
  const current = new Map(surfaces.map(surface => [surface.id, surface.kind]));
  const reconcile = (options: FormOption[] = []) => options.filter(option =>
    option.value.startsWith('pending-scope:') || /^待创建(?:页面|弹窗|抽屉)[｜|]/.test(option.label) || current.has(option.value)
  ).map(option => {
    const label = ({screen:'页面',modal:'弹窗',drawer:'抽屉'} as Record<string,string>)[current.get(option.value) || ''];
    return label ? {...option, label:option.label.replace(/^(页面|弹窗|抽屉)(?=\s*[｜|])/,label)} : option;
  });
  return {...form, questions:form.questions.map(question => {
    if (question.id !== 'prototypeSurfaceIds') return question;
    const options = reconcile(question.options);
    const optionsByScope = question.optionsByScope && Object.fromEntries(Object.entries(question.optionsByScope).map(([scope,items]) => [scope,reconcile(items)]));
    const valid = new Set([...options,...Object.values(optionsByScope || {}).flat()].map(option => option.value));
    return {...question, options, optionsByScope, defaultValue:selectedValues(question.defaultValue).filter(id => valid.has(id))};
  })};
}

export function withProjectScopeCreation(form:FlowForm,answers:FormAnswersMap):FlowForm{
 if(form.id!=="change_scope"||!form.questions.some(q=>q.id==='newScopes'))return form;
 const existing=new Set(form.questions.find(q=>q.id==='scopes')?.options?.map(o=>o.value)||[]);
 const names=projectNewScopeTitles(answers.newScopes).filter(name=>!existing.has(name));
 return {...form,questions:form.questions.map(q=>{
  if(q.id==='scopes')return {...q,maxSelections:99,options:[...(q.options||[]),...names.filter(name=>!q.options?.some(o=>o.value===name)).map(name=>({label:name,value:name}))]};
  if(q.id!=='prototypeSurfaceIds')return q;
  const pending=Object.fromEntries(names.map(name=>[name,[{label:`待创建页面｜${name}`,value:newScopeChoiceId(name)}]]));
  return {...q,optionsByScope:{...q.optionsByScope,...pending}};
 })};
}
export function projectScopeCreationAnswers(form:FlowForm,answers:FormAnswersMap,value:string):FormAnswersMap{
 const existing=new Set(form.questions.find(q=>q.id==='scopes')?.options?.map(o=>o.value)||[]);
 const oldNames=projectNewScopeTitles(answers.newScopes).filter(name=>!existing.has(name)),names=projectNewScopeTitles(value).filter(name=>!existing.has(name));
 const next={...answers,newScopes:value};
 const scopes=[...new Set([...selectedValues(answers.scopes).filter(s=>!oldNames.includes(s)),...names])];
 const expanded=withProjectScopeCreation(form,next);
 const normalized=changeScopeAnswers(expanded,next,scopes);
 return {...normalized,prototypeSurfaceIds:[...new Set([...selectedValues(normalized.prototypeSurfaceIds),...names.map(newScopeChoiceId)])]};
}

export function restrictChangeFormToBoundScope(form:FlowForm|null,scope:{scopeId:string;title:string}|null):FlowForm|null{
 if(!form||form.id!=='change_scope'||!scope)return form;
 return {...form,questions:form.questions.filter(q=>q.id!=='newScopes').map(q=>{
  if(q.id==='scopes')return {...q,options:[{label:scope.title,value:scope.title}],defaultValue:[scope.title],maxSelections:1};
  if(q.id==='prototypeSurfaceIds'&&q.optionsByScope){const options=q.optionsByScope[scope.title]||[];return {...q,options,optionsByScope:{[scope.title]:options},defaultValue:selectedValues(q.defaultValue).filter(v=>options.some(o=>o.value===v))};}
  return q;
 })};
}

/** Only seed valid existing choices; never infer a target from another scope. */
export function withCurrentPageDefaults(form:FlowForm|null,scope:{scopeId:string;title:string}|null,surfaceId?:string|null):FlowForm|null{
 if(!form||form.id!=='change_scope'||!scope)return form;
 const scopeQuestion=form.questions.find(q=>q.id==='scopes');
 if(!scopeQuestion?.options?.some(o=>o.value===scope.title))return form;
 const surfaceQuestion=form.questions.find(q=>q.id==='prototypeSurfaceIds');
 const options=surfaceQuestion?.optionsByScope?.[scope.title]||surfaceQuestion?.options||[];
 const target=surfaceId&&options.some(o=>o.value===surfaceId)?surfaceId:options.length===1?options[0].value:null;
 return {...form,questions:form.questions.map(q=>q.id==='scopes'?{...q,defaultValue:[scope.title]}:q.id==='prototypeSurfaceIds'?{...q,defaultValue:target?[target]:selectedValues(q.defaultValue).filter(id=>options.some(o=>o.value===id))}:q)};
}

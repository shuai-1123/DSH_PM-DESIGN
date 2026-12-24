import {freeChatDocumentCommand,type FreeChatDocumentKind} from './chatWorkMode';
export const XIAOP_DOCUMENT_ACTIONS={analysis:{kind:'requirements',label:'生成需求分析'},prototype:{kind:'prototype',label:'生成原型'},document:{kind:'prd',label:'生成PRD'},review:{kind:'review_prd',label:'进行评审'}} as const satisfies Record<string,{kind:FreeChatDocumentKind;label:string}>;
const DATA_WORKFLOW_COMMAND='请结合当前会话的完整上下文、用户目标和已确认口径，查询可访问的 PM Design 数据并在聊天中给出分析结论，不自动生成其他文档。';
export function xiaopWorkflowAction(mode:keyof typeof XIAOP_DOCUMENT_ACTIONS|'data',input=''){
 const command=mode==='data'?DATA_WORKFLOW_COMMAND:freeChatDocumentCommand(XIAOP_DOCUMENT_ACTIONS[mode].kind,'present_document');
 return command+(input.trim()?'\n\n本轮补充：\n'+input.trim():'');
}
export function xiaopWorkflowFormLabel(input:string){
 input=input.split('\n【已确认原型页面清单】')[0];
 const action=Object.values(XIAOP_DOCUMENT_ACTIONS).find(action=>input.startsWith(`[next — ${action.kind==='review_prd'?action.kind:'generate_'+action.kind}]`));
 if(!action&&!input.startsWith(DATA_WORKFLOW_COMMAND))return input;
 const extra=input.split('\n\n本轮补充：\n')[1]?.split('\n\n【引用 Skill：')[0];
 return '结合当前对话'+(action?.label||'进行数据分析')+(extra?'\n补充要求：'+extra:'');
}

/** Cancel restores the user's own draft, never internal workflow instructions. */
export function xiaopWorkflowDraft(input:string){
 return input.startsWith('[next — ')||input.startsWith(DATA_WORKFLOW_COMMAND)?input.split('\n\n本轮补充：\n')[1]||'':input;
}

/** An explicit current selection takes priority over a draft's historical Skill. */
export function currentXiaopRevisionSkill<T>(current:T|undefined,historical:T|undefined):T|undefined{return current??historical;}

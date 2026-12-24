export type FreeChatDocumentKind = 'requirements' | 'prd' | 'prototype' | 'review_prd';
/** Explicit commands use the existing Skill and artifact pipeline, while ordinary chat stays read-only. */
export function freeChatDocumentCommand(kind: FreeChatDocumentKind, transport:'artifact'|'present_document'='artifact'): string {
  const labels = {requirements:'生成需求分析', prd:'生成PRD', prototype:'生成原型', review_prd:'进行评审'};
  return `[next — ${kind === 'review_prd' ? kind : `generate_${kind}`}]\n请先汇总当前会话的完整上下文，包括用户目标、已确认规则、修改意见和待确认项，再${labels[kind]}。仅生成本次指定类型，不自动推进其他流程。${kind==='prototype'?'结合当前项目和完整对话，自行判断页面、依赖及实现方式，不弹结构化表单。点击生成原型即授权根据上下文直接生成；业务细节不足时采用明确标注的合理设计假设，不再要求确认业务类型、角色、端或核心操作。':'不弹结构化表单。'}未确认的信息须标明，不能编造。${transport==='present_document'?`通过 present_document 展示完整的 ${kind==='review_prd'?'prd_review':kind} 文档草稿，不直接写入正式文档。${kind==='review_prd'?'结合当前 PRD 评审，禁止改写正式 PRD。':''}`:kind === 'review_prd' ? '输出 <artifact type="prd_review"> 评审报告，结合当前 PRD，禁止改写正式文档。' : `输出完整的 <artifact type="${kind}"> 文档。`}`;
}

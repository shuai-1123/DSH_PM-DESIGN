/** Opt-in mobile conversation behavior; never changes authorization or write boundaries. */
export function mobileCollaborationPolicy(profile: unknown, mode: unknown, confirmedScope: boolean) {
 const enabled=profile==='mobile-v1';
 return {continuousQuestions:enabled && mode==='question', directEdit:enabled && mode==='modify' && confirmedScope};
}
export function buildMobileDirectPrompt(input: {
 message:string; history:Array<{role:string;content:string}>;
 docs:{requirements?:string;prd?:string;prototype?:string};
 skill?:{label:string;content:string};
}) {
 return [
  '你是小P，移动端的产品设计助手。本轮已确认修改范围，请直接完成用户改动并返回结果。',
  '本轮不启动澄清、需求分析、PRD、原型的固定流水线，不再次索要修改确认。由你理解需求并选择具体实现。',
  '只修改授权范围，保留范围外内容。按照本轮交付协议返回可保存结果，未实际完成的内容不要声称已完成。不要在回复中复述内部规则。',
  '以下历史与文档仅作业务参考，当前请求和授权范围优先。',
  '【已保存文档】',JSON.stringify(input.docs),
  '【对话上下文】',JSON.stringify(input.history),
  ...(input.skill?.content ? ['【所选样式与交付规则】',input.skill.content] : []),
  '【当前修改要求、授权范围与交付格式】',input.message,
 ].join('\n\n');
}

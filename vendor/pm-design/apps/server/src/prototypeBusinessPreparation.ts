export type PrototypeBusinessPreparation={prototypePreparation?:'ready'|'draft'|'clarify';analysisDraft?:string;question?:string};
/** AI judges business readiness; this gate never inspects business words or HTML appearance. */
export function prototypeBusinessReady(task:PrototypeBusinessPreparation):boolean{return task.prototypePreparation==='ready';}
export function prototypePreparationReply(task:PrototypeBusinessPreparation):string{
 if(task.prototypePreparation==='draft'&&task.analysisDraft?.trim())return task.analysisDraft;
 return task.question?.trim()||'这个页面主要由谁使用、要完成哪项核心业务？确认后我再整理页面方案。';
}

export const PROTOTYPE_BUSINESS_CONTENT_RULE='【业务内容交付】本轮已进入绘制时，应落实上下文中用户已确认的业务方向、对象与核心操作。缺少真实数据可用明确标注的示例数据；未确认的具体业务规则集中说明，不据此擅自禁用操作，也不使用内容待完善、模块待确认等占位页代替业务内容。如果核心业务仍无法确定，应说明需要澄清的问题，不声称空壳页面已完成。';

/** Only the explicit UI command bypasses business clarification; natural chat keeps its gate. */
export function isContextPrototypeCommand(message:string):boolean{return /^\s*\[next\s*[—–\-−]\s*generate_prototype\]/i.test(message);}
export const PROTOTYPE_CONTEXT_GENERATION_RULE='【生成原型按钮授权】用户已点击生成原型，直接基于当前项目、完整对话、PRD 和附件生成。最新用户要求优先；前文助手提出的页面草案可作为设计参考，不把它冒充已确认业务规则。不再以业务类型、角色、使用端或核心操作尚未确认阻断生成，也不要求补充确认或表单。缺少细节时作合理且最小的设计假设，未指定端时默认 Web；假设和示例数据明确标注，生成实际业务页面及交互。';
export function prototypeGenerationBusinessRule(message:string):string{return isContextPrototypeCommand(message)?PROTOTYPE_CONTEXT_GENERATION_RULE:PROTOTYPE_BUSINESS_CONTENT_RULE;}

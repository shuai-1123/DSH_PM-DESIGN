import {isContextPrototypeCommand,PROTOTYPE_CONTEXT_GENERATION_RULE} from './prototypeBusinessPreparation.js';
import {PROGRESSIVE_PROTOTYPE_DELIVERY,PROTOTYPE_BOUND_NAVIGATION} from './prototypeProgressiveDelivery.js';
/** Business decisions belong to the model; the host owns project access and atomic storage. */
export function freeChatExecutionTask(intent:string,target:'prototype_only'|'prd_only'|'both',files=false):string {
 return ['【自由对话自主执行：本轮最高优先级】',
 '用户要求：'+intent,
 '本轮明确的修改指令已构成执行授权，直接修改宿主提供的当前项目。不要再次询问是否修改原型、是否保存到当前项目、项目名称或 ID；未要求 PRD 则只改原型。历史助手的待确认说明不覆盖用户本轮明确指令。只有无法从上下文与资料确定的必要业务口径才询问。',
 '结合完整对话、当前项目文档、原型和用户资料，自行决定本轮修改目标、关联页面、交互、样式、脚本及实现步骤。当前预览页面和会话绑定只是指代参考，不是固定修改边界。用户明确要求的删除、替换、迁移、合并应直接完成；未涉及的内容和行为自行保持。',
 ...(isContextPrototypeCommand(intent)?[PROTOTYPE_CONTEXT_GENERATION_RULE]:[]),
 '不要求用户填写表单或选择 Skill，不要求固定交互计划、页面类型、CSS 写法或旧入口清单。需要跨页面依赖时自行处理，不改其它项目。'+(isContextPrototypeCommand(intent)?'按按钮授权从上下文完成设计。':'缺少确实必要的业务口径时用普通对话询问，不猜测、不生成修改表单。')+'',
 '自行检查真实操作、数据、导航、返回及响应式影响。收到文件或运行检查错误时保留正确改动，只修失败部分后再验；不为消除警告恢复用户明确删除的内容。',
 '调整页面身份或布局时同步处理导航、父子归属、数据和脚本引用，未涉及的稳定 ID 与绑定保持不变。',
 ...(target!=='prd_only'?[PROTOTYPE_BOUND_NAVIGATION]:[]),
 '本轮交付类型：'+target+'。读取已有完整内容，按需求形成完整候选；不得用局部章节或页面片段覆盖全文。',
 files?'直接编辑完整 prototype.html'+(target==='both'?' 与完整 PRD.md':'，PRD.md 仅作参考')+'，回复只写摘要，宿主验收并保存。':target==='prd_only'?'输出完整 <artifact type="prd">，不顺带修改原型。':target==='both'?'输出完整 <artifact type="prototype"> 和 <artifact type="prd">，宿主验收并保存。':'输出完整 <artifact type="prototype">，不顺带修改 PRD。',
 ...(files&&target!=='prd_only'?[PROGRESSIVE_PROTOTYPE_DELIVERY]:[]),
 '只报告实际完成和验证的结果，不声称尚未发生的保存。项目权限、版本冲突、完整文件及运行错误检查仍由宿主处理。'
 ].join('\n');
}

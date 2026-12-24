import {classificationTimeoutMs} from './agents/classificationTimeout.js';
import {canOptimizePrototypeTask} from './executionOptimization.js';
import {prototypeTaskReuseKey,reusePrototypeTask,type PrototypeTaskReuseContext} from './prototypeTaskReuse.js';
import {loadAgentSettings} from './agents/settings.js';
import {parseInteractionDecision,interactionInventory,type InteractionDecision} from './prototypeInteractionPlan.js';
import { runGeneration } from './agents/runner.js';
import type { AgentId } from './agents/settings.js';
import { isStyleModule, type StyleModule } from '../../shared/styleModules.js';

export type PrototypeTaskDecision = {
  replacementSurfaceIds?:string[];
  references?: Array<{surfaceId:string;forSurfaceIds:string[];alignFields:boolean;alignLayout:boolean}>;
  presentationChanges?: Array<{surfaceId:string;toKind:"screen"|"modal"|"drawer"}>;
  interactions?: InteractionDecision;
  redraw: boolean;
  navigationEdits?: Array<{from:string;to:string}>;
  styleModules: StyleModule[];
  complexity: 'light' | 'standard' | 'high';
};
export function parsePrototypeTaskDecision(text: string): PrototypeTaskDecision | null {
  try {
    const clean = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const value = JSON.parse(clean);
    if (typeof value.redraw !== 'boolean' || !Array.isArray(value.styleModules) ||
        value.styleModules.some((item: unknown) => !isStyleModule(item as string)) ||
        !['light','standard','high'].includes(value.complexity)) return null;
    if (value.navigationEdits !== undefined && (!Array.isArray(value.navigationEdits) || value.navigationEdits.some((edit: any) =>
      !edit || typeof edit.from !== 'string' || typeof edit.to !== 'string' || !edit.from.trim() || !edit.to.trim()))) return null;
    if (value.replacementSurfaceIds !== undefined && (!Array.isArray(value.replacementSurfaceIds)||value.replacementSurfaceIds.some((id:any)=>typeof id!=='string'))) return null;
    if (value.references !== undefined && (!Array.isArray(value.references) || value.references.some((x:any)=>!x || typeof x.surfaceId!=='string' || !Array.isArray(x.forSurfaceIds) || x.forSurfaceIds.some((id:any)=>typeof id!=='string') || typeof x.alignFields!=='boolean' || typeof x.alignLayout!=='boolean'))) return null;
    if (value.presentationChanges !== undefined && (!Array.isArray(value.presentationChanges) || value.presentationChanges.some((x:any)=>!x || typeof x.surfaceId!=='string' || !['screen','modal','drawer'].includes(x.toKind)))) return null;
    const interactions=parseInteractionDecision(value.interactions);
    return { ...(interactions?{interactions}:{}), ...(value.replacementSurfaceIds ? {replacementSurfaceIds:value.replacementSurfaceIds} : {}), ...(value.references ? {references:value.references} : {}), ...(value.presentationChanges ? {presentationChanges:value.presentationChanges} : {}), ...(value.navigationEdits ? {navigationEdits:value.navigationEdits} : {}), redraw: value.redraw, styleModules: [...new Set(value.styleModules)] as StyleModule[], complexity: value.complexity };
  } catch { return null; }
}
/** One semantic decision shared by source delivery and style selection. It never grants new scopes. */
export type PrototypeTaskDecisionInput={
  deferExecutionPlan?: boolean;
  agent: AgentId; model?: string; task: string; scopes: string[];
  targets?: Array<{ id?: string; kind: string; title?: string; scope?: string }>;
  baseHtml?:string; hasImageReference?:boolean; imagePaths?:string[]; prd?:string; selectedSkill?:string;
  referenceCatalog?: Array<{id?:string;kind:string;title?:string;scope?:string}>;
  signal?: AbortSignal; classifyText?: (prompt: string) => Promise<string>;
  generate?: (options: Parameters<typeof runGeneration>[0]) => AsyncIterable<{type:string;text?:string;content?:string}>;
 reuse?:PrototypeTaskReuseContext;onReuse?:(hit:boolean)=>void;onTiming?:(sample:{elapsedMs:number;cacheHit:boolean;inline?:boolean})=>void;
};
export async function resolvePrototypeTaskDecision(input:PrototypeTaskDecisionInput):Promise<PrototypeTaskDecision|null>{
 input.signal?.throwIfAborted();
 const inlineStarted=Date.now();
 if(input.deferExecutionPlan&&canOptimizePrototypeTask(input)){
  try{input.onTiming?.({elapsedMs:Date.now()-inlineStarted,cacheHit:false,inline:true});}catch{}
  console.log('[execution-optimization] '+JSON.stringify({phase:'task-plan',strategy:'inline',scopes:input.scopes}));
  return null;
 }
 let key:string|undefined;
 if(input.reuse)try{key=prototypeTaskReuseKey({...input,executionIdentity:input.agent==='demo'?undefined:loadAgentSettings()[input.agent]});}catch{}
 const started=Date.now();let cacheHit=false;
 const value=await reusePrototypeTask(key,input.signal,()=>classifyPrototypeTaskDecision(input),hit=>{cacheHit=hit;try{input.onReuse?.(hit);}catch{}});
 try{input.onTiming?.({elapsedMs:Date.now()-started,cacheHit});}catch{}
 return value;
}
async function classifyPrototypeTaskDecision(input:PrototypeTaskDecisionInput):Promise<PrototypeTaskDecision|null>{
  if (input.signal?.aborted) throw input.signal.reason || new Error('aborted');
  if (input.agent === 'demo' && !input.classifyText) return null;
  const prompt = [
    '你负责理解本轮原型需求。只输出 JSON，不执行修改、不写文件。用户原话是需求，目标目录只是已有上下文。',
    '判断用户是否明确要求重新绘制整个授权页面，还是在原稿上局部修改。按完整语义识别否定、引用及组合要求；不要因为出现按钮、布局、生成等某一个词就决定类型。局部修改可以同时涉及内容、增删节点、CSS、脚本与交互。',
    'redraw 只有明确要求重做整个授权页面才为 true；修改弹窗形态、增删按钮或字段不等于重画页面。没有明确整页重做意图时为 false。不能增加授权范围。',
    'styleModules 选择完成本次修改需要参考的组件定义（包括新增组件与相关父容器）；不要求新建这些组件。可选 foundation/menu/topbar/query/list/action/formDialog/notice/detail/drawer。不确定时返回空数组，系统会保留完整样式给执行模型判断。',
    '仅当用户明确要求菜单或导航改名时，额外输出 navigationEdits:[{from:原文,to:新文}]；否则为空数组。这是本轮语义计划，不匹配关键词自动替换；程序仍仅允许改指向授权表面的导航。',
    '需要参考已有页面的字段或布局时输出 references:[{surfaceId:参考页面ID,forSurfaceIds:[授权目标ID],alignFields:true或false,alignLayout:true或false}]。参考只读，不能成为修改范围。仅按用户明确语义选择，不自行增加参考。用户明确要求弹窗/抽屉/整页转换时输出 presentationChanges:[{surfaceId:授权目标ID,toKind:screen或modal或drawer}]，整页为screen；转换不等于重画宿主页面。没有要求则两个数组为空。',
    '用户明确要求将授权目标替换为另一内容/表单/详情时，输出 replacementSurfaceIds:[目标ID]，表示目标内部业务内容可直接替换，不要求保留旧字段与class；只改文字、增删少数字段不属于整体替换，不授权宿主或其他目标。参考页面仍只读。',
    '本轮用户明确要求优先；所选 Skill 和 PRD 提供业务上下文，但不能仅因 Skill 的通用“有操作必有交互”默认值，就把静态截图还原变成补齐全部业务交互。',
    'interactions 用完整语义识别本轮交互，不根据按钮名称或有无截图固定决定。mode=static 表示新建/重绘静态呈现且没有补交互要求；preserve 表示只改已有视觉/内容、不新增交互；interactive 表示用户或授权业务需求要求新增/修改交互。截图加“补交互”必须是 interactive；截图只作为风格参考不代表静态。已有交互默认全部保留。',
    'interactions.required 是本轮需实现/修改的操作清单，每项包含 surfaceId（已有页面用真实ID，新建页面不确定则省略）、triggerId（已知才填）、label（可见控件名）、event（click/hover/input/change/submit）、description（实际业务响应，不能写空操作），可选 targetId（已知目标ID）、targetState（visible 表示打开目标，hidden 表示关闭目标，默认 visible）、value（输入测试值）、expectChange（预期可见变化时为true；例如筛选、展开、切换、结果反馈）。非页面内响应需明确业务描述，不用空处理冒充完成；如果入口位于弹窗内或依赖先填查询条件，用 setup:[{label,event,可选surfaceId,triggerId,value}] 按顺序列出必要前置操作，不能假设隐藏控件一开始可点击。label 应为一个实际控件的名称，不用“关闭或返回”之类备选描述代替定位；已知 triggerId 优先，允许通过 aria-label 定位图标按钮。弹窗关闭/返回等必要配套行为仅在本轮业务需要时识别并列入计划，验收阶段不能临时追加。交互清单必须涵盖用户完整要求和引用 PRD，不能省略无法仅靠静态结构判定的操作。新建未知ID不要编造。static/preserve 的 required 为空数组。',
    'interactions.removals 列本轮需求明确涉及、允许删除或替换的原有交互：包括直接删除，以及迁移、合并、统一字段、改为另一种操作时需要移除的旧入口/绑定。用户不必逐字说“删除旧入口”；必须基于当前需求和 existingInteractions 指明旧控件，不得扩大到同页其它交互。迁移、合并和替换必须同时在 required 中列出新位置/新操作及其完整业务响应。仅列用户需求授权变化的原有交互，每项 surfaceId、label、可选triggerId；必须在授权目标内，不能由遗漏清单或静态模式推导删除许可。无法可靠识别时省略 interactions，系统会明确标记识别降级并保护已有交互，不能降级为 static 或宣称新增交互已经验收。',
    'complexity 是实现本轮任务需要的推理投入 light/standard/high，依据改动、依赖与业务复杂度判断，不依据字数或某个词。',
    '输出格式：{"redraw":false,"styleModules":[],"complexity":"standard","interactions":{"mode":"preserve","required":[],"removals":[]}}',
    JSON.stringify({ task: input.task, authorizedScopes: input.scopes, existingTargets: input.targets || [], readOnlyReferenceCatalog: input.referenceCatalog || [], hasImageReference:input.hasImageReference, authorizedPrd:input.prd||"", selectedSkill:input.selectedSkill||"", existingInteractions:interactionInventory(input.baseHtml||"") }),
  ].join('\n');
  try {
    let text = '', artifact = '';
    if (input.classifyText) text = await input.classifyText(prompt);
    else for await (const event of (input.generate || runGeneration)({ agent: input.agent, model: input.model,
      kind: 'requirements', brief: '[pm-prototype-task-classify]', prompt, imagePaths:input.imagePaths, classifyOnly: true,
      timeoutMs: classificationTimeoutMs(input.agent), hermesSessionId: null, signal: input.signal })) {
      if (event.type === 'delta') text += event.text || '';
      if (event.type === 'artifact') artifact = event.content || '';
      if (event.type === 'error') return null;
    }
    return parsePrototypeTaskDecision(text) || parsePrototypeTaskDecision(artifact);
  } catch (error) {
    if (input.signal?.aborted) throw error;
    console.warn('[prototype-task] AI decision unavailable; keep full style and local-edit authority');
    return null;
  }
}

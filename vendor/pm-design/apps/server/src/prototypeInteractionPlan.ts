import {createHash} from 'node:crypto';
import {interactionDocument,interactionIssueMessage,type InteractionIssue} from './prototypeInteractionTargets.js';
import {parse} from 'parse5';
export type InteractionSetup={surfaceId?:string;triggerId?:string;label:string;event:'click'|'hover'|'input'|'change';value?:string};
export type InteractionRequirement={surfaceId?:string;triggerId?:string;label:string;event:'click'|'hover'|'input'|'change'|'submit';targetId?:string;targetState?:'visible'|'hidden';description:string;setup?:InteractionSetup[];expectChange?:boolean;value?:string};
export type InteractionDecision={mode:'static'|'interactive'|'preserve';required:InteractionRequirement[];removals:Array<{surfaceId:string;triggerId?:string;label:string}>};
export type ExistingInteraction={surfaceId:string;scope:string;triggerId:string;label:string;targetId:string;event:string;inline:boolean;binding:string};
export type PrototypeInteractionPlan=InteractionDecision&{baseline:ExistingInteraction[];planId?:string;recognition?:'ai'|'unavailable';management?:'ai'};
const attr=(n:any,k:string)=>n.attrs?.find((a:any)=>a.name===k)?.value||'';
const text=(n:any):string=>n.nodeName==='#text'?n.value:['script','style'].includes(n.tagName)?'':(n.childNodes||[]).map(text).join('');
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
export function parseInteractionDecision(value:any):InteractionDecision|undefined {
 if(!value||!['static','interactive','preserve'].includes(value.mode)||!Array.isArray(value.required)||!Array.isArray(value.removals))return;
 const valid=(v:any)=>v&&typeof v.label==='string'&&v.label.trim()&&['surfaceId','triggerId','targetId','value'].every(k=>v[k]===undefined||typeof v[k]==='string');
 if(value.required.some((v:any)=>!valid(v)||!['click','hover','input','change','submit'].includes(v.event)||typeof v.description!=='string'||v.targetState!==undefined&&!['visible','hidden'].includes(v.targetState)||v.expectChange!==undefined&&typeof v.expectChange!=='boolean')||value.removals.some((v:any)=>!valid(v)||typeof v.surfaceId!=='string'||!v.surfaceId))return;
 if(value.required.some((v:any)=>v.setup!==undefined&&(!Array.isArray(v.setup)||v.setup.some((step:any)=>!valid(step)||!['click','hover','input','change'].includes(step.event)))))return;
 if(value.mode!=='interactive'&&value.required.length||value.mode==='interactive'&&!value.required.length)return;
 return {mode:value.mode,required:value.required.map((v:any)=>({label:v.label.trim(),event:v.event,description:v.description,...Object.fromEntries(['surfaceId','triggerId','targetId','value','targetState','expectChange','setup'].filter(k=>v[k]!==undefined).map(k=>[k,v[k]]))})),removals:value.removals.map((v:any)=>({surfaceId:v.surfaceId,label:v.label.trim(),...(v.triggerId?{triggerId:v.triggerId}:{})}))};
}
/** Record authored controls, including delegated bindings. No generated behaviors. */
export function interactionInventory(html:string):ExistingInteraction[]{
 const root:any=parse(html), scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n');
 const delegated=/addEventListener\s*\(\s*['"](?:click|change|input|submit|mouseover|mouseenter)['"]|\.on(?:click|change|input|submit|mouseover|mouseenter)\s*=|\[['"]on(?:click|change|input|submit|mouseover|mouseenter)['"]\]\s*=/.test(scripts);
 const result:ExistingInteraction[]=[];
 function walk(n:any,surfaceId='',scope=''){
  if(/(?:^|\s)(?:screen|modal|drawer)(?:\s|$)/.test(attr(n,'class'))||attr(n,'role')==='dialog'||attr(n,'data-parent-screen')){surfaceId=attr(n,'id')||surfaceId;scope=attr(n,'data-scope')||scope;}
  if(['script','style','template'].includes(n.tagName))return;
  const href=n.tagName==='a'?attr(n,'href'):'';
  const targetId=attr(n,'data-pm-target')||attr(n,'data-target')||attr(n,'aria-controls')||(href.startsWith('#')?href.slice(1):'');
  const inline=(n.attrs||[]).find((a:any)=>/^on(?:click|change|input|submit|mouseover|mouseenter)$/.test(a.name));
  const control=['button','a','input','select','textarea'].includes(n.tagName)||attr(n,'role')==='button';
  if(surfaceId&&(inline||targetId||href||delegated&&control))result.push({surfaceId,scope,triggerId:attr(n,'id'),label:clean(attr(n,'aria-label')||text(n)||attr(n,'placeholder')||attr(n,'name')),targetId,event:inline?.name.slice(2)||'click',inline:!!inline,binding:inline?.value||href||''});
  for(const child of n.childNodes||[])walk(child,surfaceId,scope);
 }walk(root);return result;
}
export function resolveInteractionPlan(decision:InteractionDecision|undefined,base:string,ids:string[],scopes:string[]):PrototypeInteractionPlan|undefined {
 const recognition=decision?'ai':'unavailable';
 decision ||= {mode:'preserve',required:[],removals:[]};
 const baseline=interactionInventory(base), doc=interactionDocument(base), allowed=new Set(ids.flatMap(id=>[...doc.ownedIds(id)]));
 const authorized=(id:string)=>allowed.has(id)||!ids.length&&doc.nodes.some(item=>attr(item,'id')===id&&scopes.includes(attr(item,'data-scope')));
 // AI cannot authorize deleting controls from other surfaces.
 const removals=decision.removals.filter(item=>authorized(item.surfaceId));
 const existingIds=new Set([...base.matchAll(/\bid=["']([^"']+)["']/g)].map(match=>match[1]));
 const required=decision.required.filter(item=>!item.surfaceId||!existingIds.has(item.surfaceId)||authorized(item.surfaceId));
 if(decision.mode==='interactive'&&!required.length)return {mode:'preserve',required:[],removals,baseline,recognition:'unavailable'};
 const planId=createHash('sha256').update(JSON.stringify({decision,required,removals,baseline,ids,scopes})).digest('hex').slice(0,20);
 return {...decision,required,removals,baseline,recognition,planId};
}
function sameControl(a:ExistingInteraction,b:{surfaceId?:string;triggerId?:string;label:string}){return (!b.surfaceId||a.surfaceId===b.surfaceId)&&(b.triggerId?a.triggerId===b.triggerId:a.label===b.label);}
export function validateInteractionPlan(html:string,plan?:PrototypeInteractionPlan,options:{deferControlResolution?:boolean}={}):string|null {
 if(!plan)return null;
 const current=interactionInventory(html);
 for(const old of plan.baseline){
  if(plan.removals.some(item=>sameControl(old,item)))continue;
  if(!current.some(item=>(sameControl(item,old)||!old.triggerId&&item.surfaceId===old.surfaceId&&(!!old.targetId&&item.targetId===old.targetId||!!old.binding&&item.binding===old.binding))&&(item.event===old.event||plan.required.some(change=>sameControl(old,change)))&&(!old.targetId||item.targetId===old.targetId||plan.required.some(change=>sameControl(old,change)))))return `已有交互保护失败：「${old.label||old.triggerId}」的入口或绑定被移除（${old.surfaceId}）；请保留未授权修改的交互`;
 }
 const issue=inspectPlannedInteractionControls(html,plan).find(issue=>!options.deferControlResolution||issue.outcome==='failed');
 if(issue)return interactionIssueMessage(issue);
 return null;
}
/** Dynamic controls and ambiguous labels are resolved against the live DOM, not guessed here. */
export function inspectPlannedInteractionControls(html:string,plan?:PrototypeInteractionPlan):InteractionIssue[]{
 if(!plan)return [];const doc=interactionDocument(html),issues:InteractionIssue[]=[];
 for(const item of plan.required){
  if(item.surfaceId&&!doc.byId.has(item.surfaceId)){issues.push({code:'INTERACTION_SURFACE_UNRESOLVED',outcome:'unverifiable',phase:'source',surfaceId:item.surfaceId,label:item.label,reason:'缺少目标页面 '+item.surfaceId});continue;}
  const matches=doc.controls(item);
  if(!matches.length)issues.push({code:'INTERACTION_CONTROL_UNRESOLVED',outcome:'unverifiable',phase:'source',surfaceId:item.surfaceId,label:item.label,reason:'缺少「'+item.label+'」入口，需检查关联弹窗、动态控件或定位信息'});
  else if(matches.length>1&&new Set(matches.map(m=>m.binding?m.binding+'|'+m.targetId:m.path)).size>1)issues.push({code:'INTERACTION_CONTROL_AMBIGUOUS',outcome:'unverifiable',phase:'source',surfaceId:item.surfaceId,label:item.label,reason:'同名入口无法唯一定位，请补充 triggerId 或前置操作'});
  if(item.targetId&&!doc.byId.has(item.targetId))issues.push({code:'INTERACTION_TARGET_UNRESOLVED',outcome:'unverifiable',phase:'source',surfaceId:item.surfaceId,label:item.label,reason:'目标 '+item.targetId+' 尚未出现在静态源码，需运行后确认'});
 }return issues;
}
/** In AI file editing, old controls inside the authorized surfaces may migrate or be removed.
 * Keep all outside baseline checks; never expand authority from candidate markup. */
export function aiManagedInteractionPlan(plan:PrototypeInteractionPlan,authorizedIds:string[]):PrototypeInteractionPlan {
 const ids=new Set(authorizedIds);
 return {...plan,management:'ai',baseline:plan.baseline.filter(item=>!ids.has(item.surfaceId)),required:plan.required.filter(item=>!item.surfaceId||!ids.has(item.surfaceId)),removals:plan.removals.filter(item=>!ids.has(item.surfaceId))};
}
export function interactionPlanPrompt(plan?:PrototypeInteractionPlan):string {
 if(!plan)return '';
 if(plan.management==='ai')return '【AI 自主交互处理】结合本轮用户要求和完整上下文，自行判断授权范围内旧入口的保留、迁移、合并、替换或删除，不要求填写交互变更计划。迁移呈现方式时同步处理入口、返回、遮罩、数据绑定及脚本，验证真实操作结果；本轮明确删除的入口不应被恢复，未涉及的功能必须保留。范围外交互仍受原有保护。';
 if(plan.recognition==='unavailable')return '【交互识别降级】本轮未获得有效交互识别结果：保留已有交互及用户原始要求，不自动增加通用交互验收项目；新增交互尚未完成计划验证，不能声称全部交互已验证。';
 return ['【本轮交互计划：优先于通用“有操作必有交互”规则】',JSON.stringify({planId:plan.planId,recognition:plan.recognition||'ai',mode:plan.mode,required:plan.required,removals:plan.removals}),
 plan.mode==='static'?'本轮只生成静态呈现，不因页面含按钮就新增脚本、弹窗或业务交互。':plan.mode==='preserve'?'本轮不新增交互，只完成授权内容并保留已有交互。':'仅根据本轮 required 实现或修改交互，保留完整业务描述；未列出的控件不强制补交互。',
 '已有交互默认全部保留（包括范围外页面和共享脚本），removals 列明的需求内旧入口允许移除、迁移或替换（包括字段统一与交互合并），不要求保留旧绑定；需求外入口必须保留；识别清单未列出不代表允许删除。不得以删除脚本或事件绑定规避校验。',
 '已有交互记录：'+JSON.stringify(plan.baseline)].join('\n');
}

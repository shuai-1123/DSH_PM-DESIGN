import type {Page,Locator} from 'playwright-core';
import type {PrototypeInteractionPlan,InteractionRequirement} from './prototypeInteractionPlan.js';
import {interactionDocument,interactionIssueMessage} from './prototypeInteractionTargets.js';
/** Generation, source validation and live validation consume the same immutable requirements. */
export async function exercisePlannedInteractions(page:Page,plan:PrototypeInteractionPlan|undefined,reset:()=>Promise<void>,screenId?:string){
 if(!plan||plan.mode!=='interactive')return;
 const fail=(item:{label:string;surfaceId?:string},code:string,reason:string,unverifiable=false):never=>{throw new Error(interactionIssueMessage({code,outcome:unverifiable?'unverifiable':'failed',phase:'browser',surfaceId:item.surfaceId,label:item.label,reason}));};
 async function locate(item:{label:string;triggerId?:string;surfaceId?:string;event?:string}):Promise<Locator>{
  const candidates=interactionDocument(await page.content()).controls(item),visible=[];
  for(const candidate of candidates){const control=page.locator(candidate.path);if(await control.isVisible())visible.push({candidate,control});}
  if(!visible.length)fail(item,'INTERACTION_CONTROL_UNRESOLVED','未能定位可见入口；请核对所属页面、triggerId 和前置操作',true);
  const signatures=new Set(visible.map(({candidate:c})=>c.binding?c.binding+'|'+c.targetId:c.path));
  if(signatures.size>1)fail(item,'INTERACTION_CONTROL_AMBIGUOUS','存在多个不同的同名入口；请补充 triggerId 或缩小所属弹窗',true);
  const control=visible[0].control;
  if(!await control.isEnabled())fail(item,'INTERACTION_CONTROL_DISABLED','入口不可操作，请检查前置数据或控件状态');
  return control;
 }
 async function perform(control:Locator,item:{label:string;surfaceId?:string;event:InteractionRequirement['event'];value?:string}){
  try{
  if(item.event==='hover')await control.hover();
  else if(item.event==='input')await control.fill(item.value||'验收');
  else if(item.event==='change'){if(await control.evaluate(el=>el.tagName==='SELECT'))await control.selectOption(item.value||{index:1});else {await control.fill(item.value||'验收');await control.dispatchEvent('change');}}
  else if(item.event==='submit')await control.evaluate(el=>{const form=el instanceof HTMLFormElement?el:el.closest('form');if(!form)throw new Error('缺少表单');form.requestSubmit();});
  else await control.click();
  }catch(error){if(error instanceof Error&&error.name==='TimeoutError')fail(item,'INTERACTION_ACTION_UNRESOLVED','控件操作超时，需核对遮罩、前置条件或实际可操作状态',true);throw error;}
 }
 for(const item of plan.required){
  const doc=interactionDocument(await page.content());
  if(screenId&&(!item.surfaceId||!doc.ownedIds(screenId).has(item.surfaceId)))continue;
  await reset();
  // A hidden main screen must be opened by planned setup, never by a manufactured click.
  for(const step of item.setup||[]){const scoped={...step};const control=await locate(scoped);await perform(control,step);await page.waitForTimeout(50);}
  const control=await locate(item);
  const fingerprint=()=>page.evaluate(()=>JSON.stringify([document.body.innerHTML,document.body.innerText,Array.from(document.querySelectorAll('input,select,textarea')).map(el=>({id:el.id,value:(el as HTMLInputElement).value}))]));
  const before=await fingerprint();await perform(control,item);await page.waitForTimeout(80);
  if(item.targetId){const target=page.locator('[id='+JSON.stringify(item.targetId)+']');if(await target.count()!==1)fail(item,'INTERACTION_TARGET_UNRESOLVED','目标不存在或不唯一：'+item.targetId,true);const visible=await target.isVisible();const expected=item.targetState!=='hidden';if(visible!==expected)fail(item,'INTERACTION_OUTCOME_FAILED',expected?'操作后未展示目标 '+item.targetId:'操作后未关闭目标 '+item.targetId);}
  if(item.expectChange&&!item.targetId&&before===await fingerprint())fail(item,'INTERACTION_OUTCOME_FAILED','操作未产生计划要求的可见响应');
 }
}

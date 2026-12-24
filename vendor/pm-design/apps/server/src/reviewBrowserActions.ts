import fs from 'node:fs';import path from 'node:path';import {chromium,type Browser} from 'playwright-core';
import {desktopPreviewBrowser} from './desktopPreviewBrowser.js';
import {prototypeBrowserExecutable} from './prototypePreviewBrowser.js';
import {buildPrototypePreviewDocument} from '../../web/src/prototypePreviewDocument.js';
import {preparePrototypePreviewHtml} from '../../web/src/prototypePreviewPreparation.js';
import {DATA_DIR} from './config.js';
export type ReviewBrowserPlan={pageId:string;steps:{action:'click'|'fill'|'select'|'press';selector:string;value?:string}[];assertions:{selector:string;condition:'visible'|'hidden'|'text_contains'|'value_equals'|'count_equals'|'valid'|'invalid';expected?:string|number}[];mobile?:boolean};
function selector(value:unknown){if(typeof value!=='string'||!value||value.length>500)throw Error('控件选择器无效');return value;}
export function reviewBrowserPlan(value:any):ReviewBrowserPlan{
 if(!value||typeof value.pageId!=='string'||!Array.isArray(value.steps)||value.steps.length>12||!Array.isArray(value.assertions)||!value.assertions.length||value.assertions.length>12||value.mobile!==undefined&&typeof value.mobile!=='boolean')throw Error('请提供页面、最多12个步骤及1到12条断言');
 for(const step of value.steps){if(!step||!['click','fill','select','press'].includes(step.action))throw Error('不支持该验证操作');selector(step.selector);if(step.action!=='click'&&(typeof step.value!=='string'||step.value.length>1000))throw Error('操作值无效');if(step.action==='press'&&!['Enter','Tab','Escape','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Space'].includes(step.value))throw Error('仅允许常用表单按键');}
 for(const assertion of value.assertions){if(!assertion||!['visible','hidden','text_contains','value_equals','count_equals','valid','invalid'].includes(assertion.condition))throw Error('断言无效');selector(assertion.selector);if(['text_contains','value_equals'].includes(assertion.condition)&&(typeof assertion.expected!=='string'||assertion.expected.length>1000))throw Error('断言预期无效');if(assertion.condition==='count_equals'&&(!Number.isInteger(assertion.expected)||assertion.expected<0||assertion.expected>500))throw Error('数量断言无效');}
 return value;
}
export const reviewEvidenceDirectory=(spaceId:string)=>{if(!/^[\w-]{1,100}$/.test(spaceId))throw Error('评审标识无效');return path.join(DATA_DIR,'review-evidence',spaceId);};
export async function verifyReviewPrototype(html:string,plan:ReviewBrowserPlan,spaceId:string,evidenceId:string,signal:AbortSignal){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),40000),combined=AbortSignal.any([signal,controller.signal]);let browser:Pick<Browser,'close'|'newContext'>|undefined;let page:any;const errors:string[]=[];const observations:unknown[]=[];let phase='launch';const output:Record<string,any>={};
 const stop=()=>{void browser?.close();};combined.addEventListener('abort',stop,{once:true});
 try{
  combined.throwIfAborted();const embedded=process.env.PM_DESIGN_DESKTOP_PREVIEW==='1'&&!!process.send;
  browser=embedded?await desktopPreviewBrowser(combined):await chromium.launch({executablePath:prototypeBrowserExecutable(),headless:true,timeout:10000});
  const context=await browser.newContext({viewport:plan.mobile?{width:390,height:844}:{width:1280,height:800},serviceWorkers:'block',acceptDownloads:false});await context.route('**/*',route=>route.abort());
  page=await context.newPage();page.setDefaultTimeout(3500);page.on('pageerror',(error:Error)=>errors.push(error.message.slice(0,300)));page.on('dialog',(dialog:any)=>void dialog.dismiss());page.on('popup',(popup:any)=>void popup.close());page.on('download',(download:any)=>void download.cancel());
  phase='load';await page.setContent(buildPrototypePreviewDocument(preparePrototypePreviewHtml(html,false),{screenId:plan.pageId}),{waitUntil:'domcontentloaded',timeout:7000});await page.evaluate((id:string)=>{
   const win=window as Window & {switchScreen?:(id:string)=>void;showScreen?:(id:string)=>void};
   if(!document.getElementById(id))throw Error('快照中找不到待验证页面');
   if(typeof win.switchScreen==='function')win.switchScreen(id);
   else if(typeof win.showScreen==='function')win.showScreen(id);
   else {const target=document.getElementById(id)!;if(target.classList.contains('screen'))document.querySelectorAll('.screen').forEach(node=>node.classList.toggle('active',node===target));}
  },plan.pageId);await page.waitForTimeout(100);
  phase='steps';for(const [index,step] of plan.steps.entries()){
   combined.throwIfAborted();const target=page.locator(step.selector);if(await target.count()!==1)throw Error(`第${index+1}步选择器须唯一命中控件`);
   const label=await page.evaluate((selector:string)=>{const node=document.querySelector(selector);return node?(node.getAttribute('aria-label')||node.getAttribute('placeholder')||node.textContent||node.id).trim().slice(0,100):selector;},step.selector);
   if(step.action==='click')await target.click();else if(step.action==='fill')await target.fill(step.value!);else if(step.action==='select')await target.selectOption(step.value!);else await target.press(step.value!);
   await page.waitForTimeout(60);observations.push({step:index+1,action:step.action,target:label,selector:step.selector,executed:true});
  }
  phase='assertions';const assertions=[];for(const assertion of plan.assertions){combined.throwIfAborted();const observed=await page.evaluate((a:any)=>{
   const nodes=Array.from(document.querySelectorAll(a.selector)),node=nodes[0] as HTMLInputElement|undefined;const visibility=nodes.map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return r.width>0&&r.height>0&&s.display!=='none'&&!['hidden','collapse'].includes(s.visibility);});
   if(a.condition==='count_equals')return {actual:nodes.length,passed:nodes.length===a.expected};
   if(a.condition==='hidden')return {actual:visibility.some(Boolean)?'visible':'hidden',passed:!visibility.some(Boolean)};
   if(!node)return {actual:'missing',passed:false};
   if(a.condition==='visible')return {actual:visibility[0]?'visible':'hidden',passed:visibility[0]};
   if(a.condition==='text_contains')return {actual:(node.textContent||'').trim().slice(0,700),passed:(node.textContent||'').includes(a.expected)};
   if(a.condition==='value_equals')return {actual:node.value,passed:node.value===a.expected};
   if(!('validity'in node))return {actual:'not a form control',passed:false};return {actual:node.validity.valid?'valid':'invalid',passed:a.condition==='valid'?node.validity.valid:!node.validity.valid};
  },assertion);assertions.push({...assertion,...observed});}
  const passed=assertions.every(a=>a.passed)&&errors.length===0;return Object.assign(output,{outcome:passed?'passed':'assertion_failed',passed,observations,assertions,errors,scope:'仅本轮原型的离线页面交互，不代表后台保存、接口或消息送达'});
 }catch(error){signal.throwIfAborted();return Object.assign(output,{outcome:phase==='launch'?'unavailable':'operation_failed',passed:false,observations,errors,message:controller.signal.aborted?'本场景验证超时':error instanceof Error?error.message.slice(0,500):'验证未完成',scope:'操作失败不自动等同于产品缺陷；需核对控件和场景是否正确'});}
 finally{
  if(page&&!combined.aborted){try{const image=await page.screenshot({type:'jpeg',quality:40,timeout:3000});if(image.length<1000000){const dir=reviewEvidenceDirectory(spaceId);fs.mkdirSync(dir,{recursive:true});output.screenshotId=evidenceId;fs.writeFileSync(path.join(dir,evidenceId+'.jpg'),image);}}catch{/* Screenshot unavailable must not fabricate a verified result. */}}
  clearTimeout(timer);combined.removeEventListener('abort',stop);await browser?.close().catch(()=>{});
 }
}

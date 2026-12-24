import type {Browser,BrowserContext} from 'playwright-core';
import {exercisePlannedInteractions} from './prototypePlannedInteractionAcceptance.js';
import type {PrototypeInteractionPlan} from './prototypeInteractionPlan.js';
import {checkPrototypeBackdrops as checkSystemBackdrops} from './prototypeBackdropAcceptance.js';
import {checkAuthoredPrototypeBackdrops} from './prototypeAuthorBackdropAcceptance.js';
import type {PrototypeEditPlan} from './prototypeEditPlan.js';
import {checkVisibleOverlayExpectations,type OverlayExpectation} from './prototypeOverlayAcceptance.js';
import {checkHoverExpectations,type HoverExpectation} from './prototypeHoverAcceptance.js';
import {checkVisibleStyleExpectations,type StyleExpectation} from './prototypeStyleAcceptance.js';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {desktopPreviewBrowser} from './desktopPreviewBrowser.js';
import {PreviewBrowserUnavailableError} from './prototypePreviewAvailability.js';
export {PreviewBrowserUnavailableError} from './prototypePreviewAvailability.js';
import {interactionTarget} from '../../web/src/prototypeInteractionHints.js';
/** Overall browser probe budget; individual unclickable controls still fail promptly. */
export const PROTOTYPE_BROWSER_VERIFICATION_TIMEOUT_MS = 8 * 60_000;
export function prototypeBrowserExecutable():string|undefined{
 const candidates=[process.env.PM_DESIGN_PREVIEW_BROWSER,
  ...(process.platform==='darwin'?['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']:[]),
  ...(process.platform==='win32'?[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).flatMap(root=>[path.join(root!,'Google/Chrome/Application/chrome.exe'),path.join(root!,'Microsoft/Edge/Application/msedge.exe')]):[]),
  '/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'];
 return candidates.find(p=>p&&fs.existsSync(p));
}
/** Isolated, disposable browser: no cookies, credentials, real requests,
 * permissions or downloads. Only the complete preview artifact is exercised. */
export type PrototypePreviewBrowser=Pick<Browser,'close'|'newContext'>;
export function canSharePrototypePreviewBrowser(){return !(process.env.PM_DESIGN_DESKTOP_PREVIEW==='1'&&process.send);}
export async function createPrototypePreviewBrowser(signal?:AbortSignal):Promise<PrototypePreviewBrowser>{
 signal?.throwIfAborted();
 const embedded=process.env.PM_DESIGN_DESKTOP_PREVIEW==='1' && !!process.send;
 const browser=await (embedded ? desktopPreviewBrowser(signal) : chromium.launch({executablePath:prototypeBrowserExecutable(),headless:true,timeout:10_000})).catch(error=>{signal?.throwIfAborted();throw new PreviewBrowserUnavailableError(embedded?'App 内置预览验收暂不可用：'+(error instanceof Error?error.message:String(error)):'预览验收浏览器不可用，请安装 Chrome/Edge 或配置 PM_DESIGN_PREVIEW_BROWSER；尚未通过交互验收');});
 return browser;
}
export async function probePrototypePreview(html:string,signal?:AbortSignal,screenId?:string,requiredScreens?:string[],styleChecks:StyleExpectation[]=[],hoverChecks:HoverExpectation[]=[],overlayChecks:OverlayExpectation[]=[],presentationChanges:PrototypeEditPlan["presentationChanges"]=[],references:PrototypeEditPlan["references"]=[],strictVisualChecks=true,interactionPlan?:PrototypeInteractionPlan,verifyBusinessInteractions=false,sharedBrowser?:PrototypePreviewBrowser){
 const checkPrototypeBackdrops=html.includes('data-pm-author-preview')?checkAuthoredPrototypeBackdrops:checkSystemBackdrops;
 signal?.throwIfAborted();
 const browser=sharedBrowser||await createPrototypePreviewBrowser(signal);
 let context:BrowserContext|undefined;
 const stop=()=>{void browser.close().catch(()=>{});};signal?.addEventListener('abort',stop,{once:true});
 let timedOut=false;const deadline=setTimeout(()=>{timedOut=true;stop();},PROTOTYPE_BROWSER_VERIFICATION_TIMEOUT_MS);
 try{
  signal?.throwIfAborted();
  context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block',acceptDownloads:false});
  await context.route('**/*',route=>route.abort());
  context.on('page',page=>{page.on('dialog',dialog=>void dialog.dismiss());page.on('download',download=>void download.cancel());});
  const page=await context.newPage();page.setDefaultTimeout(5000);
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  const reset=async()=>{await page.goto('about:blank');errors.length=0;await page.setContent(html,{waitUntil:'domcontentloaded',timeout:5000});if(screenId){await page.evaluate(id=>window.postMessage({type:'pm-runtime-navigate',screenId:id},'*'),screenId);}await page.waitForTimeout(50);};
  const verifiedStyles=new Set<number>();
  const verifiedOverlays=new Set<number>();
  const checkStyles=async()=>{
   await checkPrototypeBackdrops(page);
   const pendingOverlays=overlayChecks.map((item,index)=>({item,index})).filter(entry=>!verifiedOverlays.has(entry.index));
   for(const index of await checkVisibleOverlayExpectations(page,pendingOverlays.map(entry=>entry.item)))verifiedOverlays.add(pendingOverlays[index].index);
   const pending=styleChecks.map((item,index)=>({item,index})).filter(entry=>!verifiedStyles.has(entry.index));
   for(const index of await checkVisibleStyleExpectations(page,pending.map(entry=>entry.item)))verifiedStyles.add(pending[index].index);
  };
  const assertErrors=()=>{if(errors.length)throw new Error('预览交互执行失败：'+errors[0].slice(0,240));};
  await reset();assertErrors();await checkStyles();
  const mobile=await page.evaluate(id=>{const active=(id?document.getElementById(id):null)||Array.from(document.querySelectorAll('.screen')).find(el=>el.getClientRects().length>0&&getComputedStyle(el).display!=='none')||document.querySelector('[data-pm-platform]');return active?.getAttribute('data-pm-platform')==='mobile';},screenId||'');
  for(const viewport of (mobile?[{width:390,height:844}]:[{width:1280,height:800},{width:1024,height:768}])){
    await page.setViewportSize(viewport);await page.waitForTimeout(40);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
    if(overflow&&strictVisualChecks)throw new Error(`预览布局验收失败：${viewport.width}px 视口出现整页横向溢出，宽表应在列表容器内滚动`);
  }
  await page.setViewportSize(mobile?{width:390,height:844}:{width:1280,height:800});
  if(requiredScreens?.length){
   // Real clicks, not host navigation: one visible menu must reach every confirmed
   // main screen and hide the preceding screen. Check the complete preview.
   for(const target of requiredScreens){
    await reset();signal?.throwIfAborted();
    const selector='[data-pm-target='+JSON.stringify(target)+'],[data-target='+JSON.stringify(target)+'],[aria-controls='+JSON.stringify(target)+'],a[href='+JSON.stringify('#'+target)+'],[onclick*='+JSON.stringify(target)+']';
    const entries=page.locator(selector);
    let entry:ReturnType<typeof page.locator>|null=null;
    for(let index=0;index<await entries.count();index++){
     const candidate=entries.nth(index);
     if(await candidate.isVisible() && await candidate.isEnabled() && await candidate.getAttribute("aria-disabled")!=="true"){entry=candidate;break;}
    }
    if(!entry)throw new Error("页面清单导航验收失败：找不到可点击入口 "+target);
    await entry.click();await page.waitForTimeout(50);assertErrors();await checkPrototypeBackdrops(page);
    const shown=await page.evaluate(ids=>ids.filter(id=>{const el=document.getElementById(id);return el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=="hidden";}),requiredScreens);
    if(shown.length!==1||shown[0]!==target)throw new Error("页面清单导航验收失败：点击后未单独展示 "+target);
   }
   await reset();
  }
  const actions=await page.locator('button,[role="button"],a[onclick],[data-pm-target],[onclick]').evaluateAll(elements=>elements.filter(el=>{
   const node=el as HTMLElement;return !!(node.offsetWidth&&node.offsetHeight)&&!node.matches(':disabled,[aria-disabled="true"]');
  }).map(el=>({id:el.id,target:el.getAttribute('data-pm-target'),onclick:el.getAttribute('onclick'),label:(el.textContent||'').trim().slice(0,80),index:elements.indexOf(el)})));
  const seen=new Set<string>();
  for(const action of verifyBusinessInteractions?actions:[]){
   const target=html.includes('data-pm-author-preview')?action.target||null:interactionTarget(action);
   const navigation=/^(查看|详情|新增|新建|创建|编辑|删除|返回|关闭|取消)/.test(action.label);
   if(interactionPlan){
    // Dynamic requirements are exercised once below. Smoke-test only authored baseline bindings here.
    if(!interactionPlan.baseline.some(old=>action.id?old.triggerId===action.id:old.label===action.label&&(!old.binding||old.binding===action.onclick)))continue;
   }else if(!target&&!action.onclick&&!navigation)continue;
   const signature=[target,action.label,action.onclick?.replace(/(['"])(?:\\.|(?!\1).)*\1/g,'"?"').replace(/\d+/g,'#')].join('|');
   if(seen.has(signature))continue;seen.add(signature);
   await reset();signal?.throwIfAborted();
   const control=page.locator('button,[role="button"],a[onclick],[data-pm-target],[onclick]').nth(action.index);
   const before=await page.locator('body').innerHTML();
   const visibleBefore=new Set(await checkPrototypeBackdrops(page));
   await control.click();await page.waitForTimeout(50);assertErrors();await checkStyles();
   if(!interactionPlan&&navigation&&!target&&await page.locator('body').innerHTML()===before)throw new Error(`预览交互验收失败：「${action.label}」点击后没有可见响应`);
   const visibleAfter=await checkPrototypeBackdrops(page);
   const openedTargets=target?[target]:await page.evaluate(ids=>ids.filter(id=>!ids.some(parentId=>parentId!==id&&document.getElementById(parentId)?.contains(document.getElementById(id)))),visibleAfter.filter(id=>!visibleBefore.has(id)));
   for(const target of openedTargets){
    const visible=await page.evaluate(id=>{const el=document.getElementById(id);return !!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';},target);
    if(visible){const outside=await page.evaluate(id=>{const e=document.getElementById(id)!;if(!e.matches('.modal,.drawer,[role=dialog]'))return false;const r=e.getBoundingClientRect();return r.left< -2||r.right>innerWidth+2||r.top< -2||r.bottom>innerHeight+2;},target);if(outside&&strictVisualChecks)throw new Error('预览布局验收失败：弹窗或抽屉超出视口 '+target);}
    if(!visible)throw new Error(`预览交互验收失败：「${action.label||'操作'}」未展示目标 ${target}`);
    // Exercise one close/back path from the newly visible surface, not a
    // manufactured modal or empty handler that merely avoids an exception.
    const surface=page.locator('[id='+JSON.stringify(target)+']');
    const close=surface.getByRole('button',{name:/^(返回.*|取消|关闭|×|✕)$/}).or(surface.getByRole('link',{name:/^(返回.*|取消|关闭)$/})).first();
    if(!interactionPlan&&await close.isVisible()){
     await close.click();await page.waitForTimeout(30);assertErrors();await checkPrototypeBackdrops(page);
     const remains=await page.evaluate(id=>{const el=document.getElementById(id);return !!el&&el.getClientRects().length>0;},target);
     if(remains)throw new Error(`预览交互验收失败：${target} 的关闭或返回未生效`);
    }
   }
  }
  // Only pending style contracts need pagination. Hidden rows are not evidence
  // of a missing element, and their dimensions cannot be checked while hidden.
  if(styleChecks.some((_item,index)=>!verifiedStyles.has(index))){
   await reset();await checkStyles();
   for(let attempt=0;attempt<8&&styleChecks.some((_item,index)=>!verifiedStyles.has(index));attempt++){
    const scopeIds=[...new Set(styleChecks.filter((_item,index)=>!verifiedStyles.has(index)).map(item=>item.screenId))];
    let advanced=false;
    for(const scopeId of scopeIds){
     const scope=page.locator('[id='+JSON.stringify(scopeId)+']');
     const next=scope.locator('[data-page-delta="1"],button[aria-label="下一页"],button[title="下一页"],button[aria-label="Next page"],button[title="Next page"]').first();
     if(!await next.isVisible()||!await next.isEnabled()||await next.getAttribute('aria-disabled')==='true')continue;
     const before=await scope.innerHTML();
     await next.click();await page.waitForTimeout(50);assertErrors();await checkStyles();
     advanced=advanced||before!==await scope.innerHTML();
    }
    if(!advanced)break;
   }
  }
  for(const change of verifyBusinessInteractions?presentationChanges:[]){
   await reset();
   if(change.parentScreenId){await page.evaluate(id=>window.postMessage({type:'pm-runtime-navigate',screenId:id},'*'),change.parentScreenId);await page.waitForTimeout(50);}
   let entry=await page.evaluate(id=>{
    const nodes=Array.from(document.querySelectorAll('button,a,[role="button"],[data-pm-target]'));
    const node=nodes.find(n=>n.getClientRects().length>0 && Array.from(n.attributes).some(a=>['data-pm-target','data-target','aria-controls','onclick','href'].includes(a.name)&&(a.value===id||a.value==='#'+id||a.name==='onclick'&&a.value.includes(id))));
    if(!node)return null;node.setAttribute('data-pm-accept-entry','true');return true;
   },change.surfaceId);
   const target=page.locator(`[id=${JSON.stringify(change.surfaceId)}]`);
   if(entry){await page.locator('[data-pm-accept-entry="true"]').first().click();await page.waitForTimeout(60);assertErrors();}
   else {
    // Delegated handlers need not contain the target ID in their markup.
    // Verify the real effect of a bounded set of visible business entries.
    const candidates=page.getByRole('button',{name:/详情|查看|编辑|新增|新建/}).or(page.getByRole('link',{name:/详情|查看|编辑|新增|新建/}));
    const count=Math.min(await candidates.count(),12);
    for(let index=0;index<count;index++){
     await reset();if(change.parentScreenId){await page.evaluate(id=>window.postMessage({type:'pm-runtime-navigate',screenId:id},'*'),change.parentScreenId);await page.waitForTimeout(50);}
     const candidate=candidates.nth(index);if(!await candidate.isVisible()||!await candidate.isEnabled())continue;
     await candidate.click();await page.waitForTimeout(60);
     if(await target.isVisible()){assertErrors();entry=true;break;}
    }
   }
   await checkPrototypeBackdrops(page);
   if(!entry)throw new Error(`页面转换验收失败：${change.surfaceId} 原入口尚未打开目标，请仅修复该目标的入口依赖`);
   if(!await target.isVisible())throw new Error(`页面转换验收失败：点击原入口后 ${change.surfaceId} 未展示`);
   for(const reference of references.filter(r=>r.alignLayout&&r.forSurfaceIds.includes(change.surfaceId))){
    const mismatch=await page.evaluate(({referenceId,targetId})=>{
     const original=document.getElementById(referenceId),target=document.getElementById(targetId);if(!original||!target)return null;
     const copy=original.cloneNode(true) as HTMLElement;copy.hidden=false;copy.style.cssText+=';display:block!important;position:fixed!important;left:0!important;top:0!important;visibility:hidden!important;width:'+target.getBoundingClientRect().width+'px!important';document.body.append(copy);
     const columns=(root:Element)=>{const grids=[root,...Array.from(root.querySelectorAll('[class*="form-grid"],[class*="formGrid"],[class*="fields-grid"]'))];for(const grid of grids){const style=getComputedStyle(grid);if(style.display==='grid'&&grid.querySelectorAll('label,dt').length>1){const value=style.gridTemplateColumns;return value==='none'?null:value.split(/\s+(?![^()]*\))/).length;}}return null;};
     try{const expected=columns(copy),actual=columns(target);return expected&&actual&&expected!==actual?{expected,actual}:null;}finally{copy.remove();}
    },{referenceId:reference.surfaceId,targetId:change.surfaceId});
    if(mismatch&&strictVisualChecks)throw new Error(`页面布局验收失败：${change.surfaceId} 字段为 ${mismatch.actual} 列，参考页面为 ${mismatch.expected} 列`);
   }
   const back=target.getByRole('button',{name:/^(返回.*|取消|关闭|×|✕)$/}).or(target.getByRole('link',{name:/^(返回.*|取消|关闭)$/})).first();
   if(!await back.isVisible())throw new Error(`页面转换验收失败：${change.surfaceId} 缺少可用返回或取消按钮`);
   await back.click();await page.waitForTimeout(60);assertErrors();await checkPrototypeBackdrops(page);
   if(await target.isVisible())throw new Error(`页面转换验收失败：返回后 ${change.surfaceId} 仍然展示`);
   if(change.parentScreenId&&!await page.locator(`[id=${JSON.stringify(change.parentScreenId)}]`).isVisible())throw new Error('页面转换验收失败：返回后原宿主页面未恢复');
  }
  if(hoverChecks.length){await reset();await checkHoverExpectations(page,hoverChecks);assertErrors();}
  if(overlayChecks.some((_item,index)=>!verifiedOverlays.has(index)))throw new Error('弹窗内容验收失败：未能从原有入口打开指定弹窗并检查列表内容');
  if(verifyBusinessInteractions)await exercisePlannedInteractions(page,interactionPlan,reset,screenId);assertErrors();
  const unverified=styleChecks.find((_item,index)=>!verifiedStyles.has(index));
  if(unverified)throw new Error(`样式验收失败：未能展示或定位「${unverified.label}」(${unverified.id||unverified.nodeId||unverified.surfaceId})，请保留目标元素并提供可打开入口后复验。`);
 }catch(error){if(signal?.aborted)throw signal.reason;if(!timedOut&&interactionPlan&&error instanceof Error&&error.name==='TimeoutError')throw new Error('[INTERACTION_ACTION_UNRESOLVED] 交互定位未确认：已有控件操作超时，需核对前置条件或遮罩，不能视为浏览器环境不可用');if(timedOut || (error instanceof Error && error.name==='TimeoutError'))throw new PreviewBrowserUnavailableError('预览交互验收超时，尚未通过验证，正式原型保持不变');throw error;}finally{clearTimeout(deadline);signal?.removeEventListener('abort',stop);if(context&&typeof context.close==='function')await context.close().catch(()=>{});if(!sharedBrowser)await browser.close();}
}

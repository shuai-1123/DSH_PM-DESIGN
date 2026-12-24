import {createPrototypeDirectoryIsolation} from './prototypeDirectoryIsolation';
import {recoverAuthoredPageState} from './prototypeAuthorPageState';
import {createDirectoryPageNavigation} from './prototypeDirectoryNavigation';
import {prototypeHandlerReferences} from '../../shared/prototypePageRules';
import {authorControlTargetsPage,findAuthorNavigationControl,navigateAuthorPrototype,revealAuthorNavigationControl} from './prototypeAuthorRuntime';
import {ensurePrototypeInteractionRuntime,applyPrototypeScreenVisibility,syncPrototypeScreenHosts,type PrototypeRuntimeWindow} from './prototypeRuntime';
import {installInteractionHints} from './prototypeInteractionHints';

const win=window as PrototypeRuntimeWindow;
const previewHost=(window as Window & {__pmPreviewHost?:Window}).__pmPreviewHost||window.parent;
let cleanup:(()=>void)|undefined;
const config=()=> (win as typeof win & {__pmAuthorPreviewConfig?:{screenId:string;overlayId:string;pageIds:string[];directoryPageIds?:string[];documentSurfaceIds?:string[];directoryClasses?:Record<string,string>;legacyNavigation?:boolean}}).__pmAuthorPreviewConfig;
const authorPreview=()=>Boolean(config());
let lastPage='';let frame=0;let pendingScreenId='';let nativeInteraction=false;
const legacyBoundary=config()?.legacyNavigation?createPrototypeDirectoryIsolation(document,()=>config()?.pageIds||[]):undefined;
function recoverLegacy(id:string){if(!legacyBoundary)return;const el=document.getElementById(id);if(!el)return;const change=recoverAuthoredPageState(document,el);if(change){if(change.value===null)el.removeAttribute(change.name);else el.setAttribute(change.name,change.value);}}
const visible=(id:string)=>{const node=document.getElementById(id);if(!node||!node.getClientRects().length)return false;const style=getComputedStyle(node);return style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse';};
function reportAuthorPage(){
 frame=0;if(pendingScreenId){if(!visible(pendingScreenId))return;pendingScreenId='';}const ids=(config()?.pageIds||[]).filter(visible);const id=ids.length===1?ids[0]:ids.includes(lastPage)?lastPage:'';
 if(id&&legacyBoundary&&legacyBoundary.active!==id)legacyBoundary.focus(id);
 if(id&&id!==lastPage){lastPage=id;previewHost.postMessage({type:'pm-prototype-screen',screenId:id},'*');}
}
let navigationSequence=0;
async function requestAuthorNavigation(screenId?:string,overlayId?:string,pageIds?:string[],requestId?:number){
 const sequence=++navigationSequence;legacyBoundary?.release();
 pendingScreenId=screenId&&document.getElementById(screenId)?screenId:'';
 const state=config();if(state&&pageIds){const ids=[...new Set(pageIds)];state.pageIds=ids;state.directoryPageIds=ids;}
 // Dispatch through an existing authored entry, including delegated event handlers.
 // Never mutate root classes, hidden attributes or layout styles here.
 // Overlay opening still uses its authored business entry.
 // A selected complete document can use an external storage identity which
 // intentionally does not exist in its authored DOM. No in-page navigation is needed.
 const documentSelected=screenId&&state?.documentSurfaceIds?.includes(screenId)&&!document.getElementById(screenId);
 const candidate=screenId&&!documentSelected&&!visible(screenId)?findAuthorNavigationControl(document,win,screenId):undefined;
 // A menu must identify this binding. Incidental references that hide other
 // roots do not make one menu the entry for every directory item.
 const explicit=candidate&&authorControlTargetsPage(candidate,win,screenId!);
 const refs=candidate?[...new Set(prototypeHandlerReferences(candidate.getAttribute('onclick')||''))]:[];
 const inNavigation=candidate?.closest('nav,aside,[role="navigation"],[role="menu"],[role="menubar"],[role="tablist"],.sidebar,.side-nav,.tabs')||candidate?.matches('a[href^="#"],[role="tab"],[role="menuitem"]');
 const menu=candidate&&(explicit&&(!legacyBoundary||inNavigation)||refs.length===1&&refs[0]===screenId)?candidate:undefined;
 if(menu)menu.click();
 // Let authored asynchronous state updates finish; never force root visibility.
 if(menu&&screenId&&!visible(screenId)){
  const until=Date.now()+1500;
  while(sequence===navigationSequence&&!visible(screenId)&&Date.now()<until)await new Promise(resolve=>setTimeout(resolve,25));
 }
 if(sequence!==navigationSequence)return;
 if(screenId&&!documentSelected&&!visible(screenId)){
  const directory=createDirectoryPageNavigation(document,window,()=>state?.directoryPageIds||state?.pageIds||[]);
  try{if(!directory.focus(screenId)&&legacyBoundary){recoverLegacy(screenId);directory.focus(screenId);if((config()?.directoryPageIds||[]).includes(screenId))legacyBoundary.focus(screenId,{revealHidden:true});}}catch{/* A broken authored route must leave the current page usable. */}
 }
 const results=navigateAuthorPrototype(document,win,undefined,overlayId);
 if(overlayId&&results.some(result=>result.status==='requested')){
  const until=Date.now()+1500;
  while(sequence===navigationSequence&&!visible(overlayId)&&Date.now()<until)await new Promise(resolve=>setTimeout(resolve,25));
 }
 if(sequence!==navigationSequence)return;
 // Coalesce queued requests before acknowledging a navigation transaction.
 await new Promise<void>(resolve=>setTimeout(resolve,0));
 if(sequence!==navigationSequence)return;
 const unavailable=Boolean(screenId&&!documentSelected&&!visible(screenId))||Boolean(overlayId&&!visible(overlayId))||results.some(result=>result.status==='missing'||result.status==='unavailable');
 if(unavailable){pendingScreenId='';legacyBoundary?.reset();}
 else if(screenId){
  pendingScreenId='';lastPage=screenId;legacyBoundary?.focus(screenId);
  revealAuthorNavigationControl(document,win,screenId);
  requestAnimationFrame(()=>{if(sequence===navigationSequence)revealAuthorNavigationControl(document,win,screenId);});
 }
 previewHost.postMessage({type:'pm-runtime-navigation-result',unavailable,targetVisible:documentSelected||Boolean(screenId&&visible(screenId)),visiblePageIds:(state?.pageIds||[]).filter(visible),screenId:screenId||'',overlayId:overlayId||'',origin:'directory',requestId},'*');
}
function ready(){
 if(authorPreview()){
  // srcdoc inherits the host URL as its base. Hash-only author links must stay
  // inside this document instead of navigating the iframe back to the host app.
  document.addEventListener('click',event=>{
   if(event.isTrusted){pendingScreenId='';navigationSequence++;nativeInteraction=true;legacyBoundary?.release();}
   if(legacyBoundary){const control=event.target instanceof Element?event.target.closest('[data-pm-target],[aria-controls],a[href],[onclick]'):null;if(control){const refs=[control.getAttribute('data-pm-target')||'',...(control.getAttribute('aria-controls')||'').split(/\s+/),(control.getAttribute('href')||'').replace(/^#/,''),...prototypeHandlerReferences(control.getAttribute('onclick')||'')];const ids=[...new Set(refs.filter(id=>(config()?.directoryPageIds||[]).includes(id)))];if(ids.length===1){const id=ids[0],sequence=navigationSequence;setTimeout(()=>{if(sequence!==navigationSequence)return;legacyBoundary.release();if(!visible(id)){createDirectoryPageNavigation(document,window,()=>config()?.directoryPageIds||[]).focus(id);if(!visible(id)){recoverLegacy(id);createDirectoryPageNavigation(document,window,()=>config()?.directoryPageIds||[]).focus(id);legacyBoundary.focus(id,{revealHidden:true});}}if(visible(id)){legacyBoundary.focus(id);schedule();}},0);}}}
   if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
   const href=anchor?.getAttribute('href');if(!href?.startsWith('#')||anchor?.hasAttribute('download')||anchor?.getAttribute('target'))return;
   event.preventDefault();if(location.hash!==href)location.hash=href;else {try{document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView();}catch{}}
  });
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(reportAuthorPage);};
  for(const event of ['click','change','toggle','close'])document.addEventListener(event,schedule,true);
  window.addEventListener('hashchange',schedule);window.addEventListener('popstate',schedule);
  // Authored handlers can render after the click frame (timers, fetch or React).
  // Observe their result without polling or altering business DOM/state.
  new MutationObserver(records=>{if(legacyBoundary){const shown=(config()?.pageIds||[]).filter(visible);if(shown.length===1)legacyBoundary.focus(shown[0]);legacyBoundary.observe(records,{fromInteraction:nativeInteraction});}schedule();}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,...(legacyBoundary?{}:{attributeFilter:['class','style','hidden','id','open','aria-hidden']})});
  window.addEventListener('pageshow',schedule);
  document.addEventListener('visibilitychange',schedule);
  const state=config()!;requestAuthorNavigation(state.screenId,state.overlayId);
 }else ensurePrototypeInteractionRuntime(document,window);
 previewHost.postMessage({type:'pm-runtime-ready'},'*');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
window.addEventListener('message',async event=>{
 if(event.source!==previewHost)return;
 const data=event.data||{};
 if(data.type==='pm-runtime-navigate'){
  if(authorPreview()){requestAuthorNavigation(data.screenId?String(data.screenId):undefined,data.overlayId?String(data.overlayId):undefined,Array.isArray(data.pageIds)?data.pageIds.map(String):undefined,typeof data.requestId==='number'?data.requestId:undefined);return;}
  ensurePrototypeInteractionRuntime(document,window);
  if(data.screenId)win.switchScreen?.(String(data.screenId));
  document.querySelectorAll('.modal.show,.modal-overlay.show,.drawer.show,.drawer-overlay.show,[role="dialog"].show').forEach(el=>{if(el.id===data.overlayId)return;el.classList.remove('show');(el as HTMLElement).style.removeProperty('display');});
  if(data.overlayId)win.openModal?.(String(data.overlayId));
  const active=document.querySelector('.screen.active')||document.querySelector('.screen');
  if(data.screenId)revealAuthorNavigationControl(document,win,String(data.screenId));
  if(active){active.classList.add('active');document.querySelectorAll('.screen').forEach(el=>applyPrototypeScreenVisibility(document,el,el===active));syncPrototypeScreenHosts(document,active);previewHost.postMessage({type:'pm-prototype-screen',screenId:active.id},'*');}
 }
 if(data.type==='pm-runtime-hints'){cleanup?.();cleanup=undefined;if(data.enabled)cleanup=installInteractionHints(document,text=>previewHost.postMessage({type:'pm-runtime-hint',text},'*'),{authorMode:authorPreview()});}
 if(data.type==='pm-runtime-request'&&data.action==='screenshot'&&typeof data.id==='string'){
  try{previewHost.postMessage({type:'pm-runtime-result',id:data.id,result:(()=>{const clone=document.documentElement.cloneNode(true) as HTMLElement;// CSS-in-JS/Tailwind may insert rules through CSSOM; outerHTML omits them.
const liveStyles=document.querySelectorAll('style');
const copiedStyles=clone.querySelectorAll('style');
liveStyles.forEach((style,i)=>{try{if(style.sheet)copiedStyles[i].textContent=Array.from(style.sheet.cssRules).map(rule=>rule.cssText).join('\n');}catch{/* Keep authored text if the sheet is not readable. */}});
const originals=document.querySelectorAll('input,textarea,select');const copies=clone.querySelectorAll('input,textarea,select');originals.forEach((node,i)=>{const copy=copies[i] as HTMLInputElement;if(node instanceof HTMLInputElement){copy.setAttribute('value',node.value);if(node.checked)copy.setAttribute('checked','');else copy.removeAttribute('checked');}if(node instanceof HTMLTextAreaElement)copy.textContent=node.value;if(node instanceof HTMLSelectElement)Array.from(copy.querySelectorAll('option')).forEach((option,j)=>option.toggleAttribute('selected',node.options[j].selected));});return {html:'<!doctype html>'+clone.outerHTML,width:innerWidth,height:innerHeight};})()},'*');}
  catch(error){previewHost.postMessage({type:'pm-runtime-result',id:data.id,error:error instanceof Error?error.message:'截图失败'},'*');}
 }
});

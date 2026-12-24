import {createPrototypeDirectoryIsolation} from './prototypeDirectoryIsolation';
import {prototypeHandlerReferences} from '../../shared/prototypePageRules';
import {navigateAuthorPrototype} from './prototypeAuthorRuntime';
import {ensurePrototypeInteractionRuntime,applyPrototypeScreenVisibility,syncPrototypeScreenHosts,type PrototypeRuntimeWindow} from './prototypeRuntime';
import {installInteractionHints} from './prototypeInteractionHints';

const win=window as PrototypeRuntimeWindow;
let cleanup:(()=>void)|undefined;
const config=()=> (win as typeof win & {__pmAuthorPreviewConfig?:{screenId:string;overlayId:string;pageIds:string[];directoryPageIds?:string[];directoryClasses?:Record<string,string>}}).__pmAuthorPreviewConfig;
const authorPreview=()=>Boolean(config());
let lastPage='';let frame=0;let unresolvedNavigation=false;
const directoryIsolation=createPrototypeDirectoryIsolation(document,()=>config()?.pageIds||[],()=>config()?.directoryClasses||{});
let authoredDirectoryRequest='';
let navigationEpoch=0;let directoryPending=false;
let nativeInteraction=false;let nativeNavigationObserved=false;
const visible=(id:string)=>{const node=document.getElementById(id);if(!node||!node.getClientRects().length)return false;const style=getComputedStyle(node);return style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse';};
function reportAuthorPage(){
 frame=0;if(directoryPending)return;if(authoredDirectoryRequest&&directoryIsolation.focus(authoredDirectoryRequest)){lastPage=authoredDirectoryRequest;authoredDirectoryRequest='';unresolvedNavigation=false;nativeInteraction=false;nativeNavigationObserved=false;parent.postMessage({type:'pm-prototype-screen',screenId:lastPage},'*');parent.postMessage({type:'pm-runtime-navigation-result',unavailable:false},'*');}
 const nativePage=nativeNavigationObserved?directoryIsolation.followNative():'';if(nativePage){nativeInteraction=false;nativeNavigationObserved=false;lastPage=nativePage;unresolvedNavigation=false;parent.postMessage({type:'pm-prototype-screen',screenId:nativePage},'*');parent.postMessage({type:'pm-runtime-navigation-result',unavailable:false},'*');}
 if(unresolvedNavigation)return;const ids=(config()?.pageIds||[]).filter(visible);
 const id=ids.length===1?ids[0]:ids.includes(lastPage)?lastPage:'';
 if(id&&id!==lastPage){lastPage=id;parent.postMessage({type:'pm-prototype-screen',screenId:id},'*');}
}
function requestAuthorNavigation(screenId?:string,overlayId?:string,pageIds?:string[],requestId?:number){
 const epoch=++navigationEpoch;directoryPending=true;authoredDirectoryRequest='';nativeInteraction=false;nativeNavigationObserved=false;
 const state=config();if(state&&pageIds){state.pageIds=[...new Set(pageIds)];state.directoryPageIds=state.pageIds;}
 // A scope selection is a host view change, not a click on a business action.
 // Resolve explicit bound roots directly. Only older CSS-state pages whose
 // layout cannot yet be read use their authored entry to initialize that state.
 const bound=Boolean(screenId&&state?.directoryPageIds?.includes(screenId));
 const focused=Boolean(screenId&&bound&&directoryIsolation.focus(screenId,{revealHidden:true}));
 const result=focused?[{id:screenId!,status:'active' as const}]:navigateAuthorPrototype(document,win,screenId);
 if(screenId&&!focused)directoryIsolation.focus(screenId,{revealHidden:bound});
 if(overlayId)result.push(...navigateAuthorPrototype(document,win,undefined,overlayId));
 requestAnimationFrame(()=>{
  if(epoch!==navigationEpoch)return;
  requestAnimationFrame(()=>{
   if(epoch!==navigationEpoch)return;
   if(screenId)directoryIsolation.focus(screenId,{revealHidden:Boolean(state?.directoryPageIds?.includes(screenId))});
   directoryPending=false;authoredDirectoryRequest='';
   const unavailable=result.some(item=>!directoryIsolation.reachable(item.id));unresolvedNavigation=unavailable;
   if(screenId&&!unavailable){lastPage=screenId;parent.postMessage({type:'pm-prototype-screen',screenId,origin:'directory',requestId},'*');}
   parent.postMessage({type:'pm-runtime-navigation-result',unavailable,origin:'directory',requestId},'*');reportAuthorPage();
  });
 });
}
function ready(){
 if(authorPreview()){
  // Native controls own page state. Saved-directory isolation is a separate,
  // reversible host boundary that excludes other directory roots.
  document.addEventListener('click',event=>{
   if(event.isTrusted){++navigationEpoch;directoryPending=false;nativeInteraction=true;nativeNavigationObserved=false;}
   const control=(event.target instanceof Element?event.target.closest('[data-pm-target],[aria-controls],a[href],button,[role="button"],[onclick]'):null);if(!control)return;
   const refs=[control.getAttribute('data-pm-target')||'',...(control.getAttribute('aria-controls')||'').split(/\s+/),(control.getAttribute('href')||'').replace(/^#/,''),...prototypeHandlerReferences(control.getAttribute('onclick')||'')];
   authoredDirectoryRequest=refs.find(id=>(config()?.pageIds||[]).includes(id))||'';
  },true);
  document.addEventListener('submit',event=>{if(event.isTrusted){++navigationEpoch;directoryPending=false;nativeInteraction=true;}},true);
  const observer=new MutationObserver(records=>{
   if(nativeInteraction&&records.some(record=>record.type==='attributes'&&['hidden','class','style'].includes(record.attributeName||'')&&record.target instanceof Element&&(config()?.pageIds||[]).includes(record.target.id)&&record.oldValue!==record.target.getAttribute(record.attributeName!)))nativeNavigationObserved=true;
   directoryIsolation.observe(records,{fromInteraction:nativeInteraction});if(!frame)frame=requestAnimationFrame(reportAuthorPage);});
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true});
  const schedule=(event?:Event)=>{if(event?.isTrusted)unresolvedNavigation=false;if(!frame)frame=requestAnimationFrame(reportAuthorPage);};
  for(const event of ['click','change','toggle','close','transitionend','animationend'])document.addEventListener(event,schedule,true);
  window.addEventListener('hashchange',schedule);window.addEventListener('popstate',schedule);window.addEventListener('resize',schedule);
  const state=config()!;requestAuthorNavigation(state.screenId,state.overlayId);
 }else ensurePrototypeInteractionRuntime(document,window);
 parent.postMessage({type:'pm-runtime-ready'},'*');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
window.addEventListener('message',async event=>{
 if(event.source!==parent)return;
 const data=event.data||{};
 if(data.type==='pm-runtime-navigate'){
  if(authorPreview()){requestAuthorNavigation(data.screenId?String(data.screenId):undefined,data.overlayId?String(data.overlayId):undefined,Array.isArray(data.pageIds)?data.pageIds.map(String):undefined,typeof data.requestId==='number'?data.requestId:undefined);return;}
  ensurePrototypeInteractionRuntime(document,window);
  if(data.screenId)win.switchScreen?.(String(data.screenId));
  document.querySelectorAll('.modal.show,.modal-overlay.show,.drawer.show,.drawer-overlay.show,[role="dialog"].show').forEach(el=>{if(el.id===data.overlayId)return;el.classList.remove('show');(el as HTMLElement).style.removeProperty('display');});
  if(data.overlayId)win.openModal?.(String(data.overlayId));
  const active=document.querySelector('.screen.active')||document.querySelector('.screen');
  if(active){active.classList.add('active');document.querySelectorAll('.screen').forEach(el=>applyPrototypeScreenVisibility(document,el,el===active));syncPrototypeScreenHosts(document,active);parent.postMessage({type:'pm-prototype-screen',screenId:active.id},'*');}
 }
 if(data.type==='pm-runtime-hints'){cleanup?.();cleanup=undefined;if(data.enabled)cleanup=installInteractionHints(document,text=>parent.postMessage({type:'pm-runtime-hint',text},'*'),{authorMode:authorPreview()});}
 if(data.type==='pm-runtime-request'&&data.action==='screenshot'&&typeof data.id==='string'){
  try{parent.postMessage({type:'pm-runtime-result',id:data.id,result:(()=>{const clone=document.documentElement.cloneNode(true) as HTMLElement;// CSS-in-JS/Tailwind may insert rules through CSSOM; outerHTML omits them.
const liveStyles=document.querySelectorAll('style');
const copiedStyles=clone.querySelectorAll('style');
liveStyles.forEach((style,i)=>{try{if(style.sheet)copiedStyles[i].textContent=Array.from(style.sheet.cssRules).map(rule=>rule.cssText).join('\n');}catch{/* Keep authored text if the sheet is not readable. */}});
const originals=document.querySelectorAll('input,textarea,select');const copies=clone.querySelectorAll('input,textarea,select');originals.forEach((node,i)=>{const copy=copies[i] as HTMLInputElement;if(node instanceof HTMLInputElement){copy.setAttribute('value',node.value);if(node.checked)copy.setAttribute('checked','');else copy.removeAttribute('checked');}if(node instanceof HTMLTextAreaElement)copy.textContent=node.value;if(node instanceof HTMLSelectElement)Array.from(copy.querySelectorAll('option')).forEach((option,j)=>option.toggleAttribute('selected',node.options[j].selected));});return {html:'<!doctype html>'+clone.outerHTML,width:innerWidth,height:innerHeight};})()},'*');}
  catch(error){parent.postMessage({type:'pm-runtime-result',id:data.id,error:error instanceof Error?error.message:'截图失败'},'*');}
 }
});

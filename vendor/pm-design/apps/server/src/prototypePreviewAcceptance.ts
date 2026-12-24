import {locatePrototypePageCode} from '../../shared/prototypeCodeLocation.js';
import {validateInteractionPlan} from './prototypeInteractionPlan.js';
import {verifyAvailablePrototypeBrowser,type GeneratedPreviewSession} from './prototypePreviewAvailability.js';
import type {PrototypeEditPlan} from './prototypeEditPlan.js';
import {buildOverlayExpectations} from './prototypeOverlayAcceptance.js';
import {buildHoverExpectations} from './prototypeHoverAcceptance.js';
import {buildStyleExpectations} from './prototypeStyleAcceptance.js';
import type {PrototypePagePlan} from "../../shared/prototypePagePlan.js";
import {validateConfirmedPrototypePages} from "./prototypePagePlanAcceptance.js";
import {validateRemovedPrototypeDomReferences} from './prototypeDomReferences.js';
import {normalizePrototypeForAcceptance} from './prototypeAcceptedContent.js';
import {createHash} from 'node:crypto';
import {parse} from 'parse5';
import {buildPrototypePreviewDocument,PROTOTYPE_PREVIEW_VERSION} from '../../web/src/prototypePreviewDocument.js';
import {prepareAuthorPrototypeHtml} from '../../web/src/prototypeAuthorRuntime.js';
import {listPrototypeSurfacesDeep,validatePrototypeInlineInteractions} from './prototypeSafety.js';
import {missingFinalPrototypeHandlers} from './prototypeFinalInteractions.js';
export type PreviewAcceptanceOptions={onPerformance?:(sample:{totalMs:number;prepareMs:number;browserStarts:number;previewChecks:number;reusedChecks:number;verifiedPreviews:number;requestedPreviews:number})=>void;/** Optional explicit audit; production delivery never redefines business acceptance. */verificationLevel?:"delivery"|"planned-interactions";/** Opt-in only for AI delivery; one browser attempt per run, static checks always run. */generatedSession?:GeneratedPreviewSession;validationMode?:"strict"|"scope";editPlan?:PrototypeEditPlan;styleIntent?:string;styleBaseHtml?:string;scopes?:string[];surfaceIds?:string[];signal?:AbortSignal;confirmedPagePlan?:PrototypePagePlan;/** Deterministic edits of canonical source: validate without rewriting it. */preserveSource?:boolean};
const compiled=new Map<string,Array<{screenId:string;html:string;digest:string;requiredScreens?:string[]}>>();
export function buildAcceptancePreviews(source:string,options:PreviewAcceptanceOptions={}){
 const interactionError=validateInteractionPlan(source,options.editPlan?.interactions,{deferControlResolution:true});if(interactionError)throw new Error(interactionError);
 const key=createHash('sha256').update(PROTOTYPE_PREVIEW_VERSION+source+JSON.stringify([options.scopes,options.surfaceIds,options.confirmedPagePlan,options.validationMode,options.preserveSource,options.editPlan?.interactions])).digest('hex');
 const cached=compiled.get(key);if(cached)return cached;
 const allConfirmedUnresolved=options.validationMode==='scope'&&options.confirmedPagePlan?.pages.every(page=>locatePrototypePageCode(source,page.id).status==='unresolved');
 if(options.confirmedPagePlan&&!allConfirmedUnresolved)validateConfirmedPrototypePages(source,options.confirmedPagePlan,{scopeOnly:options.validationMode==='scope'});
 const surfaces=listPrototypeSurfacesDeep(source);
 const selected=surfaces.filter(s=>s.id&&(options.surfaceIds?.length?options.surfaceIds.includes(s.id):(options.scopes||[]).includes(s.scope||'')));
 const screenIds=new Set(selected.map(s=>s.kind==='screen'?s.id:s.parentScreenId).filter(Boolean));
 let screens=surfaces.filter(s=>s.kind==='screen'&&s.id&&(!selected.length||screenIds.has(s.id)||selected.some(child=>s.html.includes(child.html))));
 // An unresolved confirmed locator retains the full source preview; never invent a page.
 if((options.scopes?.length||options.surfaceIds?.length)&&!selected.length&&!(options.validationMode==='scope'&&options.confirmedPagePlan))throw new Error('预览验收无法定位授权页面');
 // Validate each navigation family once; its details are exercised via controls.
 screens=screens.filter(s=>!s.parentScreenId||!screens.some(parent=>parent.id===s.parentScreenId));
 const result:Array<{screenId:string;html:string;digest:string;requiredScreens?:string[]}>=(screens.length?screens:[{id:undefined}]).map(screen=>{
  const prepared=prepareAuthorPrototypeHtml(source,screen.id||undefined);
  const html=buildPrototypePreviewDocument(source,{screenId:screen.id||undefined});
  const inspected=/data-pm-builder=["']1["']/.test(source)?html:prepared;
  const reasons=[...validatePrototypeInlineInteractions(inspected),...missingFinalPrototypeHandlers(inspected).map(name=>'交互函数 '+name+' 缺失')];
  // Compare only IDs referenced by retained scripts: another scope's scripts
  // intentionally do not survive extraction.
  const ids=new Set<string>();const walk=(n:any)=>{const id=n.attrs?.find((a:any)=>a.name==='id')?.value;if(id)ids.add(id);for(const c of n.childNodes||[])walk(c)};walk(parse(source));
  const retained=new Set<string>();const visit=(n:any)=>{const id=n.attrs?.find((a:any)=>a.name==='id')?.value;if(id)retained.add(id);for(const c of n.childNodes||[])visit(c)};visit(parse(prepared));
  const missingIds=[...prepared.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m=>m[1]).filter(id=>ids.has(id)&&!retained.has(id));
  if(missingIds.length){
    const stubs=[...new Set(missingIds)].map(id=>'<span id="'+id.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"></span>').join('');
    const before=prepared.includes('</body>')?prepared.replace('</body>',stubs+'</body>'):prepared+stubs;
    if(validateRemovedPrototypeDomReferences(before,prepared).length)reasons.push('预览提取遗漏交互元素：'+[...new Set(missingIds)].join('、'));
  }
  if(reasons.length)throw new Error('最终预览验收失败：'+reasons.slice(0,3).join('；'));
  return {screenId:screen.id||'',html,digest:createHash('sha256').update(PROTOTYPE_PREVIEW_VERSION+'\0'+html).digest('hex')};
 });
 if(options.preserveSource || options.editPlan?.interactions?.required.length){
  // File agents deliver one complete source. Exercise that complete document as
  // well as target previews so shared script and navigation dependencies survive.
  const html=buildPrototypePreviewDocument(source);
  const duplicate=result.findIndex(item=>item.html===html);if(duplicate>=0)result.splice(duplicate,1);
  result.unshift({screenId:'',html,digest:createHash('sha256').update(PROTOTYPE_PREVIEW_VERSION+'\0'+html).digest('hex')});
 }
 // Preview confirmed pages independently; never manufacture navigation.
 compiled.set(key,result);if(compiled.size>8)compiled.delete(compiled.keys().next().value!);return result;
}
// Exact final document only. Never cache failed checks or cross runtime versions.
const accepted=new Map<string,number>();
const normalized=new Map<string,string>();
export async function acceptPrototypePreview(source:string,options:PreviewAcceptanceOptions={}){
 const entered=Date.now();
 options.signal?.throwIfAborted();
 const sourceKey=createHash('sha256').update(source).digest('hex');
 if(!options.preserveSource){
 const prior=normalized.get(sourceKey);if(prior)source=prior;else{source=normalizePrototypeForAcceptance(source);normalized.set(sourceKey,source);if(normalized.size>8)normalized.delete(normalized.keys().next().value!);}
 }
 const {probePrototypePreview,createPrototypePreviewBrowser,canSharePrototypePreviewBrowser}=await import('./prototypePreviewBrowser.js');
 const previews=buildAcceptancePreviews(source,options);
 const audit=options.verificationLevel==='planned-interactions';
 const strict=audit&&options.validationMode!=='scope';
 const styleChecks=strict?buildStyleExpectations(options.styleBaseHtml||source,options.styleIntent||'',options):[];
 const overlayChecks=strict?buildOverlayExpectations(options.styleBaseHtml||source,options.styleIntent||'',options):[];
 const baselineHoverChecks=strict?buildHoverExpectations(options.styleBaseHtml||source,options.styleIntent||'',options):[];
 const hoverChecks=strict?(baselineHoverChecks.length?baselineHoverChecks:buildHoverExpectations(source,options.styleIntent||'',options)):[];
 const browserVerified=new Set<string>();
 let shared:ReturnType<typeof createPrototypePreviewBrowser>|undefined;
 let browserStarts=0,previewChecks=0,reusedChecks=0;
 const started=Date.now();
 try{
 for(const preview of previews){
  options.signal?.throwIfAborted();
  const checks=preview.requiredScreens?[]:styleChecks.filter(item=>!preview.screenId||item.screenId===preview.screenId);
  const hovers=preview.requiredScreens?[]:hoverChecks.filter(item=>!preview.screenId||item.screenId===preview.screenId);
  const overlays=preview.requiredScreens?[]:overlayChecks.filter(item=>!preview.screenId||item.screenId===preview.screenId);
  const acceptanceKey=preview.digest+JSON.stringify([checks,hovers,overlays,options.editPlan,options.validationMode,options.verificationLevel]);
  if((accepted.get(acceptanceKey)||0)>Date.now()){reusedChecks++;browserVerified.add(preview.digest);continue;}
  const verified=await verifyAvailablePrototypeBrowser(async()=>{
   let browser:Awaited<ReturnType<typeof createPrototypePreviewBrowser>>|undefined;
   if(canSharePrototypePreviewBrowser()){if(!shared){browserStarts++;shared=createPrototypePreviewBrowser(options.signal);}browser=await shared;}else browserStarts++;
   previewChecks++;await probePrototypePreview(preview.html,options.signal,preview.screenId,preview.requiredScreens,checks,hovers,overlays,options.editPlan?.presentationChanges.filter(c=>!preview.screenId||c.surfaceId===preview.screenId||c.parentScreenId===preview.screenId),options.editPlan?.references,strict,options.editPlan?.interactions,audit,browser);
  },options.generatedSession,options.signal);
  if(!verified)continue; // Never cache an unverified preview as accepted.
  browserVerified.add(preview.digest);
  accepted.set(acceptanceKey,Date.now()+5*60_000);
  if(accepted.size>64)accepted.delete(accepted.keys().next().value!);
 }
 return previews.map(({screenId,digest})=>({screenId,digest,version:PROTOTYPE_PREVIEW_VERSION,browserVerified:browserVerified.has(digest),planId:options.editPlan?.interactions?.planId,performance:{browserStarts,previewChecks,reusedChecks,checkMs:Date.now()-started},verificationLevel:options.verificationLevel||'delivery',interactionVerification:!audit?'not-run':options.editPlan?.interactions?.recognition==='unavailable'?'unavailable':!browserVerified.has(digest)?'unverified':options.editPlan?.interactions?.required.length?'passed':'not-requested'}));
 }finally{if(shared)try{await (await shared).close();}catch{}
  try{options.onPerformance?.({totalMs:Date.now()-entered,prepareMs:started-entered,browserStarts,previewChecks,reusedChecks,verifiedPreviews:browserVerified.size,requestedPreviews:previews.length});}catch{}
 }
}

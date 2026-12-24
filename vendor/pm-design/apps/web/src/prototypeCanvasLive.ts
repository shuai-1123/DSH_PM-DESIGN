import {canvasGenerationProgress} from './canvasGenerationProgress';
import {syncCanvasChatLive} from './chatLiveSession';
import {useSyncExternalStore} from 'react';import type {CanvasRun} from '../../shared/prototypeCanvas';
const runs=new Map<string,CanvasRun>(),listeners=new Map<string,Set<()=>void>>();
function samePage(a:CanvasRun['pages'][number],b:CanvasRun['pages'][number]){const keys=Object.keys(a) as Array<keyof typeof a>;return keys.length===Object.keys(b).length&&keys.every(key=>a[key]===b[key]);}
export function newerCanvasRun(current:CanvasRun|null|undefined,next:CanvasRun){
 if(!current||next.createdAt>current.createdAt)return next;
 if(next.id!==current.id||next.updatedAt<current.updatedAt)return current;
 if(next.updatedAt===current.updatedAt){const rank=(r:CanvasRun)=>r.pages.reduce((n,p)=>n+p.revision,0)*10+(['saved','failed','cancelled'].includes(r.status)?3:r.status==='validating'?2:1);if(rank(next)<rank(current))return current;}
 const previous=new Map(current.pages.map(page=>[page.id,page]));
 const pages=next.pages.map(page=>{const old=previous.get(page.id);return old&&samePage(old,page)?old:page;});
 if(next.updatedAt===current.updatedAt&&next.status===current.status&&next.error===current.error&&pages.length===current.pages.length&&pages.every((page,i)=>page===current.pages[i]))return current;
 return {...next,pages};
}
export function publishCanvasRun(run:CanvasRun){if(!run?.projectId||!Array.isArray(run.pages)||run.pages.length>30)return;const previous=runs.get(run.projectId),next=newerCanvasRun(previous,run);if(next===previous){syncCanvasChatLive(previous);return;}runs.set(run.projectId,next);syncCanvasChatLive(next);if(runs.size>8){const oldest=[...runs.values()].filter(r=>!listeners.get(r.projectId)?.size).sort((a,b)=>a.updatedAt-b.updatedAt)[0];if(oldest)runs.delete(oldest.projectId);}for(const listener of listeners.get(run.projectId)||[])listener();}
export function useCanvasLive(projectId:string,enabled=true){return useSyncExternalStore(callback=>{if(!enabled)return()=>{};let set=listeners.get(projectId);if(!set)listeners.set(projectId,set=new Set());set.add(callback);return()=>{set!.delete(callback);if(!set!.size)listeners.delete(projectId);};},()=>enabled?runs.get(projectId):undefined,()=>undefined);}

export function getCanvasGenerationProgress(projectId:string,threadId:string){return canvasGenerationProgress(runs.get(projectId),threadId);}
/** Token/HTML-only updates retain the same string and do not rerender chat history. */
export function useCanvasGenerationProgress(projectId:string,threadId:string){
 return useSyncExternalStore(callback=>{let set=listeners.get(projectId);if(!set)listeners.set(projectId,set=new Set());set.add(callback);return()=>{set!.delete(callback);if(!set!.size)listeners.delete(projectId);};},()=>getCanvasGenerationProgress(projectId,threadId),()=>'');
}

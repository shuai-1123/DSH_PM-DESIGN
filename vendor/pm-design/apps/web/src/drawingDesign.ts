import {drawingName,validateDrawingSource,type DrawingKind} from '../../shared/drawings';

export type DesignBinding = {scopeId:string;title?:string|null;pageKind?:string|null;pageContent?:string|null;[key:string]:unknown};
export type DesignBindings = {revision:number;bindings:DesignBinding[];navOrder?:string[]};
export type DesignRequest = <T>(path:string,options?:RequestInit)=>Promise<T>;
export type DrawingDesignInput = {projectId:string;scopeId:string;name:string;kind:DrawingKind;source:string};

/** Append via the existing versioned bindings API, shared by personal and team editions. */
export async function addDrawingToDesign(input:DrawingDesignInput,request:DesignRequest,signal?:AbortSignal) {
 const title=drawingName(input.name),pageContent=validateDrawingSource(input.kind,input.source);
 const path=`/api/projects/${encodeURIComponent(input.projectId)}/scope-bindings`;
 for(let attempt=0;attempt<3;attempt++){
  signal?.throwIfAborted();
  const current=await request<DesignBindings>(path,{signal});
  signal?.throwIfAborted();
  // Stable per-confirmation ID also handles a saved response lost to a network error.
  const existing=current.bindings.find(b=>b.scopeId===input.scopeId);
  if(existing){assertDrawingPageKind(existing,input.kind);return input.scopeId;}
  const binding:DesignBinding={scopeId:input.scopeId,title,pageKind:input.kind,pageContent,manual:true,source:'manual',assetKey:`manual:${input.scopeId}`};
  const ids=new Set(current.bindings.map(b=>b.scopeId));
  const navOrder=[...new Set([...(current.navOrder||[]).filter(id=>ids.has(id)),...ids]),input.scopeId];
  try{
   const saved=await request<DesignBindings>(path,{method:'PUT',signal,body:JSON.stringify({revision:current.revision,bindings:[...current.bindings,binding],navOrder})});
   const inserted=saved.bindings.find(b=>b.scopeId===input.scopeId);
   if(!inserted)throw new Error('设计未返回新增页面，请重试');
   assertDrawingPageKind(inserted,input.kind);
   return input.scopeId;
  }catch(error){if((error as {status?:number}).status!==409 || attempt===2)throw error;}
 }
 throw new Error('设计正在被更新，请稍后重试');
}

function assertDrawingPageKind(binding:DesignBinding,kind:DrawingKind){if(binding.pageKind!==kind)throw new Error('当前服务未保留图稿页面类型，请更新或重启 PM Design 后重试；图稿内容已保留。');}

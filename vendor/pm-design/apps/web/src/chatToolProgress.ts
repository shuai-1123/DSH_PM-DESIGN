export type ChatToolCall={id:string;title:string;status:'pending'|'running'|'completed'|'failed';startedAt:number;updatedAt:number;durationMs?:number;exitCode?:number};
export function mergeChatToolCall(previous:ChatToolCall[],raw:unknown,time=Date.now()):ChatToolCall[]{
 if(!raw||typeof raw!=='object')return previous;
 const value=raw as Record<string,unknown>;
 if(typeof value.id!=='string'||!value.id||!['pending','running','completed','failed'].includes(String(value.status)))return previous;
 const id=value.id.slice(0,128),old=previous.find(t=>t.id===id);
 if(old&&['completed','failed'].includes(old.status)&&['pending','running'].includes(String(value.status)))return previous;
 const title=typeof value.title==='string'&&value.title!=='Tool'?value.title.slice(0,180):old?.title||'Tool';
 const duration=Number(value.durationMs);
 const item:ChatToolCall={id,title,status:value.status as ChatToolCall['status'],startedAt:old?.startedAt??time,updatedAt:time,...(old?.durationMs!==undefined?{durationMs:old.durationMs}:{}),...(Number.isFinite(duration)&&duration>=0?{durationMs:duration}:{}),...(old?.exitCode!==undefined?{exitCode:old.exitCode}:{}),...(typeof value.exitCode==='number'&&Number.isSafeInteger(value.exitCode)?{exitCode:value.exitCode}:{})};
 return [...previous.filter(t=>t.id!==id),item].sort((a,b)=>a.startedAt-b.startedAt).slice(-60);
}

/** Describe observable continuation, without inferring semantic recovery. */
export function toolFailureProgress(tools:ChatToolCall[],id:string,busy:boolean):string {
 const index=tools.findIndex(t=>t.id===id);
 if(index<0||tools[index].status!=='failed')return '';
 const later=tools.slice(index+1);
 if(later.some(t=>t.status==='completed'))return '后续已有操作完成，处理结果见回复';
 if(busy)return '任务仍在继续，正在处理后续步骤';
 return '处理结果见回复';
}
export function toolFailureLabel(tool:ChatToolCall):string {
 return tool.exitCode!==undefined&&Number.isSafeInteger(tool.exitCode)?'未成功 · 退出码 '+tool.exitCode:'未成功';
}

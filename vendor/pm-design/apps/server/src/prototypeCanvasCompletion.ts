import type Database from 'better-sqlite3';
import type {CanvasRun} from '../../shared/prototypeCanvas.js';
import {readChatExecutionMeta,stripChatExecutionMeta,writeChatExecutionMeta} from '../../web/src/chatExecutionMeta.js';
export function canvasCompletionText(run:CanvasRun):string{return '已生成 '+run.pages.map(page=>page.title).join('、')+'，已保存。';}
export function canvasCompletionMessage(run:CanvasRun):string{
 return writeChatExecutionMeta(canvasCompletionText(run),{agent:run.pages[0]?.agent||'canvas',...(run.pages[0]?.model?{model:run.pages[0].model}:{}),savedDocs:['prototype'],elapsedMs:Math.max(0,run.updatedAt-run.createdAt),tools:[]});
}
/** Restore only verifiable successful legacy canvas receipts; never infer success from prose. */
export function restoreCanvasCompletionCards<T extends {role:string;content:string;createdAt:string}>(database:Database.Database,projectId:string,threadId:string,messages:T[]):T[]{
 if(!database.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='prototype_canvas_runs'").get())return messages;
 const rows=database.prepare("SELECT c.state_json FROM prototype_canvas_runs c JOIN chat_runs r ON r.id=c.id AND r.project_id=c.project_id WHERE c.project_id=? AND COALESCE(r.thread_id,'')=? AND r.status='succeeded' AND r.delivery_status='delivered' ORDER BY c.updated_at DESC").all(projectId,threadId) as Array<{state_json:string}>;
 const runs=rows.flatMap(row=>{try{const run=JSON.parse(row.state_json) as CanvasRun;return run.status==='saved'&&run.projectId===projectId&&Array.isArray(run.pages)?[run]:[];}catch{return [];}});
 return messages.map(message=>{
  if(message.role!=='assistant'||readChatExecutionMeta(message.content)?.savedDocs?.includes('prototype'))return message;
  const time=Date.parse(message.createdAt);const matches=runs.filter(run=>[canvasCompletionText(run),canvasCompletionText(run).replace('，已保存。','，全部校验通过并保存。')].includes(stripChatExecutionMeta(message.content))&&Number.isFinite(time)&&time>=run.updatedAt-2000&&time<=run.updatedAt+60000);
  return matches.length===1?{...message,content:canvasCompletionMessage(matches[0])}:message;
 });
}

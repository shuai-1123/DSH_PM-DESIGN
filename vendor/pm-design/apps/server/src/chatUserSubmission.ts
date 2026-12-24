import type Database from 'better-sqlite3';
import {nanoid} from 'nanoid';
import {appendChatRunEvent} from './chatRuns.js';
import {reusableInterruptedUserMessage} from './chatUserMessageRetry.js';
/** Persist accepted input before provider detection or semantic recognition can fail. */
export function persistAcceptedChatUserMessage(db:Database.Database,input:{projectId:string;threadId:string;runId:string;content:string;createdAt:string;skillContinuationRunId?:string}){
 return db.transaction(()=>{
  const existing=db.prepare("SELECT payload_json FROM chat_run_events WHERE run_id=? AND event_type='user_message' ORDER BY sequence LIMIT 1").get(input.runId) as {payload_json:string}|undefined;
  if(existing){const event=JSON.parse(existing.payload_json);return {id:String(event.id),createdAt:String(event.createdAt)};}
  if(input.skillContinuationRunId){
   const origin=db.prepare("SELECT old.id FROM chat_runs old JOIN chat_runs current ON current.id=? AND current.user_id=old.user_id WHERE old.id=? AND old.project_id=? AND COALESCE(old.thread_id,'')=? AND old.status='succeeded' AND EXISTS(SELECT 1 FROM chat_run_events WHERE run_id=old.id AND event_type='skill_selection_required')").get(input.runId,input.skillContinuationRunId,input.projectId,input.threadId);
   if(origin){
    const row=db.prepare("SELECT payload_json FROM chat_run_events WHERE run_id=? AND event_type='user_message' ORDER BY sequence LIMIT 1").get(input.skillContinuationRunId) as {payload_json:string}|undefined;
    const event=row?JSON.parse(row.payload_json):undefined;
    const message=event&&db.prepare("SELECT id,content,created_at AS createdAt FROM chat_messages WHERE id=? AND project_id=? AND thread_id=? AND role='user'").get(event.id,input.projectId,input.threadId) as {id:string;content:string;createdAt:string}|undefined;
    if(message){appendChatRunEvent(input.runId,{type:'user_message',...message},db);return {id:message.id,createdAt:message.createdAt,content:message.content};}
   }
  }
  const retry=reusableInterruptedUserMessage(db,input.projectId,input.threadId,input.content);
  const id=retry?.id||nanoid(),createdAt=retry?.createdAt||input.createdAt;
  if(!retry){
   db.prepare("INSERT INTO chat_messages(id,project_id,thread_id,role,content,created_at) VALUES(?,?,?,'user',?,?)").run(id,input.projectId,input.threadId,input.content,createdAt);
   db.prepare('UPDATE projects SET updated_at=? WHERE id=?').run(createdAt,input.projectId);
  }
  appendChatRunEvent(input.runId,{type:'user_message',id,content:input.content,createdAt},db);
  return {id,createdAt};
 })();
}

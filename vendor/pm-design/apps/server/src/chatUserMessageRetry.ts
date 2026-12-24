import type Database from 'better-sqlite3';
type Message={id:string;role:string;content:string};
export function interruptedUserMessageIds(db:Database.Database,projectId:string,threadId:string):Set<string>{
 const rows=db.prepare("SELECT e.payload_json FROM chat_run_events e JOIN chat_runs r ON r.id=e.run_id WHERE r.project_id=? AND COALESCE(r.thread_id,'')=? AND r.status='cancelled' AND e.event_type='user_message'").all(projectId,threadId) as {payload_json:string}[];
 return new Set(rows.flatMap(row=>{try{const id=JSON.parse(row.payload_json).id;return typeof id==='string'?[id]:[];}catch{return [];}}));
}
/** Only merge adjacent retries of runs proven cancelled; preserve ordinary repeated turns. */
export function collapseInterruptedUserMessages<T extends Message>(messages:T[],interrupted:Set<string>):T[]{
 const result:T[]=[];for(const message of messages){const previous=result.at(-1);if(previous?.role==='user'&&message.role==='user'&&previous.content===message.content&&interrupted.has(previous.id)&&interrupted.has(message.id))result[result.length-1]=message;else result.push(message);}return result;
}
export function reusableInterruptedUserMessage(db:Database.Database,projectId:string,threadId:string,content:string):{id:string;createdAt:string}|undefined{
 const last=db.prepare("SELECT id,role,content,created_at AS createdAt FROM chat_messages WHERE project_id=? AND COALESCE(thread_id,'')=? ORDER BY created_at DESC,id DESC LIMIT 1").get(projectId,threadId) as (Message&{createdAt:string})|undefined;
 return last?.role==='user'&&last.content===content&&interruptedUserMessageIds(db,projectId,threadId).has(last.id)?{id:last.id,createdAt:last.createdAt}:undefined;
}

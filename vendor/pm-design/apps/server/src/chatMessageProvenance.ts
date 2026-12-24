import type Database from 'better-sqlite3';
/** Exact persisted reply IDs, never timestamp guesses or the current thread preference. */
export function chatMessageProvenance(db:Database.Database,projectId:string,userId:string,threadId:string){
 const rows=db.prepare(`SELECT json_extract(CASE WHEN json_valid(e.payload_json) THEN e.payload_json ELSE '{}' END,'$.id') AS id,r.agent
 FROM chat_run_events e JOIN chat_runs r ON r.id=e.run_id
 WHERE r.project_id=? AND r.user_id=? AND COALESCE(r.thread_id,'')=?
 AND e.event_type='assistant_message' AND json_valid(e.payload_json)
 AND json_extract(CASE WHEN json_valid(e.payload_json) THEN e.payload_json ELSE '{}' END,'$.id') IS NOT NULL
 ORDER BY r.started_at ASC`).all(projectId,userId,threadId) as Array<{id:string;agent:string}>;
 return Object.fromEntries(rows.filter(row=>typeof row.id==='string'&&row.agent).map(row=>[row.id,{agent:row.agent}]));
}

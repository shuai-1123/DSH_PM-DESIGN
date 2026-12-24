/** Database-only continuation bookkeeping, usable by both local and independent team storage. */
type Db = {exec:(sql:string)=>unknown; prepare:(sql:string)=>any};
export function ensureChatContinuationSchema(db:Db) {
  db.exec(`CREATE TABLE IF NOT EXISTS chat_context_continuations (
    project_id TEXT NOT NULL, thread_id TEXT PRIMARY KEY, source_thread_id TEXT NOT NULL,
    source_message_count INTEGER NOT NULL, request_key TEXT NOT NULL,
    UNIQUE(project_id,source_thread_id,request_key))`);
}
export function recordChatContinuation(db:Db, projectId:string, threadId:string, source:string, key:string, pendingText?:string) {
  ensureChatContinuationSchema(db);
  if(source==='legacy')source='';
  if(source&&!db.prepare('SELECT id FROM chat_threads WHERE project_id=? AND id=?').get(projectId,source))throw new Error('续接来源不属于当前项目');
  if(!db.prepare('SELECT id FROM chat_threads WHERE project_id=? AND id=?').get(projectId,threadId))throw new Error('续接目标不属于当前项目');
  let count=db.prepare("SELECT count(*) AS count FROM chat_messages WHERE project_id=? AND COALESCE(thread_id,'')=?").get(projectId,source).count;
  if(pendingText?.trim()){
    const rows=db.prepare("SELECT role,content FROM chat_messages WHERE project_id=? AND COALESCE(thread_id,'')=? ORDER BY created_at,rowid").all(projectId,source) as Array<{role:string;content:string}>;
    for(let i=rows.length-1;i>=0;i--)if(rows[i].role==='user'){
      const content=rows[i].content.trim(),pending=pendingText.trim();
      if(content===pending||content.startsWith(pending+'\n\n'))count=i;
      break;
    }
  }
  db.prepare('INSERT INTO chat_context_continuations VALUES(?,?,?,?,?)').run(projectId,threadId,source,count,key);
}
export function existingChatContinuation(db:Db,projectId:string,source:string,key:string):string|undefined {
  ensureChatContinuationSchema(db);
  return db.prepare('SELECT thread_id FROM chat_context_continuations WHERE project_id=? AND source_thread_id=? AND request_key=?').get(projectId,source==='legacy'?'':source,key)?.thread_id;
}
/** Ancestors only; callers append the current thread once. A source is snapshotted at continuation time. */
export function readChatContinuationHistory(db:Db,projectId:string,threadId:string):Array<{role:string;content:string}> {
  ensureChatContinuationSchema(db);
  const seen=new Set([threadId]),batches:Array<Array<{role:string;content:string}>>=[];
  for(let depth=0;depth<50;depth++) {
    const link=db.prepare('SELECT source_thread_id,source_message_count FROM chat_context_continuations WHERE project_id=? AND thread_id=?').get(projectId,threadId);
    if(!link||seen.has(link.source_thread_id))break;
    seen.add(link.source_thread_id);
    batches.unshift(db.prepare("SELECT role,content FROM chat_messages WHERE project_id=? AND COALESCE(thread_id,'')=? ORDER BY created_at,rowid LIMIT ?").all(projectId,link.source_thread_id,link.source_message_count));
    threadId=link.source_thread_id;
  }
  return batches.flat();
}

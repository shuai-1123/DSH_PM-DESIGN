import {pendingSkillSelection} from '../../shared/pendingSkillSelection.js';
/** Recover only the current user's latest task in this exact project/thread. */
export function recoverPendingChatSkillSelection(db:any,projectId:string,userId:string,threadId:string){
 const run=db.prepare("SELECT id,status,agent FROM chat_runs WHERE project_id=? AND user_id=? AND COALESCE(thread_id,'')=? ORDER BY started_at DESC,rowid DESC LIMIT 1").get(projectId,userId,threadId);
 if(!run||run.status!=='succeeded')return null;
 const row=db.prepare("SELECT payload_json FROM chat_run_events WHERE run_id=? AND event_type='skill_selection_required' ORDER BY sequence DESC LIMIT 1").get(run.id);
 if(!row)return null;try{
 const choice=JSON.parse(row.payload_json);
 if(!choice.anchorMessageId){const assistant=db.prepare("SELECT payload_json FROM chat_run_events WHERE run_id=? AND event_type='assistant_message' ORDER BY sequence DESC LIMIT 1").get(run.id);if(assistant)choice.anchorMessageId=JSON.parse(assistant.payload_json).id;}
 return pendingSkillSelection({...choice,runId:run.id,agent:run.agent});}catch{return null;}

}

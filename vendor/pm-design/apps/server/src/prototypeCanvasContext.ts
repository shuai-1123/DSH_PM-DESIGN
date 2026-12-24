import {getDb} from './db.js';
import {getDocument} from './documents.js';
import {parseBindingsJson} from './scopeBindings.js';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
export function prototypeCanvasContext(projectId:string,threadId:string,extra:unknown={}){
 const db=getDb();const directory=parseBindingsJson((db.prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(projectId) as any)?.bindings_json||'[]');
 const html=getDocument(projectId,'prototype')?.content||'';
 return JSON.stringify({project:db.prepare('SELECT name,description FROM projects WHERE id=?').get(projectId),requirements:getDocument(projectId,'requirements')?.content||'',prd:getDocument(projectId,'prd')?.content||'',pages:listPrototypeSurfacesDeep(html).map(surface=>({id:surface.id,title:surface.title,scope:surface.scope,kind:surface.kind,parentScreenId:surface.parentScreenId,...directory.bindings.find(binding=>binding.surfaceId===surface.id)})),directory,currentThreadId:threadId,conversations:db.prepare(`SELECT m.thread_id AS threadId,t.scope_id AS scopeId,t.scope_title AS scopeTitle,m.role,m.content FROM chat_messages m LEFT JOIN chat_threads t ON t.id=m.thread_id AND t.project_id=m.project_id WHERE m.project_id=? AND (?='' OR m.thread_id=?) ORDER BY m.created_at,m.id`).all(projectId,threadId,threadId),currentTurn:extra});
}

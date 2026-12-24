import {api} from './api';
import type {ChatPrototypeDirectory} from './chatPrototypeDirectory';
export async function deleteChatPrototypeScope(projectId:string,scopeId:string){
 const [directory,source]=await Promise.all([api<ChatPrototypeDirectory&{revision:number}>(`/api/projects/${projectId}/scope-bindings`),api<{document:{content:string;revision:number}}>(`/api/projects/${projectId}/documents/prototype`)]);
 const target=directory.bindings.find(b=>b.scopeId===scopeId);if(!target)throw Error('影响范围已变化，请刷新后重试');
 const bindings=directory.bindings.filter(b=>b.scopeId!==scopeId),navOrder=(directory.navOrder||[]).filter(id=>id!==scopeId);
 // The server derives owned DOM/CSS/script deletion from persisted scope identity.
 // Never infer ownership from a title or send a stale preview as the candidate.
 const result=await api<{documents:Array<{type:string;content:string;revision:number}>;bindingRevision:number;prototypePreserved:boolean}>(`/api/projects/${projectId}/documents/mutation`,{method:'POST',body:JSON.stringify({reason:'delete_scope',scopeId,writes:target.surfaceId?[{type:'prototype',revision:source.document.revision,content:source.document.content}]:[],binding:{revision:directory.revision,bindings,navOrder}})});
 return {...result,directory:{revision:result.bindingRevision,bindings,navOrder}};
}

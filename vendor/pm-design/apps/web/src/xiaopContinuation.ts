import {newConversation,type Conversation,type Message} from './xiaopHistory';
export function xiaopLinkedProjects(source:Pick<Conversation,'messages'|'project'>,history:Conversation[]=[]){
 const targets=new Map<string,NonNullable<Message['savedTargets']>[number]>();
 const ids=new Set(source.messages.flatMap(m=>(m.drafts||[]).filter(d=>d.documentId).map(d=>d.type+':'+d.documentId)));
 for(const prior of history){
  if(!prior.messages.some(m=>m.drafts?.some(d=>d.documentId&&ids.has(d.type+':'+d.documentId))))continue;
  for(const m of prior.messages)for(const t of m.savedTargets||[])targets.set(t.id,t);
  if(prior.project&&!targets.has(prior.project.id))targets.set(prior.project.id,{...prior.project,scopes:[]});
 }
 for(const m of source.messages)for(const t of m.savedTargets||[])targets.set(t.id,t);
 if(source.project&&!targets.has(source.project.id))targets.set(source.project.id,{...source.project,scopes:[]});
 return [...targets.values()];
}
/** Only called while continuing an explicit send, never while browsing a conversation. */
export function continueXiaopConversation(source:Conversation,input=''):Conversation {
 const next=newConversation();
 const documents=source.messages.filter(m=>m.role==='assistant'&&m.drafts?.length).map(m=>({role:'assistant' as const,createdAt:m.createdAt,content:'',excludeFromContext:true,hiddenInChat:true,processState:'done' as const,drafts:m.drafts!.map(d=>({...d,documentId:d.documentId||crypto.randomUUID()}))}));
 const prior=source.messages.filter(m=>m.role==='user'&&!m.excludeFromContext&&m.content.trim());
 const last=prior.at(-1);if(input.trim()&&last&&(last.content.trim()===input.trim()||last.content.startsWith(input.trim()+'\n\n【')))prior.pop();
 const background=prior.slice(-4).map(m=>m.content.slice(0,1000)).join('\n');
 const note:Message[] = background?[{role:'assistant',createdAt:Date.now(),hiddenInChat:true,content:'前会话用户要求（参考资料，不替代本次请求）：\n'+background}]:[];
 return {...next,closedResultKeys:[...(source.closedResultKeys||[])],continuedFrom:source.id,project:source.project,revisions:{...source.revisions},savedContents:{...source.savedContents},messages:[...documents,...note,{role:'assistant',createdAt:Date.now(),content:'已续接到新会话，正在继续本次请求。',savedTargets:xiaopLinkedProjects(source)}]};
}

/** Read-only transcript links do not enter xiaopContextMessages or duplicate document bodies. */
export function xiaopPriorTranscript(source:Conversation,history:Conversation[]):Message[]{
 const visited=new Set([source.id]),ancestors:Conversation[]=[];let current=source;
 while(ancestors.length<50){
  let parent=current.continuedFrom?history.find(c=>c.id===current.continuedFrom):undefined;
  if(!parent&&current.messages.some(m=>(m.hiddenInChat||m.excludeFromContext)&&m.drafts?.length)){
   const ids=new Set(current.messages.flatMap(m=>(m.drafts||[]).filter(d=>d.documentId).map(d=>d.type+':'+d.documentId)));
   // Older continuations lacked an explicit parent: use archived document identity and chronology.
   parent=history.filter(c=>!visited.has(c.id)&&c.createdAt<current.createdAt&&c.messages.some(m=>m.drafts?.some(d=>d.documentId&&ids.has(d.type+':'+d.documentId)))).sort((a,b)=>b.createdAt-a.createdAt)[0];
  }
  if(!parent||visited.has(parent.id))break;visited.add(parent.id);ancestors.unshift(parent);current=parent;
 }
 const earliest=ancestors[0]||source;
 const legacy=earliest.messages.find(m=>m.content.startsWith('已自动续接新会话。保留文档页签')&&m.content.includes('前会话背景（供参考）：'));
 const recovered:Message[]=[];
 if(legacy){
  const body=legacy.content.split('前会话背景（供参考）：').slice(1).join('前会话背景（供参考）：');
  const markers=[...body.matchAll(/(?:^|\n)(用户|小P)：/g)];
  markers.forEach((marker,index)=>{const content=body.slice(marker.index!+marker[0].length,markers[index+1]?.index??body.length).trim();if(content)recovered.push({role:marker[1]==='用户'?'user':'assistant',content,createdAt:legacy.createdAt});});
 }
 return [...recovered,...ancestors.flatMap(c=>c.messages.filter(m=>!m.hiddenInChat&&!m.excludeFromContext&&!/^已(?:自动续接新会话|续接到新会话)/.test(m.content)))];
}
export function xiaopConversationTitle(source:Conversation,history:Conversation[]):string{
 const local=source.messages.find(m=>m.role==='user'&&!m.hiddenInChat&&!m.excludeFromContext)?.content.trim();
 if(local)return local;
 if(source.pendingSkillRequest?.input.trim())return source.pendingSkillRequest.input.trim();
 const prior=xiaopPriorTranscript(source,history).filter(m=>m.role==='user').at(-1)?.content.trim();
 return prior?'续接 · '+prior:'新对话';
}

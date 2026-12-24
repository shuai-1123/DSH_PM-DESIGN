import type {PrototypeDelivery,PrototypeDeliveryResult} from '../../shared/xiaopDelivery';
import type {XiaopProgress} from '../../shared/xiaopProgress';
import type {NewsReport} from '../../shared/newsReport';
import type {XiaopToolTrace} from '../../shared/xiaopToolTrace';
export type Draft={delivery?:Omit<PrototypeDelivery,'content'>;savedProject?:PrototypeDeliveryResult;saveError?:string;layout?:import('./xiaopPrototypeLayout').XiaopPrototypeLayout;documentId?:string;newsReport?:NewsReport;type:'requirements'|'prd'|'prototype'|'prd_review'|'news';name:string;content:string;selection?:{mode:'chat'|'analysis'|'prototype'|'document'|'review'|'data'|'news';skillId:string;styleId:string}};
export type Message={createNewProject?:boolean;newProjectName?:string;resultDocumentId?:string;streamRunId?:string;interrupted?:boolean;retrySelection?:Draft['selection'];retryForm?:string;retryInput?:string;hiddenInChat?:boolean;excludeFromContext?:boolean;documentOperation?:'create'|'modify';processLabel?:string;progress?:XiaopProgress;progressHistory?:XiaopProgress[];toolCalls?:XiaopToolTrace[];resultMode?:NonNullable<Draft['selection']>['mode'];role:'user'|'assistant';content:string;createdAt:number;reasoning?:string;processSteps?:string[];processState?:'running'|'done'|'error'|'stopped';attachments?:{id:string;name:string;notice:string}[];sources?:{url:string;title:string;sourceId?:number;publishedAt?:string;verification?:string;note?:string}[];searchTraces?:{stage:string;query?:string;provider?:string;message:string}[];projectCard?:boolean;savedTargets?:{id:string;name:string;scopes:string[]}[];drafts?:Draft[]};
export type PendingSkillRequest={createNewProject?:boolean;newProjectName?:string;input:string;attachments:NonNullable<Message["attachments"]>;mode:"analysis"|"prototype"|"document"|"review"|"data";operation:string;targetDraft?:Draft;targetLocation?:{messageIndex:number;draftIndex:number};createdAt:number};
export type Conversation={composerDraft?:{input:string;attachments:NonNullable<Message["attachments"]>};pendingSkillRequest?:PendingSkillRequest;closedResultKeys?:string[];continuedFrom?:string;id:string;createdAt:number;updatedAt:number;messages:Message[];project:{id:string;name:string}|null;revisions:Record<string,number>;savedContents:Record<string,string>};
export const RETENTION=7*24*60*60*1000;
export function newConversation(now=Date.now()):Conversation{return {id:crypto.randomUUID(),createdAt:now,updatedAt:now,messages:[],project:null,revisions:{},savedContents:{}};}
export function pruneHistory(items:Conversation[],now=Date.now()):Conversation[]{
 return items.filter(c=>c.updatedAt>now-RETENTION).map(c=>{
  const messages=c.messages.filter(m=>m.createdAt>now-RETENTION);
  // Saved content is only a retry cache; never retain expired chat text in it.
  const contents=new Set(messages.flatMap(m=>(m.drafts||[]).map(d=>d.content)));
  return {...c,messages,savedContents:Object.fromEntries(Object.entries(c.savedContents).filter(([,v])=>contents.has(v)))};
 });
}
function openDb():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const req=indexedDB.open('pm-design-xiaop',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('history');
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
});}
export function historyActiveId(items:Conversation[],saved?:string):string{
 if(saved&&items.some(c=>c.id===saved))return saved;
 return [...items].filter(c=>c.messages.length>0||c.pendingSkillRequest).sort((a,b)=>b.updatedAt-a.updatedAt)[0]?.id||items[0]?.id||'';
}
function validHistory(value:unknown):value is Conversation[]{return Array.isArray(value)&&value.every(c=>c&&typeof c.id==='string'&&Array.isArray(c.messages));}
export type XiaopHistoryState={conversations:Conversation[];activeId:string;recovered:boolean};
export async function loadHistoryState(owner:string):Promise<XiaopHistoryState>{
 const db=await openDb();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('history'),store=tx.objectStore('history');
  const primary=store.get(owner),backup=store.get(['backup',owner]),active=store.get(['active',owner]);
  tx.oncomplete=()=>{
   const good=validHistory(primary.result),recover=!good&&validHistory(backup.result);
   if(!good&&!recover&&primary.result!==undefined){reject(new Error('历史记录格式异常，已暂停保存以保护原记录'));return;}
   const conversations=pruneHistory(good?primary.result:recover?backup.result:[]);
   resolve({conversations,activeId:historyActiveId(conversations,typeof active.result==='string'?active.result:undefined),recovered:recover});
  };
  tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('历史读取已中止'));
 });}finally{db.close();}
}
export async function loadHistory(owner:string):Promise<Conversation[]>{return (await loadHistoryState(owner)).conversations;}
export async function storeHistory(owner:string,items:Conversation[],activeId?:string){
 if(!validHistory(items))throw new Error('不能用无效记录覆盖历史');
 const db=await openDb();try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('history','readwrite'),store=tx.objectStore('history'),previous=store.get(owner);
  previous.onsuccess=()=>{
   // Preserve a recoverable copy before replacement; unread/corrupt values are never a backup.
   if(validHistory(previous.result)&&previous.result.length)store.put(previous.result,['backup',owner]);
   const next=pruneHistory(items);store.put(next,owner);store.put(historyActiveId(next,activeId),['active',owner]);
  };
  tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('历史保存已中止'));
 });}finally{db.close();}
}

// Migrate old conversations whose project card lived outside the message list.
export function anchorProjectCard(conversation:Conversation):Message[]{
 const project=conversation.project;
 if(!project)return conversation.messages;
 let matching=-1,fallback=-1;
 conversation.messages.forEach((m,i)=>{if(m.role!=='assistant'||m.hiddenInChat||m.excludeFromContext)return;fallback=i;if(m.drafts?.some(d=>conversation.savedContents[d.type]===d.content))matching=i;});
 const hasCard=(m:Message)=>Boolean(m.projectCard||m.savedTargets?.some(t=>t.id===project.id));
 if(matching>=0&&hasCard(conversation.messages[matching]))return conversation.messages;
 if(matching<0&&conversation.messages.some(hasCard))return conversation.messages;
 const index=matching>=0?matching:fallback;
 if(index<0)return conversation.messages;
 return conversation.messages.map((m,i)=>i===index?{...m,savedTargets:[...(m.savedTargets||[]),{...project,scopes:[]}]}:m);
}

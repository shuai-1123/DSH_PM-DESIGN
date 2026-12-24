type Message={id:string;role:'user'|'assistant';content:string;locallyDelivered?:boolean};
/** Keep SSE-confirmed replies until cloud history has acknowledged them (cloud IDs may differ). */
export function mergeChatHistory<T extends Message>(server:T[],previous:T[]):T[]{
 const keys=new Set(server.map(m=>m.role+'\0'+m.content.trim()));
 const ids=new Set(server.map(m=>m.id));
 const pending=previous.filter(m=>(m.id.startsWith('local-')||m.locallyDelivered)&&!ids.has(m.id)&&!keys.has(m.role+'\0'+m.content.trim()));
 return [...server,...pending];
}

/** The home seed and live optimistic message represent the same first send.
 * Both the live subscription and send handler call this, so it must be idempotent.
 * Never deduplicate distinct user turns by content: repeating a request is valid. */
export function upsertLocalUserMessage<T extends Message>(previous:T[],message:T):T[]{
 const seedIndex=previous.findIndex(item=>item.id==='local-seed'&&item.role==='user');
 const existing=previous.some(item=>item.id===message.id);
 if(seedIndex<0)return existing?previous:[...previous,message];
 const next=previous.filter(item=>!(item.id==='local-seed'&&item.role==='user'));
 if(!existing)next.splice(seedIndex,0,message);
 return next;
}

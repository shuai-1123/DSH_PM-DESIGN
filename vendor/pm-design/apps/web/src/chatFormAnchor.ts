type Message={id:string;role:string;createdAt?:string};
/** Keep a form after its owning turn, even when history replaces optimistic IDs. */
export function resolveChatFormAnchor(messages:Message[],requested?:string,createdAt?:number):string|undefined{
 if(!messages.length)return undefined;
 let index=requested?messages.findIndex(message=>message.id===requested):-1;
 if(index<0&&createdAt&&Number.isFinite(createdAt)){
  for(let i=messages.length-1;i>=0;i--){
   const at=Date.parse(messages[i].createdAt||'');
   if(Number.isFinite(at)&&at<=createdAt){index=i;break;}
  }
 }
 // Without an identifiable old turn, place the form after existing history,
 // rather than between the most recent user message and its completed reply.
 if(index<0)return messages.at(-1)?.id;
 if(messages[index].role==='user'){
  for(let i=index+1;i<messages.length&&messages[i].role!=='user';i++){
   if(messages[i].role==='assistant')index=i;
  }
 }
 return messages[index].id;
}

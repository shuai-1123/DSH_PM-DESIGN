/** Retain a live form anchor even when its history message falls outside the window. */
export function chatHistoryWindow<T extends {id:string}>(messages:T[],limit:number,anchorId?:string|null){
 const start=Math.max(0,messages.length-Math.max(1,limit));
 const visible=messages.map((message,index)=>({message,index})).filter(({message,index})=>index>=start||message.id===anchorId);
 return {visible,hiddenCount:messages.length-visible.length};
}

/** Only normalized public CLI events enter this stream: never raw logs, tool arguments or tool results. */
export type NativeOutputEvent={ordinal:number;kind:'text'|'progress'|'tool'|'connection';text?:string;tool?:{id:string;title:string;status:string}};
export function appendNativeOutput(previous:NativeOutputEvent[],raw:unknown):NativeOutputEvent[]{
 if(!raw||typeof raw!=='object')return previous;
 const value=raw as Record<string,unknown>,ordinal=Number(value.ordinal);
 if(!Number.isSafeInteger(ordinal)||ordinal<1||ordinal<=(previous.at(-1)?.ordinal||0))return previous;
 const kind=value.kind;
 if(kind==='final'&&typeof value.text==='string'){
  const text=value.text,existing=previous.filter(e=>e.kind==='text').map(e=>e.text||'').join('');
  if(text===existing)return previous;
  if(text.startsWith(existing))return appendNativeOutput(previous,{ordinal,kind:'text',text:text.slice(existing.length)});
  const last=previous.map(e=>e.kind).lastIndexOf('text');
  if(last<0)return [...previous,{ordinal,kind:'text',text}];
  // Correct the authoritative answer where it was originally emitted; do not move later progress ahead of it.
  return previous.flatMap((event,index)=>event.kind==='text'?(index===last?[{...event,text}]:[]):[event]);
 }
 if(['text','progress','connection'].includes(String(kind))&&typeof value.text==='string'&&value.text){
  const last=previous.at(-1);
  if(last&&last.kind===kind&&kind!=='connection')return [...previous.slice(0,-1),{...last,ordinal,text:(last.text||'')+value.text}];
  return [...previous,{ordinal,kind:kind as NativeOutputEvent['kind'],text:value.text}];
 }
 if(kind==='tool'&&value.tool&&typeof value.tool==='object'){
  const tool=value.tool as Record<string,unknown>;
  if(typeof tool.id==='string'&&typeof tool.title==='string'&&['pending','running','completed','failed'].includes(String(tool.status)))return [...previous,{ordinal,kind:'tool',tool:{id:tool.id.slice(0,128),title:tool.title.slice(0,180),status:String(tool.status)}}];
 }
 return previous;
}
export function readNativeOutput(raw:unknown):NativeOutputEvent[]{
 if(!Array.isArray(raw)||raw.length>2048)return [];
 let result:NativeOutputEvent[]=[];
 for(const event of raw){if(event?.text&&typeof event.text==='string'&&event.text.length>1_000_000)return [];result=appendNativeOutput(result,event);}
 return result;
}

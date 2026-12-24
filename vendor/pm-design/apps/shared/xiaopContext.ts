/** Request limits enforced by /xiaop/chat, not the upstream model's token window. */
export const XIAOP_CONTEXT_LIMITS = {characters:250_000,messageCharacters:100_000,messages:60} as const;
export const XIAOP_CONTEXT_EXCEEDED='上下文已超出上限，请缩短本次输入，或新建对话并补充必要背景后继续。';
export function measureXiaopContext(messages:readonly {role:string;content:string}[]) {
 const characters=messages.length?JSON.stringify(messages).length:0;
 const longest=messages.reduce((max,m)=>Math.max(max,m.content.length),0);
 const ratio=Math.max(characters/XIAOP_CONTEXT_LIMITS.characters,longest/XIAOP_CONTEXT_LIMITS.messageCharacters,messages.length/XIAOP_CONTEXT_LIMITS.messages);
 return {characters,messageCount:messages.length,percent:Math.ceil(ratio*100),exceeded:ratio>1,nearLimit:ratio>=.8};
}
export function isXiaopContextError(value:unknown):boolean {
 const message=typeof value==='string'?value:JSON.stringify(value??'');
 return /context_length_exceeded|context_window_exceeded|maximum context length|context (?:window|length).*(?:exceed|limit)|(?:超出|超过).*上下文|上下文.*(?:超出|超过|不足)|prompt is too long|input token.*exceed/i.test(message);
}

// Feishu may send pasted/formatted text as a post instead of a text message.
export function feishuMessageText(message:{message_type?:string;content?:string}){
 let value:any;try{value=JSON.parse(message.content||'{}');}catch{return '';}
 if(message.message_type==='text')return typeof value.text==='string'?value.text.trim():'';
 if(message.message_type!=='post')return '';
 const post=Array.isArray(value.content)?value:Object.values(value).find((item:any)=>Array.isArray(item?.content)) as any;
 if(!post)return '';
 return [post.title||'',...post.content.map((row:any)=>Array.isArray(row)?row.map((item:any)=>['text','a'].includes(item.tag)?item.text||'':'').join(''):'')].filter(Boolean).join('\n').trim();
}

/** Web navigation only; document anchors, app-relative links and protocols keep their own handlers. */
export function chatWebLink(value:string):string|null{try{if(!/^https?:\/\//i.test(value.trim()))return null;const url=new URL(value.trim());if(!url.hostname||url.username||url.password)return null;return url.href;}catch{return null;}}
export function firstChatWebLink(message:string):string|null {
 const text=message.split('【已确认原型页面清单】')[0].replace(/```[\s\S]*?```/g,'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/`[^`]*`/g,'');
 const candidates=text.match(/https?:\/\/[^\s<>"'`\]）】、，。；！？]+/gi)||[];
 for(const candidate of candidates){let value=candidate.replace(/[,.;，。；！？、]+$/g,'');while(value.endsWith(')')&&(value.match(/\)/g)||[]).length>(value.match(/\(/g)||[]).length)value=value.slice(0,-1);const url=chatWebLink(value);if(url)return url;}
 return null;
}

/** Prototype delivery text is source data, not conversational Markdown. Only use in a prototype task. */
export function hasPrototypeSource(text:string):boolean {
 return /<\/?(?:html|head|body|style|script|main|section|div|nav|button|table)\b|<!doctype\s+html|&lt;\/?(?:html|style|script)\b|```(?:html|css|javascript|js)\b/i.test(text)
  || /(?:^|\n)\s*[^{}\n]{0,220}\{[^{}]*(?:[a-z-]+\s*:\s*[^;{}]+;)/i.test(text);
}
export function prototypeChatText(text:string):string {return hasPrototypeSource(text)?'':text;}
/** Recover only a complete authored document. Fragments must be resubmitted by the model. */
export function completePrototypeReply(text:string):string|undefined {
 const start=text.search(/<!doctype\s+html\b[^>]*>|<html\b[^>]*>/i);
 if(start<0)return undefined;
 const tail=text.slice(start),ends=[...tail.matchAll(/<\/html\s*>/gi)],end=ends.at(-1);
 if(!end)return undefined;
 const html=tail.slice(0,end.index!+end[0].length);
 return /<html\b/i.test(html)&&/<body\b/i.test(html)&&/<\/body\s*>/i.test(html)?html:undefined;
}

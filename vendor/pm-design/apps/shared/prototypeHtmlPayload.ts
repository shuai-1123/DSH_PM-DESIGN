/** Decode an outer chat envelope only; authored HTML is never normalized. */
export function prototypeHtmlPayload(value:string):string {
 const source=String(value||'');
 const fence=source.match(/^\s*```(?:html|xml)?[^\S\r\n]*\r?\n([\s\S]*?)\r?\n```\s*$/i);
 if(fence)return fence[1];
 if(/^\s*</.test(source))return source;
 const start=source.search(/<!doctype\s+html\b|<html(?:\s|>)|<(?:style|section|main|article|div|aside|nav|header)(?:\s|>)/i);
 return start>=0?source.slice(start):source;
}

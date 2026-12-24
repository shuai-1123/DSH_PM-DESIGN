import {extractGeneratedScopeChapter} from './prdMerge.js';

/** Reject summary-only rewrites that silently drop existing page subsections. */
export function missingPrdSubsections(existing:string,generated:string,titles:string[]):string[] {
 const missing:string[]=[];
 const sections=(chapter:string)=>[...chapter.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm,'').matchAll(/^###\s+(.+)$/gm)]
  .map(m=>m[1].replace(/^\d+(?:[.．]\d+)*(?:[、.．]\s*|\s+)/,'').trim());
 for(const title of titles){
  const before=sections(extractGeneratedScopeChapter(existing,title)||'');
  const after=new Set(sections(extractGeneratedScopeChapter(generated,title)||''));
  for(const heading of before)if(!after.has(heading))missing.push(`${title} / ${heading}`);
 }
 return missing;
}

import {parseFragment} from 'parse5';
import {repairMissingBoundSurfaceTargets} from '../../web/src/scopeBuilder.ts';
const VOID=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
const OPTIONAL=new Set(['html','head','body','p','li','dt','dd','rt','rp','optgroup','option','colgroup','thead','tbody','tfoot','tr','td','th']);
/** Insert only end tags already implied by the HTML parser. Preserve source bytes and never guess raw script/style boundaries. */
export function repairPrototypeClosingTags(source:string):string {
 const root=parseFragment(source,{sourceCodeLocationInfo:true}) as any;
 const edits:Array<{at:number;depth:number;tag:string}>=[];let unsafe=false;
 const walk=(node:any,depth:number)=>{const loc=node.sourceCodeLocation,tag=node.tagName;
  if(loc?.startTag&&!loc.endTag&&tag&&node.namespaceURI==='http://www.w3.org/1999/xhtml'&&!VOID.has(tag)&&!OPTIONAL.has(tag)){
   if(['script','style','textarea','title','xmp','iframe','noembed','noframes','plaintext'].includes(tag))unsafe=true;
   else if(loc.endOffset>=loc.startTag.endOffset)edits.push({at:loc.endOffset,depth,tag});
  }
  for(const child of node.childNodes||[])walk(child,depth+1);
  // Template content is inert and can contain fragments intentionally; leave it untouched.
 };walk(root,0);
 if(unsafe||edits.length>100)return source;
 const grouped=new Map<number,typeof edits>();for(const edit of edits)grouped.set(edit.at,[...(grouped.get(edit.at)||[]),edit]);
 let result=source;for(const [at,group] of [...grouped].sort((a,b)=>b[0]-a[0]))result=result.slice(0,at)+group.sort((a,b)=>b.depth-a.depth).map(e=>`</${e.tag}>`).join('')+result.slice(at);
 return result;
}
export function repairPrototypeLocally(source:string){return repairMissingBoundSurfaceTargets(repairPrototypeClosingTags(source));}

const VOID_TAGS=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
const ATOMIC_TAGS=new Set(['style','label','button','select','textarea','tr','thead','h1','h2','h3','h4','h5','h6','p','li','svg','title','script','iframe','object','template','noscript']);
const attr=(node:any,key:string)=>node.attrs?.find((a:any)=>a.name===key)?.value||'';
/** Tolerant, preview-only pruning. An open ancestor may show its completed
 * children; a partial control/region blocks all later source siblings. */
export function retainCompleteHtmlRegions(document:any){
 const clean=(node:any):boolean=>{
  const next:any[]=[];let blocked=false;
  for(const child of node.childNodes||[]){
   if(blocked)break;
   const tag=child.tagName,region=attr(child,'data-pm-render-region'),location=child.sourceCodeLocation;
   const isOpen=Boolean(tag&&!VOID_TAGS.has(tag)&&location?.startTag&&!location.endTag)||attr(child,'data-pm-stream-open')==='1';
   const atomic=ATOMIC_TAGS.has(tag)||Boolean(region&&!['layout','table'].includes(region));
   if(isOpen&&atomic){blocked=true;continue;}
   if(tag&&isOpen){child.attrs=child.attrs||[];if(!child.attrs.some((a:any)=>a.name==='data-pm-stream-open'))child.attrs.push({name:'data-pm-stream-open',value:'1'});}
   if(child.nodeName==='#text'&&child.value?.trim()&&node.sourceCodeLocation?.startTag&&!node.sourceCodeLocation.endTag){blocked=true;continue;}
   const childBlocked=clean(child);next.push(child);if(childBlocked)blocked=true;
  }
  node.childNodes=next;return blocked;
 };
 clean(document);
}

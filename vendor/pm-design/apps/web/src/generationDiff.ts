import {parse} from 'parse5';
import {diffLines} from 'diff';
export function generationSourceDiff(before:string,after:string){
 if(before===after)return [];
 // Bound pathological LCS work for unrelated generated documents.
 if(before.length+after.length>500000)return null;
 return diffLines(before,after,{timeout:100,maxEditLength:2000})||null;
}
export function prototypePageChanges(before:string,after:string){
 const extract=(html:string)=>{const result=new Map<string,{label:string;html:string}>();const root=parse(html,{sourceCodeLocationInfo:true}) as any;
 const walk=(node:any)=>{const attrs=new Map<string,string>((node.attrs||[]).map((a:any)=>[a.name,a.value]));const classes=(attrs.get('class')||'').split(/\s+/);const loc=node.sourceCodeLocation;
 if(classes.includes('screen')&&loc){const id=attrs.get('id')||attrs.get('data-scope');if(id)result.set(id,{label:attrs.get('data-scope')||id,html:html.slice(loc.startOffset,loc.endOffset)});}
 for(const child of node.childNodes||[])walk(child);};walk(root);return result;};
 const a=extract(before),b=extract(after);return [...new Set([...a.keys(),...b.keys()])].flatMap(id=>{const previous=a.get(id),next=b.get(id);if(previous?.html===next?.html)return [];return [{id,label:next?.label||previous!.label,status:!previous?'added':!next?'removed':'changed'}];});
}

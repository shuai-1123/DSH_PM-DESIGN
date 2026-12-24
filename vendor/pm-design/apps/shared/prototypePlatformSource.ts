import {parse,parseFragment} from 'parse5';
import {validPrototypePlatform} from './prototypePlatform';
export type PlatformBinding={surfaceId?:string|null;platform?:unknown};
/** Stamp only exact, unique bound roots. Offset edits preserve all business bytes. */
export function stampBoundPrototypePlatforms(source:string,bindings:PlatformBinding[]):string {
 const wanted=new Map<string,string>();
 for(const binding of bindings){const p=validPrototypePlatform(binding.platform),id=binding.surfaceId;if(!p||!id)continue;if(wanted.has(id)&&wanted.get(id)!==p)throw Error('同一原型页面存在冲突的平台绑定');wanted.set(id,p);}
 if(!wanted.size||!source.trim())return source;
 const doc:any=/<html\b|<!doctype/i.test(source)?parse(source,{sourceCodeLocationInfo:true}):parseFragment(source,{sourceCodeLocationInfo:true});
 const matches=new Map<string,any[]>();
 const visit=(node:any)=>{const id=node.attrs?.find((a:any)=>a.name==='id')?.value;if(wanted.has(id)){const list=matches.get(id)||[];list.push(node);matches.set(id,list);}if(!['script','style','template','textarea'].includes(node.tagName))for(const child of node.childNodes||[])visit(child);};visit(doc);
 const edits:Array<{start:number;end:number;text:string}>=[];
 for(const [id,platform] of wanted){const nodes=matches.get(id)||[];if(nodes.length>1)throw Error('原型页面 ID 重复，不能补齐平台身份');if(!nodes.length)continue;const node=nodes[0];
  if(node.attrs.some((a:any)=>a.name==='data-pm-platform'&&a.value===platform))continue;
  const location=node.sourceCodeLocation;if(!location?.startTag)continue;const attribute=location.attrs?.['data-pm-platform'];
  if(attribute)edits.push({start:attribute.startOffset,end:attribute.endOffset,text:'data-pm-platform="'+platform+'"'});
  else {const at=location.startTag.endOffset-(source[location.startTag.endOffset-2]==='/'?2:1);edits.push({start:at,end:at,text:' data-pm-platform="'+platform+'"'});}
 }
 for(const edit of edits.sort((a,b)=>b.start-a.start))source=source.slice(0,edit.start)+edit.text+source.slice(edit.end);return source;
}

/** Loading an editable view is a read, never an automatic source migration.
 * Node identities are resolved by explicit picker/edit operations when requested. */
export function cleanEditablePrototypeHtml(source:string):string {return source;}
import {stampPrototypeNodeIds} from './prototypeNodeIdentity';
import {parse} from 'parse5';
export type PrototypeEditIdentity={selector:string;tag:string;nodeId:string};
/** Read-only identity sidecar for explicit picking/editing. It never becomes
 * formal HTML or a preview-time attribute migration. */
const identityCache=new Map<string,PrototypeEditIdentity[]>();
export function prototypeEditIdentities(source:string):PrototypeEditIdentity[]{
 const cached=identityCache.get(source);if(cached)return cached;
 if(!source.trim())return [];
 const root:any=parse(stampPrototypeNodeIds(source).html),result:PrototypeEditIdentity[]=[];
 const attr=(n:any,key:string)=>n.attrs?.find((a:any)=>a.name===key)?.value;
 const counts=new Map<string,number>();const count=(n:any)=>{const id=attr(n,'id');if(id)counts.set(id,(counts.get(id)||0)+1);if(!['script','style','template','textarea'].includes(n.tagName))for(const c of n.childNodes||[])count(c);};count(root);
 const escape=(id:string)=>id.replace(/[^a-zA-Z0-9_-]/g,c=>'\\'+c.codePointAt(0)!.toString(16)+' ');
 const selector=(n:any):string=>{const id=attr(n,'id');if(id&&counts.get(id)===1)return '#'+escape(id);if(n.tagName==='html')return 'html';const p=n.parentNode;if(!p?.tagName)return '';const children=(p.childNodes||[]).filter((c:any)=>c.tagName);return selector(p)+'>:nth-child('+(children.indexOf(n)+1)+')';};
 const visit=(n:any)=>{const id=attr(n,'data-pm-node-id');if(id)result.push({selector:selector(n),tag:n.tagName,nodeId:id});if(!['style','script','template','textarea'].includes(n.tagName))for(const c of n.childNodes||[])visit(c);};visit(root);if(source.length<2000000){identityCache.set(source,result);if(identityCache.size>3)identityCache.delete(identityCache.keys().next().value!);}return result;
}

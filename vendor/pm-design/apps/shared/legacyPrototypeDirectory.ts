import {needsLegacyPrototypeNavigation} from './prototypeNavigationContract';
import {parse} from 'parse5';
import {prototypeHtmlDocuments} from './prototypeHtmlDocuments';
type Binding={scopeId:string;surfaceId?:string|null;pageKind?:string|null};
/** Read-only projection of old share directories. Published payloads and PRDs
 * stay byte-for-byte intact; exact physical roots outrank stale parent metadata. */
export function inspectLegacyPrototypeDirectory(source:string,bindings:Binding[]){
 const primaryIds=new Set<string>(),internalScopes=new Set<string>(),missingScopes=new Set<string>(),ambiguousScopes=new Set<string>();
 const result={enabled:needsLegacyPrototypeNavigation(source),primaryIds,internalScopes,missingScopes,ambiguousScopes};
 if(!result.enabled||!source.trim())return result;
 const wanted=new Set(bindings.map(b=>b.surfaceId).filter(Boolean));
 const physical=new Map<string,Array<{attrs:Record<string,string>;tag:string;parent:string|null}>>();
 const walk=(node:any,parent:string|null)=>{
  const attrs=Object.fromEntries((node.attrs||[]).map((a:any)=>[a.name,a.value])) as Record<string,string>;
  const root=Boolean(attrs.id&&(wanted.has(attrs.id)||(attrs.class||'').split(/\s+/).includes('screen'))&&!['script','style'].includes(node.tagName));
  if(root){const found=physical.get(attrs.id)||[];found.push({attrs,tag:node.tagName,parent});physical.set(attrs.id,found);}
  if(!['script','style','template','textarea'].includes(node.tagName))for(const child of node.childNodes||[])walk(child,root?attrs.id:parent);
 };walk(parse(source),null);
 const docs=prototypeHtmlDocuments(source);
 for(const binding of bindings){
  if(!binding.surfaceId||binding.pageKind)continue;
  const id=binding.surfaceId,entries=physical.get(id)||[];
  if(docs?.some(d=>d.surfaceId===id||d.aliases?.includes(id))){primaryIds.add(id);continue;}
  if(!entries.length){missingScopes.add(binding.scopeId);continue;}
  if(entries.length!==1){ambiguousScopes.add(binding.scopeId);continue;}
  const {attrs,tag,parent}=entries[0];
  if(parent||tag==='dialog'||attrs.role==='dialog'||attrs['aria-modal']==='true'||attrs['data-pm-page-role']==='internal'||/(?:^|\s)(?:modal|drawer|overlay)(?:\s|$)/.test(attrs.class||'')){internalScopes.add(binding.scopeId);continue;}
  primaryIds.add(id);
 }
 return result;
}

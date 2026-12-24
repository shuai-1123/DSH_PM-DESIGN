import {resolvePrototypePlatform} from '../../shared/prototypePlatform.js';
import {parse} from 'parse5';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';import type {ScopeBinding} from './scopeBindings.js';
/** Add only newly generated real screen roots. Never remove or rename existing directory entries. */
export function bindNewGeneratedScreens(before:string,after:string,directory:{bindings:ScopeBinding[];navOrder:string[]}){
 const physical=new Set<string>(),platforms=new Map<string,"web"|"mobile"|null>(),internal=new Set<string>();const walk=(n:any)=>{const id=n.attrs?.find((a:any)=>a.name==='id')?.value;if(id){physical.add(id);if(n.attrs?.some((a:any)=>a.name==='data-parent-screen'&&a.value||a.name==='data-pm-page-role'&&a.value==='internal'))internal.add(id);platforms.set(id,resolvePrototypePlatform(Object.fromEntries((n.attrs||[]).map((a:any)=>[a.name,a.value]))));}if(!['script','style','template'].includes(n.tagName))for(const child of n.childNodes||[])walk(child);};walk(parse(after));
 const previous=new Set(listPrototypeSurfacesDeep(before).map(s=>s.id));const screens=listPrototypeSurfacesDeep(after).filter(s=>s.kind==='screen'&&s.id&&!s.parentScreenId&&!internal.has(s.id)&&physical.has(s.id)&&!previous.has(s.id));
 const bindings=directory.bindings.map(b=>({...b})),navOrder=[...directory.navOrder];
 for(const screen of screens){const id=screen.id!,platform=platforms.get(id),title=String(screen.scope||id).trim();if(bindings.some(b=>b.surfaceId===id)||screens.filter(s=>s.scope===screen.scope).length>1)continue;
  const blank=bindings.filter(b=>!b.surfaceId&&b.title===title);if(blank.length===1){Object.assign(blank[0],{surfaceId:id,surfaceKind:'screen',prototypeMode:'ai',...(platform?{platform}:{})});continue;}
  if(bindings.some(b=>b.title===title))continue;let scopeId='screen-'+id;if(bindings.some(b=>b.scopeId===scopeId))scopeId+='-generated';bindings.push({scopeId,title,surfaceId:id,surfaceKind:'screen',manual:true,source:'manual',prototypeMode:'ai',...(platform?{platform}:{})});navOrder.push(scopeId);
 }
 return {bindings,navOrder};
}

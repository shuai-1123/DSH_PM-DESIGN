import {useEffect,useState} from 'react';
import {api} from '../vendor/pm-design/apps/web/src/api';
import {sectionForPage} from './structure-markdown.mjs';
export {sectionForPage};
export type StructurePage={id:string;title:string;scopeId:string;systemId:string;surfaceId:string;documentId?:string;sectionId:string;kind:'page'|'modal'|'drawer';parentSurfaceId?:string;platform:'web'|'mobile'};
type Structure={id:string;scopes:{id:string;title:string}[];systems:{id:string;title:string}[];pages:StructurePage[]};
export function useHarnessStructure(projectId:string,prototypeRevision:number,prdRevision:number){
 const [state,setState]=useState<{projectId:string;structure:Structure|null}>({projectId,structure:null});
 useEffect(()=>{let active=true;void api<{structure:Structure|null}>('/api/projects/'+encodeURIComponent(projectId)+'/harness-structure').then(value=>{if(active)setState({projectId,structure:value.structure});}).catch(()=>{if(active)setState({projectId,structure:null});});return()=>{active=false;};},[projectId,prototypeRevision,prdRevision]);
 return state.projectId===projectId?state.structure:null;
}
export function StructurePages({structure,scopeId,surfaceId,onChoose}:{structure:Structure|null;scopeId:string;surfaceId:string;onChoose:(page:StructurePage)=>void}){
 if(!structure)return null;const pages=structure.pages.filter(page=>page.scopeId===scopeId);if(!pages.length)return null;
 return <div className="pm-harness-page-links" aria-label="范围内页面">{structure.systems.map(system=>{const group=pages.filter(page=>page.systemId===system.id);if(!group.length)return null;return <div key={system.id}>{structure.systems.length>1?<span className="pm-harness-system-name">{system.title}</span>:null}{group.map(page=><button key={page.id} type="button" className={'pm-harness-page-link'+(surfaceId===page.surfaceId?' is-current':'')} aria-label={'页面：'+system.title+'/'+page.title} aria-current={surfaceId===page.surfaceId?'page':undefined} onClick={()=>onChoose(page)}>{page.title}{page.kind!=='page'?<small>{page.kind==='modal'?'弹窗':'抽屉'}</small>:null}</button>)}</div>;})}</div>;
}

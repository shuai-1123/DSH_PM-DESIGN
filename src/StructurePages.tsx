import {Fragment,useEffect,useState} from 'react';
import {api} from '../vendor/pm-design/apps/web/src/api';
import {sectionForPage} from './structure-markdown.mjs';
import {flatPageTitles} from './page-labels.mjs';
export {sectionForPage};
export function flatPageTitle(structure:Structure|null,pageId:string){return structure?flatPageTitles(structure.pages).get(pageId)||'':'';}
export type StructurePage={id:string;title:string;scopeId:string;systemId:string;surfaceId:string;documentId?:string;sectionId:string;kind:'page'|'modal'|'drawer';parentSurfaceId?:string;platform:'web'|'mobile'};
type Structure={id:string;scopes:{id:string;title:string}[];systems:{id:string;title:string}[];pages:StructurePage[]};
export function useHarnessStructure(projectId:string,prototypeRevision:number,prdRevision:number){
 const [state,setState]=useState<{projectId:string;structure:Structure|null}>({projectId,structure:null});
 useEffect(()=>{let active=true;void api<{structure:Structure|null}>('/api/projects/'+encodeURIComponent(projectId)+'/harness-structure').then(value=>{if(active)setState({projectId,structure:value.structure});}).catch(()=>{if(active)setState({projectId,structure:null});});return()=>{active=false;};},[projectId,prototypeRevision,prdRevision]);
 return state.projectId===projectId?state.structure:null;
}
export function StructurePages({structure,scopeId,surfaceId,onChoose}:{structure:Structure|null;scopeId:string;surfaceId:string;onChoose:(page:StructurePage)=>void}){
 if(!structure)return null;const pages=structure.pages.filter(page=>page.scopeId===scopeId);if(pages.length<=1)return null;
 const labels=flatPageTitles(structure.pages);
 return <Fragment>{pages.map(page=>{const title=labels.get(page.id)||page.title;return <div key={page.id} className={'prototype-scope-row pm-harness-flat-page-row'+(surfaceId===page.surfaceId?' active':'')} data-page-id={page.id} data-scope-id={page.scopeId}><button type="button" className="prototype-scope-item" aria-label={'页面：'+title} aria-current={surfaceId===page.surfaceId?'page':undefined} onClick={()=>onChoose(page)}><span className="prototype-scope-item-label">{title}</span></button></div>;})}</Fragment>;
}

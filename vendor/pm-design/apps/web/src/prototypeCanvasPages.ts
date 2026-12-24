import {prototypeHtmlDocuments} from '../../shared/prototypeHtmlDocuments';
import {isStudioDocumentPage} from './studioPages';
import {parse} from 'parse5';
import { parsePrototypeSurfaces, type ScopeBindingOverride } from './impactScope';
import type { CanvasPage } from '../../shared/prototypeCanvas';
/** Discover authored roots with the shared parser: main/div/section are all valid HTML pages. */
export function canvasFormalPages(html: string, bindings: ScopeBindingOverride[]): CanvasPage[] {
    const documents=prototypeHtmlDocuments(html);
    if(documents)return documents.flatMap(d=>[d.surfaceId,...(d.aliases||[]).filter(id=>id!==d.surfaceId)].map(surfaceId=>({id:surfaceId,scopeId:bindings.find(b=>b.surfaceId===surfaceId)?.scopeId||d.scopeId||'',surfaceId,title:bindings.find(b=>b.surfaceId===surfaceId)?.title||d.title||surfaceId,platform:d.platform==='mobile'?'mobile':'web',agent:'',status:'saved',html:d.html,revision:0})));
    const surfaces=parsePrototypeSurfaces(html);const ids=new Set<string>();const collect=(n:any)=>{const id=n.attrs?.find((a:any)=>a.name==='id')?.value;if(id)ids.add(id);if(!['script','style','template'].includes(n.tagName))for(const child of n.childNodes||[])collect(child);};collect(parse(html));
    const pages:CanvasPage[]=bindings.flatMap(binding => {
        if (!binding.surfaceId || binding.assetKey || binding.surfaceKind === 'modal' || binding.surfaceKind === 'drawer' || !ids.has(binding.surfaceId))
            return [];
        return [{ id: binding.surfaceId, scopeId: binding.scopeId, surfaceId: binding.surfaceId, title: binding.title || '页面', platform: binding.platform === 'mobile' ? 'mobile' : 'web', agent: '', status: 'saved', html, revision: 0 }];
    });
    const physicalIds=new Set<string>();const walk=(n:any)=>{const id=n.attrs?.find((a:any)=>a.name==='id')?.value;if(id)physicalIds.add(id);if(!['script','style','template'].includes(n.tagName))for(const child of n.childNodes||[])walk(child);};walk(parse(html));
    for(const surface of surfaces){if(surface.kind!=='screen'||!surface.id||!physicalIds.has(surface.id)||pages.some(p=>p.surfaceId===surface.id))continue;pages.push({id:surface.id,scopeId:'',surfaceId:surface.id,title:surface.title||surface.id,platform:surface.platform==='mobile'?'mobile':'web',agent:'',status:'saved',html,revision:0,unbound:true});}
    return pages;
}

/** A saved task is history; the formal document is authoritative after commit. */
export function canvasPreviewPages(formalPages:CanvasPage[],run:{status:string;pages:CanvasPage[]}|null|undefined):CanvasPage[]{return run?.status==='saved'?formalPages:run?.pages.length?run.pages:formalPages;}
export function canvasPreviewHtml(formalHtml:string){return formalHtml;}

/** Persisted empty scopes remain real directory entries, never another page's preview. */
export function canvasScopeDirectoryPages(formalPages:CanvasPage[],bindings:ScopeBindingOverride[]):CanvasPage[]{
 const result=bindings.filter(b=>!isStudioDocumentPage(b)&&b.surfaceKind!=='modal'&&b.surfaceKind!=='drawer').map(binding=>formalPages.find(p=>p.scopeId===binding.scopeId)||({id:binding.surfaceId||'scope-'+binding.scopeId,scopeId:binding.scopeId,surfaceId:binding.surfaceId||'',title:binding.title||'影响范围',platform:binding.platform==='mobile'?'mobile':'web',agent:'',status:'saved',html:'',revision:0,empty:true} as CanvasPage));
 return [...result,...formalPages.filter(page=>!result.some(p=>p.id===page.id))];
}

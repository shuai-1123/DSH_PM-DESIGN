import {discoverPrototypeAutoPages,indexUnmarkedPrototypeSource} from './prototypeAutoPageIndex';
/** Preview-only instrumentation. It calls authored renderers, retaining their code and bindings. */
export function prepareAutoPagePreview(source:string):string{
 source=indexUnmarkedPrototypeSource(source);
 const pages=discoverPrototypeAutoPages(source).filter(e=>e.dynamic);
 if(!pages.length)return source;
 const json=JSON.stringify(pages.map(e=>({id:e.id,title:e.title,parentId:e.parentId,fn:e.ref.functionName,arg:e.ref.argument,container:e.ref.containerId}))).replace(/</g,'\\u003c');
 const insertions=new Map<number,string>();
 const seen=new Set<number>();
 for(const e of pages){const r=e.ref;if(typeof r.bodyStart!=='number'||seen.has(r.bodyStart))continue;seen.add(r.bodyStart);
  const tag=`;window.__pmAutoPageEnter?.(${JSON.stringify(r.functionName)},${r.parameter||'undefined'});`;
  if(r.expressionBody){insertions.set(r.bodyStart,'{'+tag+'return (');insertions.set(r.bodyEnd!,');}');}
  else insertions.set(r.instrumentAt??r.bodyStart+1,tag);
  const container=r.containerId==='@body'?'document.body':r.containerId?.startsWith('@binding:')?r.containerId.slice(9):`document.getElementById(${JSON.stringify(r.containerId)})`;
  if(r.scriptEnd)insertions.set(r.scriptEnd,(insertions.get(r.scriptEnd)||'')+`;window.__pmAutoRenderers[${JSON.stringify(r.functionName)}]=(...args)=>${r.functionName}(...args);window.__pmAutoContainers[${JSON.stringify(r.functionName)}]=()=>${container};`);
 }
 for(const [at,code]of [...insertions].sort((a,b)=>b[0]-a[0]))source=source.slice(0,at)+code+source.slice(at);
 const runtime=`<script data-pm-auto-pages>
window.__pmAutoPages=${json};window.__pmAutoRenderers=Object.create(null);window.__pmAutoContainers=Object.create(null);
window.__pmAutoContainerFor=id=>{const p=window.__pmAutoPages.find(p=>p.id===id);return p&&(window.__pmAutoContainers[p.fn]?.()||(p.container==='@body'?document.body:document.getElementById(p.container)));};
window.__pmAutoPageEnter=(fn,arg)=>{const p=window.__pmAutoPages.find(p=>p.fn===fn&&(p.arg===undefined||p.arg===String(arg)));if(!p)return;window.__pmCurrentDynamicPage=p.id;queueMicrotask(()=>{const el=window.__pmAutoContainerFor(p.id);if(el){el.dataset.pmLivePageId=p.id;el.dataset.pmSurfaceKind='screen';el.dataset.scope=p.title;}parent.postMessage({type:'pm-prototype-screen',screenId:p.id},'*');});};
window.__pmNavigateAutoPage=id=>{const p=window.__pmAutoPages.find(p=>p.id===id);if(!p)return false;if(p.parentId&&window.__pmCurrentDynamicPage!==p.id){if(window.__pmCurrentDynamicPage!==p.parentId)window.__pmNavigateAutoPage(p.parentId);const control=Array.from(document.querySelectorAll('[onclick]')).find(el=>{const h=el.getAttribute('onclick')||'';return h.includes(p.fn+'(')&&p.arg&&["'"+p.arg+"'",'"'+p.arg+'"'].some(key=>h.includes(key))&&!el.disabled;});if(control){control.click();return true;}}if(window.__pmAutoRenderers[p.fn]){window.__pmAutoRenderers[p.fn](p.arg);return true;}const s=document.createElement('script');s.dataset.pmAutoDispatch='1';s.textContent=p.fn+'('+JSON.stringify(p.arg)+')';document.body.append(s);s.remove();return true;};
</script>`;
 const navigate=`<script data-pm-auto-page-initial>document.addEventListener('DOMContentLoaded',()=>{const id=document.documentElement.dataset.pmInitialScreen;if(id&&window.__pmAutoPages.some(p=>p.id===id))window.__pmNavigateAutoPage(id);},{once:true});</script>`;
 source=/<\/body\s*>/i.test(source)?source.replace(/<\/body\s*>/i,navigate+'</body>'):source+navigate;
 // Install before authored scripts, including scripts in the document head.
 return /<head\b[^>]*>/i.test(source)?source.replace(/<head\b[^>]*>/i,m=>m+runtime):runtime+source;
}
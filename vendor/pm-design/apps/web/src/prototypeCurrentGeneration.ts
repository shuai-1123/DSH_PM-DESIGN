import type {CanvasPage,CanvasRun} from '../../shared/prototypeCanvas';
/** The studio is a page editor. A background task must never replace the
 * selected scope with a board containing every saved page. */
export function currentGeneratingPage(run:CanvasRun|undefined,scopeId:string,surfaceId:string):CanvasPage|undefined{
 if(!run||!['running','validating'].includes(run.status))return;
 const pages=run.pages.filter(page=>page.operation!=='modify');
 if(scopeId||surfaceId)return pages.find(page=>Boolean(scopeId&&page.scopeId===scopeId||surfaceId&&page.surfaceId===surfaceId));
 return pages.find(page=>page.status==='generating')||pages.find(page=>page.status==='queued')||pages[0];
}

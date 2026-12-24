import {needsLegacyPrototypeNavigation} from '../../shared/prototypeNavigationContract';
import {repairLegacyPrototypeNavigation} from '../../shared/prototypeLegacyNavigation';
import {prototypeHtmlDocuments,documentForSurface} from '../../shared/prototypeHtmlDocuments.js';
import {canvasPagePreviewSource} from '../../shared/prototypeCanvasDocument.js';
import {prioritizePrototypeComponentCss} from '../../shared/prototypeCssPriority.js';
import {activatePrototypeScope,sanitizePrototypeOverlays} from './impactScope.js';
import {DESKTOP_VIEWPORT_RUNTIME} from './prototypeDesktopViewport.js';
import {MOBILE_VIEWPORT_RUNTIME} from './prototypeMobileViewport.js';
import {prepareAuthorPrototypeHtml} from './prototypeAuthorRuntime.js';
import {guardPrototypeExecution} from './prototypeExecutionGuard.js';
import {injectPrototypeObserverGuard} from './prototypeObserverGuard.js';
import {DYNAMIC_TEXT_RUNTIME} from './prototypeDynamicText.js';
import {DYNAMIC_MARK_RUNTIME} from './prototypeDynamicMarks.js';
import {COLUMN_MARK_RUNTIME} from './prototypeColumnMarks.js';
import {PROTOTYPE_FRAME_RUNTIME} from './prototypeFrameRuntime.generated.js';
/** Bump when the accepted document or runtime changes. Validation caches are versioned. */
export const PROTOTYPE_PREVIEW_VERSION='2026-12-20.srcdoc-history';
// Native submit events need allow-forms; guardPrototypeExecution blocks all
// form destinations with CSP form-action 'none'. Same-origin remains disallowed.
export const PROTOTYPE_PREVIEW_SANDBOX='allow-scripts allow-forms';
/** One business document for preview, shares and acceptance. Editor picking is
 * appended separately; it must never rewrite business HTML, CSS or handlers. */
export function buildPrototypePreviewDocument(source:string,options:{legacyNavigation?:boolean;screenId?:string;overlayId?:string;respectAuthorStyles?:boolean;navigationPageIds?:string[];sourcePrepared?:boolean;documentSurfaceIds?:string[]}={}):string {
 const legacyNavigation=options.legacyNavigation??needsLegacyPrototypeNavigation(source);
 if(!options.sourcePrepared){const docs=prototypeHtmlDocuments(source),selected=docs?documentForSurface(docs,options.screenId):undefined;if(selected)options={...options,navigationPageIds:[selected.surfaceId,...(selected.aliases||[])],documentSurfaceIds:[selected.surfaceId,...(selected.aliases||[])]};source=canvasPagePreviewSource(source,options.screenId,options.navigationPageIds);}
 // Versioned compatibility bridge uses only the document's existing navigation state.
 if(legacyNavigation)source=repairLegacyPrototypeNavigation(source,options.navigationPageIds||[],{initialScreenId:options.screenId}).html;
 // Imported preview snapshots may already contain host-owned scripts. Keep
 // business scripts and the execution guard; replace only our own runtime.
 source=source.replace(/<script\b[^>]*\b(?:data-pm-host-window|data-pm-preview-version|data-pm-editor-picker|data-pm-author-preview|data-pm-dynamic-text-preview|data-pm-dynamic-mark-preview|data-pm-column-mark-preview|data-pm-desktop-viewport|data-pm-mobile-viewport)\b[^>]*>[\s\S]*?<\/script>\s*/gi,'');
 const respectAuthorStyles=options.respectAuthorStyles!==false;
 if(!respectAuthorStyles)source=prioritizePrototypeComponentCss(source);
 let html=respectAuthorStyles?prepareAuthorPrototypeHtml(source,options.screenId):options.screenId||options.overlayId?activatePrototypeScope(source,{screenId:options.screenId,parentScreenId:options.screenId,overlayId:options.overlayId,surfaceKind:options.overlayId?'modal':'screen'}):sanitizePrototypeOverlays(source);
 html=injectPrototypeObserverGuard(guardPrototypeExecution(html,{preserveAuthorDom:respectAuthorStyles}));
  const boundary = respectAuthorStyles ? "" : `<style id="pm-preview-boundary">
:where(html,body){width:100%;height:100%;margin:0;}
:where(body:has(.screen)){overflow:hidden;}
:where(*,*::before,*::after){box-sizing:border-box;}
:where(img,canvas,video){max-width:100%;height:auto;}
:where(.screen){width:100%;max-width:100vw;min-width:0;height:100vh;overflow:auto;overscroll-behavior:contain;}
.screen[data-pm-builder="1"].active{display:flex!important;align-items:stretch!important;min-height:100vh!important;height:100vh!important;max-height:100vh!important;}
.screen[data-pm-builder="1"].active>.pm-page-shell{width:100%!important;min-height:100vh!important;height:100vh!important;flex:1 0 auto!important;align-self:stretch!important;}
:where(.modal,.drawer,[role="dialog"]){max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);}
</style>`;
 const authorConfig={legacyNavigation,documentSurfaceIds:options.documentSurfaceIds||[],directoryPageIds:[...new Set(options.navigationPageIds||[])],screenId:options.screenId||'',overlayId:options.overlayId||'',pageIds:[...new Set([...(options.navigationPageIds||[]),options.screenId||''].filter(Boolean))]};
 const authorFlag=respectAuthorStyles?'<script data-pm-author-preview>window.__pmAuthorPreviewConfig='+JSON.stringify(authorConfig).replace(/</g,'\\u003c')+';</script>':'';
 const hostCapture='<script data-pm-host-window>Object.defineProperty(window,"__pmPreviewHost",{value:window.parent,configurable:true});</script>';
 html=/<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,head=>head+hostCapture):hostCapture+html;
 const scripts=`${authorFlag}${boundary}${respectAuthorStyles?'':`<script data-pm-desktop-viewport>${DESKTOP_VIEWPORT_RUNTIME}</script><script data-pm-mobile-viewport>${MOBILE_VIEWPORT_RUNTIME}</script>`}<script data-pm-dynamic-text-preview>${respectAuthorStyles?'':DYNAMIC_TEXT_RUNTIME}</script><script data-pm-dynamic-mark-preview>${DYNAMIC_MARK_RUNTIME}</script><script data-pm-column-mark-preview>${COLUMN_MARK_RUNTIME}</script><script data-pm-preview-version="${PROTOTYPE_PREVIEW_VERSION}">${PROTOTYPE_FRAME_RUNTIME.replace(/<\/script/gi,'<\\/script')}</script>`;
 return /<\/body>/i.test(html)?html.replace(/<\/body>/i,scripts+'</body>'):html+scripts;
}

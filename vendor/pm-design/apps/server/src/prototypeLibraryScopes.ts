import {orderImportedPrototypeScripts} from './prototypeLibraryApply.js';
import {parsePrototypePages} from '../../shared/prototypePages.js';
import {dedupePrototypeResources,LIBRARY_RUNTIME_SOURCE} from './prototypeResourceDedupe.js';
import { createInteractionDependencies } from "./prototypeInteractionDependencies.js";
import { ensureBuilderAssets } from "../../web/src/scopeBuilder.ts";
import { parse, serialize, serializeOuter, type DefaultTreeAdapterMap } from "parse5";
import { buildImpactScopes, activatePrototypeScope, type ScopeBindingOverride } from "../../web/src/impactScope.ts";
type Node = DefaultTreeAdapterMap["node"];
type El = DefaultTreeAdapterMap["element"];
function walk(n: Node, f: (el: El) => void) { if ("tagName" in n) f(n); if ("childNodes" in n) for (const c of [...n.childNodes]) walk(c,f); }
const attr = (el: El, key: string) => el.attrs.find(a=>a.name===key)?.value || "";
export type LibraryScopeSource = { html: string; requirements: string; prd: string; bindings: ScopeBindingOverride[]; navOrder: string[] };
export function buildLibraryScopePackages(source: LibraryScopeSource) {
  // Explicit library export/import may enumerate legacy source pages. This
  // creates package metadata only and never changes the saved project directory.
  const packageBindings = source.bindings.length ? source.bindings : parsePrototypePages(source.html).pages.filter(page=>page.root&&page.id).map(page=>({scopeId:page.scopeId||`${page.kind}-${page.id}`,title:page.scope||page.title,surfaceId:page.id,surfaceKind:page.kind,platform:page.platform,source:'manual' as const,manual:true}));
  const scopes = buildImpactScopes(source.requirements, source.prd, source.html, packageBindings, source.navOrder);
  const originalModes=new Map<string,"ai"|"manual">();
  walk(parse(source.html),el=>{if(attr(el,"id"))originalModes.set(attr(el,"id"),attr(el,"data-pm-builder")==="1"?"manual":"ai");});
  const preparedHtml = ensureBuilderAssets(source.html);
  const rootIds = new Set(scopes.map(s => s.overlayId || s.screenId).filter(Boolean));
  return scopes.flatMap(scope => {
    const rootId = scope.overlayId || scope.screenId;
    if (!rootId) return [];
    const doc = parse(preparedHtml);
    const surfaces = new Map<string,El>();
    walk(doc, el=>{ if ((el.tagName === "dialog" || attr(el,"role") === "dialog" || /(?:^|\s)(screen|modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attr(el,"class"))) && attr(el,"id")) surfaces.set(attr(el,"id"),el); });
    const root = surfaces.get(rootId);
    if (!root) return [];
    const included = new Set([rootId]);
    const dependencies = createInteractionDependencies(doc);
    // Include owned detail pages, nested dialogs and explicit interaction targets,
    // but a navigation link to another impact scope does not import that scope.
    let changed = true;
    while(changed) {
      changed = false;
      const references = dependencies([...included].map(id => surfaces.get(id)!).filter(Boolean));
      for (const [id, el] of surfaces) {
        if (included.has(id)) continue;
        // A child detail/dialog may also have an explicit scope binding. Its
        // structural ownership must win over the independent-scope guard.
        let structurallyOwned = included.has(attr(el,"data-parent-screen"));
        let parent = el.parentNode;
        while(parent && "tagName" in parent) {
          if(included.has(attr(parent,"id"))) structurallyOwned = true;
          parent=parent.parentNode;
        }
        const classes = attr(el,"class");
        const mayBeOwnedInteraction =
          el.tagName === "dialog" || attr(el,"role") === "dialog" || attr(el,"data-pm-embedded") === "1" ||
          /(?:^|\s)(?:modal|drawer)(?:\s|$)/.test(classes);
        // A plain link to another root is navigation, so keep that scope out.
        // Legacy embedded details/dialogs may lack data-parent-screen, so let
        // explicit interaction references below establish their ownership.
        if (rootIds.has(id) && id !== rootId && !structurallyOwned && !mayBeOwnedInteraction) continue;
        const declaredHost = attr(el,"data-parent-screen") || attr(el,"data-host-screen");
        const inferredDialog = (el.tagName === "dialog" || attr(el,"role") === "dialog" || /(?:^|\s)(?:modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(classes))
          && (!declaredHost || included.has(declaredHost)) && references.has(id);
        let owned = structurallyOwned || inferredDialog;
        for (const activeId of included) {
          const active = surfaces.get(activeId);
          if (!active) continue;
          walk(active, node=>{ for(const a of node.attrs) {
            if ((a.name.startsWith("on") || a.name.startsWith("data-") || a.name === "href") && (a.value === id || a.value === `#${id}` || a.value.includes(`'${id}'`) || a.value.includes(`"${id}"`))) owned=true;
          }});
          if (id === activeId + "Overlay") owned=true;
        }
        if(owned) { included.add(id); changed=true; }
      }
    }
    for (const [id, el] of surfaces) {
      if(included.has(id)) continue;
      // Keep an ancestor only if the selected scope is an embedded modal.
      let ancestor=false; walk(el,n=>{ if(n===root) ancestor=true; });
      if(!ancestor && el.parentNode) el.parentNode.childNodes=el.parentNode.childNodes.filter(n=>n!==el);
    }
    walk(doc, el=>{
      if(attr(el,"id").startsWith("pm-library-") && el.parentNode) el.parentNode.childNodes=el.parentNode.childNodes.filter(n=>n!==el);
    });
    const mode=originalModes.get(rootId) || "ai";
    root.attrs=root.attrs.filter(a=>a.name!=="data-pm-builder");
    if(mode==="manual")root.attrs.push({name:"data-pm-builder",value:"1"});
    let html = orderImportedPrototypeScripts(serialize(doc));
    html = activatePrototypeScope(html, {title:scope.title,screenId:scope.screenId,overlayId:scope.overlayId,parentScreenId:scope.parentScreenId,surfaceKind:scope.surfaceKind});
    if(!html.includes(LIBRARY_RUNTIME_SOURCE.trim()))html = html.replace(/<\/body>/i, `<script data-pm-library-runtime>${LIBRARY_RUNTIME_SOURCE}</script></body>`);
    html=dedupePrototypeResources(html).html;
    const binding = source.bindings.find(b=>b.scopeId===scope.id);

    // Library preview must not depend on the studio's builder stylesheet hydration.
    html = html.replace(/<\/head>/i, `<style data-pm-library-layout>html,body{margin:0;min-height:100%;} .screen[data-pm-builder="1"].active{position:relative!important;inset:auto!important;width:100%!important;min-height:100vh!important;height:auto!important;} .screen.active{display:block!important;visibility:visible!important;}</style></head>`);
    return [{ scopeId:scope.id, title:scope.title, surfaceId:rootId,
      kind:scope.surfaceKind || "screen", surfaceIds:[...included], html, mode,
      binding: binding || null, platform:scope.platform || "web", rootHtml:serializeOuter(root) }];
  });
}

import{prototypeHandlerReferences}from'../../shared/prototypePageRules';
import{authoredTargetReachable}from'./prototypeAuthorRuntime';
/** A reversible boundary around explicitly bound foreign pages. No layout or
 * state inference, saved-class replay, DOM repair, or active-page declarations. */
export function createPrototypeDirectoryIsolation(doc:Document,getIds:()=>string[],_getAuthorClasses?:()=>Record<string,string>){
 const layer='pm-directory-boundary';let sheet:HTMLStyleElement|undefined,active='';
 const externalOwners=new Map<Element,string>(),parked=new Map<HTMLDialogElement,{owner:string;modal:boolean}>();
 const roots=()=>getIds().map(id=>doc.getElementById(id)).filter((n):n is HTMLElement=>Boolean(n));
 const outside=(target:Element,node:Element)=>node!==target&&node!==doc.body&&node!==doc.documentElement&&!target.contains(node)&&!node.contains(target);
 const visible=(node:Element)=>{const s=doc.defaultView!.getComputedStyle(node);return Boolean(node.getClientRects().length)&&s.display!=='none'&&s.visibility!=='hidden'&&s.visibility!=='collapse';};
 const selector=(node:Element)=>{if(node.id&&doc.querySelectorAll('#'+CSS.escape(node.id)).length===1)return '#'+CSS.escape(node.id);const parts:string[]=[];for(let n:Element|null=node;n&&n!==doc.documentElement;n=n.parentElement){if(!n.parentElement)break;parts.unshift(':nth-child('+(Array.from(n.parentElement.children).indexOf(n)+1)+')');}return 'html>'+parts.join('>');};
 const ownershipKeys=['data-parent-screen','data-pm-owner','data-pm-library-owner','data-pm-canvas-owner'];
 const owners=(n:Element)=>ownershipKeys.map(k=>n.getAttribute(k)||'').filter(Boolean);
 const apply=(id:string)=>{
  const target=doc.getElementById(id);if(!target)return false;for(const n of externalOwners.keys())if(!n.isConnected)externalOwners.delete(n);
  const all=roots(),hidden=new Set<Element>(all.filter(n=>outside(target,n))),foreign=new Set(Array.from(hidden).map(n=>n.id));
  const candidates=Array.from(doc.querySelectorAll('[data-parent-screen],[data-pm-owner],[data-pm-library-owner],[data-pm-canvas-owner]'));
  let changed=true;while(changed){changed=false;for(const n of candidates){if(hidden.has(n)||!outside(target,n)||Array.from(externalOwners).some(([surface,owner])=>owner===id&&(surface===n||surface.contains(n))))continue;if(owners(n).some(owner=>foreign.has(owner))){hidden.add(n);if(n.id)foreign.add(n.id);changed=true;}}}
  // A full-viewport click-to-close mask can explicitly reference a detached
  // owned dialog. Record that relationship once; no business names are guessed.
  for(const mask of Array.from(doc.querySelectorAll<HTMLElement>('[onclick]'))){
   if(!outside(target,mask)||externalOwners.has(mask))continue;
   const referenced=prototypeHandlerReferences(mask.getAttribute('onclick')||'').map(key=>doc.getElementById(key)).filter((n):n is HTMLElement=>Boolean(n));
   const related=referenced.filter(n=>!all.includes(n)&&owners(n).length);
   const parentIds=[...new Set(related.flatMap(owners).filter(owner=>getIds().includes(owner)))];
   if(parentIds.length!==1)continue;
   const style=doc.defaultView!.getComputedStyle(mask),rect=mask.getBoundingClientRect();
   if(style.position==='fixed'&&rect.width>=doc.defaultView!.innerWidth*.8&&rect.height>=doc.defaultView!.innerHeight*.8)externalOwners.set(mask,parentIds[0]);
  }
  for(const[n,owner]of externalOwners)if(n.isConnected&&owner!==id&&outside(target,n))hidden.add(n);
  for(const dialog of Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog[open]'))){if(!outside(target,dialog)||!Array.from(hidden).some(n=>n===dialog||n.contains(dialog)))continue;const owner=all.find(n=>n.contains(dialog))?.id||owners(dialog)[0]||externalOwners.get(dialog);if(owner&&owner!==id){parked.set(dialog,{owner,modal:dialog.matches(':modal')});dialog.close();}}
  const protectedSelector=selector(target),css=Array.from(hidden).filter(n=>outside(target,n)).map(n=>selector(n)+':not(:is('+protectedSelector+','+protectedSelector+' *))').join(',');
  if(!sheet){sheet=doc.createElement('style');sheet.setAttribute('data-pm-directory-isolation','1');doc.head.prepend(sheet);}
  const text='@layer '+layer+'{'+(css?css+'{display:none!important}':'')+'}';if(sheet.textContent!==text)sheet.textContent=text;sheet.disabled=false;active=id;
  // Native modal parking only releases another page's top-layer focus lock.
  // Restoring that same dialog preserves its existing user state on return.
  for(const[dialog,state]of parked){if(!dialog.isConnected){parked.delete(dialog);continue;}if(state.owner!==id&&!target.contains(dialog))continue;parked.delete(dialog);if(!dialog.open){if(state.modal)dialog.showModal();else dialog.show();}}
  return visible(target);
 };
 const reset=()=>{sheet?.remove();sheet=undefined;active='';externalOwners.clear();for(const[dialog,state]of parked)if(dialog.isConnected&&!dialog.open){if(state.modal)dialog.showModal();else dialog.show();}parked.clear();};
 return {focus:(id:string,_options?:{revealHidden?:boolean})=>apply(id),release:()=>{if(sheet)sheet.disabled=true;},reset,authoredMutations:(records:MutationRecord[])=>records,
 followNative(){const previous=active;if(sheet)sheet.disabled=true;const shown=roots().filter(visible);if(sheet)sheet.disabled=false;const next=shown.length===1?shown[0].id:'';return next&&next!==previous&&apply(next)?next:'';},
 reachable(id:string){if(authoredTargetReachable(doc,id))return true;const target=doc.getElementById(id);if(!target)return false;const family=new Set([id]),candidates=new Set<Element>();let changed=true;while(changed){changed=false;for(const n of Array.from(doc.querySelectorAll('[data-parent-screen],[data-pm-owner],[data-pm-library-owner]'))){if(candidates.has(n)||roots().includes(n as HTMLElement))continue;if(owners(n).some(owner=>family.has(owner))){candidates.add(n);if(n.id)family.add(n.id);changed=true;}}}for(const[n,owner]of externalOwners)if(owner===id&&n.isConnected)candidates.add(n);return Array.from(candidates).some(n=>visible(n));},
 observe(records:MutationRecord[],options:{fromInteraction?:boolean}={}){if(!active)return;const target=doc.getElementById(active);if(!target)return;const all=roots();if(options.fromInteraction)for(const record of records){const nodes=record.type==='childList'?Array.from(record.addedNodes):record.type==='attributes'?[record.target]:[];for(const n of nodes){if(!(n instanceof Element)||n===doc.body||n===doc.documentElement||all.some(root=>root===n||root.contains(n)||n.contains(root)))continue;if(visible(n))externalOwners.set(n,active);}}if(records.some(r=>r.target!==sheet&&r.target!==doc.body&&r.target!==doc.documentElement&&!target.contains(r.target)))apply(active);},get active(){return active;}};
}

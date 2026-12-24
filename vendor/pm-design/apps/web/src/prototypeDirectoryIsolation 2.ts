import {prototypeHandlerReferences} from '../../shared/prototypePageRules';
import {recoverAuthoredPageState} from './prototypeAuthorPageState';
import {authoredTargetReachable} from './prototypeAuthorRuntime';
/** Preview-only isolation for saved directory roots. IDs come from
 * the saved binding, never from a naming convention. No source, layout rule or handler is rewritten. */
export function createPrototypeDirectoryIsolation(doc:Document,getIds:()=>string[],getAuthorClasses:()=>Record<string,string>=()=>({})){
 // Important declarations reverse cascade-layer order. Put this private layer
 // before author layers so inactive scopes stay hidden even when their original
 // selectors use !important. Active scopes receive no hiding declarations.
 const boundaryLayer='pm-directory-boundary';
 let sheet:HTMLStyleElement|undefined;
 let active='';
 const layouts=new Map<Element,string>();
 const recovered=new Map<HTMLElement,{name:string;before:string|null;after:string|null}>();
 let mirror:HTMLStyleElement|undefined;let mirrored='';
 const readLayout=(target:HTMLElement)=>{
  // Ask the browser cascade which authored stylesheet display applies. Mirror
  // only this declaration into a private custom property; original rules stay
  // intact. This handles old cross-page handlers that leave inline display:none.
  const copy=(rules:CSSRuleList):string=>Array.from(rules).map(rule=>{
   if(rule instanceof CSSStyleRule){const value=rule.style.getPropertyValue('display');return value?':is('+rule.selectorText+'):where(#'+CSS.escape(target.id)+'){--pm-directory-authored-display:'+value+(rule.style.getPropertyPriority('display')?'!important':'')+'}':'';}
   if('cssRules' in rule){const nested=copy((rule as CSSGroupingRule).cssRules);return nested?rule.cssText.slice(0,rule.cssText.indexOf('{')+1)+nested+'}':'';}return '';
  }).join('');
  const reset=':where('+getIds().map(id=>'#'+CSS.escape(id)).join(',')+'){--pm-directory-authored-display:initial}';
  const text=reset+Array.from(doc.styleSheets).filter(ss=>!ss.disabled&&ss.ownerNode!==sheet&&ss.ownerNode!==mirror).map(ss=>{try{const rules=copy(ss.cssRules);return ss.media.mediaText?'@media '+ss.media.mediaText+'{'+rules+'}':rules;}catch{return '';}}).join('');
  if(!mirror){mirror=doc.createElement('style');mirror.setAttribute('data-pm-directory-layout','1');doc.head.append(mirror);}
  if(text!==mirrored){mirror.textContent=text;mirrored=text;}
  const value=doc.defaultView!.getComputedStyle(target).getPropertyValue('--pm-directory-authored-display').trim();
  return value&&value!=='none'?value:layouts.get(target)||'';
 };
 const inferredRoots=new Set<HTMLElement>();
 const externalOwners=new Map<Element,string>();
 const parkedDialogs=new Map<HTMLDialogElement,{owner:string;modal:boolean}>();
 // DOM containment is authoritative. Old/copied ownership hints may only
 // classify nodes outside the active page, never its interior or ancestors.
 const outside=(target:Element,node:Element)=>node!==target&&node!==doc.body&&node!==doc.documentElement&&!target.contains(node)&&!node.contains(target);
 const selector=(node:Element):string=>{if(node.id&&doc.querySelectorAll('#'+CSS.escape(node.id)).length===1)return '#'+CSS.escape(node.id);const parts:string[]=[];for(let el:Element|null=node;el&&el!==doc.documentElement;el=el.parentElement){const parent=el.parentElement;if(!parent)break;parts.unshift(':nth-child('+(Array.from(parent.children).indexOf(el)+1)+')');}return 'html>'+parts.join('>');};
 const roots=()=>{
  const bound=getIds().map(id=>doc.getElementById(id)).filter((node):node is HTMLElement=>Boolean(node));
  const family=new Set(bound);
  // Full-page siblings can belong to one directory entry (list -> detail).
  // Follow explicit ownership and the author's shared page class, rather than
  // treating every owned dialog/tab as an independent page.
  let expanded=true;while(expanded){expanded=false;for(const node of Array.from(doc.querySelectorAll<HTMLElement>('[id][data-parent-screen]'))){
   const parent=doc.getElementById(node.getAttribute('data-parent-screen')||'');
   if(!parent||!family.has(parent)||family.has(node)||parent.contains(node)||node.contains(parent)||node.matches('dialog,[role="dialog"],[aria-modal="true"]'))continue;
   if(node.tagName===parent.tagName&&Array.from(parent.classList).some(token=>node.classList.contains(token))){family.add(node);expanded=true;}
  }}
  return [...new Set([...family,...inferredRoots].filter(node=>node.isConnected))];
 };
 // Remember original inline/CSS layouts before a legacy cross-page action
 // can overwrite them. This cache contains browser values, not layout defaults.
 for(const node of roots()){const style=doc.defaultView!.getComputedStyle(node);if(node.getClientRects().length&&style.display!=='none')layouts.set(node,style.display);}
 const apply=(id:string,options:{revealHidden?:boolean}={})=>{
  const target=doc.getElementById(id);if(!target)return false;
  let all=roots();if(!all.includes(target))return false;
  for(const [node,state] of recovered)if(node!==target){if(node.getAttribute(state.name)===state.after){if(state.before===null)node.removeAttribute(state.name);else node.setAttribute(state.name,state.before);}recovered.delete(node);}
  // Drop our previous boundary while inspecting the author's own state.
  if(sheet)sheet.disabled=true;
  // `hidden` is a standard runtime visibility state, not a business naming
  // convention. Only an explicitly bound directory request may reveal it.
  const hiddenValue=target.getAttribute('hidden');
  const revealed=options.revealHidden&&hiddenValue!==null;
  if(revealed)target.removeAttribute('hidden');
  let style=doc.defaultView!.getComputedStyle(target);
  // A bound directory request may restore the author's saved root state even
  // when a different page's global startup handler removed it. Add only saved
  // tokens; preserve unrelated runtime classes and do not execute business UI.
  const authorClasses=getAuthorClasses()[id];
  if(options.revealHidden&&authorClasses&&(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse')){
   const before=target.getAttribute('class');
   for(const token of authorClasses.split(/\s+/).filter(Boolean))target.classList.add(token);
   style=doc.defaultView!.getComputedStyle(target);
   if(target.getClientRects().length&&style.display!=='none'&&!['hidden','collapse'].includes(style.visibility)){
    recovered.set(target,{name:'class',before,after:target.getAttribute('class')});
   }else{if(before===null)target.removeAttribute('class');else target.setAttribute('class',before);style=doc.defaultView!.getComputedStyle(target);}
  }
  if(options.revealHidden&&(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse')){
   const state=recoverAuthoredPageState(doc,target);
   if(state){
    const before=target.getAttribute(state.name);
    if(state.value===null)target.removeAttribute(state.name);else target.setAttribute(state.name,state.value);
    style=doc.defaultView!.getComputedStyle(target);
    if(target.getClientRects().length&&style.display!=='none'&&!['hidden','collapse'].includes(style.visibility)){
     recovered.set(target,{name:state.name,before,after:state.value});
     for(const selector of state.familySelectors)try{for(const node of Array.from(doc.querySelectorAll<HTMLElement>(selector)))if(node!==doc.body&&node!==doc.documentElement&&node!==target&&!node.contains(target)&&!target.contains(node))inferredRoots.add(node);}catch{}
     all=roots();
    }else{
     if(before===null)target.removeAttribute(state.name);else target.setAttribute(state.name,before);
     style=doc.defaultView!.getComputedStyle(target);
    }
   }
  }
  let shown=Boolean(target.getClientRects().length)&&style.visibility!=='hidden'&&style.display!=='none';
  if(shown)layouts.set(target,style.display);
  // Pin the saved directory root's authored display until native navigation
  // takes over. A delayed untrusted startup script cannot blank the selection.
  const restore=options.revealHidden?(readLayout(target)||(shown?style.display:'')):!shown&&sheet?readLayout(target):'';if(restore)shown=true;
  if(!shown&&revealed)target.setAttribute('hidden',hiddenValue!);
  if(sheet)sheet.disabled=false;
  if(!shown)return false;
  const hidden=all.filter(node=>outside(target,node));
  // Hide only explicit directory roots. Descendant content, native dialogs,
  // portal layers, CSS rules and author event handlers are left untouched.
  // Follow explicit ownership edges, including sibling detail/portal nodes.
  // A directory root remains independent even if an old parent hint is stale.
  const owners=new Set(hidden.map(node=>node.id));
  const dependent=Array.from(doc.querySelectorAll('[data-parent-screen],[data-pm-owner],[data-pm-library-owner]'));
  const openedHere=(node:Element)=>Array.from(externalOwners).some(([surface,owner])=>owner===id&&(surface===node||surface.contains(node)));
  let expanded=true;while(expanded){expanded=false;for(const node of dependent){if(all.includes(node as HTMLElement)||!outside(target,node)||openedHere(node))continue;if(owners.has(node.getAttribute('data-parent-screen')||'')||owners.has(node.getAttribute('data-pm-owner')||'')||owners.has(node.getAttribute('data-pm-library-owner')||'')){if(!hidden.includes(node as HTMLElement)){hidden.push(node as HTMLElement);if(node.id)owners.add(node.id);expanded=true;}}}}
  // A startup handler may open an unlabelled backdrop before our observer is
  // installed. Its explicit close/target reference establishes ownership too.
  const hiddenIds=new Set(hidden.map(node=>node.id).filter(Boolean));
  for(const node of Array.from(doc.querySelectorAll<HTMLElement>('[onclick],[data-close],[aria-controls],[data-pm-target]'))){
   if(!outside(target,node)||all.some(root=>root===node||root.contains(node)||node.contains(root)))continue;
   const style=doc.defaultView!.getComputedStyle(node);
   if(!['fixed','absolute'].includes(style.position))continue;
   const refs=[...prototypeHandlerReferences(node.getAttribute('onclick')||''),node.getAttribute('data-close')||'',node.getAttribute('data-pm-target')||'',...(node.getAttribute('aria-controls')||'').split(/\s+/)];
   if(refs.some(ref=>hiddenIds.has(ref))&&!hidden.includes(node))hidden.push(node);
  }
  for(const [node,owner] of externalOwners){if(node.isConnected&&owner!==id&&outside(target,node)&&!hidden.includes(node as HTMLElement))hidden.push(node as HTMLElement);}
  // CSS hiding alone cannot release a native dialog's top-layer modality.
  // Park only dialogs owned by inactive roots; preserve their DOM/form state.
  for(const dialog of Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog[open]'))){
   if(!outside(target,dialog)||!hidden.some(node=>node===dialog||node.contains(dialog)))continue;
   const declared=dialog.closest('[data-parent-screen],[data-pm-owner],[data-pm-library-owner]');
   const owner=all.find(root=>root.contains(dialog))?.id||declared?.getAttribute('data-parent-screen')||declared?.getAttribute('data-pm-owner')||declared?.getAttribute('data-pm-library-owner')||externalOwners.get(dialog);
   if(owner&&owner!==id){parkedDialogs.set(dialog,{owner,modal:dialog.matches(':modal')});dialog.close();}
  }
  // Recheck the boundary after following ownership chains. Structural
  // selectors handle cloned duplicate IDs; an explicit subtree exclusion is
  // a final guard if author DOM changes before the next observer delivery.
  const protectedSelector=selector(target);
  const css=hidden.filter(node=>outside(target,node)).map(node=>selector(node)+':not(:is('+protectedSelector+','+protectedSelector+' *))').join(',');
  const rules=(css?css+'{display:none!important}':'')+(restore?'#'+CSS.escape(id)+'{display:'+restore+'!important}':'');
  const text='@layer '+boundaryLayer+'{'+rules+'}';
  if(!sheet){sheet=doc.createElement('style');sheet.setAttribute('data-pm-directory-isolation','1');doc.head.prepend(sheet);}
  if(sheet.textContent!==text)sheet.textContent=text;
  active=id;
  for(const [dialog,state] of parkedDialogs){
   if(!dialog.isConnected){parkedDialogs.delete(dialog);continue;}
   if(state.owner!==id&&!target.contains(dialog))continue;
   parkedDialogs.delete(dialog);if(!dialog.open){if(state.modal)dialog.showModal();else dialog.show();}
  }
  return true;
 };
 return {focus:apply,followNative(){
  if(!sheet)return '';
  sheet.disabled=true;
  const shown=roots().filter(node=>{const style=doc.defaultView!.getComputedStyle(node);return node.getClientRects().length&&style.visibility!=='hidden'&&style.display!=='none';});
  sheet.disabled=false;
  // Observe the actual state produced by original form/delegated handlers.
  // A single native page is authoritative; ambiguous multi-page state is not.
  if(shown.length!==1||shown[0].id===active)return '';
  return apply(shown[0].id)?shown[0].id:'';
 },reachable(id:string){
  if(authoredTargetReachable(doc,id))return true;if(active!==id)return false;
  const family=new Set([id]);const candidates=new Set<Element>();const all=roots();let expanded=true;
  while(expanded){expanded=false;for(const node of Array.from(doc.querySelectorAll('[data-parent-screen],[data-pm-owner],[data-pm-library-owner]'))){if(all.includes(node as HTMLElement)||candidates.has(node))continue;if(family.has(node.getAttribute('data-parent-screen')||'')||family.has(node.getAttribute('data-pm-owner')||'')||family.has(node.getAttribute('data-pm-library-owner')||'')){candidates.add(node);if(node.id)family.add(node.id);expanded=true;}}}
  for(const [node,owner] of externalOwners)if(owner===id&&node.isConnected)candidates.add(node);
  return Array.from(candidates).some(node=>{const r=node.getBoundingClientRect();if(!r.width||!r.height)return false;const top=doc.elementFromPoint(Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)));return Boolean(top&&(top===node||node.contains(top)));});
 },observe(records:MutationRecord[],options:{fromInteraction?:boolean}={}){
  if(!active)return;const target=doc.getElementById(active);if(!target)return;const all=roots();
  // Attribute changes made by native actions reveal ownership of unlabelled
  // sibling layers (for example a backdrop). Track provenance, not CSS names.
  if(options.fromInteraction)for(const record of records){const candidates=record.type==='childList'?Array.from(record.addedNodes):record.type==='attributes'?[record.target]:[];for(const node of candidates){if(!(node instanceof Element)||node===doc.body||node===doc.documentElement||all.some(root=>root===node||root.contains(node)||node.contains(root)))continue;if(node.getClientRects().length)externalOwners.set(node,active);}}
  // An unlabelled portal may move when the author inserts sibling content.
  // Refresh its structural selector without adding IDs/attributes to that node.
  if(records.some(record=>record.type==='childList'&&record.target!==sheet&&record.target!==mirror&&!target.contains(record.target)))apply(active);
 },get active(){return active;}};
}

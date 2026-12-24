import {parse} from 'parse5';
import {prototypeHandlerReferences} from '../../shared/prototypePageRules';
/** Remove only presentation styles explicitly owned by an older PM preview.
 * Authored elements, attributes, CSS, handlers and script dependencies remain exact. */
export function prepareAuthorPrototypeHtml(source:string,_screenId?:string):string {
 const edits:Array<{start:number;end:number}>=[];
 const visit=(node:any)=>{
  if(node.tagName==='style'&&node.attrs?.some((a:any)=>a.name==='data-pm-directory-isolation'||a.name==='data-pm-directory-layout'||a.name==='data-pm-dialog-center'||/^data-pm-sanitize-overlays-v\d+$/.test(a.name))&&node.sourceCodeLocation)edits.push({start:node.sourceCodeLocation.startOffset,end:node.sourceCodeLocation.endOffset});
  if(!['script','style','template','textarea'].includes(node.tagName))for(const child of node.childNodes||[])visit(child);
 };
 visit(parse(source,{sourceCodeLocationInfo:true}));
 for(const edit of edits.sort((a,b)=>b.start-a.start))source=source.slice(0,edit.start)+source.slice(edit.end);
 return source;
}
/** Capture author root classes before business startup scripts can change them.
 * Out-of-band preview metadata; never stamp or rewrite business source. */
export function readAuthorDirectoryClasses(source:string,ids:string[]):Record<string,string>{
 const wanted=new Set(ids);const result:Record<string,string>={};
 const walk=(node:any)=>{const id=node.attrs?.find((a:any)=>a.name==='id')?.value;
  if(id&&wanted.has(id))result[id]=node.attrs?.find((a:any)=>a.name==='class')?.value||'';
  if(!['script','style','template','textarea'].includes(node.tagName))for(const child of node.childNodes||[])walk(child);
 };walk(parse(source));return result;
}
/** Read the browser's actual viewport/hit-test result; never repair visibility. */
export function authoredTargetReachable(doc:Document,id:string):boolean {
 const node=doc.getElementById(id),win=doc.defaultView;if(!node||!win||!node.getClientRects().length)return false;
 const style=win.getComputedStyle(node);if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse')return false;
 const rect=node.getBoundingClientRect(),left=Math.max(0,rect.left),right=Math.min(win.innerWidth,rect.right),top=Math.max(0,rect.top),bottom=Math.min(win.innerHeight,rect.bottom);
 if(right<=left||bottom<=top)return false;
 return [[.5,.5],[.1,.1],[.9,.9]].some(([x,y])=>{const hit=doc.elementFromPoint(left+(right-left)*x,top+(bottom-top)*y);return Boolean(hit&&(node===hit||node.contains(hit)));});
}
/** Resolve only an authored single-argument handler's explicit alias table.
 * Do not invoke a guessed renderer or infer targets from menu labels. */
export function authorControlTargetsPage(el:HTMLElement,win:Window,id:string):boolean {
 const targets=[el.getAttribute('data-pm-target'),...(el.getAttribute('aria-controls')||'').split(/\s+/),el.getAttribute('href')?.startsWith('#')?el.getAttribute('href')!.slice(1):''].filter(Boolean);
 if(targets.length)return targets.includes(id);
 const call=/^\s*([A-Za-z_$][\w$]*)\(\s*(['"])([^'"\\]+)\2\s*\)\s*;?\s*$/.exec(el.getAttribute('onclick')||'');
 const matchByName=()=>{
  // Desktop and mobile pages may share a heading. A real target ID in the
  // handler is stronger evidence than the menu's display name.
  if(call&&call[3]!==id&&el.ownerDocument?.getElementById(call[3]))return false;
  return authorMenuMatchesPage(el,id);
 };
 if(!call)return matchByName();
 const handler=(win as unknown as Record<string,unknown>)[call[1]];
 if(typeof handler!=='function')return matchByName();
 const source=Function.prototype.toString.call(handler);
 const parameter=/^function(?:\s+[\w$]+)?\s*\(\s*([\w$]+)\s*\)/.exec(source)?.[1];
 if(!parameter)return matchByName();
 for(const match of source.matchAll(/([A-Za-z_$][\w$]*)\[\s*([A-Za-z_$][\w$]*)\s*\]/g)){
  if(match[2]!==parameter)continue;
  const descriptor=Object.getOwnPropertyDescriptor(win,match[1]);
  const table=descriptor?.value;
  if(!table||typeof table!=='object')continue;
  const mapped=Object.getOwnPropertyDescriptor(table,call[3]);
  if(typeof mapped?.value==='string'&&el.ownerDocument?.getElementById(mapped.value))return mapped.value===id;
  if(mapped?.value===id)return true;
 }
 return matchByName();
}
/** Exact authored page/menu names also cover delegated listeners and framework state.
 * Only navigation entries qualify; ordinary business buttons are never probed. */
function authorMenuMatchesPage(el:HTMLElement,id:string):boolean {
 const target=el.ownerDocument?.getElementById(id);if(!target)return false;
 const navigation=el.closest('nav,[role="navigation"],[role="tablist"],[role="menu"],[role="menubar"],.sidebar,.side-nav,.tabs')||el.matches('[role="tab"],[role="menuitem"]');
 if(!navigation||el.getAttribute('type')==='submit')return false;
 const normalize=(value:string)=>value.replace(/\s+/g,' ').trim();
 const names=[target.getAttribute('data-scope'),target.getAttribute('data-title'),target.getAttribute('aria-label'),target.querySelector('h1,h2,[role="heading"]')?.textContent].filter((value):value is string=>Boolean(value)).map(normalize);
 const label=normalize(el.getAttribute('aria-label')||el.textContent||'');
 return Boolean(label&&names.includes(label));
}
export function findAuthorNavigationControl(doc:Document,win:Window,id:string,allowHidden=true){
 const visible=(node:Element)=>{if(!node.getClientRects?.().length)return false;const style=win.getComputedStyle?.(node);return !style||style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse';};
  const controls=Array.from(doc.querySelectorAll<HTMLElement>('button,a,[role="button"],[role="tab"],[role="menuitem"],nav li,[role="navigation"] li,[onclick],[data-pm-target],[aria-controls]'));
  const explicit=(el:HTMLElement)=>authorControlTargetsPage(el,win,id);
  const enabled=(el:HTMLElement)=>!el.hasAttribute('disabled')&&el.getAttribute('aria-disabled')!=='true';
 // A handler can mention another page only to hide it. Prefer explicit
 // navigation targets over incidental references inside another control.
 return controls.find(el=>enabled(el)&&visible(el)&&explicit(el))||
   // A directory request may use an explicit page-navigation entry in another
   // hidden authored page. Dialog entry still needs its visible record context.
   (allowHidden?controls.find(el=>enabled(el)&&explicit(el)&&el.getAttribute('type')!=='submit'):undefined)||
   controls.find(el=>enabled(el)&&visible(el)&&prototypeHandlerReferences(el.getAttribute('onclick')||'').includes(id));
}
export type AuthorNavigationResult={id:string;status:'active'|'requested'|'unavailable'|'missing'};
/** Navigate via the authored control itself. No named renderer calls, layout
 * repairs, guessed state classes, synthesized masks or visibility overrides. */
export function navigateAuthorPrototype(doc:Document,win:Window,screenId?:string,overlayId?:string):AuthorNavigationResult[] {
 const visible=(node:Element)=>{
  if(!node.getClientRects?.().length)return false;
  const style=win.getComputedStyle?.(node);
  return !style||style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse';
 };
 return [screenId,overlayId].filter((id):id is string=>Boolean(id)).map(id=>{
  const target=doc.getElementById(id);if(!target)return {id,status:'missing'};
  if(visible(target))return {id,status:'active'};
  const trigger=findAuthorNavigationControl(doc,win,id,id===screenId);
  if(!trigger)return {id,status:'unavailable'};
  trigger.click();return {id,status:'requested'};
 });
}

/** Reveal authored navigation entries without moving the page or outer workspace. */
export function revealAuthorNavigationControl(doc:Document,win:Window,id:string):boolean {
 const regions='nav,aside,[role="navigation"],[role="menu"],[role="menubar"],[role="tablist"],.sidebar,.side-nav,.tabs,.el-menu,.ant-menu';
 const controls=Array.from(doc.querySelectorAll<HTMLElement>('button,a,[role="button"],[role="tab"],[role="menuitem"],[onclick],[data-pm-target],[aria-controls]'));
 const matches=controls.filter(el=>{
  if(!el.closest(regions)||!el.getClientRects().length)return false;
  const style=win.getComputedStyle(el);
  if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse')return false;
  if(authorControlTargetsPage(el,win,id))return true;
  const refs=prototypeHandlerReferences(el.getAttribute('onclick')||'');
  return refs.length===1&&refs[0]===id;
 });
 const entries=matches.filter(el=>!matches.some(other=>other!==el&&el.contains(other)));
 for(const entry of entries){
  let boundary=entry.closest(regions)!;
  for(let parent=boundary.parentElement;parent&&parent!==doc.body&&parent!==doc.documentElement;parent=parent.parentElement){
   if(parent.matches('main,[role="main"],.screen,[data-pm-surface-kind="screen"]'))break;
   if(parent.matches(regions))boundary=parent;
  }
  for(let parent=entry.parentElement;parent;parent=parent.parentElement){
   const style=win.getComputedStyle(parent),rect=parent.getBoundingClientRect();
   const item=entry.getBoundingClientRect();
   if(/^(auto|scroll|overlay)$/.test(style.overflowY)&&parent.scrollHeight>parent.clientHeight){
    const top=Math.max(0,rect.top+parent.clientTop),bottom=Math.min(win.innerHeight,rect.top+parent.clientTop+parent.clientHeight);
    if(bottom>top){const delta=item.top<top?item.top-top:item.bottom>bottom?item.bottom-bottom:0;if(delta)parent.scrollTop+=delta;}
   }
   if(/^(auto|scroll|overlay)$/.test(style.overflowX)&&parent.scrollWidth>parent.clientWidth){
    const left=Math.max(0,rect.left+parent.clientLeft),right=Math.min(win.innerWidth,rect.left+parent.clientLeft+parent.clientWidth);
    if(right>left){const delta=item.left<left?item.left-left:item.right>right?item.right-right:0;if(delta)parent.scrollLeft+=delta;}
   }
   if(parent===boundary)break;
  }
 }
 return entries.length>0;
}

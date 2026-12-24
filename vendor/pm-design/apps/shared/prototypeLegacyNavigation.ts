import {needsLegacyPrototypeNavigation} from './prototypeNavigationContract';
import {parse} from 'parse5';

type Root = {id:string; attrs:Record<string,string>; parent:string|null};
const MARKER='data-pm-authored-navigation-compat';
/** Old documents own their layout. This bridge only suppresses inactive, exact
 * page roots and reuses their existing activation classes. v2 never enters it. */
export function repairLegacyPrototypeNavigation(source:string,boundIds:string[],_options:{repairVisibilityState?:boolean;initialScreenId?:string}={}) {
 if(!needsLegacyPrototypeNavigation(source)) return {html:source,changed:false,reason:'new-navigation-contract'};
 const clean=source.replace(/<script\b[^>]*data-pm-authored-navigation-compat="[12]"[^>]*>[\s\S]*?<\/script>\n?/g,'').replace(/<style\b[^>]*data-pm-legacy-navigation="2"[^>]*>[\s\S]*?<\/style>\n?/g,'');
 if(!clean.trim()||/\.pmPrototypeNavigation\s*=/.test(clean)) return {html:source,changed:false,reason:'existing-or-empty'};
 const wanted=new Set(boundIds.filter(Boolean)),nodes:Root[]=[],css:string[]=[];
 const walk=(n:any,parent:string|null)=>{
  const attrs=Object.fromEntries((n.attrs||[]).map((a:any)=>[a.name,a.value])) as Record<string,string>;
  const classes=(attrs.class||'').split(/\s+/);
  const root=Boolean(attrs.id&&!['script','style','dialog'].includes(n.tagName)&&attrs.role!=='dialog'&&attrs['aria-modal']!=='true'&&!classes.some(c=>['modal','drawer','overlay'].includes(c))&&(wanted.has(attrs.id)||classes.includes('screen')||attrs['data-pm-preview-page']));
  if(root)nodes.push({id:attrs.id,attrs,parent});
  if(n.tagName==='style')css.push((n.childNodes||[]).map((x:any)=>x.value||'').join(''));
  if(!['script','style','template','textarea'].includes(n.tagName))for(const child of n.childNodes||[])walk(child,root?attrs.id:parent);
 };walk(parse(clean),null);
 const roots=nodes.filter(n=>!n.parent),targets=roots.filter(n=>wanted.has(n.id)&&n.attrs['data-pm-page-role']!=='internal');
 if(!targets.length)return {html:source,changed:false,reason:'single-or-independent'};
 const styles=css.join('\n'),escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const flags:Record<string,string[]>={};
 for(const node of roots){
  const classes=(node.attrs.class||'').split(/\s+/).filter(Boolean),bases=['#'+escape(node.id),...classes.map(c=>'\\.'+escape(c))];
  const found=['active','is-active-screen','is-active','current','show'].filter(flag=>bases.some(base=>new RegExp(base+'(?:\\.'+flag+'(?:[\\s,.#:{]|$)|:not\\(\\.'+flag+'\\))').test(styles)));
  flags[node.id]=found.length?found:classes.includes('screen')||classes.includes('active')?['active']:[];
 }
 if(roots.length===1&&!flags[roots[0].id].length)return {html:source,changed:false,reason:'single-or-independent'};
 const ids=roots.map(n=>n.id),allowed=targets.map(n=>n.id),json=(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c');
 const cssId=(id:string)=>Array.from(id).map((ch,i)=>/[a-zA-Z_-]/.test(ch)||ch.charCodeAt(0)>=128||i>0&&/[0-9]/.test(ch)?ch:'\\'+ch.codePointAt(0)!.toString(16)+' ').join('');
 // No display:flex/grid, dimensions, typography or control styles are supplied.
 // Removing this marker restores the exact authored cascade of the active page.
 const guard='<style data-pm-legacy-navigation="2">'+ids.map(id=>'#'+cssId(id)+'[data-pm-legacy-inactive="true"]').join(',')+'{display:none!important}</style>\n';
 const script=`<script ${MARKER}="2">(()=>{
 if(window.pmPrototypeNavigation)return;
 const ids=${json(ids)},allowed=${json(allowed)},flags=${json(flags)},marker='data-pm-legacy-inactive';
 let current='',observer;const suppressed=new Map();
 const get=id=>document.getElementById(id);
 const mark=(node,off)=>{
  node.hidden=off;
  if(off){
   if(node.getAttribute(marker)!=='true')node.setAttribute(marker,'true');
   // Some old PM snapshots contain inline display:block!important. Suppress
   // only inactive roots, preserving their exact authored value for return.
   if(getComputedStyle(node).display!=='none'){
    if(!suppressed.has(node.id))suppressed.set(node.id,{value:node.style.getPropertyValue('display'),priority:node.style.getPropertyPriority('display')});
    node.style.setProperty('display','none','important');
   }
  }else{
   node.removeAttribute(marker);const saved=suppressed.get(node.id);
   if(saved){if(node.style.getPropertyValue('display')==='none'&&node.style.getPropertyPriority('display')==='important'){if(saved.value)node.style.setProperty('display',saved.value,saved.priority);else node.style.removeProperty('display');}suppressed.delete(node.id);}
  }
 };
 const classActive=(node,id)=>flags[id].some(flag=>node.classList.contains(flag));
 function observe(){if(observer)for(const id of ids){const node=get(id);if(node)observer.observe(node,{attributes:true,attributeOldValue:true,attributeFilter:['class','style','hidden']});}}
 function select(id){
  const target=get(id);if(!target)return false;
  observer?.disconnect();const previous=current,savedSuppressed=new Map(suppressed);
  const saved=ids.map(key=>{const node=get(key);return node?{node,attrs:['class','style','hidden',marker].map(name=>[name,node.getAttribute(name)])}:null;}).filter(Boolean);
  current=id;
  for(const key of ids){const node=get(key);if(!node)continue;for(const flag of flags[key])node.classList.toggle(flag,key===id);mark(node,key!==id);}
  target.hidden=false;
  const visible=target.getClientRects().length>0&&getComputedStyle(target).visibility!=='hidden';
  if(!visible){for(const item of saved)for(const [name,value]of item.attrs){if(value===null)item.node.removeAttribute(name);else item.node.setAttribute(name,value);}suppressed.clear();for(const [key,value]of savedSuppressed)suppressed.set(key,value);current=previous;}
  observe();return visible;
 }
 window.pmPrototypeNavigation={legacyVersion:2,navigate(id){return allowed.includes(id)&&select(id);}};
 // Full-page detail/form roots stay mounted; their own handlers can activate
 // them and return to the parent. Dialogs and nested components are untouched.
 function watch(records){
  observer.disconnect();
  let next='';
  for(const record of records){const node=record.target,id=node.id;if(!ids.includes(id))continue;
   if(record.attributeName==='class'){
    const old=(record.oldValue||'').split(/\\s+/),was=flags[id].some(flag=>old.includes(flag));
    if(classActive(node,id)&&!was)next=id;
    else if(was&&!classActive(node,id))mark(node,true);
   }else if(record.attributeName==='style'){
    const before=(record.oldValue||'').match(/(?:^|;)\\s*display\\s*:\\s*([^;]+)/i)?.[1]?.trim()||'';
    const after=node.style.getPropertyValue('display');
    if(before!==after&&after&&after!=='none')next=id;
    else if(after==='none')mark(node,true);
   }else if(record.attributeName==='hidden'&&record.oldValue!==null&&!node.hidden)next=id;
  }
  if(next&&next!==current)select(next);
  observe();
 }
 function init(){
  select(allowed.includes(${json(_options.initialScreenId||'')})?${json(_options.initialScreenId||'')}:allowed.find(id=>get(id))||'');
  observer=new MutationObserver(watch);
  observe();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();</script>`;
 const inserted=guard+script+'\n';
 let initial=clean;
 const selected=_options.initialScreenId;
 if(selected&&allowed.includes(selected)){
  const wantedRoots=new Set(ids);
  const edits:Array<{start:number;end:number;text:string}>=[];
  const visit=(node:any)=>{
   const id=node.attrs?.find((a:any)=>a.name==='id')?.value,loc=node.sourceCodeLocation?.startTag;
   if(id&&wantedRoots.has(id)&&loc){const tag=clean.slice(loc.startOffset,loc.endOffset);
   const off=id!==selected;let next=tag.replace(/\s+hidden(?:=(?:["'][^"']*["']|[^\s>]+))?/gi,'').replace(/\s+data-pm-legacy-inactive=["'][^"']*["']/gi,'');
   next=next.replace(/\bclass=(["'])(.*?)\1/i,(_match:string,q:string,classes:string)=>{const values=classes.split(/\s+/).filter(Boolean).filter(c=>!flags[id].includes(c));if(!off)values.push(...flags[id]);return 'class='+q+[...new Set(values)].join(' ')+q;});
   edits.push({start:loc.startOffset,end:loc.endOffset,text:off?next.replace(/>$/,' hidden data-pm-legacy-inactive="true">'):next});
   }
   if(!['script','style','template','textarea'].includes(node.tagName))for(const child of node.childNodes||[])visit(child);
  };visit(parse(clean,{sourceCodeLocationInfo:true}));
  for(const edit of edits.sort((a,b)=>b.start-a.start))initial=initial.slice(0,edit.start)+edit.text+initial.slice(edit.end);
 }
 const html=/<\/body\s*>/i.test(initial)?initial.replace(/<\/body\s*>/i,inserted+'</body>'):initial+inserted;
 return {html,changed:html!==source,reason:'legacy-page-navigation'};
}

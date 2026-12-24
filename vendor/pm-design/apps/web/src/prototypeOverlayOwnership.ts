import {parse} from 'parse5';
const escapeRe=(value:string)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const attr=(node:any,name:string):string=>node.attrs?.find((a:any)=>a.name===name)?.value||'';
const classes=(node:any):string[]=>attr(node,'class').split(/\s+/).filter(Boolean);
function parsed(html:string){const nodes:any[]=[];const visit=(node:any)=>{if(node.tagName)nodes.push(node);for(const child of node.childNodes||[])visit(child);};visit(parse(html,{sourceCodeLocationInfo:true}));return nodes;}
/** Pair by explicit DOM relationships or conventional IDs, never handler names. */
export function pairedPrototypeBackdrops(panel:any,nodes:any[]):any[]{
 const id=attr(panel,'id');if(!id)return [];
 const ids=new Set([id+'Overlay',id.replace(/(?:Modal|Drawer)$/,'')+'Overlay',id+'-overlay',id+'-mask',id+'Backdrop',id+'-backdrop']);
 return nodes.filter(node=>node!==panel&&classes(node).some(c=>/(?:^|[-_])(?:mask|overlay|backdrop)(?:$|[-_])/.test(c))&&
  (ids.has(attr(node,'id'))||['data-close','data-pm-target','aria-controls'].some(key=>attr(node,key)===id)));
}
/** Match only root selectors; descendant/header rules do not describe the panel. */
function rootRules(html:string,node:any):string {
 const css=[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join('\n');
 return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([,selectors])=>selectors.split(',').some(raw=>{
  const selector=raw.replace(/\/\*[\s\S]*?\*\//g,'').trim();
  if(!/^(?:#[\w-]+)?(?:\.[\w-]+)*$/.test(selector)||!selector)return false;
  const id=selector.match(/^#([\w-]+)/)?.[1];if(id&&id!==attr(node,'id'))return false;
  return [...selector.matchAll(/\.([\w-]+)/g)].every(m=>classes(node).includes(m[1]));
 })).map(m=>m[2]).join(';')+';'+attr(node,'style');
}
function authoredPanel(html:string,node:any,nodes:any[]):boolean {
 const id=attr(node,'id');if(!id)return false;
 const masks=pairedPrototypeBackdrops(node,nodes).filter(n=>n.parentNode===node.parentNode||node.parentNode===n);
 if(masks.length!==1)return false;
 const rules=rootRules(html,node);
 // A separately positioned, bounded card owns its header/body/footer layout.
 return /position\s*:\s*(?:fixed|absolute)\b/i.test(rules)&&/width\s*:\s*(?:\d+(?:px|rem)|(?:min|max|clamp)\()/i.test(rules);
}
export function authoredOverlayPanelIds(html:string):Set<string>{
 const nodes=parsed(html);return new Set(nodes.filter(n=>classes(n).some(c=>c==='modal'||c==='drawer')&&authoredPanel(html,n,nodes)).map(n=>attr(n,'id')));
}
/** Remove only the exact legacy baseline rule family. Its terminal rule bounds
 * the removal so subsequent author CSS is never consumed. */
function stripOwnedBaseline(html:string,id:string):string {
 const escaped=escapeRe(id);
 const pattern=new RegExp('/\\*\\s*pm-overlay-baseline:'+escaped+'\\s*\\*/[\\s\\S]*?#'+escaped+' \\.modal-footer button\\.primary\\s*\\{[^}]*\\}','g');
 return html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,(_,open,css,close)=>open+css.replace(pattern,'')+close);
}
/** Repair old saved documents only where a generated baseline and a separate
 * authored card can both be proven. No authored panel IDs or handlers change. */
export function repairLegacyOverlayPanelWrapping(source:string):string {
 const ids=[...source.matchAll(/\/\*\s*pm-overlay-baseline:([\w-]+)\s*\*\//g)].map(m=>m[1]);
 if(!ids.length)return source;
 let clean=source;for(const id of ids)clean=stripOwnedBaseline(clean,id);
 const nodes=parsed(clean),repairIds=new Set(nodes.filter(n=>ids.includes(attr(n,'id'))&&authoredPanel(clean,n,nodes)).map(n=>attr(n,'id')));
 if(!repairIds.size)return source;
 let result=source;for(const id of repairIds)result=stripOwnedBaseline(result,id);
 const edits:{start:number;end:number}[]=[];
 for(const node of parsed(result)){
  if(!repairIds.has(attr(node,'id')))continue;
  const children=(node.childNodes||[]).filter((n:any)=>n.tagName);
  if(children.length!==1||classes(children[0]).join(' ')!=='modal-dialog')continue;
  const wrapper=children[0],loc=wrapper.sourceCodeLocation;
  if(!loc?.startTag||!loc?.endTag||attr(wrapper,'id')||attr(wrapper,'style'))continue;
  if(!(wrapper.childNodes||[]).some((n:any)=>classes(n).some(c=>/^modal-(?:header|body|footer)$/.test(c))))continue;
  edits.push({start:loc.startTag.startOffset,end:loc.startTag.endOffset},{start:loc.endTag.startOffset,end:loc.endTag.endOffset});
 }
 for(const e of edits.sort((a,b)=>b.start-a.start))result=result.slice(0,e.start)+result.slice(e.end);
 return result;
}

/** Carry an empty, uniquely paired backdrop together with its authorized panel.
 * A backdrop is a dependency, not a second independently selectable surface. */
export function carryPrototypeBackdrops(source:string,target:string,panelIds?:Set<string>):string {
 const sourceNodes=parsed(source),targetNodes=parsed(target),edits:{at:number;text:string}[]=[];
 const ids=new Set(targetNodes.map(n=>attr(n,'id')).filter(Boolean));
 for(const panel of targetNodes){
  const id=attr(panel,'id');
  if(!id||panelIds&&!panelIds.has(id)||!classes(panel).some(c=>c==='modal'||c==='drawer'))continue;
  const originals=sourceNodes.filter(n=>attr(n,'id')===id);if(originals.length!==1)continue;
  const masks=pairedPrototypeBackdrops(originals[0],sourceNodes);
  if(masks.length!==1)continue;
  const mask=masks[0],maskId=attr(mask,'id'),loc=mask.sourceCodeLocation;
  if(ids.has(maskId)||!loc?.endTag||!panel.sourceCodeLocation?.startTag)continue;
  if(mask.parentNode!==originals[0].parentNode||mask.childNodes?.some((n:any)=>n.tagName||n.nodeName==='#text'&&n.value.trim()))continue;
  if(sourceNodes.filter(n=>attr(n,'id')===maskId).length!==1)continue;
  edits.push({at:panel.sourceCodeLocation.startOffset,text:source.slice(loc.startOffset,loc.endOffset)});ids.add(maskId);
 }
 let result=target;for(const edit of edits.sort((a,b)=>b.at-a.at))result=result.slice(0,edit.at)+edit.text+result.slice(edit.at);
 return result;
}

/** Compatibility for old saves that dropped the mask but retained an authored
 * centered card and the author's conventional paired-mask open/close script. */
export function repairMissingPrototypeBackdrops(source:string):string {
 if(!/\b(?:modal|drawer)\b/.test(source))return source;
 const nodes=parsed(source),scripts=nodes.filter(n=>n.tagName==='script').map(n=>source.slice(n.sourceCodeLocation?.startTag?.endOffset,n.sourceCodeLocation?.endTag?.startOffset)).join('\n');
 const edits:{at:number;text:string}[]=[];
 for(const node of nodes){
  const id=attr(node,'id'),loc=node.sourceCodeLocation;
  const drawer=classes(node).includes('drawer');
  if(!classes(node).includes('modal')&&!drawer||!loc?.startTag||!/^[_a-zA-Z][\w-]*$/.test(id))continue;
  if(nodes.filter(n=>attr(n,'id')===id).length!==1)continue;
  const maskId=id+'Overlay';
  if(nodes.some(n=>[maskId,id.replace(/(?:Modal|Drawer)$/,'')+'Overlay'].includes(attr(n,'id'))))continue;
  let parent=node.parentNode,insideMask=false;while(parent){if(classes(parent).some(c=>/overlay|mask/.test(c)))insideMask=true;parent=parent.parentNode;}if(insideMask)continue;
  const rules=rootRules(source,node);
  const aligned=drawer ? /(?:right|left)\s*:\s*0(?:px)?(?:;|$)/.test(rules) : /left\s*:\s*50%/.test(rules)&&/top\s*:\s*50%/.test(rules)&&/translate\s*\(\s*-50%\s*,\s*-50%\s*\)/.test(rules);
  if(!aligned||!/position\s*:\s*(?:fixed|absolute)\b/i.test(rules)||!/width\s*:\s*(?:\d+(?:px|rem)|(?:min|max|clamp)\()/.test(rules)||/inset\s*:\s*0/.test(rules))continue;
  if(!scripts.includes(maskId)&&!/[\w$]+\s*\+\s*['"]Overlay['"]/.test(scripts))continue;
  const z=Number([...rules.matchAll(/z-index\s*:\s*(\d+)/g)].at(-1)?.[1]||1001)-1;
  edits.push({at:loc.startOffset,text:`<style data-pm-restored-backdrop="${id}">#${maskId}{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:${z}}#${maskId}:is(.show,.active,.open,.visible,.is-open,.is-visible){display:block}</style><div class="${drawer?'drawer-overlay':'modal-overlay'}" id="${maskId}" data-pm-restored-backdrop="1"></div>`});
 }
 let result=source;for(const edit of edits.sort((a,b)=>b.at-a.at))result=result.slice(0,edit.at)+edit.text+result.slice(edit.at);
 return result;
}

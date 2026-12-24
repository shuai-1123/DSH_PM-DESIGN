import { parsePrototypeReadOnly as parse } from "./prototypeReadCache.js";

type Node = { tagName?: string; value?: string; attrs?: {name:string;value:string}[]; childNodes?: Node[]; parentNode?: Node; sourceCodeLocation?: { startOffset:number; endOffset:number; startTag?:{endOffset:number} } };
const attr=(n:Node,k:string)=>n.attrs?.find(a=>a.name===k)?.value||"";
const text=(n:Node):string=>n.tagName==='script'||n.tagName==='style'?'':n.value||(n.childNodes||[]).map(text).join('');
const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');

/** Repair only an explicit quoted click label and one bound dialog/host pair.
 * No title guessing, no unrelated screen edits, no overwriting existing logic. */
export function ensureRequestedDialogTrigger(html:string, intent:string, allowedSurfaceIds:string[], allowedScopes:string[]) {
  const match=intent.match(/点击\s*[【「“"]([^】」”"\n]{1,80})[】」”"][^\n。]{0,40}(?:弹窗|弹出|对话框)/u);
  if(!match) return {html,changed:false};
  const nodes:Node[]=[];
  const walk=(n:Node)=>{nodes.push(n);for(const c of n.childNodes||[])walk(c);};
  walk(parse(html,{sourceCodeLocationInfo:true}) as unknown as Node);
  const overlays=nodes.filter(n=>/\b(modal|drawer)\b/.test(attr(n,'class')) && attr(n,'id') && allowedScopes.includes(attr(n,'data-scope')));
  const selected=overlays.filter(n=>allowedSurfaceIds.includes(attr(n,'id')));
  const candidates=selected.length?selected:overlays.filter(n=>allowedSurfaceIds.includes(attr(n,'data-parent-screen')));
  if(candidates.length!==1) throw new Error('点击弹窗验收失败：无法唯一确定目标弹窗，请明确弹窗范围');
  const dialog=candidates[0], id=attr(dialog,'id'), hostId=attr(dialog,'data-parent-screen');
  const host=nodes.find(n=>attr(n,'id')===hostId && /\bscreen\b/.test(attr(n,'class')));
  if(!host) throw new Error('点击弹窗验收失败：目标弹窗缺少有效宿主页面');
  const label=match[1].replace(/\s+/g,'');
  const isTrigger=(n:Node)=>/^(button|a|div|span|label)$/.test(n.tagName||'') && text(n).replace(/\s+/g,'')===label;
  const triggers=nodes.filter(n=>{
    if(!isTrigger(n)||n.childNodes?.some(c=>c.tagName&&isTrigger(c)))return false;
    let p:Node|undefined=n;
    while(p&&p!==host){if(p===dialog)return false;p=p.parentNode;}
    return p===host;
  });
  if(triggers.length!==1) throw new Error(`点击弹窗验收失败：宿主页面中“${match[1]}”入口不存在或不唯一`);
  const trigger=triggers[0];
  const click=attr(trigger,'onclick');
  if(click){
    if(click.includes(JSON.stringify(id))||click.includes("'"+id+"'"))return {html,changed:false};
    throw new Error(`点击弹窗验收失败：“${match[1]}”已有其它点击逻辑，需明确连接目标`);
  }
  const location=trigger.sourceCodeLocation;
  if(!location?.startTag)throw new Error('点击弹窗验收失败：入口源码不完整');
  const overlayId=id+'Overlay';
  const overlay=nodes.find(n=>attr(n,'id')===overlayId);
  const handler=`var m=document.getElementById(${JSON.stringify(id)});if(m){m.classList.add('show');}`+
    (overlay?`var o=document.getElementById(${JSON.stringify(overlayId)});if(o){o.classList.add('show');}`:'');
  let additions=` onclick="${escape(handler)}"`;
  if(!['button','a'].includes(trigger.tagName||'')) {
    if(!attr(trigger,'role')) additions+=' role="button"';
    if(!trigger.attrs?.some(a=>a.name==='tabindex')) additions+=' tabindex="0"';
    if(!attr(trigger,'onkeydown')) additions+=' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click();}"';
  }
  const end=location.startTag.endOffset-1;
  return {html:html.slice(0,end)+additions+html.slice(end),changed:true};
}

import {carryPrototypeBackdrops} from "./prototypeOverlayOwnership";
import {selectPrototypeScriptDependencies} from './prototypeScriptDependencies';
import {parse} from 'parse5';
/** Restore an authored flex/grid mask-panel relationship, not a global dialog
 * style. Only an empty conventional sibling mask with proven centering CSS is
 * eligible; independently positioned panels and ambiguous pairs stay untouched. */
export function repairDetachedPrototypeDialogs(html:string):string{
 if(!/modal-overlay|drawer-overlay/.test(html))return html;
 const doc:any=parse(html,{sourceCodeLocationInfo:true});
 const nodes:any[]=[];
 const walk=(node:any)=>{if(node.tagName)nodes.push(node);for(const child of node.childNodes||[])walk(child);};walk(doc);
 const attr=(node:any,name:string)=>node.attrs?.find((a:any)=>a.name===name)?.value||'';
 const tokens=(node:any)=>attr(node,'class').split(/\s+/);
 const css=[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join('\n');
 const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
 const escape=(text:string)=>text.replace(/[&"<>]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]!));
 const edits:{start:number;end:number;text:string}[]=[];
 for(const panel of nodes){
  if(!tokens(panel).some((t:string)=>t==='modal'||t==='drawer')&&attr(panel,'role')!=='dialog')continue;
  const id=attr(panel,'id'),p=panel.sourceCodeLocation;if(!id||!p?.endTag)continue;
  const possible=new Set([id+'Overlay',id.replace(/(?:Modal|Drawer)$/,'')+'Overlay']);
  const masks=nodes.filter(n=>n.parentNode===panel.parentNode && possible.has(attr(n,'id')) && tokens(n).some((t:string)=>t==='modal-overlay'||t==='drawer-overlay'));
  if(masks.length!==1)continue;
  const mask=masks[0],m=mask.sourceCodeLocation;
  if(!m?.endTag||mask.childNodes?.some((n:any)=>n.tagName||(n.nodeName==='#text'&&n.value.trim())))continue;
  const panelSelectors=[...tokens(panel).filter(Boolean).map((t:string)=>'.'+t),'#'+id];
  const maskSelectors=tokens(mask).filter(Boolean).map((t:string)=>'.'+t);
  const matching=(selectors:string[])=>rules.filter(rule=>selectors.some(selector=>rule[1].trim().split(',').some(part=>part.trim()===selector))).map(rule=>rule[2]).join(';');
  const panelCss=matching(panelSelectors)+';'+attr(panel,'style');
  const maskCss=matching(maskSelectors)+';'+attr(mask,'style');
  if(/position\s*:\s*(?:fixed|absolute)\b/i.test(panelCss))continue;
  if(!/position\s*:\s*(?:fixed|absolute)\b/i.test(maskCss)||!/(?:align-items|justify-content|place-items)\s*:\s*center\b/i.test(maskCss))continue;
  const count=nodes.filter(n=>attr(n,'id')===id).length;
  if(count!==1||nodes.filter(n=>attr(n,'id')===attr(mask,'id')).length!==1)continue;
  let open=html.slice(m.startOffset,m.startTag.endOffset);
  const handler=attr(mask,'onclick');
  if(handler&&!/\bevent\.target\b/.test(handler)){
   const loc=m.attrs?.onclick;
   if(loc){const relativeStart=loc.startOffset-m.startOffset,relativeEnd=loc.endOffset-m.startOffset;
    open=open.slice(0,relativeStart)+'onclick="'+escape('if(event.target===this){'+handler+'}')+'"'+open.slice(relativeEnd);}
  }
  const panelHtml=html.slice(p.startOffset,p.endOffset);
  edits.push({start:m.startOffset,end:m.endOffset,text:open+html.slice(m.startTag.endOffset,m.endTag.startOffset)+panelHtml+html.slice(m.endTag.startOffset,m.endOffset)});
  edits.push({start:p.startOffset,end:p.endOffset,text:''});
 }
 // Never apply overlapping repairs to malformed/ambiguous markup.
 const sorted=edits.sort((a,b)=>a.start-b.start);
 if(sorted.some((edit,i)=>i>0&&edit.start<sorted[i-1].end))return html;
 let out=html;for(const edit of sorted.reverse())out=out.slice(0,edit.start)+edit.text+out.slice(edit.end);
 return out;
}


/** Repair historical saves where a newly added screen followed a body-level
 * dialog instead of its peer pages. Only one unambiguous nested page host is
 * eligible; independent top-level authored apps are never rearranged. */
export function repairDetachedPrototypePages(html:string):string {
 if(!/class=["'][^"']*\bscreen\b/i.test(html))return html;
 const doc:any=parse(html,{sourceCodeLocationInfo:true});const nodes:any[]=[];
 const walk=(node:any)=>{if(node.tagName)nodes.push(node);for(const child of node.childNodes||[])walk(child);};walk(doc);
 const attr=(node:any,name:string)=>node.attrs?.find((a:any)=>a.name===name)?.value||'';
 const screens=nodes.filter(node=>attr(node,'class').split(/\s+/).includes('screen'));
 const detached=screens.filter(node=>node.parentNode?.tagName==='body'&&node.sourceCodeLocation?.endTag);
 if(!detached.length)return html;
 const groups=new Map<any,any[]>();
 for(const node of screens){const parent=node.parentNode;if(!parent||parent.tagName==='body'||!parent.sourceCodeLocation?.endTag)continue;
  // A nested screen within another screen is not a common page host.
  let ancestor=parent,nested=false;while(ancestor){if(screens.includes(ancestor)){nested=true;break;}ancestor=ancestor.parentNode;}if(nested)continue;
  groups.set(parent,[...(groups.get(parent)||[]),node]);
 }
 if(groups.size!==1)return html;
 const [host,peers]=[...groups][0];
 if(!['main','div','article'].includes(host.tagName))return html;
 const body=detached[0].parentNode;
 if(!body.childNodes?.some((node:any)=>attr(node,'class').split(/\s+/).some((c:string)=>c==='modal'||c==='drawer')))return html;
 const insertAt=peers[peers.length-1].sourceCodeLocation.endOffset;
 const moves=detached.filter(node=>node.sourceCodeLocation.startOffset>host.sourceCodeLocation.endOffset);
 if(!moves.length)return html;
 const edits=moves.map(node=>({start:node.sourceCodeLocation.startOffset,end:node.sourceCodeLocation.endOffset,text:''}));
 edits.push({start:insertAt,end:insertAt,text:'\n'+moves.map(node=>html.slice(node.sourceCodeLocation.startOffset,node.sourceCodeLocation.endOffset)).join('\n')});
 let out=html;for(const edit of edits.sort((a,b)=>b.start-a.start))out=out.slice(0,edit.start)+edit.text+out.slice(edit.end);return out;
}


const SHELL_CLASS = new Set(['sidebar', 'sider', 'side-menu', 'app', 'main-wrap', 'workspace', 'page-shell', 'app-shell', 'main', 'topbar']);
const SHELL_TAG = new Set(['html', 'body', 'aside', 'header', 'nav', 'main', 'footer']);

/** The last compound of a selector is the element that rule actually styles. */
function lastCompound(selector: string): string {
  const parts = selector.trim().split(/\s*[>+~]\s*|\s+/).filter(Boolean);
  return parts[parts.length - 1] || '';
}

function compoundIsShell(compound: string): boolean {
  const classes = [...compound.matchAll(/\.([_a-zA-Z][\w-]*)/g)].map(match => match[1]);
  if (classes.some(name => SHELL_CLASS.has(name) || /(?:^|[-_])(?:shell|sidebar|sider|main|topbar)$/.test(name))) return true;
  const tag = compound.replace(/#[\w-]+/g, '').replace(/\.[_a-zA-Z][\w-]*/g, '').replace(/::?[\w-]+(?:\([^)]*\))?/g, '').trim().toLowerCase();
  return Boolean(tag) && classes.length === 0 && SHELL_TAG.has(tag);
}

/** A page that draws its own flex/grid shell owns that shell. Buttons and cards do not. */
function pageOwnsFlexShell(css: string, pageId: string): boolean {
  const id = pageId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rules = new RegExp(`(#${id}(?![\\w-])[^{}]*)\\{([^{}]*)\\}`, 'gi');
  for (const match of css.matchAll(rules)) {
    if (!/display\s*:\s*(?:inline-flex|flex|grid)\b/i.test(match[2])) continue;
    if (match[1].split(',').some(selector => compoundIsShell(lastCompound(selector)) || new RegExp('^#'+id+'(?:\\.(?:active|show|open|visible))*$').test(selector.trim()))) return true;
  }
  return false;
}

function splitSelectors(header: string): string[] {
  const selectors: string[] = [];
  let quote = '', depth = 0, start = 0;
  for (let i = 0; i <= header.length; i++) {
    const ch = header[i];
    if (ch === '\\') { i++; continue; }
    if (quote) { if (ch === quote) quote = ''; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (!depth && (ch === ',' || i === header.length)) {
      const selector = header.slice(start, i).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (selector) selectors.push(selector);
      start = i + 1;
    }
  }
  return selectors;
}

/** Another page's bare `aside { position:fixed; overflow:hidden }` must not cover this shell. */
function foreignShellSelectors(header: string, pageId: string): boolean {
  const selectors = splitSelectors(header);
  if (!selectors.length) return false;
  return selectors.every(selector => {
    if (selector.includes('#' + pageId) || /#[\w-]/.test(selector)) return false;
    return compoundIsShell(lastCompound(selector)) && !/[\s>+~]/.test(selector);
  });
}

function dropShellDeclaration(selector: string, declaration: string): boolean {
  const text = declaration.trim().replace(/;$/, '').trim();
  const colon = text.indexOf(':');
  if (colon < 0) return false;
  const prop = text.slice(0, colon).trim().toLowerCase();
  const value = text.slice(colon + 1).trim();
  const important = /!important/i.test(value);
  const shell = lastCompound(selector).replace(/[#.][\w-]+|::?[\w-]+(?:\([^)]*\))?/g, '').trim().toLowerCase();
  if (['position', 'inset', 'top', 'right', 'bottom', 'left', 'z-index', 'float'].includes(prop)) return true;
  if (prop === 'display' && important) return true;
  if (/^overflow(?:-[xy])?$/.test(prop) && /\b(?:hidden|clip)\b/i.test(value)) return true;
  if ((shell === 'html' || shell === 'body' || shell === '') && /^(?:html|body)$/i.test(selector.trim()) && /^(?:height|min-height|max-height|overflow(?:-[xy])?)$/.test(prop)) return true;
  return false;
}

function stripShellDeclarations(body: string, selectors: string[]): { text: string; changed: boolean } {
  const kept: string[] = [];
  let changed = false, quote = '', depth = 0, start = 0;
  const source = body;
  for (let i = 0; i <= source.length; i++) {
    const ch = source[i];
    if (ch === '\\') { i++; continue; }
    if (quote) { if (ch === quote) quote = ''; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (!depth && (ch === ';' || i === source.length)) {
      const declaration = source.slice(start, ch === ';' ? i + 1 : i);
      if (declaration.trim() && selectors.some(selector => dropShellDeclaration(selector, declaration))) changed = true;
      else kept.push(declaration);
      start = i + 1;
    }
  }
  return { text: kept.join(''), changed };
}

/**
 * Independent pages keep shared colors and controls, but not another page's
 * fixed sidebar or overflow lock. Only a page that defines its own flex/grid
 * shell is protected; a page that still uses the shared fixed menu is unchanged.
 * Unchanged text is returned byte for byte so a second preview stays stable.
 */
export function releaseForeignShellLayout(css: string, pageId: string, ownsShell = pageOwnsFlexShell(css, pageId)): string {
  if (!ownsShell || !pageId) return css;
  const edits: Array<{ start: number; end: number; text: string }> = [];
  const walk = (start: number, end: number) => {
    const boundary = (from: number, stops: string) => {
      let quote = '', nested = 0;
      for (let i = from; i < end; i++) {
        const ch = css[i];
        if (ch === '\\') { i++; continue; }
        if (quote) { if (ch === quote) quote = ''; continue; }
        if (ch === '"' || ch === "'") { quote = ch; continue; }
        if (ch === '/' && css[i + 1] === '*') { const close = css.indexOf('*/', i + 2); i = close < 0 ? end : close + 1; continue; }
        if (ch === '(' || ch === '[') nested++;
        else if (ch === ')' || ch === ']') nested--;
        else if (!nested && stops.includes(ch)) return i;
      }
      return end;
    };
    let pos = start;
    while (pos < end) {
      const open = boundary(pos, '{;');
      if (open >= end) break;
      const header = css.slice(pos, open);
      if (css[open] === ';') { pos = open + 1; continue; }
      let close = open + 1, level = 1;
      while (level && close < end) {
        close = boundary(close, '{}');
        if (close >= end) return;
        level += css[close] === '{' ? 1 : -1;
        if (level) close++;
      }
      if (level) return;
      const name = header.replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (/^@(?:media|supports|container|layer|document|scope|starting-style)\b/i.test(name)) walk(open + 1, close);
      else if (!name.startsWith('@') && foreignShellSelectors(name, pageId)) {
        const selectors = splitSelectors(name);
        const next = stripShellDeclarations(css.slice(open + 1, close), selectors);
        if (next.changed) edits.push({ start: pos, end: close + 1, text: next.text.trim() ? `${name}{${next.text.trim()}}` : '' });
      }
      pos = close + 1;
    }
  };
  walk(0, css.length);
  if (!edits.length) return css;
  let out = css;
  for (const edit of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  return out;
}

function rulesForRootHeight(css:string,pageId:string,inline:string,classes:string):boolean {
 const escaped=pageId.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const root=new RegExp('^#'+escaped+'(?:\\.[\\w-]+|:[\\w-]+)*$');
 let height='';
 for(const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  if(!splitSelectors(rule[1]).some(selector=>root.test(selector)&&[...selector.matchAll(/\.([\w-]+)/g)].every(match=>classes.split(/\s+/).includes(match[1]))))continue;
  for(const decl of rule[2].matchAll(/(?:^|;)\s*height\s*:\s*([^;]+)/g))height=decl[1].trim();
 }
 for(const decl of inline.matchAll(/(?:^|;)\s*height\s*:\s*([^;]+)/g))height=decl[1].trim();
 return /^100%\s*(?:!important)?$/.test(height);
}

const SHELL_SCROLL_STYLE = '<style data-pm-shell-scroll="1">:where([data-pm-independent-page] .app>*,[data-pm-independent-page] .app>*>*){min-width:0;min-height:0}</style>';

/** Extract a newly created independent scope for its iframe. Other scopes stay
 * in storage but their shells, data and business scripts never enter this view.
 * Shared visual rules stay; another page's fixed shell cannot cover or lock this one. */
export function selectIndependentPrototypePage(html:string,screenId?:string):string {
 if(!screenId)return html;
 const doc:any=parse(html,{sourceCodeLocationInfo:true});const nodes:any[]=[];
 const walk=(node:any)=>{if(node.tagName)nodes.push(node);for(const child of node.childNodes||[])walk(child);};walk(doc);
 const attr=(node:any,name:string)=>node.attrs?.find((a:any)=>a.name===name)?.value||'';
 const requestedScreenId=screenId;
 const isScreen=(node:any)=>attr(node,'class').split(/\s+/).includes('screen');
 const targets=nodes.filter(node=>attr(node,'id')===screenId);if(targets.length!==1)return html;
 let target=targets[0];
 // A detail screen is part of its explicit parent navigation family. Keep the
 // parent for returning to the list even when preview opens on the detail.
 const ancestors=new Set<any>([target]);
 while(isScreen(target)&&attr(target,'data-parent-screen')){
  const parents=nodes.filter(node=>isScreen(node)&&attr(node,'id')===attr(target,'data-parent-screen')&&attr(node,'data-scope')===attr(target,'data-scope'));
  if(parents.length!==1||ancestors.has(parents[0]))break;
  target=parents[0];ancestors.add(target);
 }
 screenId=String(attr(target,'id'));
 const loc=target.sourceCodeLocation;if(!loc?.endTag)return html;
 const fragment=html.slice(loc.startOffset,loc.endOffset);
 const prefixes=[...new Set(fragment.match(/__pm_[a-f0-9]{12}_/g)||[])];
 // A self-owned foundation with its own page layout is also independent.
 // Historical library shells can otherwise occupy a viewport before this page.
 const pageCss=nodes.filter(node=>node.tagName==='style'&&node.sourceCodeLocation?.endTag).map(node=>html.slice(node.sourceCodeLocation.startTag.endOffset,node.sourceCodeLocation.endTag.startOffset)).join('\n');
 const ownedFoundation=target.parentNode?.tagName==='body'&&isScreen(target)&&attr(target,'data-pm-component')==='foundation'&&attr(target,'data-pm-owner')===screenId&&pageOwnsFlexShell(pageCss,screenId);
 if(attr(target,'data-pm-independent-page')!=='1'&&!prefixes.length){
  let libraryHost=target;
  while(libraryHost&&!(libraryHost.parentNode?.tagName==='body'&&/^lib-/.test(attr(libraryHost,'id'))&&attr(libraryHost,'class').split(/\s+/).includes('app')))libraryHost=libraryHost.parentNode;
  if((!ownedFoundation&&!libraryHost)||html.includes('data-pm-foundation-shell-isolation'))return html;
  // Preserve business scripts and overlays; only proven legacy library shells
  // beside a replacement foundation stop consuming viewport height.
  const shells=nodes.filter(node=>node.parentNode?.tagName==='body'&&node!==libraryHost&&node!==target&&/^lib-/.test(attr(node,'id'))&&attr(node,'class').split(/\s+/).includes('app'));
  if(!shells.length)return html;
  const css=shells.map(node=>'[id="'+attr(node,'id').replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"]{display:none!important}').join('');
  const style='<style data-pm-foundation-shell-isolation="1">'+css+'</style>';
  return /<\/head>/i.test(html)?html.replace(/<\/head>/i,style+'</head>'):style+html;
 }
 const scope=attr(target,'data-scope');
 const family=new Set<any>([target]);
 // Only explicit same-scope parent relationships qualify, never all screens in
 // the project or a guessed replacement detail page.
 let added=true;
 while(added){added=false;for(const node of nodes){
  if(family.has(node)||!isScreen(node)||!scope||attr(node,'data-scope')!==scope||!node.sourceCodeLocation?.endTag)continue;
  if([...family].some(parent=>attr(parent,'id')===attr(node,'data-parent-screen'))){family.add(node);added=true;}
 }}
 const familyIds=new Set([...family].map(node=>attr(node,'id')));
 for(const node of family){const at=node.sourceCodeLocation;for(const prefix of html.slice(at.startOffset,at.endOffset).match(/__pm_[a-f0-9]{12}_/g)||[])if(!prefixes.includes(prefix))prefixes.push(prefix);}
 const detailSiblings=[...family].filter(node=>node!==target&&!([...family].some(parent=>parent!==node&&parent.sourceCodeLocation.startOffset<node.sourceCodeLocation.startOffset&&parent.sourceCodeLocation.endOffset>node.sourceCodeLocation.endOffset)));
 const activate=(source:string,root:any)=>{
  const changes:{start:number;end:number;text:string}[]=[];
  for(const node of family){
   const at=node.sourceCodeLocation;
   if(at.startOffset<root.sourceCodeLocation.startOffset||at.endOffset>root.sourceCodeLocation.endOffset||!at.attrs?.class)continue;
   const names=attr(node,'class').split(/\s+/).filter((name:string)=>name&&name!=='active'&&name!=='show');
   if(attr(node,'id')===requestedScreenId)names.push('active','show');
   const classes=[...new Set(names)].join(' ').replace(/&/g,'&amp;').replace(/"/g,'&quot;');
   changes.push({start:at.attrs.class.startOffset-root.sourceCodeLocation.startOffset,end:at.attrs.class.endOffset-root.sourceCodeLocation.startOffset,text:'class="'+classes+'"'});
  }
  for(const change of changes.sort((a,b)=>b.start-a.start))source=source.slice(0,change.start)+change.text+source.slice(change.end);
  return source;
 };
 const owned=nodes.filter(node=>node!==target&&scope&&attr(node,'data-scope')===scope&&
  attr(node,'class').split(/\s+/).some((c:string)=>c==='modal'||c==='drawer')&&node.sourceCodeLocation?.endTag);
 const siblings=owned.filter(node=>![...family].some(root=>node.sourceCodeLocation.startOffset>=root.sourceCodeLocation.startOffset&&node.sourceCodeLocation.endOffset<=root.sourceCodeLocation.endOffset)&&
  !owned.some(parent=>parent!==node&&parent.sourceCodeLocation.startOffset<node.sourceCodeLocation.startOffset&&parent.sourceCodeLocation.endOffset>node.sourceCodeLocation.endOffset));
 const resources=nodes.filter(node=>node.tagName==='style'||node.tagName==='link'||
  (node.tagName==='script'&&(attr(node,'src')||familyIds.has(attr(node,'data-pm-surface-id'))||prefixes.some(prefix=>attr(node,'data-pm-surface-script')===prefix))));
 const slice=(node:any)=>{const location=node.sourceCodeLocation;return location?html.slice(location.startOffset,location.endOffset):'';};
 let selected=activate(fragment,target);
 // Scripts already inside the selected root must not be included twice.
 const external=resources.filter(node=>![...family].some(root=>node.sourceCodeLocation.startOffset>=root.sourceCodeLocation.startOffset&&node.sourceCodeLocation.endOffset<=root.sourceCodeLocation.endOffset));
 // Owned overlays must remain descendants of the independent page because
 // their authored CSS was scoped to that root during save.
 selected=selected.slice(0,selected.lastIndexOf('</'))+siblings.map(slice).join('\n')+selected.slice(selected.lastIndexOf('</'));
 // Screens remain siblings: hiding the list must not also hide its detail.
 if(detailSiblings.length)selected+='\n'+detailSiblings.map(node=>activate(slice(node),node)).join('\n');
 selected=carryPrototypeBackdrops(html,selected);
 const css=external.filter(n=>n.tagName==='style').map(node=>html.slice(node.sourceCodeLocation.startTag.endOffset,node.sourceCodeLocation.endTag.startOffset)).join('\n');
 const ownsShell=pageOwnsFlexShell(css+'\n'+fragment,screenId);
 const renderStyle=(node:any)=>{
  const raw=slice(node);
  if(node.tagName!=='style'||attr(node,'data-pm-shell-scroll')||attr(node,'data-pm-page-viewport'))return raw;
  return raw.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/i,(_all:string,open:string,body:string,close:string)=>open+releaseForeignShellLayout(body,screenId,ownsShell)+close);
 };
 const shellScroll=ownsShell&&!html.includes('data-pm-shell-scroll')?'\n'+SHELL_SCROLL_STYLE:'';
 // Extracting a percent-height page removes its original ancestors. Supply a
 // definite viewport only when that page authored a 100% root height and shell.
 // Content-height pages, standalone dialogs and shared fixed shells stay intact.
 const rootHeight=rulesForRootHeight(css,screenId,attr(target,'style'),attr(target,'class')+' active show');
 const viewport=ownsShell&&rootHeight&&!html.includes('data-pm-page-viewport')
  ? '\n<style data-pm-page-viewport="1">html,body{height:100%;min-height:100%}</style>' : '';
 const escape=screenId.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const recovered:string[]=[];
 // Older saves removed an unchanged global .modal.show rule from the local
 // cascade while adding a more specific hidden rule. Restore only authored
 // state rules; do not invent a display mode or override authored positions.
 if(!resources.some(node=>node.attrs?.some((a:any)=>a.name==='data-pm-recovered-states')))for(const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  for(const selector of match[1].trim().split(',')){
   const value=selector.trim();
   const state=value.match(/^\.(modal|drawer)\.(show|active|open)$/);
   if(!state)continue;
   if(!new RegExp('#'+escape+'\\s+\\.'+state[1]+'\\s*\\{').test(css))continue;
   if(new RegExp('#'+escape+'\\s+\\.'+state[1]+'\\.'+state[2]+'\\s*\\{').test(css))continue;
   recovered.push('#'+screenId+' '+value+'{'+match[2]+'}');
  }
 }
 const ownedScripts=external.filter(node=>node.tagName==='script').map(node=>html.slice(node.sourceCodeLocation.startTag.endOffset,node.sourceCodeLocation.endTag.startOffset));
 const sharedScripts=nodes.filter(node=>node.tagName==='script'&&!resources.includes(node)&&!attr(node,'data-pm-surface-script')&&node.sourceCodeLocation?.endTag).map(node=>html.slice(node.sourceCodeLocation.startTag.endOffset,node.sourceCodeLocation.endTag.startOffset));
 const dependencies=selectPrototypeScriptDependencies(sharedScripts,selected,ownedScripts);
 const dependencyTag=dependencies?'<script data-pm-shared-dependencies="1">'+dependencies+'</script>':'';
 const restore=recovered.length?'\n<style data-pm-recovered-states="1">'+recovered.join('\n')+'</style>':'';
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+external.filter(n=>n.tagName!=='script').map(node=>node.tagName==='style'?renderStyle(node):slice(node)).join('\n')+shellScroll+viewport+restore+'</head><body>'+selected+dependencyTag+external.filter(n=>n.tagName==='script').map(slice).join('\n')+'</body></html>';
}

import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
import {parse} from 'parse5';
/** Keep complete selected surfaces and shared dependencies. Never cut HTML mid-node. */
export function scopedPrototypeContext(html:string,scopes:string[]):string {
 if(!html||!scopes.length)return html;
 const normalize=(v:string)=>v.replace(/\s+/g,'').replace(/(?:页面|页)$/u,'').toLowerCase();
 const allowed=new Set(scopes.map(normalize)),surfaces=listPrototypeSurfacesDeep(html);
 const roots=surfaces.filter(surface=>allowed.has(normalize(surface.scope||'')));
 const rootIds=new Set(roots.map(s=>s.id).filter(Boolean));
 const selected=surfaces.filter(surface=>roots.includes(surface)||Boolean(surface.parentScreenId&&rootIds.has(surface.parentScreenId)));
 if(!selected.length)return html;
 const fragments=selected.filter(surface=>!selected.some(parent=>parent.start<surface.start&&parent.start+parent.html.length>=surface.start+surface.html.length)).map(surface=>surface.html);
 const shared:string[]=[];
 const root=parse(html,{sourceCodeLocationInfo:true}) as any;
 const walk=(node:any,inSurface:boolean)=>{const classes=String(node.attrs?.find((a:any)=>a.name==='class')?.value||'').split(/\s+/);const inside=inSurface||classes.some(c=>['screen','modal','drawer'].includes(c));
  if(!inside&&['nav','aside','header'].includes(node.tagName)&&node.sourceCodeLocation){shared.push(html.slice(node.sourceCodeLocation.startOffset,node.sourceCodeLocation.endOffset));return;}
  for(const child of node.childNodes||[])walk(child,inside);
 };walk(root,false);
 const dependencies=[...html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>|<script\b[^>]*>[\s\S]*?<\/script>|<link\b[^>]*>/gi)].map(m=>m[0]).filter(source=>![...fragments,...shared].some(fragment=>fragment.includes(source)));
 const directory=surfaces.filter(s=>s.kind==='screen').map(s=>({id:s.id,scope:s.scope}));
 return `<!-- 仅当前目标可修改；其它页面目录 ${JSON.stringify(directory).replace(/--/g,'—')} -->\n${dependencies.join('\n')}\n${shared.join('\n')}\n${fragments.join('\n')}`;
}

import {randomUUID} from 'node:crypto';
import {prototypeHtmlDocuments} from '../runtime/mcp/prototype-documents.mjs';
import {sectionForPage} from './structure-markdown.mjs';
const str=v=>typeof v==='string'?v.trim():'';
const decodeAttr=value=>value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi,entity=>{const basic={'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'};if(basic[entity.toLowerCase()])return basic[entity.toLowerCase()];const number=parseInt(entity.slice(2,-1).replace(/^x/i,''),/^&#x/i.test(entity)?16:10);return Number.isFinite(number)&&number>=0&&number<=0x10ffff?String.fromCodePoint(number):entity;});
const safeId=v=>/^[A-Za-z][A-Za-z0-9_.:-]{0,159}$/.test(v);
export function prototypePages(source){
 const docs=prototypeHtmlDocuments(source)||[{id:'',html:String(source||'')}],out=[];
 for(const doc of docs){const html=doc.html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  for(const match of html.matchAll(/<[A-Za-z][\w:-]*\b(?:[^>"']|"[^"]*"|'[^']*')*>/g)){
   const attrs={};for(const a of match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"'`=]+))/g))attrs[a[1].toLowerCase()]=decodeAttr(a[2]??a[3]??a[4]);
   const classes=(attrs.class||'').split(/\s+/),isPage=classes.includes('screen')||attrs['data-pm-surface-kind']==='screen',isOverlay=['modal','drawer'].includes(attrs['data-pm-surface-kind'])||classes.includes('modal')||classes.includes('drawer');
   if((!isPage&&!(isOverlay&&attrs['data-pm-page-id']))||attrs['data-pm-page-role']==='internal'||attrs['data-pm-auto-action'])continue;
   if(!attrs.id)throw Error('原型页面缺少稳定 id，请使用已确认的 surfaceId');
   out.push({surfaceId:attrs.id,documentId:doc.id||'',pageId:attrs['data-pm-page-id']||'',scopeTitle:attrs['data-scope']||'',systemId:attrs['data-pm-system-id']||'',parentSurfaceId:attrs['data-parent-screen']||'',kind:isPage?'page':classes.includes('drawer')?'drawer':'modal'});
  }
 }
 const keys=out.map(p=>JSON.stringify([p.documentId,p.surfaceId]));if(new Set(keys).size!==keys.length)throw Error('同一原型文档中有重复页面 id，请分别使用已确认的页面身份');return out;
}
export const samePages=(a,b)=>{const keys=s=>prototypePages(s).map(p=>JSON.stringify([p.documentId,p.surfaceId,p.scopeTitle,p.systemId,p.kind])).sort();return JSON.stringify(keys(a))===JSON.stringify(keys(b));};
export function normalizeStructure(input,{previous,bindings=[]}={}){
 if(!Array.isArray(input?.scopes)||!input.scopes.length||input.scopes.length>40)throw Error('请列出 1–40 个影响范围及其页面');
 const scopes=[],systems=[],pages=[],names=new Set(),oldScopes=previous?.scopes||[],oldPages=previous?.pages||[];
 for(const item of input.scopes){const title=str(item.title);if(!title||title.length>120||/[\r\n<>]/.test(title)||names.has(title))throw Error('影响范围名称不能为空、重复或包含标记');names.add(title);
  const old=item.id?oldScopes.find(s=>s.id===item.id):oldScopes.find(s=>s.title===title),binding=bindings.find(b=>b.scopeId===item.id||(!item.id&&b.title===title));
  if(item.id&&!old&&!binding)throw Error('影响范围 ID 不属于当前项目');const scope={id:old?.id||binding?.scopeId||'scope-'+randomUUID(),title};scopes.push(scope);
  if(!Array.isArray(item.pages)||!item.pages.length)throw Error('每个影响范围至少需要一个实际页面');
  for(const p of item.pages){const name=str(p.title),system=str(p.system)||'默认系统';if(!name||name.length>120||/[\r\n<>]/.test(name+system)||system.length>120)throw Error('页面或系统名称无效');
   let sys=systems.find(s=>s.title===system);if(!sys){sys={id:previous?.systems?.find(s=>s.title===system)?.id||'system-'+randomUUID(),title:system};systems.push(sys);}
   const old=p.id?oldPages.find(x=>x.id===p.id):oldPages.find(x=>x.scopeId===scope.id&&x.systemId===sys.id&&x.title===name);if(p.id&&!old)throw Error('页面 ID 不属于当前项目');
   const id=old?.id||'page-'+randomUUID(),surfaceId=str(p.surfaceId)||old?.surfaceId||id,sectionId=old?.sectionId||'section-'+randomUUID(),documentId=str(p.documentId)||old?.documentId||'';
   if(!safeId(surfaceId)||documentId.length>160)throw Error('页面 surfaceId 或 documentId 无效');
   pages.push({id,title:name,scopeId:scope.id,systemId:sys.id,surfaceId,documentId,sectionId,parentSurfaceId:str(p.parentSurfaceId)||old?.parentSurfaceId||'',platform:p.platform==='mobile'?'mobile':p.platform==='web'?'web':old?.platform||'web',kind:['modal','drawer'].includes(p.kind)?p.kind:'page'});
  }
 }
 for(const page of pages.filter(p=>p.kind!=='page')){const hosts=pages.filter(p=>p.kind==='page'&&p.systemId===page.systemId);if(!page.parentSurfaceId&&hosts.length===1)page.parentSurfaceId=hosts[0].surfaceId;if(!hosts.some(p=>p.surfaceId===page.parentSurfaceId))throw Error('弹窗或抽屉需要指定同系统内的宿主页面 parentSurfaceId');}
 if(pages.length>120)throw Error('本次确认最多包含 120 个页面');
 for(const key of [p=>p.id,p=>p.surfaceId,p=>JSON.stringify([p.documentId,p.surfaceId]),p=>JSON.stringify([p.scopeId,p.systemId,p.title])])if(new Set(pages.map(key)).size!==pages.length)throw Error('页面身份、地址或同一系统下的页面名称重复');
 return {id:'structure-'+randomUUID(),scopes,systems,pages};
}
export function structureDetail(plan){return plan.scopes.map(s=>'### '+s.title+'\n'+plan.systems.map(sys=>{const rows=plan.pages.filter(p=>p.scopeId===s.id&&p.systemId===sys.id);return rows.length?'- '+sys.title+'\n'+rows.map(p=>'  - '+p.title+(p.kind==='page'?'':'（'+(p.kind==='modal'?'弹窗':'抽屉')+'）')).join('\n'):'';}).filter(Boolean).join('\n')).join('\n\n')+'\n\n确认后才生成原型与对应 PRD；普通字段修改沿用该关系，不重复确认。';}
export function validateStructure(plan,prototype,prd,{requirePrd=true}={}){
 const actual=prototypePages(prototype);if(!actual.length||actual.length!==plan.pages.length)throw Error('实际原型页面数量与已确认结构不一致，请先修改并重新确认关系，不能漏页或多生成页面');
 for(const page of plan.pages){const found=actual.filter(p=>p.surfaceId===page.surfaceId&&p.documentId===(page.documentId||''));if(found.length!==1)throw Error('未找到已确认页面「'+page.title+'」，请沿用确认返回的 surfaceId / documentId');const node=found[0],scope=plan.scopes.find(s=>s.id===page.scopeId);
  if((node.pageId&&node.pageId!==page.id)||(node.scopeTitle&&node.scopeTitle!==scope.title)||(node.systemId&&node.systemId!==page.systemId)||node.kind!==page.kind||(page.kind!=='page'&&node.parentSurfaceId!==page.parentSurfaceId))throw Error('页面「'+page.title+'」的系统或影响范围归属与确认结果不一致');
  if(requirePrd&&!sectionForPage(prd,page))throw Error('页面「'+page.title+'」缺少唯一关联 PRD 章节；请在标题下保留 <!-- pm-section:'+page.sectionId+' -->');
 }
 return true;
}

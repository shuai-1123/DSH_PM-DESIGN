import {prototypeHtmlDocuments,replaceHtmlDocument} from '../runtime/mcp/prototype-documents.mjs';
import {sectionForPage} from './structure-markdown.mjs';
import {randomUUID,createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(new URL('../runtime/package.json',import.meta.url));
const {parse}=await import(pathToFileURL(require.resolve('parse5')).href);
const digest=text=>createHash('sha256').update(text).digest('hex');
const unpack=value=>{if(value.isError)throw new Error(value.content?.map(x=>x.text||'').join('\n')||'PM Design 工具失败');return JSON.parse(value.content.find(x=>x.type==='text').text);};
const result=value=>({content:[{type:'text',text:JSON.stringify(value)}]});
const schema=(properties,required)=>({type:'object',properties,required,additionalProperties:false});
export const focusedTools=[
 {name:'pm_design_read_scope',description:'Preferred for a small edit to an EXISTING saved prototype/PRD, such as adding a field. Supports native Studio independent HTML documents and reads the authored page, never the outer transport index. Reads one exact impact scope/PRD section into model context; keeps complete originals and revisions inside the plugin. Returns snapshotId and exact patchable excerpts. Does not save. If scope cannot be located unambiguously, use the complete-document workflow without widening scope.',inputSchema:schema({projectId:{type:'string'},scopeTitle:{type:'string'},pageId:{type:'string',description:'Use the confirmed page ID to target one exact page and its PRD chapter inside a multi-page impact scope.'},types:{type:'array',items:{type:'string',enum:['prototype','prd']},uniqueItems:true},queries:{type:'array',items:{type:'string'},maxItems:8},maxCharacters:{type:'integer',minimum:1000,maximum:24000}},['projectId','scopeTitle'])},
 {name:'pm_design_preview_patch',description:'Preview exact local replacements against a read_scope snapshot. Send ONLY small before/after patches, never full documents. Each before must match exactly once within the selected scope; overlapping, ambiguous or out-of-scope patches fail. The plugin builds the complete candidate and runs existing revision/scope/browser preflight. Returns candidateId and validation without saving.',inputSchema:schema({snapshotId:{type:'string'},patches:{type:'array',minItems:1,maxItems:32,items:schema({type:{type:'string',enum:['prototype','prd']},before:{type:'string',minLength:1},after:{type:'string'}},['type','before','after'])}},['snapshotId','patches'])},
 {name:'pm_design_commit_candidate',description:'After user authorization and a successful preview_patch, save that EXACT candidate by candidateId. Do not retransmit document bodies. Preserves the original preview receipt, base revisions, scope and account/session checks. A conflict requires a fresh read and patch; never advance a stale baseline.',inputSchema:schema({candidateId:{type:'string'}},['candidateId'])}
];
export function scopeRanges(type,content,title){
 if(type==='prototype'){
  if(prototypeHtmlDocuments(content))throw new Error('工作室多文档原型必须先定位真实正文，不能修改外层页面索引');
  const tree=parse(content,{sourceCodeLocationInfo:true});const found=[];
  const visit=node=>{const attrs=Object.fromEntries((node.attrs||[]).map(a=>[a.name,a.value]));if(attrs['data-scope']===title&&node.sourceCodeLocation?.endOffset){found.push({start:node.sourceCodeLocation.startOffset,end:node.sourceCodeLocation.endOffset});return;}for(const child of node.childNodes||[])visit(child);};visit(tree);
  if(!found.length)throw new Error('无法精确定位原型影响范围；请使用完整文档流程，不要扩大修改范围');
  // The same scope may own a page, overlays, and explicitly labelled supporting scripts.
  return found.sort((a,b)=>a.start-b.start);
 }
 const heading=/^(#{1,6})[ \t]+([^\r\n]+).*$/gm;const matches=[...content.matchAll(heading)];const normalize=s=>s.replace(/\*\*/g,'').replace(/^(?:[一二三四五六七八九十百]+[、.．]|\d+(?:\.\d+)*[、.．]?)[ \t]*/,'').trim();
 let selected=matches.filter(m=>normalize(m[2])===title);if(selected.length>1&&selected.filter(m=>m[1].length>1).length===1)selected=selected.filter(m=>m[1].length>1);if(selected.length!==1)throw new Error('无法唯一定位 PRD 页面章节；请使用完整文档流程');
 const h=selected[0];const next=matches.find(m=>m.index>h.index&&m[1].length<=h[1].length);return [{start:h.index,end:next?.index??content.length}];
}
export function pageRanges(type,content,page){
 if(type==='prd'){const section=sectionForPage(content,page);if(!section)throw Error('当前页面的 PRD 关联标记缺失或重复');const start=content.indexOf(section);return[{start,end:start+section.length}];}
 const found=[];const visit=node=>{const attrs=Object.fromEntries((node.attrs||[]).map(a=>[a.name,a.value]));if(attrs.id===page.surfaceId&&node.sourceCodeLocation?.endOffset){if(attrs['data-pm-page-id']&&attrs['data-pm-page-id']!==page.id)throw Error('页面身份不一致，请重新读取');found.push({start:node.sourceCodeLocation.startOffset,end:node.sourceCodeLocation.endOffset});return;}for(const child of node.childNodes||[])visit(child);};visit(parse(content,{sourceCodeLocationInfo:true}));if(found.length!==1)throw Error('不能唯一定位已确认的页面，请检查原型正文');return found;
}
export function applyExactPatches(content,ranges,patches){
 const replacements=[];
 for(const patch of patches){if(typeof patch.before!=='string'||!patch.before||typeof patch.after!=='string'||patch.after.length>1000000)throw new Error('局部补丁格式无效');
  const matches=[];let offset=0;while(offset<=content.length){const index=content.indexOf(patch.before,offset);if(index<0)break;if(ranges.some(r=>index>=r.start&&index+patch.before.length<=r.end))matches.push(index);offset=index+1;}
  if(matches.length!==1)throw new Error(matches.length?'补丁匹配不唯一，请读取更具体上下文':'补丁未在已授权范围内匹配，请重新读取；共享脚本或样式未纳入本次局部范围时应使用完整文档流程');
  const start=matches[0],end=start+patch.before.length;if(replacements.some(r=>start<r.end&&end>r.start))throw new Error('补丁范围重叠，请合并后重新预览');replacements.push({start,end,after:patch.after});
 }
 let output=content;for(const patch of replacements.sort((a,b)=>b.start-a.start))output=output.slice(0,patch.start)+patch.after+output.slice(patch.end);return output;
}
function excerpts(content,ranges,queries,max){
 const total=ranges.reduce((sum,r)=>sum+r.end-r.start,0);if(total<=max)return {complete:true,characters:total,fragments:ranges.map(r=>({...r,text:content.slice(r.start,r.end)}))};
 const windows=[];for(const range of ranges){for(const query of queries){if(!query)continue;let at=range.start;while((at=content.indexOf(query,at))>=0&&at<range.end){windows.push({start:Math.max(range.start,at-400),end:Math.min(range.end,at+query.length+1000)});at+=query.length;if(windows.length>=32)break;}}}
 const merged=[];for(const r of windows.sort((a,b)=>a.start-b.start)){const last=merged.at(-1);if(last&&r.start<=last.end)last.end=Math.max(last.end,r.end);else merged.push({...r});}
 if(!merged.length)throw new Error('目标页面较长，请通过 queries 指定字段、表格或函数名后重读，完整文件不会被截断后当作全文');
 const fragments=[];let used=0;for(const r of merged){if(used>=max)break;const end=Math.min(r.end,r.start+max-used);fragments.push({start:r.start,end,text:content.slice(r.start,end)});used+=end-r.start;}return {complete:false,characters:total,fragments,instruction:'这些是精确摘录，完整原文仍保留在插件中；不要把摘录作为完整文档提交。'};
}
export function createFocusedEditing({call,resolveStructure,now=Date.now,maxEntries=8,maxBytes=16*1024*1024,ttlMs=15*60*1000}){
 const snapshots=new Map(),candidates=new Map();const key=context=>JSON.stringify([context.identity,context.agentId]);
 function clean(){for(const map of [snapshots,candidates]){for(const [id,v]of map)if(v.expires<=now())map.delete(id);while(map.size>maxEntries)map.delete(map.keys().next().value);}}
 function get(map,id,context){const value=map.get(id);if(!value||value.expires<=now())throw new Error('局部修改凭据已过期，请重新读取和预览');if(value.context!==key(context))throw new Error('账号、工作空间或 Harness 会话与局部修改凭据不一致');return value;}
 async function execute(name,args,context){clean();if(!context?.agentId||context.agentId==='unscoped')throw new Error('局部修改必须来自已识别的 Harness 会话');
  if(name==='pm_design_read_scope'){
   const projectId=String(args.projectId||'').trim(),scopeTitle=String(args.scopeTitle||'').trim();if(!projectId||!scopeTitle)throw new Error('请指定目标项目和精确影响范围名称');const types=args.types?.length?args.types:['prototype','prd'];if(types.some(t=>!['prototype','prd'].includes(t)))throw new Error('局部修改仅支持原型和 PRD');
   const plan=args.pageId?resolveStructure?.(projectId,context):undefined,page=args.pageId?plan?.pages.find(p=>p.id===args.pageId):undefined;if(args.pageId&&(!page||!plan.scopes.some(s=>s.id===page.scopeId&&s.title===scopeTitle)))throw Error('页面不属于当前项目和影响范围，请读取已确认关系');
   const source=unpack(await call('pm_design_read_project',{projectId,types,includeStudioPages:false},context.signal,context));const documents={},views={},ranges={};let bytes=0,transport=null;
   for(const type of types){const doc=source.documents[type];if(!doc||!Number.isInteger(doc.revision))throw new Error('正式文档或版本不可用');bytes+=Buffer.byteLength(doc.content||'');if(bytes>maxBytes)throw new Error('文件超过局部修改缓存上限，请使用完整文档流程');let content=doc.content||'',storage;const authored=type==='prototype'?prototypeHtmlDocuments(content):null;
    if(authored){const matches=authored.filter(leaf=>page?leaf.id===page.documentId:leaf.title===scopeTitle||(()=>{try{return scopeRanges('prototype',leaf.html,scopeTitle).length>0;}catch{return false;}})());if(matches.length!==1)throw new Error('影响范围没有对应唯一的工作室原型文档，请核对页面绑定');const leaf=matches[0];transport={source:content,documentId:leaf.id};content=leaf.html;bytes+=Buffer.byteLength(content);if(bytes>maxBytes)throw new Error('工作室文档超过局部缓存上限，请使用完整文档流程');storage={format:'studio-documents',documentId:leaf.id,surfaceId:leaf.surfaceId};
     const allScopes=new Set();const walk=node=>{for(const a of node.attrs||[])if(a.name==='data-scope'&&a.value)allScopes.add(a.value);for(const child of node.childNodes||[])walk(child);};walk(parse(content));ranges[type]=page?pageRanges(type,content,page):leaf.title===scopeTitle&&!(leaf.aliases?.length)&&[...allScopes].every(title=>title===scopeTitle)?[{start:0,end:content.length}]:scopeRanges(type,content,scopeTitle);
    }else ranges[type]=page?pageRanges(type,content,page):scopeRanges(type,content,scopeTitle);
    documents[type]={content,revision:doc.revision};views[type]={revision:doc.revision,digest:digest(content),...(storage?{storage}:{}),...excerpts(content,ranges[type],args.queries||[],Math.min(24000,Math.max(1000,args.maxCharacters||16000)))};}
   // Bound aggregate resident source size, not just the number of snapshots.
   while([...snapshots.values(),...candidates.values()].reduce((sum,v)=>sum+(v.bytes||0),0)+bytes>maxBytes){if(snapshots.size)snapshots.delete(snapshots.keys().next().value);else if(candidates.size)candidates.delete(candidates.keys().next().value);else break;}
   while(snapshots.size>=maxEntries)snapshots.delete(snapshots.keys().next().value);const snapshotId=randomUUID();snapshots.set(snapshotId,{context:key(context),projectId,scopeTitle,documents,ranges,transport,expires:now()+ttlMs,bytes});return result({snapshotId,target:{id:projectId,name:source.project.name},scopeTitle,...(page?{page}:{}),documents:views,fullDocumentBytesKeptLocal:bytes,instruction:'这是本次局部编辑所需的当前正式版本和原文，无需再读 read_project 或重做需求分析。将全部相关补丁一次提交到 pm_design_preview_patch；当前范围外的共享代码必须走完整文档流程，不要扩大授权。'});
  }
  if(name==='pm_design_preview_patch'){
   const snapshot=get(snapshots,args.snapshotId,context);if(!Array.isArray(args.patches)||!args.patches.length||args.patches.length>32)throw new Error('请提供 1–32 个精确补丁');const documents={},baseRevisions={};
   for(const type of new Set(args.patches.map(p=>p.type))){if(!snapshot.documents[type])throw new Error('未读取该文档，不能修改');documents[type]=applyExactPatches(snapshot.documents[type].content,snapshot.ranges[type],args.patches.filter(p=>p.type===type));baseRevisions[type]=snapshot.documents[type].revision;if(documents[type]===snapshot.documents[type].content)throw new Error('补丁没有产生修改');}
   if(documents.prototype!==undefined&&snapshot.transport)documents.prototype=replaceHtmlDocument(snapshot.transport.source,snapshot.transport.documentId,documents.prototype);
   const previewArgs={projectId:snapshot.projectId,documents,baseRevisions,...(documents.prototype!==undefined?{prototypeScope:{scopes:[snapshot.scopeTitle]}}:{})};const preview=unpack(await call('pm_design_preview_import',previewArgs,context.signal,context));if(!preview.readyToImport||!preview.previewId)throw new Error('局部候选未通过正式预检');if(preview.impactScopeChanges?.length||preview.repairedImpactScopes?.length)throw new Error('局部修改不允许新增或修复影响范围，请检查候选或使用完整文档流程');
   const bytes=0; // Full candidates are already retained by the authoritative MCP receipt.
   while(candidates.size>=maxEntries)candidates.delete(candidates.keys().next().value);const candidateId=randomUUID(),expires=Math.min(now()+ttlMs,Date.parse(preview.expiresAt)||now()+ttlMs);candidates.set(candidateId,{context:key(context),projectId:snapshot.projectId,previewId:preview.previewId,expires,bytes});return result({...preview,candidateId,patchCount:args.patches.length,instruction:'已预检但尚未保存。授权后仅传 candidateId 给 pm_design_commit_candidate，不要重新发送完整文档。'});
  }
  if(name==='pm_design_commit_candidate'){
   const candidate=get(candidates,args.candidateId,context);if(candidate.saved)return candidate.saved;
   const saved=await call('pm_design_import_documents',{projectId:candidate.projectId,previewId:candidate.previewId},context.signal,context);unpack(saved);const value=unpack(saved);candidate.saved=result({...value,instruction:'已正式保存。只调用一次 pm_design_read_scope 核对本次字段，然后报告返回的版本号并结束；不要重读完整项目、重复分析或再次编辑。'});candidate.documents={};candidate.bytes=0;return candidate.saved;
  }
  throw new Error('未知局部修改工具');
 }
 return {tools:focusedTools,execute};
}

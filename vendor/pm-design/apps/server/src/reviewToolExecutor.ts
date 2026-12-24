import {randomUUID,createHash} from 'node:crypto';
import type {ReviewMaterials,ReviewRole} from '../../shared/reviewSpace.js';
import {REVIEW_TOOL_LABELS,reviewToolNames,type ReviewToolName,type ReviewToolEvidence} from '../../shared/reviewTools.js';
import {createReviewSnapshotReader} from './reviewSnapshotReader.js';
import {reviewBrowserPlan,verifyReviewPrototype} from './reviewBrowserActions.js';
import type {SearchProvider} from './xiaopSearchProvider.js';
import {xiaopPrivacy} from './xiaopPrivacy.js';
import {publicUrl} from './xiaopWeb.js';
export function publicReviewSearchQuery(value:unknown,materials:ReviewMaterials){
 if(typeof value!=='string'||!value.trim()||value.length>200||/[\r\n<>{}]|https?:|[\w.+-]+@[\w.-]+|\d{6,}|\b(?:Bearer|Basic)\b/i.test(value))throw Error('仅允许不含客户资料、编号或内部地址的通用公开关键词');
 const query=value.trim();if(xiaopPrivacy().clean(query)!==query)throw Error('搜索关键词含敏感信息，未向搜索服务发送');
 if(query.length>=16&&[materials.prd.content,materials.requirements||''].some(text=>text.includes(query)))throw Error('不能将本轮需求原文提交外部搜索，请改用简短通用关键词');
 return query;
}
export function createReviewToolExecutor(options:{role:ReviewRole;spaceId:string;materials:ReviewMaterials;signal:AbortSignal;search:SearchProvider;browser?:typeof verifyReviewPrototype;onProgress?:(text:string)=>void}){
 const materials=structuredClone(options.materials),reader=createReviewSnapshotReader(materials),evidence:ReviewToolEvidence[]=[];
 const materialDigest=createHash('sha256').update(JSON.stringify(materials)).digest('hex');
 async function execute(name:string,args:Record<string,unknown>){
  options.signal.throwIfAborted();if(!reviewToolNames(options.role).includes(name as ReviewToolName))return {ok:false,outcome:'not_authorized',error:'该角色未获此工具权限，未执行'};
  const tool=name as ReviewToolName,id=randomUUID(),record:ReviewToolEvidence={id,name:tool,label:REVIEW_TOOL_LABELS[tool],status:'success',summary:'',createdAt:new Date().toISOString(),materialDigest,prototypeRevision:materials.prototype.revision,prdRevision:materials.prd.revision};
  options.onProgress?.(record.label);let result:any;
  try{
   if(tool==='list_snapshot_pages')result=reader.list();
   else if(tool==='read_snapshot_page')result=reader.page(args);
   else if(tool==='read_snapshot_document')result=reader.document(args);
   else if(tool==='search_public_web'){
    const query=publicReviewSearchQuery(args.query,materials),count=args.count===undefined?5:args.count;if(!Number.isInteger(count)||Number(count)<1||Number(count)>5)throw Error('搜索数量应为1到5');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),26000);try{
     const response=await options.search({query,kind:'web',count:Number(count)},AbortSignal.any([options.signal,controller.signal]));
     result={query,provider:response.provider,results:response.results.filter(hit=>{try{publicUrl(hit.url);return true;}catch{return false;}}),scope:'公开搜索摘要，未阅读全文；不能替代本项目事实'};
    }finally{clearTimeout(timer);}
   }else{
    const plan=reviewBrowserPlan(args);if(!reader.list().pages.some(page=>page.id===plan.pageId&&page.kind==='screen'))throw Error('请从本轮快照中的整页开始验证，再通过真实操作打开弹窗');
    result=await (options.browser||verifyReviewPrototype)(materials.prototype.content,plan,options.spaceId,id,options.signal);
    record.screenshotId=result.screenshotId;record.status=result.outcome==='unavailable'?'unavailable':result.passed?'success':'failed';record.details=result;
   }
   if(tool==='list_snapshot_pages')record.summary=`已读取 ${result.pages.length} 个页面/弹窗的结构清单`;
   else if(tool==='read_snapshot_page')record.summary=`已读取「${result.title}」${result.part}，${result.offset}—${result.offset+result.content.length}/${result.totalCharacters}字符`;
   else if(tool==='read_snapshot_document')record.summary=`已读取${args.kind==='prd'?'PRD':'需求背景'}，${result.offset}—${result.offset+result.content.length}/${result.totalCharacters}字符`;
   else if(tool==='search_public_web'){record.summary=`公开搜索返回 ${result.results.length} 条来源`;record.details={query:result.query,provider:result.provider,sources:result.results.map((hit:any)=>({title:hit.title,url:hit.url}))};}
   else record.summary=result.passed?'本场景的操作及断言均通过':result.outcome==='unavailable'?'浏览器环境不可用，未完成验证':result.outcome==='assertion_failed'?'已执行操作，部分断言未满足':`操作未完成：${result.message||'请核对场景和控件'}`;
   evidence.push(record);return {ok:record.status==='success',evidenceId:id,materialDigest,prototypeRevision:materials.prototype.revision,prdRevision:materials.prd.revision,result};
  }catch(error){options.signal.throwIfAborted();record.status=tool==='search_public_web'&&!(error instanceof Error&&/关键词|数量|原文/.test(error.message))?'unavailable':'failed';record.summary=xiaopPrivacy().clean(error instanceof Error?error.message:'工具执行未完成').slice(0,500);evidence.push(record);return {ok:false,outcome:record.status==='unavailable'?'unavailable':'invalid_or_failed_request',error:record.summary,evidenceId:id};}
 }
 const pages=reader.list();const initial={materialDigest,prototypeRevision:materials.prototype.revision,prdRevision:materials.prd.revision,pages,prd:reader.document({kind:'prd',limit:12000}),requirements:reader.document({kind:'requirements',limit:4000}),initialPageStructures:pages.pages.filter(page=>page.kind==='screen').map(page=>reader.page({pageId:page.id,part:'structure',limit:6000})),note:'本轮完整原型保留在不可变快照中；这里只按页预读结构，不在开头堆积整份样式。每段返回nextOffset，更多结构、脚本和样式使用只读工具继续读取，未读部分不能断言缺失。'};
 return {execute,evidence,initial,materialDigest};
}

import {PROTOTYPE_BOUND_NAVIGATION} from './prototypeProgressiveDelivery.js';
import os from 'node:os';
import fs from 'node:fs';import path from 'node:path';import {parse,serialize} from 'parse5';
import type {CanvasRun,CanvasPage} from '../../shared/prototypeCanvas.js';
import {writeHtmlDocuments} from '../../shared/prototypeHtmlDocuments.js';
import {canvasSourceDocuments} from './prototypeCanvasDocumentPlan.js';
import {runMeteredAgent} from './runMeteredAgent.js';import {preparePrototypeForSave} from './prototypeSavePreparation.js';
import {createPrototypePreviewPublisher} from './prototypeProgressivePreview.js';
import {extractStreamArtifactFromText} from '../../web/src/artifactStreamParse.js';
import {HTML_STREAM_DELIVERY} from './prototypeHtmlStreamDelivery.js';
import {PROTOTYPE_VISUAL_CONTINUITY_RULE} from '../../shared/prototypeVisualStyle.js';

type Options={root:string;baseHtml:string;reference:string;imagePaths?:string[];skillForAgent?:(agent:string)=>string;userId:string;signal:AbortSignal;persist:()=>void;commit:(html:string)=>Promise<void>;generate?:typeof runMeteredAgent;validate?:typeof preparePrototypeForSave};
function pageNodes(source:string,pages:CanvasPage[]){
 const doc:any=parse(source,{sourceCodeLocationInfo:true});const found=new Map<string,any>();
 const visit=(node:any)=>{const attrs=Object.fromEntries((node.attrs||[]).map((a:any)=>[a.name,a.value]));const page=pages.find(p=>attrs.id===p.surfaceId||attrs['data-scope-id']===p.scopeId);if(page&&!found.has(page.id))found.set(page.id,node);for(const child of node.childNodes||[])visit(child);};visit(doc);return {doc,found};
}
function hasPageContent(node:any):boolean{
 if(['script','style','template'].includes(node.tagName))return false;
 if(node.nodeName==='#text')return Boolean(node.value?.trim());
 if(['input','button','select','textarea','img','svg','canvas'].includes(node.tagName))return true;
 return (node.childNodes||[]).some(hasPageContent);
}
export function isCanvasHtmlDelivery(source:string,pages:CanvasPage[]):boolean{
 const candidate=String(source||'').trim();
 if(!/^(?:<!doctype\s+html[^>]*>\s*)?<html\b/i.test(candidate))return false;
 return pageNodes(candidate,pages).found.size>0;
}
/** Accept only explicitly reported, fresh local HTML containing this run's IDs. */
export function readReportedCanvasHtml(output:string,workspace:string,pages:CanvasPage[],startedAt:number):string|null{
 const paths=new Set<string>();
 for(const match of output.matchAll(/(?:file:\/\/)?(\/(?:private\/tmp|tmp|private\/var\/folders|var\/folders)\/[^\s"'<>`]+\.html)\b/g))paths.add(match[1]);
 for(const match of output.matchAll(/["'`](\/[^"'`\n]+\.html)["'`]/g))paths.add(match[1]);
 const allowed=[workspace,os.tmpdir(),'/private/tmp','/tmp'].map(p=>{try{return fs.realpathSync(p);}catch{return path.resolve(p);}});
 for(const candidate of [...paths].slice(-8))try{
  const file=fs.realpathSync(candidate);if(!allowed.some(base=>file.startsWith(base+path.sep)))continue;
  const stat=fs.statSync(file);if(!stat.isFile()||stat.size>10*1024*1024||stat.mtimeMs<startedAt-1000)continue;
  const source=fs.readFileSync(file,'utf8');if(!/<\/html\s*>/i.test(source)||!isCanvasHtmlDelivery(source,pages))continue;
  if(pageNodes(source,pages).found.size===pages.length)return source;
 }catch{/* A reported file may not be finished yet. */}
 return null;
}
function focusedSource(source:string,page:CanvasPage,pages:CanvasPage[]){
 const {doc,found}=pageNodes(source,pages);
 for(const p of pages){const node=found.get(p.id);if(!node)continue;let cls=node.attrs.find((a:any)=>a.name==='class');if(!cls){cls={name:'class',value:'screen'};node.attrs.push(cls);}const classes=new Set(String(cls.value).split(/\s+/).filter(Boolean));if(p.id===page.id)classes.add('active');else classes.delete('active');cls.value=[...classes].join(' ');}
 return serialize(doc);
}
export function singleSessionDocument(base:string,source:string,pages:CanvasPage[]){
 const docs=canvasSourceDocuments(base),owned=new Set(pages.map(p=>p.sourceDocumentId).filter(Boolean));
 for(const d of docs)if(pages.some(p=>[p.surfaceId,p.previousSurfaceId].some(id=>id&&(d.surfaceId===id||d.aliases?.includes(id)))))owned.add(d.id);
 const target=docs.find(d=>owned.has(d.id));const aliases=[...new Set([...(target?.aliases||[]),...pages.map(p=>p.surfaceId)])];
 const document={...(target||{id:pages[0].id,surfaceId:pages[0].surfaceId,title:pages[0].title,platform:pages[0].platform}),html:source,aliases:aliases.filter(id=>id!==(target?.surfaceId||pages[0].surfaceId))};
 return writeHtmlDocuments([...docs.filter(d=>!owned.has(d.id)),document]);
}
/** One adapter invocation / CLI process for the whole batch. Pages are progress, not subprocesses. */
export async function executeSingleSessionCanvasGeneration(run:CanvasRun,options:Options){
 const agent=run.pages[0]?.agent,model=run.pages[0]?.model;if(!agent)throw Error('没有需要生成的页面');
 if(run.pages.some(p=>p.agent!==agent||p.model!==model))throw Error('同一批页面请使用同一个智能体和模型');
 const generate=options.generate||runMeteredAgent,validate=options.validate||preparePrototypeForSave;
 const root=path.join(options.root,'session');fs.mkdirSync(root,{recursive:true});const file=path.join(root,'prototype.html');
 const base=canvasSourceDocuments(options.baseHtml);const previousFile=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';
 const candidate=previousFile||(base.length===1?base[0].html:'');
 const prior=isCanvasHtmlDelivery(candidate,run.pages)?candidate:'';
 if(previousFile&&!prior)fs.renameSync(file,file+'.rejected-'+Date.now());
 if(!fs.existsSync(file))fs.writeFileSync(file,prior,{mode:0o600});
 const save=()=>{run.updatedAt=Math.max(Date.now(),run.updatedAt+1);options.persist();};
 const shownPageMarkup=new Map<string,string>();
 const preview=(source:string)=>{
  const {found}=pageNodes(source,run.pages);let changed=false;
  for(const page of run.pages){const node=found.get(page.id);
   if(!node||page.status==='saved'||!hasPageContent(node))continue;
   const location=node.sourceCodeLocation;
   const markup=source.slice(location?.startOffset,location?.endOffset);
   if(shownPageMarkup.get(page.id)===markup)continue;
   shownPageMarkup.set(page.id,markup);
   page.status='generating';page.progressPhase='streaming';page.startedAt||=Date.now();page.firstTokenAt||=Date.now();
   const html=focusedSource(source,page,run.pages);if(html!==page.html){page.html=html;page.revision++;page.previewPublishedAt=Date.now();changed=true;}
   if(node.sourceCodeLocation?.endTag){page.status='ready';page.generationEndedAt=Date.now();page.endedAt=Date.now();changed=true;}
  }
  // Show the next unfinished page as the current task without starting a new process.
  if(!run.pages.some(p=>p.status==='generating')){const next=run.pages.find(p=>p.status==='queued');if(next){next.status='generating';next.progressPhase='waiting';next.startedAt||=Date.now();changed=true;}}
  if(changed)save();
 };
 const publisher=createPrototypePreviewPublisher({allowStandalone:true,completeRegions:true,intervalMs:200,onSource:source=>{if(!isCanvasHtmlDelivery(source,run.pages))return;const draft=path.join(root,'preview.html');fs.writeFileSync(draft+'.tmp',source,{mode:0o600});fs.renameSync(draft+'.tmp',draft);preview(source);},emit:()=>{}});
 let full='',reportedTools='';let lastFile=prior;
 const inspectFile=()=>{try{
  let source=fs.readFileSync(file,'utf8');
  const reported=readReportedCanvasHtml(full+'\n'+reportedTools,root,run.pages,run.createdAt);
  if(reported&&reported!==source){source=reported;fs.writeFileSync(file+'.handoff.tmp',source,{mode:0o600});fs.renameSync(file+'.handoff.tmp',file);}
  if(source===lastFile)return;lastFile=source;
  if(isCanvasHtmlDelivery(source,run.pages))preview(source);
 }catch{/* File may be in an atomic write. */}};
 const finalFile=path.join(root,'prototype.final.html');
 // A previous attempt may have left a final file that this invocation did not deliver.
 if(agent==='hermes')fs.rmSync(finalFile,{force:true});
 const deliveryController=new AbortController();
 const generationSignal=AbortSignal.any([options.signal,deliveryController.signal]);
 let delivered='';
 const inspectDelivery=()=>{
  inspectFile();
  if(agent!=='hermes'||delivered||options.signal.aborted)return;
  try{
   const stat=fs.lstatSync(finalFile);
   if(!stat.isFile()||stat.size>10*1024*1024)return;
   delivered=fs.readFileSync(finalFile,'utf8');
  }catch{return;}
  if(delivered)deliveryController.abort();
 };
 const fileTimer=setInterval(inspectDelivery,300);
 try{
  options.signal.throwIfAborted();run.peakActive=Math.max(run.peakActive,1);run.status='running';const first=run.pages.find(p=>!['ready','saved'].includes(p.status));if(first){first.status='generating';first.progressPhase='connecting';first.startedAt=Date.now();}save();
  const prompt=[PROTOTYPE_VISUAL_CONTINUITY_RULE,PROTOTYPE_BOUND_NAVIGATION,
   '通过消息交付完整可执行的 prototype artifact。支持文件写入的智能体也可将完整 HTML 写入 '+file+'。生成器、diff、日志和口头说明不算交付。', '你在一个进程、一个会话内完成整批原型。下列页面只是进度节点，不要为每页另开任务，不重复绘制已完成页面。',
   agent==='hermes'?[
    '【Hermes 原型交付】完整 HTML、CSS、JS 和必要依赖写好后，将最终文件先写至 '+finalFile+'.tmp，再原子重命名至 '+finalFile+'，交给宿主校验并保存。',
    '提交最终文件即结束任务。宿主负责校验与保存，无需事后调用 Chrome、截图或重复重写候选。'
   ].join('\n'):'',
   '输出同一份完整、自包含 HTML；只在同端且有实际业务关系的菜单页之间共享本端菜单和顶栏，Web 与移动端各自拥有独立布局框架，跨端页面通过外层目录切换。所有页面保留各自需要的样式和脚本。每个业务页面使用独立 section.screen，id 与下表 surfaceId 一致，data-scope-id 与 scopeId 一致；默认入口使用 active 类，真实导航负责切换 active。',
   '同端公共视觉只定义一次，跨端只共享 Skill 允许的品牌变量，不共用导航外壳；后续页面 CSS 使用页面前缀，不能覆盖已经完成页面或自行切换主题。完整上下文中的样式 Skill 与用户本次明确视觉要求优先。',
   '保留已有正确内容和已完成页面，只补齐尚未完成的页面与本轮明确修改。不要输出思考、方案示例、占位页面或多份候选。',
   '【全部页面与当前状态】',JSON.stringify(run.pages.map(p=>({surfaceId:p.surfaceId,scopeId:p.scopeId,title:p.title,status:p.status,platform:p.platform}))),
   '【本轮原始要求】',run.brief,'【所选 Skill】',options.skillForAgent?.(agent)||'','【完整对话与业务上下文】',options.reference,
   prior?'【现有完整 HTML / 未完成草稿，保留正确部分】\n'+prior:'',HTML_STREAM_DELIVERY].filter(Boolean).join('\n');
  // Never perform an automatic second invocation after a failed candidate.
  try{for await(const event of generate({agent:agent as any,model,kind:'prototype',brief:run.brief,prompt,cwd:root,streamOnly:true,structuredUi:true,reasoningMode:'light',...(agent==='codex'?{nativeConversation:{workspace:root}}:{}),signal:generationSignal,imagePaths:options.imagePaths,timeoutMs:3_600_000},options.userId,run.id+':session:'+String(run.resumeCount||0))){
   if(event.type==='tool'){
    reportedTools=(reportedTools+'\n'+event.tool.title).slice(-64000);
    if(agent==='hermes'&&event.tool.status==='completed')inspectDelivery();
   }
   if(delivered)break;
   if(['tool','thinking','agent_message'].includes(event.type)){
    const active=run.pages.find(p=>p.status==='generating');
    const phase=event.type==='tool'?'preparing':'planning';
    if(active&&active.progressPhase!==phase){active.progressPhase=phase;save();}
   }
   if(event.type==='tick'){
    const active=run.pages.find(p=>p.status==='generating');
    if(active?.progressPhase==='connecting'){active.progressPhase='waiting';save();}
   }
   if(event.type==='delta'){full+=event.text;publisher.pushText(full);}
   else if(event.type==='artifact'){full=event.content;publisher.pushText(full);}
   else if(event.type==='error')throw Error(event.message||'生成失败');
  }}catch(error){if(!delivered)throw error;}
  publisher.close();inspectDelivery();options.signal.throwIfAborted();
  const fromReply=extractStreamArtifactFromText(full,'prototype')?.content||full;
  const fromFile=fs.readFileSync(file,'utf8');
  const source=delivered||(isCanvasHtmlDelivery(fromReply,run.pages)?fromReply
    :fromFile!==prior&&isCanvasHtmlDelivery(fromFile,run.pages)?fromFile:'');
  if(delivered&&!isCanvasHtmlDelivery(delivered,run.pages))throw Error('最终交付文件不是本次任务的 HTML，草稿已保留');
  if(!source)throw Error('未收到可运行的页面 HTML：智能体仅返回说明、生成代码或页面标识不匹配。原有文档未修改，诊断草稿已保留。');
  if(!/<\/html\s*>/i.test(source))throw Error('整批原型尚未交付完整 HTML，草稿已保留');
  const {found}=pageNodes(source,run.pages);const missing=run.pages.filter(p=>!found.has(p.id));if(missing.length)throw Error('尚未交付页面：'+missing.map(p=>p.title).join('、'));
  const empty=run.pages.filter(p=>!hasPageContent(found.get(p.id)));
  if(empty.length)throw Error('尚未交付页面正文：'+empty.map(p=>p.title).join('、'));
  // A literal click handler cannot work without any script that defines its function.
  const {doc}=pageNodes(source,run.pages);
  const hasScript=(node:any):boolean=>node.tagName==='script'
   ? !node.attrs?.some((a:any)=>a.name==='type' && /json/i.test(a.value))
   : (node.childNodes||[]).some(hasScript);
  const hasCustomHandler=(node:any):boolean=>node.attrs?.some((a:any)=>
   /^on/i.test(a.name) && /^(?:return\s+)?(?:openM|openD|pickRole|goto)\s*\(/.test(a.value.trim()))
   || (node.childNodes||[]).some(hasCustomHandler);
  if(hasCustomHandler(doc)&&!hasScript(doc))throw Error('原型按钮引用了交互函数，但未交付脚本。草稿已保留。');
  preview(source);run.status='validating';save();await validate(source,{preserveSource:true,validationMode:'scope',surfaceIds:run.pages.map(p=>p.surfaceId),signal:options.signal});options.signal.throwIfAborted();
  await options.commit(singleSessionDocument(options.baseHtml,source,run.pages));run.status='saved';for(const p of run.pages){p.status='saved';p.html=source;p.revision++;p.endedAt=Date.now();}save();
 }catch(error){publisher.close();run.status=options.signal.aborted?'cancelled':'failed';run.error=error instanceof Error?error.message:String(error);for(const p of run.pages)if(['generating','validating'].includes(p.status))p.status=options.signal.aborted?'cancelled':'failed';save();}finally{clearInterval(fileTimer);}
}

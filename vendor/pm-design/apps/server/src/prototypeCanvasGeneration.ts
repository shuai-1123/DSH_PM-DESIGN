import {executeSingleSessionCanvasGeneration} from './prototypeCanvasSingleSession.js';
import {PROTOTYPE_VISUAL_CONTINUITY_RULE} from '../../shared/prototypeVisualStyle.js';
import {prototypeVisualReferences} from './prototypeVisualStyleReference.js';
import {prototypeGenerationBusinessRule} from './prototypeBusinessPreparation.js';
import {prototypeDesignSupplement} from './prototypeDesignSupplement.js';
import {PROTOTYPE_NAVIGATION_RULE} from './prototypeNavigationPolicy.js';
import {canvasSourceDocuments,commitCanvasHtmlDocuments} from './prototypeCanvasDocumentPlan.js';
import {writeHtmlDocuments} from '../../shared/prototypeHtmlDocuments.js';
import{prepareDirectHtmlPage}from'./prototypeDirectHtmlPage.js';
import fs from 'node:fs';
import path from 'node:path';
import type { CanvasRun, CanvasPage } from '../../shared/prototypeCanvas.js';
import { createPrototypePreviewPublisher } from './prototypeProgressivePreview.js';
import { restoredCanvasPage } from './prototypeCanvasCompose.js';
import { extractStreamArtifactFromText } from '../../web/src/artifactStreamParse.js';
import { isApiProvider } from '../../shared/apiProviders.js';
import { runMeteredAgent } from './runMeteredAgent.js';
import { preparePrototypeForSave } from './prototypeSavePreparation.js';
import { HTML_STREAM_DELIVERY } from './prototypeHtmlStreamDelivery.js';
import { PROGRESSIVE_PROTOTYPE_DELIVERY, PROTOTYPE_BOUND_NAVIGATION } from './prototypeProgressiveDelivery.js';
export async function executeCanvasGeneration(run: CanvasRun, options: {
    root: string;
    baseHtml: string;
    reference: string;
    imagePaths?:string[];
    skillForAgent?: (agent:string)=>string;
    userId: string;
    signal: AbortSignal;
    persist: () => void;
    commit: (html: string) => Promise<void>;
    generate?: typeof runMeteredAgent;
    validate?: typeof preparePrototypeForSave;
}) {
    if(run.executionMode==='single-session')return executeSingleSessionCanvasGeneration(run,options);
    const generate = options.generate || runMeteredAgent, validate = options.validate || preparePrototypeForSave;
    fs.mkdirSync(options.root,{recursive:true});
    const contextFile=path.join(options.root,'CONTEXT.md');
    const skills=Object.fromEntries([...new Set(run.pages.map(page=>page.agent))].map(agent=>[agent,options.skillForAgent?.(agent)||'']));
    const sharedContext=['本轮唯一共享上下文。各页 TASK 仅定义当前页任务；不得拼接其它页面 TASK。','【本轮交付页面清单（不是业务菜单，跨端切换由外层目录承担）】',JSON.stringify(run.pages.map(page=>({title:page.title,platform:page.platform,surfaceId:page.surfaceId,documentId:page.sourceDocumentId||page.id}))), '【原始要求】',run.brief,'【所选 Skill】',JSON.stringify(skills),'【业务与对话上下文】',options.reference].join('\n');
    // One canonical AI context per batch. Resumption replaces the same snapshot,
    // never concatenates the N page-specific task files into a larger history.
    if(!fs.existsSync(contextFile)||fs.readFileSync(contextFile,'utf8')!==sharedContext)fs.writeFileSync(contextFile,sharedContext,{mode:0o600});

    const visualReferences=prototypeVisualReferences(options.baseHtml);
    for(const page of run.pages)if(['ready','saved'].includes(page.status)&&page.html&&!visualReferences[page.platform])visualReferences[page.platform]=prototypeVisualReferences(page.html)[page.platform];
    const sharedSources=new Map(canvasSourceDocuments(options.baseHtml).map(d=>[d.id,d.html]));
    for(const page of [...run.pages].sort((a,b)=>(a.endedAt||0)-(b.endedAt||0)))if(page.sourceDocumentId&&['ready','saved'].includes(page.status))sharedSources.set(page.sourceDocumentId,page.html);
    let active = 0, index = 0, validation = Promise.resolve();
    const save = () => { run.updatedAt = Math.max(Date.now(),run.updatedAt+1); options.persist(); };
    const validateOne = (html: string, surfaceId?: string) => { const next = validation.catch(() => { }).then(() => validate(html, { preserveSource: true, validationMode: 'scope', ...(surfaceId ? { surfaceIds: [surfaceId] } : {}), signal: options.signal })).then(() => { }); validation = next; return next; };
    const work = async (page: CanvasPage) => {
        const root = path.join(options.root, page.id);
        fs.mkdirSync(root, { recursive: true });
        const file = path.join(root, 'prototype.html');
        const existingDocument=page.sourceDocumentId?sharedSources.get(page.sourceDocumentId):undefined;
        if(existingDocument!==undefined&&!page.html)fs.writeFileSync(file,existingDocument);
        else if(!fs.existsSync(file))fs.writeFileSync(file,page.html||'');
        page.startedAt = Date.now();
        page.firstTokenAt=undefined;page.firstComponentAt=undefined;page.firstProgressAt=undefined;page.generationEndedAt=undefined;page.connectionAt=undefined;page.sessionReadyAt=undefined;page.turnStartedAt=undefined;page.renderMode='html';
        page.status = 'generating';page.progressPhase='connecting';
        save();
        const pageContract={...page};
        const streamedHtml=page.operation!=='modify'||page.agent==='codex'||isApiProvider(page.agent);
        const draft=fs.readFileSync(file,'utf8')||page.html;
        const visualSource=visualReferences[page.platform];
        if(visualSource)fs.writeFileSync(path.join(root,'VISUAL_REFERENCE.html'),visualSource,{mode:0o600});
        const visualDirective=PROTOTYPE_VISUAL_CONTINUITY_RULE+(visualSource?'\n【同端已有视觉基准】先读取只读 VISUAL_REFERENCE.html；仅复用视觉，不复制其业务或修改其它范围。':'');
        const contextDirective='本轮唯一共享上下文文件：'+contextFile+'。原需求、对话和 Skill 均保存在这一份只读快照中，不拼接其它页面 TASK。';
        const task = [page.sourceDocumentId?'【在现有系统新增页面】prototype.html 是当前系统的完整 HTML（包含本轮前面已完成的页面）。在此完整文件内新增页面及必要交互，仅确认属于业务菜单的页面才新增菜单入口；保留原有页面、样式、脚本、弹窗和依赖。交付必须是更新后的同一份完整 HTML，不得只交付新增页或另起独立系统。影响范围仅为导航目录和 PRD 关联，本次新增导航目标 id='+page.surfaceId+'。':'',draft?(page.sourceDocumentId?'当前系统完整 HTML：\n':'继续本页未完成的工作，保留已有正确内容。下面是上轮局部草稿（不是正式成品）：\n')+draft:'','你是 PM Design 的独立页面生成 Agent。只完成分配页面，不编辑其它工作目录或正式数据库。', `页面：${page.title}；根节点 id=${page.surfaceId}；data-scope-id=${page.scopeId}；端类型=${page.platform}。`, PROTOTYPE_NAVIGATION_RULE, visualDirective, PROTOTYPE_BOUND_NAVIGATION, prototypeGenerationBusinessRule(run.brief), '宿主负责保存、版本与绑定保护，不进行外观验收；不要探测浏览器服务或创建模拟 DOM 测试。只生成本页必要内容，不扩展用户未要求的导出、弹窗和功能。', contextDirective, page.operation==='modify'?'本轮修改已有页面：以参考中的原页面为基础完成本轮要求，保留未涉及的业务内容和交互；保持分配的页面身份，不得新增重复副本。保留原页面仍在使用的元素 ID，使已有公共脚本继续生效；新增元素使用本页前缀。':'本轮新增页面：直接生成真实 HTML，宿主按实际页面同步影响范围绑定，不按预设根 ID 验收。',  '直接输出完整 HTML/CSS/JS；保留实际页面结构、独立弹窗、模板和公共依赖，不需要为了宿主包装成指定组件或匹配根节点。', prototypeDesignSupplement({task:run.brief+'\n'+page.title,creating:page.operation!=='modify',mobile:page.platform==='mobile'}), '页面视觉完全依据所选 Skill、截图和原始要求，由你编写真实 HTML/CSS；不要套宿主默认主题、编造额外业务或导入远程脚本。示例数据须明确标注。', streamedHtml?HTML_STREAM_DELIVERY:PROGRESSIVE_PROTOTYPE_DELIVERY, streamedHtml?'只输出本页完整 HTML artifact，不声称已经保存正式版本。':'文件型执行器直接编辑当前目录 prototype.html，逐步落盘。仅修改本页。完成后不声称已保存正式版本。'].join('\n');
        fs.writeFileSync(path.join(root, 'TASK.md'), task);
        const modelTask=streamedHtml?task.replace(contextDirective,'本轮唯一共享上下文：\n'+sharedContext)+(visualSource?'\n【只读同端视觉基准 HTML/CSS】\n'+visualSource:''):task;
        let fragments: {
            fragment: string;
            html: string;
        } | undefined, lastError = '';
        for (let attempt = 0; attempt < 2 && !options.signal.aborted; attempt++) {
            page.attempts=attempt+1;page.generationEndedAt=undefined;
            const pub = createPrototypePreviewPublisher({ sourcePath: streamedHtml ? undefined : file, intervalMs:streamedHtml?200:800, allowStandalone: true, completeRegions:true,onSource:streamedHtml?source=>{const temp=file+'.tmp';fs.writeFileSync(temp,source,{mode:0o600});fs.renameSync(temp,file);}:undefined, emit: e => {
                    page.previewPublishedAt=Date.now();if(!page.firstComponentAt)page.firstComponentAt=Date.now();page.progressPhase='streaming';
                    page.html = String(e.html);
                    page.revision++;
                    save();
                } });
            let full = '';
            try {
                active++;
                run.peakActive = Math.max(run.peakActive, active);
                save();
                try {
                    for await (const e of generate({ agent: page.agent as any, model: page.model, kind: 'prototype', brief: run.brief, prompt: modelTask + (attempt ? '\n上次候选未通过，请保留正确部分并修复：' + lastError : ''), cwd: root, directSourceWorkspace: !streamedHtml, streamOnly: true,...(streamedHtml?{structuredUi:true,reasoningMode:'light' as const}:{}),...(page.agent==='codex'?{nativeConversation:{workspace:root}}:{}), signal: options.signal,imagePaths:options.imagePaths, timeoutMs: 600000 }, options.userId, run.id + ':resume' + (run.resumeCount||0) + ':' + page.id + ':' + attempt)) {
                        if (e.type === 'delta') {
                            if(!page.firstTokenAt){page.firstTokenAt=Date.now();page.progressPhase='streaming';save();}
                            full += String(e.text || '');
                            pub.pushText(full);
                        }
                        if(e.type==='connection'&&page.progressPhase==='connecting'){page.connectionAt=Date.now();page.progressPhase='preparing';save();}
                        if(e.type==='session'){page.sessionReadyAt=Date.now();page.progressPhase='waiting';save();}
                        if(e.type==='thinking'&&!page.firstTokenAt&&page.progressPhase!=='planning'){page.firstProgressAt=Date.now();page.progressPhase='planning';save();}
                        if(e.type==='tool'&&!streamedHtml&&page.progressPhase!=='writing'){page.progressPhase='writing';save();}
                        if (e.type === 'artifact'){full = String(e.content || full);pub.pushText(full);}
                        if (e.type === 'error')
                            throw Error(e.message || 'Agent 执行失败');
                    }
                }
                finally {
                    active--;
                }
                options.signal.throwIfAborted();page.generationEndedAt=Date.now();
                pub.pushText(full);
                pub.close();
                let raw = fs.readFileSync(file, 'utf8');
                const delivered=extractStreamArtifactFromText(full,'prototype')?.content||'';
                if(delivered.trim()&&(streamedHtml||raw===draft||!raw.trim())){raw=delivered;if(streamedHtml)fs.writeFileSync(file,raw);}
                const preparedPage=prepareDirectHtmlPage(raw,pageContract);if(page.operation==='modify'&&page.surfaceId!==preparedPage.surfaceId)page.previousSurfaceId=page.surfaceId;page.surfaceId=preparedPage.surfaceId;fragments=preparedPage;
                page.status = 'validating';
                save();
                await validateOne(fragments.html, page.surfaceId);page.validationEndedAt=Date.now();
                page.html = fragments.html;
                if(!visualReferences[page.platform])visualReferences[page.platform]=prototypeVisualReferences(fragments.html)[page.platform];
                if(page.sourceDocumentId)sharedSources.set(page.sourceDocumentId,fragments.html);
                page.revision++;
                page.status = 'ready';
                page.error = undefined;
                page.endedAt = Date.now();
                save();
                return fragments;
            }
            catch (error) {
                lastError = error instanceof Error ? error.message : String(error);
                fragments = undefined;
                if (options.signal.aborted)
                    break;
                page.status = attempt ? 'failed' : 'generating';
                page.progressPhase=attempt?'failed':'repairing';page.lastAttemptError=lastError;
                page.error = attempt ? lastError : undefined;
                save();
            }
            finally {
                const fileDraft=fs.readFileSync(file,'utf8'),streamDraft=extractStreamArtifactFromText(full,'prototype');
                pub.pushText(!streamDraft&&fileDraft.trim()&&fileDraft!==draft?'<artifact type="prototype">'+fileDraft+'</artifact>':full);pub.close();
                if(!fileDraft.trim()&&full.trim())fs.writeFileSync(file,streamDraft?.content||full);
            }
        }
        page.status = options.signal.aborted ? 'cancelled' : 'failed';
        page.error = lastError || '已取消';
        page.endedAt = Date.now();
        save();
        return null;
    };
    const results = new Map<string, {
        fragment: string;
        html: string;
    }>();
    for(const page of run.pages){
        if(!['ready','saved'].includes(page.status))continue;
        try{const restored=restoredCanvasPage(page);results.set(page.id,restored);}
        catch(error){if(options.signal.aborted)break;page.status='queued';page.error=error instanceof Error?error.message:String(error);save();}
    }
    // With no authored baseline, finish one page before other pages of that
    // platform start choosing visual rules. Existing baselines keep the pool parallel.
    const needsBaseline=new Set(run.pages.filter(page=>!visualReferences[page.platform]&&run.pages.filter(other=>other.platform===page.platform).length>1).map(page=>page.platform));
    for(const platform of needsBaseline){
        if(options.signal.aborted)break;
        const seed=run.pages.find(page=>page.platform===platform&&!results.has(page.id));
        if(!seed)continue;
        try{const value=await work(seed);if(value)results.set(seed.id,value);}
        catch(error){seed.status=options.signal.aborted?'cancelled':'failed';seed.error=error instanceof Error?error.message:String(error);save();}
    }
    const pendingPages=run.pages.filter(page=>!results.has(page.id)&&(!needsBaseline.has(page.platform)||Boolean(visualReferences[page.platform]))&&page.status!=='failed');
    await Promise.all(Array.from({ length: Math.min(run.pages.some(page=>page.sourceDocumentId)?1:run.concurrency, pendingPages.length) }, async () => {
        while (index < pendingPages.length && !options.signal.aborted) {
            const page = pendingPages[index++];
            try {
                const value = await work(page);
                if (value)
                    results.set(page.id, value);
            }
            catch (error) {
                page.status = options.signal.aborted ? 'cancelled' : 'failed';
                page.error = error instanceof Error ? error.message : String(error);
                page.endedAt = Date.now();
                save();
            }
        }
    }));
    if (options.signal.aborted) {
        run.status = 'cancelled';
        for (const p of run.pages)
            if (['generating', 'validating'].includes(p.status))
                p.status = 'cancelled';
        save();
        return;
    }
    if (results.size !== run.pages.length) {
        run.status = 'failed';
        const failed=run.pages.find(page=>page.status==='failed');
        run.error = '部分页面生成或校验失败。'+(failed?.error?failed.title+'：'+(failed.error.includes('E2BIG')?'执行上下文过长，未能启动智能体':failed.error.slice(0,300))+'。':'')+'草稿已保留，正式原型和绑定未改动；可继续生成未完成页面。';
        save();
        return;
    }
    try {
        run.status = 'validating';
        save();
        const combined=writeHtmlDocuments(commitCanvasHtmlDocuments(options.baseHtml,run.pages,results));
        await validateOne(combined);
        options.signal.throwIfAborted();
        await options.commit(combined);
        run.status = 'saved';
        for (const page of run.pages)
            page.status = 'saved';
        try {
            save();
        }
        catch (error) {
            console.warn('[prototype-canvas] accepted snapshot already committed', error);
        }
    }
    catch (error) {
        run.status = options.signal.aborted ? 'cancelled' : 'failed';
        run.error = error instanceof Error ? error.message : String(error);
        save();
    }
}

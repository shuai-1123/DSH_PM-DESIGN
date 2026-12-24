import {agentFailureMessage} from "../../../shared/agentFailureMessage";
import { memo, useEffect, useMemo, useState } from 'react';
import type { CanvasPage } from '../../../shared/prototypeCanvas';
import { buildProgressivePrototypeDocument } from '../../../shared/prototypeProgressivePreview';
import { buildPrototypePreviewDocument, PROTOTYPE_PREVIEW_SANDBOX } from '../prototypePreviewDocument';
const phaseNames:Record<string,string>={repairing:'正在自动修复页面组件',connecting:'连接智能体',preparing:'正在准备页面内容',waiting:'等待模型输出',planning:'模型规划中',streaming:'实时生成中',writing:'正在生成页面'};
const labels: Record<string, string> = { queued: '等待生成', generating: '正在生成', validating: '正在校验', ready: '待统一保存', saved: '已保存', failed: '生成失败', cancelled: '已停止' };
export const PrototypeCanvasPage=memo(function PrototypeCanvasPage({page,formalHtml,interactive,viewport}:{
    page:CanvasPage;
    formalHtml:string;
    interactive:boolean;
    viewport?:{width:number;height:number};
}) {
    const [clock,setClock]=useState(Date.now());useEffect(()=>{if(page.status!=='generating')return;const timer=setInterval(()=>setClock(Date.now()),1000);return()=>clearInterval(timer);},[page.status]);
    const elapsed=page.status==='generating'?Math.max(0,Math.floor((clock-(page.startedAt||clock))/1000)):null;
    const phase=page.status==='generating'?(page.progressPhase==='connecting'&&(elapsed||0)>=5?'等待首个页面输出':phaseNames[page.progressPhase||'']||'正在生成'):labels[page.status];
    const mobile=page.platform==='mobile',designWidth=mobile?375:1280,designHeight=mobile?844:viewport?800:900;
    const scale=viewport?Math.max(.05,Math.min(1,Math.max(0,viewport.width-2)/designWidth,Math.max(0,viewport.height-72)/designHeight)):(mobile?290:560)/designWidth;
    const width=viewport?designWidth*scale:mobile?290:560,height=viewport?designHeight*scale:mobile?650:394;
    const formal=useMemo(()=>page.status==='saved'&&page.html?buildPrototypePreviewDocument(formalHtml.includes(`id="${page.surfaceId}"`)?formalHtml:page.html,{screenId:page.surfaceId,respectAuthorStyles:true}):'',[page.status,page.html,formalHtml,page.surfaceId]);
    const saved=page.status==='saved';
    const draft=useMemo(()=>!saved&&page.html?buildProgressivePrototypeDocument(page.html,{surfaceId:page.surfaceId,scopeId:page.scopeId}):null,[saved,page.html,page.surfaceId,page.scopeId]);
    return <article className={`canvas-page-sheet status-${page.status}`} style={{ width:width+2 }} data-page-id={page.id} data-status={page.status}>
 <header className="canvas-page-title"><span><strong>{page.title}</strong><small>{page.agent || '原型'}{page.model ? ' · ' + page.model : ''}</small></span><span className="canvas-page-state"><span className="canvas-page-phase">{page.unbound?'未绑定':phase}</span>{elapsed!==null&&<span className="canvas-page-elapsed"> · {elapsed}s</span>}{page.status==='generating'&&page.html&&(!page.previewPublishedAt||page.previewPublishedAt<(page.startedAt||0))?' · 上次草稿':''}</span></header>
 <div className="canvas-page-viewport nodrag nopan nowheel" style={{ width, height, overflow: 'hidden', pointerEvents: interactive&&saved ? 'auto' : 'none' }}>
 {(!page.html||page.status==='failed'||page.status==='cancelled') && <div className="canvas-page-wait">{page.status==='generating'&&<span className="canvas-page-pulse"/>}<strong>{page.title}</strong><p>{page.error ? agentFailureMessage(page.error) : labels[page.status]}</p></div>}
 {saved ? <iframe className="canvas-formal-frame" title={page.title + ' · 交互预览'} sandbox={PROTOTYPE_PREVIEW_SANDBOX} referrerPolicy="no-referrer" srcDoc={formal} style={{ width: designWidth, height: designHeight, transform: `scale(${scale})`, transformOrigin: 'top left' }}/> : draft && !['failed','cancelled'].includes(page.status) ? <iframe className="canvas-draft-frame" title={page.title+' · 草稿预览'} sandbox="" referrerPolicy="no-referrer" srcDoc={draft} style={{width:designWidth,height:designHeight,transform:`scale(${scale})`,transformOrigin:'top left'}}/> : null}

 </div>{page.error && <p className="canvas-page-error">{agentFailureMessage(page.error)}</p>}
 </article>;
});

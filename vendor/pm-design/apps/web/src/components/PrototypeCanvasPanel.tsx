import {agentFailureMessage} from "../../../shared/agentFailureMessage";
import {ScopeDirectoryHandle} from './ScopeDirectoryHandle';
import {ScopeDeleteIcon} from './ScopeDeleteIcon';
import type {ChatPrototypeFocus} from '../chatPrototypeDirectory';
import {canvasPagePositions,focusedCanvasViewport} from '../prototypeCanvasLayout';
import {ScaledPrototypeFrame,PrototypeLoadingIllustration} from './ScaledPrototypeFrame';
import {useCanvasLive,newerCanvasRun,publishCanvasRun} from '../prototypeCanvasLive';
import { canvasFormalPages,canvasPreviewPages,canvasPreviewHtml,canvasScopeDirectoryPages } from '../prototypeCanvasPages';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ReactFlow, Background, ReactFlowProvider, useReactFlow, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { api, apiUrl, getToken } from '../api';
import { parsePrototypeSurfaces } from '../impactScope';
import type { ScopeBindingOverride } from '../impactScope';
import type { PrototypeProgressivePreview } from '../../../shared/prototypeProgressivePreview';
import { type CanvasRun, type CanvasPage } from '../../../shared/prototypeCanvas';
import { PrototypeCanvasPage } from './PrototypeCanvasPage';
type PageData = {
    page: CanvasPage;
    formalHtml: string;
    interactive: boolean;
};
type PageNode = Node<PageData>;
const PageRenderer = ({ data }: NodeProps<PageNode>) => <PrototypeCanvasPage {...data}/>;
const nodeTypes = { page: PageRenderer };
type Props = {
    active?: boolean;
    embedded?: boolean;
    hideToolbar?:boolean;
    generating?: boolean;
    projectId: string;
    threadId?:string|null;
    html: string;
    bindings: ScopeBindingOverride[];
    livePreview?: PrototypeProgressivePreview | null;
    canEdit: boolean;
    onClose: () => void;
    onEditPage: (scopeId: string) => void;
    onSaved: () => void;
    onScopeSelect?:(focus:ChatPrototypeFocus|null)=>void;
    onDeleteScope?: (scopeId:string)=>Promise<void>;
};
export function PrototypeCanvasPanel(props: Props) { return <ReactFlowProvider><Canvas {...props}/></ReactFlowProvider>; }
function Canvas({ active = true, embedded = false, hideToolbar = false, generating = false, projectId, threadId, html, bindings, livePreview, canEdit, onClose, onEditPage, onSaved, onDeleteScope, onScopeSelect }: Props) {
    const [run,setRun]=useState<CanvasRun|null>(null),[error,setError]=useState('');
    const interactive=true;
    const [selectedPageId,setSelectedPageId]=useState('');
    const [directoryCollapsed,setDirectoryCollapsed]=useState(false);const directoryId=useId();
    const [resuming,setResuming]=useState(false);
    const [deletingScope,setDeletingScope]=useState('');
    const completedSelection=useRef('');
    const stageRef=useRef<HTMLDivElement|null>(null);
    const [stageSize,setStageSize]=useState({width:0,height:0});
    useEffect(()=>{const stage=stageRef.current;if(!stage)return;const observer=new ResizeObserver(()=>{const {width,height}=stage.getBoundingClientRect();setStageSize(previous=>previous.width===width&&previous.height===height?previous:{width,height});});observer.observe(stage);return()=>observer.disconnect();},[]);
    const liveCanvas=useCanvasLive(projectId,active);
    const [positions, setPositions] = useState<Record<string, {
        x: number;
        y: number;
    }>>({});
    const lastSaved = useRef(''), animatedRun=useRef('');
    const savedCallback = useRef(onSaved);
    savedCallback.current = onSaved;
    const flow = useReactFlow();
    const fittedPages=useRef("");
    useEffect(()=>{if(liveCanvas&&(!threadId||liveCanvas.threadId===threadId))setRun(previous=>newerCanvasRun(previous,liveCanvas));},[liveCanvas,threadId]);
    useEffect(()=>{if(run?.status==='saved'&&lastSaved.current!==run.id){lastSaved.current=run.id;savedCallback.current();}},[run?.status,run?.id]);
    useEffect(()=>{if(!active||!run||!['running','validating'].includes(run.status))return;const abort=new AbortController();void(async()=>{try{const response=await fetch(apiUrl(`/api/projects/${projectId}/prototype-canvas/${run.id}/events`),{headers:{Authorization:'Bearer '+getToken()},signal:abort.signal});if(!response.ok||!response.body)return;const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';while(!abort.signal.aborted){const value=await reader.read();if(value.done)break;buffer+=decoder.decode(value.value,{stream:true});const parts=buffer.split('\n\n');buffer=parts.pop()||'';for(const part of parts){const line=part.split('\n').find(line=>line.startsWith('data: '));if(line){const event=JSON.parse(line.slice(6));if(event.canvas)publishCanvasRun(event.canvas);}}}}catch{/* Snapshot polling recovers transport interruption. */}})();return()=>abort.abort();},[projectId,run?.id,run?.resumeCount,active]);
    useEffect(() => {
        if(!active)return;
        let alive = true, delay = 5000, timer: ReturnType<typeof setTimeout>;
        const poll = async () => {
            try {
                const value = await api<{
                    run: CanvasRun | null;
                }>(`/api/projects/${projectId}/prototype-canvas${threadId?'?threadId='+encodeURIComponent(threadId):''}`);
                if (!alive)
                    return;
                if(value.run&&["running","validating"].includes(value.run.status))animatedRun.current=value.run.id;
        if(value.run)publishCanvasRun(value.run);
        setRun(previous=>value.run?newerCanvasRun(previous,value.run):previous);
                delay = value.run && ["running", "validating"].includes(value.run.status) ? 5000 : 10000;

            }
            catch (e) {
                if (alive)
                    setError(e instanceof Error ? e.message : String(e));
            }
            if (alive)
                timer = setTimeout(poll, delay);
        };
        void poll();
        return () => { alive = false; clearTimeout(timer); };
    }, [projectId,threadId,active]);
    const nodeCache=useRef(new Map<string,PageNode>());
    const formalPages=useMemo(()=>canvasFormalPages(html,bindings),[html,bindings]);
    const pages = useMemo(() => {
        const map = new Map(formalPages.map(page => [page.id, page]));
        if (livePreview && !html.trim() && !run?.pages.some(p => ['generating', 'validating'].includes(p.status))) {
            for (const surface of parsePrototypeSurfaces(livePreview.html).filter(p => p.id && p.kind === 'screen')) {
                const id = surface.id!, b = bindings.find(v => v.surfaceId === id);
                map.set(id, { id, scopeId: b?.scopeId || livePreview.scopeId, surfaceId: id, title: b?.title || surface.title || '生成中的页面', platform: b?.platform === 'mobile' || surface.platform === 'mobile' ? 'mobile' : 'web', agent: 'AI', status: 'generating', html: livePreview.html, revision: Number(livePreview.sequence || 1) });
            }
        }
        for (const page of run?.pages || []) {
            if (page.status === 'saved') continue;
            map.set(page.surfaceId, page);
        }
        return [...map.values()];
    }, [formalPages, bindings, html, run, livePreview]);
    const autoPositions=useMemo(()=>canvasPagePositions(pages),[pages]);
    const nodes:PageNode[]=useMemo(()=>pages.map(page=>{
      const previous=nodeCache.current.get(page.id);
      const position=positions[page.id]||autoPositions[page.id];
      if(previous&&previous.position.x===position.x&&previous.position.y===position.y&&previous.data.page===page&&previous.data.formalHtml===html)return previous;
      const node:PageNode={id:page.id,type:'page',initialWidth:page.platform==='mobile'?292:562,initialHeight:page.platform==='mobile'?723:467,position,dragHandle:'.canvas-page-title',data:{page,formalHtml:html,interactive}};
      nodeCache.current.set(page.id,node);return node;
    }),[pages,positions,autoPositions,html]);
    const pageKey=pages.map(page=>page.id).join('|');
    useEffect(()=>{
      if(!pageKey||!stageSize.width||!stageSize.height)return;
      if(fittedPages.current)return;
      const key=pageKey+':'+stageSize.width+':'+stageSize.height;if(fittedPages.current===key)return;fittedPages.current=key;
      const target=pages[0],position=positions[target.id]||autoPositions[target.id];
      void flow.setViewport(focusedCanvasViewport(target,position,stageSize.width,stageSize.height),{duration:200});
    },[pageKey,flow,stageSize]);
    const edges = useMemo(() => bindings.filter(b => b.parentScreenId && nodes.some(n => n.id === b.surfaceId) && nodes.some(n => n.id === b.parentScreenId)).map(b => ({ id: b.scopeId, source: b.parentScreenId!, target: b.surfaceId! })), [bindings, nodes.length]);
    const running = Boolean(run && ['running', 'validating'].includes(run.status));
    const generationEdge=useRef({active:false,baseline:''});
    const runVersion=run?run.id+':'+run.updatedAt:'';
    if(generating&&!generationEdge.current.active)generationEdge.current.baseline=runVersion;
    generationEdge.current.active=generating;
    const terminal=Boolean(run&&['failed','cancelled','saved'].includes(run.status)&&runVersion!==generationEdge.current.baseline);
    const loading=running||(generating&&!terminal);
    const failed=run?.status==='failed';
    const modifying=Boolean(run?.pages.some(page=>page.operation==='modify')||(generating&&!running&&html.trim()));
    const directoryPages=useMemo(()=>canvasScopeDirectoryPages(formalPages,bindings),[formalPages,bindings]);
    const scopePages=canvasPreviewPages(livePreview&&!html.trim()?pages:directoryPages,run);
    const pageComplete=(page:CanvasPage)=>!loading&&page.status==='saved'&&!page.unbound&&!page.empty;
    const selectionEnabled=!loading&&(!run||run.status==='saved')&&scopePages.every(page=>page.status==='saved');
    const selectedPage=selectionEnabled?(scopePages.find(page=>page.id===selectedPageId)||scopePages[0]):undefined;
    useEffect(()=>{
      if(!selectionEnabled){setSelectedPageId('');return;}
      const completionKey=run?.id||'formal';
      if(completedSelection.current!==completionKey){completedSelection.current=completionKey;setSelectedPageId(scopePages[0]?.id||'');}
    },[selectionEnabled,run?.id]);
    useEffect(()=>{if(!active||loading)return;onScopeSelect?.(selectedPage&&!selectedPage.unbound?{scopeId:selectedPage.scopeId,surfaceId:selectedPage.surfaceId,title:selectedPage.title}:null);},[active,loading,selectedPage?.scopeId,selectedPage?.surfaceId,selectedPage?.title,selectedPage?.unbound,onScopeSelect]);
    const stopped=run&&['cancelled','failed'].includes(run.status);
    async function resume(){if(!run||resuming)return;setResuming(true);setError('');try{const result=await api<{run:CanvasRun}>(`/api/projects/${projectId}/prototype-canvas/${run.id}/resume`,{method:'POST'});setRun(result.run);publishCanvasRun(result.run);}catch(error){setError(error instanceof Error?error.message:String(error));}finally{setResuming(false);}}
    return <section className={`prototype-large-canvas${embedded ? " is-embedded" : ""}`} aria-label="多页面原型画布">
 {!hideToolbar&&<header className="canvas-toolbar"><div><strong>原型画布</strong>{!pages.length?<span>{generating?'正在准备页面范围':'尚无影响范围'}</span>:null}{stopped?<span>已停止 · 草稿和进度已保留</span>:null}</div></header>}
 {stopped&&<div className="canvas-recovery-banner" role="status"><span>已恢复上次进度：{run.pages.filter(page=>page.status==='ready'||page.status==='saved').length} / {run.pages.length} 个页面已收到草稿或已保存，未完成片段已保留。</span>{canEdit&&<button type="button" className="canvas-primary" disabled={resuming} onClick={()=>void resume()}>{resuming?'正在继续…':'继续生成未完成页面'}</button>}</div>}
 {(error || run?.error) && <div role="alert" className="canvas-error">{agentFailureMessage(error || run?.error || "")}</div>}
 <div className="canvas-workspace"><div className="canvas-stage" ref={stageRef} data-page-count={pages.length} data-view={modifying?'modifying':selectedPage?'single':'canvas'}>{loading?<div className="canvas-empty canvas-modification-pending" role="status" aria-live="polite"><PrototypeLoadingIllustration modifying={modifying} text={modifying?'AI 正在修改原型，完成后将自动更新':'AI 正在生成原型，完成后将自动显示'} /></div>:failed?<div className="canvas-empty canvas-generation-failed" role="status"><strong>原型生成失败</strong><p>{agentFailureMessage(run.error||'智能体未生成完整原型，请重试或切换模型。')}</p></div>:selectedPage?.empty?<div className="canvas-empty"><strong>{selectedPage.title}</strong><p>该影响范围尚未生成原型</p></div>:selectedPage?<div className="canvas-single-preview"><ScaledPrototypeFrame html={canvasPreviewHtml(html)} title={selectedPage.title} respectAuthorStyles activeScreenId={selectedPage.surfaceId} navigationPageIds={scopePages.map(page=>page.surfaceId)} designWidth={selectedPage.platform==='mobile'?390:1280} designHeight={selectedPage.platform==='mobile'?844:800} onScreenChange={id=>{const page=scopePages.find(page=>page.surfaceId===id);if(page)setSelectedPageId(page.id);}}/></div>:<ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} minZoom={.12} maxZoom={1.5} fitView fitViewOptions={{ padding: .15 }} onlyRenderVisibleElements={pages.length>6} onNodeDragStop={(_, node) => setPositions(p => ({ ...p, [node.id]: node.position }))} nodesConnectable={false} proOptions={{ hideAttribution: true }}><Background color="#ccd5e2" gap={24}/></ReactFlow>}{!loading&&!pages.length && <div className="canvas-empty"><strong>{generating?'正在准备原型预览':'在聊天中描述你要生成的页面'}</strong><p>选择 Skill 并确认影响范围后，这里将展示生成结果。</p></div>}</div>
 <ScopeDirectoryHandle collapsed={directoryCollapsed} onToggle={()=>setDirectoryCollapsed(value=>!value)} controls={directoryId}/><aside id={directoryId} hidden={directoryCollapsed} className="canvas-scope-progress" aria-label="影响范围生成进度"><header><strong>影响范围</strong><span>{scopePages.filter(p=>pageComplete(p)).length} / {scopePages.length} 已完成</span></header><ol>{scopePages.map(page=><li key={page.id} data-scope-id={page.scopeId} data-status={loading?'batch-running':page.status}><button type="button" className="canvas-scope-select" disabled={!selectionEnabled||Boolean(deletingScope)} aria-pressed={selectedPage?.id===page.id} onClick={()=>setSelectedPageId(page.id)}><span className={'canvas-scope-icon '+(pageComplete(page)?'is-complete':'')} aria-label={pageComplete(page)?'已完成':undefined}>{pageComplete(page)?'✓':page.status==='failed'?'!':page.status==='cancelled'?'−':'○'}</span><span><strong>{page.title}</strong><small>{loading?'正在生成':page.empty?'待生成原型':page.unbound?'未绑定影响范围':({queued:'等待生成',generating:'正在生成',validating:'正在保存',ready:'草稿已收到 · 待保存',saved:'已完成',failed:'生成失败',cancelled:'已停止'}[page.status])}</small>{page.error&&<small className="canvas-scope-error">{agentFailureMessage(page.error)}</small>}</span></button>{onDeleteScope&&canEdit&&page.scopeId&&!page.unbound&&page.status==='saved'?<button type="button" className="canvas-scope-delete" title={deletingScope===page.scopeId?'删除中…':'删除影响范围'} aria-busy={deletingScope===page.scopeId} aria-label={'删除影响范围 '+page.title} disabled={!selectionEnabled||Boolean(deletingScope)} onClick={async()=>{if(!window.confirm('确定删除影响范围「'+page.title+'」及对应 PRD 内容和原型页面？其他影响范围和文档将保留。'))return;setDeletingScope(page.scopeId);try{await onDeleteScope(page.scopeId);}catch(error){setError(error instanceof Error?error.message:String(error));}finally{setDeletingScope('');}}}><ScopeDeleteIcon busy={deletingScope===page.scopeId}/></button>:null}</li>)}</ol>{!scopePages.length&&<p>确认后的影响范围将在这里显示</p>}</aside></div>
 <footer className="canvas-footer"><span>生成与修改请在聊天中发起</span></footer>
 </section>;
}

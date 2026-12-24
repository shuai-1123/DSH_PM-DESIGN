import {useDocumentAutosave} from '../useDocumentAutosave';
import type {ChatPrototypeFocus} from '../chatPrototypeDirectory';
import {deleteChatPrototypeScope} from '../chatScopeDeletion';
import {PrototypeCanvasPanel} from './PrototypeCanvasPanel';
import {ProgressivePrototypePreview} from './ProgressivePrototypePreview';
import type {PrototypeProgressivePreview} from '../../../shared/prototypeProgressivePreview';
import type {ChatPrototypeDirectory} from '../chatPrototypeDirectory';
import {ChatPrototypePreview} from './ChatPrototypePreview';
import {StudioActionIcon} from "./StudioActionIcon";
import {StudioActionTooltip} from "./StudioActionTooltip";
import { memo, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { api } from "../api";
import type { SkillTemplateKind } from "../skillTypes";
import type { DocType } from "../questionFormParse";
import { DOC_DISPLAY_LABELS } from "../docLabels";
import { MarkdownView } from "./MarkdownView";
import { PrdPreviewEmpty } from "./PrdPreviewEmpty";
import { TyporaEditor, type TyporaEditorHandle } from "./TyporaEditor";
import { formatDocContentForPreview } from "../docPreviewFormat";
import { isPlaceholderDocContent } from "../docPlaceholder";
import { SkillTemplatePicker } from "./SkillTemplatePicker";

export type PreviewDocType = DocType | "ai_questions";
const DOC_TABS: PreviewDocType[] = ["ai_questions", "requirements", "prd", "prototype"];
const PREVIEW_LABELS: Record<PreviewDocType, string> = {
  ai_questions: "AI 问题清单",
  requirements: DOC_DISPLAY_LABELS.requirements,
  prd: DOC_DISPLAY_LABELS.prd,
  prototype: DOC_DISPLAY_LABELS.prototype,
};

type Props = {
  tabBar?:ReactNode;
  visible?:boolean;
  directory?:ChatPrototypeDirectory&{projectId:string};
  onScopeSelect?:(focus:ChatPrototypeFocus|null)=>void;
  onDirectoryUpdated?:(directory:ChatPrototypeDirectory&{revision:number})=>void;
  selectedAgent?: string;
  projectId: string;
  threadId?:string|null;
  type: PreviewDocType;
  content: string;
  revision: number;
  canEdit: boolean;
  onClose: () => void;
  hideOpenStudio?:boolean;
  onOpenStudio?: (scopeId?:string) => void;
  onTypeChange?: (type: PreviewDocType) => void;
  onRelatedDocumentUpdated?: (type: DocType, next: {content:string;revision:number}) => void;
  onUpdated: (next: { content: string; revision: number }) => void;
  rendering?: boolean;
  progressivePreview?:PrototypeProgressivePreview|null;
  onNext?: Array<{
    label: string;
    templateKind?: SkillTemplateKind;
    onClick: (templateId?: string) => void;
  }>;
};

/**
 * 右侧文档预览：Typora 式编辑 + Markdown 预览；清单/PRD 可用 Tab 切换。
 */
const SideDocPreviewPane=memo(function SideDocPreviewPane({
  tabBar,
  selectedAgent,
  directory,
  onDirectoryUpdated,
  onRelatedDocumentUpdated,
  onScopeSelect,
  projectId,
  threadId,
  type,
  content,
  revision,
  canEdit,
  onClose,
  onOpenStudio,
  hideOpenStudio=false,
  onTypeChange,
  onUpdated,
  rendering = false,
  progressivePreview,
  onNext,
  active=true,
}: Props & {active?:boolean}) {
  const [canvasMode,setCanvasMode]=useState(false);
  useEffect(()=>{if(type==='prototype'&&rendering)setCanvasMode(true);},[type,rendering]);
  const [mode, setMode] = useState<"preview" | "edit">("preview");
  const [draft, setDraft] = useState(content);
  const [rev, setRev] = useState(revision);
  const prdEditorRef=useRef<TyporaEditorHandle|null>(null);
  const currentProjectRef=useRef(projectId);currentProjectRef.current=projectId;
  const documentIdentity=projectId+':'+type;
  const currentDocumentRef=useRef(documentIdentity);currentDocumentRef.current=documentIdentity;
  const saveRevisionsRef=useRef(new Map<string,number>());if(!saveRevisionsRef.current.has(documentIdentity))saveRevisionsRef.current.set(documentIdentity,revision);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [nextTemplateIds, setNextTemplateIds] = useState<Record<string, string>>({});

  const loadedDirectoryKey=useRef('');
  const [scopeDirectory,setScopeDirectory]=useState<(ChatPrototypeDirectory&{projectId:string})|null>(null);
  useEffect(()=>{
    if(type!=='prototype'||!active)return;
    let cancelled=false;
    const refresh=()=>{void api<ChatPrototypeDirectory>(`/api/projects/${projectId}/scope-bindings`).then(value=>{if(!cancelled){loadedDirectoryKey.current=projectId+':'+revision;setScopeDirectory({...value,projectId});}}).catch(error=>{if(!cancelled)setError('影响范围加载失败：'+error.message);});};
    if(loadedDirectoryKey.current!==projectId+':'+revision)refresh();window.addEventListener('focus',refresh);
    return ()=>{cancelled=true;window.removeEventListener('focus',refresh);};
  },[projectId,type,revision,active]);

  const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  const currentDirectory=directory?.projectId===projectId&&Number(directory.revision||0)>=Number(scopeDirectory?.revision||0)?directory:scopeDirectory;
  async function deleteScope(scopeId:string){
    setError('');setMsg('');
    const result=await deleteChatPrototypeScope(projectId,scopeId);
    if(!alive.current||currentProjectRef.current!==projectId)return;
    const prd=result.documents.find(d=>d.type==='prd');
    if(prd)onRelatedDocumentUpdated?.('prd',{content:prd.content,revision:prd.revision});
    const prototype=result.documents.find(d=>d.type==='prototype');
    loadedDirectoryKey.current=projectId+':'+(prototype?.revision||revision);
    setScopeDirectory({...result.directory,projectId});onDirectoryUpdated?.(result.directory);
    if(prototype)onUpdated({content:prototype.content,revision:prototype.revision});
    setMsg(result.prototypePreserved?'影响范围及对应 PRD 已删除；对应原型由其他范围复用或无法安全定位，已保留。':'影响范围、对应 PRD 及原型已删除');
  }
  const showDocTabs = DOC_TABS.includes(type);

  useLayoutEffect(() => {
    setDraft(current=>prdAutosave.dirty()?current:content);
    if(!prdAutosave.dirty()){saveRevisionsRef.current.set(documentIdentity,revision);setRev(revision);}
    setError("");
    setMsg("");
  }, [content, revision, type]);

  const prdAutosave=useDocumentAutosave({identity:'chat-prd:'+projectId+':'+type,content,enabled:type==='prd'&&canEdit&&mode==='edit'&&!rendering,flushKey:type+':'+mode,restore:setDraft,read:()=>mode==='edit'?prdEditorRef.current?.getMarkdown():undefined,save:value=>persist(value,{stayPreview:true,autosave:true})});
  async function persist(nextContent: string, opts?: { stayPreview?: boolean;autosave?:boolean }):Promise<boolean> {
    if (type === "prototype" || type === "ai_questions") return false;
    if(!opts?.autosave)setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{
        document: { content: string; revision: number };
      }>(`/api/projects/${projectId}/documents/${type}`, {
        method: "PUT",
        body: JSON.stringify({ content: nextContent, revision: saveRevisionsRef.current.get(documentIdentity)??rev }),
      });
      saveRevisionsRef.current.set(documentIdentity,r.document.revision);
      if(currentDocumentRef.current!==documentIdentity)return true;
      setDraft(current=>!opts?.autosave||current===nextContent?r.document.content:current);
      setRev(r.document.revision);
      if (!opts?.stayPreview) setMode("preview");
      if(type!=='prd')setMsg("已保存");
      onUpdated({ content: r.document.content, revision: r.document.revision });
      return true;
    } catch (err) {
      if(currentDocumentRef.current!==documentIdentity)return false;
      const e = err as Error & {
        status?: number;
        data?: { document?: { content: string; revision: number } };
      };
      if (e.status === 409 && e.data?.document) {
        setError("文档已被其他操作更新，草稿已保留；请核对最新版本后保存");
      } else {
        setError(e.message);
      }
      return false;
    } finally {
      if(!opts?.autosave)setBusy(false);
    }
  }

  async function save() {
    if(type==='prd')await prdAutosave.save(prdEditorRef.current?.getMarkdown()??draft);else await persist(draft);
  }

  async function onFlowMarkdownChange(next: string) {
    setDraft(next);
    if (!canEdit) return;
    await persist(next, { stayPreview: true });
    setMsg("流程图已保存");
  }

  const isHtml = type === "prototype";
  const isAiQuestions = type === "ai_questions";
  const showDocPlaceholder =
    (type === "prd" || type === "requirements") &&
    isPlaceholderDocContent(type, draft);

  return (
    <>
    <aside className="chat-side">
      <div className="panel chat-preview-panel">
        {tabBar}
        <div className={'side-preview-toolbar'+(tabBar?' has-workspace-tabs':'')+(tabBar?' has-preview-heading':'')}>
          <div className="side-preview-title">
            {tabBar?<strong>{type==='prototype'?'原型画布':PREVIEW_LABELS[type]}</strong>:showDocTabs && onTypeChange ? (
              <div className="side-preview-tabs" role="tablist" aria-label="文档类型">
                {DOC_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={type === tab}
                    className={`side-preview-tab ${type === tab ? "is-active" : ""}`}
                    onClick={() => {
                      if (tab !== type) onTypeChange(tab);
                    }}
                  >
                    {PREVIEW_LABELS[tab]}
                  </button>
                ))}
              </div>
            ) : (
              <span className="side-preview-label">{PREVIEW_LABELS[type]}</span>
            )}
          </div>
          <div className="toolbar">
            {type==='prd'&&prdAutosave.label?<span className="meta" role="status">{prdAutosave.label}{prdAutosave.status==='failed'?<button type="button" className="btn btn-ghost" onClick={()=>void prdAutosave.flush()}>重试</button>:null}</span>:null}
            {type === "prototype" && onOpenStudio && !hideOpenStudio ? <button type="button" className="btn btn-primary" onClick={()=>onOpenStudio()}>进入左图右 PRD</button> : null}
            {!isHtml && !isAiQuestions && canEdit ? (
              <>
                <StudioActionTooltip label="预览"><button aria-label="预览" aria-pressed={mode === "preview"}
                  type="button"
                  className={`btn btn-ghost studio-icon-action ${mode === "preview" ? "is-active" : ""}`}
                  onClick={async () => {if(type!=='prd'||await prdAutosave.flush())setMode("preview");}}
                ><StudioActionIcon name="preview" /></button></StudioActionTooltip>
                <StudioActionTooltip label="编辑"><button aria-label="编辑" aria-pressed={mode === "edit"}
                  type="button"
                  className={`btn btn-ghost studio-icon-action ${mode === "edit" ? "is-active" : ""}`}
                  onClick={() => {
                    setMode("edit");
                    setMsg("");
                  }}
                ><StudioActionIcon name="edit" /></button></StudioActionTooltip>
                {mode === "edit" ? (
                  <StudioActionTooltip label={busy ? "保存中…" : "保存"}><button aria-label={busy ? "保存中…" : "保存"}
                    type="button"
                    className="btn btn-primary studio-icon-action"
                    disabled={busy}
                    onClick={save}
                  ><StudioActionIcon name="save" /></button></StudioActionTooltip>
                ) : null}
              </>
            ) : null}
            {!tabBar&&<StudioActionTooltip label="关闭"><button aria-label="关闭" type="button" className="btn btn-ghost studio-icon-action" onClick={onClose}><StudioActionIcon name="close" /></button></StudioActionTooltip>}
            {!isHtml && onNext?.length
              ? onNext.map((item) => (<div key={item.label} className="side-preview-next-skill">
                  {item.templateKind ? <SkillTemplatePicker agent={selectedAgent} projectId={projectId} kind={item.templateKind} value={nextTemplateIds[item.label] || ""} onChange={(id) => setNextTemplateIds((all) => ({...all,[item.label]:id}))} disabled={!canEdit || busy || rendering} label="Skill" /> : null}
                  <StudioActionTooltip label={item.label}><button type="button" aria-label={item.label} className="btn btn-primary side-preview-next-btn studio-icon-action" disabled={!canEdit || busy || Boolean(item.templateKind && !nextTemplateIds[item.label])} title={item.label} onClick={() => item.onClick(nextTemplateIds[item.label])}>
                    <StudioActionIcon name={item.label.includes("原型") ? "code" : "prd"} />
                  </button></StudioActionTooltip></div>))
              : null}
          </div>
        </div>

        {error ? <div className="error">{error}</div> : null}
        {msg ? <div className="ok side-preview-ok">{msg}</div> : null}

        {type==='prototype'&&canvasMode ? <div className="side-prototype-canvas"><PrototypeCanvasPanel onScopeSelect={active?onScopeSelect:undefined} active={active} embedded hideToolbar projectId={projectId} threadId={threadId} html={content} bindings={currentDirectory?.projectId===projectId?currentDirectory.bindings:[]} livePreview={content.trim()?null:progressivePreview} generating={rendering} canEdit={canEdit} onDeleteScope={deleteScope} onClose={()=>setCanvasMode(false)} onEditPage={scopeId=>onOpenStudio?.(scopeId)} onSaved={()=>{void api<{document:{content:string;revision:number}}>(`/api/projects/${projectId}/documents/prototype`).then(value=>onUpdated(value.document)).catch(e=>setError(e.message));}}/></div> : type==='prototype'&&!content.trim()&&progressivePreview ? <ProgressivePrototypePreview preview={progressivePreview} surfaceId={progressivePreview.surfaceId} scopeId={progressivePreview.scopeId} scopeTitle={progressivePreview.scopeTitle} mobile={scopeDirectory?.bindings.find(b=>b.scopeId===progressivePreview.scopeId)?.platform==='mobile'}/> : rendering&&!(type==='prototype'&&content.trim()) ? (
          <div className="prd-rendering-state" role="status" aria-live="polite">
            <div className="prd-rendering-illustration" aria-hidden="true">
              <i className="prd-rendering-page is-back" />
              <i className="prd-rendering-page is-front">
                <span /><span /><span />
              </i>
              <i className="prd-rendering-spark is-one" />
              <i className="prd-rendering-spark is-two" />
            </div>
            <strong>{PREVIEW_LABELS[type]}正在生成中</strong>
            <p>{type==='prototype'?'正在准备首个可显示片段，页面将随生成逐步出现，校验通过后保存':'正在整理结构与样式，完成后将自动展示'}</p>
            <div className="prd-rendering-progress"><i /></div>
          </div>
        ) : isHtml ? (
          <ChatPrototypePreview onScopeSelect={active?onScopeSelect:undefined} html={content} canEdit={canEdit} onDeleteScope={deleteScope} directory={currentDirectory?.projectId===projectId?currentDirectory:{bindings:[]}}/>
        ) : isAiQuestions && !draft.trim() ? (
          <div className="side-preview-md side-preview-md-outline">
            <PrdPreviewEmpty message="完成提问后，多轮问题与回复将汇总显示在这里。" />
          </div>
        ) : mode === "edit" && !isAiQuestions ? (
          <div className="side-preview-editor-wrap">
            <TyporaEditor
              ref={prdEditorRef}
              key={type}
              value={draft}
              onDirty={()=>{if(type==='prd'){setMsg("");prdAutosave.touch();}}}
              onChange={value=>{if(type==='prd')prdAutosave.change(value);setDraft(value);}}
              fillHeight
              hoverOutline
              disabled={!canEdit || busy || rendering}
              projectId={projectId}
            />
          </div>
        ) : (
          <div
            className={`side-preview-md side-preview-md-outline${
              type === "requirements"
                ? " requirements-preview-host"
                : type === "prd"
                  ? " prd-preview-host"
                  : ""
            }${showDocPlaceholder ? " is-placeholder" : ""}`}
          >
            {showDocPlaceholder ? (
              <PrdPreviewEmpty
                message={
                  type === "prd"
                    ? "暂无 PRD 内容。可点击右上角「编辑」直接撰写，或在左侧对话中生成，生成后将在这里展示。"
                    : "暂无需求分析内容。可点击右上角「编辑」直接撰写，或在左侧对话中生成，生成后将在这里展示。"
                }
              />
            ) : (
              <MarkdownView
                key={`${type}:${rev}`}
                hoverOutline
                flowchartReadonly={mode === "preview"}
                documentMarkdown={draft}
                onCitationRemove={
                  canEdit && !busy && (type === "requirements" || type === "prd")
                    ? (next) => {
                        setDraft(next);
                        void persist(next, { stayPreview: true });
                      }
                    : undefined
                }
              >
                {type === "requirements" || type === "prd"
                  ? formatDocContentForPreview(type, draft || "（空）")
                  : draft || "（空）"}
              </MarkdownView>
            )}
          </div>
        )}
      </div>
    </aside>
    </>
  );
});

/** Keep at most the four visited document panes. Hidden panes retain their DOM,
 * scroll, iframe and editor state; the canvas pauses subscriptions and timers. */
export function SideDocPreview(props:Props){
 const identity=props.projectId+'::'+(props.threadId||'');
 const cache=useRef<{identity:string;panes:Map<PreviewDocType,Props>}>({identity,panes:new Map()});
 if(cache.current.identity!==identity)cache.current={identity,panes:new Map()};
 cache.current.panes.set(props.type,props);
 return <div className="side-preview-cache">{[...cache.current.panes].map(([type,pane])=><div className="side-preview-cached-pane" key={identity+'::'+type} hidden={type!==props.type} data-preview-type={type}><SideDocPreviewPane {...pane} tabBar={props.tabBar} active={type===props.type&&props.visible!==false}/></div>)}</div>;
}

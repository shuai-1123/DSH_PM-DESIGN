import {SkillFilesEditor} from './SkillFilesEditor';
import type {SkillPackageFiles} from '../../../shared/skillPackageFiles';
import {PrototypeSkillEditor} from './PrototypeSkillEditor';
import { type CSSProperties, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { api, streamSkillTest, type AgentId } from "../api";
import { SKILL_KIND_LABELS, type SkillTemplateKind } from "../skillTypes";
import { MarkdownView } from "./MarkdownView";
import { ScaledPrototypeFrame } from "./ScaledPrototypeFrame";
import { TyporaEditor } from "./TyporaEditor";

type AgentStatus = {
  id: AgentId;
  label: string;
  available: boolean;
  currentModel: string | null;
  models: Array<{ id: string; label?: string }>;
};

const SAMPLE_INPUT: Record<SkillTemplateKind, string> = {
  requirements: "新增订单管理能力：支持按订单状态筛选、查看订单详情，并在未发货时取消订单。请分析需求与影响范围。",
  prd: "# 需求分析\n\n## 目标\n提升订单处理效率。\n\n## 影响范围\n- 订单列表\n- 订单详情弹窗\n\n## 核心需求\n支持状态筛选、查看详情与取消未发货订单。",
  prototype: "# 订单管理 PRD\n\n## 订单列表\n提供订单号、状态、下单时间筛选；列表展示订单号、客户、金额、状态和操作。\n\n## 订单详情弹窗\n点击查看打开弹窗；未发货订单可取消并二次确认。",
  prd_review: "# 订单管理 PRD\n\n## 背景与目标\n提升订单处理效率。\n\n## 订单列表\n支持状态筛选与分页。\n\n## 订单详情弹窗\n支持查看详情与取消未发货订单。",
};

function unwrapArtifact(value: string) {
  return value
    .replace(/^\s*<artifact\b[^>]*>\s*/i, "")
    .replace(/\s*<\/artifact>\s*$/i, "")
    .trim();
}

export function SkillTuningDialog(props: {
  kind: SkillTemplateKind;
  packageFiles?:SkillPackageFiles;
  packageFilesDerived?:boolean;
  onPackageFilesChange?:(files:SkillPackageFiles)=>void;
  name: string;
  description: string;
  content: string;
  setDefault: boolean;
  canEdit: boolean;
  busy: boolean;
  error: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onSetDefaultChange: (value: boolean) => void;
  onClose: () => void;
  onSave: (event: FormEvent) => void;
}) {
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [agent, setAgent] = useState<AgentId>("demo");
  const [model, setModel] = useState("");
  const [input, setInput] = useState(SAMPLE_INPUT[props.kind]);
  const [output, setOutput] = useState("");
  const [testing, setTesting] = useState(false);
  const [recognizingComponent,setRecognizingComponent]=useState(false);
  const [testError, setTestError] = useState("");
  const [status, setStatus] = useState("尚未测试");
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [editorPercent, setEditorPercent] = useState(46);
  const [resizing, setResizing] = useState(false);
  const clampSplit = (value:number) => Math.max(30, Math.min(70, value));
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let alive = true;
    void api<{
      agents?: AgentStatus[];
      settings?: { defaultAgent?: AgentId } & Partial<Record<AgentId, { model?: string }>>;
    }>("/api/agents/status")
      .then((data) => {
        if (!alive) return;
        const available = (data.agents || []).filter((item) => item.available);
        setAgents(available);
        const preferred = data.settings?.defaultAgent;
        const selected = available.some((item) => item.id === preferred)
          ? preferred!
          : available[0]?.id || "demo";
        setAgent(selected);
        const detected = available.find((item) => item.id === selected);
        setModel(
          data.settings?.[selected]?.model ||
            detected?.currentModel ||
            detected?.models?.[0]?.id ||
            "",
        );
      })
      .catch(() => {
        if (alive) setAgents([]);
      });
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, []);

  const selectedAgent = useMemo(
    () => agents.find((item) => item.id === agent),
    [agents, agent],
  );
  const modelOptions = selectedAgent?.models || [];

  function changeAgent(next: AgentId) {
    setAgent(next);
    const selected = agents.find((item) => item.id === next);
    setModel(selected?.currentModel || selected?.models?.[0]?.id || "");
  }

  async function runTest() {
    if (!props.content.trim() || !input.trim() || testing) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setTesting(true);
    setOutput("");
    setTestError("");
    setStatus("正在按正式生成逻辑运行…");
    let live = "";
    try {
      await streamSkillTest(
        {
          kind: props.kind,
          skillContent: props.content,
          input,
          agent,
          model: model || undefined,
        },
        (event) => {
          if (event.type === "delta") {
            live += String(event.text || "");
            setOutput(unwrapArtifact(live));
          } else if (event.type === "artifact") {
            setOutput(unwrapArtifact(String(event.content || live)));
          } else if (event.type === "error") {
            setTestError(String(event.message || "测试失败"));
          } else if (event.type === "end") {
            setStatus("测试完成 · 未写入正式文档");
          }
        },
        controller.signal,
      );
      setStatus((current) =>
        current.startsWith("测试完成") ? current : "测试完成 · 未写入正式文档",
      );
    } catch (err) {
      if (!controller.signal.aborted) {
        setTestError(err instanceof Error ? err.message : "测试失败");
        setStatus("测试未完成");
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setTesting(false);
    }
  }

  return (
    <form className="skill-edit-dialog skill-tuning-dialog" onSubmit={props.onSave} onClick={(event) => event.stopPropagation()}>
      <header className="skill-doc-header">
        <div>
          <span className="skill-doc-kicker">{props.canEdit ? "调优" : "查看"} {SKILL_KIND_LABELS[props.kind]} Skill</span>
          <h3>{props.name || "未命名 Skill"}</h3>
          <p>左侧调整 Skill，右侧使用正常生成链路验证输出；测试结果不会覆盖正式文档。</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={props.onClose} disabled={props.busy||recognizingComponent}>关闭</button>
      </header>
      {(props.error || testError) ? <div className="error skill-tuning-error">{props.error || testError}</div> : null}
      <div ref={workspaceRef} className={`skill-tuning-workspace${resizing ? " is-resizing" : ""}`} style={{"--skill-editor-width": `${editorPercent}%`} as CSSProperties}>
        <section className="skill-tuning-editor">
          <div className="skill-tuning-pane-title"><strong>Skill</strong><span>{props.packageFilesDerived?'按原正文拆分，保存后以文件方式维护':'未保存草稿可直接测试'}</span></div>
          <div className="skill-edit-meta">
            <label className="field"><span>名称</span><input value={props.name} onChange={(event) => props.onNameChange(event.target.value)} disabled={!props.canEdit} /></label>
            <label className="field"><span>说明</span><input value={props.description} onChange={(event) => props.onDescriptionChange(event.target.value)} disabled={!props.canEdit} /></label>
            <label className="skill-default-check"><input type="checkbox" checked={props.setDefault} onChange={(event) => props.onSetDefaultChange(event.target.checked)} disabled={!props.canEdit} /> 设为默认 Skill</label>
          </div>
          {props.packageFiles&&props.onPackageFilesChange?<SkillFilesEditor files={props.packageFiles} onChange={props.onPackageFilesChange} disabled={!props.canEdit||props.busy||testing} prototype={props.kind==='prototype'} onBusyChange={setRecognizingComponent}/>:props.kind==='prototype'?<PrototypeSkillEditor value={props.content} onChange={props.onContentChange} disabled={!props.canEdit||props.busy||testing} onBusyChange={setRecognizingComponent}/>:<div className="skill-edit-body"><TyporaEditor value={props.content} onChange={props.onContentChange} fillHeight minHeight={420} disabled={!props.canEdit} placeholder="编写 SKILL.md…" /></div>}
        </section>
        <div className="skill-tuning-divider" role="separator" aria-label="调整 Skill 编辑区和输出预览区宽度" aria-orientation="vertical" aria-valuemin={30} aria-valuemax={70} aria-valuenow={Math.round(editorPercent)} tabIndex={0}
          onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);setResizing(true);}}
          onPointerMove={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId))return;const rect=workspaceRef.current?.getBoundingClientRect();if(rect?.width)setEditorPercent(clampSplit((event.clientX-rect.left)/rect.width*100));}}
          onPointerUp={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);setResizing(false);}}
          onPointerCancel={()=>setResizing(false)} onLostPointerCapture={()=>setResizing(false)}
          onDoubleClick={()=>setEditorPercent(46)}
          onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();setEditorPercent(value=>event.key==='Home'?30:event.key==='End'?70:clampSplit(value+(event.key==='ArrowLeft'?-2:2)));}} />
        <section className="skill-tuning-preview">
          <div className="skill-tuning-pane-title"><strong>输出预览</strong><span>{status}</span></div>
          <div className="skill-tuning-controls">
            <label className="field"><span>智能体</span><select value={agent} onChange={(event) => changeAgent(event.target.value as AgentId)} disabled={testing}><option value="demo">演示模式</option>{agents.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            <label className="field"><span>模型</span>{modelOptions.length ? <select value={model} onChange={(event) => setModel(event.target.value)} disabled={testing || agent === "demo"}>{modelOptions.map((item) => <option key={item.id} value={item.id}>{item.label || item.id}</option>)}</select> : <input value={model} onChange={(event) => setModel(event.target.value)} placeholder={agent === "demo" ? "演示模式无需选择" : "使用智能体默认模型"} disabled={testing || agent === "demo"} />}</label>
            <label className="field skill-tuning-input"><span>测试输入</span><textarea rows={4} value={input} onChange={(event) => setInput(event.target.value)} disabled={testing} /></label>
            <button type="button" className="btn btn-primary" onClick={() => void runTest()} disabled={!props.canEdit || testing || recognizingComponent || !props.content.trim() || !input.trim()}>{testing ? "正在生成…" : props.canEdit ? "运行测试" : "仅管理员可测试"}</button>
          </div>
          <div className={`skill-tuning-output${props.kind === "prototype" && output ? " has-prototype" : ""}${testing ? " is-loading" : ""}`}>
            {output ? (props.kind === "prototype" ? <ScaledPrototypeFrame html={output} loading={false} emptyText="暂无原型输出" designWidth={1280} designHeight={800} /> : <MarkdownView>{output}</MarkdownView>) : <div className="skill-tuning-empty"><strong>{testing ? "正在生成测试结果…" : "在左侧调整 Skill，然后运行测试"}</strong><p>输出使用与正式生成相同的 Skill 拼装和智能体调用逻辑，但不会保存到需求中。</p></div>}
          </div>
        </section>
      </div>
      <footer className="skill-edit-footer">
        <button type="button" className="btn" onClick={props.onClose} disabled={props.busy||recognizingComponent}>{props.canEdit ? "取消" : "关闭"}</button>
        {props.canEdit ? <button type="submit" className="btn btn-primary" disabled={props.busy || testing || recognizingComponent}>{props.busy ? "保存中…" : "保存 Skill"}</button> : null}
      </footer>
    </form>
  );
}

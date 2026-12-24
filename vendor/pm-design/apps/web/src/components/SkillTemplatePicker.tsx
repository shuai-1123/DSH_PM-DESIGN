import {FREE_REQUIREMENTS_GENERATION_ID,FREE_REQUIREMENTS_GENERATION_NAME} from '../../../shared/requirementsFreeGeneration';
import {FREE_PRD_GENERATION_ID,FREE_PRD_GENERATION_NAME} from '../../../shared/prdFreeGeneration';
import {FREE_PROTOTYPE_DESIGN_ID,FREE_PROTOTYPE_DESIGN_NAME} from '../../../shared/prototypeFreeDesign';
import {SkillSearchSelect} from './SkillSearchSelect';
import {useNativeSkills} from '../nativeSkills';
import { useAuth } from "../auth";
import { useEffect, useRef, useState } from "react";
import { api, isPersonalEdition, getTeamDataSession } from "../api";
import type { SkillTemplate, SkillTemplateKind } from "../skillTypes";

type Props = {
  projectId?: string;
  agent?: string;
  kind: SkillTemplateKind;
  value: string;
  onChange: (templateId: string) => void;
  disabled?: boolean;
  className?: string;
  /** 表单项标题，默认「Skill」 */
  label?: string;
  onSelectedNameChange?: (name: string) => void;
};

export function SkillTemplatePicker({
  projectId: _projectId,
  agent,
  kind,
  value,
  onChange,
  disabled,
  className,
  label = "Skill",
  onSelectedNameChange,
}: Props) {
  const {skills:nativeSkills,error:nativeError,loading:nativeLoading}=useNativeSkills(agent,kind);
  const { user } = useAuth();
  const workspace=isPersonalEdition()?"personal":getTeamDataSession()?.teamId||"team";
  const isAdmin = user?.accountRole === "admin";
  const [templates, setTemplates] = useState<Pick<SkillTemplate, "id" | "name" | "isDefault" | "isBuiltin">[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (!isAdmin) {
      let cancelled = false;
      api<{ templates: Pick<SkillTemplate,"id"|"name"|"isDefault"|"isBuiltin">[] }>(`/api/skill-templates/options?kind=${kind}`)
        .then(r => { if (!cancelled) setTemplates(r.templates || []); })
        .catch(() => { if (!cancelled) setTemplates([]); })
        .finally(() => { if (!cancelled) setLoading(false); });
      return () => { cancelled = true; };
    }
    api<{ templates: SkillTemplate[] }>(
      `/api/skill-templates?kind=${kind}`,
    )
      .then((r) => {
        setTemplates(r.templates);
      })
      .catch(() => setTemplates([]))
      .finally(() => setLoading(false));
  }, [kind, isAdmin, workspace]);

  useEffect(()=>{
    if(value.startsWith('local-skill:') && !nativeLoading && !nativeSkills.some(s=>s.id===value))onChange(templates.find(t=>t.isDefault)?.id||templates[0]?.id||'');
  },[value,nativeLoading,nativeSkills,templates,onChange]);
  // 弹窗重新打开时父级可能清空 value，但模板列表不会重新请求。
  // 只要列表已就绪且尚未选择，就重新带入默认模板，避免确认按钮永久禁用。
  useEffect(() => {
    if (loading || value || !templates.length) return;
    const def = templates.find((t) => t.isDefault === 1) || templates[0];
    onChange(def.id);
  }, [loading, value, templates, onChange]);

  useEffect(() => {
    onSelectedNameChange?.(templates.find((item) => item.id === value)?.name || nativeSkills.find(s=>s.id===value)?.name || (kind==='requirements'&&value===FREE_REQUIREMENTS_GENERATION_ID?FREE_REQUIREMENTS_GENERATION_NAME:'') || (kind==='prd'&&value===FREE_PRD_GENERATION_ID?FREE_PRD_GENERATION_NAME:'') || (kind==='prototype'&&value===FREE_PROTOTYPE_DESIGN_ID?FREE_PROTOTYPE_DESIGN_NAME:""));
  }, [onSelectedNameChange, templates, nativeSkills, value]);

  return (
    <div className={className ? `field ${className}` : "field"}>
      <span>{label}</span>
      <SkillSearchSelect label={label} value={value} onChange={onChange}
        disabled={disabled || loading || (kind!=='prototype' && kind!=='prd' && kind!=='requirements' && !templates.length && !nativeSkills.length)}
        options={[...(kind==='requirements'?[{id:FREE_REQUIREMENTS_GENERATION_ID,name:FREE_REQUIREMENTS_GENERATION_NAME,group:'生成方式'}]:[]),...(kind==='prd'?[{id:FREE_PRD_GENERATION_ID,name:FREE_PRD_GENERATION_NAME,group:'生成方式'}]:[]),...(kind==='prototype'?[{id:FREE_PROTOTYPE_DESIGN_ID,name:FREE_PROTOTYPE_DESIGN_NAME,group:'设计方式'}]:[]),...templates.map(t=>({id:t.id,name:`${t.name}${t.isDefault?' ★':''}${t.isBuiltin?' · 内置':''}`,group:'PM Design'})),...nativeSkills.map(skill=>({...skill,group:`${skill.source} · 本机 Skill`}))]}/>

      {nativeError && <small className="meta" role="status">{nativeError}</small>}
    </div>
  );
}

export function useSkillTemplates(
  _projectId?: string,
  kind?: SkillTemplateKind,
) {
  const workspace=isPersonalEdition()?"personal":getTeamDataSession()?.teamId||"team";
  const [templates, setTemplates] = useState<SkillTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadGeneration=useRef(0);
  async function reload() {
    const generation=++loadGeneration.current;
    setLoading(true);
    setError("");
    try {
      const qs = kind ? `?kind=${kind}` : "";
      const r = await api<{ templates: SkillTemplate[] }>(
        `/api/skill-templates${qs}`,
      );
      if(generation!==loadGeneration.current)return;
      setTemplates(r.templates || []);
    } catch (err) {
      if(generation!==loadGeneration.current)return;
      setTemplates([]);
      setError(err instanceof Error ? err.message : "加载模版失败");
    } finally {
      if(generation===loadGeneration.current)setLoading(false);
    }
  }

  useEffect(() => {
    setTemplates([]);void reload();
    return()=>{loadGeneration.current++;};
  }, [kind,workspace]);

  return { templates, loading, error, reload };
}

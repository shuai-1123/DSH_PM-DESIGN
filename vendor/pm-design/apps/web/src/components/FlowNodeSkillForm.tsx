import './ConversationForm.css';
import {useEffect, useRef, useState} from 'react';
import {api} from '../api';
import {SKILL_KIND_LABELS} from '../skillTypes';
import {flowNodeSkillChoices, type FlowNodeSkillKind, type FlowSkillChoice} from '../flowNodeSkills';
import {SkillSearchSelect} from './SkillSearchSelect';

export function FlowNodeSkillForm({request, disabled, onCancel, onConfirm}: {
  request: {id: string; kind: FlowNodeSkillKind; agent: string};
  disabled?: boolean;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}) {
  const [choices, setChoices] = useState<FlowSkillChoice[]>([]);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const card = useRef<HTMLElement>(null);
  useEffect(() => { card.current?.scrollIntoView({block: 'nearest'}); }, [request.id]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(''); setChoices([]); setValue('');
    void (async () => {
      try {
        const [pm, native] = await Promise.all([
          api<{templates: Array<{id: string; name: string; isDefault?: number}>}>('/api/skill-templates/options?kind=' + request.kind),
          ['codex','hermes','openclaw','harness','codebuddy'].includes(request.agent)
            ? api<{skills: Array<{id: string; name: string; agent: string; source: string; usages?: string[]}>}>('/api/agents/skills')
            : Promise.resolve({skills: []}),
        ]);
        if (cancelled) return;
        const all = flowNodeSkillChoices(request.kind, request.agent, pm.templates || [], native.skills || []);
        if (!all.length) throw new Error('当前节点没有可用 Skill，请先在设置中配置');
        setChoices(all); setValue(all.find(skill => skill.isDefault)?.id || all[0].id);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Skill 读取失败');
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [request.id, request.kind, request.agent, retry]);
  const label = SKILL_KIND_LABELS[request.kind] + ' Skill';
  return <section ref={card} className="inline-form-card conversation-form" aria-label={'选择' + label}>
    <div className="inline-form-head">
      <h2 className="inline-form-title">选择{label}</h2>
      <p className="inline-form-desc">选择本次使用的 Skill，确认后根据当前对话上下文继续。</p>
    </div>
    {loading ? <p className="meta" role="status">正在读取可用的 Skill…</p>
      : error ? <><p className="error" role="alert">{error}</p><button type="button" className="btn" onClick={() => setRetry(n => n + 1)}>重试</button></>
      : <div className="field"><span>{label}</span><SkillSearchSelect label={label} value={value} onChange={setValue} disabled={disabled} options={choices.map(skill => ({...skill, name: skill.name + (skill.isDefault ? ' ★' : '')}))}/></div>}
    <div className="toolbar" style={{marginTop: 16}}>
      <button type="button" className="btn" onClick={onCancel}>取消</button>
      <button type="button" className="btn btn-primary" disabled={disabled || loading || Boolean(error) || !choices.some(skill => skill.id === value)} onClick={() => onConfirm(value)}>确认并继续</button>
    </div>
  </section>;
}

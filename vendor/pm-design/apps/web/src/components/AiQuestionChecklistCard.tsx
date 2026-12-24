type Props = {
  onOpen: () => void;
  onGenerateRequirements: () => void;
  canGenerate: boolean;
};

/** 需求澄清完成后的对话卡片：先查看问答，再由用户决定是否生成需求分析。 */
export function AiQuestionChecklistCard({
  onOpen,
  onGenerateRequirements,
  canGenerate,
}: Props) {
  return (
    <div className="inline-form-card doc-card">
      <button type="button" className="doc-ready-open" onClick={onOpen}>
        <div className="inline-form-head">
          <h2 className="inline-form-title">AI 问题清单已生成</h2>
          <p className="inline-form-desc">已汇总全部澄清轮次的问题与回复</p>
        </div>
        <div className="inline-form-row">
          <span className="inline-form-row-icon" aria-hidden>◫</span>
          <span className="inline-form-row-label">在右侧查看</span>
          <span className="inline-form-row-chevron">›</span>
        </div>
      </button>
      <div className="inline-form-options" style={{ marginTop: 6 }}>
        <button
          type="button"
          className="inline-form-row"
          disabled={!canGenerate}
          onClick={onGenerateRequirements}
        >
          <span className="inline-form-row-icon" aria-hidden>↪</span>
          <span className="inline-form-row-label">生成需求分析</span>
          <span className="inline-form-row-chevron">›</span>
        </button>
      </div>
    </div>
  );
}

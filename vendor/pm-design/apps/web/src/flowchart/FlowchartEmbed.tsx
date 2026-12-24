import { FlowchartCanvas } from "./FlowchartCanvas";
import { parseFlowDoc } from "./model";

type Props = {
  source: string;
  /** 是否允许保存修改（有写回 Markdown 回调时为 true） */
  canEdit: boolean;
  /** 点击预览时打开编辑器（由 MarkdownView 托管弹窗，避免重渲染闪退） */
  onOpen: () => void;
  /** 弹窗打开时隐藏预览画布，减少双 ReactFlow 抢焦点 */
  showCanvas?: boolean;
};

/** Markdown 内嵌流程图预览；弹窗由上层 MarkdownView 托管 */
export function FlowchartEmbed({
  source,
  canEdit,
  onOpen,
  showCanvas = true,
}: Props) {
  const doc = parseFlowDoc(source);

  return (
    <div className="pm-flow-embed">
      <button
        type="button"
        className="pm-flow-embed-hit"
        onClick={onOpen}
        aria-label={canEdit ? "打开流程图编辑器" : "查看流程图"}
      >
        <span className="pm-flow-embed-badge">
          流程图
          {canEdit ? " · 点击编辑" : " · 点击放大查看"}
        </span>
        {showCanvas ? (
          <div className="pm-flow-embed-canvas" aria-hidden>
            <FlowchartCanvas doc={doc} editable={false} preview />
          </div>
        ) : (
          <div className="pm-flow-embed-canvas pm-flow-embed-canvas--paused">
            <span className="meta">编辑中…</span>
          </div>
        )}
      </button>
    </div>
  );
}

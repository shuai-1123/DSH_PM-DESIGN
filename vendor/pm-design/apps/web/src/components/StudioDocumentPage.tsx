import {BoardPage} from '../board/BoardPage';
import { useEffect, useState } from "react";
import type { ScopeBindingOverride } from "../impactScope";
import { isPlaceholderDocContent } from "../docPlaceholder";
import { formatDocContentForPreview } from "../docPreviewFormat";
import { TyporaEditor } from "./TyporaEditor";
import { MarkdownView } from "./MarkdownView";
import { PrdPreviewEmpty } from "./PrdPreviewEmpty";
import { FlowchartEditorDialog } from "../flowchart/FlowchartEditorDialog";
import { MindmapEditorDialog } from "../mindmap/MindmapEditorDialog";
import { createDefaultFlowDoc, serializeFlowDoc } from "../flowchart/model";
import { DEFAULT_MINDMAP_DOC, serializeMindmapDoc } from "../mindmap/model";

type Props = {
  page: ScopeBindingOverride;
  requirements: string;
  canEdit: boolean;
  busy?: boolean;
  projectId: string;
  onSaveBackground: (content: string, linkedToRequirements: boolean) => void;
  onSaveDiagram: (scopeId: string, content: string) => void;
};

function diagramSource(page: ScopeBindingOverride): string {
  if (page.pageContent && page.pageContent.trim()) return page.pageContent;
  if (page.pageKind === "flowchart") return serializeFlowDoc(createDefaultFlowDoc());
  return serializeMindmapDoc(DEFAULT_MINDMAP_DOC);
}

/** 需求背景、流程图、思维导图占满右侧，不再显示 PRD 页签 */
export function StudioDocumentPage({
  page,
  requirements,
  canEdit,
  busy,
  projectId,
  onSaveBackground,
  onSaveDiagram,
}: Props) {
  const linkedRequirements = page.pageKind === "background" && page.assetKey === "requirements";
  const backgroundSource = linkedRequirements ? requirements : page.pageContent || "";
  const [draft, setDraft] = useState(backgroundSource);
  const [mode, setMode] = useState<"preview" | "edit">("preview");

  useEffect(() => {
    setDraft(backgroundSource);
    setMode("preview");
  }, [page.scopeId, backgroundSource]);

  const backgroundEmpty = isBlankBackground(backgroundSource);

  if (page.pageKind === "board") return <BoardPage key={page.scopeId} source={page.pageContent||""} canEdit={canEdit} busy={busy} onSave={content=>onSaveDiagram(page.scopeId,content)}/>;

  if (page.pageKind === "flowchart") {
    return (
      <FlowchartEditorDialog
        key={page.scopeId}
        embedded
        open
        source={diagramSource(page)}
        canEdit={canEdit && !busy}
        title={page.title || "流程图"}
        onClose={() => undefined}
        onSave={(content) => onSaveDiagram(page.scopeId, content)}
      />
    );
  }

  if (page.pageKind === "mindmap") {
    return (
      <MindmapEditorDialog
        key={page.scopeId}
        embedded
        open
        source={diagramSource(page)}
        canEdit={canEdit && !busy}
        onClose={() => undefined}
        onSave={(content) => onSaveDiagram(page.scopeId, content)}
      />
    );
  }

  return (
    <div className="studio-background-page">
      <div className="studio-background-toolbar">
        <strong>{page.title || "需求背景"}</strong>
        <div className="studio-background-actions">
          <button
            type="button"
            className={`btn btn-ghost ${mode === "preview" ? "is-active" : ""}`}
            onClick={() => setMode("preview")}
          >
            预览
          </button>
          {canEdit ? (
            <button
              type="button"
              className={`btn btn-ghost ${mode === "edit" ? "is-active" : ""}`}
              onClick={() => {
                setDraft(backgroundSource);
                setMode("edit");
              }}
            >
              编辑
            </button>
          ) : null}
          {canEdit && mode === "edit" ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => onSaveBackground(draft, linkedRequirements)}
            >
              {busy ? "保存中…" : "保存"}
            </button>
          ) : null}
        </div>
      </div>
      {mode === "edit" && canEdit ? (
        <TyporaEditor
          value={draft}
          onChange={setDraft}
          fillHeight
          hoverOutline
          disabled={busy}
          projectId={projectId}
        />
      ) : (
        <div className="prototype-studio-prd-preview">
          {backgroundEmpty ? (
            <PrdPreviewEmpty message="暂无需求背景。点击右上角「编辑」撰写，或通过「继续对话」生成需求分析，生成后将在这里展示。" />
          ) : (
            <MarkdownView hoverOutline>
              {formatDocContentForPreview("requirements", backgroundSource)}
            </MarkdownView>
          )}
        </div>
      )}
    </div>
  );
}

function isBlankBackground(content: string): boolean {
  if (isPlaceholderDocContent("requirements", content)) return true;
  const body = content.replace(/^#{1,6}\s+.*$/gm, "").trim();
  return !body;
}

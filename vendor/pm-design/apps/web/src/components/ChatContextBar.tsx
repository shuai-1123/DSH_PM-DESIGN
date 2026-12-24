import { api } from "../api";
import { isImageAttachmentFilename } from "../chatDisplay";
import {
  KnowledgeCiteModal,
  type KnowledgeCiteResult,
} from "./KnowledgeCiteModal";
import { MarkdownView } from "./MarkdownView";

export type CitationPick = {
  id: string;
  docId?: string;
  title: string;
  heading: string;
  snippet: string;
  content: string;
};

export type AttachmentPick = {
  id: string;
  filename: string;
  size: number;
  hasText: boolean;
};

function escapeMarkdownAlt(value: string) {
  return String(value || "").replace(/([\\\]])/g, "\\$1");
}

export function attachmentMarkdown(
  projectId: string,
  attachment: Pick<AttachmentPick, "id" | "filename">,
) {
  const url = `/api/projects/${encodeURIComponent(projectId)}/attachments/${encodeURIComponent(attachment.id)}/file`;
  return `![${escapeMarkdownAlt(attachment.filename)}](${url} "点击放大查看")`;
}

/** 把本地文件上传为项目附件（聊天页点选 / 拖拽共用） */
export async function uploadAttachmentFiles(
  projectId: string,
  files: FileList | File[] | null,
  existing: AttachmentPick[] = [],
  opts?: { kind?: "media" | "file" },
): Promise<AttachmentPick[]> {
  if (!files?.length) return existing;
  const kind = opts?.kind === "file" ? "file" : undefined;
  const next = [...existing];
  for (const file of Array.from(files)) {
    const isText =
      /^text\//.test(file.type) ||
      /\.(md|txt|csv|json|ts|tsx|js|jsx|css|html|yml|yaml|log)$/i.test(
        file.name,
      );
    let body: Record<string, unknown>;
    if (isText) {
      body = {
        filename: file.name,
        mime: file.type || "text/plain",
        content: await file.text(),
      };
    } else {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      body = {
        filename: file.name,
        mime: file.type || "application/octet-stream",
        content: btoa(binary),
        binaryBase64: true,
      };
    }
    if (kind) body.kind = kind;
    const r = await api<{
      attachment: {
        id: string;
        filename: string;
        size: number;
        hasText: boolean;
      };
    }>(`/api/projects/${projectId}/attachments`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    next.push({
      id: r.attachment.id,
      filename: r.attachment.filename,
      size: r.attachment.size,
      hasText: r.attachment.hasText,
    });
  }
  return next;
}

type Props = {
  projectId: string;
  disabled?: boolean;
  citations: CitationPick[];
  attachments: AttachmentPick[];
  citedContext: KnowledgeCiteResult | null;
  kbOpen: boolean;
  onKbOpenChange: (open: boolean) => void;
  onCitationsChange: (next: CitationPick[]) => void;
  onAttachmentsChange: (next: AttachmentPick[]) => void;
  onCitedContextChange: (next: KnowledgeCiteResult | null) => void;
  onCitedHint?: (msg: string) => void;
};

/**
 * 对话上下文条：只展示已选引用/附件芯片 + 知识库弹窗。
 * 入口图标在输入栏左侧，不再提供「导入文档 / 附件」文字按钮。
 */
export function ChatContextBar({
  projectId,
  disabled,
  citations,
  attachments,
  citedContext,
  kbOpen,
  onKbOpenChange,
  onCitationsChange,
  onAttachmentsChange,
  onCitedContextChange,
  onCitedHint,
}: Props) {
  const hasChips =
    Boolean(citedContext) || citations.length > 0 || attachments.length > 0;
  const imageAttachments = attachments.filter((attachment) =>
    isImageAttachmentFilename(attachment.filename),
  );
  const fileAttachments = attachments.filter(
    (attachment) => !isImageAttachmentFilename(attachment.filename),
  );

  return (
    <>
      {hasChips ? (
        <div className="chat-context-bar">
          <div className="chat-context-chips">
            {citedContext ? (
              <span className="chat-context-chip" key="ai-cite">
                知识库 · {citedContext.query.slice(0, 24) || "已引用"}
                <button
                  type="button"
                  className="chat-context-chip-x"
                  aria-label="移除引用"
                  onClick={() => onCitedContextChange(null)}
                >
                  ×
                </button>
              </span>
            ) : null}
            {citations.map((c) => (
              <span className="chat-context-chip" key={c.id}>
                引用 · {c.title}
                {c.heading ? ` / ${c.heading}` : ""}
                <button
                  type="button"
                  className="chat-context-chip-x"
                  aria-label="移除引用"
                  onClick={() =>
                    onCitationsChange(citations.filter((x) => x.id !== c.id))
                  }
                >
                  ×
                </button>
              </span>
            ))}
            {fileAttachments.map((a) => (
              <span className="chat-context-chip is-file" key={a.id}>
                附件 · {a.filename}
                <button
                  type="button"
                  className="chat-context-chip-x"
                  aria-label="移除附件"
                  onClick={() =>
                    onAttachmentsChange(
                      attachments.filter((x) => x.id !== a.id),
                    )
                  }
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          {imageAttachments.length ? (
            <div className="chat-context-images" aria-label="已上传截图">
              {imageAttachments.map((attachment) => (
                <div className="chat-context-image" key={attachment.id}>
                  <MarkdownView className="chat-context-image-thumb">
                    {attachmentMarkdown(projectId, attachment)}
                  </MarkdownView>
                  <div className="chat-context-image-meta">
                    <span title={attachment.filename}>{attachment.filename}</span>
                    <span>点击图片放大</span>
                  </div>
                  <button
                    type="button"
                    className="chat-context-image-remove"
                    aria-label={`移除截图 ${attachment.filename}`}
                    onClick={() =>
                      onAttachmentsChange(
                        attachments.filter((item) => item.id !== attachment.id),
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <KnowledgeCiteModal
        open={kbOpen}
        projectId={projectId}
        disabled={disabled}
        onClose={() => onKbOpenChange(false)}
        onCite={(r) => {
          onCitedContextChange(r);
          onKbOpenChange(false);
          onCitedHint?.(
            "已一键引用，发送消息时会连同你的输入交给 AI 做产品设计。",
          );
        }}
      />
    </>
  );
}

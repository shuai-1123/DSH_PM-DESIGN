import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

type Props = {
  /** 有项目时走旧路径（内部已按团队过滤）；无项目时走 /api/knowledge */
  projectId?: string;
  canEdit: boolean;
  onView: () => void;
};

type KnowledgeRootInfo = {
  rootPath: string | null;
  ok?: boolean;
  canPickNative?: boolean;
};

function knowledgeBase(projectId?: string) {
  const pid = String(projectId || "").trim();
  return pid ? `/api/projects/${pid}/knowledge` : "/api/knowledge";
}

export function KnowledgePanel({ projectId, canEdit, onView }: Props) {
  const [rootInfo, setRootInfo] = useState<KnowledgeRootInfo | null>(null);
  const [rootDraft, setRootDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const base = knowledgeBase(projectId);

  const loadRoot = useCallback(async () => {
    const r = await api<KnowledgeRootInfo>(`${base}/root`);
    setRootInfo(r);
    if (r.rootPath) setRootDraft(r.rootPath);
  }, [base]);

  useEffect(() => {
    onView();
  }, [onView]);

  useEffect(() => {
    loadRoot().catch((e) =>
      setError(e instanceof Error ? e.message : "加载失败"),
    );
  }, [loadRoot]);

  async function saveRootPath() {
    if (!canEdit) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{ ok: boolean; rootPath: string }>(`${base}/root`, {
        method: "PUT",
        body: JSON.stringify({ path: rootDraft.trim() }),
      });
      setRootInfo({ rootPath: r.rootPath, ok: true });
      setMsg(`已绑定文件夹：${r.rootPath}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存路径失败");
    } finally {
      setBusy(false);
    }
  }

  async function pickRootFolder() {
    if (!canEdit) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{ ok: boolean; rootPath: string }>(
        `${base}/root/pick`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
      setRootDraft(r.rootPath);
      setRootInfo({ rootPath: r.rootPath, ok: true, canPickNative: true });
      setMsg(`已选择并绑定：${r.rootPath}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "选择文件夹失败");
    } finally {
      setBusy(false);
    }
  }

  async function clearRootPath() {
    if (!canEdit) return;
    if (!confirm("取消绑定后，一键引用需重新选择文件夹。确定？")) return;
    try {
      await api(`${base}/root`, { method: "DELETE" });
      setRootInfo({ rootPath: null });
      setRootDraft("");
      setMsg("已取消文件夹绑定");
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失败");
    }
  }

  return (
    <div className={`kb-manage${projectId ? " is-embedded" : " kb-manage-page"}`}>
      <section className="kb-root-panel kb-connect-card">
        <div className="kb-root-panel-head">
          <span className="kb-connect-icon" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none"><path d="M3.5 6.5h6l2 2H20.5v10.75a1.75 1.75 0 0 1-1.75 1.75H5.25a1.75 1.75 0 0 1-1.75-1.75z" /><path d="M3.5 10h17" /></svg>
          </span>
          <span>
            <strong>知识库文件夹</strong>
            <span className="meta">一键引用时，AI 将直接读取该文件夹中的资料</span>
          </span>
        </div>
        <div className="kb-root-actions">
          <input
            type="text"
            className="kb-root-input"
            value={rootDraft}
            disabled={!canEdit || busy}
            placeholder="本机文件夹路径，如 ~/Documents/notes"
            onChange={(e) => setRootDraft(e.target.value)}
          />
          {canEdit ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => void pickRootFolder()}
                title="macOS 弹出系统选文件夹"
              >
                选择文件夹
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => void saveRootPath()}
              >
                保存路径
              </button>
              {rootInfo?.rootPath ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => void clearRootPath()}
                >
                  取消绑定
                </button>
              ) : null}
            </>
          ) : null}
        </div>
        {rootInfo?.rootPath ? (
          <p className="meta kb-root-status ok-line">
            已绑定：<code>{rootInfo.rootPath}</code>
            {!rootInfo.ok ? (
              <span className="error-inline"> · 路径当前不可用，请重新选择</span>
            ) : null}
          </p>
        ) : (
          <p className="meta kb-root-status">
            尚未绑定。选择或填写本机任意文件夹路径即可。
          </p>
        )}
        {!projectId ? (
          <div className="kb-connect-flow" aria-label="知识库使用流程">
            <span><b>1</b>连接资料</span><i>→</i>
            <span><b>2</b>AI 检索逻辑</span><i>→</i>
            <span><b>3</b>引用到设计</span>
          </div>
        ) : null}
      </section>

      {error ? <div className="error">{error}</div> : null}
      {msg ? <div className="ok">{msg}</div> : null}
    </div>
  );
}

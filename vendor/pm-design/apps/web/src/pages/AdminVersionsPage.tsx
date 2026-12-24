import {ReleaseProgressPanel} from "../components/ReleaseProgressPanel";
import type {ReleaseProgress} from "../../../shared/releaseProgress.js";
import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { ReleaseItemsEditor } from "../components/ReleaseItemsEditor";
import { ReleaseHighlightsDialog } from "../components/ReleaseHighlightsDialog";
import { newReleaseHighlight, legacyReleaseHighlights, type ReleaseHighlight } from "../releaseHighlights";
import { AdminShell } from "../components/AdminShell";


type ReleaseStatus = "draft" | "publishing" | "published" | "failed";

type AppRelease = {
  id: string;
  version: string;
  notes: string;
  items: ReleaseHighlight[];
  status: ReleaseStatus;
  createdAt: string;
  publishedAt: string | null;
  errorMessage: string;
  progressStage: string;
  progressMessage: string;
  startedAt: string | null;
  progress: ReleaseProgress | null;
};

const STATUS_LABEL: Record<ReleaseStatus, string> = {
  draft: "草稿",
  publishing: "发布中",
  published: "已发布",
  failed: "失败",
};

/**
 * 管理员：填写版本号与更新说明，本机一键打包并同步到 pmhub.fun。
 */
export function AdminVersionsPage() {
  const { user, loading: authLoading } = useAuth();
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const [version, setVersion] = useState("");
  const [items, setItems] = useState<ReleaseHighlight[]>(() => [newReleaseHighlight()]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [releases, setReleases] = useState<AppRelease[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [pollingId, setPollingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<{ releases: AppRelease[] }>("/api/admin/releases");
    setReleases(r.releases || []);
    const active = (r.releases || []).find((x) => x.status === "publishing");
    setPollingId(active?.id || null);
    if (active) { setError(""); setHint(active.progressMessage || "正在发布…请勿重复启动。"); }
  }, []);

  useEffect(() => {
    if (user?.accountRole !== "admin" || !localHost) return;
    load().catch((e) =>
      setError(e instanceof Error ? e.message : "加载失败"),
    );
  }, [load, user?.accountRole]);

  // A stopped upload can be resumed by the local recovery worker. Rediscover it
  // after polling a terminal state so an old interruption does not stay on screen.
  useEffect(() => {
    if (user?.accountRole !== "admin" || !localHost || pollingId) return;
    const timer = window.setInterval(() => { void load().catch(() => undefined); }, 5000);
    return () => window.clearInterval(timer);
  }, [load, pollingId, user?.accountRole, localHost]);

  useEffect(() => {
    if (!pollingId) return;
    let disposed=false,inFlight=false;
    const controller=new AbortController();
    const timer = window.setInterval(() => {
      if(inFlight)return;inFlight=true;
      api<{ release: AppRelease }>(`/api/admin/releases/${pollingId}`, {signal:controller.signal})
        .then((r) => {
          if(disposed)return;
          const rel = r.release;
          setReleases((prev) =>
            prev.map((x) => (x.id === rel.id ? rel : x)),
          );
          setError("");
          if (rel.status === "publishing") {
            setHint(rel.progressMessage || "正在发布…请勿关闭本机服务。");
            return;
          }
          setPollingId(null);
          if (rel.status === "published") {
            setHint(
              `v${rel.version} 已完成：官网更新日志、Mac/Windows 安装包与桌面更新提醒均已生效`,
            );
            setError("");
          } else if (rel.status === "failed") {
            setError(rel.errorMessage || "发布失败");
            setHint("");
          }
          void load().catch(() => undefined);
        })
        .catch((e) => {
          if(disposed)return;
          setHint("");
          setError(`发布状态暂时无法刷新：${e instanceof Error ? e.message : "请求失败"}。后台任务可能仍在运行，请勿重复发布。`);
        }).finally(()=>{inFlight=false;});
    }, 1500);
    return () => {disposed=true;controller.abort();window.clearInterval(timer);};
  }, [pollingId, load]);

  if (authLoading) {
    return <div className="center-screen">加载中…</div>;
  }
  if (!user || user.accountRole !== "admin") {
    return <Navigate to="/" replace />;
  }

  async function persistDraft() {
    const result = await api<{ release: AppRelease }>(editingId ? `/api/admin/releases/${editingId}` : "/api/admin/releases", {
      method: editingId ? "PATCH" : "POST", body: JSON.stringify({ version, items }),
    });
    setEditingId(result.release.id);
    return result.release;
  }

  async function editDraft(id: string) {
    setBusy(true); setError("");
    try {
      const { release } = await api<{ release: AppRelease }>(`/api/admin/releases/${id}`);
      setVersion(release.version);
      setItems(release.items?.length ? release.items : legacyReleaseHighlights(release.notes));
      setEditingId(id);
      setHint(`正在编辑 v${release.version}，保存将更新原草稿`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) { setError(error instanceof Error ? error.message : "读取草稿失败"); }
    finally { setBusy(false); }
  }

  async function saveDraft() {
    if (!localHost) return;
    setBusy(true);
    setError("");
    setHint("");
    try {
      await persistDraft();
      setHint("草稿已保存");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setBusy(false);
    }
  }

  async function submitPublish() {
    if (!localHost) return;
    setBusy(true);
    setError("");
    setHint("已提交发布，正在校验本机环境…");
    try {
      const created = await persistDraft();
      const id = created.id;
      const started = await api<{release: AppRelease}>(`/api/admin/releases/${id}/publish`, { method: "POST" });
      setHint(started.release.progressMessage || "正在发布…请勿关闭本机服务。");
      setPollingId(id);
      setEditingId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "发布失败");
      setHint("");
      await load().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function republish(id: string) {
    if (!localHost) return;
    setBusy(true);
    setError("");
    setHint("正在重新执行完整发布与线上校验…");
    try {
      const started = await api<{release: AppRelease}>(`/api/admin/releases/${id}/publish`, { method: "POST" });
      setHint(started.release.progressMessage || "正在发布…请勿关闭本机服务。");
      setPollingId(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "发布失败");
      setHint("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      <div className="od-main">
        <header className="od-topbar">
          <div className="od-topbar-left">
            <span className="od-page-title">Mac + Windows 联合发布</span>
          </div>
        </header>
        <div className="od-content admin-versions-page">
          {!localHost && <div className="pm-admin-cloud-note">安装包由本机 Mac 构建发布。请保持本机前后端服务运行，在 <a href="http://127.0.0.1:5173/admin/releases" target="_blank" rel="noreferrer">本机 PM DESIGN 后台</a> 登录管理员账号后执行发布。</div>}
          <p className="meta">
            点击「提交发布」会在<strong>本机 Mac monorepo</strong>上升版本，生成
            Mac Apple Silicon、Mac Intel 与 Windows x64 安装包，同步官网更新日志、下载页和自动更新源，
            最后进行线上校验。请用本机 <code>pnpm dev</code>（勿连接云端 API），
            并配置 SSH 免密到 pmhub.fun。
          </p>
          <div className="meta" style={{ marginTop: 10, lineHeight: 1.8 }}>
            <strong>本次发布范围：</strong>官网更新日志 ✓　Mac DMG/ZIP ✓　Windows x64 EXE ✓　桌面端更新提醒 ✓
            <br />
            Windows 包通过本机交叉构建；首次执行可能需要下载 Windows Node、Electron Builder 工具链。
          </div>

          <div className="inline-form" style={{ maxWidth: 980, marginTop: 16 }}>
            <label className="field">
              <span>版本号</span>
              <input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="例如 0.1.1"
                disabled={!localHost || busy || Boolean(pollingId)}
              />
            </label>
            <ReleaseItemsEditor items={items} onChange={setItems} disabled={!localHost || busy || Boolean(pollingId)} onError={setError} />
            <div className="row-actions" style={{ gap: 8, display: "flex" }}>
              <button type="button" className="btn" onClick={() => setPreview(true)}>预览用户更新页</button>
              {editingId && <button type="button" className="btn btn-ghost" disabled={busy || Boolean(pollingId)} onClick={() => { setEditingId(null); setVersion(""); setItems([newReleaseHighlight()]); setHint(""); }}>新建版本</button>}
              <button
                type="button"
                className="btn"
                disabled={!localHost || busy || Boolean(pollingId)}
                onClick={() => void saveDraft()}
              >
                保存草稿
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!localHost || busy || Boolean(pollingId)}
                onClick={() => void submitPublish()}
              >
                提交发布
              </button>
            </div>
          </div>

          {error ? <p className="form-error">{error}</p> : null}
          {hint ? <p className="meta">{hint}</p> : null}

          <h3 style={{ marginTop: 28, fontSize: 15 }}>历史版本</h3>
          {releases.length === 0 ? (
            <p className="meta">暂无记录</p>
          ) : (
            <ul className="admin-release-list" style={{ listStyle: "none", padding: 0 }}>
              {releases.map((r) => (
                <li
                  key={r.id}
                  style={{
                    borderTop: "1px solid var(--border, #e5e5e5)",
                    padding: "12px 0",
                  }}
                >
                  <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                    <strong>v{r.version}</strong>
                    <span className="meta">{STATUS_LABEL[r.status] || r.status}</span>
                    <span className="meta">{r.createdAt}</span>
                    {r.status === "failed" || r.status === "draft" ? (
                      <><button type="button" className="btn btn-ghost" disabled={!localHost || busy || Boolean(pollingId)} onClick={() => void editDraft(r.id)}>编辑条目</button><button
                        type="button"
                        className="btn btn-ghost"
                        disabled={!localHost || busy || Boolean(pollingId)}
                        onClick={() => void republish(r.id)}
                      >
                        {r.status === "failed" ? "重试发布" : "发布"}
                      </button></>
                    ) : null}
                  </div>
                  <p className="meta" style={{ whiteSpace: "pre-wrap", margin: "6px 0 0" }}>
                    {r.notes}
                  </p>
                  <ReleaseProgressPanel progress={r.progress} stage={r.progressStage} status={r.status} message={r.progressMessage} startedAt={r.startedAt}/>
                  {r.status === "failed" && r.errorMessage ? (
                    <p className="form-error" style={{ marginTop: 6 }}>
                      {r.errorMessage}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {preview && <ReleaseHighlightsDialog version={version} items={items} preview onClose={() => setPreview(false)} onComplete={() => setPreview(false)} />}
    </AdminShell>
  );
}

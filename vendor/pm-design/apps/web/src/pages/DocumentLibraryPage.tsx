import {EmptyState} from "../components/EmptyState";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { appNavItems } from "../appNav";
import {
  isRemoteShareConfigured,
  listLocalRemoteShareRecords,
  loadShareRemoteSettings,
} from "../shareRemote";
import { formatRelativeTime } from "./RequirementsListPage";

type DocItem = {
  id: string;
  projectId: string;
  projectName: string;
  token: string;
  url: string;
  path: string;
  mode: "project" | "snapshot";
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
};

type ProjectNode = {
  projectId: string;
  projectName: string;
  items: DocItem[];
};

type Selection =
  | { type: "root" }
  | { type: "project"; projectId: string };

let lastRemoteLibrarySyncKey = "";

function isLocalHostUrl(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1"
    );
  } catch {
    return true;
  }
}

/** 展示/复制用：优先远程分享服务器上的对外链接 */
function resolveShareUrl(item: DocItem): string {
  const remote = loadShareRemoteSettings();
  if (isRemoteShareConfigured(remote)) {
    const base = remote.serverBaseUrl.replace(/\/$/, "");
    return `${base}/share/${item.token}`;
  }
  if (item.url && !isLocalHostUrl(item.url)) return item.url;
  return item.url || `${window.location.origin}${item.path || `/share/${item.token}`}`;
}

/** 把本机已保存的远程分享同步进文档库 */
async function syncRemoteSharesIntoLibrary(ownerUserId: string) {
  const records = [
    ...new Map(
      listLocalRemoteShareRecords(ownerUserId).map((record) => [
        `${record.projectId}:${record.token}`,
        record,
      ]),
    ).values(),
  ];
  if (!records.length) return 0;
  const remote = loadShareRemoteSettings();
  const defaultBase = isRemoteShareConfigured(remote)
    ? remote.serverBaseUrl.replace(/\/$/, "")
    : "";
  const items = records.flatMap((r) => {
    const base = defaultBase || String(r.baseUrl || "").replace(/\/$/, "");
    const url = r.url && !isLocalHostUrl(r.url)
      ? r.url
      : base
        ? `${base}/share/${r.token}`
        : "";
    if (!url || isLocalHostUrl(url)) return [];
    return [{
      projectId: r.projectId,
      token: r.token,
      url,
      path: r.path || `/share/${r.token}`,
      mode: "snapshot" as const,
    }];
  });
  if (!items.length) return 0;
  const syncKey = `${ownerUserId}:${items
    .map((item) => `${item.projectId}:${item.token}:${item.url}`)
    .sort()
    .join("|")}`;
  if (syncKey === lastRemoteLibrarySyncKey) return 0;
  try {
    const result = await api<{ synced: number }>(
      "/api/document-library/register-batch",
      { method: "POST", body: JSON.stringify({ items }) },
    );
    lastRemoteLibrarySyncKey = syncKey;
    return result.synced || 0;
  } catch {
    return 0;
  }
}

/** 文档库：左侧需求树 + 右侧分享链接（交互对齐原型库） */
export function DocumentLibraryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState("");
  const [menuQuery, setMenuQuery] = useState("");
  const [selection, setSelection] = useState<Selection>({ type: "root" });
  const [expanded, setExpanded] = useState(true);

  const remoteReady = isRemoteShareConfigured();

  useEffect(() => {
    let cancelled = false;
    async function load(showLoading: boolean) {
      if (showLoading) setLoading(true);
      setError("");
      try {
        const result = await api<{ items: DocItem[]; total: number }>(
          "/api/document-library?page=1&pageSize=500",
        );
        if (!cancelled) setItems(result.items || []);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载失败");
          if (showLoading) setItems([]);
        }
      } finally {
        if (!cancelled && showLoading) setLoading(false);
      }
    }

    // 先展示服务端已有数据；浏览器历史分享在后台一次性补齐，不阻塞首屏。
    void load(true).then(async () => {
      if (!user?.id || cancelled) return;
      const syncedCount = await syncRemoteSharesIntoLibrary(user.id);
      if (syncedCount > 0 && !cancelled) await load(false);
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const deferredMenuQuery = useDeferredValue(menuQuery);

  const projects = useMemo(() => {
    const map = new Map<string, ProjectNode>();
    for (const item of items) {
      const key = item.projectId || item.id;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
        if (item.projectName) existing.projectName = item.projectName;
      } else {
        map.set(key, {
          projectId: key,
          projectName: item.projectName || "未命名需求",
          items: [item],
        });
      }
    }
    for (const node of map.values()) {
      node.items.sort((a, b) =>
        String(b.createdAt).localeCompare(String(a.createdAt)),
      );
    }
    return [...map.values()].sort((a, b) =>
      a.projectName.localeCompare(b.projectName, "zh"),
    );
  }, [items]);

  const filteredProjects = useMemo(() => {
    const q = deferredMenuQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.projectName.toLowerCase().includes(q) ||
        p.items.some((it) => resolveShareUrl(it).toLowerCase().includes(q)),
    );
  }, [projects, deferredMenuQuery]);

  const visibleLinks = useMemo(() => {
    if (selection.type === "root") {
      return filteredProjects.flatMap((p) => p.items);
    }
    const node = filteredProjects.find(
      (p) => p.projectId === selection.projectId,
    );
    return node?.items || [];
  }, [selection, filteredProjects]);

  const documentOverview = useMemo(() => {
    const recentItems = [...items]
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt).getTime() -
          new Date(a.updatedAt || a.createdAt).getTime(),
      )
      .slice(0, 6);
    return {
      snapshotCount: items.filter((item) => item.mode === "snapshot").length,
      creatorCount: new Set(items.map((item) => item.createdBy).filter(Boolean))
        .size,
      recentItems,
    };
  }, [items]);

  const selectedProjectName = useMemo(() => {
    if (selection.type === "root") return "全部分享";
    return (
      projects.find((p) => p.projectId === selection.projectId)?.projectName ||
      "分享链接"
    );
  }, [selection, projects]);

  async function copyLink(item: DocItem) {
    const url = resolveShareUrl(item);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(""), 1600);
    } catch {
      setError("复制失败，请手动选择链接");
    }
  }

  function openLink(item: DocItem) {
    window.open(resolveShareUrl(item), "_blank", "noopener,noreferrer");
  }

  return (
    <WorkspaceShell items={appNavItems()}>
      <div className="od-main od-doclib-page">
        <WorkspacePageHeader title="文档库" eyebrow="DOCUMENT LIBRARY" meta={`${items.length} 条分享`} contained />

        {error ? <div className="error">{error}</div> : null}

        <div className="od-doclib-layout">
          <aside className="od-doclib-tree">
            <div className="od-doclib-tree-search-wrap">
              <input
                className="od-doclib-tree-search"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder="搜索需求名称…"
                aria-label="搜索需求名称"
              />
            </div>

            <div
              className={`od-doclib-tree-row${selection.type === "root" ? " is-active" : ""}`}
            >
              <button
                type="button"
                className="od-doclib-tree-twist"
                aria-label={expanded ? "收起" : "展开"}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? "▾" : "▸"}
              </button>
              <button
                type="button"
                className="od-doclib-tree-label"
                onClick={() => {
                  setSelection({ type: "root" });
                  setExpanded(true);
                }}
              >
                <span className="od-doclib-tree-icon" aria-hidden>
                  ⊞
                </span>
                <span className="od-doclib-tree-text">文档库</span>
                <span className="od-doclib-tree-count">{items.length}</span>
              </button>
            </div>

            {loading ? (
              <p className="meta" style={{ padding: "8px 12px" }}>
                加载中…
              </p>
            ) : null}

            {!loading && expanded
              ? filteredProjects.map((p) => {
                  const active =
                    selection.type === "project" &&
                    selection.projectId === p.projectId;
                  return (
                    <div
                      key={p.projectId}
                      className={`od-doclib-tree-row${active ? " is-active" : ""}`}
                      style={{ paddingLeft: 22 }}
                    >
                      <button
                        type="button"
                        className="od-doclib-tree-label"
                        onClick={() =>
                          setSelection({
                            type: "project",
                            projectId: p.projectId,
                          })
                        }
                      >
                        <span className="od-doclib-tree-icon" aria-hidden>
                          ▣
                        </span>
                        <span className="od-doclib-tree-text" title={p.projectName}>
                          {p.projectName}
                        </span>
                        <span className="od-doclib-tree-count">
                          {p.items.length}
                        </span>
                      </button>
                    </div>
                  );
                })
              : null}

            {!loading && filteredProjects.length === 0 ? (
              <EmptyState compact title={menuQuery.trim()?"未找到相关设计":"暂无分享链接"} description="分享后的设计将显示在这里。"/>
            ) : null}
          </aside>

          <section className="od-doclib-detail">
            {loading ? (
              <p className="meta od-doclib-empty">加载中…</p>
            ) : selection.type === "root" ? (
              <div className="od-doclib-home">
                    <div className="od-doclib-home-actions">
                      <Link className="btn btn-primary" to="/requirements">打开需求</Link>
                      <span>{remoteReady ? "分享服务已连接" : "在需求中创建分享后，将自动收录到这里"}</span>
                    </div>

                <section className="od-doclib-home-stats" aria-label="文档库概览">
                  <div><strong>{items.length}</strong><span>分享链接</span></div>
                  <div><strong>{projects.length}</strong><span>关联需求</span></div>
                  <div><strong>{documentOverview.snapshotCount}</strong><span>快照版本</span></div>
                  <div><strong>{documentOverview.creatorCount}</strong><span>分享成员</span></div>
                </section>

                <section className="od-doclib-home-recent">
                  <div className="od-doclib-home-section-head">
                    <div><h3>最近分享</h3><p>继续查看最近交付的需求文档</p></div>
                    <span>{items.length} 条分享</span>
                  </div>
                  {documentOverview.recentItems.length ? (
                    <div className="od-doclib-home-grid">
                      {documentOverview.recentItems.map((item) => (
                        <button
                          type="button"
                          className="od-doclib-home-card"
                          key={item.id}
                          onClick={() => setSelection({ type: "project", projectId: item.projectId || item.id })}
                        >
                          <span className="od-doclib-home-card-icon" aria-hidden>
                            <svg viewBox="0 0 24 24" fill="none"><path d="M6 3.5h7.2L18 8.3v12.2H6z" /><path d="M13 3.5v5h5M8.8 12h6.4M8.8 15h6.4M8.8 18h3.8" /></svg>
                          </span>
                          <span className="od-doclib-home-card-copy">
                            <strong>{item.projectName}</strong>
                            <small>{item.createdByName || "未知成员"} · {formatRelativeTime(item.updatedAt || item.createdAt)}</small>
                          </span>
                          <span className="od-doclib-home-card-mode">{item.mode === "snapshot" ? "快照" : "持续更新"}</span>
                          <span className="od-doclib-home-card-arrow" aria-hidden>→</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <EmptyState title="还没有分享文档" description="打开设计并创建分享链接后，PRD 与原型会自动出现在这里。"/>
                  )}
                </section>
              </div>
            ) : (
              <>
                <header className="od-doclib-detail-head">
                  <div>
                    <h2>{selectedProjectName}</h2>
                    <p className="meta">{visibleLinks.length} 条分享链接{!remoteReady ? " · 打开需求点「分享」上传后会出现在这里" : ""}</p>
                  </div>
                </header>
                {visibleLinks.length === 0 ? (
                  <EmptyState title="该设计暂无分享链接" description="打开设计并创建分享链接后，链接会出现在这里。"/>
                ) : (
                  <ul className="od-doclib-list">
                {visibleLinks.map((item) => {
                  const url = resolveShareUrl(item);
                  return (
                    <li key={item.id} className="od-doclib-row">
                      <div className="od-doclib-main">
                        <div className="od-doclib-name-static">
                          {item.projectName}
                        </div>
                        <div className="od-doclib-meta">
                          <span>分享链接</span>
                          <span>·</span>
                          <span>{item.createdByName}</span>
                          <span>·</span>
                          <span title={item.createdAt}>
                            {formatRelativeTime(item.createdAt).replace(
                              "更新",
                              "创建",
                            )}
                          </span>
                        </div>
                        <div className="od-doclib-url" title={url}>
                          {url}
                        </div>
                      </div>
                      <div className="od-doclib-actions">
                        <button
                          type="button"
                          className="btn"
                          onClick={() => void copyLink(item)}
                        >
                          {copiedId === item.id ? "已复制" : "复制链接"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => openLink(item)}
                        >
                          打开
                        </button>
                      </div>
                    </li>
                  );
                })}
                  </ul>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}

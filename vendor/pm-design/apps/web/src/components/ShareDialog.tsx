import { useEffect, useState } from "react";
import { api,getAuthCloudBase } from "../api";
import {shareAccountAuthorization,verifyCloudShareIdentity} from "../shareIdentity";
import { useAuth } from "../auth";
import {
  buildImpactScopes,
  type ScopeBindingOverride,
} from "../impactScope";
import {
  isRemoteShareConfigured,
  loadRemoteShareRecord,
  loadShareRemoteSettings,
  publishShareSnapshot,
  revokeRemoteShareSnapshot,
  saveRemoteShareRecord,
  type RemoteShareRecord,
  type ShareScopeSnapshot,
} from "../shareRemote";
import {
  collectShareAttachments,
  collectProjectFilesForShare,
  extractProjectAttachmentIds,
  rewriteAttachmentUrlsForShare,
} from "../markdownImages";
import { countOrphanBlobImages } from "../authImages";

type Props = {
  projectId: string;
  canManage: boolean;
  open: boolean;
  onClose: () => void;
};

type LocalShareInfo = {
  token: string;
  createdAt: string;
  path: string;
  mode?: string;
};

type DocState = { content: string; revision: number };

function buildLocalShareUrl(path: string) {
  return `${window.location.origin}${path}`;
}

/** 分享弹层：优先上传到安装包内置的远程分享服务器 */
export function ShareDialog({ projectId, canManage, open, onClose }: Props) {
  const { user } = useAuth();
  const ownerUserId = user?.id || "";
  const remoteCfg = loadShareRemoteSettings();
  const useRemote = isRemoteShareConfigured(remoteCfg);

  const [share, setShare] = useState<LocalShareInfo | null>(null);
  const [remoteShare, setRemoteShare] = useState<RemoteShareRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setMsg("");
    let cancelled = false;

    (async () => {
      try {
        if (useRemote) {
          if (!ownerUserId) {
            if (!cancelled) setError("未登录，无法生成按账号隔离的分享链接");
            return;
          }
          // 文档库里的链接优先（同项目稳定地址）；本机 localStorage 可能还记着误生成的新 token
          let preferred: RemoteShareRecord | null = null;
          try {
            const lib = await api<{
              item?: {
                token: string;
                url: string;
                path?: string;
                createdAt?: string;
              } | null;
            }>(`/api/document-library/by-project/${projectId}`);
            if (cancelled) return;
            if (lib.item?.token && lib.item.url) {
              preferred = {
                token: lib.item.token,
                url: lib.item.url,
                path: lib.item.path || `/share/${lib.item.token}`,
                createdAt: lib.item.createdAt || new Date().toISOString(),
                baseUrl: remoteCfg.serverBaseUrl,
                ownerUserId,
                projectId,
              };
            }
          } catch {
            /* ignore */
          }

          const existing = loadRemoteShareRecord(projectId, ownerUserId);
          if (cancelled) return;
          const use =
            preferred ||
            (existing
              ? {
                  ...existing,
                  ownerUserId,
                  projectId,
                }
              : null);

          if (use) {
            saveRemoteShareRecord(projectId, use, ownerUserId);
            setRemoteShare(use);
            setShare(null);
            try {
              const project = await api<{ project: { name: string } }>(
                `/api/projects/${projectId}`,
              );
              if (!cancelled) {
                await api("/api/document-library/register", {
                  method: "POST",
                  body: JSON.stringify({
                    projectId,
                    projectName: project.project.name,
                    token: use.token,
                    url: use.url,
                    path: use.path || `/share/${use.token}`,
                    mode: "snapshot",
                  }),
                });
              }
            } catch {
              /* ignore */
            }
            if (canManage && !cancelled) await publishRemote();
            return;
          }

          // HARNESS_DIRECT_SHARE: the project Share action explicitly publishes the current saved snapshot.
          if (canManage && !cancelled) await publishRemote();
          return;
        }

        const r = await api<{ share: LocalShareInfo | null }>(
          `/api/projects/${projectId}/share`,
        );
        if (cancelled) return;
        setRemoteShare(null);
        if (r.share) {
          setShare(r.share);
          return;
        }
        if (canManage) {
          const created = await api<{ share: LocalShareInfo }>(
            `/api/projects/${projectId}/share`,
            { method: "POST" },
          );
          if (!cancelled) {
            setShare(created.share);
            setMsg("分享链接已生成");
          }
        } else {
          setShare(null);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载失败");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open 时按当前配置拉一次
  }, [open, projectId, canManage, useRemote, ownerUserId]);

  async function collectSnapshot() {
    const [project, requirements, prd, prototype, bindingsRes] =
      await Promise.all([
        api<{ project: { name: string; description?: string } }>(
          `/api/projects/${projectId}`,
        ),
        api<{ document: DocState }>(
          `/api/projects/${projectId}/documents/requirements`,
        ),
        api<{ document: DocState }>(
          `/api/projects/${projectId}/documents/prd`,
        ),
        api<{ document: DocState }>(
          `/api/projects/${projectId}/documents/prototype`,
        ),
        api<{
          bindings?: ScopeBindingOverride[];
          navOrder?: string[];
          revision?: number;
        }>(`/api/projects/${projectId}/scope-bindings`).catch(() => ({
          bindings: [] as ScopeBindingOverride[],
          navOrder: [] as string[],
        })),
      ]);

    const bindings = bindingsRes.bindings || [];
    const navOrder = bindingsRes.navOrder || [];
    const impactScopes = buildImpactScopes(
      requirements.document.content,
      prd.document.content,
      prototype.document.content,
      bindings,
      navOrder,
    );
    const scopes: ShareScopeSnapshot[] = impactScopes.map((s) => ({
      id: s.id,
      title: s.title,
      prdMarkdown: s.prdMarkdown,
      screenId: s.screenId,
      overlayId: s.overlayId,
      surfaceKind: s.surfaceKind,
      parentScreenId: s.parentScreenId,
      platform: s.platform ?? null,
      linkStatus: s.linkStatus,
      bindingMode: s.bindingMode,
      isManualScope: s.isManualScope,
      // 不再预烘焙整份 HTML（体积大且易导致分享页无法按范围切换）；
      // 分享页用完整 prototype + 与工作室相同的 activate 逻辑渲染，保证可交互。
    }));

    const attachments = await collectShareAttachments(
      projectId,
      requirements.document.content,
      prd.document.content,
      prototype.document.content,
      ...scopes.map((s) => s.prdMarkdown),
    );
    const filePack = await collectProjectFilesForShare(projectId, extractProjectAttachmentIds(requirements.document.content, prd.document.content, prototype.document.content, ...scopes.map(s=>s.prdMarkdown)));
    Object.assign(attachments, filePack.attachments);

    const neededIds = extractProjectAttachmentIds(
      requirements.document.content,
      prd.document.content,
      prototype.document.content,
      ...scopes.map((s) => s.prdMarkdown),
    );
    const packedIds = Object.keys(attachments);
    const missingCount = neededIds.filter((id) => !attachments[id]).length;
    const orphanBlobs = countOrphanBlobImages(
      requirements.document.content || "",
    ) + countOrphanBlobImages(prd.document.content || "") + countOrphanBlobImages(prototype.document.content || "");
    if(missingCount)throw new Error(`发布已阻止：${missingCount} 个引用附件无法读取，请修复后重试（${neededIds.filter(id=>!attachments[id]).join("、")}）`);
    if(orphanBlobs)throw new Error(`发布已阻止：有 ${orphanBlobs} 个临时图片地址，请先将图片保存为项目附件`);

    return {
      projectId,
      projectName: project.project.name,
      projectDescription: project.project.description || "",
      documents: {
        requirements: requirements.document,
        prd: prd.document,
        prototype: prototype.document,
      },
      bindings,
      navOrder,
      scopes,
      attachments,
      projectFiles: filePack.projectFiles,
      imagePack: {
        needed: neededIds.length,
        packed: packedIds.length,
        missing: missingCount,
        orphanBlobs,
      },
    };
  }

  async function publishRemote(cancelled = false) {
    if (!canManage) return;
    if (!ownerUserId) {
      setError("未登录，无法生成按账号隔离的分享链接");
      return;
    }
    setBusy(true);
    setError("");
    setMsg("");
    try {
      await verifyCloudShareIdentity(shareAccountAuthorization(),ownerUserId,getAuthCloudBase());
      const snap = await collectSnapshot();
      const prev = loadRemoteShareRecord(projectId, ownerUserId);
      // 文档库稳定链接优先，避免本机还记着误生成的新 token
      let shareToken = "";
      try {
        const lib = await api<{
          item?: { token?: string } | null;
        }>(`/api/document-library/by-project/${projectId}`);
        shareToken = String(lib.item?.token || "").trim();
      } catch {
        /* ignore */
      }
      if (!shareToken) shareToken = prev?.token || "";
      // 复用旧 token，把附件路径改成分享主机可访问的地址（不要把大图内联进 Markdown，
      // 否则 react-markdown 默认会清掉 data: 且 JSON 过大易卡顿）
      const rewrite = (text: string) =>
        shareToken ? rewriteAttachmentUrlsForShare(text, shareToken) : text;
      const docs = {
        requirements: {
          ...snap.documents.requirements,
          content: rewrite(snap.documents.requirements.content),
        },
        prd: {
          ...snap.documents.prd,
          content: rewrite(snap.documents.prd.content),
        },
        prototype: {
          ...snap.documents.prototype,
          content: rewrite(snap.documents.prototype.content),
        },
      };
      const scopes = snap.scopes.map((s) => ({
        ...s,
        prdMarkdown: rewrite(s.prdMarkdown || ""),
      }));

      const record = await publishShareSnapshot({
        baseUrl: remoteCfg.serverBaseUrl,
        publishKey: remoteCfg.publishKey,
        token: shareToken || undefined,
        ownerUserId,
        projectId: snap.projectId,
        projectName: snap.projectName,
        projectDescription: snap.projectDescription,
        documents: docs,
        bindings: snap.bindings,
        navOrder: snap.navOrder,
        scopes,
        attachments: snap.attachments,
        projectFiles: snap.projectFiles,
      });
      let libraryNote = "";
      try {
        await api("/api/prototype-library/sync-share", { method: "POST", body: JSON.stringify({ projectId, prototypeHtml: snap.documents.prototype.content }) });
        libraryNote = "，已同步原型库";
      } catch (err) {
        libraryNote = "；原型库同步失败，请重新上传重试：" + (err instanceof Error ? err.message : "未知错误");
      }
      if (cancelled) return;
      saveRemoteShareRecord(projectId, record, ownerUserId);
      setRemoteShare(record);
      let versionNote = "";
      try {
        const ver = await api<{ recorded?: boolean; label?: string }>(
          `/api/projects/${projectId}/versions/from-share`,
          { method: "POST", body: JSON.stringify({}) },
        );
        if (ver.recorded) versionNote = "，并已记录版本";
      } catch {
        versionNote = "；分享已成功，但版本同步失败，请刷新后重新上传同步";
      }
      let imageNote = "";
      if (snap.imagePack.orphanBlobs > 0) {
        imageNote = `（发现 ${snap.imagePack.orphanBlobs} 张失效图片：文档里存的是临时 blob 地址，分享页无法显示。请回到 PRD 编辑，删除裂图后重新粘贴/上传，保存后再分享）`;
        setError(
          `分享已上传，但有 ${snap.imagePack.orphanBlobs} 张图是失效的临时地址（blob），分享页看不了。请在 PRD 里删掉裂图并重新插入图片，保存后再点「重新上传最新内容」。`,
        );
      } else if (snap.imagePack.needed > 0) {
        if (snap.imagePack.missing > 0) {
          imageNote = `（有 ${snap.imagePack.missing} 张图未能打包，请重新登录后再上传）`;
          setError(
            `分享已上传，但有 ${snap.imagePack.missing} 张 PRD 图片没打进快照，分享页会只显示 image.png。请确认已登录后点「重新上传最新内容」。若仍不行，请更新并重启分享主机后再上传。`,
          );
        } else {
          imageNote = `（已打包 ${snap.imagePack.packed} 张图）`;
        }
      } else if (
        /image\.png|!\[[^\]]*\]\(blob:/i.test(
          snap.documents.prd.content || "",
        )
      ) {
        imageNote = "（PRD 中可能仍有无法分享的图片，请检查是否显示为裂图）";
      }
      const fileCount = snap.projectFiles?.length || 0;
      const fileNote = fileCount > 0 ? `（已打包 ${fileCount} 个附件）` : "";
      setMsg(
        (prev ? "分享内容已更新" : "分享链接已生成") + libraryNote +
          versionNote +
          imageNote +
          fileNote,
      );
      try {
        await api("/api/document-library/register", {
          method: "POST",
          body: JSON.stringify({
            projectId,
            projectName: snap.projectName,
            token: record.token,
            url: record.url,
            path: record.path || `/share/${record.token}`,
            mode: "snapshot",
          }),
        });
      } catch {
        /* 登记失败不影响分享本身 */
      }
    } catch (err) {
      if (!cancelled) {
        setMsg("");
        setError(err instanceof Error ? err.message : "上传失败");
      }
    } finally {
      if (!cancelled) setBusy(false);
    }
  }

  async function createShare() {
    if (!canManage) return;
    if (useRemote) {
      await publishRemote();
      return;
    }
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{ share: LocalShareInfo }>(
        `/api/projects/${projectId}/share`,
        { method: "POST" },
      );
      setShare(r.share);
      let versionNote = "";
      try {
        const ver = await api<{ recorded?: boolean }>(
          `/api/projects/${projectId}/versions/from-share`,
          { method: "POST", body: JSON.stringify({}) },
        );
        if (ver.recorded) versionNote = "，并已记录版本";
      } catch {
        /* ignore */
      }
      setMsg(`分享链接已生成${versionNote}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setBusy(false);
    }
  }

  async function revokeShare() {
    if (!canManage) return;
    if (!confirm("确定关闭分享？链接将立即失效。")) return;
    setBusy(true);
    setError("");
    setMsg("");
    try {
      if (useRemote && remoteShare) {
        await revokeRemoteShareSnapshot({
          baseUrl: remoteCfg.serverBaseUrl,
          publishKey: remoteCfg.publishKey,
          token: remoteShare.token,
        });
        try {
          await api(`/api/document-library/${remoteShare.token}`, {
            method: "DELETE",
          });
        } catch {
          /* ignore */
        }
        saveRemoteShareRecord(projectId, null, ownerUserId);
        setRemoteShare(null);
        setMsg("已关闭远程分享");
      } else {
        await api(`/api/projects/${projectId}/share`, { method: "DELETE" });
        setShare(null);
        setMsg("已关闭分享");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "关闭失败");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    const url = useRemote
      ? remoteShare?.url || ""
      : share
        ? buildLocalShareUrl(share.path)
        : "";
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setMsg("链接已复制");
    } catch {
      setError("复制失败，请手动选中链接复制");
    }
  }

  if (!open) return null;

  const url = useRemote
    ? remoteShare?.url || ""
    : share
      ? buildLocalShareUrl(share.path)
      : "";
  const hasShare = useRemote ? Boolean(remoteShare) : Boolean(share);
  const openHref = useRemote ? remoteShare?.url || "#" : share?.path || "#";

  return (
    <div className="share-dialog-backdrop" onClick={onClose} role="presentation">
      <div
        className="share-dialog panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-dialog-head">
          <h2 id="share-dialog-title">分享项目</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            关闭
          </button>
        </div>

        {(
          <p className="meta share-dialog-desc">
            点击分享即生成当前已保存的原型和 PRD 链接。后续本地修改不会自动上传，再次分享可更新同一链接。
          </p>
        )}

        {error ? <div className="error">{error}</div> : null}
        {msg ? <div className="ok">{msg}</div> : null}

        {hasShare ? (
          <div className="share-dialog-body">
            <label className="field">
              <span>分享链接</span>
              <div className="share-link-row">
                <input
                  className="share-link-input"
                  value={url}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={copyLink}
                >
                  复制
                </button>
              </div>
            </label>
            <div className="toolbar share-dialog-actions">
              {canManage ? (
                <>
                  {useRemote ? (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busy}
                      onClick={() => void publishRemote()}
                    >
                      {busy ? "上传中…" : "重新上传最新内容"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() => void revokeShare()}
                  >
                    关闭分享
                  </button>
                </>
              ) : null}
              <a
                className="btn btn-ghost"
                href={openHref}
                target="_blank"
                rel="noreferrer"
              >
                打开预览
              </a>
            </div>
          </div>
        ) : (
          <div className="share-dialog-body">
            <p className="meta">
              {busy ? "处理中…" : "还没有分享链接，请重试。"}
            </p>
            {canManage ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => void createShare()}
              >
                {busy
                  ? useRemote
                    ? "上传中…"
                    : "生成中…"
                  : useRemote
                    ? "上传并生成链接"
                    : "生成分享链接"}
              </button>
            ) : (
              <p className="meta">只有 owner / editor 可以生成分享链接。</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

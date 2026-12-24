import { useEffect, useState } from "react";
import type { PmDesktopUpdateSnapshot } from "../desktop";

const DISMISS_KEY = "pm-design-update-dismissed-version";

type Props = {
  /** 可选：从官网 releases.json 拉取的更新说明兜底 */
  fallbackNotes?: string;
};

/**
 * 首页「有新版本」卡片：展示版本 + 更新说明，一键下载并安装。
 * 仅桌面版显示；点「稍后」会记住本版本直到下次更高版本。
 */
export function HomeUpdateCard({ fallbackNotes = "" }: Props) {
  const [snap, setSnap] = useState<PmDesktopUpdateSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) || "");
    } catch {
      setDismissed("");
    }
  }, []);

  useEffect(() => {
    const api = window.pmDesignDesktop;
    if (!api?.isDesktop) return;

    void api.getUpdateStatus().then(setSnap).catch(() => undefined);

    const unsub =
      api.onUpdateEvent?.((next) => {
        setSnap(next);
        if (next.status === "error") {
          setBusy(false);
          setError(String(next.message || "更新失败"));
        } else if (next.status === "downloading" || next.status === "downloaded") {
          setBusy(true);
          setError("");
        } else if (next.status === "available" || next.status === "not-available") {
          setBusy(false);
        }
      }) || (() => {});

    // 进首页静默再查一次（启动弹窗点「稍后」后，这里仍能看到卡片）
    const timer = window.setTimeout(() => {
      void api.checkForUpdates().catch(() => undefined);
    }, 2500);

    return () => {
      unsub();
      window.clearTimeout(timer);
    };
  }, []);

  if (!window.pmDesignDesktop?.isDesktop) return null;

  const version = String(snap?.available?.version || "").trim();
  const available =
    Boolean(version) &&
    (snap?.status === "available" ||
      snap?.status === "downloading" ||
      snap?.status === "downloaded" ||
      (snap?.status === "error" && Boolean(version)));

  if (!available || !version) return null;
  if (dismissed && dismissed === version && snap?.status === "available") {
    return null;
  }

  const notes = String(
    snap?.available?.releaseNotes || fallbackNotes || "",
  ).trim();
  const percent =
    typeof snap?.percent === "number" ? Math.round(snap.percent) : null;
  const downloading = snap?.status === "downloading" || busy;

  async function onUpdateNow() {
    const api = window.pmDesignDesktop;
    if (!api) return;
    setBusy(true);
    setError("");
    try {
      if (api.downloadAndInstall) {
        await api.downloadAndInstall();
      } else {
        const downloaded = await api.downloadUpdate();
        if (downloaded.status === "error") {
          setError(downloaded.message || "下载失败");
          setBusy(false);
          return;
        }
        await api.quitAndInstall();
      }
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "更新失败");
    }
  }

  function onDismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, version);
    } catch {
      /* ignore */
    }
    setDismissed(version);
  }

  return (
    <aside className="home-update-card" aria-live="polite">
      <div className="home-update-card-main">
        <div className="home-update-card-kicker">发现新版本</div>
        <div className="home-update-card-title">
          v{version}
          {snap?.currentVersion ? (
            <span className="home-update-card-from">
              · 当前 {snap.currentVersion}
            </span>
          ) : null}
        </div>
        {notes ? (
          <p className="home-update-card-notes">{notes}</p>
        ) : (
          <p className="home-update-card-notes home-update-card-notes--muted">
            优先下载差分更新，必要时自动回退完整包；完成后会自动安装并重启。
          </p>
        )}
        {downloading && percent != null ? (
          <div className="home-update-progress" aria-hidden>
            <div
              className="home-update-progress-fill"
              style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
            />
          </div>
        ) : null}
        {error ? <div className="error home-update-card-error">{error}</div> : null}
      </div>
      <div className="home-update-card-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={downloading}
          onClick={() => void onUpdateNow()}
        >
          {downloading
            ? percent != null
              ? `更新中 ${percent}%`
              : "更新中…"
            : "一键更新"}
        </button>
        {snap?.status === "available" ? (
          <button
            type="button"
            className="btn btn-ghost"
            disabled={downloading}
            onClick={onDismiss}
          >
            稍后
          </button>
        ) : null}
      </div>
    </aside>
  );
}

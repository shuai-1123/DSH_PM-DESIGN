import { useEffect, useState } from "react";
import {
  api,
  apiUrl,
  getCloudApiBase,
  getToken,
  probeCloudApi,
  setCloudApiBase,
} from "../api";
import { useAuth } from "../auth";
import type { PmPluginUpdateResult } from "../desktop";

type Props = {
  onView: () => void;
  section?: "all" | "storage" | "plugins";
};

type SettingsIconKind = "storage" | "figma" | "update";

function SettingsIcon({ kind }: { kind: SettingsIconKind }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
      {kind === "storage" ? (
        <>
          <path d="M4 6.5C4 4.57 7.58 3 12 3s8 1.57 8 3.5S16.42 10 12 10 4 8.43 4 6.5Z" />
          <path d="M4 6.5v5C4 13.43 7.58 15 12 15s8-1.57 8-3.5v-5M4 11.5v5C4 18.43 7.58 20 12 20s8-1.57 8-3.5v-5" />
          <path d="M16.75 16.3h.01" />
        </>
      ) : kind === "figma" ? (
        <>
          <rect x="5" y="3" width="7" height="7" rx="3.5" />
          <rect x="12" y="3" width="7" height="7" rx="3.5" />
          <rect x="5" y="10" width="7" height="7" rx="3.5" />
          <circle cx="15.5" cy="13.5" r="3.5" />
          <path d="M12 16.5A3.5 3.5 0 1 1 5 17v-.5" />
        </>
      ) : (
        <>
          <path d="M20 11a8 8 0 1 0-2.34 5.66" />
          <path d="M20 5v6h-6M9 12l2 2 4-4" />
        </>
      )}
    </svg>
  );
}

function SettingsCardHeader({
  icon,
  title,
  description,
}: {
  icon: SettingsIconKind;
  title: string;
  description: string;
}) {
  return (
    <header className="settings-card-head">
      <span className={`settings-card-icon is-${icon}`}>
        <SettingsIcon kind={icon} />
      </span>
      <span>
        <h2>{title}</h2>
        <p>{description}</p>
      </span>
    </header>
  );
}

function DesktopUpdatePanel() {
  const [info, setInfo] = useState<{
    currentVersion: string;
    checking: boolean;
    downloading: boolean;
    installing: boolean;
    percent: number | null;
    availableVersion: string | null;
    releaseNotes: string;
    feedConfigured: boolean;
    error: string | null;
    message: string | null;
  }>({
    currentVersion: "",
    checking: false,
    downloading: false,
    installing: false,
    percent: null,
    availableVersion: null,
    releaseNotes: "",
    feedConfigured: true,
    error: null,
    message: null,
  });

  useEffect(() => {
    const api = window.pmDesignDesktop;
    if (!api?.isDesktop) return;

    void api.getUpdateStatus().then((snap) => {
      setInfo((s) => ({
        ...s,
        currentVersion: snap.currentVersion || "",
        availableVersion: snap.available?.version || null,
        releaseNotes: String(snap.available?.releaseNotes || ""),
        feedConfigured: snap.feedConfigured !== false,
        percent: typeof snap.percent === "number" ? snap.percent : null,
        message: snap.message || null,
        error: snap.status === "error" ? snap.message : null,
        checking: snap.status === "checking",
        downloading: snap.status === "downloading",
      }));
    });

    const unsub =
      api.onUpdateEvent?.((snap) => {
        setInfo((s) => ({
          ...s,
          currentVersion: snap.currentVersion || s.currentVersion,
          checking: snap.status === "checking",
          downloading: snap.status === "downloading",
          installing:
            snap.status === "downloaded" &&
            /安装|重启/.test(String(snap.message || "")),
          percent:
            typeof snap.percent === "number"
              ? Math.round(snap.percent)
              : s.percent,
          availableVersion:
            snap.status === "available"
              ? String(snap.available?.version || "")
              : snap.status === "not-available"
                ? null
                : snap.available?.version || s.availableVersion,
          releaseNotes:
            snap.available?.releaseNotes != null
              ? String(snap.available.releaseNotes)
              : s.releaseNotes,
          feedConfigured:
            snap.feedConfigured !== undefined
              ? Boolean(snap.feedConfigured)
              : s.feedConfigured,
          error: snap.status === "error" ? String(snap.message || "更新失败") : null,
          message:
            snap.status === "not-available"
              ? "已是最新版本"
              : snap.status === "downloaded"
                ? snap.message || "已下载，即将安装并重启…"
                : snap.status === "available"
                  ? `发现新版本 ${snap.available?.version || ""}`
                  : snap.status === "downloading"
                    ? snap.message || "正在下载…"
                    : snap.message || s.message,
        }));
      }) || (() => {});

    return unsub;
  }, []);

  if (!window.pmDesignDesktop?.isDesktop) return null;

  const busy = info.checking || info.downloading || info.installing;

  async function onDownloadAndInstall() {
    const api = window.pmDesignDesktop;
    if (!api) return;
    setInfo((s) => ({
      ...s,
      error: null,
      downloading: true,
      message: "开始下载更新…",
    }));
    try {
      if (api.downloadAndInstall) {
        await api.downloadAndInstall();
      } else {
        const downloaded = await api.downloadUpdate();
        if (downloaded.status === "error") return;
        await api.quitAndInstall();
      }
    } catch (err) {
      setInfo((s) => ({
        ...s,
        downloading: false,
        installing: false,
        error: err instanceof Error ? err.message : "更新失败",
      }));
    }
  }

  return (
    <section className="panel settings-card settings-update-card">
      <SettingsCardHeader
        icon="update"
        title="应用更新"
        description={`当前版本 ${info.currentVersion || "…"}，检查后可直接下载并安装。`}
      />
      {!info.feedConfigured ? (
        <p className="meta" style={{ color: "#b42318" }}>
          未配置更新源。请重新安装带 updateFeed 的正式包，或联系管理员。
        </p>
      ) : null}
      {info.availableVersion && info.releaseNotes ? (
        <p className="meta" style={{ marginTop: 8, whiteSpace: "pre-wrap" }}>
          更新内容：{info.releaseNotes}
        </p>
      ) : null}
      <div className="toolbar" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => void window.pmDesignDesktop?.checkForUpdates()}
        >
          {info.checking ? "检查中…" : "检查更新"}
        </button>
        {info.availableVersion ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => void onDownloadAndInstall()}
          >
            {info.downloading
              ? `下载中 ${info.percent ?? 0}%`
              : info.installing
                ? "正在安装…"
                : `一键更新 ${info.availableVersion}`}
          </button>
        ) : null}
      </div>
      {info.downloading && typeof info.percent === "number" ? (
        <p className="meta" style={{ marginTop: 8 }}>
          下载进度 {info.percent}%（优先差分下载，请保持网络畅通）
        </p>
      ) : null}
      {info.error ? <div className="error">{info.error}</div> : null}
      {info.message && !info.error ? (
        <div className="ok">{info.message}</div>
      ) : null}
    </section>
  );
}

function DesktopPluginUpdatePanel() {
  const [status, setStatus] = useState<PmPluginUpdateResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const next = await window.pmDesignDesktop?.getPluginUpdateStatus();
    if (next) setStatus(next);
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "读取插件版本失败"));
  }, []);

  async function update() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await window.pmDesignDesktop?.updateInstalledPlugins();
      if (!result) return;
      setStatus(result);
      if (result.error) throw new Error(result.error);
      if (result.errors?.length) setError(result.errors.join("；"));
      const count = result.updated?.length || 0;
      setMessage(
        count
          ? `已自动更新 ${count} 个插件到 v${result.latestVersion}。请重启 Codex/Cursor 并新建会话。`
          : result.targets.length
            ? `已是最新插件 v${result.latestVersion}`
            : "未检测到已安装的 PM Design 插件，不会自动安装。",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "插件更新失败");
    } finally {
      setBusy(false);
    }
  }

  const available = status?.targets.filter((item) => item.updateAvailable) || [];
  return (
    <section className="panel settings-card settings-plugin-update-card">
      <SettingsCardHeader
        icon="update"
        title="AI 助手插件"
        description="自动更新已安装的 Codex 与 Cursor 插件。"
      />
      <div className="settings-plugin-targets">
        {status?.targets.length ? status.targets.map((item) => (
          <div key={`${item.host}:${item.dir}`}>
            <strong>{item.host === "codex" ? "Codex" : "Cursor"}</strong>
            <span>v{item.currentVersion || "未知"}</span>
            <small>{item.updateAvailable ? `可更新至 v${item.latestVersion}` : "已是最新"}</small>
          </div>
        )) : <p className="meta">{status ? "未检测到已安装插件" : "正在检查插件版本…"}</p>}
      </div>
      <div className="settings-card-actions">
        <button type="button" className="btn btn-primary" disabled={busy || !status} onClick={() => void update()}>
          {busy ? "更新中…" : available.length ? `更新插件（${available.length}）` : "检查插件更新"}
        </button>
      </div>
      <p className="settings-card-note">PM Design 启动时也会自动检查。只更新已安装插件，不会静默安装新插件。</p>
      {error ? <div className="error">{error}</div> : null}
      {message ? <div className="ok">{message}</div> : null}
    </section>
  );
}

function DesktopDataStoragePanel() {
  const { user } = useAuth();
  const [status, setStatus] = useState<{
    path: string;
    defaultPath: string;
    custom: boolean;
    envLocked: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const desktop = window.pmDesignDesktop;
    const request = desktop?.isDesktop ? desktop.getDataStorageStatus() : api<NonNullable<typeof status>>("/api/me/data-storage");
    void request
      .then(setStatus)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "读取数据目录失败"),
      );
  }, []);

  async function chooseFolder() {
    const desktop = window.pmDesignDesktop;
    if (!desktop) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await desktop.chooseDataStorageFolder();
      if (result.canceled) return;
      if (result.path) {
        setStatus((current) =>
          current
            ? {
                ...current,
                path: result.path || current.path,
                custom: result.path !== current.defaultPath,
              }
            : current,
        );
      }
      setMessage(
        result.unchanged
          ? "当前已使用该数据目录。"
          : result.migrated
            ? "数据迁移完成，正在重新载入应用…"
            : "数据目录已切换，正在重新载入应用…",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "切换数据目录失败");
    } finally {
      setBusy(false);
    }
  }

  if (user?.edition === "team") return <p className="meta">团队数据由云端统一存储，无需配置本地文件夹。</p>;

  return (
    <section className="panel settings-card settings-storage-card">
      <SettingsCardHeader
        icon="storage"
        title="文件存储"
        description="管理需求、PRD、原型和知识库的本地存储位置。"
      />
      <div className="settings-storage-path" title={status?.path || ""}>
        <span>当前文件夹</span>
        <code>{status?.path || "正在读取…"}</code>
        {status?.custom ? <small>自定义</small> : <small>默认</small>}
      </div>
      {!window.pmDesignDesktop?.isDesktop ? (
        <p className="meta" style={{ marginTop: 8 }}>浏览器本地版可查看当前存储位置；选择文件夹并迁移数据需在桌面客户端操作。</p>
      ) : null}
      {status?.envLocked && window.pmDesignDesktop?.isDesktop ? (
        <p className="meta" style={{ color: "#b42318", marginTop: 8 }}>
          当前存储位置由启动配置固定，暂不支持在应用内切换。
        </p>
      ) : null}
      <div className="toolbar" style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !status || status.envLocked || !window.pmDesignDesktop?.isDesktop}
          onClick={() => void chooseFolder()}
        >
          {busy ? "正在迁移…" : "选择存储文件夹"}
        </button>
        <button
          type="button"
          className="btn"
          disabled={!status || !window.pmDesignDesktop?.isDesktop}
          onClick={() => void window.pmDesignDesktop?.openDataStorageFolder()}
        >
          打开当前文件夹
        </button>
      </div>
      <p className="settings-card-note">
        建议选择本机磁盘。云同步文件夹中的 SQLite 数据库可能因同步冲突而损坏。
      </p>
      {error ? <div className="error">{error}</div> : null}
      {message ? <div className="ok">{message}</div> : null}
    </section>
  );
}

function CloudApiPanel() {
  const { user } = useAuth();
  const personal = user?.edition !== "team";
  const [url, setUrl] = useState(() => getCloudApiBase());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function onProbe() {
    setBusy(true);
    setMsg("");
    setErr("");
    const r = await probeCloudApi(url || (personal ? "https://work.pmhub.fun" : ""));
    setBusy(false);
    if (r.ok) setMsg(r.message);
    else setErr(r.message);
  }

  function onSave() {
    setErr("");
    const saved = setCloudApiBase(url);
    setUrl(saved);
    setMsg(
      saved
        ? personal
          ? `已保存登录服务器：${saved}。个人版需求数据仍在本机。请退出并重新登录。`
          : `已保存云端地址：${saved}。请退出并重新登录。`
        : "已清空云端地址。请重新登录。",
    );
  }

  function onClear() {
    setUrl("");
    setCloudApiBase("");
    setMsg(
      personal
        ? "已清空自定义地址，个人版登录将使用默认 work.pmhub.fun。请重新登录。"
        : "已清空云端地址，将改回本机服务。请重新登录。",
    );
    setErr("");
  }

  return (
    <section className="panel">
      <h2>{personal ? "登录服务器" : "云端服务"}</h2>
      <p className="meta">
        {personal
          ? "个人版：账号在云端登录，需求 / PRD / 原型与对话都在本机。默认登录地址为 https://work.pmhub.fun；一般无需修改。"
          : "团队版：填写云端地址后，登录与需求数据走云端；对话 / 生成仍走本机 AI（需本机已启动应用）。本机会自动从云端读取需求再问 AI，并把生成结果写回云端。"}
      </p>
      <label className="field" style={{ marginTop: 10, display: "grid", gap: 6 }}>
        <span>{personal ? "登录服务器（可选，不要末尾斜杠）" : "云端地址（不要末尾斜杠）"}</span>
        <input
          className="input"
          type="url"
          placeholder="https://work.pmhub.fun"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          autoComplete="off"
        />
      </label>
      <div className="toolbar" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => void onProbe()}
        >
          {busy ? "检测中…" : "检测连接"}
        </button>
        <button type="button" className="btn btn-primary" onClick={onSave}>
          保存
        </button>
        <button type="button" className="btn" onClick={onClear}>
          {personal ? "恢复默认" : "改回本机"}
        </button>
      </div>
      {err ? <div className="error">{err}</div> : null}
      {msg ? <div className="ok">{msg}</div> : null}
    </section>
  );
}

/**
 * 设置页：Figma 插件（及桌面版更新）。
 * 「登录服务器」已隐藏：个人版固定走云端账号。
 */
export function SettingsPanel({ onView, section = "all" }: Props) {
  const [pluginBusy, setPluginBusy] = useState(false);
  const [pluginMsg, setPluginMsg] = useState("");
  const [pluginError, setPluginError] = useState("");

  useEffect(() => {
    onView();
  }, [onView]);

  async function downloadFigmaPlugin() {
    setPluginBusy(true);
    setPluginError("");
    setPluginMsg("");
    try {
      const token = getToken();
      const res = await fetch(apiUrl("/api/figma-plugin/download"), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || `下载失败 (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "pm-design-figma-plugin.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setPluginMsg("已下载 zip。请解压后按下方步骤导入 Figma。");
    } catch (err) {
      setPluginError(err instanceof Error ? err.message : "下载失败");
    } finally {
      setPluginBusy(false);
    }
  }

  return (
    <div className="settings-page">
      {section === "all" ? <section className="settings-hero">
        <div className="settings-hero-copy">
          <span className="settings-hero-eyebrow">工作空间设置</span>
          <h2>按自己的方式，配置工作环境</h2>
          <p>集中管理本地数据、桌面版本与设计工具，让工作流保持稳定顺畅。</p>
        </div>
        <div className="settings-hero-art" aria-hidden>
          <div className="settings-hero-window">
            <i />
            <i />
            <i />
            <span className="settings-hero-line is-one"><b /></span>
            <span className="settings-hero-line is-two"><b /></span>
            <span className="settings-hero-line is-three"><b /></span>
          </div>
          <span className="settings-hero-gear">✦</span>
        </div>
      </section> : null}

      {section !== "storage" && typeof window !== "undefined" && window.pmDesignDesktop?.isDesktop ? (
        <DesktopUpdatePanel />
      ) : null}

      <div className="settings-card-grid">
        {section === "storage" && !window.pmDesignDesktop?.isDesktop && !["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname) ? <p className="meta">当前使用云端存储。如需配置本地数据文件夹，请打开桌面客户端的「设置 → 文件存储」。</p> : null}
        {section !== "plugins" && (window.pmDesignDesktop?.isDesktop || ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)) ? <DesktopDataStoragePanel /> : null}
        {section !== "storage" && window.pmDesignDesktop?.isDesktop ? <DesktopPluginUpdatePanel /> : null}
        {/* 登录服务器已固定为云端账号服务，设置页不再展示 */}

        {section !== "storage" ? <section className="panel settings-card settings-figma-card">
          <SettingsCardHeader
            icon="figma"
            title="Figma 插件"
            description="将 PM Design 原型转换为可继续编辑的 Figma 图层。"
          />
          <ol className="figma-export-steps settings-steps">
          <li>
            下载并解压 <code>pm-design-figma-plugin.zip</code>
          </li>
          <li>
            在 Figma 中依次打开 <strong>Plugins → Development</strong>
          </li>
          <li>
            选择 <strong>Import plugin from manifest…</strong>，导入解压目录中的 <code>manifest.json</code>
          </li>
          <li>
            在原型页导出后，通过插件导入 JSON
          </li>
          </ol>
          <div className="settings-card-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={pluginBusy}
              onClick={() => void downloadFigmaPlugin()}
            >
              {pluginBusy ? "打包中…" : "下载 Figma 插件"}
            </button>
          </div>
          {pluginError ? <div className="error">{pluginError}</div> : null}
          {pluginMsg ? <div className="ok">{pluginMsg}</div> : null}
        </section> : null}
      </div>
    </div>
  );
}

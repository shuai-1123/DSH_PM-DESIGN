export type ReviewWindowContext={session?:Record<string,string>;projectId:string;projectName:string;materials:import('../../shared/reviewSpace').ReviewMaterials};
/** 桌面壳注入的 API（preload） */
export type PmDesktopUpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "not-available"
  | "downloading"
  | "downloaded"
  | "error";

export type PmDesktopUpdateSnapshot = {
  status: PmDesktopUpdateStatus;
  message: string;
  percent: number;
  available: {
    version: string;
    releaseDate?: string;
    /** 发版时写入的更新说明（来自 latest*.yml / 管理员「更新内容」） */
    releaseNotes?: string;
  } | null;
  currentVersion: string;
  feedConfigured?: boolean;
  isPackaged?: boolean;
};

export type PmDesignDesktopApi = {
  isDesktop: true;
  openReviewWindow?: (context:ReviewWindowContext)=>Promise<{opened:boolean}>;
  getReviewWindowContext?: ()=>Promise<ReviewWindowContext>;
  closeReviewWindow?: ()=>Promise<void>;
  completeReviewWindow?: (content:string)=>Promise<void>;
  onReviewCompleted?: (callback:(payload:{projectId:string;content:string})=>void)=>()=>void;
  platform?: string;
  notifyGenerationComplete?: () => Promise<{shown:boolean}>;
  showGenerationActivity?: (tasks:import('./generationTasks').GenerationTask[]) => Promise<{handled:boolean}>;
  getVersion: () => Promise<string>;
  getReleaseHighlights?: () => Promise<{ version: string; items: import("./releaseHighlights").ReleaseHighlight[]; acknowledged: boolean } | null>;
  acknowledgeReleaseHighlights?: (version: string) => Promise<{ ok: boolean }>;
  getUpdateStatus: () => Promise<PmDesktopUpdateSnapshot>;
  checkForUpdates: () => Promise<PmDesktopUpdateSnapshot>;
  downloadUpdate: () => Promise<PmDesktopUpdateSnapshot>;
  /** 下载完成后立即安装并重启 */
  downloadAndInstall: () => Promise<PmDesktopUpdateSnapshot>;
  quitAndInstall: () => Promise<{ ok: boolean; message?: string }>;
  /** 弹出卸载确认（可删除本机数据） */
  uninstall: () => Promise<{ ok: boolean }>;
  /** @deprecated 使用 uninstall */
  uninstallApp?: () => Promise<{ ok: boolean }>;
  /** 当前个人版本机数据目录。 */
  getDataStorageStatus: () => Promise<{
    path: string;
    defaultPath: string;
    custom: boolean;
    envLocked: boolean;
  }>;
  /** 选择目录；新目录会迁移当前数据，已有数据目录则直接切换。 */
  chooseDataStorageFolder: () => Promise<{
    ok?: boolean;
    canceled?: boolean;
    unchanged?: boolean;
    migrated?: boolean;
    path?: string;
    previousPath?: string;
  }>;
  openDataStorageFolder: () => Promise<{ ok: boolean }>;
  getPluginUpdateStatus: () => Promise<PmPluginUpdateResult>;
  updateInstalledPlugins: () => Promise<PmPluginUpdateResult>;
  onUpdateEvent: (
    callback: (payload: PmDesktopUpdateSnapshot) => void,
  ) => () => void;
  /** @deprecated 使用 onUpdateEvent */
  onUpdateStatus?: (callback: (p: {
    phase: string;
    percent?: number;
    version?: string;
    message?: string;
  }) => void) => () => void;
};

export type PmPluginUpdateTarget = {
  host: "codex" | "cursor";
  dir: string;
  currentVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
};

export type PmPluginUpdateResult = {
  latestVersion: string;
  targets: PmPluginUpdateTarget[];
  updated?: PmPluginUpdateTarget[];
  errors?: string[];
  error?: string;
};

declare global {
  interface Window {
    pmDesignDesktop?: PmDesignDesktopApi;
  }
}

export {};

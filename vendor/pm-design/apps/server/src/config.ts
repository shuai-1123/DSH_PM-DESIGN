import {loadSessionSecret} from "./sessionSecret.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
/** apps/server */
const SERVER_ROOT = path.resolve(__dirname, "..");
/** monorepo root（桌面打包可用 PM_DESIGN_ROOT 覆盖） */
export const ROOT = process.env.PM_DESIGN_ROOT
  ? path.resolve(process.env.PM_DESIGN_ROOT)
  : path.resolve(SERVER_ROOT, "../..");

/** 读取仓库根目录 .env（不覆盖已有环境变量）——须在读取 DATA_DIR 等之前调用 */
function loadRootEnv() {
  try {
    const envPath = path.join(ROOT, ".env");
    if (!fs.existsSync(envPath)) return;
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const text = line.trim();
      if (!text || text.startsWith("#")) continue;
      const eq = text.indexOf("=");
      if (eq <= 0) continue;
      const key = text.slice(0, eq).trim();
      let value = text.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] == null || process.env[key] === "") {
        process.env[key] = value;
      }
    }
  } catch {
    /* ignore */
  }
}

loadRootEnv();

export const DATA_DIR = process.env.PM_DESIGN_DATA_DIR
  ? path.resolve(process.env.PM_DESIGN_DATA_DIR)
  : path.join(ROOT, "data");
export const DB_PATH = path.join(DATA_DIR, "pm-design.sqlite");
export const PROJECTS_DIR = path.join(DATA_DIR, "projects");
export const SKILLS_DIR = process.env.PM_DESIGN_SKILLS_DIR
  ? path.resolve(process.env.PM_DESIGN_SKILLS_DIR)
  : path.join(ROOT, "skills");
export const AGENT_SETTINGS_PATH = path.join(DATA_DIR, "agent-settings.json");
/** Agent 密钥单独保存，避免随普通设置接口下发到前端。 */
export const AGENT_SECRETS_PATH = path.join(DATA_DIR, "agent-secrets.json");
/** 前端静态资源目录（桌面打包用） */
export const WEB_DIST_DIR = process.env.PM_DESIGN_WEB_DIST
  ? path.resolve(process.env.PM_DESIGN_WEB_DIST)
  : path.resolve(SERVER_ROOT, "../web/dist");

/** 是否落在 iCloud / 云同步目录（SQLite 易损坏） */
export function isCloudSyncedPath(p: string): boolean {
  const n = path.resolve(p).replace(/\\/g, "/").toLowerCase();
  return (
    n.includes("/mobile documents/") ||
    n.includes("/com~apple~clouddocs/") ||
    n.includes("/icloud") ||
    n.includes("/dropbox/") ||
    n.includes("/google drive/") ||
    n.includes("/onedrive/")
  );
}

if (isCloudSyncedPath(DATA_DIR)) {
  console.warn(
    `[pm-design] 警告：数据目录在云同步路径内，SQLite 极易损坏导致接口 500：\n  ${DATA_DIR}\n  请在仓库根目录 .env 设置 PM_DESIGN_DATA_DIR 到本机路径（如 ~/Library/Application Support/PM-Design/data）`,
  );
}

export const PORT = Number(process.env.PORT || 7458);
/** 监听地址：云端 Nginx 反代时用 127.0.0.1；需要直连时可设 0.0.0.0 */
export const HOST = String(process.env.HOST || "127.0.0.1").trim() || "127.0.0.1";
export const JWT_SECRET =
  loadSessionSecret(DATA_DIR, process.env.JWT_SECRET);

/**
 * 远程发布分享用的密钥。桌面端/本机在「设置」里填写同一串，
 * POST /api/share/publish 时带上，服务器才会接收快照。
 */
export const SHARE_PUBLISH_SECRET = String(
  process.env.SHARE_PUBLISH_SECRET || "",
).trim();

/**
 * 对外分享链接的根地址（可选）。例如 https://pm.example.com
 * 未设置时，发布接口用请求 Host 推断。
 */
export const PUBLIC_SHARE_BASE_URL = String(
  process.env.PUBLIC_SHARE_BASE_URL || "",
)
  .trim()
  .replace(/\/$/, "");

export const BASE_SYSTEM_PROMPT = `你是产品文档与原型生成引擎。
规则：
1. 最终可交付产物必须放在带 type 的标签中，例如：
   <artifact type="requirements">…</artifact>
   <artifact type="prd">…</artifact>
   <artifact type="prototype">…</artifact>
2. 除 brief 回应外，不要输出多余解释。
3. 语言使用简体中文。
4. 产物只描述用户 Brief 中的业务产品；禁止在 PRD / 原型 / 需求清单正文出现「PM Design」「pm-design」等本工具品牌名。
`;

/**
 * 安装包内置远程分享配置（全体用户共用，设置页不展示、不可改）。
 *
 * 正式值写在：apps/web/share-builtin.json
 * 打包可用环境变量覆盖（见 scripts/pack-desktop.mjs）：
 *   PM_DESIGN_SHARE_SERVER
 *   PM_DESIGN_SHARE_PUBLISH_KEY
 */
import builtinJson from "../share-builtin.json";

function normalizeUrl(raw: string) {
  return String(raw || "")
    .trim()
    .replace(/\/$/, "");
}

const env = (import.meta as ImportMeta & { env: Record<string, string> }).env;

export const BUILTIN_SHARE_SERVER_BASE_URL = normalizeUrl(
  env.VITE_PM_SHARE_SERVER || builtinJson.serverBaseUrl || "",
);

export const BUILTIN_SHARE_PUBLISH_KEY = String(
  env.VITE_PM_SHARE_PUBLISH_KEY || builtinJson.publishKey || "",
).trim();

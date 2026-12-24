import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
/** apps/share-server 或独立解压目录（dist 的上一级） */
const APP_ROOT = path.resolve(__dirname, "..");
const MONO_ROOT = path.resolve(APP_ROOT, "../..");
const isMonorepo = fs.existsSync(path.join(MONO_ROOT, "pnpm-workspace.yaml"));
/** monorepo 用仓库根；独立压缩包用本目录 */
export const ROOT = isMonorepo ? MONO_ROOT : APP_ROOT;
export const DATA_DIR = path.join(ROOT, "data");
export const DB_PATH = path.join(DATA_DIR, "share-host.sqlite");
export const PUBLIC_DIR = path.join(APP_ROOT, "public");

const loadedEnvFiles: string[] = [];
const missingEnvFiles: string[] = [];

function loadEnvFile(filePath: string) {
  try {
    if (!fs.existsSync(filePath)) {
      missingEnvFiles.push(filePath);
      return;
    }
    let raw = fs.readFileSync(filePath, "utf8");
    // 去掉 UTF-8 BOM，避免键名变成 \ufeffSHARE_...
    if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);

    for (const line of raw.split(/\r?\n/)) {
      let text = line.trim();
      if (!text || text.startsWith("#")) continue;
      // 兼容 export KEY=value
      if (text.startsWith("export ")) text = text.slice(7).trim();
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
    loadedEnvFiles.push(filePath);
  } catch {
    missingEnvFiles.push(filePath);
  }
}

// 依次尝试：程序目录、数据根目录、当前工作目录
loadEnvFile(path.join(APP_ROOT, ".env"));
loadEnvFile(path.join(ROOT, ".env"));
loadEnvFile(path.join(process.cwd(), ".env"));

// monorepo 根 .env 的 PORT 属于完整工作台，不能污染分享服务端口。
// 独立部署包仍兼容托管平台常用的 PORT 注入。
export const PORT = Number(
  process.env.SHARE_PORT || (isMonorepo ? "" : process.env.PORT) || 7460,
);

/** 与桌面端「发布密钥」一致；未配置则拒绝上传 */
export const SHARE_PUBLISH_SECRET = String(
  process.env.SHARE_PUBLISH_SECRET ||
    process.env.SHARE_PUBLISH_KEY ||
    "",
).trim();

export const PUBLIC_SHARE_BASE_URL = String(
  process.env.PUBLIC_SHARE_BASE_URL || "",
)
  .trim()
  .replace(/\/$/, "");

/** 启动时打印，方便排查「未配置」 */
export function logEnvDiagnostics() {
  console.log(`[share-host] 程序目录：${APP_ROOT}`);
  console.log(`[share-host] 工作目录：${process.cwd()}`);
  if (loadedEnvFiles.length) {
    console.log(`[share-host] 已读取 .env：${loadedEnvFiles.join(" , ")}`);
  } else {
    console.log(
      `[share-host] 未找到可用的 .env。请把文件放在：${path.join(APP_ROOT, ".env")}`,
    );
    if (missingEnvFiles.length) {
      console.log(
        `[share-host] 尝试过但不存在：${missingEnvFiles.join(" | ")}`,
      );
    }
  }
  if (!SHARE_PUBLISH_SECRET) {
    console.log(
      "[share-host] 提示：.env 里需要有一行（不要空着、不要写错名字）：",
    );
    console.log("[share-host]   SHARE_PUBLISH_SECRET=你的密钥");
  }
}

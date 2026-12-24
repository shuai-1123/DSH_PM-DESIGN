#!/usr/bin/env node
/**
 * 本机演示「应用内更新」：
 * 1) 把当前 0.1.0 zip 复制为「新版本」0.1.1，写入 latest-mac.yml
 * 2) 配置 updateFeed = http://127.0.0.1:5180/updates
 * 3) 可选：把带更新源的 app 装到 /Applications，并启动官网静态服务
 *
 * 用法：
 *   node scripts/demo-in-app-update.mjs
 *   node scripts/demo-in-app-update.mjs --install   # 复制到应用程序并打开
 */
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const args = new Set(process.argv.slice(2));
const doInstall = args.has("--install");

const CURRENT = "0.1.0";
const NEXT = "0.1.1";
const FEED = "http://127.0.0.1:5180/updates";
const updatesDir = path.join(ROOT, "website", "public", "updates");
const releaseDir = path.join(ROOT, "release", "desktop");
const releasesPath = path.join(ROOT, "website", "public", "releases.json");

function sha512Base64(filePath) {
  const hash = crypto.createHash("sha512");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("base64");
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

ensureDir(updatesDir);

const srcZip =
  [
    path.join(releaseDir, `PM-Design-${CURRENT}-mac-x64.zip`),
    path.join(updatesDir, `PM-Design-${CURRENT}-mac-x64.zip`),
  ].find((p) => fs.existsSync(p)) || null;

if (!srcZip) {
  console.error("找不到当前 zip，请先执行: pnpm pack:desktop:mac:intel");
  process.exit(1);
}

const nextZipName = `PM-Design-${NEXT}-mac-x64.zip`;
const nextZip = path.join(updatesDir, nextZipName);
fs.copyFileSync(srcZip, nextZip);
// 不复制 blockmap：本机 Vite 对 Range 差量支持不好，易卡在「下载中」
for (const f of fs.readdirSync(updatesDir)) {
  if (f.endsWith(".blockmap")) {
    fs.unlinkSync(path.join(updatesDir, f));
  }
}

const digest = sha512Base64(nextZip);
const size = fs.statSync(nextZip).size;
const yml = `version: ${NEXT}
files:
  - url: ${nextZipName}
    sha512: ${digest}
    size: ${size}
path: ${nextZipName}
sha512: ${digest}
releaseDate: '${new Date().toISOString()}'
`;
fs.writeFileSync(path.join(updatesDir, "latest-mac.yml"), yml);
console.log("已写入更新源:", path.join(updatesDir, "latest-mac.yml"));
console.log(`  版本 ${CURRENT} → 可更新到 ${NEXT}`);

const releases = JSON.parse(fs.readFileSync(releasesPath, "utf8"));
releases.updateFeed = FEED;
fs.writeFileSync(releasesPath, `${JSON.stringify(releases, null, 2)}\n`);
console.log("releases.json updateFeed =", FEED);

// 写入桌面壳配置（开发用）+ 已打包 app（若存在）
const updateConfig = { feedUrl: FEED };
const desktopCfg = path.join(ROOT, "apps", "desktop", "src", "update-config.json");
fs.writeFileSync(desktopCfg, `${JSON.stringify(updateConfig, null, 2)}\n`);

const builtApp = path.join(releaseDir, "mac", "PM Design.app");
const builtRes = path.join(builtApp, "Contents", "Resources", "update-config.json");
if (fs.existsSync(path.dirname(builtRes))) {
  fs.writeFileSync(builtRes, `${JSON.stringify(updateConfig, null, 2)}\n`);
  console.log("已写入", builtRes);
}

// 把带新 updater 逻辑的 main 打进已打包 app：直接复制 src（asar 内才是真正入口）
// 打包后 main 在 app.asar，无法简单替换；演示用「重打包」或仅改 feed。
// 当前已打包 app 若仍指向 example.com，必须有 Resources/update-config.json（extraResources）——上面已写。

function ensureWebsite() {
  try {
    const r = spawnSync("curl", ["-sf", "http://127.0.0.1:5180/updates/latest-mac.yml"], {
      encoding: "utf8",
    });
    if (r.status === 0 && String(r.stdout || "").includes(`version: ${NEXT}`)) {
      console.log("官网更新源已可访问 http://127.0.0.1:5180/updates/");
      return;
    }
  } catch {
    /* start below */
  }
  console.log("启动官网（端口 5180）…");
  const child = spawn(
    "npx",
    ["vite", "--host", "127.0.0.1", "--port", "5180"],
    {
      cwd: path.join(ROOT, "website"),
      detached: true,
      stdio: "ignore",
      env: process.env,
    },
  );
  child.unref();
  // 等待就绪
  for (let i = 0; i < 40; i++) {
    spawnSync("sleep", ["0.5"]);
    const r = spawnSync("curl", ["-sf", "http://127.0.0.1:5180/updates/latest-mac.yml"], {
      encoding: "utf8",
    });
    if (r.status === 0 && String(r.stdout || "").includes("version:")) {
      console.log("官网已就绪");
      return;
    }
  }
  console.warn("官网可能尚未就绪，请手动: pnpm dev:website");
}

ensureWebsite();

if (doInstall) {
  if (!fs.existsSync(builtApp)) {
    console.error("缺少已打包应用，请先: pnpm pack:desktop:mac:intel");
    process.exit(1);
  }
  // 需要把最新 updater.cjs 打进 asar——否则启动检查仍可能用旧逻辑。
  // 最稳：提示用户重装刚打的包；这里复制 app 并打开。
  const dest = "/Applications/PM Design.app";
  spawnSync("rm", ["-rf", dest], { stdio: "inherit" });
  spawnSync("cp", ["-R", builtApp, dest], { stdio: "inherit" });
  // 再次确保 feed
  fs.writeFileSync(
    path.join(dest, "Contents", "Resources", "update-config.json"),
    `${JSON.stringify(updateConfig, null, 2)}\n`,
  );
  console.log("已安装到", dest);
  spawnSync("open", [dest], { stdio: "inherit" });
  console.log("\n请等待约 8 秒，应弹出「发现新版本 v0.1.1」。");
  console.log("也可到「设置 → 应用更新 → 检查更新」。");
} else {
  console.log(`
下一步：
  1) 确认官网在跑：http://127.0.0.1:5180/updates/latest-mac.yml 应显示 version: ${NEXT}
  2) 重新打包安装（把更新源打进安装包）：
       PM_DESIGN_UPDATE_FEED=${FEED} pnpm pack:desktop:mac:intel
  3) 或直接：
       node scripts/demo-in-app-update.mjs --install
  4) 打开应用，约 8 秒后看「发现新版本」弹窗
`);
}

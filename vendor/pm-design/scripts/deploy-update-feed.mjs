#!/usr/bin/env node
/**
 * 只同步应用内更新源与下载包到官网站点根目录（不重建页面）。
 *
 * 环境变量：
 *   PM_DESIGN_DEPLOY_HOST=pmhub.fun
 *   PM_DESIGN_DEPLOY_USER=root
 *   PM_DESIGN_DEPLOY_PATH=/opt/pm-design/website
 *   PM_DESIGN_DEPLOY_SSH（可选，默认 ssh）
 *
 * 用法：node scripts/deploy-update-feed.mjs
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  retainedUpdateVersions,
  updateArtifactIncludeArgs,
} from "./update-retention.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const RELEASE = path.join(ROOT, "website/release");
const PUBLIC = path.join(ROOT, "website/public");

function loadRootEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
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
}

loadRootEnv();

const host = String(process.env.PM_DESIGN_DEPLOY_HOST || "pmhub.fun").trim();
const user = String(process.env.PM_DESIGN_DEPLOY_USER || "root").trim();
const remotePath = String(
  process.env.PM_DESIGN_DEPLOY_PATH || "/opt/pm-design/website",
).trim();
const sshBin = String(process.env.PM_DESIGN_DEPLOY_SSH || "ssh").trim();

function fail(msg) {
  console.error(`[deploy-update-feed] ${msg}`);
  process.exit(1);
}

function run(cmd, args) {
  console.log(`\n> ${cmd} ${args.join(" ")}`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status || 1);
}

function resolveArtifactsDir(name) {
  const modern = path.join(RELEASE, name);
  const legacy = path.join(PUBLIC, name);
  if (
    fs.existsSync(modern) &&
    fs.readdirSync(modern).some((f) => f !== ".gitkeep" && f !== "README.md")
  ) {
    return modern;
  }
  if (fs.existsSync(legacy)) return legacy;
  return modern;
}

if (!host || !user || !remotePath) {
  fail("请配置 PM_DESIGN_DEPLOY_HOST / USER / PATH");
}

const updatesDir = resolveArtifactsDir("updates");
const downloadsDir = resolveArtifactsDir("downloads");
const releasesJson = path.join(PUBLIC, "releases.json");

if (!fs.existsSync(releasesJson)) {
  fail(`缺少 ${releasesJson}`);
}
if (!fs.existsSync(updatesDir)) {
  fail(`缺少 ${updatesDir}（请先 pack-desktop）`);
}
const releaseIndex = JSON.parse(fs.readFileSync(releasesJson, "utf8"));
const currentVersion = String(releaseIndex.version || "").trim();
if (!/^\d+\.\d+\.\d+$/.test(currentVersion)) {
  fail("releases.json 缺少合法的当前版本号");
}
const retainedVersions = retainedUpdateVersions(releaseIndex);
const updateManifests = fs
  .readdirSync(updatesDir)
  .filter((name) => /^latest.*\.yml$/i.test(name));

const target = `${user}@${host}:${remotePath.replace(/\/$/, "")}`;
const sshArgs = ["-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new"];
const rsyncSsh = `${sshBin} ${sshArgs.join(" ")}`;
const publicFileModes = ["--chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r"];

console.log(`[deploy-update-feed] 同步到 ${target}`);

run("rsync", [
  "-avz",
  ...publicFileModes,
  "--filter",
  "P latest*.yml",
  "--exclude",
  "latest*.yml",
  "--include",
  "README.md",
  ...updateArtifactIncludeArgs(retainedVersions),
  "--exclude",
  "*",
  "-e",
  rsyncSsh,
  `${updatesDir}/`,
  `${target}/updates/`,
]);

if (fs.existsSync(downloadsDir)) {
  run("rsync", [
    "-avz",
    ...publicFileModes,
    "-e",
    rsyncSsh,
    `${downloadsDir}/`,
    `${target}/downloads/`,
  ]);
}

run("rsync", [
  "-avz",
  ...publicFileModes,
  "-e",
  rsyncSsh,
  releasesJson,
  `${target}/releases.json`,
]);

// 自动更新清单最后切换，避免客户端看到尚未上传完整的新版本。
for (const manifest of updateManifests) {
  run("rsync", [
    "-avz",
    ...publicFileModes,
    "-e",
    rsyncSsh,
    path.join(updatesDir, manifest),
    `${target}/updates/${manifest}`,
  ]);
}

console.log("\n[deploy-update-feed] 完成");
console.log(`  检查：https://${host}/updates/latest-mac.yml`);

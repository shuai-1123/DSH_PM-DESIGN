#!/usr/bin/env node
import {writeReleaseFileAtomic} from "./atomic-release-file.mjs";
import {assertDesktopBuildArtifacts} from "./desktop-build-artifacts.mjs";
import {emitReleaseProgress} from "./release-progress.mjs";
/**
 * 打包 PM Design 桌面安装包，并同步到官网 downloads。
 * 安装包内嵌 Node 运行时，用户无需单独安装 Node。
 *
 * 用法：
 *   node scripts/pack-desktop.mjs
 *   node scripts/pack-desktop.mjs --mac-only
 *   node scripts/pack-desktop.mjs --intel-only
 *   node scripts/pack-desktop.mjs --win-only
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import fs from "node:fs";
import https from "node:https";
import http from "node:http";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { createWriteStream } from "node:fs";
import releaseHighlights from "../apps/desktop/src/releaseHighlights.cjs";
import signingPolicy from "../apps/desktop/build/signingPolicy.cjs";
import { pipeline } from "node:stream/promises";
import { setReleaseNotesInYml, automaticUpdateManifest } from "./release-manifest.mjs";
import { resolvePinnedPnpm, assertPinnedPnpmExecutable, pinnedPnpmEnvironment } from "./pinned-pnpm.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
if(process.env.PM_RELEASE_GUARDED!=="1"){
 const guarded=spawnSync(process.execPath,[path.join(__dirname,"release-worker.mjs"),String(process.pid),fileURLToPath(import.meta.url),...process.argv.slice(2)],{stdio:"inherit"});
 process.exit(guarded.status??1);
}

const pinnedPnpm = assertPinnedPnpmExecutable(resolvePinnedPnpm({root: ROOT}));
console.log(`构建工具：pnpm ${pinnedPnpm.version}`);
const args = new Set(process.argv.slice(2));
const macOnly = args.has("--mac-only");
const winOnly = args.has("--win-only");
const x64Only = args.has("--x64-only") || args.has("--intel-only");
const armOnly = args.has("--arm64-only");
const testBuild = args.has("--test-build");
const localBuild = args.has("--local-build");
const buildingWin = winOnly || process.platform === "win32";
const notaryProfile = process.env.APPLE_KEYCHAIN_PROFILE || "mac-notary";

// 正式 Mac 包必须签名、公证；在清理旧产物前验证本机凭据。
if (!buildingWin && !testBuild) {
  if (process.platform !== "darwin") throw new Error("签名和公证需要在 macOS 上执行");
  const identities = spawnSync("security", ["find-identity", "-v", "-p", "codesigning"], { encoding: "utf8" });
  if (identities.status !== 0 || !identities.stdout.includes("Developer ID Application:")) {
    throw new Error("未找到有效的 Developer ID Application 证书及私钥，请检查登录钥匙串和访问权限");
  }
  const credentials = spawnSync("xcrun", ["notarytool", "history", "--keychain-profile", notaryProfile, "--output-format", "json"], { encoding: "utf8", timeout: 60000 });
  if (credentials.status !== 0) {
    throw new Error(`公证凭据 ${notaryProfile} 验证失败：${credentials.stderr || credentials.error || credentials.stdout}`);
  }
  console.log(`✓ 签名身份和公证凭据已就绪（${notaryProfile}）`);
}

/** 与 better-sqlite3 预编译包兼容的 Node 大版本 */
const NODE_VERSION = process.env.PM_DESIGN_BUNDLE_NODE || "22.14.0";

function run(cmd, cwd = ROOT, env = process.env) {
  console.log(`\n> ${cmd}`);
  const r = spawnSync(cmd, {
    cwd,
    env,
    shell: true,
    stdio: "inherit",
  });
  if (r.status !== 0) process.exit(r.status || 1);
}

function runPnpm(args, cwd = ROOT, env = process.env) {
  console.log(`\n> pnpm ${args.join(" ")}`);
  const result = spawnSync(process.execPath, [pinnedPnpm.cli, ...args], {
    cwd,
    env: pinnedPnpmEnvironment({pinned:pinnedPnpm, env, binDir:path.join(os.tmpdir(), `pm-design-pnpm-${crypto.createHash("sha256").update(ROOT).digest("hex").slice(0,12)}`)}),
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`pnpm ${args.join(" ")} 失败（退出码 ${result.status ?? result.signal}），请查看上方完整日志`);
}

/** 当前机器能否直接执行该 Node 二进制（交叉打包 arm64 时 Intel Mac 会失败） */
function canRunNodeBinary(bin) {
  if (!fs.existsSync(bin)) return false;
  const r = spawnSync(bin, ["-e", "process.exit(0)"], {
    encoding: "utf8",
    timeout: 8000,
  });
  return r.status === 0;
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function writeJson(p, data) {
  writeReleaseFileAtomic(p, `${JSON.stringify(data, null, 2)}\n`);
}

function formatSize(bytes) {
  if (!bytes || bytes <= 0) return "—";
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    ensureDir(path.dirname(dest));
    const file = createWriteStream(dest);
    const get = url.startsWith("https") ? https.get : http.get;
    const go = (u, redirects = 0) => {
      get(u, (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          if (redirects > 8) {
            reject(new Error(`过多重定向: ${u}`));
            return;
          }
          res.resume();
          go(res.headers.location, redirects + 1);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`下载失败 ${res.statusCode}: ${u}`));
          return;
        }
        pipeline(res, file).then(resolve).catch(reject);
      }).on("error", reject);
    };
    go(url);
  });
}

const HARNESS_NODE_VERSION = "24.11.1";
function nodeDistUrls(platform, arch, nodeVersion = NODE_VERSION) {
  const name =
    platform === "win"
      ? `node-v${nodeVersion}-win-${arch}`
      : `node-v${nodeVersion}-darwin-${arch}`;
  const ext = platform === "win" ? "zip" : "tar.gz";
  const file = `${name}.${ext}`;
  const mirrors = [
    `https://npmmirror.com/mirrors/node/v${nodeVersion}/${file}`,
    `https://nodejs.org/dist/v${nodeVersion}/${file}`,
  ];
  return { name, ext, file, mirrors };
}

async function downloadNodeRuntime(platform, arch, destRoot, nodeVersion = NODE_VERSION) {
  const { name, ext, mirrors } = nodeDistUrls(platform, arch, nodeVersion);
  const cacheDir = path.join(ROOT, "release", "node-cache");
  ensureDir(cacheDir);
  const archive = path.join(cacheDir, `${name}.${ext}`);

  if (!fs.existsSync(archive) || fs.statSync(archive).size < 1000) {
    let lastErr;
    for (const url of mirrors) {
      try {
        console.log(`下载 Node ${nodeVersion} (${platform}-${arch})…\n  ${url}`);
        await download(url, archive);
        lastErr = null;
        break;
      } catch (e) {
        lastErr = e;
        console.warn(`镜像失败: ${e instanceof Error ? e.message : e}`);
      }
    }
    if (lastErr) throw lastErr;
  } else {
    console.log(`使用缓存 Node 包: ${archive}`);
  }

  if (nodeVersion === HARNESS_NODE_VERSION) {
    const hashes = {
      "darwin-x64": "096081b6d6fcdd3f5ba0f5f1d44a47e83037ad2e78eada26671c252fe64dd111",
      "darwin-arm64": "b05aa3a66efe680023f930bd5af3fdbbd542794da5644ca2ad711d68cbd4dc35",
      "win-x64": "5355ae6d7c49eddcfde7d34ac3486820600a831bf81dc3bdca5c8db6a9bb0e76",
    };
    const hash = crypto.createHash("sha256").update(fs.readFileSync(archive)).digest("hex");
    if (hash !== hashes[`${platform}-${arch}`]) throw new Error("Harness Node checksum mismatch: " + archive);
  }
  const extractDir = path.join(cacheDir, `extract-${name}`);
  fs.rmSync(extractDir, { recursive: true, force: true });
  ensureDir(extractDir);

  if (ext === "tar.gz") {
    run(`tar -xzf "${archive}" -C "${extractDir}"`);
  } else {
    run(`unzip -qo "${archive}" -d "${extractDir}"`);
  }

  const extracted = path.join(extractDir, name);
  if (!fs.existsSync(extracted)) {
    throw new Error(`解压后未找到 ${extracted}`);
  }

  fs.rmSync(destRoot, { recursive: true, force: true });
  ensureDir(path.dirname(destRoot));
  fs.cpSync(extracted, destRoot, { recursive: true, verbatimSymlinks: true });
  console.log(`Node 运行时已就绪: ${destRoot}`);
  return destRoot;
}

function targetMacArches() {
  if (x64Only) return ["x64"];
  if (armOnly) return ["arm64"];
  return ["arm64", "x64"];
}

const version = readJson(path.join(ROOT, "package.json")).version || "0.1.0";
// Runtime npm installs must stay outside the pnpm workspace and cloud-synced source tree.
const stage = path.join(os.tmpdir(), `pm-design-pack-${crypto.createHash("sha256").update(ROOT).digest("hex").slice(0, 12)}`, "stage");
const serverStage = path.join(stage, "server");
const outDir = path.join(ROOT, "release", "desktop");
// iCloud 会向应用写入 FinderInfo 等扩展属性，导致 codesign 拒绝签名。
// Mac 应用先在本地临时目录签名、公证，验证后只复制密封的 DMG/ZIP。
const builderOutputDir = testBuild
  ? path.join(ROOT, "artifacts", "test-builds", "desktop")
  : buildingWin
    ? outDir
    : path.join(os.tmpdir(), `pm-design-sign-${crypto.createHash("sha256").update(ROOT).digest("hex").slice(0, 12)}`, "desktop");
const websiteDl = path.join(ROOT, "website", "release", "downloads");
const websiteUpdates = path.join(ROOT, "website", "release", "updates");
const releasesPath = path.join(ROOT, "website", "public", "releases.json");
const desktopDir = path.join(ROOT, "apps", "desktop");
const builderConfigPath = path.join(stage, "electron-builder.json");
const afterPackHookPath = path.join(stage, "afterPack.cjs");

for(const packageId of (buildingWin?["win-x64"]:targetMacArches().map(arch=>"mac-"+arch)))emitReleaseProgress({type:"build",packageId,status:"building",message:"准备依赖与内置 Node"});
console.log(`PM Design desktop pack v${version}`);
// Prepare all build dependencies before modifying staging/output directories. In a production
// server environment NODE_ENV may be production, but packaging requires desktop dev tools.
const virtualStoreDir = process.env.PM_DESIGN_BUILD_VIRTUAL_STORE || path.join(os.homedir(), ".cache", "pm-design", "build-deps", crypto.createHash("sha256").update(ROOT).digest("hex").slice(0, 12));
runPnpm(["install", "--frozen-lockfile", "--prod=false", "--virtual-store-dir", virtualStoreDir], ROOT, {...process.env, CI: "true"});
const electronVersion = readJson(path.join(desktopDir, "node_modules/electron/package.json")).version;
if (!/^\d+\.\d+\.\d+$/.test(electronVersion)) throw new Error("Electron 版本无效，请恢复锁定的桌面依赖后重试");

/**
 * 重试同一版本时先清掉对应平台的旧产物与 iCloud 冲突副本（如 " 2.zip"）。
 * Mac 与 Windows 分两轮构建，因此每轮只清自己的平台，避免 Windows 轮删掉刚生成的 Mac 包。
 */
function cleanCurrentPlatformArtifacts(dirs = [builderOutputDir]) {
  const escaped = String(version).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const platformPart = winOnly || process.platform === "win32" ? "win" : "mac";
  const artifactPattern = new RegExp(
    `^PM-Design-${escaped}-${platformPart}-.*\\.(?:zip|exe|dmg|blockmap|sha256)$`,
    "i",
  );
  const manifestPattern =
    platformPart === "win" ? /^latest\.yml$/i : /^latest-mac\.yml$/i;
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!artifactPattern.test(name) && !manifestPattern.test(name)) continue;
      const filePath = path.join(dir, name);
      if (!fs.statSync(filePath).isFile()) continue;
      fs.rmSync(filePath, { force: true });
      console.log(`清理同版本旧产物：${path.relative(ROOT, filePath)}`);
    }
  }
}

cleanCurrentPlatformArtifacts();

const releasesPreview = readJson(releasesPath);
const feedUrl = String(
  process.env.PM_DESIGN_UPDATE_FEED ||
    releasesPreview.updateFeed ||
    "",
)
  .trim()
  .replace(/\/$/, "");

if (!feedUrl) {
  console.warn(
    "未设置更新源：请在 website/public/releases.json 写 updateFeed，或环境变量 PM_DESIGN_UPDATE_FEED",
  );
}

// 写入桌面壳内的更新配置（打包进 asar / files）
writeJson(path.join(desktopDir, "src", "update-config.json"), {
  feedUrl: feedUrl || "https://example.com/updates",
});

// 远程分享：写入前端内置配置（全体用户一致，设置页不展示）
const shareBuiltinPath = path.join(ROOT, "apps", "web", "share-builtin.json");
const shareBuiltinRootPath = path.join(ROOT, "config", "share-builtin.json");
let shareBuiltin = { serverBaseUrl: "", publishKey: "" };
try {
  shareBuiltin = { ...shareBuiltin, ...readJson(shareBuiltinPath) };
} catch {
  /* ignore */
}
try {
  shareBuiltin = { ...shareBuiltin, ...readJson(shareBuiltinRootPath) };
} catch {
  /* ignore */
}
const shareServer = String(
  process.env.PM_DESIGN_SHARE_SERVER || shareBuiltin.serverBaseUrl || "",
)
  .trim()
  .replace(/\/$/, "");
const sharePublishKey = String(
  process.env.PM_DESIGN_SHARE_PUBLISH_KEY || shareBuiltin.publishKey || "",
).trim();
writeJson(shareBuiltinPath, {
  serverBaseUrl: shareServer,
  publishKey: sharePublishKey,
});
writeJson(shareBuiltinRootPath, {
  serverBaseUrl: shareServer,
  publishKey: sharePublishKey,
});
if (!shareServer || !sharePublishKey) {
  console.warn(
    "未配置内置分享服务器：请在 apps/web/share-builtin.json（或 config/share-builtin.json）填写 serverBaseUrl + publishKey，或设环境变量 PM_DESIGN_SHARE_SERVER / PM_DESIGN_SHARE_PUBLISH_KEY",
  );
} else {
  console.log(`内置分享服务器：${shareServer}`);
}

runPnpm(["--filter", "@pm-design/server", "build"]);
runPnpm(["--filter", "@pm-design/web", "build"], ROOT, {
  ...process.env,
  VITE_PM_SHARE_SERVER: shareServer,
  VITE_PM_SHARE_PUBLISH_KEY: sharePublishKey,
});

fs.rmSync(stage, { recursive: true, force: true });
ensureDir(serverStage);
fs.cpSync(path.join(ROOT, "apps", "server", "dist"), path.join(serverStage, "dist"), {
  recursive: true,
});
const serverPkg = readJson(path.join(ROOT, "apps", "server", "package.json"));
writeJson(path.join(serverStage, "package.json"), {
  name: "pm-design-server-runtime",
  version: serverPkg.version,
  private: true,
  type: "module",
  dependencies: serverPkg.dependencies || {},
});

const macArches = buildingWin ? [] : targetMacArches();
const installArches = buildingWin ? ["x64"] : macArches;

const nodeRuntimes = {};

if (buildingWin) {
  nodeRuntimes.x64 = await downloadNodeRuntime("win", "x64", path.join(stage, "node-win-x64"));
} else {
  for (const arch of macArches) {
    nodeRuntimes[arch] = await downloadNodeRuntime(
      "darwin",
      arch,
      path.join(stage, `node-darwin-${arch}`),
    );
  }
}

// Harness requires Node >=24.9; keep the server SQLite ABI on its existing runtime.
for (const arch of installArches) {
  const platform = buildingWin ? "win" : "darwin";
  await downloadNodeRuntime(platform, arch, path.join(stage, `harness-node-${platform}-${arch}`), HARNESS_NODE_VERSION);
}

/** 校验 better-sqlite3 原生模块与目标 CPU 架构一致，避免双架构打包串台 */
function assertBetterSqliteArch(serverDir, arch) {
  const nativePath = path.join(
    serverDir,
    "node_modules",
    "better-sqlite3",
    "build",
    "Release",
    "better_sqlite3.node",
  );
  if (!fs.existsSync(nativePath)) {
    throw new Error(`缺少 better-sqlite3 原生模块: ${nativePath}`);
  }
  if (process.platform !== "darwin") return;
  const r = spawnSync("file", [nativePath], { encoding: "utf8" });
  const out = `${r.stdout || ""} ${r.stderr || ""}`;
  const archOk =
    arch === "arm64"
      ? /arm64|aarch64/i.test(out)
      : /x86_64|x86-64/i.test(out);
  const platformOk = buildingWin
    ? /PE32|MS Windows|COFF/i.test(out)
    : /Mach-O/i.test(out);
  if (!archOk || !platformOk) {
    throw new Error(
      `better-sqlite3 平台或架构不匹配：期望 ${buildingWin ? "win32" : "darwin"}-${arch}，实际检测结果：${out.trim()}`,
    );
  }
  console.log(
    `  ✓ better-sqlite3 平台与架构校验通过 (${buildingWin ? "win32" : "darwin"}-${arch})`,
  );
}

/**
 * 按目标 arch 单独安装 server 依赖（尤其是 better-sqlite3）。
 * 双架构打包时绝不能共用一份 node_modules，否则会出现 Node 与 .node 架构错配。
 */
function installServerDepsForArch(arch) {
  const nodeDir = nodeRuntimes[arch];
  if (!nodeDir) {
    console.error(`缺少 Node 运行时: ${arch}`);
    process.exit(1);
  }
  const dest = path.join(stage, `server-${arch}`);
  fs.rmSync(dest, { recursive: true, force: true });
  ensureDir(dest);
  fs.cpSync(path.join(serverStage, "dist"), path.join(dest, "dist"), {
    recursive: true,
  });
  fs.copyFileSync(
    path.join(serverStage, "package.json"),
    path.join(dest, "package.json"),
  );

  const nodeBin = buildingWin
    ? path.join(nodeDir, "node.exe")
    : path.join(nodeDir, "bin", "node");
  const npmCli = buildingWin
    ? path.join(nodeDir, "node_modules", "npm", "bin", "npm-cli.js")
    : path.join(nodeDir, "lib", "node_modules", "npm", "bin", "npm-cli.js");

  if (!fs.existsSync(nodeBin)) {
    console.error(`找不到打包用 Node: ${nodeBin}`);
    process.exit(1);
  }

  const npmInstallEnv = {
    ...process.env,
    npm_config_arch: arch,
    npm_config_target_arch: arch,
    npm_config_platform: buildingWin ? "win32" : "darwin",
    npm_config_target_platform: buildingWin ? "win32" : "darwin",
    npm_config_audit: "false",
    npm_config_target: NODE_VERSION,
    npm_config_runtime: "node",
    PATH: [path.dirname(canRunNodeBinary(nodeBin) ? nodeBin : process.execPath), process.env.PATH || ""].join(path.delimiter),
    npm_config_better_sqlite3_binary_host_mirror:
      process.env.npm_config_better_sqlite3_binary_host_mirror ||
      "https://registry.npmmirror.com/-/binary/better-sqlite3",
  };

  if (buildingWin && process.platform !== "win32") {
    // Windows Node 无法在 Mac 上执行。先跳过安装脚本铺依赖，再显式下载
    // better-sqlite3 的 win32-x64 预编译模块，禁止误回退为 Mac 本地编译。
    run(
      `"${process.execPath}" "${npmCli}" install --omit=dev --ignore-scripts --no-package-lock --no-audit`,
      dest,
      npmInstallEnv,
    );
    const prebuildBin = path.join(
      dest,
      "node_modules",
      "prebuild-install",
      "bin.js",
    );
    if (!fs.existsSync(prebuildBin)) {
      throw new Error(`缺少 prebuild-install: ${prebuildBin}`);
    }
    run(
      `"${process.execPath}" "${prebuildBin}" --runtime=node --target=${NODE_VERSION} --platform=win32 --arch=${arch} --verbose`,
      path.join(dest, "node_modules", "better-sqlite3"),
      npmInstallEnv,
    );
  } else if (!fs.existsSync(npmCli)) {
    console.warn(`内嵌 npm 不存在，改用系统 npm（目标 arch=${arch}）`);
    run("npm install --omit=dev --no-package-lock", dest, npmInstallEnv);
  } else if (canRunNodeBinary(nodeBin)) {
    console.log(`\n用内嵌 Node 安装 server 依赖 (${arch})`);
    run(
      `"${nodeBin}" "${npmCli}" install --omit=dev --no-package-lock`,
      dest,
      npmInstallEnv,
    );
  } else {
    // Intel Mac 打 arm64 包：内嵌 arm64 Node 无法在本机执行，改用本机 Node 跑 npm，
    // 仍按目标 arch 拉 better-sqlite3 等预编译包。
    console.log(
      `\n交叉打包：本机无法执行 ${arch} Node，改用本机 Node 安装依赖（目标 ${arch}）`,
    );
    run(
      `"${process.execPath}" "${npmCli}" install --omit=dev --no-package-lock`,
      dest,
      npmInstallEnv,
    );
  }

  const crossSpawnManifest = path.join(
    dest,
    "node_modules",
    "cross-spawn",
    "package.json",
  );
  if (!fs.existsSync(crossSpawnManifest)) {
    throw new Error(
      `server-${arch} 缺少 cross-spawn；Windows 的 codex.cmd/hermes.cmd 将无法可靠启动`,
    );
  }
  console.log(`  ✓ Agent Windows 启动依赖校验通过 (${arch})`);
  assertBetterSqliteArch(dest, arch);
  if (canRunNodeBinary(nodeBin)) {
    const probe = spawnSync(nodeBin, ["-e", "const DB=require(process.argv[1]);const db=new DB(':memory:');if(db.prepare('select 42 as n').get().n!==42)process.exit(1);db.close();", path.join(dest, "node_modules/better-sqlite3")], {encoding:"utf8", timeout:15000});
    if (probe.status !== 0) throw new Error(`内嵌 Node 与 SQLite 不兼容 (${arch})：${probe.stderr || probe.error || probe.stdout}`);
    console.log(`  ✓ 内嵌 Node + SQLite 实际读写通过 (${arch})`);
  }
  return dest;
}

for (const arch of installArches) {
  installServerDepsForArch(arch);
}
const webDist = path.join(ROOT, "apps", "web", "dist");
const skills = path.join(ROOT, "skills");
const agentPlugin = path.join(ROOT, "plugins", "pm-design-codex");
if (!fs.existsSync(path.join(webDist, "index.html"))) {
  console.error("缺少 apps/web/dist");
  process.exit(1);
}

// afterPack：按 arch 把对应 Node 拷进 Resources/node
const afterPackSource = `/* generated by pack-desktop.mjs */
const fs = require("node:fs");
const path = require("node:path");

const stage = ${JSON.stringify(stage)};
const productName = "PM Design";

function resourcesDir(context) {
  const platform = context.electronPlatformName;
  if (platform === "darwin") {
    return path.join(
      context.appOutDir,
      productName + ".app",
      "Contents",
      "Resources",
    );
  }
  return path.join(context.appOutDir, "resources");
}

exports.default = async function afterPack(context) {
  const archMap = { 0: "ia32", 1: "x64", 2: "armv7l", 3: "arm64", 4: "universal" };
  const arch = archMap[context.arch] || "x64";
  const platform = context.electronPlatformName;
  const resDir = resourcesDir(context);

  // 1) 嵌入与当前 arch 匹配的 Node 运行时
  let nodeFrom = null;
  if (platform === "darwin") {
    nodeFrom = path.join(stage, "node-darwin-" + arch);
  } else if (platform === "win32") {
    nodeFrom = path.join(stage, "node-win-" + arch);
  }
  if (nodeFrom && fs.existsSync(nodeFrom)) {
    const nodeDest = path.join(resDir, "node");
    fs.rmSync(nodeDest, { recursive: true, force: true });
    fs.cpSync(nodeFrom, nodeDest, { recursive: true, verbatimSymlinks: true });
    console.log("[afterPack] 已嵌入 Node (" + arch + ") ->", nodeDest);
  } else if (nodeFrom) {
    console.warn("[afterPack] 缺少 Node 运行时:", nodeFrom);
  }

  const harnessFrom = path.join(stage, "harness-node-" + (platform === "win32" ? "win" : "darwin") + "-" + arch);
  if (!fs.existsSync(harnessFrom)) throw new Error("Missing Harness Node runtime: " + harnessFrom);
  fs.cpSync(harnessFrom, path.join(resDir, "harness-node"), { recursive: true, verbatimSymlinks: true });

  // 2) 拷贝对应 arch 的 server（含该 arch 的 better-sqlite3）
  const serverFrom = path.join(stage, "server-" + arch);
  if (!fs.existsSync(path.join(serverFrom, "node_modules"))) {
    throw new Error(
      "[afterPack] 缺少 server-" + arch + "/node_modules: " + serverFrom,
    );
  }
  const serverDest = path.join(resDir, "server");
  fs.rmSync(serverDest, { recursive: true, force: true });
  fs.cpSync(serverFrom, serverDest, { recursive: true, verbatimSymlinks: true });
  console.log("[afterPack] 已嵌入 server-" + arch + " ->", serverDest);
};
`;
fs.writeFileSync(afterPackHookPath, afterPackSource);

// Bundle the installed version's notes, not a network lookup of the latest release.
writeJson(path.join(stage, "release-highlights.json"), releaseHighlights.selectBundledRelease(readJson(releasesPath), version));
writeJson(builderConfigPath, {
  appId: "ai.pmdesign.desktop",
  protocols: [{ name: "PM Design", schemes: ["pm-design"] }],
  productName: "PM Design",
  electronVersion,
  copyright: "Copyright © PM Design",
  directories: {
    output: builderOutputDir,
    buildResources: path.join(desktopDir, "build"),
  },
  files: ["src/**/*", "package.json"],
  ...(!buildingWin && !testBuild ? { afterSign: path.join(desktopDir, "build", "notarize.cjs") } : {}),
  // 注意：electron-builder 默认会丢掉 extraResources 里的 node_modules，
  // server 依赖在 afterPack 里整目录拷贝（含 node_modules）。
  extraResources: [
    { from: path.join(stage, "release-highlights.json"), to: "release-highlights.json" },
    { from: webDist, to: "web/dist" },
    // 服务端入口必须进入 electron-builder 的正式资源清单。此前它只由
    // afterPack 拷贝，Windows 覆盖更新异常时可能出现桌面壳已更新、
    // resources/server/dist 却未完整落盘的半安装状态。
    // node_modules 仍由 afterPack 按目标架构覆盖，避免 electron-builder
    // 过滤依赖；这里至少保证启动入口与运行清单始终属于安装包本体。
    {
      from: serverStage,
      to: "server",
      filter: ["dist/**/*", "package.json"],
    },
    { from: skills, to: "skills", filter: ["**/*"] },
    {
      from: agentPlugin,
      to: "pm-design-agent-plugin",
      filter: ["**/*", "!**/*.test.mjs", "!**/.DS_Store"],
    },
    {
      from: path.join(desktopDir, "src", "update-config.json"),
      to: "update-config.json",
    },
  ],
  afterPack: afterPackHookPath,
  asar: true,
  forceCodeSigning: !buildingWin && !testBuild,
  publish: feedUrl
    ? [{ provider: "generic", url: feedUrl }]
    : [{ provider: "generic", url: "https://example.com/updates" }],
  mac: {
    category: "public.app-category.productivity",
    icon: path.join(desktopDir, "build", "icon.icns"),
    target: [
      {
        target: "dmg",
        arch: x64Only ? ["x64"] : armOnly ? ["arm64"] : ["arm64", "x64"],
      },
      {
        target: "zip",
        arch: x64Only ? ["x64"] : armOnly ? ["arm64"] : ["arm64", "x64"],
      },
    ],
    artifactName: "PM-Design-${version}-mac-${arch}.${ext}",
    ...(testBuild
      ? { identity: null, hardenedRuntime: false }
      : {
          ...(process.env.CSC_NAME ? { identity: process.env.CSC_NAME.replace(/^Developer ID Application:\s*/, "") } : {}),
          hardenedRuntime: true,
          sign: path.join(desktopDir, "build", "sign.cjs"),
        }),
    gatekeeperAssess: false,
    entitlements: path.join(desktopDir, "build", "entitlements.mac.plist"),
    entitlementsInherit: path.join(desktopDir, "build", "entitlements.mac.plist"),
    // osx-sign 会将含非 ASCII 内容的 JSON 等资源误判为二进制。
    // Resources 下仅 Node 运行时与原生模块需要独立代码签名，其余由 app 资源封印覆盖。
    signIgnore: [signingPolicy.resourceSignIgnore],
    // 公证由 afterSign 执行：保存提交编号，网络超时只重试查询。
    notarize: false,
  },
  dmg: { title: "PM Design ${version}", sign: !testBuild },
  win: {
    // Stable across releases: existing shortcuts and taskbar pins target this name.
    executableName: "PM Design",
    icon: path.join(desktopDir, "build", "icon.ico"),
    target: [{ target: "nsis", arch: ["x64"] }],
    artifactName: "PM-Design-${version}-win-${arch}-setup.${ext}",
  },
  nsis: {
    oneClick: false,
    // The branded nsDialogs page owns directory selection.
    allowToChangeInstallationDirectory: false,
    shortcutName: "PM Design",
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    include: path.join(desktopDir, "build", "installer.nsh"),
  },
});

// 同步版本号到 desktop package.json（electron-builder 读它）
const desktopPkgPath = path.join(desktopDir, "package.json");
const desktopPkg = readJson(desktopPkgPath);
desktopPkg.version = version;
writeJson(desktopPkgPath, desktopPkg);


// 国内直连 GitHub 下载 Electron 易超时；未手动指定时用 npmmirror
const builderEnv = { ...process.env, LANG: "en_US.UTF-8", LC_ALL: "en_US.UTF-8" };
if (!buildingWin) {
  // 只传递钥匙串配置名称，密码始终留在钥匙串中。
  builderEnv.APPLE_KEYCHAIN_PROFILE = notaryProfile;
  if (testBuild) builderEnv.CSC_IDENTITY_AUTO_DISCOVERY = "false";
  for (const key of ["APPLE_ID", "APPLE_APP_SPECIFIC_PASSWORD", "APPLE_TEAM_ID", "APPLE_API_KEY", "APPLE_API_KEY_ID", "APPLE_API_ISSUER"]) delete builderEnv[key];
}
if (!builderEnv.ELECTRON_MIRROR) {
  builderEnv.ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/";
}
if (!builderEnv.ELECTRON_BUILDER_BINARIES_MIRROR) {
  builderEnv.ELECTRON_BUILDER_BINARIES_MIRROR =
    "https://npmmirror.com/mirrors/electron-builder-binaries/";
}
console.log(`Electron 下载镜像: ${builderEnv.ELECTRON_MIRROR}`);

for(const packageId of (buildingWin?["win-x64"]:targetMacArches().map(arch=>"mac-"+arch)))emitReleaseProgress({type:"build",packageId,status:"building",message:"正在打包与签名"});
runPnpm(["exec", "electron-builder", "--publish", "never", "--config", builderConfigPath,
  ...(buildingWin ? ["--win", "nsis", "--x64"] : ["--mac", "dmg", "zip", ...(x64Only ? ["--x64"] : armOnly ? ["--arm64"] : ["--x64", "--arm64"])])
], desktopDir, builderEnv);

/**
 * 安装包发布前验证最终展开目录，而不是只验证 stage 或 exe 文件签名。
 * 这能阻止“安装器存在但 resources 不完整”的 Windows 残包进入更新源。
 */
function assertPackagedDesktopRuntime(platform, arch) {
  const appRoot =
    platform === "win32"
      ? path.join(builderOutputDir, "win-unpacked")
      : path.join(
          builderOutputDir,
          arch === "arm64" ? "mac-arm64" : "mac",
          "PM Design.app",
        );
  const resources =
    platform === "win32"
      ? path.join(appRoot, "resources")
      : path.join(appRoot, "Contents", "Resources");
  const required = [
    platform === "win32" ? path.join(appRoot, "PM Design.exe") : path.join(appRoot, "Contents", "MacOS", "PM Design"),
    path.join(resources, "app.asar"),
    platform === "win32" ? path.join(resources, "harness-node", "node.exe") : path.join(resources, "harness-node", "bin", "node"),
    path.join(resources, "server", "dist", "index.js"),
    path.join(resources, "server", "package.json"),
    path.join(resources, "server", "node_modules", "cross-spawn", "package.json"),
    path.join(
      resources,
      "server",
      "node_modules",
      "better-sqlite3",
      "build",
      "Release",
      "better_sqlite3.node",
    ),
    path.join(resources, "web", "dist", "index.html"),
    platform === "win32"
      ? path.join(resources, "node", "node.exe")
      : path.join(resources, "node", "bin", "node"),
  ];
  const missing = required.filter(
    (file) => !fs.existsSync(file) || !fs.statSync(file).isFile() || fs.statSync(file).size <= 0,
  );
  if (missing.length) {
    throw new Error(
      `桌面安装包运行资源不完整 (${platform}-${arch})：${missing
        .map((file) => path.relative(resources, file))
        .join("、")}`,
    );
  }
  // Validate the sealed application payload, not the workspace's dependency tree.
  // A pnpm collector failure can produce an installer whose updater cannot even load.
  const builderRequire = createRequire(fs.realpathSync(path.join(desktopDir, "node_modules/electron-builder/package.json")));
  const asar = createRequire(builderRequire.resolve("app-builder-lib/package.json"))("@electron/asar");
  const probeDir = fs.mkdtempSync(path.join(os.tmpdir(), "pm-updater-check-"));
  try {
    asar.extractAll(path.join(resources, "app.asar"), probeDir);
    const result = spawnSync(process.execPath, ["-e", "const u=require(process.argv[1]);if(typeof u.MacUpdater!=='function'||typeof u.NsisUpdater!=='function')process.exit(1);", path.join(probeDir, "node_modules/electron-updater")], {encoding:"utf8",timeout:15000});
    if (result.status !== 0) throw new Error(`安装包自动更新依赖不完整 (${platform}-${arch})：${result.stderr || result.error || result.stdout}`);
  } finally { fs.rmSync(probeDir, {recursive:true,force:true}); }
  console.log(`  ✓ 最终桌面运行资源及自动更新依赖校验通过 (${platform}-${arch})`);
  if (platform === "darwin" && !testBuild) {
    const checks = [
      ["codesign", ["--verify", "--deep", "--strict", "--verbose=2", appRoot]],
      ["xcrun", ["stapler", "validate", appRoot]],
      ["spctl", ["--assess", "--type", "execute", "--verbose=4", appRoot]],
      ["codesign", ["--verify", "--strict", "--verbose=2", path.join(builderOutputDir, `PM-Design-${version}-mac-${arch}.dmg`)]],
    ];
    // 本机架构实际执行已签名的 Node，加载 SQLite 原生模块，验证加固运行时兼容性。
    if (arch === process.arch) checks.push([
      path.join(resources, "node", "bin", "node"),
      ["-e", "const DB=require(process.argv[1]);const db=new DB(':memory:');if(db.prepare('select 42 as n').get().n!==42)process.exit(1);db.close();console.log('Signed Node + SQLite: OK');", path.join(resources, "server", "node_modules", "better-sqlite3")],
    ]);
    for (const [command, commandArgs] of checks) {
      const result = spawnSync(command, commandArgs, { stdio: "inherit", timeout: 120000 });
      if (result.status !== 0) throw new Error(`发布验证失败 (${arch}): ${command}，停止同步安装包`);
    }
    console.log(`  ✓ 签名、公证凭据及 Gatekeeper 校验通过 (${arch})`);
  }
}

if (winOnly || process.platform === "win32") {
  emitReleaseProgress({type:"build",packageId:"win-x64",status:"verifying",message:"校验最终安装包"});
  assertPackagedDesktopRuntime("win32", "x64");
} else {
  for (const arch of targetMacArches()) {
    emitReleaseProgress({type:"build",packageId:"mac-"+arch,status:"verifying",message:"校验签名、运行时与安装包"});
    assertPackagedDesktopRuntime("darwin", arch);
  }
}

if (!testBuild) assertDesktopBuildArtifacts({dir:builderOutputDir,version,platform:buildingWin?"win":"mac",arches:targetMacArches()});

if (testBuild) {
  console.log(`\n本机测试包已生成：${builderOutputDir}`);
  console.log("注意：未签名测试包不会同步官网或自动更新源。");
  process.exit(0);
}

if (localBuild) {
  const localOut = path.join(ROOT, "release", "local-desktop");
  ensureDir(localOut);
  for (const name of fs.readdirSync(builderOutputDir)) {
    const platformPart = buildingWin ? "win" : "mac";
    const currentArtifact = name.startsWith(`PM-Design-${version}-${platformPart}-`) && /\.(dmg|zip|exe|blockmap)$/.test(name);
    const currentManifest = name === (buildingWin ? "latest.yml" : "latest-mac.yml");
    if ((currentArtifact || currentManifest) && fs.statSync(path.join(builderOutputDir,name)).isFile()) {
      fs.copyFileSync(path.join(builderOutputDir,name), path.join(localOut,name));
    }
  }
  console.log("Local packages (not published): " + localOut);
  process.exit(0);
}

ensureDir(websiteDl);
ensureDir(websiteUpdates);
if (!buildingWin) {
  ensureDir(outDir);
  cleanCurrentPlatformArtifacts([outDir]);
  for (const name of fs.readdirSync(builderOutputDir)) {
    if ((name.startsWith(`PM-Design-${version}-mac-`) || name === "latest-mac.yml") && fs.statSync(path.join(builderOutputDir, name)).isFile()) {
      fs.copyFileSync(path.join(builderOutputDir, name), path.join(outDir, name));
    }
  }
}
// 验证成功之后才替换本地发布目录，失败的构建保留上一套可用产物。
cleanCurrentPlatformArtifacts([websiteDl, websiteUpdates]);
const expected = [
  { id: "mac-arm64", file: `PM-Design-${version}-mac-arm64.dmg` },
  { id: "mac-x64", file: `PM-Design-${version}-mac-x64.dmg` },
  { id: "win-x64", file: `PM-Design-${version}-win-x64-setup.exe` },
];

const releases = readJson(releasesPath);
releases.version = version;
releases.updatedAt = new Date().toISOString().slice(0, 10);
if (feedUrl) releases.updateFeed = feedUrl;

for (const item of expected) {
  const src = path.join(outDir, item.file);
  const pkg = (releases.packages || []).find((p) => p.id === item.id);
  if (!pkg) continue;
  if (!fs.existsSync(src)) {
    console.warn(`未生成：${item.file}（跳过）`);
    continue;
  }
  const dest = path.join(websiteDl, item.file);
  fs.copyFileSync(src, dest);
  const digest = sha256File(dest);
  const shaFile = `${item.file}.sha256`;
  fs.writeFileSync(path.join(websiteDl, shaFile), `${digest}  ${item.file}\n`);
  pkg.filename = item.file;
  pkg.url = `./downloads/${item.file}`;
  pkg.sha256Url = `./downloads/${shaFile}`;
  pkg.sizeLabel = formatSize(fs.statSync(dest).size);
  console.log(`已同步 ${item.file} (${pkg.sizeLabel})`);
}

const escapedVersion = String(version).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const duplicateCurrentArtifact = new RegExp(
  `^PM-Design-${escapedVersion}-.*\\s+\\d+\\.(?:zip|exe|dmg|blockmap)$`,
  "i",
);
const currentPlatformPart = buildingWin ? "win" : "mac";
const updatePatterns = [
  buildingWin ? /^latest\.yml$/i : /^latest-mac\.yml$/i,
  new RegExp(
    `^PM-Design-${escapedVersion}-${currentPlatformPart}-.*\\.(?:zip|exe|dmg|blockmap)$`,
    "i",
  ),
];
const syncedUpdates = [];
for (const name of fs.readdirSync(outDir)) {
  if (!updatePatterns.some((re) => re.test(name))) continue;
  if (duplicateCurrentArtifact.test(name)) {
    throw new Error(`发现当前版本的重复构建产物：${name}；请清理后重试`);
  }
  const src = path.join(outDir, name);
  if (!fs.statSync(src).isFile()) continue;
  fs.copyFileSync(src, path.join(websiteUpdates, name));
  syncedUpdates.push(name);
  console.log(`更新源已同步 ${name}`);
}

/** 把管理员填写的更新说明写入 latest*.yml，桌面端检查更新时可展示 */
function injectReleaseNotesIntoYml(dir, notes) {
  const text = String(notes || "").trim();
  if (!text) return;
  for (const name of fs.readdirSync(dir)) {
    if (!/^latest.*\.yml$/i.test(name)) continue;
    const file = path.join(dir, name);
    const yml = setReleaseNotesInYml(fs.readFileSync(file, "utf8"), text);
    fs.writeFileSync(file, name === "latest-mac.yml" ? automaticUpdateManifest(yml) : yml);
    console.log(`已写入更新说明 → ${name}`);
  }
}

injectReleaseNotesIntoYml(websiteUpdates, releases.notes);

// 发版校验：应用内更新必须有清单 + zip/exe（不能只有 dmg）
const hasYml = syncedUpdates.some((n) => /^latest.*\.yml$/i.test(n));
const hasMacZip = syncedUpdates.some((n) => /PM-Design-.*-mac-.*\.zip$/i.test(n));
const hasWinExe = syncedUpdates.some(
  (n) => /PM-Design-.*-win-.*\.(exe)$/i.test(n) || /\.exe$/i.test(n),
);
if (!hasYml) {
  console.warn(
    "警告：未生成 latest*.yml，桌面端无法检查更新。请确认 electron-builder publish 配置。",
  );
}
if (!winOnly && !hasMacZip) {
  console.warn(
    "警告：未生成 Mac zip。应用内更新依赖 zip（不是 dmg）。请使用 pack:desktop:mac（含 zip target）。",
  );
}
if (winOnly && !hasWinExe) {
  console.warn("警告：未生成 Windows exe，应用内更新将不可用。");
}

writeJson(releasesPath, releases);
console.log("\n完成。预览官网：pnpm dev:website → /download.html");
console.log(`安装包：${outDir}`);
console.log(`已内嵌 Node ${NODE_VERSION}，用户无需再装系统 Node`);
if (feedUrl) {
  console.log(`应用内更新源：${feedUrl}`);
  console.log("发版检查清单：");
  console.log("  1) 已 bump 根目录 package.json / apps/desktop 版本号");
  console.log("  2) website/release/updates/ 含 latest*.yml + zip（Mac）或 exe（Win）");
  console.log("  3) pnpm deploy:website 部署到与 updateFeed 相同的 HTTPS 域名");
  console.log("  4) 用户在「设置 → 应用更新」检查 → 下载并安装");
} else {
  console.log(
    "提示：请在 website/public/releases.json 配置 updateFeed（HTTPS），再重新打包，桌面端才能应用内更新",
  );
}

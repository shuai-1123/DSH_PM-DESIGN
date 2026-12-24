import {writeReleaseFileAtomic} from "../../../scripts/atomic-release-file.mjs";
import {StringDecoder} from "node:string_decoder";
import {acquireReleaseLock,isReleaseLockActive} from "../../../scripts/release-lock.mjs";
import {completedReleaseProgress,createReleaseProgress,parseReleaseProgress,updateReleaseProgress,type ReleaseProgress} from "../../shared/releaseProgress.js";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./config.js";
import { assertStableReleaseServer } from "./releaseServerMode.js";
import { getDb, nowIso } from "./db.js";
import { readReleaseItems, type ReleaseItem } from "./releaseItems.js";

export const DEFAULT_UPDATE_FEED = "https://pmhub.fun/updates";

export type AppReleaseStatus =
  | "draft"
  | "publishing"
  | "published"
  | "failed";

export type AppReleaseRow = {
  id: string;
  version: string;
  notes: string;
  items: ReleaseItem[];
  status: AppReleaseStatus;
  createdBy: string;
  createdAt: string;
  publishedAt: string | null;
  errorMessage: string;
  progressStage: string;
  progressMessage: string;
  startedAt: string | null;
  progress: ReleaseProgress | null;
};

/** Resume only a failed upload with all three verified packages and the same source version. */
export function canResumeReleaseUpload(release: Pick<AppReleaseRow,'version'|'errorMessage'|'progress'>, current: string): boolean {
  return Boolean(release.errorMessage.trim() && release.version === current &&
    release.progress?.files.some(file=>file.totalBytes>0) &&
    Object.values(release.progress.packages).length===3 &&
    Object.values(release.progress.packages).every(item=>item.status==='ready'));
}

const publishingIds = new Set<string>();

export function parseSemver(
  version: string,
): [number, number, number] | null {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(version || "").trim());
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function isSemverGreater(a: string, b: string): boolean {
  const left = parseSemver(a);
  const right = parseSemver(b);
  if (!left || !right) return false;
  for (let i = 0; i < 3; i++) {
    if (left[i] > right[i]) return true;
    if (left[i] < right[i]) return false;
  }
  return false;
}

/** Source version may already be bumped before packaging; only successful releases reserve a version. */
export function assertPublishVersion(version: string, current: string, publishedVersions: string[]): void {
  if (!parseSemver(version)) throw new Error("版本号须为 x.y.z（如 0.1.1）");
  if (publishedVersions.includes(version)) throw new Error(`版本 ${version} 已发布成功，不能重复发布`);
  const newer = publishedVersions.filter(item => isSemverGreater(item, version)).sort((a,b)=>isSemverGreater(a,b)?-1:1)[0];
  if (newer) throw new Error(`版本号须大于已成功发布版本 ${newer}，不能发布旧版本`);
  if (version !== current && !isSemverGreater(version, current)) {
    throw new Error(`版本号不能低于当前源码版本 ${current}；当前源码版本尚未发布时可使用相同版本号`);
  }
}

/** 本机 monorepo + Mac + 显式开关才允许一键打包 */
export function assertLocalPackAllowed(): void {
  if (String(process.env.PM_DESIGN_ALLOW_LOCAL_PACK || "").trim() !== "1") {
    throw new Error(
      "当前服务未开启本机打包（PM_DESIGN_ALLOW_LOCAL_PACK=1）。云端 Ubuntu API 无法打 Mac 安装包：请在本机仓库执行 pnpm dev（或桌面开发壳指向本机 API），再在「版本」页发布。",
    );
  }
  if (process.platform !== "darwin") {
    throw new Error(
      "一键打包仅支持本机 Mac（electron-builder）。请在 Mac 上用本机仓库启动服务后再发布。",
    );
  }
  assertStableReleaseServer();
  const sourceConfig=path.join(ROOT,'config/release-source.json');if(fs.existsSync(sourceConfig)){const canonical=JSON.parse(fs.readFileSync(sourceConfig,'utf8')).sourceRoot;if(fs.realpathSync(ROOT)!==fs.realpathSync(canonical))throw new Error('请使用本地发布源码目录：'+canonical);}
  const pkgPath = path.join(ROOT, "package.json");
  const packScript = path.join(ROOT, "scripts/pack-desktop.mjs");
  if (!fs.existsSync(pkgPath) || !fs.existsSync(packScript)) {
    throw new Error(
      "未找到可写的 monorepo（缺少 package.json 或 scripts/pack-desktop.mjs）。请确认本机仓库根目录，并用本机服务发布。",
    );
  }
  try {
    fs.accessSync(ROOT, fs.constants.W_OK);
  } catch {
    throw new Error(
      "仓库根目录不可写，无法改版本号并打包。请用本机可写仓库启动服务。",
    );
  }
}

export function readRootVersion(root = ROOT): string {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, "package.json"), "utf8"),
  ) as { version?: string };
  return String(pkg.version || "0.0.0");
}

function writeRootVersion(version: string) {
  const pkgPath = path.join(ROOT, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as Record<
    string,
    unknown
  >;
  pkg.version = version;
  writeReleaseFileAtomic(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
}

function writeReleasesJson(version: string, notes: string, items: ReleaseItem[]) {
  const releasesPath = path.join(ROOT, "website/public/releases.json");
  let data: Record<string, unknown> = {};
  if (fs.existsSync(releasesPath)) {
    data = JSON.parse(fs.readFileSync(releasesPath, "utf8")) as Record<
      string,
      unknown
    >;
  }
  const today = new Date().toISOString().slice(0, 10);
  const history = Array.isArray(data.history)
    ? (data.history as Array<Record<string, unknown>>)
    : [];
  data.history = [
    { version, updatedAt: today, notes, items },
    ...history.filter((item) => String(item?.version || "") !== version),
  ].slice(0, 100);
  data.version = version;
  data.updatedAt = today;
  data.notes = notes;
  data.items = items;
  data.updateFeed = DEFAULT_UPDATE_FEED;
  writeReleaseFileAtomic(releasesPath, `${JSON.stringify(data, null, 2)}\n`);
}

export type UpdateManifestArtifact = {
  url: string;
  sha512: string;
  size: number;
};

export type ReleaseJsonMetadata = {
  version?: string;
  notes?: string;
  history?: Array<{ version?: string; notes?: string }>;
  packages?: Array<{
    id?: string;
    filename?: string;
    sha256Url?: string;
    sizeLabel?: string;
  }>;
};

function expectedReleasePackages(version: string) {
  return new Map([
    ["mac-arm64", `PM-Design-${version}-mac-arm64.dmg`],
    ["mac-x64", `PM-Design-${version}-mac-x64.dmg`],
    ["win-x64", `PM-Design-${version}-win-x64-setup.exe`],
  ]);
}

export function assertReleaseJsonMetadata(
  releases: ReleaseJsonMetadata,
  version: string,
  expectedNotes?: string,
  label = "releases.json",
) {
  if (releases.version !== version) {
    throw new Error(`${label} 最新版本未更新为 v${version}`);
  }
  const releaseNotes = String(releases.notes || "").trim();
  if (!releaseNotes) throw new Error(`${label} 缺少本次更新说明`);
  if (expectedNotes != null && releaseNotes !== expectedNotes.trim()) {
    throw new Error(`${label} 的最新更新说明与本地不一致`);
  }
  const historyEntry = releases.history?.find((item) => item.version === version);
  if (String(historyEntry?.notes || "").trim() !== releaseNotes) {
    throw new Error(`${label} 未正确记录 v${version} 的更新日志`);
  }
  for (const [id, filename] of expectedReleasePackages(version)) {
    const pkg = releases.packages?.find((item) => item.id === id);
    if (!pkg || pkg.filename !== filename || !pkg.sizeLabel || pkg.sizeLabel === "—") {
      throw new Error(`${label} 的 ${id} 下载信息未更新为 v${version}`);
    }
    if (pkg.sha256Url !== `./downloads/${filename}.sha256`) {
      throw new Error(`${label} 的 ${id} 未绑定当前版本 SHA-256 校验文件`);
    }
  }
}

export function parseUpdateManifestArtifacts(
  manifest: string,
): UpdateManifestArtifact[] {
  const artifacts: UpdateManifestArtifact[] = [];
  let current: Partial<UpdateManifestArtifact> | null = null;
  for (const line of manifest.split(/\r?\n/)) {
    const urlMatch = /^\s*-\s+url:\s*(.+?)\s*$/.exec(line);
    if (urlMatch) {
      if (
        current?.url &&
        current.sha512 &&
        Number.isFinite(current.size)
      ) {
        artifacts.push(current as UpdateManifestArtifact);
      }
      current = { url: urlMatch[1].replace(/^["']|["']$/g, "") };
      continue;
    }
    if (!current) continue;
    const shaMatch = /^\s+sha512:\s*(\S+)\s*$/.exec(line);
    if (shaMatch) {
      current.sha512 = shaMatch[1].replace(/^["']|["']$/g, "");
      continue;
    }
    const sizeMatch = /^\s+size:\s*(\d+)\s*$/.exec(line);
    if (sizeMatch) current.size = Number(sizeMatch[1]);
  }
  if (current?.url && current.sha512 && Number.isFinite(current.size)) {
    artifacts.push(current as UpdateManifestArtifact);
  }
  return artifacts;
}

export function parseUpdateManifestReleaseNotes(manifest: string): string {
  const lines = manifest.split(/\r?\n/);
  const start = lines.findIndex((line) => /^releaseNotes:\s*\|[-+]?\s*$/.test(line));
  if (start < 0) return "";
  const noteLines: string[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line && !/^\s/.test(line)) break;
    noteLines.push(line.replace(/^ {2}/, ""));
  }
  return noteLines.join("\n").trim();
}

function hashFile(filePath: string, algorithm: "sha256" | "sha512", encoding: "hex" | "base64") {
  const hash = crypto.createHash(algorithm);
  const fd = fs.openSync(filePath, "r");
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try {
    let bytesRead = 0;
    do {
      bytesRead = fs.readSync(fd, buffer, 0, buffer.length, null);
      if (bytesRead > 0) hash.update(buffer.subarray(0, bytesRead));
    } while (bytesRead > 0);
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest(encoding);
}

function assertSha256Sidecar(filePath: string) {
  const sidecarPath = `${filePath}.sha256`;
  if (!fs.existsSync(sidecarPath)) {
    throw new Error(`缺少下载校验文件：${path.basename(sidecarPath)}`);
  }
  const declared = fs
    .readFileSync(sidecarPath, "utf8")
    .trim()
    .split(/\s+/)[0]
    ?.toLowerCase();
  const actual = hashFile(filePath, "sha256", "hex");
  if (!declared || declared !== actual) {
    throw new Error(`${path.basename(sidecarPath)} 与安装包 SHA-256 不一致`);
  }
}

function assertArtifactSignature(filePath: string) {
  const fd = fs.openSync(filePath, "r");
  try {
    const head = Buffer.alloc(4);
    fs.readSync(fd, head, 0, head.length, 0);
    if (/\.zip$/i.test(filePath) && head.subarray(0, 2).toString("ascii") !== "PK") {
      throw new Error(`${path.basename(filePath)} 不是有效 ZIP 文件`);
    }
    if (/\.exe$/i.test(filePath) && head.subarray(0, 2).toString("ascii") !== "MZ") {
      throw new Error(`${path.basename(filePath)} 不是有效 Windows 可执行文件`);
    }
    if (/\.dmg$/i.test(filePath)) {
      const size = fs.fstatSync(fd).size;
      const trailer = Buffer.alloc(Math.min(512, size));
      fs.readSync(fd, trailer, 0, trailer.length, size - trailer.length);
      if (!trailer.includes(Buffer.from("koly", "ascii"))) {
        throw new Error(`${path.basename(filePath)} 缺少 DMG 尾部签名`);
      }
    }
  } finally {
    fs.closeSync(fd);
  }
}

function assertManifestArtifact(
  manifestName: string,
  artifacts: UpdateManifestArtifact[],
  updateDir: string,
  filename: string,
) {
  const matches = artifacts.filter((item) => item.url === filename);
  if (matches.length !== 1) {
    throw new Error(
      `${manifestName} 中 ${filename} 应且只能出现一次，实际 ${matches.length} 次`,
    );
  }
  const filePath = path.join(updateDir, filename);
  const actualSize = fs.statSync(filePath).size;
  if (matches[0].size !== actualSize) {
    throw new Error(
      `${manifestName} 中 ${filename} 的 size 与实际文件不一致`,
    );
  }
  const actualSha512 = hashFile(filePath, "sha512", "base64");
  if (matches[0].sha512 !== actualSha512) {
    throw new Error(
      `${manifestName} 中 ${filename} 的 SHA-512 与实际文件不一致`,
    );
  }
}

export function assertReleaseArtifacts(version: string, root = ROOT) {
  const releasesPath = path.join(root, "website/public/releases.json");
  const updateDir = path.join(root, "website/release/updates");
  const downloadDir = path.join(root, "website/release/downloads");
  const macManifestPath = path.join(updateDir, "latest-mac.yml");
  const winManifestPath = path.join(updateDir, "latest.yml");
  const required = [
    macManifestPath,
    winManifestPath,
    path.join(downloadDir, `PM-Design-${version}-mac-arm64.dmg`),
    path.join(downloadDir, `PM-Design-${version}-mac-x64.dmg`),
    path.join(downloadDir, `PM-Design-${version}-win-x64-setup.exe`),
    path.join(updateDir, `PM-Design-${version}-mac-arm64.zip`),
    path.join(updateDir, `PM-Design-${version}-mac-x64.zip`),
    path.join(updateDir, `PM-Design-${version}-win-x64-setup.exe`),
    path.join(updateDir, `PM-Design-${version}-mac-arm64.zip.blockmap`),
    path.join(updateDir, `PM-Design-${version}-mac-x64.zip.blockmap`),
    path.join(updateDir, `PM-Design-${version}-win-x64-setup.exe.blockmap`),
  ];
  const missing = required.filter(
    (file) => !fs.existsSync(file) || fs.statSync(file).size <= 0,
  );
  if (missing.length) {
    throw new Error(
      `安装包产物不完整：${missing.map((file) => path.basename(file)).join("、")}`,
    );
  }
  for (const file of required.filter((item) => /\.(zip|exe|dmg)$/i.test(item))) {
    assertArtifactSignature(file);
  }
  for (const manifestPath of [macManifestPath, winManifestPath]) {
    const manifest = fs.readFileSync(manifestPath, "utf8");
    if (!new RegExp(`^version:\\s*[\"']?${version.replace(/\./g, "\\.")}[\"']?\\s*$`, "m").test(manifest)) {
      throw new Error(`${path.basename(manifestPath)} 版本与 v${version} 不一致`);
    }
  }
  const macManifest = fs.readFileSync(macManifestPath, "utf8");
  if (
    !macManifest.includes(`PM-Design-${version}-mac-arm64.zip`) ||
    !macManifest.includes(`PM-Design-${version}-mac-x64.zip`)
  ) {
    throw new Error("latest-mac.yml 未同时绑定 Apple Silicon 与 Intel ZIP");
  }
  const winManifest = fs.readFileSync(winManifestPath, "utf8");
  if (!winManifest.includes(`PM-Design-${version}-win-x64-setup.exe`)) {
    throw new Error("latest.yml 未绑定当前版本 Windows x64 安装程序");
  }
  const macArtifacts = parseUpdateManifestArtifacts(macManifest);
  const winArtifacts = parseUpdateManifestArtifacts(winManifest);
  for (const filename of [
    `PM-Design-${version}-mac-arm64.zip`,
    `PM-Design-${version}-mac-x64.zip`,
  ]) {
    assertManifestArtifact(
      "latest-mac.yml",
      macArtifacts,
      updateDir,
      filename,
    );
  }
  assertManifestArtifact(
    "latest.yml",
    winArtifacts,
    updateDir,
    `PM-Design-${version}-win-x64-setup.exe`,
  );
  for (const filename of [
    `PM-Design-${version}-mac-arm64.dmg`,
    `PM-Design-${version}-mac-x64.dmg`,
    `PM-Design-${version}-win-x64-setup.exe`,
  ]) {
    assertSha256Sidecar(path.join(downloadDir, filename));
  }
  const releases = JSON.parse(
    fs.readFileSync(releasesPath, "utf8"),
  ) as ReleaseJsonMetadata;
  const releaseNotes = String(releases.notes || "").trim();
  assertReleaseJsonMetadata(releases, version);
  for (const [name, manifest] of [
    ["latest-mac.yml", macManifest],
    ["latest.yml", winManifest],
  ] as const) {
    if (parseUpdateManifestReleaseNotes(manifest) !== releaseNotes) {
      throw new Error(`${name} 的桌面更新提醒内容与官网更新日志不一致`);
    }
  }
  const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const duplicatePattern = new RegExp(
    `^PM-Design-${escapedVersion}-.*\\s+\\d+\\.(?:zip|exe|dmg|blockmap)$`,
    "i",
  );
  const duplicateArtifacts = fs
    .readdirSync(updateDir)
    .filter((name) => duplicatePattern.test(name));
  if (duplicateArtifacts.length) {
    throw new Error(
      `发现当前版本的重复产物：${duplicateArtifacts.join("、")}；请清理后再发布`,
    );
  }
}

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "cache-control": "no-cache" },
    });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

async function assertRemoteFile(url: string, expectedSize?: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
      headers: { "cache-control": "no-cache" },
    });
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    const size = Number(response.headers.get("content-length") || 0);
    if (size <= 0) throw new Error("文件大小为 0");
    if (expectedSize && size !== expectedSize) {
      throw new Error(`远端文件大小 ${size} 与本地产物 ${expectedSize} 不一致`);
    }
  } finally {
    clearTimeout(timer);
  }
}

export async function assertRemoteRangeSupport(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "cache-control": "no-cache",
        range: "bytes=0-1023",
      },
    });
    const contentRange = response.headers.get("content-range") || "";
    const contentType = response.headers.get("content-type") || "";
    if (response.status !== 206 || !/^bytes\s+0-1023\//i.test(contentRange)) {
      throw new Error(
        `更新服务器不支持差分 Range：HTTP ${response.status}，Content-Range=${contentRange || "缺失"}`,
      );
    }
    if (/text\/html/i.test(contentType)) {
      throw new Error("更新文件错误返回了 HTML 页面");
    }
    await response.arrayBuffer();
  } finally {
    clearTimeout(timer);
  }
}

function parseManifestArtifactNames(manifest: string, version: string) {
  return Array.from(
    manifest.matchAll(/^\s*-?\s*url:\s*([^\s]+)\s*$/gm),
    (match) => match[1].replace(/^["']|["']$/g, ""),
  ).filter((name) => name.includes(`-${version}-`));
}

function assertManifestVersion(manifest: string, version: string, label: string) {
  if (!new RegExp(`^version:\\s*[\"']?${version.replace(/\./g, "\\.")}[\"']?\\s*$`, "m").test(manifest)) {
    throw new Error(`远端 ${label} 版本未更新为 v${version}`);
  }
}

export async function verifyRemoteRelease(version: string) {
  const origin = String(
    process.env.PM_DESIGN_PUBLIC_ORIGIN || "https://pmhub.fun",
  ).replace(/\/$/, "");
  const token = Date.now();
  const releasesText = await fetchText(`${origin}/releases.json?t=${token}`);
  const releases = JSON.parse(releasesText) as ReleaseJsonMetadata;
  const localReleases = JSON.parse(
    fs.readFileSync(path.join(ROOT, "website/public/releases.json"), "utf8"),
  ) as ReleaseJsonMetadata;
  const releaseNotes = String(localReleases.notes || "").trim();
  assertReleaseJsonMetadata(releases, version, releaseNotes, "远端 releases.json");
  for (const [, filename] of expectedReleasePackages(version)) {
    await assertRemoteFile(
      `${origin}/downloads/${filename}`,
      fs.statSync(path.join(ROOT, "website/release/downloads", filename)).size,
    );
    const remoteShaText = await fetchText(
      `${origin}/downloads/${filename}.sha256?t=${token}`,
    );
    const remoteSha = remoteShaText.trim().split(/\s+/)[0]?.toLowerCase();
    const localSha = fs
      .readFileSync(
        path.join(ROOT, "website/release/downloads", `${filename}.sha256`),
        "utf8",
      )
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase();
    if (!remoteSha || remoteSha !== localSha) {
      throw new Error(`远端 ${filename}.sha256 与本地产物不一致`);
    }
  }
  const macManifest = await fetchText(`${origin}/updates/latest-mac.yml?t=${token}`);
  assertManifestVersion(macManifest, version, "latest-mac.yml");
  if (parseUpdateManifestReleaseNotes(macManifest) !== releaseNotes) {
    throw new Error("远端 latest-mac.yml 的更新提醒与官网日志不一致");
  }
  const macArtifacts = parseManifestArtifactNames(macManifest, version);
  if (!macArtifacts.some((name) => name.includes("arm64.zip"))) {
    throw new Error("远端更新清单缺少 Apple Silicon ZIP");
  }
  if (!macArtifacts.some((name) => name.includes("x64.zip"))) {
    throw new Error("远端更新清单缺少 Intel ZIP");
  }
  for (const name of macArtifacts) {
    const remoteUrl = `${origin}/updates/${encodeURIComponent(name)}`;
    await assertRemoteFile(
      remoteUrl,
      fs.statSync(path.join(ROOT, "website/release/updates", name)).size,
    );
    if (/\.zip$/i.test(name)) await assertRemoteRangeSupport(remoteUrl);
  }
  for (const name of [
    `PM-Design-${version}-mac-arm64.zip.blockmap`,
    `PM-Design-${version}-mac-x64.zip.blockmap`,
  ]) {
    await assertRemoteFile(
      `${origin}/updates/${encodeURIComponent(name)}`,
      fs.statSync(path.join(ROOT, "website/release/updates", name)).size,
    );
  }

  const winManifest = await fetchText(`${origin}/updates/latest.yml?t=${token}`);
  assertManifestVersion(winManifest, version, "latest.yml");
  if (parseUpdateManifestReleaseNotes(winManifest) !== releaseNotes) {
    throw new Error("远端 latest.yml 的更新提醒与官网日志不一致");
  }
  const winArtifacts = parseManifestArtifactNames(winManifest, version);
  if (!winArtifacts.some((name) => /win-x64-setup\.exe$/i.test(name))) {
    throw new Error("远端 Windows 更新清单缺少 x64 安装程序");
  }
  for (const name of winArtifacts) {
    const remoteUrl = `${origin}/updates/${encodeURIComponent(name)}`;
    await assertRemoteFile(
      remoteUrl,
      fs.statSync(path.join(ROOT, "website/release/updates", name)).size,
    );
    if (/\.exe$/i.test(name)) await assertRemoteRangeSupport(remoteUrl);
  }
  const winBlockmap = `PM-Design-${version}-win-x64-setup.exe.blockmap`;
  await assertRemoteFile(
    `${origin}/updates/${encodeURIComponent(winBlockmap)}`,
    fs.statSync(path.join(ROOT, "website/release/updates", winBlockmap)).size,
  );
  // 保留并验证上一历史版本的三端 blockmap（当前版加历史版共两版）。缺失时客户端只能回退全量。
  const previousVersions = (localReleases.history || [])
    .map((item) => String(item.version || "").trim())
    .filter((item) => item && item !== version)
    .filter((item, index, all) => all.indexOf(item) === index)
    .slice(0, 1);
  for (const previous of previousVersions) {
    for (const name of [
      `PM-Design-${previous}-mac-arm64.zip.blockmap`,
      `PM-Design-${previous}-mac-x64.zip.blockmap`,
      `PM-Design-${previous}-win-x64-setup.exe.blockmap`,
    ]) {
      const local = path.join(ROOT, "website/release/updates", name);
      if (!fs.existsSync(local)) {
        throw new Error(`本地缺少历史差分文件 ${name}`);
      }
      await assertRemoteFile(
        `${origin}/updates/${encodeURIComponent(name)}`,
        fs.statSync(local).size,
      );
    }
  }
  const changelog = await fetchText(`${origin}/changelog.html?t=${token}`);
  if (!changelog.includes('id="release-history"')) {
    throw new Error("远端更新日志页面不是新版动态页面");
  }
}

type FileSnapshot = { filePath: string; content: Buffer | null };

function capturePublishSourceState(): FileSnapshot[] {
  return [
    "package.json",
    "pnpm-lock.yaml",
    "apps/desktop/package.json",
    "apps/desktop/src/update-config.json",
    "apps/web/share-builtin.json",
    "config/share-builtin.json",
    "website/public/releases.json",
  ].map((relativePath) => {
    const filePath = path.join(ROOT, relativePath);
    return {
      filePath,
      content: fs.existsSync(filePath) ? fs.readFileSync(filePath) : null,
    };
  });
}

function restorePublishSourceState(snapshots: FileSnapshot[]) {
  for (const snapshot of snapshots) {
    if (snapshot.content === null) {
      if (fs.existsSync(snapshot.filePath)) fs.unlinkSync(snapshot.filePath);
      continue;
    }
    fs.mkdirSync(path.dirname(snapshot.filePath), { recursive: true });
    writeReleaseFileAtomic(snapshot.filePath, snapshot.content);
  }
}

function runNodeScript(
  scriptRel: string,
  args: string[],
  envExtra: Record<string, string>,
  releaseId: string,
  lease: ReturnType<typeof acquireReleaseLock>,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(ROOT, scriptRel);
    const child = spawn(process.execPath, [path.join(ROOT,"scripts/release-worker.mjs"),String(process.pid),scriptPath, ...args], {
      cwd: ROOT,
      env: { ...process.env, ...envExtra },
      stdio: ["ignore", "pipe", "pipe"],
    });
    if(child.pid)lease.setWorker(child.pid);
    const logDir = path.join(ROOT, "artifacts", "release-logs");
    fs.mkdirSync(logDir, { recursive: true });
    const logPath = path.join(logDir, `${Date.now()}-${path.basename(scriptRel)}.log`);
    fs.writeFileSync(logPath, "", { mode: 0o600 });
    let state=parseReleaseProgress(getDb().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(releaseId))||createReleaseProgress();
    state.logFile=path.basename(logPath);
    const save=(event:unknown)=>{
      state=updateReleaseProgress(state,event);
      const phase=event as {type?:string;message?:string};
      if(phase?.type==='upload-stage'&&phase.message)getDb().prepare("UPDATE app_releases SET progress_message=? WHERE id=? AND status='publishing'").run(phase.message,releaseId);
      getDb().prepare("UPDATE app_releases SET progress_json=? WHERE id=? AND status='publishing'").run(JSON.stringify(state),releaseId);
    };
    const heartbeat=setInterval(()=>save({type:"heartbeat"}),10000);
    const decoder=new StringDecoder("utf8");let pending="";
    const readEvents=(chunk:Buffer)=>{
      pending+=decoder.write(chunk);
      const lines=pending.split(/[\r\n]/);pending=lines.pop()||"";
      for(const line of lines){
        const start=line.indexOf("PM_RELEASE_EVENT ");
        if(start<0)continue;
        try{save(JSON.parse(line.slice(start+17)));}catch{/* Non-protocol CLI output remains in the log. */}
      }
      if(pending.length>65536)pending=pending.slice(-65536);
    };
    let cleaned=false;
    const clean=()=>{if(cleaned)return;cleaned=true;clearInterval(heartbeat);lease.setWorker(null);};
    // Package managers often print the actual install error on stdout. Keep both streams.
    let stderr = "";
    const capture = (buf: Buffer) => {
      fs.appendFileSync(logPath, buf);
      stderr += buf.toString();
      if (stderr.length > 24000) stderr = stderr.slice(-24000);
    };
    child.stderr?.on("data", capture);
    child.stdout?.on("data", capture);
    child.stdout?.on("data",readEvents);
    child.on("error", (err) => {clean();reject(err);});
    child.on("close", (code) => {
      clean();
      if (code === 0) resolve();
      else {
        reject(
          new Error(
            `${scriptRel} 退出码 ${code}；完整日志：${logPath}\n${stderr ? stderr.trim().slice(-1600) : "无输出"}`,
          ),
        );
      }
    });
  });
}

function setReleaseStatus(
  id: string,
  status: AppReleaseStatus,
  extra?: { errorMessage?: string; publishedAt?: string; progressMessage?: string },
) {
  if (extra?.publishedAt) {
    const progress=parseReleaseProgress(getDb().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(id));
    if(progress)getDb().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify(completedReleaseProgress(progress)),id);
    getDb()
      .prepare(
        `UPDATE app_releases
         SET status = ?, error_message = ?, published_at = ?,
             progress_stage = ?, progress_message = ?
         WHERE id = ?`,
      )
      .run(status, extra.errorMessage ?? "", extra.publishedAt, status, extra.progressMessage ?? "发布完成", id);
    return;
  }
  getDb()
    .prepare(
      `UPDATE app_releases
       SET status = ?, error_message = ?, progress_stage = ?, progress_message = ?
       WHERE id = ?`,
    )
    .run(status, extra?.errorMessage ?? "", status, extra?.progressMessage ?? "", id);
}

function markBuiltPackages(id:string,ids:string[]){
 let state=parseReleaseProgress(getDb().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(id))||createReleaseProgress();
 for(const packageId of ids)state=updateReleaseProgress(state,{type:"build",packageId,status:"ready",message:"构建及本地校验完成"});
 getDb().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify(state),id);
}
function setReleaseProgress(id: string, stage: string, message: string) {
  const progress=parseReleaseProgress(getDb().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(id))||createReleaseProgress();
  progress.stage=stage;progress.updatedAt=nowIso();progress.lastActivityAt=progress.updatedAt;
  getDb().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify(progress),id);
  getDb()
    .prepare(
      `UPDATE app_releases
       SET progress_stage = ?, progress_message = ?
       WHERE id = ?`,
    )
    .run(stage, message, id);
}

export function getAppRelease(id: string): AppReleaseRow | null {
  const row = getDb()
    .prepare(
      `SELECT id, version, notes, items_json as itemsJson, status,
              created_by as createdBy, created_at as createdAt,
              published_at as publishedAt, error_message as errorMessage,
              progress_stage as progressStage,
              progress_message as progressMessage,
              started_at as startedAt, progress_json as progressJson
       FROM app_releases WHERE id = ?`,
    )
    .get(id) as (AppReleaseRow & { itemsJson?: string;progressJson?:string }) | undefined;
  if (!row) return null;
  const { itemsJson,progressJson, ...release } = row;
  return { ...release, items: readReleaseItems(itemsJson),progress:parseReleaseProgress(progressJson) };
}

/**
 * 后台执行：升版本 → 写更新日志 → 打包 → 校验 → 部署官网与更新源 → 远端校验
 */
export async function runPublishPipeline(releaseId: string): Promise<void> {
  if (publishingIds.has(releaseId)) return;
  if (publishingIds.size > 0) {
    setReleaseStatus(releaseId, "failed", {
      errorMessage: "已有其他版本正在发布，请等待其完成后重试",
      progressMessage: "发布任务未启动，未修改版本文件",
    });
    return;
  }
  publishingIds.add(releaseId);
  let sourceState: FileSnapshot[] | null = null;
  let deploymentStarted = false;
  let lease:ReturnType<typeof acquireReleaseLock>|null=null;
  const runStep=(script:string,args:string[],env:Record<string,string>)=>runNodeScript(script,args,env,releaseId,lease!);
  try {
    const release = getAppRelease(releaseId);
    if (!release) throw new Error("发版记录不存在");
    lease=acquireReleaseLock(ROOT);
    if(isReleaseLockActive(ROOT,"upload"))throw new Error("已有独立上传仍在运行，请等待其退出后重试发布");
    const resumeUpload = canResumeReleaseUpload(release, readRootVersion()) &&
      release.notes.trim() === String(JSON.parse(fs.readFileSync(path.join(ROOT,"website/public/releases.json"),"utf8")).notes || '').trim();
    if(resumeUpload) assertReleaseArtifacts(release.version);
    getDb().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify(resumeUpload ? release.progress : createReleaseProgress()),releaseId);

    setReleaseProgress(releaseId, "validating", "正在校验本机发版环境…");
    assertLocalPackAllowed();

    const current = readRootVersion();
    const publishedVersions = (getDb().prepare(
      "SELECT version FROM app_releases WHERE status = 'published'",
    ).all() as {version:string}[]).map(item=>item.version);
    assertPublishVersion(release.version, current, publishedVersions);

    setReleaseProgress(releaseId, "checking_deploy", "正在检查 SSH 免密与官网目录权限…");
    await runStep("scripts/deploy-website.mjs", ["--preflight"], {});

    if (!resumeUpload) {
    setReleaseProgress(releaseId, "preparing", "正在写入版本号与官网更新日志…");
    sourceState = capturePublishSourceState();
    writeRootVersion(release.version);
    writeReleasesJson(release.version, release.notes, release.items);

    setReleaseProgress(releaseId, "packing_mac", "正在生成 Mac Apple Silicon 与 Intel 安装包…");
    await runStep(
      "scripts/pack-desktop.mjs",
      ["--mac-only"],
      { PM_DESIGN_UPDATE_FEED: DEFAULT_UPDATE_FEED },
    );

    markBuiltPackages(releaseId,["mac-arm64","mac-x64"]);
    setReleaseProgress(releaseId, "packing_windows", "正在交叉生成 Windows x64 安装包…");
    await runStep(
      "scripts/pack-desktop.mjs",
      ["--win-only"],
      { PM_DESIGN_UPDATE_FEED: DEFAULT_UPDATE_FEED },
    );

    markBuiltPackages(releaseId,["win-x64"]);
    setReleaseProgress(releaseId, "validating_artifacts", "正在校验安装包、更新清单与更新日志…");
    assertReleaseArtifacts(release.version);
    }

    setReleaseProgress(releaseId, "deploying", "正在同步官网、下载页与桌面自动更新源…");
    deploymentStarted = true;
    await runStep("scripts/deploy-website.mjs", [], resumeUpload ? { PM_RELEASE_UPLOAD_KBPS: "8192" } : {});

    setReleaseProgress(releaseId, "verifying", "正在验证线上更新日志和自动更新源…");
    await verifyRemoteRelease(release.version);

    setReleaseStatus(releaseId, "published", {
      errorMessage: "",
      publishedAt: nowIso(),
      progressMessage: "官网更新日志、Mac/Windows 安装包和桌面更新源均已发布并验证",
    });
  } catch (err) {
    let message =
      err instanceof Error ? err.message : String(err || "发布失败");
    if (sourceState && !deploymentStarted) {
      try {
        restorePublishSourceState(sourceState);
        message = `${message}（部署尚未开始，已自动恢复版本文件与更新日志）`;
      } catch (rollbackErr) {
        const rollbackMessage =
          rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr);
        message = `${message}（自动恢复失败：${rollbackMessage}）`;
      }
    }
    setReleaseStatus(releaseId, "failed", {
      errorMessage: message.length > 2000 ? `${message.slice(0, 300)}\n…\n${message.slice(-1690)}` : message,
      progressMessage: "发布失败，可修复后重试同一版本",
    });
  } finally {
    lease?.release();
    publishingIds.delete(releaseId);
  }
}

export function recoverInterruptedAppReleases() {
  if(isReleaseLockActive(ROOT)){setTimeout(recoverInterruptedAppReleases,2500).unref();return;}
  getDb()
    .prepare(
      `UPDATE app_releases
       SET status = 'failed',
           error_message = '本机服务在发布过程中退出，发布状态未知；请检查线上版本后重试',
           progress_stage = 'failed',
           progress_message = '发布被服务重启中断'
       WHERE status = 'publishing'`,
    )
    .run();
}

export function startPublishPipeline(releaseId: string) {
  void runPublishPipeline(releaseId);
}

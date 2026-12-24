#!/usr/bin/env node
import {acquireReleaseLock} from "./release-lock.mjs";
import {planReleaseUploads,transferReleaseFile,runReleaseUploadPhases} from "./release-upload.mjs";
import {pruneReleaseArtifactsProgram} from "./release-prune.mjs";
import {automaticUpdateManifest} from "./release-manifest.mjs";
import {emitReleaseProgress} from "./release-progress.mjs";
/**
 * 构建并部署官网静态站到服务器（Nginx 根目录 = 构建产物）。
 *
 * 环境变量（与发版脚本共用）：
 *   PM_DESIGN_DEPLOY_HOST=pmhub.fun
 *   PM_DESIGN_DEPLOY_USER=root
 *   PM_DESIGN_DEPLOY_PATH=/opt/pm-design/website   # 站点根目录（不是 /public）
 *   PM_DESIGN_DEPLOY_SSH（可选）
 *
 * 用法（仓库根目录）：
 *   pnpm deploy:website
 *   # 或：node scripts/deploy-website.mjs
 *
 * 同步内容：
 *   1) website/dist/          → 页面与静态资源（含 releases.json）
 *   2) website/release/downloads/ → /downloads/
 *   3) website/release/updates/   → /updates/
 */
import { spawnSync } from "node:child_process";
import { resolvePinnedPnpm, assertPinnedPnpmExecutable } from "./pinned-pnpm.mjs";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  retainedUpdateVersions,
} from "./update-retention.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
if(process.env.PM_RELEASE_GUARDED!=="1"){
 const guarded=spawnSync(process.execPath,[path.join(__dirname,"release-worker.mjs"),String(process.pid),fileURLToPath(import.meta.url),...process.argv.slice(2)],{stdio:"inherit"});
 process.exit(guarded.status??1);
}

const DIST = path.join(ROOT, "website/dist");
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
const preflightOnly = process.argv.includes("--preflight");
const dryRun = process.argv.includes("--dry-run");
const publicOrigin = String(
  process.env.PM_DESIGN_PUBLIC_ORIGIN || `https://${host}`,
).trim().replace(/\/+$/, "");

function shellQuote(value){return "'"+String(value).replace(/'/g, "'"+'"'+"'"+'"'+"'")+"'";}

function fail(msg) {
  console.error(`[deploy-website] ${msg}`);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  const effectiveArgs = dryRun && cmd === "rsync" ? ["--dry-run", ...args] : args;
  console.log(`\n> ${cmd} ${effectiveArgs.join(" ")}`);
  const r = spawnSync(cmd, effectiveArgs, { cwd: ROOT, stdio: "inherit", ...opts });
  if (r.status !== 0) process.exit(r.status || 1);
}

function resolveArtifactsDir(name) {
  const modern = path.join(RELEASE, name);
  const legacy = path.join(PUBLIC, name);
  if (fs.existsSync(modern) && fs.readdirSync(modern).some((f) => f !== ".gitkeep")) {
    return modern;
  }
  if (fs.existsSync(legacy)) return legacy;
  return modern;
}

function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}

function collectReferencedImages() {
  const imagePaths = new Set();
  for (const name of fs.readdirSync(DIST)) {
    if (!name.endsWith(".html")) continue;
    const html = fs.readFileSync(path.join(DIST, name), "utf8");
    for (const match of html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)) {
      const raw = String(match[1] || "").trim();
      if (!raw.startsWith("/") || raw.startsWith("//")) continue;
      const pathname = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
      const localFile = path.resolve(DIST, `.${pathname}`);
      if (!localFile.startsWith(`${DIST}${path.sep}`) || !fs.existsSync(localFile)) {
        fail(`页面 ${name} 引用了不存在的图片：${raw}`);
      }
      imagePaths.add(pathname);
    }
  }
  return [...imagePaths].sort();
}

async function verifyPublishedImages(imagePaths) {
  if (!imagePaths.length) return;
  console.log(`[deploy-website] 校验线上图片（${imagePaths.length} 个）…`);
  const nonce = Date.now();
  for (const pathname of imagePaths) {
    const localFile = path.resolve(DIST, `.${pathname}`);
    const expected = sha256(fs.readFileSync(localFile));
    const separator = pathname.includes("?") ? "&" : "?";
    const url = `${publicOrigin}${pathname}${separator}deploy_verify=${nonce}`;
    let response;
    try {
      response = await fetch(url, { redirect: "follow", cache: "no-store", signal:AbortSignal.timeout(30000) });
    } catch (error) {
      fail(`线上图片校验请求失败：${url}（${error instanceof Error ? error.message : error}）`);
    }
    const contentType = String(response.headers.get("content-type") || "").toLowerCase();
    const body = Buffer.from(await response.arrayBuffer());
    if (!response.ok || !contentType.startsWith("image/") || sha256(body) !== expected) {
      fail(
        `线上图片校验失败：${url}（HTTP ${response.status}，Content-Type ${contentType || "缺失"}）。请勿将本次发布标记为成功。`,
      );
    }
  }
  console.log("[deploy-website] 线上图片校验通过");
}

if(!/^[a-zA-Z0-9.-]+$/.test(host)||!/^[-a-zA-Z0-9_]+$/.test(user)||!/^\/[a-zA-Z0-9_./-]+$/.test(remotePath))fail("部署主机、用户或路径格式无效");

if (!host || !user || !remotePath) {
  fail("请配置 PM_DESIGN_DEPLOY_HOST / USER / PATH");
}

const pinned = assertPinnedPnpmExecutable(resolvePinnedPnpm({root: ROOT}));

if (preflightOnly) {
  console.log(`[deploy-website] 检查 ${user}@${host}:${remotePath}`);
  run(sshBin, [
    "-o",
    "BatchMode=yes",
    "-o",
    "ConnectTimeout=10",
    "-o",
    "StrictHostKeyChecking=accept-new",
    `${user}@${host}`,
    `test -d ${shellQuote(remotePath)} && test -w ${shellQuote(remotePath)}`,
  ]);
  console.log("[deploy-website] SSH 与站点目录权限正常");
  process.exit(0);
}

const deployLease=acquireReleaseLock(ROOT,"upload");
process.on("exit",()=>deployLease.release());
console.log("[deploy-website] 构建官网…");
console.log(`[deploy-website] 使用项目固定版本 pnpm ${pinned.version}`);
run(process.execPath, [pinned.cli, "--filter", "@pm-design/website", "build"], {
  env: {...process.env, npm_execpath: pinned.cli, PATH: [path.dirname(process.execPath), process.env.PATH || ""].join(path.delimiter)},
});

if (!fs.existsSync(DIST) || !fs.existsSync(path.join(DIST, "index.html"))) {
  fail(`构建失败：缺少 ${DIST}/index.html`);
}

const referencedImages = collectReferencedImages();
if (process.argv.includes("--build-only")) {
  console.log("[deploy-website] 官网构建及图片引用校验通过；未上传服务器");
  process.exit(0);
}

const downloadsDir = resolveArtifactsDir("downloads");
const updatesDir = resolveArtifactsDir("updates");
const releaseIndex = JSON.parse(
  fs.readFileSync(path.join(PUBLIC, "releases.json"), "utf8"),
);
const currentVersion = String(releaseIndex.version || "").trim();
if (!/^\d+\.\d+\.\d+$/.test(currentVersion)) {
  fail("releases.json 缺少合法的当前版本号");
}
// Keep the delivered manifest identical to the verified automatic-update inventory.
const macManifest=path.join(updatesDir,'latest-mac.yml');
if(fs.existsSync(macManifest)&&!dryRun){const before=fs.readFileSync(macManifest,'utf8'),after=automaticUpdateManifest(before);if(before!==after)fs.writeFileSync(macManifest,after);}
const retainedVersions = retainedUpdateVersions(releaseIndex);
const updateManifests = fs.existsSync(updatesDir)
  ? ["latest-mac.yml","latest.yml"].filter(name=>fs.existsSync(path.join(updatesDir,name)))
  : [];
const target = `${user}@${host}:${remotePath.replace(/\/$/, "")}`;
const sshArgs = ["-o","BatchMode=yes","-o","ConnectTimeout=10","-o","ServerAliveInterval=15","-o","ServerAliveCountMax=3","-o","StrictHostKeyChecking=accept-new"];
const rsyncSsh = `${sshBin} ${sshArgs.join(" ")}`;
// iCloud/截图等来源的本地文件可能是 0600。若用 -a 原样同步，Caddy 用户
// 无法读取并会命中 SPA fallback，最终以 200 text/html 伪装成“图片成功”。
const publicFileModes = ["--chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r"];

console.log(`[deploy-website] 同步站点到 ${target}`);

// An exact release inventory excludes historical installers and iCloud conflict copies.
const uploadPlan=planReleaseUploads({downloadsDir,updatesDir,version:currentVersion,retainedVersions});
emitReleaseProgress({type:"upload-plan",files:uploadPlan.map(({source,...file})=>file)});
if(!dryRun)run(sshBin,[...sshArgs,user+"@"+host,"mkdir -p "+shellQuote(remotePath+"/downloads")+" "+shellQuote(remotePath+"/updates")]);
const digestFile=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function verifyUpdates(files){
 if(dryRun)return;
 const entries=files.map(f=>({name:f.filename,size:f.totalBytes,sha256:digestFile(f.source)}));
 const program="import sys,json,pathlib,hashlib; d=json.load(sys.stdin); root=pathlib.Path(d['root']); [(lambda p,e: (_ for _ in ()).throw(Exception('Update file verification failed: '+e['name'])) if not p.is_file() or p.stat().st_size!=e['size'] or hashlib.sha256(p.read_bytes()).hexdigest()!=e['sha256'] else None)(root/e['name'],e) for e in d['files']]; print('Update file sizes and SHA256 verified')";
 const checked=spawnSync(sshBin,[...sshArgs,user+'@'+host,'python3 -c '+shellQuote(program)],{input:JSON.stringify({root:remotePath+'/updates',files:entries}),encoding:'utf8',stdio:['pipe','inherit','inherit']});
 if(checked.status!==0)throw new Error('自动更新包校验未通过，更新清单保持原版本');
 // Verify the public route serves actual binary files, including Range downloads.
 for(const file of files){
  const binary=/\.(?:zip|exe|dmg)$/.test(file.filename);
  const response=await fetch(publicOrigin+'/updates/'+encodeURIComponent(file.filename),{method:binary?'GET':'HEAD',headers:binary?{range:'bytes=0-0'}:{},signal:AbortSignal.timeout(20000)});
  const valid=binary?response.status===206&&response.headers.get('content-range')==='bytes 0-0/'+file.totalBytes:response.ok&&Number(response.headers.get('content-length'))===file.totalBytes;
  await response.body?.cancel();
  if(!valid||/text\/html/i.test(response.headers.get('content-type')||''))throw new Error('更新文件公网访问校验失败：'+file.filename+'；未切换更新清单');
 }
}
async function publishUpdates(){
 if(!dryRun)run(sshBin,[...sshArgs,user+'@'+host,'set -e; mkdir -p '+shellQuote(remotePath+'/updates/.manifest-backups')+'; for f in latest-mac.yml latest.yml; do if test -f '+shellQuote(remotePath+'/updates/')+'"$f"; then cp '+shellQuote(remotePath+'/updates/')+'"$f" '+shellQuote(remotePath+'/updates/.manifest-backups/')+'"$f.'+Date.now()+'"; fi; done']);
 for(const manifest of updateManifests)run('rsync',['-at','--timeout=120','--partial-dir=.pm-upload-partial',...publicFileModes,'-e',rsyncSsh,path.join(updatesDir,manifest),`${target}/updates/${manifest}`]);
}
async function transfer(file){
 // Identical installers already uploaded for the feed are copied on the server.
 const same=uploadPlan.find(f=>f.folder==='updates'&&f.filename===file.filename&&f.totalBytes===file.totalBytes);
 if(!dryRun&&file.folder==='downloads'&&same&&digestFile(same.source)===digestFile(file.source)){
  emitReleaseProgress({type:'file-start',...file,source:undefined,attempt:1});
  const src=remotePath+'/updates/'+file.filename,dest=remotePath+'/downloads/'+file.filename,temp=dest+'.release-copy';
  run(sshBin,[...sshArgs,user+'@'+host,'ln '+shellQuote(src)+' '+shellQuote(temp+'-'+process.pid)+' && chmod 644 '+shellQuote(temp+'-'+process.pid)+' && mv '+shellQuote(temp+'-'+process.pid)+' '+shellQuote(dest)]);
  emitReleaseProgress({type:'file-complete',id:file.id,totalBytes:file.totalBytes});return;
 }
 await transferReleaseFile(file,{target,ssh:rsyncSsh,dryRun});
}
await runReleaseUploadPhases(uploadPlan,{transfer,verifyUpdates,publishUpdates,publishWebsite:async()=>{
 // Download pages and releases.json become visible only after the website installers exist.
 run('rsync',['-av','--timeout=120','--partial-dir=.pm-upload-partial',...publicFileModes,'--delete','--exclude','downloads/','--exclude','updates/','-e',rsyncSsh,`${DIST}/`,`${target}/`]);
}});

if (!dryRun) {
  await verifyPublishedImages(referencedImages);
}

if(!dryRun){
 const pruned=spawnSync(sshBin,[...sshArgs,user+'@'+host,'python3 -c '+shellQuote(pruneReleaseArtifactsProgram)],{input:JSON.stringify({root:remotePath,keep:retainedVersions,version:currentVersion}),encoding:'utf8'});
 if(pruned.status===0)console.log('[deploy-website] 两版保留清理完成：'+pruned.stdout.trim());
 else console.warn('[deploy-website] 发布已完成，但旧版本清理未执行，请检查：'+String(pruned.stderr||pruned.error||''));
}

console.log(`\n[deploy-website] ${dryRun ? "Dry-run 完成，线上未修改" : "完成"}`);
console.log(`  首页：https://${host}/`);
console.log(`  下载：https://${host}/download.html`);
console.log(`  更新源：https://${host}/updates/latest-mac.yml`);

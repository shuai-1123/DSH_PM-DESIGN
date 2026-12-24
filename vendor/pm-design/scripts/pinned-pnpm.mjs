import {spawnSync} from 'node:child_process';
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

function pnpmVersion(cli) {
  try {
    let dir = path.dirname(fs.realpathSync(cli));
    for (let i = 0; i < 5; i++) {
      const manifest = path.join(dir, "package.json");
      if (fs.existsSync(manifest)) {
        const pkg = JSON.parse(fs.readFileSync(manifest, "utf8"));
        if (pkg.name === "pnpm" || pkg.name === "@pnpm/exe") return pkg.version;
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  } catch { /* A missing candidate is normal when scanning PATH. */ }
  return null;
}

/** Select the repository's pinned pnpm even when the caller injects a newer pnpm into PATH. */
export function resolvePinnedPnpm({root, env = process.env, execPath = process.execPath, home = os.homedir()}) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const expected = /^pnpm@(\d+\.\d+\.\d+)(?:\+.*)?$/.exec(pkg.packageManager || "")?.[1];
  if (!expected) throw new Error("package.json 必须通过 packageManager 固定 pnpm 的完整版本号");
  const candidates = [
    env.PM_DESIGN_PNPM_CLI,
    path.join(home, ".cache/pm-design/toolchains/pnpm", expected, "node_modules/pnpm/bin/pnpm.cjs"),
    path.join(root, ".tools/pnpm", expected, "node_modules/pnpm/bin/pnpm.cjs"),
    env.npm_execpath,
    path.join(root, "node_modules/pnpm/bin/pnpm.cjs"),
    path.join(root, "node_modules/pnpm/bin/pnpm.mjs"),
    ...String(env.PATH || "").split(path.delimiter).filter(Boolean).map(dir => path.join(dir, "pnpm")),
    path.resolve(path.dirname(execPath), "../lib/node_modules/pnpm/bin/pnpm.cjs"),
    path.join(home, ".npm-global/lib/node_modules/pnpm/bin/pnpm.cjs"),
    path.join(home, ".local/share/pnpm/.tools/pnpm", expected, "bin/pnpm.cjs"),
  ].filter(Boolean);
  if (env.PM_DESIGN_PNPM_CLI && pnpmVersion(env.PM_DESIGN_PNPM_CLI) !== expected) {
    throw new Error(`PM_DESIGN_PNPM_CLI 必须指向 pnpm ${expected} 的 CLI 文件`);
  }
  for (const cli of [...new Set(candidates)]) {
    if (pnpmVersion(cli) === expected) {
      return {cli: fs.realpathSync(cli), version: expected};
    }
  }
  throw new Error(`未找到项目要求的 pnpm ${expected}。请先安装该版本，或通过 PM_DESIGN_PNPM_CLI 指定其 bin/pnpm.cjs；不能使用其他主版本发布。`);
}

/** electron-builder invokes `pnpm` by name internally; pin those descendants as well. */
export function pinnedPnpmEnvironment({pinned, binDir, env=process.env, execPath=process.execPath}) {
 fs.mkdirSync(binDir,{recursive:true});
 const source=`#!/usr/bin/env node\nconst {spawnSync}=require('node:child_process');\nconst r=spawnSync(${JSON.stringify(execPath)},[${JSON.stringify(pinned.cli)},...process.argv.slice(2)],{stdio:'inherit'});\nif(r.error){console.error(r.error.message);process.exit(1);}process.exit(r.status??1);\n`;
 fs.writeFileSync(path.join(binDir,'pnpm'),source,{mode:0o755});
 fs.writeFileSync(path.join(binDir,'pnpm.cjs'),source);
 fs.writeFileSync(path.join(binDir,'pnpm.cmd'),`@echo off\r\n"${execPath}" "${path.join(binDir,'pnpm.cjs')}" %*\r\n`);
 return {...env,npm_execpath:pinned.cli,PATH:[binDir,path.dirname(execPath),env.PATH||''].join(path.delimiter)};
}

/** Metadata is insufficient: a dehydrated/truncated CLI can exit 0 without doing work. */
export function assertPinnedPnpmExecutable(pinned,{execPath=process.execPath,env=process.env}={}){
 const result=spawnSync(execPath,[pinned.cli,'--version'],{env,encoding:'utf8',timeout:30000});
 const actual=String(result.stdout||'').trim();
 if(result.error||result.status!==0||actual!==pinned.version)throw new Error(`构建工具 pnpm ${pinned.version} 无法正常执行（实际输出：${actual||'空'}）；请修复本地工具链后重试，尚未开始构建。`);
 return pinned;
}

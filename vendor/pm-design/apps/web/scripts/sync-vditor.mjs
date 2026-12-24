#!/usr/bin/env node
/**
 * 把 vditor 静态资源同步到 public/vditor，供编辑器加载 i18n / lute 等。
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const vditorRoot = path.dirname(require.resolve("vditor/package.json"));
const src = path.join(vditorRoot, "dist");
const dest = path.join(__dirname, "../public/vditor/dist");

// iCloud may retain conflict copies such as "dist 2" beside the generated
// directory. Keep them outside public so Vite never ships or traverses them.
const parent = path.dirname(dest);
// A flattened link to the package's dist makes /vditor/dist unavailable and
// can make cpSync copy the dependency into itself. Detach only the link.
try {
  if (fs.lstatSync(parent).isSymbolicLink()) fs.unlinkSync(parent);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
fs.mkdirSync(parent, { recursive: true });
for (const name of fs.existsSync(parent) ? fs.readdirSync(parent) : []) {
  if (!/^dist \d+$/.test(name)) continue;
  const quarantine = path.resolve(__dirname, "../../../artifacts/build-quarantine", `vditor-${Date.now()}-${process.pid}`);
  fs.mkdirSync(quarantine, { recursive: true });
  fs.renameSync(path.join(parent, name), path.join(quarantine, name));
  console.log(`[sync-vditor] conflict copy preserved outside public: ${name}`);
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.cpSync(src, dest, { recursive: true });
console.log(`[sync-vditor] ${src} -> ${dest}`);

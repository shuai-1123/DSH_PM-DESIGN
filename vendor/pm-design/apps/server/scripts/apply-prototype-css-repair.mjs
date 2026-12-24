import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../..");
const outputDir = path.resolve(process.argv[2] || "");
const apply = process.argv.includes("--apply");

if (!outputDir || !apply) {
  throw new Error("用法: node apply-prototype-css-repair.mjs <audit-output-dir> --apply");
}

const audit = JSON.parse(await readFile(path.join(outputDir, "audit.json"), "utf8"));
const targets = audit.filter((item) => item.changed);
const serverPath = path.join(repoRoot, "plugins/pm-design-codex/mcp/server.mjs");
const env = { ...process.env, PM_DESIGN_BASE_URL: process.env.PM_DESIGN_BASE_URL || "http://127.0.0.1:7459" };
if (!env.PM_DESIGN_TOKEN) {
  const sessionBase = process.env.PM_DESIGN_SESSION_URL || "http://127.0.0.1:7458";
  const sessionResponse = await fetch(`${sessionBase}/api/auth/local-plugin-session`, {
    headers: { "X-PM-Design-Plugin": "agent-plugin" },
  });
  const session = await sessionResponse.json();
  if (!sessionResponse.ok || !session.token) {
    throw new Error(session.error || "无法取得已登录的本机插件会话");
  }
  env.PM_DESIGN_TOKEN = String(session.token);
}

const child = spawn(process.execPath, [serverPath], {
  cwd: path.dirname(serverPath),
  env,
  stdio: ["pipe", "pipe", "inherit"],
});

let buffer = "";
let nextId = 0;
const pending = new Map();
child.stdout.setEncoding("utf8");
child.stdout.on("data", (chunk) => {
  buffer += chunk;
  for (;;) {
    const newline = buffer.indexOf("\n");
    if (newline < 0) break;
    const line = buffer.slice(0, newline);
    buffer = buffer.slice(newline + 1);
    if (!line.trim()) continue;
    const message = JSON.parse(line);
    const waiter = pending.get(message.id);
    if (!waiter) continue;
    pending.delete(message.id);
    if (message.error) waiter.reject(new Error(message.error.message));
    else waiter.resolve(message.result);
  }
});

function call(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });
}

function parseToolResult(result) {
  return JSON.parse(result.content[0].text);
}

const report = { startedAt: new Date().toISOString(), baseUrl: env.PM_DESIGN_BASE_URL, previews: [], imports: [] };

try {
  await call("initialize", { protocolVersion: "2025-03-26" });

  // Preview every repair before making the first write. This catches stale
  // revisions or validation failures without leaving a partially updated set.
  for (const target of targets) {
    const prototype = await readFile(path.join(outputDir, `${target.id}.candidate.html`), "utf8");
    const preview = parseToolResult(await call("tools/call", {
      name: "pm_design_preview_import",
      arguments: { projectId: target.id, documents: { prototype }, operation: "css-repair" },
    }));
    if (preview.changes?.[0]?.currentRevision !== target.revision) {
      throw new Error(`${target.name} 版本已变化：审计为 ${target.revision}，当前为 ${preview.changes?.[0]?.currentRevision}`);
    }
    if (!preview.readyToImport) throw new Error(`${target.name} 没有可导入的变化`);
    report.previews.push({ id: target.id, name: target.name, ...preview });
  }

  await writeFile(path.join(outputDir, "import-previews.json"), `${JSON.stringify(report.previews, null, 2)}\n`);

  for (const target of targets) {
    const prototype = await readFile(path.join(outputDir, `${target.id}.candidate.html`), "utf8");
    const imported = parseToolResult(await call("tools/call", {
      name: "pm_design_import_documents",
      arguments: { projectId: target.id, documents: { prototype }, operation: "css-repair" },
    }));
    report.imports.push({ id: target.id, name: target.name, ...imported });
  }

  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(outputDir, "import-results.json"), `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(report.imports, null, 2)}\n`);
} finally {
  child.kill();
}

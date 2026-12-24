import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const outputDir = path.resolve(process.argv[2] || "");
if (!outputDir || !process.argv.includes("--apply")) {
  throw new Error("用法: node commit-prototype-css-repair.mjs <audit-output-dir> --apply");
}

const desktopBase = String(process.env.PM_DESIGN_DESKTOP_URL || "http://127.0.0.1:7458").replace(/\/+$/, "");
const handoffResponse = await fetch(`${desktopBase}/api/auth/local-plugin-session`, {
  headers: { "X-PM-Design-Plugin": "agent-plugin" },
});
const handoff = await handoffResponse.json();
if (!handoffResponse.ok || !handoff.token) throw new Error(handoff.error || "无法取得 PM Design 登录会话");
const baseUrl = String(handoff.baseUrl || desktopBase).replace(/\/+$/, "");
const headers = { authorization: `Bearer ${handoff.token}`, "content-type": "application/json" };

async function request(urlPath, options = {}) {
  const response = await fetch(`${baseUrl}${urlPath}`, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(body.error || `PM Design 请求失败（HTTP ${response.status}）`);
  return body;
}

function markupWithoutStyleBodies(source) {
  return source.replace(/(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi, "$1__PM_DESIGN_STYLE_BODY__$2");
}

const audit = JSON.parse(await readFile(path.join(outputDir, "audit.json"), "utf8"));
const targets = audit.filter((item) => item.changed);
const candidates = new Map();
const report = { startedAt: new Date().toISOString(), baseUrl, previews: [], imports: [] };

// Complete the whole preflight before the first mutation.
for (const target of targets) {
  const prototype = await readFile(path.join(outputDir, `${target.id}.candidate.html`), "utf8");
  const currentBody = await request(`/api/projects/${encodeURIComponent(target.id)}/documents/prototype`);
  const current = currentBody.document;
  if (current.revision !== target.revision) {
    throw new Error(`${target.name} 版本已变化：审计为 ${target.revision}，当前为 ${current.revision}`);
  }
  if (markupWithoutStyleBodies(current.content) !== markupWithoutStyleBodies(prototype)) {
    throw new Error(`${target.name} 候选稿包含 CSS 之外的变化，已停止整批写回`);
  }
  candidates.set(target.id, prototype);
  report.previews.push({
    id: target.id,
    name: target.name,
    currentRevision: current.revision,
    currentCharacters: current.content.length,
    incomingCharacters: prototype.length,
    characterDelta: prototype.length - current.content.length,
    changedOutsideStyle: false,
  });
}

await writeFile(path.join(outputDir, "commit-previews.json"), `${JSON.stringify(report.previews, null, 2)}\n`);

for (const target of targets) {
  const saved = await request(`/api/projects/${encodeURIComponent(target.id)}/documents/mutation`, {
    method: "POST",
    body: JSON.stringify({
      writes: [{ type: "prototype", content: candidates.get(target.id), revision: target.revision }],
      reason: "prototype_css_repair",
    }),
  });
  const document = saved.documents?.[0] || null;
  report.imports.push({
    id: target.id,
    name: target.name,
    document: document ? {
      type: document.type,
      revision: document.revision,
      updatedAt: document.updatedAt,
      characters: String(document.content || "").length,
    } : null,
  });
}

report.finishedAt = new Date().toISOString();
await writeFile(path.join(outputDir, "commit-results.json"), `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(report.imports, null, 2)}\n`);

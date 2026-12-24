/**
 * 从 scope_bindings 把今天手建的组件重新编译回原型 HTML。
 * 用法（仓库根目录）：
 *   apps/server/node_modules/.bin/tsx scripts/restore-prototype-from-bindings.ts
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const require = createRequire(path.join(root, "apps/server/package.json"));
const Database = require("better-sqlite3") as typeof import("better-sqlite3");

import {
  ensureMobilePageTitleBlock,
  flattenMenusForMobile,
  normalizeBlocks,
  sortBlocksForScreen,
  syncEmbeddedDetailsInHtml,
  syncEmbeddedModalsInHtml,
  syncShortcutLinkPagesInHtml,
  upsertPrototypeSurface,
  type BuilderBlock,
  type ScopePlatform,
} from "../apps/web/src/scopeBuilder.ts";
const dbPath = path.join(root, "data/pm-design.sqlite");
const pid = "XmX7ybbe0ijPIJSMmJUAM";
const user = "P63X6A8KzX9P78FZQC8uG";

function nowIso() {
  return new Date().toISOString();
}

type Binding = {
  scopeId: string;
  title: string;
  surfaceId?: string;
  platform?: string | null;
  parentScreenId?: string | null;
  blocks?: BuilderBlock[];
  source?: string;
};

function rebuildFromBindings(html: string, bindings: Binding[]): string {
  let next = html || "";
  for (const b of bindings) {
    const surfaceId = String(b.surfaceId || "").trim();
    const title = String(b.title || "").trim();
    if (!surfaceId || !title) continue;
    const blocks = sortBlocksForScreen(normalizeBlocks(b.blocks || []));
    if (!blocks.length) {
      console.log(`skip (no blocks): ${title}`);
      continue;
    }
    const platform: ScopePlatform =
      b.platform === "mobile" ? "mobile" : "web";
    let blocksToPersist =
      platform === "mobile" ? flattenMenusForMobile(blocks) : blocks;
    if (platform === "mobile") {
      blocksToPersist = ensureMobilePageTitleBlock(blocksToPersist, title);
    } else {
      blocksToPersist = blocksToPersist.filter(
        (x) => x.type !== "back" && x.type !== "pageTitle",
      );
    }
    console.log(
      `rebuild: ${title} (${platform}) blocks=${blocksToPersist.length} id=${surfaceId}`,
    );
    const prev = normalizeBlocks(b.blocks || []);
    next = upsertPrototypeSurface(next, {
      surfaceId,
      title,
      kind: "screen",
      blocks: blocksToPersist,
      makeActive: false,
      platform,
    });
    next = syncEmbeddedModalsInHtml(
      next,
      surfaceId,
      prev,
      blocksToPersist,
      platform,
    );
    next = syncEmbeddedDetailsInHtml(
      next,
      surfaceId,
      prev,
      blocksToPersist,
      platform,
    );
    next = syncShortcutLinkPagesInHtml(
      next,
      surfaceId,
      prev,
      blocksToPersist,
      platform,
    );
  }
  return next;
}

function main() {
  const db = new Database(dbPath);
  db.pragma("busy_timeout = 5000");
  const row = db
    .prepare(
      `SELECT content, revision FROM documents WHERE project_id = ? AND type = 'prototype'`,
    )
    .get(pid) as { content: string; revision: number };
  const bindRow = db
    .prepare(
      `SELECT bindings_json FROM scope_bindings WHERE project_id = ?`,
    )
    .get(pid) as { bindings_json: string };
  const parsed = JSON.parse(bindRow.bindings_json);
  const bindings: Binding[] = Array.isArray(parsed)
    ? parsed
    : parsed.bindings || [];

  // 先再备份当前
  const t = nowIso();
  const bakId = `restore-bind-${Date.now().toString(36)}`;
  db.prepare(
    `INSERT INTO versions (id, project_id, label, note, created_by, created_at, snapshot_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    bakId,
    pid,
    "恢复前备份 · 绑定回写前",
    "用今天的 scope_bindings 重编译原型前的备份",
    user,
    t,
    JSON.stringify({
      requirements:
        (
          db
            .prepare(
              `SELECT content FROM documents WHERE project_id=? AND type='requirements'`,
            )
            .get(pid) as { content: string } | undefined
        )?.content || "",
      prd:
        (
          db
            .prepare(
              `SELECT content FROM documents WHERE project_id=? AND type='prd'`,
            )
            .get(pid) as { content: string } | undefined
        )?.content || "",
      prototype: row.content,
      revisions: { requirements: 1, prd: 1, prototype: row.revision },
    }),
  );

  const nextHtml = rebuildFromBindings(row.content, bindings);
  const nextRev = row.revision + 1;
  db.prepare(
    `UPDATE documents SET content=?, revision=?, updated_at=?, updated_by=?
     WHERE project_id=? AND type='prototype'`,
  ).run(nextHtml, nextRev, t, user, pid);
  db.prepare(`UPDATE projects SET updated_at=? WHERE id=?`).run(t, pid);

  const projDir = path.join(root, "data/projects", pid);
  fs.mkdirSync(projDir, { recursive: true });
  fs.writeFileSync(path.join(projDir, "prototype.html"), nextHtml, "utf8");

  console.log(
    JSON.stringify(
      {
        ok: true,
        bakId,
        prevLen: row.content.length,
        nextLen: nextHtml.length,
        nextRev,
        bindingCount: bindings.length,
      },
      null,
      2,
    ),
  );
  db.close();
}

main();

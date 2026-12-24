/**
 * 将「样机出库」开启 SN / 未开启 SN 双页写入「样机申请流程」原型
 *
 * 安全约定：
 * - 不往 <head> 额外插入 <style>（避免上次样式异常）
 * - SN 列表样式走前端 ensureBuilderAssets → WEUI_BUILDER_CSS
 * - 只改表单出库跳转 + 新增一屏，不动其它影响范围
 *
 * 运行：node scripts/merge-sample-outbound-sn.mjs
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "../apps/server/package.json",
  ),
);
const Database = require("better-sqlite3");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "../data/pm-design.sqlite");
const PROJECT_ID = "XmX7ybbe0ijPIJSMmJUAM";

const SN_PAGE_ID = "pm-样机出库-开启SN-sn01";
const NOSN_PAGE_ID = "pm-样机出库-7p4n";
const FORM_ID = "pm-表单-8st7";

const SCAN_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M4 17v2a1 1 0 0 0 1 1h2M20 7V5a1 1 0 0 0-1-1h-2M20 17v2a1 1 0 0 1-1 1h-2M7 12h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg>`;

const BACK_ICON = `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;

/** 开启 SN：对齐参考图（标题样机出库） */
const snPageHtml = `<section class="screen" id="${SN_PAGE_ID}" data-scope="样机出库（开启SN）" data-pm-builder="1" data-pm-platform="mobile" data-pm-embedded="1" data-parent-screen="${FORM_ID}" data-pm-sn="1">
  <div class="pm-mobile-shell">
    <div class="pm-mobile-status" aria-hidden="true"><span>9:41</span><span>LTE</span></div>
    <header class="pm-mobile-topbar"><span class="pm-mobile-back pm-block" data-pm-block-id="d-sn-out__back" data-pm-block-type="back" title="返回" aria-label="返回" onclick="switchScreen('${FORM_ID}')">${BACK_ICON}</span><span class="pm-mobile-title pm-block" data-pm-block-id="d-sn-out__pt" data-pm-block-type="pageTitle" title="右键可修改页面标题">样机出库</span><span class="pm-mobile-topbar-trail" aria-hidden="true"></span></header>
    <main class="pm-mobile-main" data-pm-content="1">
<div class="pm-form-page pm-weui-pageform pm-mp-form-page pm-block" data-pm-block-id="d-sn-out" data-pm-block-type="detail" data-pm-interact="page" data-pm-sn="1">
  <div class="pm-weui-pageform-bd pm-mp-form-bd"><div class="pm-mp-form-sections">
<div class="pm-mp-form-scan" data-pm-control="input" data-pm-scan-field="1" data-pm-scan-kind="sn">
  <input class="pm-mp-form-scan-input" type="text" placeholder="SN码">
  <span class="pm-mp-form-scan-icon" title="扫码" aria-hidden="true">${SCAN_ICON}</span>
</div>
<div class="pm-mp-form-card"><div class="pm-mp-form-card-bd">
<div class="pm-mp-form-row is-text" data-pm-control="disabled"><span class="pm-mp-form-label">ERP-SKU：</span><span class="pm-mp-form-val">RZ100886-QJ</span></div>
<div class="pm-mp-form-row is-text" data-pm-control="disabled"><span class="pm-mp-form-label">ERP产品名称：</span><span class="pm-mp-form-val">DR-BA06-B1-圣诞定制-110V-美标-北美-千晋</span></div>
<div class="pm-mp-form-row is-edit" data-pm-control="input"><span class="pm-mp-form-label">备注：</span><div class="pm-mp-form-control pm-mp-form-box"><input class="pm-mp-form-input" type="text" placeholder="" value=""></div></div>
<div class="pm-mp-form-row is-text" data-pm-control="disabled"><span class="pm-mp-form-label">申请出库数：</span><span class="pm-mp-form-val">100</span></div>
<div class="pm-mp-sn-count">SN码数（出库数）：100</div>
<ul class="pm-mp-sn-list" aria-label="已扫 SN 列表">
  <li class="pm-mp-sn-item"><span class="pm-mp-sn-code">LZAP012525090409593325025A1000010007</span><button type="button" class="pm-mp-sn-del" title="删除" aria-label="删除">×</button></li>
  <li class="pm-mp-sn-item"><span class="pm-mp-sn-code">LZAP012525090409593325025A1000010008</span><button type="button" class="pm-mp-sn-del" title="删除" aria-label="删除">×</button></li>
  <li class="pm-mp-sn-item"><span class="pm-mp-sn-code">LZAP012525090409593325025A1000010009</span><button type="button" class="pm-mp-sn-del" title="删除" aria-label="删除">×</button></li>
  <li class="pm-mp-sn-item"><span class="pm-mp-sn-code">LZAP012525090409593325025A1000010010</span><button type="button" class="pm-mp-sn-del" title="删除" aria-label="删除">×</button></li>
  <li class="pm-mp-sn-item"><span class="pm-mp-sn-code">LZAP012525090409593325025A1000010011</span><button type="button" class="pm-mp-sn-del" title="删除" aria-label="删除">×</button></li>
  <li class="pm-mp-sn-item"><span class="pm-mp-sn-code">LZAP012525090409593325025A1000010012</span><button type="button" class="pm-mp-sn-del" title="删除" aria-label="删除">×</button></li>
</ul>
</div></div>
  </div></div>
  <div class="pm-weui-btn-area pm-weui-pageform-ft pm-mp-form-ft">
  <button type="button" class="pm-weui-btn pm-weui-btn-primary" onclick="switchScreen('${FORM_ID}')">提交</button>
  </div>
</div>
    </main>
    <nav class="pm-mobile-tabbar" aria-label="底栏"></nav>
  </div>
</section>`;

const OUTBOUND_ONCLICK = `onclick="(function(btn){var root=btn.closest('.pm-mp-form-page')||document;var sel=root.querySelector('[data-pm-warehouse-select]');var v=sel?String(sel.value||''):'';var sn=v==='1'||/开启SN/.test(v);pmOpenBoundSurface(sn?'${SN_PAGE_ID}':'${NOSN_PAGE_ID}');})(this)"`;

function patchPrototype(html) {
  let next = String(html || "");
  const styleCountBefore = (next.match(/<style\b/gi) || []).length;

  if (!next.includes(`id="${NOSN_PAGE_ID}"`)) {
    throw new Error(`找不到未开启SN页 ${NOSN_PAGE_ID}`);
  }
  if (!next.includes(`id="${FORM_ID}"`)) {
    throw new Error(`找不到出库单表单 ${FORM_ID}`);
  }

  // 1) 未开启 SN 页：标记 + 返回/提交回表单
  next = next.replace(
    new RegExp(`<section class="screen" id="${NOSN_PAGE_ID}"[^>]*>`),
    `<section class="screen" id="${NOSN_PAGE_ID}" data-scope="样机出库" data-pm-builder="1" data-pm-platform="mobile" data-pm-embedded="1" data-parent-screen="${FORM_ID}" data-pm-sn="0">`,
  );
  const nosn = findSection(next, NOSN_PAGE_ID);
  if (nosn) {
    const fixed = next
      .slice(nosn.start, nosn.end)
      .replace(
        /onclick="switchScreen\('pm-样机出库单-ya7p'\)"/g,
        `onclick="switchScreen('${FORM_ID}')"`,
      );
    next = next.slice(0, nosn.start) + fixed + next.slice(nosn.end);
  }

  // 2) 表单：仓库可选 + 出库按是否开启 SN 跳转
  const warehouseOld = `<div class="pm-mp-form-row is-text" data-pm-control="disabled"><span class="pm-mp-form-label">出库仓库：</span><span class="pm-mp-form-val">飞神工厂仓</span></div>`;
  const warehouseNew = `<div class="pm-mp-form-row is-edit" data-pm-control="select"><span class="pm-mp-form-label">出库仓库：</span><div class="pm-mp-form-control pm-mp-form-box is-select"><select class="pm-mp-form-input" data-pm-warehouse-select aria-label="出库仓库"><option value="0">飞神工厂仓（未开启SN）</option><option value="1" selected>yxh中国工厂仓开启SN码</option></select></div></div>`;
  const formRange = findSection(next, FORM_ID);
  if (!formRange) throw new Error("无法定位表单 section");
  let formChunk = next.slice(formRange.start, formRange.end);
  if (formChunk.includes(warehouseOld)) {
    formChunk = formChunk.replace(warehouseOld, warehouseNew);
  } else if (!formChunk.includes("data-pm-warehouse-select")) {
    throw new Error("表单内未找到出库仓库字段，已中止以免误改");
  }
  const oldBtn = `<button type="button" class="pm-mp-form-outline-btn" onclick="pmOpenBoundSurface('${NOSN_PAGE_ID}')">出库</button>`;
  const newBtn = `<button type="button" class="pm-mp-form-outline-btn" ${OUTBOUND_ONCLICK}>出库</button>`;
  if (formChunk.includes(oldBtn)) {
    formChunk = formChunk.replace(oldBtn, newBtn);
  } else if (formChunk.includes(`onclick="pmOpenBoundSurface('${NOSN_PAGE_ID}')"`)) {
    formChunk = formChunk.replace(
      `onclick="pmOpenBoundSurface('${NOSN_PAGE_ID}')"`,
      OUTBOUND_ONCLICK,
    );
  } else if (!formChunk.includes(SN_PAGE_ID)) {
    throw new Error("表单内未找到出库按钮跳转，已中止");
  }
  next = next.slice(0, formRange.start) + formChunk + next.slice(formRange.end);

  // 3) 插入 / 替换开启 SN 页（紧跟未开 SN 页后）
  if (next.includes(`id="${SN_PAGE_ID}"`)) {
    const range = findSection(next, SN_PAGE_ID);
    if (range) {
      next = next.slice(0, range.start) + snPageHtml + next.slice(range.end);
    }
  } else {
    const nosn2 = findSection(next, NOSN_PAGE_ID);
    if (!nosn2) throw new Error("无法定位未开启SN页以插入");
    next = next.slice(0, nosn2.end) + snPageHtml + next.slice(nosn2.end);
  }

  // 4) 安全校验：禁止新增 style 标签
  const styleCountAfter = (next.match(/<style\b/gi) || []).length;
  if (styleCountAfter !== styleCountBefore) {
    throw new Error(
      `拒绝写入：style 标签数量从 ${styleCountBefore} 变成 ${styleCountAfter}`,
    );
  }
  if (!next.includes(`id="${SN_PAGE_ID}"`)) {
    throw new Error("开启 SN 页未写入");
  }
  if (!next.includes("data-pm-warehouse-select")) {
    throw new Error("仓库下拉未写入");
  }

  return next;
}

function findSection(html, id) {
  const openRe = new RegExp(
    `<section\\b[^>]*\\bid=["']${escapeRe(id)}["'][^>]*>`,
    "i",
  );
  const m = openRe.exec(html);
  if (!m || m.index == null) return null;
  const start = m.index;
  const openEnd = start + m[0].length;
  const lower = html.toLowerCase();
  let depth = 1;
  let i = openEnd;
  while (i < html.length && depth > 0) {
    const nextOpen = lower.indexOf("<section", i);
    const nextClose = lower.indexOf("</section>", i);
    if (nextClose < 0) return null;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      const after = lower[nextOpen + 8];
      if (after === ">" || after === " " || after === "\n" || after === "\t") {
        depth += 1;
        i = nextOpen + 8;
        continue;
      }
      i = nextOpen + 8;
      continue;
    }
    depth -= 1;
    i = nextClose + "</section>".length;
  }
  if (depth !== 0) return null;
  return { start, end: i };
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const db = new Database(dbPath);
const integrity = db.pragma("integrity_check", { simple: true });
if (integrity !== "ok") {
  console.error("数据库完整性异常，已中止：", integrity);
  process.exit(1);
}

const row = db
  .prepare(
    `SELECT content, revision FROM documents WHERE project_id = ? AND type = 'prototype'`,
  )
  .get(PROJECT_ID);
if (!row?.content) {
  console.error("未找到项目原型");
  process.exit(1);
}

const styleBefore = (row.content.match(/<style\b/gi) || []).length;
const updated = patchPrototype(row.content);
const styleAfter = (updated.match(/<style\b/gi) || []).length;
if (styleBefore !== styleAfter) {
  console.error("安全闸：style 数量变化，未写入");
  process.exit(1);
}

const now = new Date().toISOString();
const nextRev = Number(row.revision || 1) + 1;
db.prepare(
  `UPDATE documents SET content = ?, updated_at = ?, revision = ? WHERE project_id = ? AND type = 'prototype'`,
).run(updated, now, nextRev, PROJECT_ID);

const diskPath = path.join(
  __dirname,
  "../data/projects",
  PROJECT_ID,
  "prototype.html",
);
try {
  fs.mkdirSync(path.dirname(diskPath), { recursive: true });
  fs.writeFileSync(diskPath, updated, "utf8");
} catch (e) {
  console.warn("磁盘副本写入跳过：", e.message);
}

console.log("OK: prototype updated (safe mode)", {
  projectId: PROJECT_ID,
  before: row.content.length,
  after: updated.length,
  revision: nextRev,
  styleTags: styleAfter,
  hasSnPage: updated.includes(SN_PAGE_ID),
  hasWarehouseSelect: updated.includes("data-pm-warehouse-select"),
  noExtraStyle: !updated.includes("pm-sn-outbound-css"),
});
db.close();

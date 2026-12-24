import type { SkillKind } from "./skills.js";
import { parseImpactScopeTitles } from "./impactScopes.js";

function mdCell(value: string): string {
  return String(value || "")
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "\\|")
    .trim();
}

function digestValue(digest: string, label: string): string {
  const line = String(digest || "")
    .split(/\r?\n/)
    .find((item) => item.trim().startsWith(`${label}：`));
  return line ? line.trim().slice(label.length + 1).trim() : "";
}

function splitDigestItems(value: string): string[] {
  return String(value || "")
    .split(/[、，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function gfmTable(headers: string[], rows: string[][]): string {
  return [
    `| ${headers.map(mdCell).join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(mdCell).join(" | ")} |`),
  ].join("\n");
}

function digestSliceForScope(digest: string, scopeTitle: string): string {
  const chunks = String(digest || "").split(/\n\s*---\s*\n/g);
  return (
    chunks.find(
      (chunk) => digestValue(chunk, "影响范围") === scopeTitle,
    ) || chunks[0] || ""
  ).trim();
}

function demoPrdScopeSection(
  name: string,
  digest: string,
  chapterIndex: number,
): string {
  const platform = digestValue(digest, "端") || "Web端";
  const surfaceKind = digestValue(digest, "形态") || "页面";
  const menuRows = String(digest || "")
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*-\s*(?:一级|二级(?:（未挂父级）)?)：(.+)$/)?.[1]?.trim())
    .filter((value): value is string => Boolean(value));
  const bottomMenus = splitDigestItems(digestValue(digest, "底部菜单"));
  const entryNames = [...menuRows, ...bottomMenus];

  const queryRows = splitDigestItems(digestValue(digest, "查询条件")).map(
    (item) => {
      const match = item.match(/^(.+?)（(.+?)）(?:\[(.+)\])?$/);
      return match
        ? [match[1], match[2], "否", match[3] || "-"]
        : [item, "待确认", "否", "-"];
    },
  );

  const listRows: string[][] = [];
  const operationRows: string[][] = [];
  for (const match of String(digest || "").matchAll(
    /列表「([^」]*)」：列\s*([^；\n]+)(?:；行操作\s*([^；\n]+))?/g,
  )) {
    const listName = match[1] || "数据列表";
    for (const column of splitDigestItems(match[2] || "")) {
      listRows.push([column, `${listName}展示字段`, "与原型一致"]);
    }
    for (const action of splitDigestItems(match[3] || "")) {
      operationRows.push([action, "列表记录可操作", "执行对应业务动作", "反馈操作结果"]);
    }
  }
  for (const action of splitDigestItems(digestValue(digest, "操作项"))) {
    const label = action.replace(/（[\s\S]*$/, "").trim() || action;
    operationRows.unshift([
      label,
      `${name}${surfaceKind}可操作`,
      action,
      "打开对应页面或弹窗",
    ]);
  }

  const dialogRows = String(digest || "")
    .split(/\r?\n/)
    .map((line) => {
      const match = line.match(/^(弹窗|表单)「([^」]+)」：(.+)$/);
      return match ? [match[2], match[1], match[3]] : null;
    })
    .filter((row): row is string[] => Boolean(row));

  const numeral = ["四", "五", "六", "七", "八", "九", "十"][chapterIndex] || `${chapterIndex + 4}`;
  const sections: string[] = [
    `## ${numeral}、${name}`,
    `形态：${surfaceKind}`,
    "",
    "### 1、功能入口",
    gfmTable(
      ["入口", "说明"],
      (entryNames.length ? entryNames : [name]).map((entry) => [
        entry,
        `通过「${entry}」进入${name}${surfaceKind}`,
      ]),
    ),
  ];

  if (queryRows.length) {
    sections.push(
      "",
      "### 2、查询条件",
      gfmTable(["字段", "控件", "是否必填", "选项/说明"], queryRows),
    );
  }
  if (listRows.length) {
    sections.push(
      "",
      "### 3、功能列表",
      gfmTable(["字段", "说明", "备注"], listRows),
    );
  }
  if (operationRows.length) {
    sections.push(
      "",
      "### 4、操作说明",
      gfmTable(["操作", "操作前", "操作中", "操作后"], operationRows),
    );
  }
  if (dialogRows.length) {
    sections.push(
      "",
      "### 6、弹窗 & 表单说明",
      gfmTable(["名称", "类型", "字段、内容与操作"], dialogRows),
    );
  }
  sections.push(
    "",
    "### 7、验收标准",
    gfmTable(
      ["验收项", "验收标准"],
      [
        ["原型一致性", "查询、列表、操作及弹窗字段与原型保持一致"],
        ["主流程", `${name}${surfaceKind}的主流程可以完整执行`],
        ["异常反馈", "加载、空数据和操作失败时提供明确提示"],
      ],
    ),
    "",
    `> 生成依据：${platform}${surfaceKind}原型结构。`,
  );
  return sections.join("\n");
}

/** 无本机 Agent 时的演示生成，便于本地快速体验 */
export function demoGenerate(
  kind: SkillKind,
  brief: string,
  related?: {
    requirements?: string;
    prd?: string;
    prototypeDigest?: string;
    scopeBrief?: string;
    scopeTitles?: string[];
  },
): string {
  const title = brief.trim().split("\n")[0].slice(0, 40) || "未命名需求";

  if (kind === "requirements") {
    return `<artifact type="requirements">
# 需求清单 · ${title}

## 一句话目标
把「${title}」做成可评审、可落地的产品方案。

## 用户与场景
- 核心用户：待补充
- 关键场景：待补充

## 影响范围
- 首页概览
- 核心流程页
- 设置与权限

## 需求清单
### P0
- [ ] 核心主流程可用
- [ ] 关键数据可查看 / 可操作
- [ ] 基础权限与错误提示

### P1
- [ ] 次要入口与辅助能力
- [ ] 列表筛选 / 搜索

### P2
- [ ] 体验增强与运营位

## 不做范围
- 复杂实时协同
- 原生 App 打包

## 待决问题（文档内备注即可，不弹表单）
- 平台：Web / 移动端？
- 是否需要登录？

> 原始 Brief：${brief.trim()}
</artifact>`;
  }

  if (kind === "prd") {
    const fromDigest = (related?.scopeTitles || [])
      .map((s) => String(s || "").trim())
      .filter(Boolean);
    const scopes = parseImpactScopeTitles(related?.requirements || "");
    const scopeTitles =
      fromDigest.length > 0
        ? fromDigest
        : scopes.length > 0
          ? scopes
          : ["首页概览", "核心流程页", "设置与权限"];
    const scopeBrief = String(related?.scopeBrief || "").trim();
    const prototypeDigest = String(related?.prototypeDigest || "").trim();
    const sourceNote = scopeBrief
      ? "根据需求描述生成"
      : prototypeDigest
        ? "根据当前页面原型结构生成"
        : "按需求清单「影响范围」拆章生成";
    const scopeSections = scopeTitles
      .map((name, index) => {
        const digest = prototypeDigest
          ? digestSliceForScope(prototypeDigest, name)
          : [
              `影响范围：${name}`,
              "形态：页面",
              "端：Web端",
              scopeBrief ? `操作项：${scopeBrief.slice(0, 500)}` : "",
            ]
              .filter(Boolean)
              .join("\n");
        return demoPrdScopeSection(name, digest, index);
      })
      .join("\n\n");

    const projectTitle =
      brief.match(/项目「([^」]+)」/)?.[1]?.trim() || title;
    const impactRows = scopeTitles.map((name) => {
      const digest = prototypeDigest
        ? digestSliceForScope(prototypeDigest, name)
        : "";
      const port = /移动端/.test(digestValue(digest, "端")) ? "移动端" : "PC 端";
      return [port, name, `${sourceNote}并补齐交互与验收规则`];
    });

    return `<artifact type="prd">
# ${projectTitle}

## 一、需求背景
本 PRD ${sourceNote}，用于将现有原型沉淀为可开发、可测试、可验收的产品规则。

## 三、影响范围
${gfmTable(["端口", "影响功能模块", "影响点"], impactRows)}

${scopeSections}

## 风险与待决事项
${gfmTable(
  ["事项", "说明"],
  [
    ["权限", "页面与操作权限需结合账号角色进一步确认"],
    ["状态流转", "涉及审批或处理状态时，需由研发与业务共同确认状态机"],
  ],
)}
</artifact>`;
  }

  if (kind === "prd_review") {
    const prd = String(related?.prd || brief || "").trim();
    const scopes = parseImpactScopeTitles(prd);
    return `<artifact type="prd_review">
# 需求评审报告 · ${title}

## 评审结论
建议补充后通过。本结果为演示模式，用于验证需求评审 Skill 的结构与呈现。

## 完整性检查
${gfmTable(
  ["检查项", "结果", "说明"],
  [
    ["背景与目标", /背景|目标/.test(prd) ? "通过" : "待补充", "需能说明业务问题与预期结果"],
    ["影响范围", scopes.length ? "通过" : "待补充", scopes.length ? scopes.join("、") : "未识别到明确影响范围"],
    ["交互与状态", /交互|状态|弹窗|页面/.test(prd) ? "通过" : "待补充", "需覆盖主流程、空态、异常与权限"],
    ["验收标准", /验收/.test(prd) ? "通过" : "待补充", "建议为各影响范围补充可验证的验收条件"],
  ],
)}

## 待修改项
- 核对影响范围标题与原型 data-scope 是否一致。
- 补齐异常、权限和边界场景的验收标准。

## 风险提示
- 测试模式不会改写或保存正式 PRD。
</artifact>`;
  }

  const safeTitle = escapeHtml(title);
  const safeBrief = escapeHtml(brief.trim()).replace(/\n/g, "<br/>");
  const fromPrd = extractPrdScopeTitles(related?.prd || "");
  const fromReq = parseImpactScopeTitles(related?.requirements || "");
  const screenTitles =
    fromPrd.length > 0
      ? fromPrd
      : fromReq.length > 0
        ? fromReq
        : ["首页概览", "核心流程页", "设置与权限"];

  const styleId = detectPrototypeStyleId(brief);
  if (styleId === "oms_admin") {
    return demoOmsPrototype(safeTitle, title, safeBrief, screenTitles);
  }
  if (styleId === "marketing") {
    return demoMarketingPrototype(safeTitle, title, safeBrief, screenTitles);
  }

  const tabs = screenTitles
    .map(
      (name, i) =>
        `      <button class="tab${i === 0 ? " active" : ""}" data-screen="s${i}">${escapeHtml(name)}</button>`,
    )
    .join("\n");
  const screens = screenTitles
    .map(
      (name, i) => `    <section class="screen${i === 0 ? " active" : ""}" id="s${i}" data-scope="${escapeHtml(name)}">
      <div class="${i === 0 ? "hero" : i === screenTitles.length - 1 ? "brief" : "grid"}">
        ${
          i === 0
            ? `<div>演示模式原型</div>
        <h1>${escapeHtml(name)}</h1>
        <p>对应 PRD 章节「${escapeHtml(name)}」。Brief：${safeBrief || "（空）"}</p>
        <div class="cta">开始体验</div>`
            : i === screenTitles.length - 1
              ? `<strong>${escapeHtml(name)}</strong><br/><br/>${safeBrief || "（空）"}`
              : `<div class="card"><h3>${escapeHtml(name)}</h3><p>对应 PRD 章节，可在此补充列表与操作。</p></div>
        <div class="card"><h3>关键操作</h3><p>新建 / 筛选 / 导出（按业务改）</p></div>
        <div class="card"><h3>状态</h3><p>空态、加载、错误提示。</p></div>`
        }
      </div>
    </section>`,
    )
    .join("\n");

  return `<artifact type="prototype">
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} · 原型</title>
  <style>
    :root {
      --bg: #f4f3f1;
      --ink: #1c2430;
      --accent: #0f6e56;
      --panel: #ffffff;
      --line: #e0ddd6;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "PingFang SC", "Noto Sans SC", sans-serif;
      color: var(--ink);
      background: var(--bg);
      min-height: 100vh;
    }
    header {
      padding: 20px 28px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      background: var(--panel);
      border-bottom: 1px solid var(--line);
    }
    .brand { font-size: 20px; font-weight: 700; }
    .tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .tab {
      border: 1px solid var(--line);
      background: var(--panel);
      padding: 8px 14px;
      border-radius: 8px;
      cursor: pointer;
      font: inherit;
    }
    .tab.active { background: var(--accent); color: white; border-color: var(--accent); }
    main { padding: 20px 28px 40px; }
    .screen { display: none; }
    .screen.active { display: block; animation: fade 280ms ease; }
    @keyframes fade { from { opacity: 0; transform: translateY(4px);} to { opacity: 1; transform: none;} }
    .hero {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 32px;
      min-height: 220px;
      display: grid;
      gap: 12px;
      align-content: end;
    }
    .hero h1 { margin: 0; font-size: 32px; line-height: 1.2; }
    .hero p { margin: 0; opacity: 0.85; max-width: 52ch; }
    .cta {
      display: inline-flex; width: fit-content;
      background: var(--accent); color: white;
      padding: 10px 16px; border-radius: 8px; font-weight: 600;
    }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 8px; }
    .card {
      background: var(--panel); border: 1px solid var(--line);
      border-radius: 10px; padding: 18px; min-height: 120px;
    }
    .card h3 { margin: 0 0 8px; }
    .brief {
      background: var(--panel); border: 1px dashed var(--line);
      border-radius: 10px; padding: 18px; line-height: 1.7;
    }
    @media (max-width: 800px) {
      .grid { grid-template-columns: 1fr; }
      header, main { padding-left: 16px; padding-right: 16px; }
      .hero h1 { font-size: 24px; }
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">PM 原型 · ${safeTitle}</div>
    <div class="tabs">
${tabs}
    </div>
  </header>
  <main>
${screens}
  </main>
  <script>
    const tabs = document.querySelectorAll('.tab');
    const screens = document.querySelectorAll('.screen');
    tabs.forEach(tab => tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      screens.forEach(s => s.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.screen).classList.add('active');
    }));
  </script>
</body>
</html>
</artifact>`;
}

function detectPrototypeStyleId(brief: string): string {
  const m = brief.match(/【样式模版】id=([a-z0-9_]+)/i);
  if (m) return m[1];
  if (/oms_admin|OMS 中后台/i.test(brief)) return "oms_admin";
  if (/marketing|营销展示/i.test(brief)) return "marketing";
  if (/workspace_light|浅色工作台/i.test(brief)) return "workspace_light";
  // 演示默认跟产品推荐一致：OMS
  return "oms_admin";
}

function demoOmsPrototype(
  safeTitle: string,
  title: string,
  safeBrief: string,
  screenTitles: string[],
) {
  const nav = screenTitles
    .map(
      (name, i) =>
        `      <button class="nav-item tab${i === 0 ? " active" : ""}" data-screen="s${i}">${escapeHtml(name)}</button>`,
    )
    .join("\n");
  const screens = screenTitles
    .map((name, i) => {
      const rows = [1, 2, 3]
        .map(
          (n) =>
            `<tr><td>${n}</td><td><a href="#">ERP-${1000 + i * 10 + n}</a></td><td>平台A</td><td><button class="link">详情</button></td></tr>`,
        )
        .join("");
      return `      <section class="screen${i === 0 ? " active" : ""}" id="s${i}" data-scope="${escapeHtml(name)}">
        <div class="status-tabs">
          <button class="st active">全部</button>
          <button class="st">待处理</button>
          <button class="st">待发货</button>
        </div>
        <div class="filters">
          <label>平台订单号 <input placeholder="请输入" /></label>
          <label>平台 <select><option>全部</option></select></label>
          <label>SKU <input placeholder="请输入" /></label>
          <label>日期 <input type="date" /></label>
          <div class="filter-actions">
            <button class="btn-primary" type="button">搜索</button>
            <button class="btn-reset" type="button">重置</button>
          </div>
        </div>
        <div class="toolbar-row">
          <strong>${escapeHtml(name)}</strong>
          <button type="button">导出</button>
        </div>
        <table class="data-table">
          <thead><tr><th>#</th><th>ERP 单号</th><th>平台</th><th>操作</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="pager">共 3 条 · 50 条/页</div>
        <p class="hint">演示：${safeBrief || escapeHtml(title)}</p>
      </section>`;
    })
    .join("\n");

  return `<artifact type="prototype">
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} · OMS 原型</title>
  <style>
    :root { --primary:#1677ff; --side:#001529; --bg:#f0f2f5; --ink:#1f1f1f; }
    * { box-sizing: border-box; }
    body { margin:0; font-family:"PingFang SC","Microsoft YaHei",sans-serif; color:var(--ink); background:var(--bg); }
    .shell { display:grid; grid-template-columns:200px 1fr; min-height:100vh; }
    .sidebar { background:var(--side); color:#fff; padding:16px 0; }
    .logo { padding:8px 20px 20px; font-weight:700; font-size:15px; }
    .nav-item {
      display:block; width:100%; text-align:left; border:0; background:transparent;
      color:rgba(255,255,255,.75); padding:10px 20px; font:inherit; cursor:pointer;
      border-left:3px solid transparent;
    }
    .nav-item.active { background:rgba(22,119,255,.25); color:#fff; border-left-color:var(--primary); }
    .main { display:flex; flex-direction:column; min-width:0; }
    .topbar {
      height:48px; background:#fff; border-bottom:1px solid #e8e8e8;
      display:flex; align-items:center; justify-content:space-between; padding:0 20px; font-size:13px;
    }
    .content { padding:16px 20px 28px; }
    .screen { display:none; }
    .screen.active { display:block; }
    .status-tabs { display:flex; gap:18px; margin-bottom:12px; border-bottom:1px solid #e8e8e8; }
    .st { border:0; background:none; padding:10px 0; font:inherit; cursor:pointer; color:#666; }
    .st.active { color:var(--primary); border-bottom:2px solid var(--primary); margin-bottom:-1px; }
    .filters {
      background:#fff; border-radius:4px; padding:16px; display:grid;
      grid-template-columns:repeat(4,1fr); gap:12px 16px; margin-bottom:12px;
    }
    .filters label { display:grid; gap:6px; font-size:12px; color:#666; }
    .filters input, .filters select {
      border:1px solid #d9d9d9; border-radius:4px; padding:6px 10px; font:inherit;
    }
    .filter-actions { grid-column:1/-1; display:flex; gap:8px; }
    .btn-primary { background:var(--primary); color:#fff; border:0; border-radius:4px; padding:6px 16px; cursor:pointer; }
    .btn-reset { background:#fff; color:#cf1322; border:1px solid #ffa39e; border-radius:4px; padding:6px 16px; cursor:pointer; }
    .toolbar-row { display:flex; justify-content:space-between; align-items:center; margin:8px 0; }
    .data-table { width:100%; border-collapse:collapse; background:#fff; font-size:13px; }
    .data-table th { background:#e6f4ff; text-align:left; padding:10px 12px; font-weight:600; }
    .data-table td { padding:10px 12px; border-bottom:1px solid #f0f0f0; }
    .data-table a, .link { color:var(--primary); background:none; border:0; cursor:pointer; font:inherit; }
    .pager { text-align:right; margin-top:10px; font-size:12px; color:#666; }
    .hint { margin-top:16px; font-size:12px; color:#999; }
    @media (max-width:900px) {
      .shell { grid-template-columns:1fr; }
      .sidebar { display:flex; flex-wrap:wrap; gap:4px; padding:8px; }
      .filters { grid-template-columns:1fr 1fr; }
    }
  </style>
</head>
<body>
  <div class="shell">
    <aside class="sidebar">
      <div class="logo">OMS 订单管理系统</div>
${nav}
    </aside>
    <div class="main">
      <div class="topbar">
        <span>原型预览 · ${safeTitle}</span>
        <span>UTC+8 · 演示用户</span>
      </div>
      <div class="content">
${screens}
      </div>
    </div>
  </div>
  <script>
    const tabs = document.querySelectorAll('.tab');
    const screens = document.querySelectorAll('.screen');
    tabs.forEach(tab => tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      screens.forEach(s => s.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.screen).classList.add('active');
    }));
  </script>
</body>
</html>
</artifact>`;
}

function demoMarketingPrototype(
  safeTitle: string,
  title: string,
  safeBrief: string,
  screenTitles: string[],
) {
  const tabs = screenTitles
    .map(
      (name, i) =>
        `      <button class="tab${i === 0 ? " active" : ""}" data-screen="s${i}">${escapeHtml(name)}</button>`,
    )
    .join("\n");
  const screens = screenTitles
    .map(
      (name, i) => `    <section class="screen${i === 0 ? " active" : ""}" id="s${i}" data-scope="${escapeHtml(name)}">
      <div class="hero">
        <h1>${escapeHtml(name)}</h1>
        <p>${safeBrief || escapeHtml(title)}</p>
        <button type="button">立即了解</button>
      </div>
    </section>`,
    )
    .join("\n");
  return `<artifact type="prototype">
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle} · 营销原型</title>
  <style>
    body { margin:0; font-family:"PingFang SC",sans-serif; background:#0b1f17; color:#f4fff8; }
    header { display:flex; justify-content:space-between; padding:20px 32px; align-items:center; }
    .tab { background:transparent; border:1px solid #2a5a45; color:#cfe8db; padding:8px 14px; border-radius:999px; cursor:pointer; }
    .tab.active { background:#1f6f57; border-color:#1f6f57; color:#fff; }
    .screen { display:none; } .screen.active { display:block; }
    .hero { min-height:70vh; display:grid; align-content:center; gap:16px; padding:48px 32px; }
    .hero h1 { font-size:48px; margin:0; max-width:14ch; }
    .hero button { width:fit-content; border:0; background:#fff; color:#0b1f17; padding:12px 20px; border-radius:10px; font-weight:600; }
  </style>
</head>
<body>
  <header>
    <strong>${safeTitle}</strong>
    <div>${tabs}</div>
  </header>
  <main>${screens}</main>
  <script>
    document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.screen).classList.add('active');
    }));
  </script>
</body>
</html>
</artifact>`;
}

/** 从 PRD 抽出疑似影响范围的 ## 标题（排除通用章节） */
function extractPrdScopeTitles(prd: string): string[] {
  const skip =
    /^(背景与目标|用户与场景|需求范围|功能需求|用户流程|验收标准|风险与待决|全局规则|非功能|概述|简介)/;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const line of (prd || "").split(/\r?\n/)) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (!m) continue;
    const title = m[1].replace(/^\d+[.\u3001\s]+/, "").trim();
    if (!title || skip.test(title)) continue;
    const key = title.replace(/\s+/g, "").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(title);
  }
  return out;
}

function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(s: string) {
  return escapeHtml(s).replaceAll("'", "&#39;");
}

/** 解析 [patch — prototype] 消息里的字段 */
export function parsePatchPrototypeMessage(message: string): {
  instruction: string;
  outerHTML: string;
  label: string;
  selector: string;
  scope: string;
  changeTarget: "prototype_only" | "prd_only" | "both";
  scopes: string[];
  generationMode: "library" | "components" | "free";
  blockId: string;
} | null {
  if (!message.trim().startsWith("[patch — prototype]")) return null;
  const instruction =
    message.match(/用户要求：\n([\s\S]+)$/)?.[1]?.trim() || "";
  const outerHTML =
    message.match(/HTML片段：\n([\s\S]*?)\n\n用户要求：/)?.[1]?.trim() || "";
  const label = message.match(/选中：\S+「([^」]*)」/)?.[1]?.trim() || "";
  const selector = message.match(/选择器：(.+)/)?.[1]?.trim() || "";
  const scope = message.match(/当前屏：(.+)/)?.[1]?.trim() || "";
  const blockId =
    message.match(/组件blockId：([^\s\n]+)/)?.[1]?.trim() || "";

  let changeTarget: "prototype_only" | "prd_only" | "both" = "both";
  const targetLine = message.match(/改动目标：\s*(\S+)/)?.[1]?.trim() || "";
  if (
    targetLine === "prototype_only" ||
    /只改原型/.test(message.slice(0, 400))
  ) {
    changeTarget = "prototype_only";
  } else if (
    targetLine === "prd_only" ||
    /只改\s*PRD/i.test(message.slice(0, 400))
  ) {
    changeTarget = "prd_only";
  } else if (targetLine === "both") {
    changeTarget = "both";
  }

  let generationMode: "library" | "components" | "free" = "components";
  const modeTagged = message.match(
    /【生成模式】\s*(?:generationMode\s*=\s*)?(library|components|free)/i,
  );
  if (modeTagged?.[1]?.toLowerCase() === "free") generationMode = "free";
  else if (modeTagged?.[1]?.toLowerCase() === "library") generationMode = "library";
  else if (/实际生效：free|因选区无系统组件已降级/.test(message)) {
    generationMode = "free";
  } else if (/生成模式：\s*free|AI自由生成/.test(message.slice(0, 800))) {
    generationMode = "free";
  }

  const scopes: string[] = [];
  const scopeBlock = message.match(
    /影响范围(?:[（(]仅改这些[）)])?[:：]\n([\s\S]*?)(?:\n\n|当前屏：)/,
  )?.[1];
  if (scopeBlock) {
    for (const line of scopeBlock.split("\n")) {
      const m = line.match(/^\s*(?:\d+\.\s*)?(.+?)\s*$/);
      const t = m?.[1]?.trim();
      if (t) scopes.push(t);
    }
  }
  if (!scopes.length && scope && scope !== "（未命名）") {
    scopes.push(scope);
  }

  return {
    instruction,
    outerHTML,
    label,
    selector,
    scope,
    changeTarget,
    scopes,
    generationMode,
    blockId,
  };
}

/** 纯视觉调整：不同步 PRD；否则视为内容变更 */
export function isVisualOnlyPatch(instruction: string): boolean {
  const t = instruction.trim();
  if (!t) return true;
  const content =
    /文案|文字|标题|按钮|字段|筛|状态|流程|新增|删除|去掉|加上|改成|改为|改叫|显示|隐藏|逻辑|验收|权限|模块|功能|入口|列表列|表头|选项|提示语|空态|错误提示/;
  const visual =
    /颜色|配色|圆角|间距|阴影|字号|字体大小|背景|边框|样式|视觉|动画|渐变|对齐|留白|描边|透明度|大小调整|加粗样式/;
  if (content.test(t)) return false;
  if (visual.test(t)) return true;
  // 含糊时按内容变更处理，避免文档落后
  return false;
}

/**
 * 演示模式：在对应 ## 章节追加一条点选同步说明（最小改动）。
 */
export function demoSyncPrdSection(
  prd: string,
  scope: string,
  instruction: string,
  label: string,
): string {
  const body = (prd || "").trim();
  const note = `- 原型点选同步：${instruction}${label ? `（选中「${label}」）` : ""}`;
  if (!body) {
    const title = scope && scope !== "（未命名）" ? scope : "核心流程页";
    return `# PRD（演示同步）\n\n## ${title}\n\n### 关键信息与操作\n${note}\n`;
  }
  if (scope && scope !== "（未命名）") {
    const re = new RegExp(
      `(^##\\s+${escapeRegExp(scope)}\\s*$)([\\s\\S]*?)(?=^##\\s+|$)`,
      "m",
    );
    if (re.test(body)) {
      return body.replace(re, (_all, heading: string, section: string) => {
        if (/原型点选同步/.test(section) && section.includes(instruction)) {
          return `${heading}${section}`;
        }
        const trimmed = section.replace(/\s*$/, "");
        return `${heading}${trimmed}\n\n### 原型点选同步\n${note}\n\n`;
      });
    }
  }
  // 找不到对应章：附在文末
  return `${body.replace(/\s*$/, "")}\n\n## ${scope || "未匹配章节"}\n\n### 原型点选同步\n${note}\n`;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 演示模式局部改原型：只返回选中片段的 prototype-patch（由服务端合并进现有原型）。
 */
export function demoPatchPrototype(
  currentHtml: string,
  message: string,
  currentPrd = "",
): string {
  const parsed = parsePatchPrototypeMessage(message);
  const instruction = parsed?.instruction || "局部调整";
  const visualOnly = isVisualOnlyPatch(instruction);
  const html = (currentHtml || "")
    .replace(/^<artifact[^>]*>/i, "")
    .replace(/<\/artifact>\s*$/i, "")
    .trim();
  if (!html) {
    return `演示模式：尚无原型可修改。请先生成原型。`;
  }

  const note = escapeAttr(instruction.slice(0, 80));
  const snippet = parsed?.outerHTML?.replace(/…$/, "").trim() || "";
  let patchFrag = "";
  let applied = false;

  if (snippet && html.includes(snippet)) {
    patchFrag = snippet.replace(
      /^(<[a-zA-Z][a-zA-Z0-9]*)\b/,
      `$1 data-pm-patched="1" title="演示已标记修改：${note}"`,
    );
    applied = true;
  } else if (snippet) {
    const head = snippet.slice(0, Math.min(120, snippet.length));
    if (html.includes(head)) {
      patchFrag = snippet.replace(
        /^(<[a-zA-Z][a-zA-Z0-9]*)\b/,
        `$1 data-pm-patched="1" title="演示已标记修改：${note}"`,
      );
      applied = Boolean(patchFrag) && patchFrag !== snippet;
      if (!applied && patchFrag) applied = true;
    }
  }

  if (!applied || !patchFrag) {
    return `演示模式未能精确定位选中 HTML，点选外内容未改动。请重新点选后再试。请求：${escapeHtml(instruction)}`;
  }

  let reply = `已按演示模式更新选中区域（「${escapeHtml(parsed?.label || "元素")}」）：${escapeHtml(instruction)}`;

  let prdArtifact = "";
  if (!visualOnly) {
    const nextPrd = demoSyncPrdSection(
      currentPrd,
      parsed?.scope || "",
      instruction,
      parsed?.label || "",
    );
    prdArtifact = `

<artifact type="prd">
${nextPrd}
</artifact>`;
    reply += "。已同步更新 PRD（演示：在对应章节追加说明）。";
  } else {
    reply += "。仅视觉调整，PRD 未改。";
  }

  return `${reply}

<artifact type="prototype-patch">
${patchFrag}
</artifact>${prdArtifact}`;
}

/**
 * 聊天前自动汇总：需求清单 / PRD / 原型完成情况 + 最近改动。
 * 注入提示词，避免 AI 只靠会话记忆、看不到用户已保存的编辑。
 */

import { parseImpactScopeTitles } from "./impactScopes.js";

export type DocSnapshot = {
  content?: string | null;
  updatedAt?: string | null;
  revision?: number | null;
  updatedBy?: string | null;
};

export type ActivitySnap = {
  action: string;
  detail?: string;
  createdAt: string;
  displayName?: string;
  username?: string;
};

type DocKind = "requirements" | "prd" | "prototype";

const DOC_LABEL: Record<DocKind, string> = {
  requirements: "需求分析",
  prd: "PRD",
  prototype: "原型",
};

function normalizeTitle(s: string): string {
  // 保留括号内文字以区分「样机出库单」与「样机出库单（小程序）」；仅去掉括号符号本身
  return String(s || "")
    .replace(/[#*_`\[\]]/g, "")
    .replace(/[（(]/g, "")
    .replace(/[）)]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function isGenericPrdHeading(title: string): boolean {
  const t = String(title || "")
    .replace(/[*_`]/g, "")
    .trim();
  return /^(背景|目标|背景与目标|影响范围|产品解决方案|功能说明|功能需求|数据需求|风险|待决|验收|非功能|附录|概述|目录)/.test(
    t,
  );
}

/** 从 PRD 抽出可作为影响范围对齐的 ## / ### 标题 */
export function parsePrdScopeHeadings(prd: string): string[] {
  const titles: string[] = [];
  const seen = new Set<string>();
  for (const line of String(prd || "").split(/\r?\n/)) {
    const m = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!m) continue;
    const raw = m[2].replace(/[*_`]/g, "").trim();
    if (!raw || isGenericPrdHeading(raw)) continue;
    const key = normalizeTitle(raw);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    titles.push(raw);
  }
  return titles;
}

/** 从原型 HTML 抽出 data-scope */
export function parsePrototypeScopes(html: string): string[] {
  const titles: string[] = [];
  const seen = new Set<string>();
  const re = /data-scope\s*=\s*["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(String(html || "")))) {
    const raw = String(m[1] || "").trim();
    if (!raw) continue;
    const key = normalizeTitle(raw);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    titles.push(raw);
  }
  return titles;
}

function findMatch(haystack: string[], needle: string): boolean {
  const n = normalizeTitle(needle);
  if (!n) return false;
  return haystack.some((h) => {
    const x = normalizeTitle(h);
    return x === n || x.includes(n) || n.includes(x);
  });
}

/** 是否已有实质内容（排除空白与「在此编辑」占位） */
export function isDocSubstantive(kind: DocKind, content: string | null | undefined): boolean {
  const t = String(content || "").trim();
  if (!t) return false;
  if (kind === "prototype") {
    return /<html[\s>]|class=["'][^"']*screen|data-scope=/i.test(t) && t.length > 80;
  }
  if (/（在此编辑/.test(t) && t.length < 160) return false;
  if (kind === "requirements") {
    if (/^#\s*需求清单\s*$/m.test(t) && t.replace(/\s+/g, "").length < 20) return false;
    // 简短但已经列出明确影响范围的需求清单不是占位内容。
    if (parseImpactScopeTitles(t).length > 0) return true;
    return t.length >= 40;
  }
  if (/^#\s*PRD\s*$/m.test(t) && t.replace(/\s+/g, "").length < 30) return false;
  return t.length >= 40;
}

function contentPreview(kind: DocKind, content: string, max = 360): string {
  let t = String(content || "").trim();
  if (!t) return "（空）";
  if (kind === "prototype") {
    t = t
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } else {
    t = t.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  }
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

function formatTime(iso: string | null | undefined): string {
  const s = String(iso || "").trim();
  if (!s) return "未知时间";
  // 已是 ISO；展示时去掉毫秒，便于阅读
  return s.replace(/\.\d{3}Z$/, "Z").replace("T", " ").replace(/Z$/, " UTC");
}

function docStatusLine(kind: DocKind, doc: DocSnapshot | null | undefined): string {
  const label = DOC_LABEL[kind];
  const content = doc?.content || "";
  if (!isDocSubstantive(kind, content)) {
    return `- ${label}：未完成（空白或仍是占位文案）`;
  }
  const rev = doc?.revision != null ? `修订 ${doc.revision}` : "";
  const at = doc?.updatedAt ? `更新于 ${formatTime(doc.updatedAt)}` : "";
  const meta = [rev, at].filter(Boolean).join(" · ");
  return `- ${label}：已有实质内容${meta ? `（${meta}）` : ""}`;
}

/**
 * 生成写入提示词的「项目完成情况摘要」正文（不含外层标题）。
 */
export function buildProjectStatusDigest(input: {
  requirements?: DocSnapshot | null;
  prd?: DocSnapshot | null;
  prototype?: DocSnapshot | null;
  activities?: ActivitySnap[];
  /** 额外影响范围标题（如手建条目），会并入完成度统计 */
  extraScopeTitles?: string[];
}): string {
  const req = input.requirements || null;
  const prd = input.prd || null;
  const proto = input.prototype || null;

  const lines: string[] = [];

  lines.push("【三件套状态】");
  lines.push(docStatusLine("requirements", req));
  lines.push(docStatusLine("prd", prd));
  lines.push(docStatusLine("prototype", proto));

  const scopeTitles = [
    ...parseImpactScopeTitles(req?.content || ""),
    ...(input.extraScopeTitles || []).map((s) => String(s || "").trim()).filter(Boolean),
  ];
  // 去重
  const scopes: string[] = [];
  const seenScope = new Set<string>();
  for (const t of scopeTitles) {
    const k = normalizeTitle(t);
    if (!k || seenScope.has(k)) continue;
    seenScope.add(k);
    scopes.push(t);
  }

  const prdHeads = parsePrdScopeHeadings(prd?.content || "");
  const protoScopes = parsePrototypeScopes(proto?.content || "");

  if (scopes.length) {
    let okBoth = 0;
    let okPrd = 0;
    let okProto = 0;
    lines.push("");
    lines.push(`【影响范围完成度】共 ${scopes.length} 项（以需求清单影响范围为准）`);
    for (const title of scopes.slice(0, 40)) {
      const hasPrd = findMatch(prdHeads, title);
      const hasProto = findMatch(protoScopes, title);
      if (hasPrd) okPrd += 1;
      if (hasProto) okProto += 1;
      if (hasPrd && hasProto) okBoth += 1;
      const prdMark = hasPrd ? "PRD✓" : "PRD缺";
      const protoMark = hasProto ? "原型✓" : "原型缺";
      lines.push(`- ${title}：${prdMark} ${protoMark}`);
    }
    if (scopes.length > 40) {
      lines.push(`- …另有 ${scopes.length - 40} 项未逐条列出`);
    }
    lines.push(
      `汇总：PRD 对齐 ${okPrd}/${scopes.length}；原型对齐 ${okProto}/${scopes.length}；双齐 ${okBoth}/${scopes.length}`,
    );
  } else if (isDocSubstantive("requirements", req?.content)) {
    lines.push("");
    lines.push(
      "【影响范围完成度】需求清单里尚未解析到「影响范围」条目；请以清单全文为准，勿臆造页面清单。",
    );
  } else {
    lines.push("");
    lines.push("【影响范围完成度】尚无可用需求清单，暂无法按页面统计完成度。");
  }

  // 最近改动：按文档更新时间排序
  const touched = (
    [
      ["requirements", req],
      ["prd", prd],
      ["prototype", proto],
    ] as Array<[DocKind, DocSnapshot | null]>
  )
    .filter(([, d]) => d && String(d.content || "").trim())
    .map(([kind, d]) => ({
      kind,
      updatedAt: String(d?.updatedAt || ""),
      revision: d?.revision ?? 0,
      content: String(d?.content || ""),
    }))
    .sort((a, b) => {
      if (a.updatedAt === b.updatedAt) return (b.revision || 0) - (a.revision || 0);
      return a.updatedAt < b.updatedAt ? 1 : -1;
    });

  lines.push("");
  lines.push("【最近改动（以已保存文档为准）】");
  if (!touched.length) {
    lines.push("- 三件套均无内容。用户若只在聊天里说过、尚未生成/保存文档，则库中仍为空。");
  } else {
    const newest = touched[0];
    lines.push(
      `- 最近保存的是「${DOC_LABEL[newest.kind]}」（修订 ${newest.revision || "?"}，${formatTime(newest.updatedAt)}）`,
    );
    lines.push(`- 该文档摘录：${contentPreview(newest.kind, newest.content)}`);
    for (const row of touched.slice(1, 3)) {
      lines.push(
        `- 另有「${DOC_LABEL[row.kind]}」较旧（修订 ${row.revision || "?"}，${formatTime(row.updatedAt)}）`,
      );
    }
  }

  const acts = (input.activities || []).slice(0, 5);
  if (acts.length) {
    lines.push("");
    lines.push("【近期操作记录】");
    for (const a of acts) {
      const who = a.displayName || a.username || "用户";
      const detail = String(a.detail || "").trim();
      lines.push(
        `- ${formatTime(a.createdAt)} · ${who} · ${a.action}${detail ? `：${detail.slice(0, 80)}` : ""}`,
      );
    }
  }

  lines.push("");
  lines.push(
    "【使用要求】以上摘要与下方文档均为已保存最新版；若与会话记忆冲突，以摘要和文档为准。",
    "摘要只供对照，**不得据此擅自改换本轮任务**：",
    "- 用户本轮若是 [next — generate_prd]：必须输出完整 <artifact type=\"prd\">，即使摘要写「PRD 已有/修订 N」也要重写输出；禁止改去画原型。",
    "- 用户本轮若是 [next — generate_prototype]：只能写原型。",
    "- 「PRD缺 / 原型缺」只是状态标记，不是让你跳步换任务。",
  );

  return lines.join("\n");
}

/** 带外层标题，可直接拼进提示词 */
export function formatProjectStatusDigestBlock(digestBody: string): string {
  const body = String(digestBody || "").trim();
  if (!body) return "";
  return `--- 项目完成情况摘要（服务端自动汇总，请先阅读） ---\n${body}`;
}

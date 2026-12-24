/**
 * 按 608base Wiki 官方导航链路做定向检索：
 * ① 定业务域 → ② 00-Home → ③「当前覆盖」入口 → ④ 01-领域地图
 * → ⑤ 90-来源笔记 → ⑥ 按意图：70-查询沉淀 / 05-故障排查 / 04-规则索引
 *
 * 重要：覆盖表里大量「OMS xxx」行仅靠域名会同分。必须用问题关键词
 * （及同义词，如 转单→split_status）给主题/路径打分，否则会先塞进退款/自动发货等噪声。
 */

export type WikiNavIntent = "query" | "fault" | "rule" | "general";

export type WikiNavStep =
  | "domain"
  | "home"
  | "coverage"
  | "domain-map"
  | "source-notes"
  | "query-bank"
  | "fault"
  | "rules"
  | "sources";

export const DOMAIN_ALIASES: Array<{
  id: string;
  keys: string[];
  mapHints: string[];
}> = [
  {
    id: "oms",
    keys: ["oms"],
    mapHints: ["OMS业务域地图", "OMS"],
  },
  {
    id: "scm",
    keys: ["scm", "采购", "法大大", "序列号", "sn", "扫码", "入库", "出库"],
    mapHints: ["SCM", "采购"],
  },
  {
    id: "crm",
    keys: ["crm", "客服", "hermi", "站内信"],
    mapHints: ["CRM客服", "CRM"],
  },
  {
    id: "tms",
    keys: ["tms", "头程", "海运"],
    mapHints: ["TMS"],
  },
  {
    id: "fms",
    keys: ["fms", "经营分析"],
    mapHints: ["FMS"],
  },
  {
    id: "wfm",
    keys: ["wfm", "工单"],
    mapHints: ["WFM", "工单"],
  },
  {
    id: "rms",
    keys: ["rms", "需求管理"],
    mapHints: ["RMS"],
  },
  {
    id: "base",
    keys: ["ruze-base", "基础资料", "字典配置"],
    mapHints: ["BASE", "基础"],
  },
  {
    id: "erp",
    keys: ["erp表", "表结构json"],
    mapHints: ["ERP业务域地图", "ERP"],
  },
  {
    id: "agent",
    keys: ["ai-agent", "shopifyql"],
    mapHints: ["AI-Agent", "Agent"],
  },
];

/** 业务同义词：问题里的说法 → 知识库真实用词 / 关键路径片段 */
export const QUERY_SYNONYMS: Array<{
  keys: string[];
  expand: string[];
  /** 路径或标题含这些片段时强力加分 */
  preferPathHints: string[];
  /** 明显跑题的主题/路径（在命中本同义词组时降权） */
  penalizeHints?: string[];
}> = [
  {
    keys: ["转单", "自动转单", "拆单转", "split_status", "splitorder", "splitoerp"],
    expand: [
      "转单",
      "自动转单",
      "split_status",
      "splitOrder",
      "splitToErpOrder",
      "buildErpOrderAndSave",
      "ERP_ORDER_SPLIT",
      "未转单",
      "无需转单",
      "平台订单",
      "各平台订单状态",
      "平台接入",
      "订单履约",
      "oms_platform_order",
      "oms_erp_order",
    ],
    preferPathHints: [
      "oms各平台订单状态与数据流转",
      "OMS各平台订单状态与流转口径",
      "oms平台接入业务规则",
      "oms订单履约业务规则",
      "oms平台订单处理链路",
      "omsERP订单状态流转详解",
      "omsERP订单模块代码业务与数据流详解",
      "各平台订单状态",
      "平台接入业务规则",
      "订单履约业务规则",
      "split_status",
    ],
    penalizeHints: [
      "退款审批",
      "售后退款",
      "自动发货",
      "智能分仓",
      "仓储盘点",
      "尾程物流",
      "销售计划",
      "客服答疑",
      "third-wms",
    ],
  },
  {
    keys: ["自动发货"],
    expand: ["自动发货", "pushBatch", "发货回传"],
    preferPathHints: ["自动发货"],
    penalizeHints: ["转单", "退款审批"],
  },
  {
    keys: ["分仓", "智能分仓", "优先分仓"],
    expand: ["分仓", "智能分仓", "优先分仓"],
    preferPathHints: ["分仓", "smart-distribute"],
  },
  {
    keys: ["退款审批", "售后退款"],
    expand: ["退款审批", "售后退款", "退件"],
    preferPathHints: ["退款审批", "售后退款", "退件"],
  },
  {
    keys: [
      "sn",
      "序列号",
      "serial_number",
      "scm_serial",
      "sn_code",
      "sn_status",
      "扫码出库",
      "生产入库扫码",
      "bindsn",
    ],
    expand: [
      "SN",
      "序列号",
      "serial_number",
      "scm_serial_number",
      "scm_serial_number_record",
      "scm_sn_lifecycle",
      "scm_sn_order_occupy",
      "sn_code",
      "sn_status",
      "bind_status",
      "PRODUCTION_INBOUND_SCAN",
      "SALE_OUTBOUND_SCAN",
      "PRODUCT_PLAN_SCAN",
      "生产入库",
      "销售出库",
      "扫码",
      "bindSn",
      "submitInbound",
      "wms_warehouse",
    ],
    preferPathHints: [
      "SCM序列号SN",
      "scm采购后续生产入库",
      "scm销售单与销售出库",
      "scm销售与销售出库",
      "scm采购后续生产入库表与SQL",
      "scm采购后续生产入库源码链路",
      "SCM采购后续生产入库SQL",
      "SCM销售出库SQL",
      "crm表与查询口径",
      "serial_number",
      "scm_serial_number",
    ],
    penalizeHints: ["销售计划", "法大大合同", "头程物流"],
  },
];

export function expandQueryTerms(query: string): string[] {
  const terms = new Set<string>();
  const raw = String(query || "").trim();
  if (!raw) return [];

  for (const t of raw.split(/[\s,，、\-_/|]+/).filter((x) => x.length >= 2)) {
    terms.add(t);
  }
  for (const m of raw.matchAll(/[\u4e00-\u9fff]{2,12}/g)) {
    terms.add(m[0]);
  }
  // 3 字符以上英文词
  for (const m of raw.matchAll(/[a-zA-Z][a-zA-Z0-9_]{2,}/g)) {
    terms.add(m[0]);
  }
  // 2–8 位大写缩写（SN、SKU、DO）及中英文交界（SN逻辑、SN相关）
  for (const m of raw.matchAll(/\b([A-Z]{2,8})\b/g)) {
    terms.add(m[1]);
  }
  for (const m of raw.matchAll(
    /(?:^|[^a-zA-Z])([A-Za-z][A-Za-z0-9_]{1,15})(?=[\u4e00-\u9fff]|$|[\s,，、\-_/|])/g,
  )) {
    terms.add(m[1]);
  }

  const lower = raw.toLowerCase();
  for (const syn of QUERY_SYNONYMS) {
    if (syn.keys.some((k) => raw.includes(k) || lower.includes(k.toLowerCase()))) {
      for (const e of syn.expand) terms.add(e);
    }
  }
  return [...terms];
}

export function matchedSynonymGroups(query: string) {
  const lower = query.toLowerCase();
  return QUERY_SYNONYMS.filter((syn) =>
    syn.keys.some((k) => query.includes(k) || lower.includes(k.toLowerCase())),
  );
}

export function detectWikiNavIntent(query: string): WikiNavIntent {
  const q = query.toLowerCase();
  if (
    /sql|查询口径|查表|字段|ddl|表结构|select\b|怎么查|查询沉淀/.test(q) ||
    /\b[a-z]+(_[a-z0-9]+)+\b/.test(q)
  ) {
    return "query";
  }
  if (/排障|故障|报错|超时|异常|告警|sls|线上问题|排查/.test(q)) {
    return "fault";
  }
  if (
    /规则|审批|状态机|口径|业务规则|能不能|是否允许|流程约束|逻辑|链路|流程/.test(
      q,
    )
  ) {
    return "rule";
  }
  return "general";
}

export function detectDomains(query: string): string[] {
  const q = query.toLowerCase();
  const hit: string[] = [];
  for (const d of DOMAIN_ALIASES) {
    if (d.keys.some((k) => q.includes(k.toLowerCase()))) hit.push(d.id);
  }
  // 兜底：常见业务词暗示 OMS（无显式域名时）
  if (
    !hit.length &&
    /转单|平台订单|履约|分仓|自动发货|售后/.test(query)
  ) {
    hit.push("oms");
  }
  // SN / 序列号 → SCM 供应链（Hermes 同款）
  if (
    /序列号|\bsn\b|serial_number|scm_serial|sn_code|sn_status|扫码出库|生产入库扫码|bindsn/i.test(
      query,
    )
  ) {
    if (!hit.includes("scm")) hit.push("scm");
  }
  if (/crm.*sn|会话.*sn|客服.*序列号|session_note.*serial/i.test(query)) {
    if (!hit.includes("crm")) hit.push("crm");
  }
  if (/wfm.*sn|工单.*sn|工单.*序列号/i.test(query)) {
    if (!hit.includes("wfm")) hit.push("wfm");
  }
  return hit;
}

/** 从 00-Home「当前覆盖」表格抽出：主题 + wikilink 路径 + sources 路径 */
export function parseCoverageTable(homeMd: string): Array<{
  topic: string;
  wikiPaths: string[];
  sourcePaths: string[];
}> {
  const normalized = homeMd.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const idx = normalized.indexOf("## 当前覆盖");
  if (idx < 0) return [];
  const section = normalized.slice(idx, idx + 80000);
  const rows: Array<{ topic: string; wikiPaths: string[]; sourcePaths: string[] }> =
    [];

  for (const line of section.split("\n")) {
    if (!line.startsWith("|")) continue;
    if (/^\|\s*-+/.test(line)) continue;
    if (/主题/.test(line) && /入口/.test(line)) continue;
    const masked = line.replace(/\[\[[^\]]+\]\]/g, (m) =>
      m.replace(/\|/g, "\u0001"),
    );
    const cells = masked
      .split("|")
      .map((c) => c.trim().replace(/\u0001/g, "|"))
      .filter(Boolean);
    if (cells.length < 2) continue;
    const topic = cells[0];
    const entry = cells[1] || "";
    const source = cells.slice(2).join(" ") || "";
    const wikiPaths: string[] = [];
    for (const m of line.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)) {
      const p = m[1].trim();
      if (p && !wikiPaths.includes(p)) wikiPaths.push(p);
    }
    const sourcePaths: string[] = [];
    for (const m of `${source} ${line}`.matchAll(/`([^`]+)`/g)) {
      const p = m[1].trim();
      if (p && !sourcePaths.includes(p)) sourcePaths.push(p);
    }
    if (topic && (wikiPaths.length || sourcePaths.length)) {
      rows.push({ topic, wikiPaths, sourcePaths });
    }
  }
  return rows;
}

export function scoreCoverageRow(
  row: { topic: string; wikiPaths: string[]; sourcePaths: string[] },
  query: string,
  domains: string[],
  expandedTerms?: string[],
): number {
  const blob = `${row.topic} ${row.wikiPaths.join(" ")} ${row.sourcePaths.join(" ")}`;
  const blobLower = blob.toLowerCase();
  let score = 0;

  for (const d of domains) {
    if (blobLower.includes(d)) score += 2;
  }

  const terms = expandedTerms || expandQueryTerms(query);
  for (const term of terms) {
    const t = term.toLowerCase();
    if (isWeakTerm(t)) continue;
    if (row.topic.toLowerCase().includes(t)) score += 14;
    if (blobLower.includes(t)) score += 5;
    for (const p of [...row.wikiPaths, ...row.sourcePaths]) {
      if (p.toLowerCase().includes(t)) score += 10;
    }
  }

  for (const syn of matchedSynonymGroups(query)) {
    for (const hint of syn.preferPathHints) {
      if (blob.includes(hint) || blobLower.includes(hint.toLowerCase())) {
        score += 25;
      }
    }
    for (const bad of syn.penalizeHints || []) {
      if (blob.includes(bad) && !syn.preferPathHints.some((h) => blob.includes(h))) {
        score -= 12;
      }
    }
  }

  return score;
}

const DOMAIN_STOPWORDS = new Set([
  "oms",
  "scm",
  "crm",
  "tms",
  "fms",
  "wfm",
  "rms",
  "erp",
  "base",
  "agent",
  "ai-agent",
]);

/** 2 字母业务缩写（SN 等）不算弱词 */
const IMPORTANT_SHORT_TERMS = new Set(["sn"]);

function isWeakTerm(term: string): boolean {
  const t = term.toLowerCase();
  if (IMPORTANT_SHORT_TERMS.has(t)) return false;
  if (t.length < 2) return true;
  if (DOMAIN_STOPWORDS.has(t)) return true;
  return false;
}

/** 文档标题/路径与问题的相关度（用于最终排序） */
export function scoreDocAgainstQuery(
  title: string,
  sourcePath: string,
  query: string,
  contentSample = "",
): number {
  const terms = expandQueryTerms(query);
  const blob = `${title} ${sourcePath} ${contentSample.slice(0, 2000)}`;
  const blobLower = blob.toLowerCase();
  let score = 0;
  for (const term of terms) {
    const t = term.toLowerCase();
    if (isWeakTerm(t)) continue;
    if (title.toLowerCase().includes(t)) score += 12;
    if (sourcePath.toLowerCase().includes(t)) score += 10;
    if (blobLower.includes(t)) score += 3;
  }
  for (const syn of matchedSynonymGroups(query)) {
    for (const hint of syn.preferPathHints) {
      if (blob.includes(hint)) score += 30;
    }
    for (const bad of syn.penalizeHints || []) {
      if (title.includes(bad) || sourcePath.includes(bad)) score -= 15;
    }
  }
  return score;
}

export function preferPathHintsForQuery(query: string): string[] {
  const out: string[] = [];
  for (const syn of matchedSynonymGroups(query)) {
    out.push(...syn.preferPathHints);
  }
  return [...new Set(out)];
}

export function wikiPathNavPriority(
  path: string,
  intent: WikiNavIntent,
): number {
  const p = path.replace(/\\/g, "/").toLowerCase();
  if (p.includes("00-home")) return 0;
  if (p.includes("01-领域地图") || p.includes("01-")) return 10;
  if (p.includes("90-来源笔记") || p.includes("90-")) return 20;
  if (intent === "query" && (p.includes("70-查询沉淀") || p.includes("70-"))) {
    return 15;
  }
  if (intent === "fault" && (p.includes("05-故障排查") || p.includes("05-"))) {
    return 15;
  }
  if (intent === "rule" && (p.includes("04-规则索引") || p.includes("04-"))) {
    return 15;
  }
  if (p.includes("70-查询沉淀") || p.includes("70-")) return 40;
  if (p.includes("05-故障排查") || p.includes("05-")) return 41;
  if (p.includes("04-规则索引") || p.includes("04-")) return 42;
  if (p.includes("03-实体") || p.includes("03-")) return 30;
  if (p.includes("80-综合分析") || p.includes("80-")) return 35;
  if (p.includes("sources/")) return 18; // sources 事实层优先于杂项 wiki
  return 60;
}

export function classifyWikiNavStep(path: string): WikiNavStep {
  const p = path.replace(/\\/g, "/").toLowerCase();
  if (p.includes("00-home")) return "home";
  if (p.includes("01-领域地图") || (/01-/.test(p) && p.includes("地图"))) {
    return "domain-map";
  }
  if (p.includes("90-来源笔记")) return "source-notes";
  if (p.includes("70-查询沉淀")) return "query-bank";
  if (p.includes("05-故障排查")) return "fault";
  if (p.includes("04-规则索引")) return "rules";
  if (p.startsWith("sources/") || p.includes("/sources/")) return "sources";
  return "coverage";
}

/**
 * 从 Home + 覆盖表 + 意图，产出有序的检索 hint 列表。
 */
export function buildWikiNavHints(opts: {
  homeMd: string;
  query: string;
}): {
  domains: string[];
  intent: WikiNavIntent;
  hints: string[];
  steps: WikiNavStep[];
  matchedTopics: string[];
  expandedTerms: string[];
} {
  const intent = detectWikiNavIntent(opts.query);
  const domains = detectDomains(opts.query);
  const expandedTerms = expandQueryTerms(opts.query);
  const rows = parseCoverageTable(opts.homeMd);

  const scored = rows
    .map((r) => ({
      r,
      score: scoreCoverageRow(r, opts.query, domains, expandedTerms),
    }))
    .filter((x) => x.score >= 8)
    .sort((a, b) => b.score - a.score);

  const picked =
    scored.length > 0
      ? scored.slice(0, 6).map((x) => x.r)
      : rows
          .filter((r) =>
            domains.some((d) =>
              `${r.topic} ${r.wikiPaths.join(" ")}`.toLowerCase().includes(d),
            ),
          )
          .slice(0, 3);

  const hintSet = new Map<string, number>();
  const add = (raw: string, bonus = 0) => {
    const h = raw.trim();
    if (!h || h.includes("*")) return;
    const pri = wikiPathNavPriority(h, intent) + bonus;
    const prev = hintSet.get(h);
    if (prev == null || pri < prev) hintSet.set(h, pri);
  };

  add("llm-wiki/wiki/00-Home", -5);
  add("00-Home", -5);

  // 同义词偏好路径：直接置顶（对齐 Hermes 定向检索）
  for (const hint of preferPathHintsForQuery(opts.query)) {
    add(hint, -25);
  }

  for (const row of picked) {
    for (const w of row.wikiPaths) {
      // 覆盖表一行常挂十几条双链：只保留与问题相关的
      const rel = scoreDocAgainstQuery(w, w, opts.query);
      if (rel >= 10) add(w, Math.max(-5, 15 - Math.min(rel, 40)));
    }
    for (const s of row.sourcePaths) {
      const rel = scoreDocAgainstQuery(s, s, opts.query);
      if (rel >= 10) add(s, -15);
    }
  }

  for (const d of domains) {
    const alias = DOMAIN_ALIASES.find((x) => x.id === d);
    for (const hint of alias?.mapHints || [d]) {
      add(`llm-wiki/wiki/01-领域地图/${hint}`, 5);
    }
  }

  if (intent === "query") {
    add("llm-wiki/wiki/70-查询沉淀", -2);
  } else if (intent === "fault") {
    add("llm-wiki/wiki/05-故障排查", -2);
  } else if (intent === "rule") {
    add("llm-wiki/wiki/04-规则索引", -2);
  }

  // 扩展词本身也作为路径/标题检索 hint
  for (const t of expandedTerms.slice(0, 12)) {
    if (t.length >= 2) add(t, 30);
  }

  const sorted = [...hintSet.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([h]) => h);

  const steps = new Set<WikiNavStep>(["domain", "home"]);
  if (picked.length) steps.add("coverage");
  for (const h of sorted) steps.add(classifyWikiNavStep(h));

  return {
    domains,
    intent,
    hints: sorted.slice(0, 50),
    steps: [...steps],
    matchedTopics: picked.map((p) => p.topic).slice(0, 8),
    expandedTerms,
  };
}

export function intentLabel(intent: WikiNavIntent): string {
  if (intent === "query") return "SQL/查询";
  if (intent === "fault") return "排障";
  if (intent === "rule") return "规则/逻辑";
  return "综合";
}

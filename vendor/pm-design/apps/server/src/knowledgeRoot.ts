import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { getDb, nowIso } from "./db.js";
import { getActiveTeamId, getProjectTeamId } from "./teams.js";
import { ensureTeamKnowledgeAnchor } from "./knowledge.js";

const execFileAsync = promisify(execFile);

function ensureKnowledgeRootsTable() {
  getDb().exec(`
    CREATE TABLE IF NOT EXISTS knowledge_roots (
      project_id TEXT NOT NULL DEFAULT '',
      user_id TEXT NOT NULL,
      root_path TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      team_id TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (project_id, user_id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);
  try {
    const cols = getDb()
      .prepare(`PRAGMA table_info(knowledge_roots)`)
      .all() as Array<{ name: string }>;
    if (!cols.some((c) => c.name === "team_id")) {
      getDb().exec(
        `ALTER TABLE knowledge_roots ADD COLUMN team_id TEXT NOT NULL DEFAULT ''`,
      );
    }
  } catch {
    /* ignore */
  }
}

function resolveRootTeamId(projectId: string | undefined, userId: string): string {
  const pid = String(projectId || "").trim();
  if (pid) {
    const tid = getProjectTeamId(pid);
    if (tid) return tid;
  }
  return getActiveTeamId(userId);
}

/** 写入 knowledge_roots 时必须用真实 projects.id（旧表可能仍有 project_id 外键） */
function resolveRootProjectId(
  projectId: string | undefined,
  userId: string,
  teamId: string,
): string {
  const pid = String(projectId || "").trim();
  if (pid && !pid.startsWith("team:")) return pid;
  return ensureTeamKnowledgeAnchor(teamId, userId);
}

/** ~/Desktop/foo → 绝对路径 */
export function normalizeKnowledgeRootPath(input: string): string {
  let p = String(input || "").trim();
  if (!p) return "";
  if (p.startsWith("~/")) {
    p = path.join(os.homedir(), p.slice(2));
  } else if (p === "~") {
    p = os.homedir();
  }
  return path.resolve(p);
}

function assertFolder(absPath: string): string {
  const resolved = normalizeKnowledgeRootPath(absPath);
  if (!resolved) throw new Error("请填写文件夹路径");
  if (!fs.existsSync(resolved)) {
    throw new Error("路径不存在，请检查是否拼写正确");
  }
  if (!fs.statSync(resolved).isDirectory()) {
    throw new Error("不是文件夹");
  }
  return resolved;
}

export function getStoredKnowledgeRootRaw(
  projectId: string,
  userId: string,
): string | null {
  ensureKnowledgeRootsTable();
  const teamId = resolveRootTeamId(projectId, userId);
  // 优先按团队 + 用户
  const byTeam = getDb()
    .prepare(
      `SELECT root_path as rootPath FROM knowledge_roots
       WHERE team_id = ? AND user_id = ?
       ORDER BY updated_at DESC LIMIT 1`,
    )
    .get(teamId, userId) as { rootPath?: string } | undefined;
  if (byTeam?.rootPath?.trim()) return byTeam.rootPath.trim();

  // 兼容旧：按项目 + 用户
  if (projectId) {
    const row = getDb()
      .prepare(
        `SELECT root_path as rootPath FROM knowledge_roots
         WHERE project_id = ? AND user_id = ?`,
      )
      .get(projectId, userId) as { rootPath?: string } | undefined;
    return row?.rootPath?.trim() || null;
  }
  return null;
}

/** 返回可用路径；不存在或不是文件夹时返回 null */
export function getKnowledgeRootPath(
  projectId: string,
  userId: string,
): string | null {
  const p = getStoredKnowledgeRootRaw(projectId, userId);
  if (!p) return null;
  try {
    return assertFolder(p);
  } catch {
    return null;
  }
}

/** 已保存路径现在是否仍可访问 */
export function isKnowledgeRootAvailable(rootPath: string | null | undefined): boolean {
  const p = String(rootPath || "").trim();
  if (!p) return false;
  try {
    assertFolder(p);
    return true;
  } catch {
    return false;
  }
}

export function setKnowledgeRootPath(
  projectId: string,
  userId: string,
  inputPath: string,
): { rootPath: string } {
  ensureKnowledgeRootsTable();
  const rootPath = assertFolder(inputPath);
  const teamId = resolveRootTeamId(projectId, userId);
  const pid = resolveRootProjectId(projectId, userId, teamId);

  getDb()
    .prepare(
      `INSERT INTO knowledge_roots (project_id, user_id, root_path, updated_at, team_id)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(project_id, user_id) DO UPDATE SET
         root_path = excluded.root_path,
         updated_at = excluded.updated_at,
         team_id = excluded.team_id`,
    )
    .run(pid, userId, rootPath, nowIso(), teamId);

  return { rootPath };
}

export function clearKnowledgeRootPath(projectId: string, userId: string): void {
  ensureKnowledgeRootsTable();
  const teamId = resolveRootTeamId(projectId, userId);
  getDb()
    .prepare(
      `DELETE FROM knowledge_roots WHERE team_id = ? AND user_id = ?`,
    )
    .run(teamId, userId);
  if (projectId) {
    getDb()
      .prepare(
        `DELETE FROM knowledge_roots WHERE project_id = ? AND user_id = ?`,
      )
      .run(projectId, userId);
  }
}

/** 团队级：读写当前用户在该团队的本地知识根路径 */
export function getStoredTeamKnowledgeRootRaw(
  teamId: string,
  userId: string,
): string | null {
  ensureKnowledgeRootsTable();
  const row = getDb()
    .prepare(
      `SELECT root_path as rootPath FROM knowledge_roots
       WHERE team_id = ? AND user_id = ?
       ORDER BY updated_at DESC LIMIT 1`,
    )
    .get(teamId, userId) as { rootPath?: string } | undefined;
  return row?.rootPath?.trim() || null;
}

export function setTeamKnowledgeRootPath(
  teamId: string,
  userId: string,
  inputPath: string,
): { rootPath: string } {
  ensureKnowledgeRootsTable();
  const rootPath = assertFolder(inputPath);
  const pid = ensureTeamKnowledgeAnchor(teamId, userId);
  getDb()
    .prepare(
      `INSERT INTO knowledge_roots (project_id, user_id, root_path, updated_at, team_id)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(project_id, user_id) DO UPDATE SET
         root_path = excluded.root_path,
         updated_at = excluded.updated_at,
         team_id = excluded.team_id`,
    )
    .run(pid, userId, rootPath, nowIso(), teamId);
  return { rootPath };
}

export function clearTeamKnowledgeRootPath(teamId: string, userId: string): void {
  ensureKnowledgeRootsTable();
  getDb()
    .prepare(`DELETE FROM knowledge_roots WHERE team_id = ? AND user_id = ?`)
    .run(teamId, userId);
}

/** macOS 原生选文件夹；其它系统返回 null（请手填路径） */
export async function pickKnowledgeFolderNative(): Promise<string | null> {
  if (process.platform !== "darwin") return null;
  try {
    const { stdout } = await execFileAsync("osascript", [
      "-e",
      'POSIX path of (choose folder with prompt "选择知识库文件夹")',
    ]);
    const picked = stdout.trim().replace(/\/$/, "");
    return picked || null;
  } catch {
    return null;
  }
}

const SKIP_DIR = /(^|\/)(\.git|target|node_modules)(\/|$)/i;

/** 过泛中文词：单独命中时噪音大，不当作检索词 */
const FOLDER_SEARCH_STOP = new Set([
  "管理",
  "功能",
  "系统",
  "模块",
  "一个",
  "一份",
  "帮我",
  "帮忙",
  "生成",
  "设计",
  "创建",
  "实现",
  "开发",
  "需要",
  "希望",
  "想要",
  "麻烦",
  "进行",
  "相关",
  "数据",
  "信息",
  "业务",
  "规则",
  "文档",
  "说明",
  "页面",
  "流程",
  "需求",
]);

/**
 * 已知业务词（加分用，不是唯一来源）。
 * 真正关键词主要靠下面的「后缀模式 / 去套话」，避免词表外需求抽不到。
 */
const BUSINESS_THEME_KEYS = [
  "发运计划",
  "销售订单",
  "发货通知",
  "头程出运",
  "出运到入库",
  "采购计划",
  "在途跟踪",
  "发运",
  "出运",
  "头程",
  "海运",
  "调拨",
  "出库",
  "入库",
  "库存",
  "物流",
  "承运",
  "装车",
  "在途",
  "签收",
  "看板",
  "计划员",
  "仓管",
  "审核",
  "成本",
  "毛利",
  "分摊",
  "对账",
  "结算",
];

/**
 * 去掉口语套话，露出产品名。
 * 例：帮生成订舱订柜页面 → 订舱订柜；帮我生成一个订单管理 → 订单管理
 */
export function stripBriefFiller(text: string): string {
  return String(text || "")
    .replace(/\s+/g, "")
    .replace(
      /^(我|我们)?(想|要|需要|希望)?(帮我|帮忙|帮|请|麻烦)?(生成|做|写|设计|创建|实现|开发)?(一个|一份|个|下|套)?/,
      "",
    )
    .replace(/(的)?(功能|模块|系统|需求|页面|流程)?$/g, "")
    .replace(/的$/g, "")
    .trim();
}

/** 主题后缀：从该字往前取 2～6 字，组成「发运计划」「成本管理」 */
const THEME_SUFFIXES = [
  "管理系统",
  "管理",
  "计划",
  "订单",
  "出库",
  "入库",
  "调拨",
  "看板",
  "跟踪",
  "审核",
  "库存",
  "物流",
  "分摊",
  "成本",
  "毛利",
  "对账",
  "结算",
  "配置",
  "规则",
  "流程",
  "列表",
  "详情",
  "通知",
  "单据",
  "核算",
  "比对",
  "同步",
  "审批",
  "授信",
];

/** 前缀像套话则丢掉（避免「我需要做一个发运计划」） */
function looksLikeFillerTheme(term: string): boolean {
  return /^(我|我们|要|想|需|需要|希望|帮|请|麻烦|生|做|写|设|创|实|开|一个|一份|支持|包含|进行|相关|还有|以及|然后)/.test(
    term,
  );
}

/**
 * 开放式抽主题：从后缀往前截，不靠整句左贪婪。
 * 「我需要做一个发运计划管理」→ 发运计划 / 发运计划管理 / 计划管理
 */
function extractPatternThemes(text: string): string[] {
  const src = String(text || "");
  const out: string[] = [];
  for (const suf of THEME_SUFFIXES) {
    let from = 0;
    while (from < src.length) {
      const i = src.indexOf(suf, from);
      if (i < 0) break;
      // 「创建计划」「包含审核」——后缀紧前是动词则跳过，避免假主题
      if (i > 0 && /[创做写含支从与和的及把将]/.test(src[i - 1]!)) {
        from = i + suf.length;
        continue;
      }
      // 中文前缀 2/4/6 字 + 后缀（从近到远，优先短主题）
      for (const n of [2, 4, 6]) {
        const start = i - n;
        if (start < 0) continue;
        const prefix = src.slice(start, i);
        if (!/^[\u4e00-\u9fff]+$/.test(prefix)) continue;
        if (looksLikeFillerTheme(prefix)) continue;
        const term = prefix + suf;
        if (
          term.length >= 2 &&
          term.length <= 12 &&
          !FOLDER_SEARCH_STOP.has(term) &&
          !looksLikeFillerTheme(term)
        ) {
          out.push(term);
        }
      }
      // 后缀本身若是具体业务词也可留（计划太泛则跳过）
      if (suf.length >= 2 && !FOLDER_SEARCH_STOP.has(suf) && suf !== "计划") {
        out.push(suf);
      }
      from = i + suf.length;
    }
  }
  return out;
}

/** 从长描述里抽出检索主题：去套话核心 → 后缀模式 → 词表加分 → 模块名 */
function extractBusinessThemes(text: string): string[] {
  const raw = String(text || "").trim();
  if (!raw) return [];

  const out: string[] = [];
  const firstClause = raw.split(/[,，、；;。！？!?\n]/)[0] || raw;
  const core = stripBriefFiller(firstClause);

  // 1) 首句去套话后的核心名（最像产品名）
  if (core.length >= 2 && core.length <= 16 && !looksLikeFillerTheme(core)) {
    out.push(core);
  }

  // 2) 开放后缀模式（在原文 + 核心名上抽，词表外也能中）
  out.push(...extractPatternThemes(core));
  out.push(...extractPatternThemes(raw));

  // 3) 已知业务词加分
  for (const key of BUSINESS_THEME_KEYS) {
    if (raw.includes(key)) out.push(key);
  }

  // 4) 英文模块名
  for (const m of raw.match(/\b(?:TMS|OMS|SCM|WMS|ERP|CRM|FMS)\b/gi) || []) {
    out.push(m.toUpperCase());
  }

  return [...new Set(out.filter((t) => t.length >= 2 && !FOLDER_SEARCH_STOP.has(t)))];
}

/**
 * 从需求描述直接抽检索词（关键词匹配，不是语义模型）。
 * 主路径：对中文原文做 2～4 字滑窗 → 在知识库正文里找包含这些词的文档。
 * 辅路径：业务主题词 / 英文模块名加分排序。不依赖「先正则剥套话再搜」。
 */
function expandFolderSearchTerms(query: string): string[] {
  const raw = String(query || "").trim();
  // Question filler must not outrank the actual business subject.
  const subject = raw.replace(/(?:的)?(?:核心)?(?:业务)?(?:逻辑|规则|流程)(?:是)?(?:什么|怎样|怎么样)[？?。]*$/, "").trim();
  const q = subject.length >= 2 ? subject : raw;
  if (!q) return [];

  const compactZh = (q.match(/[\u4e00-\u9fff]+/g) || []).join("");
  const themes = extractBusinessThemes(q);
  const ordered: string[] = [];

  for (const th of themes.slice(0, 8)) {
    ordered.push(th);
    if (
      th.length >= 4 &&
      th.length <= 8 &&
      !/^[A-Z]{2,6}$/.test(th) &&
      !looksLikeFillerTheme(th)
    ) {
      ordered.push(th.slice(0, 2));
      ordered.push(th.slice(0, 4));
    }
  }

  // 直接从用户原句滑窗抽词：帮生成订舱订柜页面 → …订舱、订柜…
  const scan = compactZh.slice(0, 48);
  if (scan.length >= 2) {
    if (scan.length <= 12 && !looksLikeFillerTheme(scan)) ordered.push(scan);
    for (let n = 2; n <= Math.min(4, scan.length); n++) {
      for (let i = 0; i + n <= scan.length; i++) {
        const g = scan.slice(i, i + n);
        if (FOLDER_SEARCH_STOP.has(g) || looksLikeFillerTheme(g)) continue;
        ordered.push(g);
      }
    }
  }

  for (const t of q.split(/[\s,，、；;。！？!?\-_/|]+/)) {
    const w = t.trim();
    if (
      w.length >= 2 &&
      w.length <= 16 &&
      !FOLDER_SEARCH_STOP.has(w) &&
      !looksLikeFillerTheme(w)
    ) {
      ordered.push(w);
    }
  }

  return [
    ...new Set(
      ordered.filter((t) => t.length >= 2 && !FOLDER_SEARCH_STOP.has(t)),
    ),
  ].slice(0, 20);
}

/** 导出供排查：某段需求描述会抽出哪些检索词 */
export function getKnowledgeFolderSearchTerms(query: string): string[] {
  return expandFolderSearchTerms(query);
}

/** 去掉 Markdown YAML frontmatter，避免摘要从 title/链路元数据开始 */
export function stripYamlFrontmatter(text: string): string {
  const raw = String(text || "");
  if (!raw.startsWith("---")) return raw;
  const end = raw.indexOf("\n---", 3);
  if (end < 0) return raw;
  return raw.slice(end + 4).replace(/^\s+/, "");
}

/**
 * 按「内容本身」评估对需求分析的参考价值（与用户文件夹目录无关）。
 * 只看标题/正文信号：业务规则、状态、流程加分；纯源码扫描/表结构降权。
 */
export function knowledgeContentPreference(opts: {
  title?: string;
  body?: string;
  relativePath?: string;
}): number {
  const title = String(opts.title || "");
  const body = stripYamlFrontmatter(String(opts.body || "")).slice(0, 4000);
  const name = String(opts.relativePath || "").split("/").pop() || "";
  const head = `${title}\n${name}\n${body.slice(0, 800)}`;
  let s = 0;

  // 业务向正文
  if (/业务规则|状态流转|履约|审批|角色|流程|口径|规则索引/.test(head)) s += 36;
  if (/状态|审核|下单|出库|入库|订单|计划/.test(body)) s += 10;
  // 可读说明文（中文密度）
  const zh = (body.match(/[\u4e00-\u9fff]/g) || []).length;
  if (zh > 200) s += 8;
  if (zh > 800) s += 6;

  // 源码扫描 / 纯结构类：对「结合需求做分析」价值低
  if (/源码结构|页面链路|code-scan|扫描范围|source_revision/.test(head)) s -= 50;
  if (/^[\s\[{"]*(?:name|type|meaning)"/m.test(body) && body.includes('"nullable"'))
    s -= 28; // DDL JSON 字段表
  if (/SKILL\.md|codex-skills|references\/projects\//i.test(name + title)) s -= 20;

  return s;
}

/** 正文对需求分析参考价值过低（仍按内容判断，不看目录） */
export function isLowValueKnowledgeForRequirements(opts: {
  title?: string;
  body?: string;
  relativePath?: string;
}): boolean {
  return knowledgeContentPreference(opts) <= -20;
}

/** 从正文抽与检索词相关的较长片段（已去 frontmatter） */
export function makeKnowledgeBodyExcerpt(
  text: string,
  query: string,
  maxLen = 2200,
): string {
  const body = stripYamlFrontmatter(text);
  if (!body.trim()) return "";
  const terms = expandFolderSearchTerms(query);
  const lower = body.toLowerCase();
  let idx = -1;
  for (const t of terms) {
    const i = lower.indexOf(t.toLowerCase());
    if (i >= 0 && (idx < 0 || i < idx)) idx = i;
  }
  // 没命中词时从正文标题后开始，避免再掉进元数据
  if (idx < 0) {
    const h = body.search(/^#\s+/m);
    const start = h >= 0 ? h : 0;
    return body.slice(start, start + maxLen).trim();
  }
  const start = Math.max(0, idx - 120);
  return body.slice(start, start + maxLen).trim();
}

/** 读取知识库文件夹中某相对路径的正文摘录（供自动引用写入 pm-kb-cite） */
export function readKnowledgeFolderBody(
  rootPath: string,
  relativePath: string,
  query: string,
  maxLen = 2500,
): string {
  let root: string;
  try {
    root = assertFolder(rootPath);
  } catch {
    return "";
  }
  const rel = String(relativePath || "").replace(/\\/g, "/");
  if (!rel || rel.includes("..")) return "";
  const full = path.join(root, rel);
  const resolved = path.resolve(full);
  if (!resolved.startsWith(path.resolve(root) + path.sep) && resolved !== path.resolve(root)) {
    return "";
  }
  try {
    const stat = fs.statSync(resolved);
    if (!stat.isFile() || stat.size > 400_000) return "";
    const text = fs.readFileSync(resolved, "utf8");
    return makeKnowledgeBodyExcerpt(text, query, maxLen);
  } catch {
    return "";
  }
}

/** 无 Hermes 时：在文件夹内做简单关键词扫描（兜底） */
export async function searchKnowledgeFolderRoot(
  rootPath: string,
  query: string,
  limit = 6,
  excerptLength = 900,
  signal?: AbortSignal,
): Promise<Array<{ title: string; relativePath: string; excerpt: string }>> {
  if (signal?.aborted) return [];
  let root: string;
  try {
    root = normalizeKnowledgeRootPath(rootPath);
    if (!(await fs.promises.stat(root)).isDirectory()) return [];
  } catch {
    return [];
  }

  const terms = expandFolderSearchTerms(query);
  if (!terms.length) return [];

  type Hit = { title: string; relativePath: string; score: number; excerpt: string };
  const hits: Hit[] = [];
  const maxHits = Math.max(0, Math.min(100, Math.floor(limit) || 0));
  if (!maxHits) return [];

  const walk = async (dir: string): Promise<void> => {
    if (signal?.aborted) return;
    let entries: fs.Dirent[];
    try {
      entries = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (signal?.aborted) return;
      if (ent.isSymbolicLink()) continue;
      const full = path.join(dir, ent.name);
      const rel = path.relative(root, full).replace(/\\/g, "/");
      if (SKIP_DIR.test(rel)) continue;
      if (ent.isDirectory()) {
        await walk(full);
        continue;
      }
      if (!/\.(md|markdown|txt|sql|json)$/i.test(ent.name)) continue;
      if (ent.name.length > 200) continue;
      let text = "";
      try {
        const stat = await fs.promises.stat(full);
        if (stat.size > 400_000) continue;
        text = await fs.promises.readFile(full, {encoding: "utf8", signal});
      } catch {
        continue;
      }
      const body = stripYamlFrontmatter(text);
      const lower = body.toLowerCase();
      const title = ent.name.replace(/\.(md|markdown|txt|sql|json)$/i, "");
      const titleLower = title.toLowerCase();
      // 各词贡献分开算，只取最高的几项；按标题+正文相关度，不按文件夹路径
      const contribs: number[] = [];
      for (let ti = 0; ti < terms.length; ti++) {
        const t = terms[ti]!;
        const tl = t.toLowerCase();
        const w = Math.min(Math.max(t.length, 2), 4);
        const isTheme = BUSINESS_THEME_KEYS.includes(t) || /^[A-Z]{2,6}$/.test(t);
        const rankBoost = isTheme ? 1.6 : ti < 4 ? 1.2 : 0.8;
        let c = 0;
        if (titleLower.includes(tl)) c += w * 4 * rankBoost;
        if (lower.includes(tl)) c += w * 2 * rankBoost;
        if (c > 0) contribs.push(c);
      }
      contribs.sort((a, b) => b - a);
      let score = contribs.slice(0, 3).reduce((s, n) => s + n, 0);
      score += knowledgeContentPreference({ title, body, relativePath: rel });
      if (contribs.length < 1 || score < 4) continue;
      const excerpt = makeKnowledgeBodyExcerpt(text, query, Math.min(6000, Math.max(900, excerptLength)));
      hits.push({
        title,
        relativePath: rel,
        score,
        excerpt,
      });
      // Keep only the best evidence, rather than retaining excerpts for every match.
      hits.sort((a, b) => b.score - a.score);
      if (hits.length > maxHits) hits.length = maxHits;
    }
  };

  await walk(root);
  if (signal?.aborted) return [];
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, maxHits).map(({ title, relativePath, excerpt }) => ({
    title,
    relativePath,
    excerpt,
  }));
}

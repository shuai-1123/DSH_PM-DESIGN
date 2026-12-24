/**
 * 将知识库来源文件夹解析为草稿（不写库）。
 * 支持两类：
 * 1) 608base / ai-knowledge 的 sources/**（按路径分类）
 * 2) Java 开发仓库（接口 / 表结构 / docs）
 */

import {
  classifyPathToKind,
  knowledgeKindLabel,
  type KnowledgeKind,
} from "./knowledgeKinds.js";

export type DevDocKind = KnowledgeKind;

export type ParsedDevFile = {
  relativePath: string;
  content: string;
};

export type DevKnowledgeDraft = {
  title: string;
  /** 相对路径，用于展示与去重 */
  relativePath: string;
  kind: DevDocKind;
  /** 功能模块 / 系统名（如 oms、中文 docs 目录名） */
  moduleName: string;
  featureKey: string;
  content: string;
};

const SKIP_DIR_RE =
  /(^|\/)(\.git|target|\.idea|node_modules|agent-code-gen|agent-starter|workflows|llm-wiki\/outputs)(\/|$)/i;

const SOURCE_TEXT_RE = /\.(md|markdown|txt|text|sql|yml|yaml|json)$/i;

function normalizePath(p: string): string {
  return p.replace(/\\/g, "/").replace(/^\.\//, "");
}

/** 去掉路径里的 ruze(1)、dao(1) 等噪声 */
function cleanPathNoise(p: string): string {
  return p.replace(/\(\d+\)/g, "");
}

function basename(p: string): string {
  const parts = normalizePath(p).split("/");
  return parts[parts.length - 1] || p;
}

function parentDirName(p: string): string {
  const parts = normalizePath(p).split("/").filter(Boolean);
  if (parts.length < 2) return "";
  return parts[parts.length - 2];
}

function stripExt(name: string): string {
  return name.replace(/\.[^.]+$/, "");
}

/** 从文件名推 featureKey：StoreFeedbackController → StoreFeedback */
function featureFromFile(name: string): string {
  return stripExt(basename(name)).replace(
    /(Controller|FeignController|FeignClient|ServiceImpl|Service|Repository|Mapper|DO|Req|Resp|DTO)$/i,
    "",
  );
}

function domainFromPath(rel: string): string {
  const p = cleanPathNoise(normalizePath(rel));
  const markers = [
    "/controller/controller/",
    "/model/entity/",
    "/mapper/",
    "/service/",
    "/repository/",
    "/model/dto/",
    "/model/req/",
    "/model/resp/",
  ];
  for (const m of markers) {
    const i = p.toLowerCase().indexOf(m);
    if (i >= 0) {
      const rest = p.slice(i + m.length);
      const seg = rest.split("/")[0];
      if (seg && !seg.includes(".")) return seg;
    }
  }
  const m2 = p.match(/\/resources\/mapper\/([^/]+)\//i);
  if (m2) return m2[1];
  return "";
}

function moduleLabel(rel: string, featureKey: string): string {
  const domain = domainFromPath(rel);
  if (domain && featureKey) return `${domain}/${featureKey}`;
  if (featureKey) return featureKey;
  if (domain) return domain;
  return parentDirName(rel) || "未分类";
}

function isDocsPath(rel: string): boolean {
  return /(^|\/)docs(\/|$)/i.test(normalizePath(rel));
}

/** 从 608base sources / wiki 路径取系统/业务子目录 */
function systemFromSourcesPath(rel: string): string {
  const parts = cleanPathNoise(normalizePath(rel)).split("/").filter(Boolean);
  const lower = parts.map((x) => x.toLowerCase());

  const wikiAt = lower.findIndex((x, i) => x === "wiki" && lower[i - 1] === "llm-wiki");
  if (wikiAt >= 0) {
    const next = parts[wikiAt + 1];
    if (next && !next.includes(".")) return next;
    return "wiki";
  }

  const markers = [
    "inbox",
    "arch",
    "business",
    "ddl",
    "requirements",
    "delivery-docs",
    "delivery",
    "ops",
    "tools",
    "assets",
  ];
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i].toLowerCase();
    if (markers.includes(seg)) {
      const next = parts[i + 1];
      if (next && !next.includes(".")) return next;
      return "";
    }
  }
  return parentDirName(rel) || "";
}

function parseFrontmatterSystem(content: string): string {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return "";
  const sys = m[1].match(/^system:\s*["']?([^"'\n#]+)/m);
  return (sys?.[1] || "").trim();
}

/** 是否为 608base sources / wiki 风格可导入文件 */
export function isSourcesKnowledgeFile(relativePath: string): boolean {
  const p = normalizePath(relativePath);
  if (SKIP_DIR_RE.test(p)) return false;
  if (!SOURCE_TEXT_RE.test(p)) return false;
  // 跳过明显无知识价值的二进制旁路
  if (/\.(png|jpe?g|gif|webp|pdf|zip)$/i.test(p)) return false;
  return classifyPathToKind(p) != null;
}

export function shouldIncludeDevFile(relativePath: string): boolean {
  const p = normalizePath(relativePath);
  if (SKIP_DIR_RE.test(p)) return false;

  if (isSourcesKnowledgeFile(p)) return true;

  if (/Test\.java$/i.test(p)) return false;
  if (/pom\.xml$/i.test(p)) return false;
  if (/logback/i.test(p) || /bootstrap-/i.test(p)) return false;

  // Java 仓库：只收对产品有用的高价值文件
  if (/Controller\.java$/i.test(p) && !/FeignController\.java$/i.test(p)) {
    return true;
  }
  if (/FeignClient\.java$/i.test(p)) return true;
  if (/\/model\/entity\/.*DO\.java$/i.test(cleanPathNoise(p))) return true;
  if (/\.sql$/i.test(p)) return true;
  if (/\/resources\/mapper\/.*\.xml$/i.test(p)) return true;
  if (isDocsPath(p) && /\.(sql|yml|yaml|md|txt)$/i.test(p)) return true;
  return false;
}

/** Java / docs 路径 → 新分类 */
function classifyJava(rel: string): KnowledgeKind | null {
  const p = cleanPathNoise(normalizePath(rel)).toLowerCase();
  if (isDocsPath(p)) {
    if (/\.sql$/.test(p)) return "ddl";
    return "business";
  }
  if (/controller\.java$/.test(p) && !/feigncontroller\.java$/.test(p)) {
    return "arch";
  }
  if (/feignclient\.java$/.test(p)) return "arch";
  if (/\/model\/(req|resp|dto)\//.test(p)) return "arch";
  if (/entity\/.*do\.java$/.test(p)) return "ddl";
  if (/\.sql$/.test(p)) return "ddl";
  if (/\/resources\/mapper\/.*\.xml$/.test(p)) return "ddl";
  return null;
}

function extractClassJavadoc(src: string): string {
  const m = src.match(/\/\*\*([\s\S]*?)\*\/\s*(?:@\w[\s\S]*?)*\s*public\s+class/);
  if (!m) return "";
  return m[1]
    .split("\n")
    .map((l) => l.replace(/^\s*\*\s?/, "").trim())
    .filter((l) => l && !l.startsWith("@"))
    .join(" ")
    .trim();
}

function extractRequestMappings(src: string): Array<{
  method: string;
  path: string;
  name: string;
  comment: string;
}> {
  const classPath =
    src.match(/@RequestMapping\s*\(\s*(?:value\s*=\s*)?["']([^"']+)["']/)?.[1] ||
    "";
  const out: Array<{
    method: string;
    path: string;
    name: string;
    comment: string;
  }> = [];

  const mapRe =
    /@(Get|Post|Put|Delete|Patch)Mapping\s*\(\s*(?:value\s*=\s*)?["']([^"']*)["']/g;
  let map: RegExpExecArray | null;
  while ((map = mapRe.exec(src))) {
    const before = src.slice(Math.max(0, map.index - 400), map.index);
    const javadocStart = before.lastIndexOf("/**");
    let comment = "";
    if (javadocStart >= 0) {
      const tail = before.slice(javadocStart);
      const cm = tail.match(/^\/\*\*([\s\S]*?)\*\//);
      if (cm) {
        comment = cm[1]
          .split("\n")
          .map((l) => l.replace(/^\s*\*\s?/, "").trim())
          .filter((l) => l && !l.startsWith("@"))
          .join(" ")
          .trim();
      }
    }
    const after = src.slice(map.index, map.index + 500);
    const nameM = after.match(
      /(?:public|protected)\s+[\w.<>,\s\[\]]+\s+(\w+)\s*\(/,
    );
    if (!nameM) continue;
    const method = map[1].toUpperCase();
    const sub = map[2] || "";
    const full =
      `${classPath}${sub.startsWith("/") || !sub ? sub : `/${sub}`}` ||
      classPath ||
      "/";
    out.push({ method, path: full || "/", name: nameM[1], comment });
  }
  return out;
}

function extractTableName(src: string): string {
  return (
    src.match(/@TableName\s*\(\s*["']([^"']+)["']/)?.[1] ||
    src.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?/i)?.[1] ||
    ""
  );
}

function extractDoFields(src: string): Array<{ name: string; type: string; comment: string }> {
  const fields: Array<{ name: string; type: string; comment: string }> = [];
  const re =
    /(?:\/\*\*([\s\S]*?)\*\/\s*)?(?:private|protected)\s+([\w.<>,\s\[\]]+?)\s+(\w+)\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const comment = (m[1] || "")
      .split("\n")
      .map((l) => l.replace(/^\s*\*\s?/, "").trim())
      .filter((l) => l && !l.startsWith("@"))
      .join(" ")
      .trim();
    const type = m[2].replace(/\s+/g, " ").trim();
    const name = m[3];
    if (name === "serialVersionUID") continue;
    fields.push({ name, type, comment });
  }
  return fields;
}

function buildBackendMarkdown(
  rel: string,
  src: string,
  featureKey: string,
  moduleName: string,
): string {
  const javadoc = extractClassJavadoc(src);
  const apis = extractRequestMappings(src);
  const lines = [
    `# ${featureKey || basename(rel)}（架构 / 接口）`,
    "",
    `- 模块：${moduleName}`,
    `- 来源：\`${rel}\``,
    javadoc ? `- 说明：${javadoc}` : "",
    "",
  ].filter(Boolean);

  if (apis.length) {
    lines.push("## 接口列表", "");
    for (const a of apis) {
      lines.push(`### ${a.method} \`${a.path}\``);
      lines.push(`- 方法名：\`${a.name}\``);
      if (a.comment) lines.push(`- 说明：${a.comment}`);
      lines.push("");
    }
  } else if (/FeignClient/i.test(basename(rel))) {
    lines.push("## Feign 客户端", "");
    const feignPaths = [
      ...src.matchAll(
        /@(Get|Post|Put|Delete|Patch)Mapping\s*\(\s*(?:value\s*=\s*)?["']([^"']+)["']/g,
      ),
    ];
    for (const fm of feignPaths) {
      lines.push(`- ${fm[1].toUpperCase()} \`${fm[2]}\``);
    }
    lines.push("");
  } else {
    lines.push("## 原文摘要", "", "```java", src.slice(0, 3500), "```", "");
  }
  return lines.join("\n");
}

function buildDatabaseMarkdown(
  rel: string,
  src: string,
  featureKey: string,
  moduleName: string,
): string {
  const table = extractTableName(src);
  const lines = [
    `# ${featureKey || basename(rel)}（数据库）`,
    "",
    `- 模块：${moduleName}`,
    `- 来源：\`${rel}\``,
    table ? `- 表名：\`${table}\`` : "",
    "",
  ].filter(Boolean);

  if (/\.java$/i.test(rel)) {
    const fields = extractDoFields(src);
    const javadoc = extractClassJavadoc(src);
    if (javadoc) lines.push(`> ${javadoc}`, "");
    if (fields.length) {
      lines.push("## 字段", "");
      lines.push("| 字段 | 类型 | 说明 |");
      lines.push("| --- | --- | --- |");
      for (const f of fields) {
        lines.push(`| ${f.name} | ${f.type} | ${f.comment || "—"} |`);
      }
      lines.push("");
    }
  } else if (/\.sql$/i.test(rel)) {
    lines.push("## SQL", "", "```sql", src.trim().slice(0, 12000), "```", "");
  } else if (/\.xml$/i.test(rel)) {
    lines.push("## Mapper XML 摘要", "", "```xml", src.slice(0, 4000), "```", "");
  } else {
    lines.push("```", src.slice(0, 4000), "```");
  }
  return lines.join("\n");
}

function buildModuleMarkdown(
  rel: string,
  src: string,
  moduleName: string,
): string {
  const file = basename(rel);
  const lines = [
    `# ${moduleName} · ${file}`,
    "",
    `- 功能模块：${moduleName}`,
    `- 来源：\`${rel}\``,
    "",
  ];
  if (/\.sql$/i.test(file)) {
    lines.push("## SQL", "", "```sql", src.trim().slice(0, 12000), "```");
  } else if (/\.ya?ml$/i.test(file)) {
    lines.push("## 配置", "", "```yaml", src.trim().slice(0, 8000), "```");
  } else {
    lines.push(src.trim().slice(0, 10000));
  }
  return lines.join("\n");
}

function buildSourcesMarkdown(
  rel: string,
  src: string,
  kind: KnowledgeKind,
  moduleName: string,
): string {
  const label = knowledgeKindLabel(kind);
  const file = basename(rel);
  const trimmed = src.trim();

  // ddl/*.json 表结构：转成可读 Markdown
  if (/\.json$/i.test(rel) && (kind === "ddl" || kind === "arch" || kind === "business")) {
    const asTable = buildDdlJsonMarkdown(rel, trimmed, moduleName);
    if (asTable) return asTable;
  }

  // 已有 frontmatter / 标题的文档尽量原样保留
  if (/^---\r?\n/.test(trimmed) || /^#\s+/m.test(trimmed.slice(0, 200))) {
    return trimmed.slice(0, 50000);
  }
  return [
    `# ${stripExt(file)}`,
    "",
    `- 分类：${label}`,
    moduleName ? `- 系统 / 模块：${moduleName}` : "",
    `- 来源：\`${rel}\``,
    "",
    trimmed.slice(0, 48000),
  ]
    .filter(Boolean)
    .join("\n");
}

/** 把 608base ddl/erp 下的表结构 JSON 转成产品可读 Markdown */
function buildDdlJsonMarkdown(
  rel: string,
  raw: string,
  moduleName: string,
): string | null {
  try {
    const j = JSON.parse(raw) as {
      table?: string;
      domain?: string;
      module?: string;
      description?: string;
      primary_key?: string;
      business_object?: string;
      fields?: Array<{
        name?: string;
        type?: string;
        comment?: string;
        enum_values?: Record<string, string>;
      }>;
      indexes?: unknown[];
      agent_notes?: string[];
      code_usage_summary?: {
        reference_count?: number;
        main_module_guess?: string;
      };
    };
    if (!j || (typeof j !== "object") || (!j.table && !Array.isArray(j.fields))) {
      // 非表结构 JSON：仍保留原文摘要
      return [
        `# ${stripExt(basename(rel))}（JSON）`,
        "",
        `- 模块：${moduleName || "—"}`,
        `- 来源：\`${rel}\``,
        "",
        "```json",
        raw.slice(0, 12000),
        "```",
      ].join("\n");
    }

    const table = j.table || stripExt(basename(rel));
    const lines: string[] = [
      `# 表 \`${table}\``,
      "",
      `- 域 / 系统：${j.domain || moduleName || "—"}`,
      `- 模块：${j.module || moduleName || "—"}`,
      j.primary_key ? `- 主键：\`${j.primary_key}\`` : "",
      j.business_object ? `- 业务对象：${j.business_object}` : "",
      j.description ? `- 说明：${j.description}` : "",
      `- 来源：\`${rel}\``,
      "",
    ].filter(Boolean) as string[];

    if (Array.isArray(j.fields) && j.fields.length) {
      lines.push("## 字段", "", "| 字段 | 类型 | 说明 |", "| --- | --- | --- |");
      for (const f of j.fields.slice(0, 200)) {
        const name = f.name || "—";
        const type = f.type || "—";
        let comment = String(f.comment || "—")
          .replace(/<\/?p>/gi, " ")
          .replace(/@\w+/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 120);
        if (f.enum_values && Object.keys(f.enum_values).length) {
          const ev = Object.entries(f.enum_values)
            .map(([k, v]) => `${k}=${v}`)
            .join("；");
          comment = `${comment}（枚举：${ev}）`.slice(0, 160);
        }
        lines.push(`| ${name} | ${type} | ${comment || "—"} |`);
      }
      lines.push("");
    }

    if (Array.isArray(j.agent_notes) && j.agent_notes.length) {
      lines.push("## 备注", "");
      for (const n of j.agent_notes.slice(0, 8)) {
        lines.push(`- ${n}`);
      }
      lines.push("");
    }

    return lines.join("\n");
  } catch {
    return null;
  }
}

/**
 * 解析一批文件 → 知识库草稿（不写库）
 */
export function parseDevBundle(files: ParsedDevFile[]): {
  drafts: DevKnowledgeDraft[];
  skipped: number;
} {
  let skipped = 0;
  const drafts: DevKnowledgeDraft[] = [];

  for (const f of files) {
    const rel = normalizePath(f.relativePath || "");
    if (!rel || !shouldIncludeDevFile(rel)) {
      skipped += 1;
      continue;
    }

    const contentRaw = String(f.content || "");
    if (!contentRaw.trim()) {
      skipped += 1;
      continue;
    }
    if (contentRaw.length > 400_000) {
      skipped += 1;
      continue;
    }

    const sourcesKind = isSourcesKnowledgeFile(rel)
      ? classifyPathToKind(rel)
      : null;

    if (sourcesKind) {
      const fromFm = parseFrontmatterSystem(contentRaw);
      const moduleName =
        fromFm || systemFromSourcesPath(rel) || parentDirName(rel) || "";
      const titleBase = stripExt(basename(rel)) || basename(rel);
      const featureFolder = parentDirName(rel);
      // 交付文档多在「系统/需求名/技术方案.md」：标题必须带上需求名，否则全叫「技术方案」搜不到
      let title: string;
      if (
        sourcesKind === "delivery" &&
        featureFolder &&
        featureFolder !== moduleName &&
        !/\.(md|sql|json)$/i.test(featureFolder)
      ) {
        title = `[${knowledgeKindLabel(sourcesKind)}] ${
          moduleName ? `${moduleName} · ` : ""
        }${featureFolder} · ${titleBase}`;
      } else if (sourcesKind === "wiki" && moduleName && moduleName !== "wiki") {
        title = `[${knowledgeKindLabel(sourcesKind)}] ${moduleName} · ${titleBase}`;
      } else {
        title = `[${knowledgeKindLabel(sourcesKind)}] ${
          moduleName ? `${moduleName} · ` : ""
        }${titleBase}`;
      }
      drafts.push({
        title,
        relativePath: rel,
        kind: sourcesKind,
        moduleName,
        featureKey:
          sourcesKind === "delivery" && featureFolder
            ? featureFolder
            : moduleName || titleBase,
        content: buildSourcesMarkdown(rel, contentRaw, sourcesKind, moduleName),
      });
      continue;
    }

    const kind = classifyJava(rel);
    if (!kind) {
      skipped += 1;
      continue;
    }

    const featureKey = featureFromFile(rel);
    let moduleName: string;
    if (isDocsPath(rel)) {
      const parts = cleanPathNoise(rel).split("/");
      const di = parts.findIndex((x) => x.toLowerCase() === "docs");
      moduleName =
        di >= 0 && parts[di + 1] ? parts[di + 1] : parentDirName(rel) || "docs";
    } else {
      moduleName = moduleLabel(rel, featureKey);
    }

    let content: string;
    let title: string;

    if (kind === "arch") {
      content = buildBackendMarkdown(rel, contentRaw, featureKey, moduleName);
      title = `[架构 / 接口] ${moduleName}`;
    } else if (kind === "ddl") {
      content = buildDatabaseMarkdown(
        rel,
        contentRaw,
        featureKey || basename(rel),
        moduleName,
      );
      title = `[数据库] ${moduleName} · ${basename(rel)}`;
    } else {
      content = buildModuleMarkdown(rel, contentRaw, moduleName);
      title = `[业务规则] ${moduleName} · ${basename(rel)}`;
    }

    drafts.push({
      title,
      relativePath: rel,
      kind,
      moduleName,
      featureKey: featureKey || moduleName,
      content,
    });
  }

  return { drafts, skipped };
}

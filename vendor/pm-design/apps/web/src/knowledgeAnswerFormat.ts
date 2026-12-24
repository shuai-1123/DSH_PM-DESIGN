import {
  deriveFeatureName,
  isOrientationLogic,
  isQuestionLike,
  isUsableFeatureName,
  logicStatementFrom,
} from "./knowledgeFeatureName";

/** Recover plain-text CLI tables without changing the supplied business facts. */
export function formatKnowledgeAnswer(raw: string): string {
  let text = String(raw || "").replace(/\r\n?/g, "\n").trim();
  // Preserve valid Markdown; only recover section labels that lost their markup.
  if (!/^##\s+/m.test(text)) {
    text = text.replace(/^结论[：:]?\s*/, "## 结论\n\n");
    const sections = [
      ["业务逻辑", "分类"], ["代码逻辑", "实现环节"],
      ["影响范围", "系统/模块"], ["引用原文", "文件名"],
    ];
    for (const [heading, field] of sections) {
      text = text.replace(new RegExp(`\\s*${heading}[：:]?\\s*(?=${field}\\s*[：:])`), `\n\n## ${heading}\n\n`);
      text = text.replace(new RegExp(`^${heading}[：:]?\\s*$`, "m"), `## ${heading}`);
    }
  }
  const schemas: Record<string, string[]> = {
    "业务逻辑": ["分类", "业务逻辑", "来源依据"],
    "代码逻辑": ["实现环节", "实现逻辑", "代码依据"],
    "影响范围": ["系统/模块", "功能点", "涉及内容", "来源依据"],
    "引用原文": ["文件名", "相对路径"],
  };
  text = text.replace(/(^##\s+([^\n]+)\n)([\s\S]*?)(?=^##\s|$(?![\s\S]))/gm, (whole, header: string, title: string, body: string) => {
    const fields = schemas[title.trim()];
    if (!fields || /^\s*\|/m.test(body)) return whole;
    const escaped = fields.map(f => f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const markers = new RegExp(`(?:^|\\s)(?:[-*]\\s+)?(${escaped.join("|")})\\s*[：:]\\s*`, "g");
    const matches = [...body.matchAll(markers)];
    if (!matches.length || body.slice(0, matches[0].index).trim()) return whole;
    // Incomplete streamed rows remain readable text until all columns arrive.
    if (matches.length % fields.length || matches.some((m, i) => m[1] !== fields[i % fields.length])) return whole;
    const rows: string[][] = [];
    for (let i = 0; i < matches.length; i += fields.length) {
      const cells = fields.map((_, j) => {
        const m = matches[i + j];
        return body.slice(m.index! + m[0].length, matches[i + j + 1]?.index ?? body.length)
          .trim().replace(/\|/g, "\\|").replace(/\n+/g, "<br>");
      });
      if (cells.some(c => !c)) return whole;
      rows.push(cells);
    }
    return `${header}\n| ${fields.join(" | ")} |\n| ${fields.map(() => "---").join(" | ")} |\n${rows.map(row => `| ${row.join(" | ")} |`).join("\n")}\n\n`;
  }).trim();
  return sanitizeImpactScopeTable(text);
}

function splitMarkdownRow(line: string): string[] {
  const raw = String(line || "").trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i] === "\\" && raw[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (raw[i] === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += raw[i];
  }
  cells.push(current.trim());
  return cells.map((cell) => cell.replace(/^[\s`|]+|[\s`|]+$/g, "").trim());
}

function isDocTitleCell(text: string): boolean {
  const t = String(text || "").replace(/\s+/g, "").replace(/[`*]/g, "");
  if (!t) return true;
  return (
    /(详解|手册|wiki|\.md)$/i.test(t) ||
    /代码业务与数据流|sources\/|llwiki\/|90-来源笔记/i.test(t)
  );
}

function isSourceOnlyCell(text: string): boolean {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t) return true;
  if (/^(来源[：:]\s*)?(sources\/|llwiki\/|\S+\.md)\s*。?$/i.test(t)) return true;
  return /^来源[：:]/.test(t) && !/(当|若|则|会|需|跳转|校验|审批|登录|分仓|退款|筛选|权限|状态)/.test(t);
}

function isMetaFeatureCell(text: string): boolean {
  return !isUsableFeatureName(text);
}

function peelPipedCell(text: string): { head: string; leftover: string } {
  const parts = String(text || "")
    .replace(/\\\|/g, "|")
    .replace(/[`]/g, " ")
    .split("|")
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return { head: parts[0] || "", leftover: parts.slice(1).join(" ") };
  }
  return { head: parts[0] || String(text || "").trim(), leftover: "" };
}

function deriveFeatureFromLogic(logic: string): string {
  return deriveFeatureName(logic);
}

/** 影响范围表：丢掉「文档名 / 路径」空行，只留具体功能点和规则 */
function sanitizeImpactScopeTable(markdown: string): string {
  return String(markdown || "").replace(
    /(^##\s+影响范围\n)([\s\S]*?)(?=^##\s|$(?![\s\S]))/gm,
    (whole, header: string, body: string) => {
      const lines = String(body || "").split("\n");
      const tableLines = lines.filter((line) => /^\|/.test(line));
      if (tableLines.length < 3) return whole;
      const [headerLine, sepLine, ...rowLines] = tableLines;
      const kept: string[] = [];
      for (const row of rowLines) {
        const cells = splitMarkdownRow(row);
        if (cells.length < 3) continue;
        let moduleName = cells[0] || "";
        let feature = cells[1] || "";
        let content = cells[2] || "";
        let source = cells[3] || "";
        if (cells.length > 4) {
          content = [content, ...cells.slice(3, -1)].join(" ").trim();
          source = cells[cells.length - 1] || source;
        }
        const peeledFeature = peelPipedCell(feature);
        feature = peeledFeature.head;
        const peeledContent = peelPipedCell(content);
        if (peeledContent.leftover && peeledContent.head === feature) {
          content = [peeledContent.leftover, peeledFeature.leftover].filter(Boolean).join(" ");
        } else if (peeledFeature.leftover) {
          content = [peeledContent.head || content, peeledFeature.leftover]
            .filter(Boolean)
            .join(" ");
        } else {
          content = peeledContent.head || content;
        }
        if (isDocTitleCell(moduleName)) {
          moduleName =
            moduleName.replace(/(代码业务与数据流)?详解|手册|说明/g, "").slice(0, 18) ||
            "知识库";
        }
        if (isSourceOnlyCell(content) || isOrientationLogic(content)) {
          if (isSourceOnlyCell(content) && (!source || source === "—")) {
            source = content.replace(/^来源[：:]\s*/g, "").replace(/。$/g, "");
          }
          content = "";
        }
        content = logicStatementFrom(content);
        if (
          content &&
          (isDocTitleCell(feature) || isMetaFeatureCell(feature) || isQuestionLike(feature))
        ) {
          feature =
            deriveFeatureFromLogic(content) ||
            deriveFeatureFromLogic(`${feature} ${content}`);
        }
        if (!content) continue;
        if (!feature || isDocTitleCell(feature) || isMetaFeatureCell(feature) || isQuestionLike(feature)) {
          feature =
            deriveFeatureFromLogic(content) ||
            deriveFeatureFromLogic(`${feature} ${content}`);
        }
        if (!feature || isDocTitleCell(feature) || isMetaFeatureCell(feature) || isQuestionLike(feature)) {
          continue;
        }
        kept.push(
          `| ${escapeTableCell(moduleName || "知识库")} | ${escapeTableCell(feature)} | ${escapeTableCell(content)} | ${escapeTableCell(source || "—")} |`,
        );
      }
      if (!kept.length) {
        return `${header}\n现有知识片段未提供可直接核对的功能点与规则。\n\n`;
      }
      return `${header}\n${headerLine}\n${sepLine}\n${kept.join("\n")}\n\n`;
    },
  );
}

function escapeTableCell(value: string): string {
  return String(value || "")
    .replace(/\|/g, "\\|")
    .replace(/\s+/g, " ")
    .trim();
}

type ImpactPointCite = {
  points: string[];
  source: string;
  path: string;
};

function isHomepageKnowledgeAnswer(text: string): boolean {
  return /^##\s+(结论|业务逻辑|代码逻辑|影响范围)\s*$/m.test(text);
}

const TOC_ONLY_TITLES =
  /^(背景|目标|概述|附录|目录|备注|说明|摘要|导读|引言|前言|文档口径|核心结论|口径|关键链路|可回答的问题|关联页面|参考|导航|封面|更新日志|修订记录)$/i;

/** 影响范围表只剩文档名/路径，没有可核对的功能点规则 */
export function looksLikeDocPointerImpact(text: string): boolean {
  const t = String(text || "").trim();
  if (!t || !isHomepageKnowledgeAnswer(t)) return false;
  return /现有知识片段未提供可直接核对的功能点与规则/.test(formatKnowledgeAnswer(t));
}

/** 点开引用后需要按需求重新整理：目录标题，或影响范围只指向文档 */
export function looksLikeWeakKnowledgeCite(text: string): boolean {
  return looksLikeTocOnlyCite(text) || looksLikeDocPointerImpact(text);
}

/** 只有文档目录/标题，没有可核对的规则句，需要按需求重新整理 */
export function looksLikeTocOnlyCite(text: string): boolean {
  const t = String(text || "").trim();
  if (!t || isHomepageKnowledgeAnswer(t)) return false;
  if (!/可能涉及的影响点/.test(t)) return false;
  const bullets = [...t.matchAll(/^[-*+]\s+(.+)$/gm)].map((m) =>
    String(m[1] || "")
      .replace(/\s+/g, " ")
      .trim(),
  );
  if (!bullets.length) return true;
  const useful = bullets.filter(
    (b) =>
      b.length >= 12 &&
      !TOC_ONLY_TITLES.test(b) &&
      !/(详解|手册|说明|wiki)$/i.test(b),
  );
  return useful.length === 0;
}

function isImpactPointStyle(text: string): boolean {
  return /可能涉及的影响点/.test(text) && !isHomepageKnowledgeAnswer(text);
}

/** 需求分析自动引用：旧稿是「可能涉及的影响点」列表，不是首页那种分节答案 */
function parseImpactPointCite(text: string): ImpactPointCite | null {
  const t = String(text || "").trim();
  if (!t || !isImpactPointStyle(t)) return null;

  const points: string[] = [];
  for (const line of t.split(/\n/)) {
    const bullet = line.match(/^[-*+]\s+(?:\[[ xX]\]\s*)?(.+)$/)?.[1];
    if (!bullet) continue;
    const point = bullet.replace(/\s+/g, " ").trim();
    if (point && !points.includes(point)) points.push(point);
  }

  let source = t.match(/^来源[：:]\s*(.+)$/m)?.[1]?.trim() || "";
  let path = t.match(/^路径[：:]\s*(.+)$/m)?.[1]?.trim() || "";
  const tableRow = t.match(
    /\|[^\n]*文件名[^\n]*\|\s*\n\|[^\n]*---[^\n]*\|\s*\n\|\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|/,
  );
  if (tableRow) {
    source = source || tableRow[1].trim();
    path = path || tableRow[2].trim();
  }

  if (!points.length && !source) return null;
  return { points, source, path };
}

/** 去掉截断的原文摘录，避免弹窗底部出现「c/http…」这类半截正文 */
function stripImpactPointDump(text: string): string {
  let t = String(text || "").trim();
  if (!isImpactPointStyle(t)) return t;
  t = t.replace(/\n+摘录[：:][\s\S]*$/i, "").trim();
  t = t.replace(/((?:^\|[^\n]+\|\n)+)\n+(?!\|)[\s\S]+$/m, "$1").trim();
  return t;
}

/**
 * 弹窗展示用：首页查询与需求分析/PRD 点开引用走同一套排版。
 * 已是分节答案的保持原样；「可能影响点」只保留条目和来源表，不展示原文摘录。
 */
export function formatKnowledgeCiteForView(raw: string): string {
  const formatted = formatKnowledgeAnswer(raw);
  const impact = parseImpactPointCite(formatted);
  if (!impact) return stripImpactPointDump(formatted);

  const lines: string[] = ["## 可能涉及的影响点", ""];
  if (impact.points.length) {
    for (const point of impact.points) lines.push(`- ${point}`);
  } else {
    lines.push(impact.source || "（暂无条目）");
  }

  if (impact.source || impact.path) {
    lines.push(
      "",
      "## 引用原文",
      "",
      "| 文件名 | 相对路径 |",
      "| --- | --- |",
      `| ${escapeTableCell(impact.source || "知识库")} | ${escapeTableCell(impact.path || "—")} |`,
    );
  }
  return lines.join("\n").trim();
}

/**
 * 初始化需求分析时：按 Brief **检索知识库**，
 * 只在文档「## 知识库引用」列出可能涉及的影响点（不注入提示词、不强制写进正文）。
 */

import { searchKnowledge } from "./knowledge.js";
import {
  getKnowledgeRootPath,
  isLowValueKnowledgeForRequirements,
  readKnowledgeFolderBody,
  searchKnowledgeFolderRoot,
} from "./knowledgeRoot.js";
import type { PmKbCitePayload } from "./kbCiteFence.js";
import {
  deriveFeatureName,
  isCatalogFeatureName,
  isOrientationLogic,
  isQuestionLike,
  isQuestionOnlyLogic,
  isUsableFeatureName,
  logicStatementFrom,
} from "../../web/src/knowledgeFeatureName.ts";

/** 表单答案里只有「生成模式」等选项、没有实质 Brief 时视为无效检索词 */
function looksLikeFormOnlyQuery(q: string): boolean {
  const s = q.replace(/\s+/g, " ").trim();
  if (s.length < 4) return true;
  if (/生成模式/.test(s)) {
    const withoutMode = s
      .replace(/[-*]\s*生成模式\s*[：:][^\n[]*(?:\[[^\]]*\])?/gi, "")
      .replace(/\[value:\s*[\w_]+\]/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (withoutMode.length < 4) return true;
  }
  if (/^[-*]\s*生成模式\s*[：:]/i.test(s) && s.length < 100) return true;
  return false;
}

/** 从 discovery 表单答案或普通消息里抽出检索用 Brief */
export function extractBriefQueryForKb(
  message: string,
  opts?: { projectName?: string; priorUserTexts?: string[] },
): string {
  const raw = String(message || "").trim();
  const projectName = String(opts?.projectName || "").trim();
  const priors = (opts?.priorUserTexts || [])
    .map((t) => String(t || "").trim())
    .filter(Boolean);

  const briefField =
    raw.match(
      /(?:^|\n)\s*(?:brief|需求描述|一句话|描述|产品描述)\s*[：:]\s*(.+)$/im,
    )?.[1] || raw.match(/【生成模式】[\s\S]*?\n([\s\S]{8,400})/)?.[1];
  if (briefField?.trim() && !looksLikeFormOnlyQuery(briefField)) {
    return briefField.trim().replace(/\s+/g, " ").slice(0, 400);
  }

  const stripped = raw
    .replace(/^\[form answers[^\]]*\]\s*/i, "")
    .replace(/^\[next[^\]]*\]\s*/i, "")
    .trim();
  const lines = stripped
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(
      (l) =>
        l &&
        !/^#{1,6}\s/.test(l) &&
        !/^[-*]\s*$/.test(l) &&
        !/^[-*]\s*生成模式\s*[：:]/i.test(l),
    );
  const joined = lines.slice(0, 6).join(" ").replace(/\s+/g, " ").trim();
  if (joined.length >= 4 && !looksLikeFormOnlyQuery(joined)) {
    return joined.slice(0, 400);
  }

  for (const prior of [...priors].reverse()) {
    const p = prior
      .replace(/^\[form answers[^\]]*\][\s\S]*/i, "")
      .replace(/^\[next[^\]]*\]\s*/i, "")
      .trim()
      .replace(/\s+/g, " ");
    if (p.length >= 4 && !looksLikeFormOnlyQuery(p) && !p.startsWith("<")) {
      return p.slice(0, 400);
    }
  }

  if (projectName.length >= 2) return projectName.slice(0, 120);
  return joined.slice(0, 400);
}

/** 是否「初始化需求分析」回合（前置访谈提交后写清单；兼容旧 discovery） */
export function isInitRequirementsGeneration(message: string): boolean {
  const value = String(message || "").trim();
  return (
    value.startsWith("[form answers — req_clarify]") ||
    value.startsWith("[form answers — discovery]")
  );
}

const GENERIC_HEADING =
  /^(背景|目标|概述|附录|目录|备注|说明|摘要|导读|引言|前言|文档口径|核心结论|口径|关键链路|可回答的问题|关联页面|参考|导航|封面|更新日志|修订记录)$/i;

const RULE_HINT =
  /当|若|如果|则|会|需|应|禁止|不得|必须|返回|跳转|校验|审批|登录|权限|状态|接口|失败|成功|默认|未登录|token|刷新|菜单|路由|筛选|分页|导出|退款|库存|订单|弹窗|列表|表单/;

function escapeCell(value: string): string {
  return String(value || "")
    .replace(/\|/g, "\\|")
    .replace(/\s+/g, " ")
    .trim();
}

function splitKnowledgeSections(
  body: string,
): Array<{ heading: string; body: string }> {
  const sections: Array<{ heading: string; lines: string[] }> = [
    { heading: "", lines: [] },
  ];
  for (const line of String(body || "").split(/\r?\n/)) {
    const heading = line.match(/^#{1,4}\s+(.+)$/)?.[1];
    if (heading) {
      sections.push({ heading: heading.trim(), lines: [] });
      continue;
    }
    sections[sections.length - 1]!.lines.push(line);
  }
  return sections.map((section) => ({
    heading: section.heading,
    body: section.lines.join("\n").trim(),
  }));
}

function isDocTitleLike(text: string, title = ""): boolean {
  const t = String(text || "").replace(/\s+/g, "");
  const titleKey = String(title || "").replace(/\s+/g, "");
  if (!t) return true;
  if (titleKey && t === titleKey) return true;
  return (
    /(详解|手册|wiki|\.md)$/i.test(t) ||
    /代码业务与数据流|sources\/|llwiki\//i.test(t)
  );
}

function isSourceOnlyLogic(text: string): boolean {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  return /^(来源[：:]\s*)?(sources\/|llwiki\/|\S+\.md)\s*。?$/i.test(t);
}

function isRuleLike(text: string): boolean {
  const t = String(text || "")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (t.length < 10 || t.length > 140) return false;
  if (
    isQuestionLike(t) ||
    isQuestionOnlyLogic(t) ||
    isOrientationLogic(t) ||
    isCatalogFeatureName(t) ||
    GENERIC_HEADING.test(t) ||
    isDocTitleLike(t) ||
    isSourceOnlyLogic(t)
  ) {
    return false;
  }
  const statement = logicStatementFrom(t);
  return Boolean(statement) && RULE_HINT.test(statement);
}

export type ImpactLogicRow = {
  module: string;
  feature: string;
  logic: string;
};

/** 从知识库正文抽出「和需求相关的影响逻辑」，不要文档目录标题 */
export function extractImpactLogicRows(
  title: string,
  body: string,
  brief = "",
): ImpactLogicRow[] {
  const module =
    String(title || "")
      .replace(/详解|手册|说明/g, "")
      .replace(/\s+/g, "")
      .slice(0, 18) || "知识库";
  const tokens = String(brief || "")
    .split(/[\s,，、/]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2)
    .slice(0, 12);
  const ranked: Array<ImpactLogicRow & { score: number }> = [];

  for (const section of splitKnowledgeSections(body)) {
    const heading = String(section.heading || "")
      .replace(/[*_`#]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const candidates = [
      ...[...section.body.matchAll(/^[-*+]\s+(.+)$/gm)].map((m) =>
        String(m[1] || "").trim(),
      ),
      ...String(section.body || "")
        .replace(/^[-*+]\s+/gm, "")
        .split(/(?<=[。！？；\n])/)
        .map((item) => item.replace(/\s+/g, " ").trim()),
    ];
    for (const raw of candidates) {
      const logic = logicStatementFrom(raw).slice(0, 100);
      if (!logic || !isRuleLike(logic)) continue;
      if (ranked.some((row) => row.logic === logic)) continue;
      let score = 1;
      if (
        tokens.some((token) => logic.includes(token) || heading.includes(token))
      ) {
        score += 2;
      }
      if (/登录|权限|订单|审批|退款|库存|跳转|未登录/.test(logic)) score += 1;
      const headingUnusable =
        !heading ||
        GENERIC_HEADING.test(heading) ||
        isCatalogFeatureName(heading) ||
        isQuestionLike(heading) ||
        isDocTitleLike(heading, title);
      const feature = headingUnusable
        ? deriveFeatureName(`${heading} ${logic}`) || deriveFeatureName(logic)
        : heading.slice(0, 24);
      if (
        !isUsableFeatureName(feature) ||
        isDocTitleLike(feature, title) ||
        isSourceOnlyLogic(logic)
      ) {
        continue;
      }
      ranked.push({ module, feature, logic, score });
    }
  }

  return ranked
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ module: rowModule, feature, logic }) => ({
      module: rowModule,
      feature,
      logic,
    }));
}

/** @deprecated 仅兼容旧测试；新逻辑请用 extractImpactLogicRows */
export function extractPossibleImpactPoints(
  title: string,
  body: string,
  heading?: string,
): string[] {
  return extractImpactLogicRows(
    title,
    heading ? `## ${heading}\n\n${body}` : body,
  ).map((row) => row.logic);
}

function sourceDocumentTitle(title: string, relativePath?: string): string {
  const t = String(title || "")
    .replace(
      /\s+\/\s+(背景|目标|概述|附录|目录|摘要|关键链路|可回答的问题|关联页面|参考|导航|封面|更新日志|修订记录).*$/i,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
  if (t && t !== "知识库" && t !== "知识库片段") return t.slice(0, 120);
  const base = String(relativePath || "")
    .replace(/\\/g, "/")
    .split("/")
    .pop() || "";
  return (
    base.replace(/\.(md|markdown|txt|html?)$/i, "").trim().slice(0, 120) ||
    "知识库"
  );
}

export function toImpactPointCite(input: {
  label: string;
  docTitle?: string;
  relativePath?: string;
  body: string;
  heading?: string;
  brief?: string;
}): PmKbCitePayload {
  const label = String(input.label || "知识库").trim() || "知识库";
  const docTitle = sourceDocumentTitle(
    input.docTitle || label,
    input.relativePath,
  );
  const body = input.heading
    ? `## ${input.heading}\n\n${input.body}`
    : input.body;
  const rows = extractImpactLogicRows(label, body, input.brief || "");
  const source = escapeCell(docTitle) || "知识库";
  const path = escapeCell(input.relativePath || "") || "—";

  const scope =
    rows.length > 0
      ? [
          "| 系统/模块 | 功能点 | 涉及内容 | 来源依据 |",
          "| --- | --- | --- | --- |",
          ...rows.map(
            (row) =>
              `| ${escapeCell(row.module)} | ${escapeCell(row.feature)} | ${escapeCell(row.logic)} | ${source} |`,
          ),
        ].join("\n")
      : "现有知识片段未提供可直接核对的影响逻辑。";

  return {
    query: docTitle,
    answer: [
      "## 结论",
      "",
      rows.length
        ? `结合知识库「${label}」，本需求可能涉及以下业务规则与页面逻辑。`
        : `知识库「${label}」与本次检索相关，但未抽出可直接核对的规则原文。`,
      "",
      "## 影响范围",
      "",
      scope,
      "",
      "## 引用原文",
      "",
      "| 文件名 | 相对路径 |",
      "| --- | --- |",
      `| ${source} | ${path} |`,
    ].join("\n"),
  };
}

/**
 * 按 Brief 检索知识库，返回写入「知识库引用」的「可能影响点」条目（最多 4 条）。
 * 不用于注入模型提示词做正文分析。
 */
export async function retrieveAutoKbCitesForRequirements(
  projectId: string,
  userMessage: string,
  userId?: string,
  opts?: { projectName?: string; priorUserTexts?: string[] },
): Promise<PmKbCitePayload[]> {
  const q = extractBriefQueryForKb(userMessage, opts);
  if (q.length < 2) return [];

  let hits: ReturnType<typeof searchKnowledge> = [];
  try {
    hits = searchKnowledge(projectId, q, 4, userId);
  } catch {
    hits = [];
  }
  if (hits.length) {
    return hits.map((h) => {
      const label =
        [h.title, h.heading].filter(Boolean).join(" / ") || "知识库片段";
      const body = String(h.content || h.snippet || "").trim().slice(0, 2800);
      return toImpactPointCite({
        label,
        docTitle: h.title || label,
        relativePath: h.sourcePath || undefined,
        body,
        heading: h.heading || undefined,
        brief: q,
      });
    });
  }

  if (!userId) return [];
  let folderRoot: string | null = null;
  try {
    folderRoot = getKnowledgeRootPath(projectId, userId);
  } catch {
    folderRoot = null;
  }
  if (!folderRoot) return [];

  const projectName = opts?.projectName?.trim() || "";
  const queries = [q, projectName].filter(
    (s): s is string => Boolean(s && s.length >= 2),
  );

  const seenPath = new Set<string>();
  const ranked: Awaited<ReturnType<typeof searchKnowledgeFolderRoot>> = [];
  const weak: Awaited<ReturnType<typeof searchKnowledgeFolderRoot>> = [];

  try {
    for (const fq of [...new Set(queries)]) {
      for (const h of await searchKnowledgeFolderRoot(folderRoot, fq, 8)) {
        if (seenPath.has(h.relativePath)) continue;
        seenPath.add(h.relativePath);
        const body =
          readKnowledgeFolderBody(folderRoot, h.relativePath, q, 1200) ||
          h.excerpt;
        if (
          isLowValueKnowledgeForRequirements({
            title: h.title,
            body,
            relativePath: h.relativePath,
          })
        ) {
          weak.push(h);
        } else {
          ranked.push(h);
        }
        if (ranked.length >= 4) break;
      }
      if (ranked.length >= 4) break;
    }
  } catch {
    return [];
  }

  const folderHits = [
    ...ranked.slice(0, 4),
    ...weak.slice(0, Math.max(0, 4 - ranked.length)),
  ].slice(0, 4);
  if (!folderHits.length) return [];

  return folderHits.map((h) => {
    const body =
      readKnowledgeFolderBody(folderRoot!, h.relativePath, q, 2800) ||
      String(h.excerpt || "").trim();
    return toImpactPointCite({
      label: h.title || "知识库文件",
      relativePath: h.relativePath,
      body,
      brief: q,
    });
  });
}

/**
 * @deprecated 需求分析不再把自动检索结果注入提示词；保留函数以免旧调用报错。
 */
export function formatAutoKbCitedContext(_cites: PmKbCitePayload[]): string {
  return "";
}

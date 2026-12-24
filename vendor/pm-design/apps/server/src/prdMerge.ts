/**
 * 按影响范围标题合并 PRD：只替换指定章节，其余保持原文。
 * 用于「当页原型生成 PRD」等限定范围生成，避免模型整份重写覆盖其它章节。
 */

function stripTitle(s: string): string {
  return String(s || "")
    .replace(/[#*_`]/g, "")
    .replace(/^[一二三四五六七八九十百零]+[、,.．]\s*/, "")
    .replace(/^\d+(?:[.．、]\d+)*[、,.．]?\s*/, "")
    .replace(/^(?:设计一个|实现|新增|添加|开发|优化|完善)\s*/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
}

function headingLevel(line: string): number {
  const m = line.match(/^(#{1,6})\s+/);
  return m ? m[1].length : 0;
}

function isMetaPrdSectionTitle(title: string): boolean {
  const t = stripTitle(title);
  return /^(背景|目标|影响范围|产品解决方案|功能说明|数据需求|数据统计|风险|待决|需求背景|需求清单|需求流程|方案评估|业务背景|用户与场景|全局规则|业务流程图|流程说明|单据说明|方案取舍|一句话|补充说明|修订记录|版本说明|目录|概述|摘要|验收标准|非功能|术语|附录)/.test(
    t,
  );
}

function isSubSectionTitle(body: string): boolean {
  return /^(功能入口|功能列表|查询条件|操作说明|表单说明|数据状态说明|数据状态|规则说明|异常处理|字段说明|交互说明|业务流程图)/.test(
    String(body || "").trim(),
  );
}

export type PrdSectionHit = {
  /** 标题行（含 # 或纯文本「四、页名」） */
  headingLine: string;
  title: string;
  level: number;
  start: number;
  end: number;
  markdown: string;
  /** 是否为无 # 的纯文本一级章 */
  plain?: boolean;
};

/** Markdown ## / ### 章节 */
function listMarkdownPrdSections(md: string): PrdSectionHit[] {
  const lines = String(md || "").split(/\r?\n/);
  const hits: PrdSectionHit[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!m) continue;
    const level = m[1].length;
    const title = m[2].trim();
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      const lvl = headingLevel(lines[j]);
      if (lvl > 0 && lvl <= level) {
        end = j;
        break;
      }
    }
    hits.push({
      headingLine: lines[i],
      title,
      level,
      start: i,
      end,
      markdown: lines.slice(i, end).join("\n").trim(),
    });
  }
  return hits;
}

/** 纯文本「四、排期看板主页」一级章（不含 1、功能入口 小节） */
function listPlainPrdPageSections(md: string): PrdSectionHit[] {
  const lines = String(md || "").split(/\r?\n/);
  const starts: Array<{ index: number; rawTitle: string }> = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const cn = line.match(
      /^([一二三四五六七八九十百零]+)[、.．]\s*(.+?)\s*$/,
    );
    if (!cn) continue;
    const body = cn[2].trim();
    if (isMetaPrdSectionTitle(body) || isSubSectionTitle(body)) continue;
    starts.push({ index: i, rawTitle: `${cn[1]}、${body}` });
  }
  if (!starts.length) return [];
  const hits: PrdSectionHit[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < starts.length; i++) {
    const cur = starts[i]!;
    const end = i + 1 < starts.length ? starts[i + 1]!.index : lines.length;
    const key = stripTitle(cur.rawTitle);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    hits.push({
      headingLine: lines[cur.index],
      title: cur.rawTitle,
      level: 2,
      start: cur.index,
      end,
      markdown: lines.slice(cur.index, end).join("\n").trim(),
      plain: true,
    });
  }
  return hits;
}

/** 找出文档中所有可匹配章节（优先 ##；无页面级 ## 时用纯文本一级章） */
export function listPrdSections(md: string): PrdSectionHit[] {
  const mdHits = listMarkdownPrdSections(md);
  const hasPageMd = mdHits.some(
    (s) => s.level === 2 && !isMetaPrdSectionTitle(s.title),
  );
  if (hasPageMd) return mdHits;
  const plain = listPlainPrdPageSections(md);
  return plain.length ? plain : mdHits;
}

function findSectionByTitle(
  sections: PrdSectionHit[],
  wantTitle: string,
): PrdSectionHit | null {
  const want = stripTitle(wantTitle);
  if (!want) return null;
  const exact = sections.find((s) => stripTitle(s.title) === want);
  if (exact) return exact;
  // 旧数据仅允许“页 / 页面”后缀差异，并且必须唯一。禁止 contains
  // 模糊命中，避免同名前缀的两个影响范围互相覆盖。
  const legacyKey = (title: string) =>
    stripTitle(title).replace(/(?:页面|页)$/u, "");
  const wantLegacy = legacyKey(wantTitle);
  const legacyHits = sections.filter(
    (section) => legacyKey(section.title) === wantLegacy,
  );
  return legacyHits.length === 1 ? legacyHits[0] : null;
}

/**
 * 从生成稿中抽出与目标影响范围对应的章节正文（含标题行）。
 * 若生成稿只有一段无标题正文，则包成 ## 标题。
 */
export function extractGeneratedScopeChapter(
  generated: string,
  scopeTitle: string,
): string | null {
  const gen = String(generated || "").trim();
  if (!gen) return null;
  const sections = listPrdSections(gen);
  const hit = findSectionByTitle(sections, scopeTitle);
  if (hit) return hit.markdown.trim();

  const h2 = sections.filter((s) => s.level === 2);
  if (h2.length === 1 && stripTitle(h2[0].title) === stripTitle(scopeTitle)) {
    return h2[0].markdown.trim();
  }
  if (!sections.length) {
    return `## ${scopeTitle}\n\n${gen}`.trim();
  }
  return null;
}

/**
 * 把 generated 中与 scopeTitles 对应的章节写回 existing，其它章节原样保留。
 */
export function mergePrdByScopeTitles(
  existing: string,
  generated: string,
  scopeTitles: string[],
): string {
  const titles = (scopeTitles || [])
    .map((t) => String(t || "").trim())
    .filter(Boolean);
  const base = String(existing || "");
  const gen = String(generated || "").trim();
  if (!titles.length) return gen || base;
  if (!base.trim()) return gen;
  if (!gen) return base;

  let lines = base.split(/\r?\n/);
  const replacements: Array<{ title: string; chapter: string }> = [];

  for (const title of titles) {
    const chapter = extractGeneratedScopeChapter(gen, title);
    if (chapter) replacements.push({ title, chapter });
  }
  if (!replacements.length) {
    return base;
  }

  for (const { title, chapter } of replacements) {
    const sections = listPrdSections(lines.join("\n"));
    const hit = findSectionByTitle(sections, title);
    let chapterLines = chapter.split(/\r?\n/);
    if (hit) {
      if (hit.plain) {
        // 保留纯文本标题行「四、页名」，去掉生成稿自带的 # / 序号标题
        if (
          chapterLines[0] &&
          (/^#{1,6}\s+/.test(chapterLines[0]) ||
            /^(?:[一二三四五六七八九十百零]+|\d+)[、.．]\s*/.test(
              chapterLines[0].trim(),
            ))
        ) {
          chapterLines = chapterLines.slice(1);
          while (chapterLines[0] === "") chapterLines.shift();
        }
        chapterLines = [hit.headingLine, ...chapterLines];
      } else if (chapterLines[0] && /^#{2,3}\s+/.test(chapterLines[0])) {
        chapterLines[0] = `${"#".repeat(hit.level)} ${hit.title}`;
      } else {
        chapterLines.unshift(`${"#".repeat(hit.level)} ${hit.title}`);
      }
      lines = [
        ...lines.slice(0, hit.start),
        ...chapterLines,
        ...lines.slice(hit.end),
      ];
    } else {
      const feature = sections.find((s) =>
        /^(功能说明|页面功能|功能需求|核心功能)/.test(stripTitle(s.title)),
      );
      const block =
        chapterLines[0] && /^#{2,3}\s+/.test(chapterLines[0])
          ? chapterLines
          : [`### ${title}`, "", ...chapterLines];
      if (feature && feature.level === 2 && !feature.plain) {
        lines = [
          ...lines.slice(0, feature.end),
          "",
          ...block.map((l, i) =>
            i === 0 && /^##\s+/.test(l) ? l.replace(/^##\s+/, "### ") : l,
          ),
          ...lines.slice(feature.end),
        ];
      } else {
        lines = [
          ...lines,
          "",
          ...block.map((l, i) =>
            i === 0 && /^###\s+/.test(l) ? l.replace(/^###\s+/, "## ") : l,
          ),
        ];
      }
    }
  }

  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/**
 * 按影响范围顺序重排 PRD 中已匹配的 ## / ### 章节。
 * 与前端 apps/web/src/prdReorder.ts 行为对齐。
 */
export function reorderPrdByScopeTitles(
  prd: string,
  orderedTitles: string[],
): string {
  const text = String(prd ?? "");
  const titles = (orderedTitles || [])
    .map((t) => String(t || "").trim())
    .filter(Boolean);
  if (!text.trim() || titles.length < 2) return text;

  const sections = listPrdSections(text);
  const used = new Set<number>();
  const orderedHits: PrdSectionHit[] = [];
  for (const title of titles) {
    const hit = findSectionByTitle(
      sections.filter((s) => !used.has(s.start)),
      title,
    );
    if (!hit) continue;
    used.add(hit.start);
    orderedHits.push(hit);
  }
  if (orderedHits.length < 2) return text;

  const level = orderedHits[0].level;
  const levelHits = orderedHits.filter((h) => h.level === level);
  if (levelHits.length < 2) return text;

  const byPos = [...levelHits].sort((a, b) => a.start - b.start);
  const alreadyOrdered = byPos.every((h, i) => h.start === levelHits[i].start);
  if (alreadyOrdered) return text;

  const matchedStarts = new Set(byPos.map((h) => h.start));
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;
  let emitted = false;
  while (i < lines.length) {
    if (matchedStarts.has(i)) {
      if (!emitted) {
        for (let k = 0; k < levelHits.length; k++) {
          if (k > 0) {
            if (out.length && out[out.length - 1] !== "") out.push("");
          }
          out.push(...levelHits[k].markdown.split(/\r?\n/));
        }
        if (out.length && out[out.length - 1] !== "") out.push("");
        emitted = true;
      }
      const hit = byPos.find((h) => h.start === i);
      i = hit ? hit.end : i + 1;
      continue;
    }
    out.push(lines[i]);
    i += 1;
  }

  const joined = out.join("\n").replace(/\n{3,}/g, "\n\n");
  const trimmed = joined.replace(/\s+$/g, "");
  return text.endsWith("\n") ? `${trimmed}\n` : trimmed;
}

/** Accept only explicit page-to-PRD bindings; never guess aliases by substring. */
export function normalizeBoundPrdHeadings(
  markdown: string,
  scopeTitles: string[],
  bindings: Array<{title?: string; prdTitle?: string | null}>,
): string {
  const sections = listPrdSections(markdown);
  const replacements = new Map<number,string>();
  for (const target of scopeTitles) {
    if (sections.some(s => stripTitle(s.title) === stripTitle(target))) continue;
    const aliases = bindings.filter(b => stripTitle(b.prdTitle || '') === stripTitle(target))
      .map(b => b.title || '').filter(Boolean);
    const matches = sections.filter(s => aliases.some(a => stripTitle(a) === stripTitle(s.title)));
    if (matches.length !== 1) continue;
    const hit = matches[0];
    // Ambiguous page bindings must not redirect a chapter into another scope.
    const owners = new Set(bindings.filter(b => stripTitle(b.title || '') === stripTitle(hit.title))
      .map(b => stripTitle(b.prdTitle || b.title || '')));
    if (owners.size !== 1 || !owners.has(stripTitle(target))) continue;
    replacements.set(hit.start, `${'#'.repeat(hit.level)} ${target}`);
  }
  return markdown.split(/\r?\n/).map((line,i)=>replacements.get(i) ?? line).join('\n');
}

/**
 * Hermes 偶尔会把单影响范围章节写成「## 功能说明」或只输出 ### 小节。
 * 生成请求已明确绑定唯一 scope 时，可确定性恢复同名 ##；多 scope 时不猜。
 */
export function ensureScopedPrdHeading(
  markdown: string,
  scopeTitles: string[],
): string {
  const source = String(markdown || "").trim();
  const titles = [...new Set(
    (scopeTitles || []).map((item) => String(item || "").trim()).filter(Boolean),
  )];
  if (!source || titles.length !== 1) return markdown;
  const target = titles[0];
  const sections = listPrdSections(source);
  if (findSectionByTitle(sections, target)) return markdown;

  const h2 = sections.filter((section) => section.level === 2 && !section.plain);
  const generic = h2.filter((section) =>
    /^(?:功能说明|页面功能|功能需求|核心功能|页面说明|详细需求)$/u.test(
      stripTitle(section.title),
    ),
  );
  const candidate =
    generic.length === 1 && h2.length === 1
      ? generic[0]
      : h2.length === 1
        ? h2[0]
        : null;
  if (candidate) {
    return source
      .split(/\r?\n/)
      .map((line, index) =>
        index === candidate.start ? `## ${target}` : line,
      )
      .join("\n");
  }

  // 只有三级小节或纯正文时，整段就是当前唯一影响范围的内容。
  // 去掉可选的文档总标题，避免 # PRD 被包进页面章节。
  if (h2.length === 0) {
    const body = source.replace(/^#\s+[^\n]+\n+/, "").trim();
    return `## ${target}\n\n${body}`.trim();
  }
  return markdown;
}

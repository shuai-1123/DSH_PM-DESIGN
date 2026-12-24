/**
 * 新建项目会预置「# PRD / 需求清单 + 在此编辑」引导文案。
 * 预览时把它当成「还没生成」，避免看起来像一份空文档。
 */

const PLACEHOLDER_HINT = /（在此编辑，或用对话生成）/g;

const EMPTY_LABEL = /^(?:（空）|（暂无PRD）|（暂无需求分析）|（暂无对应\s*PRD\s*章节）|暂无对应\s*PRD\s*章节|暂无对应章节)$/;

// impactScope supplies this complete system hint for an unmatched chapter.
// Scope titles have no fixed length; match the hint itself, not a character cap.
const MISSING_PRD_SECTION_HINT = /^（暂无对应 PRD 章节「[^\r\n]*」。请在 PRD 用与影响范围同名的 ## 标题，或在「功能说明」下用同名的 ### 标题；也可在左侧点「联动设置」手动指定。）$/;

function normalizeDocText(content: string): string {
  return String(content || "")
    .replace(/\u00a0/g, " ")
    .replace(/\r\n/g, "\n")
    .trim();
}

/** 空白、系统占位，或只有默认引导标题，都算「未生成」。 */
export function isPlaceholderDocContent(
  type: "prd" | "requirements",
  content: string,
): boolean {
  const t = normalizeDocText(content);
  if (!t) return true;

  const oneLine = t.replace(/\s+/g, " ").trim();
  if (EMPTY_LABEL.test(oneLine)) return true;
  if (MISSING_PRD_SECTION_HINT.test(t)) return true;
  if (/暂无对应\s*PRD\s*章节|暂无对应章节/.test(t) && t.length < 80) {
    return true;
  }

  const withoutHint = t.replace(PLACEHOLDER_HINT, "").trim();
  if (!withoutHint) return true;

  const withoutHashes = withoutHint.replace(/^#{1,6}\s+/gm, "").trim();
  if (type === "prd") {
    const remainder = withoutHashes
      .replace(/^PRD\s*$/gim, "")
      .replace(/^背景与目标\s*$/gim, "")
      .trim();
    return !remainder;
  }

  const remainder = withoutHashes
    .replace(/^(?:需求清单|需求分析)\s*$/gim, "")
    .trim();
  return !remainder;
}

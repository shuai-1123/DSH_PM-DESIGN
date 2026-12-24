import { extractGeneratedScopeChapter } from "./prdMerge.js";

export type PrdSkillFormatValidation = { ok: boolean; errors: string[] };

/** 只校验系统保留的章节契约，不把默认 Skill 的小节名称或表格写死。 */
export function validateGeneratedPrdSkillFormat(
  prd: string,
  scopeTitles: string[],
  _prototypeDigest = "",
  _selectedSkillContent = "",
): PrdSkillFormatValidation {
  const errors: string[] = [];
  // 代码示例里的标题不参与章节校验。
  const markdown = String(prd || "").replace(/^( {0,3})(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\2[ \t]*$/gm, "");
  for (const title of scopeTitles.map(value => String(value || "").trim()).filter(Boolean)) {
    const chapter = extractGeneratedScopeChapter(markdown, title);
    if (!chapter || !/^##\s+/.test(chapter) || !/^##\s+/m.test(markdown)) {
      errors.push(`缺少影响范围「${title}」的同名二级章节`);
      continue;
    }
    const headings = [...chapter.matchAll(/^###\s+(.+?)\s*$/gm)];
    if (!headings.length) errors.push(`「${title}」缺少带编号的三级页面小节`);
    for (const heading of headings) {
      if (!/^\d+(?:[.．]\d+)*(?:[、.．]\s*|\s+)\S/.test(heading[1])) {
        errors.push(`「${title}」的页面小节「${heading[1]}」必须使用带编号的三级标题`);
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

/** PRD 内稳定绑定标记：保存时保留，编辑界面隐藏。 */
export const SCOPE_ID_MARKER_LINE_RE =
  /^\s*<!--\s*scope-id\s*:\s*[\w.-]+\s*-->\s*$/i;

export function isScopeIdMarkerText(value: string): boolean {
  return SCOPE_ID_MARKER_LINE_RE.test(String(value || ""));
}

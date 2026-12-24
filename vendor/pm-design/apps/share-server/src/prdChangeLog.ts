/** 兼容旧文档：历史版本曾把变更记录嵌入 PRD，读取和分享时统一剔除。 */
const BLOCK = /<!-- pm-prd-change-log:start -->[\s\S]*?<!-- pm-prd-change-log:end -->/g;
export function stripPrdChangeLog(markdown: string) {
  return markdown.replace(BLOCK, '').trimEnd();
}

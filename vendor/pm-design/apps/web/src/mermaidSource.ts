/**
 * 修复模型常见但 Mermaid 不接受的样式写法。
 * 这里只做确定性的语法归一化，不改变流程结构。
 */
export function normalizeMermaidSource(source: string): string {
  return String(source || "")
    .replace(/\r\n?/g, "\n")
    .replace(
      /\b(fill|stroke|color)\s*=\s*["']([^"'\n]+)["']/gi,
      "$1:$2",
    )
    .replace(
      /\b(fill|stroke|color)\s*:\s*["']([^"'\n]+)["']/gi,
      "$1:$2",
    )
    .trim();
}


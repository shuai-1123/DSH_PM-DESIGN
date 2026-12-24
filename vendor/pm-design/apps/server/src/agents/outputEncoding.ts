import { isUtf8 } from "node:buffer";

/**
 * Agent CLI 通常输出 UTF-8；但 Windows cmd.exe 的系统错误会跟随本机代码页
 * （简体中文通常为 GBK/GB18030）。在完整字节流上判断，避免分块恰好
 * 切断多字节字符时误判并显示成一串 �。
 */
export function decodeAgentOutput(
  chunks: readonly Uint8Array[],
): string {
  if (!chunks.length) return "";
  const bytes = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
  if (!bytes.length) return "";
  if (isUtf8(bytes)) return bytes.toString("utf8");
  try {
    return new TextDecoder("gb18030").decode(bytes);
  } catch {
    return bytes.toString("utf8");
  }
}

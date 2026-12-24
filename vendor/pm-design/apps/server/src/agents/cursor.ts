import fs from "node:fs";
import path from "node:path";
import { DATA_DIR } from "../config.js";

/**
 * Cursor Agent CLI（官方 `agent` / `cursor-agent`）
 *
 * 非交互打印：`agent -p` 默认即可写文件/跑命令（可执行）。
 * 不要加 `--mode ask`：Ask 只读，模型常回「当前是 Ask 模式，我不能改」——对话里看不到真实产物。
 *
 * 默认：agent -p --output-format text --trust --force --workspace <空工作区> "<prompt>"
 * 安装：curl https://cursor.com/install -fsS | bash
 * 登录：agent login 或设置 CURSOR_API_KEY
 */
export const CURSOR_DEFAULT = {
  command: "agent",
  // --force：非交互时自动允许工具，避免卡在审批；产物仍要求打到 stdout（见 scratch README）
  args: ["-p", "--output-format", "text", "--trust", "--force"],
  promptViaStdin: false,
};

/** 去掉已保存配置里的 `--mode ask|plan`，避免一直卡在只读 */
export function sanitizeCursorArgs(args: string[]): string[] {
  const next: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--mode" || a === "-m") {
      const val = String(args[i + 1] || "").toLowerCase();
      if (val === "ask" || val === "plan") {
        i += 1;
        continue;
      }
    }
    if (a === "--plan") continue;
    if (/^--mode=(ask|plan)$/i.test(a)) continue;
    next.push(a);
  }
  if (!next.includes("-p") && !next.includes("--print")) {
    next.unshift("-p");
  }
  if (!next.includes("--force") && !next.includes("--yolo")) {
    next.push("--force");
  }
  if (!next.includes("--trust")) {
    next.push("--trust");
  }
  return next;
}

/** 空工作区：避免 Agent 去扫 / 改 PM Design 源码；可执行但只动 scratch */
export function getCursorScratchWorkspace(): string {
  const dir = path.join(DATA_DIR, "cursor-agent-workspace");
  fs.mkdirSync(dir, { recursive: true });
  const readme = path.join(dir, "README.md");
  fs.writeFileSync(
    readme,
    [
      "# PM Design · Cursor Agent 工作区",
      "",
      "你在 **可执行** 模式（非 Ask）。可以读写本目录、跑命令。",
      "",
      "## 必须遵守",
      "1. **不要**去改 PM Design 安装目录或其它项目源码。",
      "2. 最终答案必须打印到标准输出（用户对话框要看到原文）。",
      "3. 需要落库的产物：按 Host 提示词用 `<artifact type=\"…\">…</artifact>` **写在回复正文里**。",
      "4. **禁止**回复「当前是 Ask 模式，我不能直接改…」——你不是 Ask；请直接输出产物。",
      "5. 若使用了工具，仍要把完整最终稿再打印一遍到 stdout。",
      "",
    ].join("\n"),
    "utf8",
  );
  return dir;
}

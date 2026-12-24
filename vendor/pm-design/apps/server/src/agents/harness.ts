import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getLocalAgentEnv } from "./localPath.js";
import { DATA_DIR, ROOT } from "../config.js";

/** Reuse the pinned npm cache without downloading or running npx during detection. */
export function findCachedHarness(home = os.homedir()): string[] {
  const root = path.join(home, ".npm", "_npx");
  try {
    return fs.readdirSync(root).flatMap(entry => {
      const modules = path.join(root, entry, "node_modules");
      try {
        const pkg = JSON.parse(fs.readFileSync(path.join(modules, "@deepseek-ai/dsh/package.json"), "utf8"));
        if (pkg.version !== "0.2.2-rc.1") return [];
        const bin = path.join(modules, ".bin", process.platform === "win32" ? "dsh.cmd" : "dsh");
        return fs.existsSync(bin) ? [bin] : [];
      } catch { return []; }
    });
  } catch { return []; }
}

/** Source-edit requests receive the existing per-run workspace; chat stays out of app source. */
export function harnessWorkspace(cwd?: string): string {
  if (cwd) return cwd;
  const directory = path.join(DATA_DIR, "harness-workspaces");
  fs.mkdirSync(directory, { recursive: true });
  return fs.mkdtempSync(path.join(directory, "chat-"));
}

/** Read only the key, never execute shell content or copy unrelated secrets. */
export function harnessEnvironment(home = process.env.DSH_HOME || path.join(os.homedir(), ".dsh")): Record<string,string> {
  if (process.env.PM_DESIGN_HARNESS_API_KEY?.trim()) return { DEEPSEEK_API_KEY: process.env.PM_DESIGN_HARNESS_API_KEY.trim() };
  try {
    const lines = fs.readFileSync(path.join(home, ".env"), "utf8").split(/\r?\n/);
    let key = "";
    for (const line of lines) {
      const match = line.match(/^\s*(?:export\s+)?DEEPSEEK_API_KEY\s*=\s*(.*?)\s*$/);
      if (!match) continue;
      const value = match[1];
      key = /^(['"]).*\1$/.test(value) ? value.slice(1, -1) : value.replace(/\s+#.*$/, "").trim();
    }
    return key ? { DEEPSEEK_API_KEY: key } : {};
  } catch { return {}; }
}

export const HARNESS_MODELS = [
  { id: "deepseek-flash", label: "DeepSeek V4.1 Flash", provider: "deepseek-official" },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", provider: "deepseek-official" },
];

export function harnessProcessEnv(): NodeJS.ProcessEnv {
  const env = getLocalAgentEnv(harnessEnvironment());
  const candidates = [process.env.PM_DESIGN_HARNESS_NODE,
    path.join(ROOT, "harness-node", process.platform === "win32" ? "node.exe" : "bin/node"),
    path.join(ROOT, "release", "node-cache", `extract-node-v24.11.1-${process.platform}-${process.arch}`, `node-v24.11.1-${process.platform}-${process.arch}`, process.platform === "win32" ? "node.exe" : "bin/node")];
  const node = candidates.find(candidate => candidate && fs.existsSync(candidate));
  if (node) env.PATH = path.dirname(node) + path.delimiter + env.PATH;
  return env;
}

/** A per-task overlay selects the model without mutating the user's Harness settings. */
export function harnessModelArgs(args: string[], model: string, reasoningEffort: "low" | "high" = "low"): string[] {
  if (!model) return args;
  if (!HARNESS_MODELS.some(item => item.id === model)) throw new Error("不支持的 Harness 模型：" + model);
  const dir = path.join(DATA_DIR, "harness-models");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, model + "." + reasoningEffort + ".json");
  fs.writeFileSync(file, JSON.stringify([{ id: "agent-default-model", config: { provider: "deepseek-official", model, reasoningEffort } }]), { mode: 0o600 });
  return ["--patch", file, ...args];
}

import fs from "node:fs";
import { CODEBUDDY_DEFAULT } from "./codebuddy.js";
import { AGENT_SETTINGS_PATH, DATA_DIR } from "../config.js";
import { CURSOR_DEFAULT, sanitizeCursorArgs } from "./cursor.js";
import { ensureOpenClawTargetArg, OPENCLAW_DEFAULT } from "./openclaw.js";

export type AgentId =
  | "xiaop"
  | "hermes"
  | "deepseek"
  | "kimi"
  | "glm"
  | "qwen"
  | "codex"
  | "harness"
  | "codebuddy"
  | "cursor"
  | "openclaw"
  | "demo";

export type AgentCommandConfig = {
  command: string;
  args: string[];
  /** 若为 true，把完整 prompt 写入 stdin；否则作为最后一个参数 */
  promptViaStdin: boolean;
  /** 选用的模型 ID；空则使用 CLI 当前默认 */
  model?: string;
};

export type AgentSettings = {
  xiaop: AgentCommandConfig;
  hermes: AgentCommandConfig;
  deepseek: AgentCommandConfig;
  kimi: AgentCommandConfig;
  glm: AgentCommandConfig;
  qwen: AgentCommandConfig;
  codex: AgentCommandConfig;
  harness: AgentCommandConfig;
  codebuddy: AgentCommandConfig;
  cursor: AgentCommandConfig;
  openclaw: AgentCommandConfig;
  defaultAgent: AgentId;
  lastError: string;
};

const DEFAULTS: AgentSettings = {
  xiaop:{command:"",args:[],promptViaStdin:false,model:""},
  hermes: {
    // 非交互：hermes chat -q "<prompt>" -Q --yolo；max-turns 由 runner 再压低（避免本机 150 回合）
    command: "hermes",
    args: ["chat", "-Q", "--yolo", "--ignore-rules", "--max-turns", "8", "-q"],
    promptViaStdin: false,
    model: "",
  },
  deepseek: {
    // 原生 API 适配器；command/args 仅保留统一设置结构，执行时不会 spawn。
    command: "deepseek-api",
    args: [],
    promptViaStdin: true,
    model: "deepseek-v4-flash",
  },
  codex: {
    // 非交互：codex exec … <prompt>；模型由 runner 注入 -m
    command: "codex",
    args: [
      "exec",
      "--skip-git-repo-check",
      "-s",
      "read-only",
      "--dangerously-bypass-approvals-and-sandbox",
    ],
    promptViaStdin: false,
    model: "",
  },
  kimi: {command:'kimi-api',args:[],promptViaStdin:true,model:'kimi-k3.1-pro'},
  glm: {command:'glm-api',args:[],promptViaStdin:true,model:'glm-4.7'},
  qwen: {command:'qwen-api',args:[],promptViaStdin:true,model:'qwen-plus'},
  harness: { command: "dsh", args: ["--profile", "headless", "--permission-mode", "workspace-write", "--approval-policy", "never"], promptViaStdin: true, model: "" },
  codebuddy: { ...CODEBUDDY_DEFAULT, model: "" },
  cursor: {
    ...CURSOR_DEFAULT,
    model: "",
  },
  openclaw: {
    ...OPENCLAW_DEFAULT,
    model: "",
  },
  defaultAgent: "hermes",
  lastError: "",
};

function mergeAgent(
  base: AgentCommandConfig,
  patch?: Partial<AgentCommandConfig>,
): AgentCommandConfig {
  const merged: AgentCommandConfig = {
    ...base,
    ...(patch || {}),
    model: patch?.model ?? base.model ?? "",
  };
  // Cursor CLI：旧配置若仍带 --mode ask，一律清掉，否则对话只会回「不能改」
  if (/^(agent|cursor-agent)(\.exe)?$/i.test(String(merged.command || ""))) {
    merged.args = sanitizeCursorArgs(
      Array.isArray(merged.args) ? merged.args.map(String) : [...CURSOR_DEFAULT.args],
    );
  }
  if (/^openclaw(?:\.cmd|\.exe)?$/i.test(String(merged.command || ""))) {
    merged.args = ensureOpenClawTargetArg(merged.args);
  }
  return merged;
}

export function loadAgentSettings(): AgentSettings {
  try {
    if (!fs.existsSync(AGENT_SETTINGS_PATH)) return structuredClone(DEFAULTS);
    const raw = JSON.parse(
      fs.readFileSync(AGENT_SETTINGS_PATH, "utf8"),
    ) as Partial<AgentSettings>;
    return {
      ...structuredClone(DEFAULTS),
      ...raw,
      hermes: mergeAgent(DEFAULTS.hermes, raw.hermes),
      deepseek: mergeAgent(DEFAULTS.deepseek, raw.deepseek),
      kimi: mergeAgent(DEFAULTS.kimi, raw.kimi),
      glm: mergeAgent(DEFAULTS.glm, raw.glm),
      qwen: mergeAgent(DEFAULTS.qwen, raw.qwen),
      codex: mergeAgent(DEFAULTS.codex, raw.codex),
      harness: mergeAgent(DEFAULTS.harness, raw.harness),
      codebuddy: mergeAgent(DEFAULTS.codebuddy, raw.codebuddy),
      cursor: mergeAgent(DEFAULTS.cursor, raw.cursor),
      openclaw: mergeAgent(DEFAULTS.openclaw, raw.openclaw),
      xiaop: mergeAgent(DEFAULTS.xiaop, raw.xiaop),
      defaultAgent: (raw.defaultAgent as AgentId) || DEFAULTS.defaultAgent,
    };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

export function saveAgentSettings(patch: Partial<AgentSettings>) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const current = loadAgentSettings();
  const next: AgentSettings = {
    ...current,
    ...patch,
    xiaop: mergeAgent(current.xiaop, patch.xiaop),
    hermes: mergeAgent(current.hermes, patch.hermes),
    deepseek: mergeAgent(current.deepseek, patch.deepseek),
    kimi: mergeAgent(current.kimi, patch.kimi),
    glm: mergeAgent(current.glm, patch.glm),
    qwen: mergeAgent(current.qwen, patch.qwen),
    codex: mergeAgent(current.codex, patch.codex),
    harness: mergeAgent(current.harness, patch.harness),
    codebuddy: mergeAgent(current.codebuddy, patch.codebuddy),
    cursor: mergeAgent(current.cursor, patch.cursor),
    openclaw: mergeAgent(current.openclaw, patch.openclaw),
  };
  if (patch.lastError === undefined) {
    next.lastError = current.lastError;
  }
  fs.writeFileSync(AGENT_SETTINGS_PATH, JSON.stringify(next, null, 2));
  return next;
}

export function setLastError(message: string) {
  saveAgentSettings({ lastError: message });
}

export const CLI_AGENT_IDS: Array<Exclude<AgentId, "demo">> = [
  "hermes",
  "deepseek",
  "kimi",
  "glm",
  "qwen",
  "codex",
  "harness",
  "codebuddy",
  "cursor",
  "openclaw",
];

/** 首页 / 对话可选用的智能体。 */
export const CHAT_CLI_AGENT_IDS = [
  "xiaop",
  "hermes",
  "deepseek",
  "kimi",
  "glm",
  "qwen",
  "codex",
  "harness",
  "codebuddy",
  "cursor",
  "openclaw",
] as const;
export type ChatCliAgentId = (typeof CHAT_CLI_AGENT_IDS)[number];

export function isChatCliAgent(id: string): id is ChatCliAgentId {
  return (CHAT_CLI_AGENT_IDS as readonly string[]).includes(id);
}

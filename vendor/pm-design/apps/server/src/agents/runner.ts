import {agentFailureMessage} from "../../../shared/agentFailureMessage.js";
import {providerFailureMessage} from "./providerFailure.js";
import {stripHermesExecutionChrome} from "../../../shared/hermesExecutionChrome.js";
import { codeBuddyStructuredArgs, codeBuddyWorkspace } from "./codebuddy.js";
import {withToolRecoveryPrompt} from './toolRecoveryPrompt.js';
import {runCodexNativeRpc} from './codexNativeRpc.js';
import path from 'node:path';
import {DATA_DIR} from '../config.js';
import {executionOptimizationEnabled} from '../executionOptimization.js';
import {nativeSessionArgs,managedSessionArgs,type NativeConversation} from './nativeSessionArgs.js';
import {randomUUID} from "node:crypto";
import {mobileXiaopGeneration} from '../mobileXiaopGeneration.js';
import {AgentToolActivity} from './toolActivity.js';
import {isApiProvider} from '../../../shared/apiProviders.js';
import {requestModelFor} from "./requestModel.js";
import {applyReasoningModeArgs,reasoningInstruction,type ReasoningMode} from "./reasoningMode.js";
import {openClawProgressEnv,openClawLocalProgressArgs} from "./openclawProgress.js";
import {StringDecoder} from "node:string_decoder";
import {RuntimeJsonStreamClassifier,cursorStructuredArgs,openClawStructuredArgs} from "./runtimeJsonStream.js";
import { visionWorkingDirectory, visionImageMetrics } from "./visionInvocation.js";
import { explainCodexFailure } from "./codexFailure.js";
import { isTransientAgentNetworkError } from "./transientNetwork.js";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import { harnessWorkspace, harnessModelArgs, harnessProcessEnv } from "./harness.js";
import { demoGenerate } from "../demo.js";
import { extractArtifact, type SkillKind } from "../skills.js";
import { getCursorScratchWorkspace, sanitizeCursorArgs } from "./cursor.js";
import { detectAgents } from "./detect.js";
import { ensureHermesChatHome } from "./hermesHome.js";
import { recoverHermesFinalReply } from "./hermesFinalReply.js";
import {
  HermesReplyClassifier,
  stripHermesReasoning,
  stripHermesControlLines,
} from "./hermesStream.js";
import { getLocalAgentEnv } from "./localPath.js";
import { runDeepSeekGeneration } from "./deepseek.js";
import { CodexJsonStreamClassifier } from "./codexJsonStream.js";
import { loadAgentSettings, setLastError, type AgentId } from "./settings.js";
import { spawnAgentProcess } from "./spawn.js";
import { decodeAgentOutput } from "./outputEncoding.js";
import {
  ensureOpenClawTargetArg,
  ensureOpenClawTimeoutArg,
  openClawSourceWorkspaceArgs,
} from "./openclaw.js";

/** 递归杀掉进程树（Hermes/Codex 常有子进程，只 kill 父进程停不干净） */
function killProcessTree(pid: number, sig: NodeJS.Signals = "SIGKILL") {
  if (!pid || pid <= 0) return;
  if (process.platform === "win32") {
    try {
      spawn("taskkill", ["/pid", String(pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } catch {
      /* ignore */
    }
    return;
  }
  // 优先杀整个进程组（spawn detached 时 pid 即组长）
  try {
    process.kill(-pid, sig);
  } catch {
    /* 可能不是组长，继续按树杀 */
  }
  try {
    const out = execFileSync("pgrep", ["-P", String(pid)], {
      encoding: "utf8",
    });
    for (const line of out.split("\n")) {
      const childPid = Number(line.trim());
      if (childPid > 0) killProcessTree(childPid, sig);
    }
  } catch {
    /* 无子进程 */
  }
  try {
    process.kill(pid, sig);
  } catch {
    /* ignore */
  }
}

function isProcessAlive(pid: number | undefined): boolean {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

import {CodexConnectionTracker} from "./codexConnection.js";

export type GenerateEvent =
  | {type:"usage";usage:import("../xiaopUsage.js").TokenUsage;model:string}
  | import("./codexConnection.js").AgentConnectionEvent
  | {type:"tool";tool:import("./hermesStream.js").ToolProgress}
  | { type: "agent_message"; text: string }
  | { type: "delta"; text: string }
  /** Agent 可公开展示的推理摘要（不进助手落库正文） */
  | { type: "thinking"; text: string }
  | { type: "artifact"; content: string; authoritative?: true }
  | { type: "error"; message: string }
  | { type: "session"; sessionId: string }
  /** 子进程尚无输出时的心跳，避免长时间无字看起来像卡死 */
  | { type: "tick"; elapsedSec: number; message?: string }
  | { type: "end"; mode: AgentId };

// Hermes CLI requires an integer budget and treats zero as zero iterations.
// Use the largest exact JS integer so only completion, cancellation or the
// existing wall-clock timeout can stop a PM Design run in practice.
export const HERMES_UNBOUNDED_TURNS = Number.MAX_SAFE_INTEGER;
import { AGENT_GENERATION_TIMEOUT_MS } from "../generationTimeout.js";
export { AGENT_GENERATION_TIMEOUT_MS };
/** @deprecated 使用 AGENT_GENERATION_TIMEOUT_MS。 */
export const HERMES_FREE_PROTOTYPE_TIMEOUT_MS = AGENT_GENERATION_TIMEOUT_MS;
/** 带截图的正式识图/生成回合使用统一时限。 */
export const IMAGE_GENERATION_TIMEOUT_MS = AGENT_GENERATION_TIMEOUT_MS;
/** 原型生成总时限与其它智能体任务一致。 */
export const PROTOTYPE_GENERATION_TIMEOUT_MS = AGENT_GENERATION_TIMEOUT_MS;
/** Codex 直接编辑临时源码与其它正式生成任务使用同一个默认上限。 */
export const CODEX_SOURCE_WORKSPACE_TIMEOUT_MS = AGENT_GENERATION_TIMEOUT_MS;
/** 静默思考不应在统一生成时限之前被看门狗提前中断。 */
export const AGENT_OUTPUT_STALL_TIMEOUT_MS = AGENT_GENERATION_TIMEOUT_MS;
/** 文件停止变化后等待这一小段时间再验收，避免在 Agent 写到一半时误判。 */
export const SOURCE_WORKSPACE_STABLE_MS = 4_000;

export type SourceWorkspaceWatchState = {
  initialSignature: string;
  candidateSignature: string;
  stableSince: number;
  lastValidatedSignature: string;
};

export function observeSourceWorkspaceCandidate(input: {
  state: SourceWorkspaceWatchState;
  signature: string;
  now: number;
  stableMs?: number;
}): { state: SourceWorkspaceWatchState; shouldValidate: boolean } {
  const stableMs = Math.max(500, input.stableMs ?? SOURCE_WORKSPACE_STABLE_MS);
  const signature = String(input.signature || "");
  if (!signature || signature === input.state.initialSignature) {
    return { state: input.state, shouldValidate: false };
  }
  if (signature !== input.state.candidateSignature) {
    return {
      state: {
        ...input.state,
        candidateSignature: signature,
        stableSince: input.now,
        lastValidatedSignature: "",
      },
      shouldValidate: false,
    };
  }
  if (
    input.now - input.state.stableSince < stableMs ||
    input.state.lastValidatedSignature === signature
  ) {
    return { state: input.state, shouldValidate: false };
  }
  return {
    state: { ...input.state, lastValidatedSignature: signature },
    shouldValidate: true,
  };
}

function sourceFileSignature(sourcePath: string, watchPaths: string[] = []): string {
  return [sourcePath, ...watchPaths]
    .map((filePath) => {
      try {
        const stat = fs.statSync(filePath);
        return `${filePath}:${stat.size}:${stat.mtimeMs}`;
      } catch {
        return `${filePath}:missing`;
      }
    })
    .join("|");
}

export function resolveChatGenerationTimeoutMs(input: {
  agent: AgentId;
  directSourceWorkspace: boolean;
  hasImages: boolean;
}): number | undefined {
  return input.hasImages
    ? IMAGE_GENERATION_TIMEOUT_MS
    : AGENT_GENERATION_TIMEOUT_MS;
}

export function resolveAgentStreamMode(input: {
  agent: AgentId;
  streamOnly: boolean;
  directSourceWorkspace: boolean;
}): {
  codexJsonStream: boolean;
  hermesChatStream: boolean;
  parseStdoutIncrementally: boolean;
} {
  return {
    codexJsonStream: input.agent === "codex" && input.streamOnly,
    hermesChatStream: input.agent === "hermes" && input.streamOnly,
    parseStdoutIncrementally: !input.directSourceWorkspace,
  };
}

/**
 * Windows 全局 npm 命令通常经 codex.cmd -> cmd.exe 启动，命令行只有约 8K。
 * PRD/原型上下文远大于该限制，因此 Windows Codex 必须从 stdin 接收 prompt。
 */
export function shouldUseAgentPromptStdin(input: {
  agent: AgentId;
  configured: boolean;
  promptBytes?:number;
  platform?: NodeJS.Platform;
}): boolean {
  return Boolean(
    input.agent === "codebuddy" || input.agent === "harness" || input.configured ||
      (input.agent === "codex" && (input.promptBytes||0)>48*1024) ||
      ((input.platform || process.platform) === "win32" &&
        input.agent === "codex"),
  );
}

/** Codex 官方约定用 `exec -` 明确表示“完整 prompt 来自 stdin”。 */
export function ensureCodexStdinPromptArg(input: {
  agent: AgentId;
  enabled: boolean;
  hasImages: boolean;
  args: string[];
}): string[] {
  if (input.agent !== "codex" || !input.enabled) return input.args;
  if (input.args[input.args.length - 1] === "-") return input.args;
  // --image <FILE>... 是可变参数；先用 -- 结束 option 参数，再给 positional `-`。
  return input.hasImages
    ? [...input.args, "--", "-"]
    : [...input.args, "-"];
}

/**
 * Codex 原型任务的推理档位：局部文字/字段编辑优先快速产出；
 * 截图还原和首次整页生成保留 medium，避免牺牲视觉与结构质量。
 */
export function codexPrototypeReasoningEffort(input: {
  kind: SkillKind;
  brief: string;
  hasImages: boolean;
}): "low" | "medium" | null {
  const scopedEdit =
    /\[form answers\s*[—-]\s*change_scope\]|原型修改范围|改动说明/i.test(
      String(input.brief || ""),
    );
  // 已确认范围的截图修改，正式源码和目标表面都已由 Host 收窄；继续用
  // medium 只会让 Codex 在“识图中”长时间推理。首次截图还原仍保留
  // medium，以免为了速度牺牲整页视觉结构。
  if (input.hasImages) return scopedEdit ? "low" : "medium";
  if (scopedEdit) return "low";
  return input.kind === "prototype" ? "medium" : null;
}

/**
 * Codex JSONL 只会在开启 reasoning summary 后稳定给出可展示的安全摘要。
 * 保留用户显式配置；应用仅在缺省时补 auto，避免 detailed 增加不必要延迟。
 */
export function ensureCodexStreamingReasoningConfig(
  args: string[],
  enabled: boolean,
): string[] {
  if (!enabled || args.some((arg) => arg.includes("model_reasoning_summary"))) {
    return args;
  }
  return [...args, "-c", 'model_reasoning_summary="auto"'];
}

/** 把应用中选定的模型按各 CLI 的真实参数协议注入。 */
export function applyConfiguredAgentModel(
  agent: AgentId,
  args: string[],
  model: string,
  reasoningMode?: "light" | "full",
): string[] {
  const next = [...args];
  const selected = model.trim();
  if (!selected) return next;
  if (agent === "harness") return harnessModelArgs(next, selected, reasoningMode === "full" ? "high" : "low");
  if (agent === "hermes") {
    const chatIdx = next.indexOf("chat");
    if (chatIdx >= 0) next.splice(chatIdx + 1, 0, "-m", selected);
    else next.unshift("-m", selected);
  } else if (agent === "codex") {
    const execIdx = next.indexOf("exec");
    if (execIdx >= 0) next.splice(execIdx + 1, 0, "-m", selected);
    else next.push("-m", selected);
  } else if (agent === "codebuddy") {
    for (let i = next.length - 1; i >= 0; i--) {
      if (next[i].startsWith("--model=")) next.splice(i, 1);
      else if (next[i] === "--model") next.splice(i, 2);
    }
    next.push("--model", selected);
  } else if (agent === "cursor") {
    const promptIdx = next.indexOf("-p");
    if (promptIdx >= 0) next.splice(promptIdx + 1, 0, "--model", selected);
    else next.unshift("--model", selected);
  } else if (agent === "openclaw" && !next.includes("--model")) {
    const messageIdx = next.findIndex(
      (arg) => arg === "--message" || arg === "-m",
    );
    if (messageIdx >= 0) next.splice(messageIdx, 0, "--model", selected);
    else next.push("--model", selected);
  }
  return next;
}

export function shouldAbortStalledAgent(input: {
  emittedUsefulDelta: boolean;
  lastActivityAt: number;
  now: number;
  timeoutMs?: number;
}): boolean {
  return Boolean(
    input.emittedUsefulDelta &&
      input.now - input.lastActivityAt >=
        (input.timeoutMs ?? AGENT_OUTPUT_STALL_TIMEOUT_MS),
  );
}

const SESSION_ID_RE = /session_id:\s*(\S+)/;

export function stripHermesSessionLine(text: string): string {
  return text.replace(/^\s*session_id:\s*\S+\s*\n?/m, "").trimStart();
}

/**
 * 去掉 Hermes/Cursor 工具/技能状态行（会混进「助手回复」刷给用户）。
 * 例：┊ 📚 preparing skill_view… ┊ 📚 skill resource-gantt-board 0.1s
 * 例：🔎 preparing search_files…🔎 grep 人工标识 0.7s📖 read a.md L1-20 0.2s
 * 注意：不要整行删除（同一行后面常有真正对用户的说明）。
 * - 必须带 `u`：🔎 等 emoji 是代理对，无 `u` 时字符类会只吃半个码元。
 * - preparing 名后只吃省略号，不能用 `\S*` / `[^\s…]`：工具常无空格粘正文，会把中文结论吃掉。
 */
export function stripHermesToolChrome(text: string): string {
  let s = stripHermesExecutionChrome(String(text || ""));
  // preparing search_files… / preparing read_file…
  s = s.replace(/┊?\s*[📚🔎📖💻]\s*preparing\s+[\w.-]+(?:…|\.{2,3})?/giu, "");
  s = s.replace(/┊?\s*📚\s*skill\s+[\w.-]+\s*[\d.]*s?/giu, "");
  // 🔎 grep|find … 0.7s（可含中文关键词、正则 |）；以耗时结尾，避免吞掉后面正文
  s = s.replace(
    /┊?\s*🔎\s+(?:grep|find|search_files|glob|rg|ls|list)\b[\s\S]*?\d+\.?\d*s/giu,
    "",
  );
  // 📖 read path L560-679 0.2s
  s = s.replace(
    /┊?\s*📖\s+(?:read|read_file)\b[\s\S]*?\d+\.?\d*s/giu,
    "",
  );
  // 流式半截：末尾还停在「🔎 grep 关键词」尚未带上 0.7s
  s = s.replace(
    /┊?\s*[📚🔎📖💻]\s*(?:preparing\s+[\w.-]+(?:…|\.{2,3})?|(?:skill|grep|find|search_files|glob|rg|ls|list|read|read_file)\b[\s\S]*)$/giu,
    "",
  );
  s = s.replace(/┊/g, "");
  s = s.replace(
    /已按「AI 自由生成」重试（[^）]*）[。.]?\s*/g,
    "",
  );
  s = s.replace(
    /components\s*模式本机解析失败[^\n。]*[。.]?\s*/gi,
    "",
  );
  s = s.replace(/服务端提示改走自由生成[^\n。]*[。.]?\s*/gi, "");
  s = s.replace(/Resume this session with:[\s\S]*$/im, "");
  s = s.replace(/\s*hermes(?:\s+chat)?\s+--resume\s+\S+/gi, "");
  s = s.replace(/\s*Session:\s*\S+/gi, "");
  // Markdown 缩进、代码空格和行尾双空格具有语义，不能当终端噪声压缩。
  return s.trim();
}

/**
 * 去掉 Hermes 非静默模式的终端装饰（Query 回显、横幅、Resume 提示）。
 * 误关 -Q 时整段系统提示会以「Query: …」进 stdout，必须剥掉，否则会当助手回复落库。
 */
export function stripHermesCliChrome(text: string, queryEndMarker = ""): string {
  let s = stripHermesSessionLine(String(text || ""));
  s=stripHermesControlLines(s);
  const queryMatch = s.match(/^\s*Query:\s*/m);
  if (queryMatch && queryMatch.index != null) {
    const fromQuery = s.slice(queryMatch.index);
    const cutRel = findPastHermesQuery(fromQuery, 0, queryEndMarker);
    // findPastHermesQuery 对「已含 Query:」的串返回相对整段的切点；这里 fromQuery 已从 Query 起
    if (cutRel > 0) {
      s = s.slice(0, queryMatch.index) + fromQuery.slice(cutRel);
    } else {
      const looksLikePromptEcho =
        /你是资深产品设计 Agent|固定流水线|OD_CHAT|【项目完成情况摘要】/i.test(
          fromQuery.slice(0, 4000),
        );
      if (queryEndMarker || looksLikePromptEcho) s = s.slice(0, queryMatch.index);
      else s = s.replace(/^\s*Query:\s*.*$/m, "");
    }
  }
  s = s.replace(/^\s*Initializing agent\.\.\.\s*$/gim, "");
  s = s.replace(/^\s*─{5,}\s*$/gm, "");
  s = s.replace(/^╭[^\n]*\n?/gm, "");
  s = s.replace(/^╰[^\n]*\n?/gm, "");
  s = s.replace(/^│\s?/gm, "");
  s = s.replace(/Resume this session with:[\s\S]*$/im, "");
  // 新版 Hermes 常把续聊命令直接粘在正文末尾，且无「Resume this session」前缀；
  // 还可能把 Session: 粘在 session id 后：…1b8f8bSession: 1b8f8b
  s = s.replace(/\s*hermes(?:\s+chat)?\s+--resume\s+\S+/gi, "");
  s = s.replace(/\s*Session:\s*\S+/gi, "");
  s = s.replace(/^\s*Duration:\s*.*$/gim, "");
  s = s.replace(/^\s*Messages?:\s*.*$/gim, "");
  // 长原型常被塞进 Reasoning 框：先救出 artifact，再剥思考，避免「对话框看见了、原型区没回填」
  const salvagedArts = extractArtifactTags(s);
  s = stripHermesReasoning(s);
  s = stripHermesToolChrome(s);
  if (salvagedArts && !/<artifact\b/i.test(s)) {
    s = `${s.trim()}\n\n${salvagedArts}`.trim();
  }
  return s;
}

/** 抽出原文中的 <artifact>…</artifact>（含被包在 Reasoning 里的） */
export function extractArtifactTags(text: string): string {
  const blocks: string[] = [];
  const re = /<artifact\b[^>]*>[\s\S]*?<\/artifact>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(String(text || "")))) {
    blocks.push(m[0].trim());
  }
  return blocks.join("\n\n");
}

/**
 * 定位 Hermes 非静默输出中「Query: 提示词」结束、真实回复开始的位置。
 * 重要：系统提示词里大量含 `<artifact>` / `<html>`，绝不能当 Query 结束标记，
 * 否则会把规则原文当成「流式回复」刷给用户。
 */
export function findPastHermesQuery(
  buf: string,
  promptCharsHint = 0,
  queryEndMarker = "",
): number {
  const text = String(buf || "");
  const qMatch = text.match(/Query:\s*/i);
  if (!qMatch || qMatch.index == null) {
    // A chunk can end inside "Query:" or before the terminal banner.
    if (queryEndMarker) return -1;
    return 0;
  }
  const fromQ = text.slice(qMatch.index);
  if (queryEndMarker) {
    const end = fromQ.indexOf(queryEndMarker);
    return end < 0 ? -1 : qMatch.index + end + queryEndMarker.length;
  }
  // 只认 Hermes 终端装饰
  const markers = [
    /\nInitializing agent\.\.\./i,
    /\n╭/,
    /\n─{5,}/,
    /\nSession:\s/i,
    /\nResume this session/i,
  ];
  let best = -1;
  for (const re of markers) {
    const m = fromQ.match(re);
    if (m?.index != null && m.index > 0 && (best < 0 || m.index < best)) {
      best = m.index;
    }
  }
  if (best >= 0) return qMatch.index + best;

  // Never guess a protocol boundary from character count or blank lines.
  void promptCharsHint;

  return -1;
}

/** 是否像把系统/补丁规则原文回显给用户 */
export function looksLikeInstructionEcho(text: string): boolean {
  const s = String(text || "").trim();
  if (!s) return false;
  const head = s.slice(0, 800);
  if (/你是资深产品设计 Agent|固定流水线（必须遵守）|【项目完成情况摘要】/.test(head)) {
    return true;
  }
  if (
    /禁止完整 HTML 文档|服务端会把片段合并进现有原型|禁止复述/.test(head) &&
    !/<(?:section|div|button|table|artifact)\b/i.test(s.slice(0, 2000))
  ) {
    return true;
  }
  return false;
}

/**
 * 打招呼 / 极短随口问：不该拉全量 PRD/原型、也不该跑多轮工具。
 * 例：「在吗」「你好」「hi」
 */
export function isLightweightChatBrief(userText: string): boolean {
  const t = String(userText || "").trim();
  if (!t || t.startsWith("[")) return false;
  if (
    /^(在吗|在不在|在嘛|在么|你好呀?|您好|嗨|哈喽|早啊?|晚上好|hi+|hello|hey|ping|测试一下?|嗯嗯?)[\s.!！？?。…]*$/i.test(
      t,
    )
  ) {
    return true;
  }
  if (
    t.length <= 16 &&
    !/改|修|增|加|删|去掉|去除|移除|撤掉|清除|拿掉|不需要|不要|别显示|筛|按钮|颜色|列表|弹窗|原型|PRD|prd|需求|生成|表单|页面|影响范围|排期|甘特|画|做成|呈现|展示|确认|继续/.test(
      t,
    )
  ) {
    return true;
  }
  return false;
}

/**
 * 是否「AI 自由生成 HTML」（不是系统组件 JSON 模式）。
 * 必须只扫用户本轮 Brief / 用户消息，禁止扫含 OD_CHAT_SYSTEM 的完整 prompt。
 * 且勿用松散的 `generationMode=free` / `proto_only`：系统说明里也有这些字样。
 */
export function looksLikeFreeHtmlPrototypePrompt(
  userText: string,
  kind?: SkillKind,
): boolean {
  const p = String(userText || "");
  if (!p.trim()) return false;
  // 点选局部改是 prototype-patch，不是整页自由 HTML；勿套 free 的 max-turns=1
  if (/^\s*\[patch\s*[—\-]\s*prototype\]/i.test(p)) return false;
  // 与 prototypeGenerationMode.formatGenerationModeLine / 点选降级文案对齐
  if (/【生成模式】\s*(?:generationMode\s*=\s*)?free\b/i.test(p)) return true;
  if (/【生成模式：AI自由生成】/.test(p)) return true;
  // generationMode=free（AI自由生成）— 括号标签；排除系统说明「free：可直接…」
  if (/generationMode\s*=\s*free\s*[（(]/i.test(p)) return true;
  if (/生成模式[：:]\s*(?:free|AI自由生成|自由生成)\b/i.test(p)) return true;
  // 勿用 proto_only / 只需画原型：那是流水线选项，且出现在系统提示词里
  if (
    kind === "prototype" &&
    /自由画原型|请直接输出完整\s*(?:可交互)?\s*HTML/i.test(p) &&
    !/generationMode\s*=\s*(?:components|library)\b/i.test(p)
  ) {
    return true;
  }
  return false;
}

/** 给 Hermes 注入/覆盖 --max-turns，避免本机配置的有限预算提前中断任务 */
export function ensureHermesMaxTurns(
  args: string[],
  maxTurns: number,
): string[] {
  const next = [...args];
  const idx = next.findIndex(
    (a) => a === "--max-turns" || a.startsWith("--max-turns="),
  );
  if (idx >= 0) {
    if (next[idx].startsWith("--max-turns=")) {
      next[idx] = `--max-turns=${maxTurns}`;
    } else {
      next[idx + 1] = String(maxTurns);
    }
    return next;
  }
  // 插在 -q 之前，避免被 query 吞掉
  const qIdx = next.indexOf("-q");
  const inject = ["--max-turns", String(maxTurns)];
  if (qIdx >= 0) next.splice(qIdx, 0, ...inject);
  else next.push(...inject);
  return next;
}

/**
 * 自由 HTML：限制 toolset 为 clarify、不额外限制回合数。
 * 轻量寒暄同理。
 * 带参考图时禁止当轻量聊：DeepSeek 等需 vision_analyze 工具回合才能识图。
 * @param userBrief 用户本轮消息（勿传拼好的 system+skill 全量 prompt）
 */
export function configureHermesArgsForPrompt(
  args: string[],
  userBrief: string,
  kind: SkillKind,
  opts?: {
    hasImages?: boolean;
    classifyOnly?: boolean;
    directSourceWorkspace?: boolean;
  },
): { args: string[]; freeHtml: boolean; maxTurns: number; lightChat: boolean } {
  // 文件级原型交付必须保留 read/write 工具回合，不能沿用旧的
  // “自由 HTML 只允许 clarify + 1 turn”策略。
  const freeHtml =
    !opts?.directSourceWorkspace &&
    looksLikeFreeHtmlPrototypePrompt(userBrief, kind);
  const hasImages = Boolean(opts?.hasImages);
  const classifyOnly = Boolean(opts?.classifyOnly);
  const lightChat =
    !opts?.directSourceWorkspace &&
    !freeHtml &&
    !hasImages &&
    (classifyOnly ||
      isLightweightChatBrief(userBrief) ||
      userBrief.trim() === "[pm-intent-classify]");
  let next = [...args];
  if (freeHtml || lightChat) {
    const tIdx = next.findIndex((a) => a === "-t" || a === "--toolsets");
    if (tIdx >= 0) {
      if (next[tIdx].startsWith("--toolsets=")) {
        next[tIdx] = "--toolsets=clarify";
      } else {
        next[tIdx + 1] = "clarify";
      }
    } else {
      const qIdx = next.indexOf("-q");
      const inject = ["-t", "clarify"];
      if (qIdx >= 0) next.splice(qIdx, 0, ...inject);
      else next.push(...inject);
    }
    const turns =
      freeHtml && !classifyOnly
        ? HERMES_UNBOUNDED_TURNS
        : HERMES_UNBOUNDED_TURNS;
    next = ensureHermesMaxTurns(next, turns);
    return {
      args: next,
      freeHtml: freeHtml && !classifyOnly,
      lightChat,
      maxTurns: turns,
    };
  }
  // 识图至少要留出 vision_analyze 工具回合
  const turns = opts?.directSourceWorkspace
    ? HERMES_UNBOUNDED_TURNS
    : hasImages
      ? Math.max(HERMES_UNBOUNDED_TURNS, 12)
      : HERMES_UNBOUNDED_TURNS;
  next = ensureHermesMaxTurns(next, turns);
  return {
    args: next,
    freeHtml: false,
    lightChat: false,
    maxTurns: turns,
  };
}

export async function* runGeneration(opts: {
  reasoningMode?: ReasoningMode;
  fastEdit?: boolean;
  agent: AgentId;
  /** 仅覆盖本次调用的模型，不修改账号级 Agent 设置。 */
  model?: string;
  kind: SkillKind;
  prompt: string;
  brief: string;
  /** 对话模式：允许无 <artifact>（例如只出 question-form） */
  streamOnly?: boolean;
  /** 续聊已有 Hermes 会话（配合 --resume） */
  hermesSessionId?: string | null;
  nativeConversation?: NativeConversation;
  managedChat?: boolean;
  structuredUi?: boolean;
  /** 子进程工作目录（知识库直连模式） */
  cwd?: string | null;
  /** Agent 通过 cwd 中的 prototype.html 交付，不从 stdout 解析正式源码。 */
  directSourceWorkspace?: boolean;
  /** 联合修改时允许并要求工作区中的 PRD.md 同步更新。 */
  directSourceRequiresPrd?: boolean;
  /** Caller-confirmed experimental cohort; a global switch alone never shortens complex runs. */
  optimizedSourceCompletion?: boolean;
  executionImpactPlanning?: boolean;
  /**
   * Agent 正常退出后由 Host 验收最终源码。绝不因文件暂时稳定提前终止生成。
   */
  directSourceCompletion?: {
    sourcePath: string;
    watchPaths?: string[];
    validate: () => boolean;
    stableMs?: number;
  };
  /** 超时毫秒；超时后杀掉子进程并报错（图片识图等长任务建议设置） */
  timeoutMs?: number;
  inactivityTimeoutMs?:number;
  /** 显式附带图片（Codex/Hermes 的 --image），比只写路径可靠得多 */
  imagePaths?: string[];
  /** 客户端取消 / 断开时中止生成并杀掉 CLI 子进程 */
  signal?: AbortSignal;
  /** 意图分类：1 回合 + clarify，禁止 resume */
  classifyOnly?: boolean;
  /** 演示模式：附带需求清单 / PRD / 原型识别 以便按影响范围拆分 */
  related?: {
    requirements?: string;
    prd?: string;
    prototypeDigest?: string;
    scopeBrief?: string;
    scopeTitles?: string[];
  };
}): AsyncGenerator<GenerateEvent> {
  // HARNESS_MODEL_ONLY
  throw new Error('此插件的 AI 任务由 DeepSeek Harness 执行，请使用 Harness 对话');

  const {
    agent,
    kind,
    prompt,
    brief,
    streamOnly,
    hermesSessionId,
    cwd,
    directSourceWorkspace,
    directSourceRequiresPrd,
    directSourceCompletion,
    related,
    timeoutMs,
    imagePaths,
    signal,
    classifyOnly,
  } = opts;
  const effectiveTimeoutMs =
    timeoutMs === undefined && !classifyOnly
      ? AGENT_GENERATION_TIMEOUT_MS
      : timeoutMs;
  const stallTimeoutMs = AGENT_OUTPUT_STALL_TIMEOUT_MS;

  if (signal?.aborted) {
    yield { type: "error", message: "已取消生成" };
    yield { type: "end", mode: agent };
    return;
  }

  if (agent === "demo") {
    const wrapped = demoGenerate(kind, brief, related);
    const content = extractArtifact(wrapped) || wrapped;
    // 模拟流式（块大一点、间隔短一点，避免拖慢体感）
    const chunk = 280;
    for (let i = 0; i < content.length; i += chunk) {
      if (signal?.aborted) {
        yield { type: "error", message: "已取消生成" };
        yield { type: "end", mode: "demo" };
        return;
      }
      yield { type: "delta", text: content.slice(i, i + chunk) };
      if (i + chunk < content.length) await sleep(4);
    }
    yield { type: "artifact", content };
    yield { type: "end", mode: "demo" };
    return;
  }

  if(agent==='xiaop'){
    const {xiaopAgentGeneration}=await import('../xiaopAgentGeneration.js');
    yield* xiaopAgentGeneration({prompt,model:opts.model||requestModelFor(agent),kind:opts.kind,signal,timeoutMs:effectiveTimeoutMs,imagePaths:opts.imagePaths});return;
  }
  if(process.env.PM_MOBILE_AI_EXECUTOR==='1'){
    if(agent!=='hermes'){yield {type:'error',message:'移动端仅支持平台小P'};yield {type:'end',mode:agent};return;}
    yield* mobileXiaopGeneration(prompt+(opts.reasoningMode?"\n\n"+reasoningInstruction(opts.reasoningMode):""),signal,effectiveTimeoutMs);return;
  }
  // 走短时缓存；同一次 chat 请求里不会再完整探测一遍 CLI
  const detected = await detectAgents(false, agent);
  const info = detected.find((d) => d.id === agent);
  if (!info?.available) {
    const message = `${info?.label || agent} 未检测到，请先安装或改用演示模式`;
    setLastError(message);
    yield { type: "error", message };
    yield { type: "end", mode: agent };
    return;
  }

  const settings = loadAgentSettings();
  const cfg = settings[agent];
  if (
    (isApiProvider(agent) || agent === "codebuddy" || agent === "harness" || agent === "codex" || agent === "cursor") &&
    info.authOk === false
  ) {
    const message =
      info.authHint ||
      (agent === "cursor"
        ? "Cursor 未登录。请在终端运行：agent login（或设置 CURSOR_API_KEY）"
        : "Codex 未登录。请在终端运行 codex login 后再试。");
    setLastError(message);
    yield { type: "error", message };
    yield { type: "end", mode: agent };
    return;
  }

  if (isApiProvider(agent)) {
    for await (const event of runDeepSeekGeneration({
      provider: agent,
      allowReasoningArtifacts:!(opts.structuredUi||kind==='prototype'),
      prompt: opts.structuredUi ? prompt : directSourceWorkspace ? prompt + (opts.reasoningMode ? "\n\n"+reasoningInstruction(opts.reasoningMode) : "") : classifyOnly ? prompt : ((agent==='kimi' && (opts.reasoningMode||'light')==='light') ? "【轻量】不要长篇推理。一句话后按本轮协议输出。根据本轮需求判断样式、内容、增删节点与交互改动，只修改授权目标，保留无关内容。\n\n" : "") + prompt + (agent==='kimi'?"\n\n"+reasoningInstruction(opts.reasoningMode||'light'):"") + "\n\n【PM Design API 执行约定】你负责基于本轮提供的正式文档和 canonical source 生成修改产物，PM Design 负责校验并提交到数据库；无需也不应请求本地文件写权限。已提供底稿和授权目标时，不要以‘没有文件工具/不能直接修改文件’拒绝修改。严格使用本轮指定的 artifact 或 prototype-operations 协议，只修改授权范围；不要仅描述修改计划，不要声称已保存。缺少必要底稿时明确说明缺少的内容，不编造修改结果。" + (agent!=="kimi" && opts.reasoningMode ? "\n\n"+reasoningInstruction(opts.reasoningMode) : ""),
      model: (opts.model ?? requestModelFor(agent) ?? cfg.model ?? "").trim(),
      sourceWorkspace: directSourceWorkspace && cwd ? {root:cwd,requirePrdUpdate:opts.directSourceRequiresPrd,allowExecutionPlan:opts.executionImpactPlanning} : undefined,
      streamOnly,
      classifyOnly,
      fastEdit: opts.fastEdit,
      reasoningMode: opts.reasoningMode,
      imagePaths,
      signal,
      timeoutMs: effectiveTimeoutMs,
    })) {
      if (event.type === "error") setLastError(event.message);
      yield event;
    }
    return;
  }

  if(agent==='codex'&&opts.nativeConversation){
    yield* runCodexNativeRpc({command:info.path||cfg.command,args:cfg.args,conversation:opts.nativeConversation,model:opts.model??requestModelFor(agent)??cfg.model,prompt,imagePaths,signal,timeoutMs:effectiveTimeoutMs,reasoningMode:opts.reasoningMode,readOnly:opts.structuredUi,idleTimeoutMs:opts.inactivityTimeoutMs});return;
  }
  let args = [...cfg.args];
  if (agent === "openclaw") {
    args = directSourceWorkspace && cwd
      ? openClawSourceWorkspaceArgs(cwd, effectiveTimeoutMs)
      : ensureOpenClawTimeoutArg(ensureOpenClawTargetArg(args), effectiveTimeoutMs);
  }
  // 文件源码模式的正式产物只认 prototype.html。不要再让 Codex/Hermes
  // 为“展示思考过程”开启 JSON/TUI 流式输出；这些 stdout 不参与交付，
  // 却会被拆成大量小块排队和节流，甚至在源码已验收后继续拖慢结束。
  const streamMode = resolveAgentStreamMode({
    agent,
    streamOnly: Boolean(streamOnly),
    directSourceWorkspace: Boolean(directSourceWorkspace),
  });
  const codexJsonStream = streamMode.codexJsonStream;
  if (codexJsonStream && !args.includes("--json")) args.push("--json");
  args = ensureCodexStreamingReasoningConfig(args, codexJsonStream);
  // 仅当用户在本应用里显式选了模型时才注入，避免覆盖 CLI 默认配置导致鉴权错乱
  const model = (opts.model ?? requestModelFor(agent) ?? cfg.model ?? "").trim() || (agent === "harness" ? "deepseek-flash" : "");
  args = applyConfiguredAgentModel(agent, args, model, opts.reasoningMode);
  let promptText = (directSourceWorkspace ? withToolRecoveryPrompt(prompt) : prompt) + (opts.reasoningMode ? "\n\n" + reasoningInstruction(opts.reasoningMode) : "");
  const hermesQueryEndMarker = agent === "hermes" && streamMode.hermesChatStream
    ? "PM_INPUT_END_" + randomUUID().replaceAll("-", "") : "";
  if (hermesQueryEndMarker) promptText += "\n\n" + hermesQueryEndMarker + "\n";
  if(agent==='codex'&&streamOnly&&!classifyOnly){
    promptText += "\n\n【执行进度】对需要工具或多个步骤的任务，在开始执行前简短说明当前计划；关键工具完成或进入下一阶段时，用公开进度消息简短说明已完成事项和下一步。只报告真实行动，不重复固定状态，不输出私密推理或整段源码。简单问答可直接回答。最终结果仍遵守原有交付格式。";
  }
  // 识图路径先算好：后面禁 resume / 禁轻量工具集都依赖它
  const images = (imagePaths || [])
    .map((p) => String(p || "").trim())
    .filter(Boolean);
  // 原型任务显式限制推理档位，避免继承用户 Codex 的 high/xhigh 配置后
  // 在局部文字修改上长时间只思考、不输出。截图/整页保持 medium，外科编辑用 low。
  const codexReasoningEffort = codexPrototypeReasoningEffort({
    kind,
    brief,
    hasImages: images.length > 0,
  });
  if (
    agent === "codex" &&
    codexReasoningEffort &&
    !args.some((arg) => arg.includes("model_reasoning_effort"))
  ) {
    args.push(
      "-c",
      `model_reasoning_effort="${codexReasoningEffort}"`,
    );
  }
  // 自由画 HTML / 带图：不要 --resume 旧会话（续聊易丢图或挂着工具状态）
  // 判定只用 brief（用户消息），全量 prompt 含系统词条会误判
  const freeHtmlPrompt =
    agent === "hermes" &&
    !classifyOnly &&
    looksLikeFreeHtmlPrototypePrompt(brief, kind);
  if (
    agent === "hermes" &&
    hermesSessionId &&
    !freeHtmlPrompt &&
    !images.length &&
    !classifyOnly && !opts.nativeConversation && !opts.managedChat
  ) {
    args.push("--resume", hermesSessionId);
  }
  // Hermes：自由 HTML 禁工具；所有对话不按轮数提前截断；带图时保留识图工具回合
  let hermesMaxTurns = HERMES_UNBOUNDED_TURNS;
  if (agent === "hermes") {
    const tuned = configureHermesArgsForPrompt(args, brief, kind, {
      hasImages: images.length > 0,
      classifyOnly: Boolean(classifyOnly),
      directSourceWorkspace: Boolean(directSourceWorkspace),
    });
    args = tuned.args;
    hermesMaxTurns = tuned.maxTurns;
  }
  // Hermes 对话（streamOnly）：去掉 -Q，才能边想边吐 Reasoning；
  // 用临时 HERMES_HOME 打开 show_reasoning，不改用户自己的 config。
  // 非对话生成仍用 -Q，避免 Query 整段刷屏。
  const hermesChatStream = streamMode.hermesChatStream;
  if (agent === "hermes" && !hermesChatStream) {
    if (!args.includes("-Q") && !args.includes("--quiet")) {
      const qIdx = args.indexOf("-q");
      if (qIdx >= 0) args.splice(qIdx, 0, "-Q");
      else args.push("-Q");
    }
  } else if (hermesChatStream) {
    // 显式去掉 -Q / --quiet，保证走 cli.chat 流式路径
    for (const flag of ["-Q", "--quiet"] as const) {
      const i = args.indexOf(flag);
      if (i >= 0) args.splice(i, 1);
    }
  }
  // 识图：必须用 CLI 的 --image 显式附带，只写路径模型经常「看不见」
  if (images.length && agent === "hermes") {
    // Hermes：-q 后面必须紧跟 prompt；--image 要放在 -q 之前
    // 错误示例：hermes chat -q --image x.png "你好" → -q 会吃掉 --image
    const qIdx = args.indexOf("-q");
    const inject: string[] = [];
    for (const img of images) inject.push("--image", img);
    if (qIdx >= 0) args.splice(qIdx, 0, ...inject);
    else args.push(...inject);
  } else if (images.length && agent === "codex") {
    for (const img of images) {
      args.push("--image", img);
    }
  } else if (images.length && agent === "cursor") {
    // Cursor CLI：在 prompt 里写路径；可执行模式下会自行读取
    promptText += `\n\n【参考图：请读取下列本地图片】\n${images
      .map((p) => `- ${p}`)
      .join("\n")}`;
  }

  // Cursor：普通聊天固定空工作区；原型源码模式则只授权本轮隔离目录。
  let runCwd = visionWorkingDirectory(agent, images, cwd || undefined);
  if (agent === "codex" && images.length && !cwd && !args.includes("--skip-git-repo-check")) {
    args.push("--skip-git-repo-check");
  }
  if (agent === "codebuddy") runCwd = opts.nativeConversation?.workspace || codeBuddyWorkspace(cwd || undefined);
  if (agent === "harness") runCwd = opts.nativeConversation?.workspace || harnessWorkspace(cwd || undefined);
  if (agent === "cursor") {
    args = sanitizeCursorArgs(args);
    const scratch = directSourceWorkspace && cwd
      ? cwd
      : getCursorScratchWorkspace();
    const wIdx = args.indexOf("--workspace");
    if (wIdx >= 0) {
      args[wIdx + 1] = scratch;
    } else {
      const pIdx = args.indexOf("-p");
      if (pIdx >= 0) args.splice(pIdx + 1, 0, "--workspace", scratch);
      else args.unshift("--workspace", scratch);
    }
    runCwd = scratch;
    promptText += directSourceWorkspace
      ? [
          "",
          "【Cursor 执行约束】",
          "- 你不是 Ask 模式，可以执行工具。",
          directSourceRequiresPrd
            ? "- 只允许修改当前 workspace 中的 prototype.html 与 PRD.md；两份文件都必须完成。"
            : "- 只允许修改当前 workspace 中的 prototype.html。",
          ...(opts.executionImpactPlanning?["- 本轮另允许读写辅助 execution-plan.json，必须按执行计划协议判断；TASK.md 只读。"]:[]),
          "- 正式产物以文件为准，最终回复不要粘贴 artifact、HTML 或 Markdown 正文。",
        ].join("\n")
      : [
          "",
          "【Cursor 执行约束】",
          "- 你不是 Ask 模式，可以执行工具；最终答案必须打印到标准输出。",
          "- 禁止回复「当前是 Ask 模式，我不能直接改…」。",
          "- 需要落库的内容必须用 <artifact> 写在回复正文里，不要只写在文件里不打印。",
        ].join("\n");
  }

  if (agent === "codex" && directSourceWorkspace) {
    // 用户设置里历史默认是 read-only；源码工作区只开放本轮 cwd，Codex
    // 仍由其自身 sandbox 约束，不能因此获得 PM Design 仓库写权限。
    const sandboxIndex = args.findIndex((arg) => arg === "-s" || arg === "--sandbox");
    if (sandboxIndex >= 0 && args[sandboxIndex + 1]) {
      args[sandboxIndex + 1] = "workspace-write";
    } else if (!args.some((arg) => /^--sandbox=/.test(arg))) {
      args.push("-s", "workspace-write");
    } else {
      args = args.map((arg) =>
        /^--sandbox=/.test(arg) ? "--sandbox=workspace-write" : arg,
      );
    }
  }

  args = applyReasoningModeArgs(agent,args,opts.reasoningMode);
  if(opts.nativeConversation){
    if(!['codex','hermes','openclaw','harness','codebuddy'].includes(agent))throw new Error('当前智能体不支持原生会话');
    args=nativeSessionArgs(agent as 'codex'|'hermes'|'openclaw'|'harness'|'codebuddy',args,opts.nativeConversation);
    runCwd=opts.nativeConversation.workspace;
  }else if(opts.managedChat || (agent==='openclaw'&&!directSourceWorkspace)){
    // Unbound planning/classification/document calls must never inherit the
    // ambient main session. Native chats keep their explicit key above; exec
    // workspaces already own an isolated execution context.
    if(!cwd){const root=path.join(DATA_DIR,'managed-chat-workspaces');fs.mkdirSync(root,{recursive:true});runCwd=fs.mkdtempSync(path.join(root,'chat-'));}
    args=managedSessionArgs(agent,args,runCwd||cwd||'',randomUUID());
  }
  if(agent==="harness"&&!args.includes("--json"))args.push("--json");
  if(agent==="codebuddy")args=codeBuddyStructuredArgs(args);
  if(agent==="cursor")args=cursorStructuredArgs(args);
  if(agent==="openclaw")args=openClawStructuredArgs(openClawLocalProgressArgs(info.path || cfg.command,args));
  const promptViaStdin = agent === "openclaw" && directSourceWorkspace
    ? true
    : shouldUseAgentPromptStdin({
        agent,
        configured: cfg.promptViaStdin,
        promptBytes:Buffer.byteLength(promptText,"utf8"),
      });
  if (agent === "openclaw" && directSourceWorkspace) {
    args.push("--message-file", "-");
  }
  args = ensureCodexStdinPromptArg({
    agent,
    enabled: promptViaStdin,
    hasImages: images.length > 0,
    args,
  });
  const useHermesContextFile = agent === "hermes" && !promptViaStdin &&
    Buffer.byteLength(promptText, "utf8") > 96 * 1024;
  let hermesContextDirectory: string | undefined;
  if (!promptViaStdin && !useHermesContextFile) {
    // Codex 的 --image <FILE>... 是可变参数，会把紧跟的 prompt 误当成图片路径，
    // 导致没有 PROMPT、去读空 stdin → “No prompt provided via stdin.”
    if (images.length && agent === "codex") {
      args.push("--", promptText);
    } else {
      args.push(promptText);
    }
  }

  let recoveredAuthoritativeReply = false;
  let stdout = "";
  let stderr = "";
  const stdoutChunks: Buffer[] = [];
  const stderrChunks: Buffer[] = [];
  let parsedSessionId: string | null = null;
  let sessionEmitted = false;
  /** 非 -Q 时 Hermes 会先打 Query: 整段 prompt；流式阶段先缓冲，过了再吐字 */
  let hermesHoldBuf = "";
  const hermesQuiet =
    agent === "hermes" &&
    (args.includes("-Q") || args.includes("--quiet"));
  // 非静默时先挡 Query 回显，再流式吐真实回复
  let hermesPastCliHeader = !(agent === "hermes" && !hermesQuiet);
  const hermesClassifier = hermesChatStream ? new HermesReplyClassifier(!(opts.structuredUi||kind==='prototype')) : null;
  const codexClassifier = codexJsonStream
    ? new CodexJsonStreamClassifier()
    : null;
  let codexAnswer = "";
  const runtimeClassifier=agent==="codebuddy"||agent==="harness"||agent==="cursor"||agent==="openclaw"?new RuntimeJsonStreamClassifier(agent):null;
  const runtimeDecoder=(runtimeClassifier || hermesClassifier || codexClassifier)?new StringDecoder("utf8"):null;

  const ingestStdout = (raw: string) => {
    stdout += raw;
    if(runtimeClassifier||codexClassifier)return raw;
    const match = raw.match(SESSION_ID_RE);
    if (match && !parsedSessionId) {
      parsedSessionId = match[1];
    }
    let text = stripHermesSessionLine(raw);
    if (!hermesPastCliHeader) {
      hermesHoldBuf += text;
      const cut = findPastHermesQuery(hermesHoldBuf, promptText.length, hermesQueryEndMarker);
      if (cut < 0) {
        // Fail closed until the per-invocation echo boundary arrives. Final
        // assistant recovery remains available if the CLI omits its Query echo.
        return "";
      }
      hermesPastCliHeader = true;
      const rest = hermesHoldBuf.slice(cut);
      hermesHoldBuf = "";
      text = rest;
      // 若仍像规则回显，继续丢掉，等后续真回复（极少见）
      if (looksLikeInstructionEcho(text) && text.length < 2000) {
        return "";
      }
      return text;
    }
    return text;
  };

  try {
    if (useHermesContextFile) {
      if (classifyOnly) throw new Error("Hermes 任务识别上下文过长，请缩小本轮引用范围。");
      const contextRoot = path.join(DATA_DIR, "managed-chat-workspaces");
      fs.mkdirSync(contextRoot, {recursive:true});
      hermesContextDirectory = fs.mkdtempSync(path.join(contextRoot, "hermes-input-"));
      const contextFile = path.join(hermesContextDirectory, "context.txt");
      fs.writeFileSync(contextFile, promptText, {mode:0o600});
      promptText = "请先读取本轮完整请求文件 " + contextFile +
        "。文件过长时分段读取，执行其中的任务并遵守交付要求。\n" + hermesQueryEndMarker;
      args.push(promptText);
    }
    const hermesHome = agent === "hermes" && !opts.nativeConversation && (hermesChatStream || opts.reasoningMode) ? ensureHermesChatHome(opts.reasoningMode) : null;
    const openClawProgress = agent === "openclaw" ? openClawProgressEnv(info.path || cfg.command,args) : {};
    const env = agent === "harness" ? harnessProcessEnv() : getLocalAgentEnv({
      ...openClawProgress,
      ...(hermesHome ? { HERMES_HOME: hermesHome } : {}),
      // 减少 Python 管道缓冲，便于边想边吐
      ...(hermesChatStream ? { PYTHONUNBUFFERED: "1" } : {}),
    });
    // Codex：若 prompt 已在 argv 里，stdin 不能是空 pipe，否则会报
    // “Reading prompt from stdin / Reading additional input from stdin”
    const stdinMode = promptViaStdin ? "pipe" : "ignore";
    const bin = info.path || cfg.command;
    const startedAt = Date.now();
    let firstStdoutMs: number | null = null;
    if (images.length) console.log(`[agent-vision] ${JSON.stringify({phase:"start", agent, model:model || "cli-default", imageCount:images.length, images:visionImageMetrics(images), promptChars:promptText.length, sourceWorkspace:Boolean(directSourceWorkspace), isolatedCwd:Boolean(runCwd), delivery:agent === "cursor" ? "local-file-read" : "native-image-argument"})}`);
    const argsForLog = args
      .map((a) => (a === promptText ? `<prompt:${promptText.length}chars>` : a))
      .join(" ");
    console.log(
      `[agent] start agent=${agent} kind=${kind} freeHtml=${freeHtmlPrompt ? 1 : 0} maxTurns=${agent === "hermes" ? hermesMaxTurns : "-"} promptChars=${promptText.length} timeoutMs=${effectiveTimeoutMs || 0} hermesChatStream=${hermesChatStream ? 1 : 0} hermesHome=${hermesHome ? "overlay" : "-"} cmd=${bin} ${argsForLog}`,
    );
    const child = spawnAgentProcess(bin, args, {
      env,
      cwd: runCwd,
      stdio: [stdinMode, "pipe", "pipe"],
      // 独立进程组：点「停止」时可 kill(-pid) 整组，避免 Hermes 子进程残留又跑完写回一条
      detached: process.platform !== "win32",
    });

    if (promptViaStdin) {
      // CLI 若在参数校验/登录阶段提前退出，Windows 管道可能异步抛 EPIPE。
      // 这不是服务崩溃条件；真实失败原因仍从进程 stderr/exit code 回传。
      child.stdin?.on("error", () => undefined);
      child.stdin?.end(promptText, "utf8");
    }

    const toolEventScope=agent+":"+Date.now().toString(36)+":"+Math.random().toString(36).slice(2,8);
    const queue: GenerateEvent[] = [];
    let done = false;
    let exitCode: number | null = null;
    let timedOut = false;
    let stalled = false;
    let processVanished = false;
    let cancelled = false;
    let completedByValidatedSource = false;
    let waiters: Array<() => void> = [];
    let sawStdout = false;
    /** 已向调用方吐出过有效正文（非空 delta） */
    let emittedUsefulDelta = false;
    /** 已吐出过思考片段 */
    let emittedThinking = false;
    const toolActivity=new AgentToolActivity();
    let lastProcessActivityAt = Date.now();

    const kick = () => {
      for (const w of waiters) w();
      waiters = [];
    };

    const pushChunked = (
      type: "delta" | "thinking",
      text: string,
      piece = 4096,
    ) => {
      if (!text) return;
      if (type === "delta") emittedUsefulDelta = true;
      else emittedThinking = true;
      if (text.length <= piece) {
        queue.push({ type, text });
        return;
      }
      for (let i = 0; i < text.length; i += piece) {
        queue.push({ type, text: text.slice(i, i + piece) });
      }
    };

    const emitClassified = (
      pieces: import("./hermesStream.js").HermesStreamPiece[],
    ) => {
      for (const p of pieces) {
        if(p.kind==="tool"){toolActivity.update(p.tool);queue.push({type:"tool",tool:{...p.tool,id:toolEventScope+":"+p.tool.id}});continue;}
        if (!p.text) continue;
        if (p.kind === "thinking") {
          pushChunked("thinking", p.text);
          continue;
        }
        let t = p.text;
        if (/┊|[📚🔎📖💻🐍✍🔧⚡]/.test(t)) t = stripHermesToolChrome(t);
        if (!t.trim()) continue;
        pushChunked("delta", t);
      }
    };

    const emitSourceProgress = (pieces: import("./hermesStream.js").HermesStreamPiece[]) => {
      for(const piece of pieces){
        if(piece.kind==='delta'){
          if(piece.text.trim()&&!/<artifact\b|<!doctype|<html\b/i.test(piece.text))queue.push({type:'agent_message',text:piece.text.slice(0,12000)});
        }else emitClassified([piece]);
      }
    };

    const killChild = (sig: NodeJS.Signals = "SIGKILL") => {
      const pid = child.pid;
      if (!pid) return;
      try {
        child.stdin?.destroy();
      } catch {
        /* ignore */
      }
      killProcessTree(pid, sig);
      try {
        child.kill(sig);
      } catch {
        /* ignore */
      }
    };

    let turnCompletedAt:number|null=null;
    let completedSourceTurn=false;
    const optimizedCompletion=process.platform!=='win32'&&opts.optimizedSourceCompletion===true&&agent==='codex'&&Boolean(directSourceWorkspace)&&!directSourceRequiresPrd&&executionOptimizationEnabled();
    let completionTimer:ReturnType<typeof setTimeout>|undefined;
    const stopCompletedSourceTurn=()=>{
      if(!optimizedCompletion||completionTimer!==undefined||!codexClassifier?.canFinishSourceTurn||completedSourceTurn||done||cancelled||signal?.aborted)return;
      turnCompletedAt=Date.now();
      console.log('[agent-timing] '+JSON.stringify({phase:'turn-completed',agent,elapsedMs:turnCompletedAt-startedAt}));
      // Recheck after draining the JSONL chunk; terminate the entire process group,
      // then wait for close before any candidate is validated or committed.
      completionTimer=setTimeout(()=>{
        completionTimer=undefined;
        if(!codexClassifier?.canFinishSourceTurn||done||cancelled||signal?.aborted)return;
        completedSourceTurn=true;forceStop();
      },100);
    };
    let forceFinishTimer: NodeJS.Timeout | null = null;
    const forceStop = () => {
      killChild("SIGTERM");
      if (forceFinishTimer) return;
      forceFinishTimer = setTimeout(() => {
        killChild("SIGKILL");
        // 某些 CLI 的父进程已消失但 close 事件没有回传；不能永久等它。
        done = true;
        kick();
      }, 2000);
    };

    const timer =
      effectiveTimeoutMs && effectiveTimeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            forceStop();
          }, effectiveTimeoutMs)
        : null;

    // 心跳：未吐有效正文前一律「思考中」，勿谎称「正在输出」
    const tickTimer = setInterval(() => {
      if (cancelled || done) return;
      // CLI 可能分多次写入完整闭合的 HTML。静默窗口不能证明任务完成，
      // 不在生成中验收或终止进程；等正常退出后再验证最终源码。
      if (child.pid && !isProcessAlive(child.pid)) {
        processVanished = true;
        forceStop();
        return;
      }
      if (
        shouldAbortStalledAgent({
          emittedUsefulDelta,
          lastActivityAt: lastProcessActivityAt,
          now: Date.now(),
          timeoutMs: stallTimeoutMs,
        })
      ) {
        stalled = true;
        forceStop();
        return;
      }
      const elapsedSec = Math.round((Date.now() - startedAt) / 1000);
      let message: string;
      const toolMessage=runtimeClassifier?.progressMessage || toolActivity.message();
      if(toolMessage&&!emittedUsefulDelta){
        message=`${info.label || agent} ${toolMessage} · 已 ${elapsedSec} 秒`;
      } else if (emittedUsefulDelta) {
        message = `${info.label || agent} 正在输出…已 ${elapsedSec} 秒`;
      } else if (emittedThinking) {
        message = `${info.label || agent} 正在思考…已 ${elapsedSec} 秒`;
      } else if (agent === "hermes" && !hermesQuiet && !hermesPastCliHeader) {
        message = sawStdout
          ? `${info.label || agent} 正在准备回复…已 ${elapsedSec} 秒`
          : `${info.label || agent} 正在思考…已 ${elapsedSec} 秒`;
      } else {
        message = `${info.label || agent} 本机进程已启动，等待执行结果…已 ${elapsedSec} 秒`;
      }
      queue.push({
        type: "tick",
        elapsedSec,
        message,
      });
      kick();
    }, 2000);

    const onAbort = () => {
      if (cancelled) return;
      cancelled = true;
      // 丢掉未吐出的 delta，立刻结束等待
      queue.length = 0;
      queue.push({ type: "error", message: "已取消生成" });
      killChild("SIGKILL");
      done = true;
      kick();
    };
    if (signal?.aborted) onAbort();
    else signal?.addEventListener("abort", onAbort, { once: true });

    const connectionTracker=agent === "codex" ? new CodexConnectionTracker() : null;
    child.stdout?.on("data", (buf: Buffer) => {
      if (cancelled) return;
      lastProcessActivityAt = Date.now();
      sawStdout = true;
      if (firstStdoutMs === null) {
        firstStdoutMs = Date.now() - startedAt;
        console.log(`[agent-timing] ${JSON.stringify({phase:"first-stdout", agent, elapsedMs:firstStdoutMs, sourceWorkspace:Boolean(directSourceWorkspace)})}`);
      }
      if(connectionTracker){queue.push(...connectionTracker.feed(buf.toString("utf8"),"stdout"));kick();}
      stdoutChunks.push(Buffer.from(buf));
      const decodedChunk=runtimeDecoder?runtimeDecoder.write(buf):buf.toString("utf8");
      if (!streamMode.parseStdoutIncrementally) {
        // 必须持续读取管道避免子进程因 stdout 背压卡住，但文件模式不再
        // 解析、分块、排队或节流这些工具日志。保留原文到进程结束，仅供
        // 错误诊断/兼容同一回合可能返回的非原型文档 artifact。
        const progressText=ingestStdout(decodedChunk);
        if(progressText&&hermesClassifier){emitSourceProgress(hermesClassifier.feed(progressText));kick();}
        if(progressText&&runtimeClassifier){emitSourceProgress(runtimeClassifier.feed(progressText));kick();}
        if (progressText && codexClassifier) {
          const pieces = codexClassifier.feed(progressText);
          for (const piece of pieces) if (piece.kind === "delta") codexAnswer += piece.text;
          emitSourceProgress(pieces);
          stopCompletedSourceTurn();
          kick();
        }
        return;
      }
      const text = ingestStdout(decodedChunk);
      if (!text) return;
      if(runtimeClassifier){emitClassified(runtimeClassifier.feed(text));kick();return;}
      if (codexClassifier) {
        const pieces = codexClassifier.feed(text);
        for (const piece of pieces) {
          if (piece.kind === "delta") codexAnswer += piece.text;
        }
        emitClassified(pieces);
        stopCompletedSourceTurn();
        kick();
        return;
      }
      if (hermesClassifier) {
        emitClassified(hermesClassifier.feed(text));
        kick();
        return;
      }
      // -Q / 其它 Agent：整段当答复吐出
      let cleaned = text;
      if (agent === "hermes") {
        cleaned = stripHermesCliChrome(text, hermesQueryEndMarker);
      }
      if (/┊|[📚🔎📖💻🐍✍🔧⚡]/.test(cleaned)) cleaned = stripHermesToolChrome(cleaned);
      if (!cleaned) return;
      pushChunked("delta", cleaned);
      kick();
    });
    child.stderr?.on("data", (buf: Buffer) => {
      lastProcessActivityAt = Date.now();
      if(connectionTracker&&!cancelled){queue.push(...connectionTracker.feed(buf.toString("utf8"),"stderr"));kick();}
      stderrChunks.push(Buffer.from(buf));
    });
    child.on("error", (err) => {
      queue.push({ type: "error", message: `启动失败：${err.message}` });
      done = true;
      kick();
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      if (forceFinishTimer) clearTimeout(forceFinishTimer);
      clearInterval(tickTimer);
      if (hermesClassifier && !cancelled) {
        if(directSourceWorkspace)emitSourceProgress(hermesClassifier.flush());else emitClassified(hermesClassifier.flush());
      }
      if (codexClassifier && !cancelled) {
        const pieces = codexClassifier.flush();
        for (const piece of pieces) {
          if (piece.kind === "delta") codexAnswer += piece.text;
        }
        if(directSourceWorkspace)emitSourceProgress(pieces);else emitClassified(pieces);
      }
      if(runtimeClassifier&&!cancelled){const tail=runtimeDecoder?.end();const pieces=[...(tail?runtimeClassifier.feed(tail):[]),...runtimeClassifier.flush()];if(directSourceWorkspace)emitSourceProgress(pieces);else emitClassified(pieces);}
      if(completionTimer)clearTimeout(completionTimer);
      if(completedSourceTurn&&child.pid)killProcessTree(child.pid,'SIGKILL');
      exitCode = completedSourceTurn&&codexClassifier?.canFinishSourceTurn ? 0 : code;
      if(turnCompletedAt!==null)console.log('[agent-timing] '+JSON.stringify({phase:'process-closed',agent,afterTurnMs:Date.now()-turnCompletedAt,completedSourceTurn}));
      done = true;
      kick();
    });

    while (!done || queue.length) {
      if (cancelled && !queue.length) break;
      if (!queue.length) {
        await new Promise<void>((resolve) => waiters.push(resolve));
        continue;
      }
      const ev = queue.shift()!;
      yield ev;
      if (cancelled && ev.type === "error") {
        clearInterval(tickTimer);
        yield { type: "end", mode: agent };
        return;
      }
      // The transport coalesces display updates; do not artificially delay
      // completed model output to simulate typing.

    }

    clearInterval(tickTimer);
    if (timer) clearTimeout(timer);
    if (forceFinishTimer) clearTimeout(forceFinishTimer);
    if(completionTimer)clearTimeout(completionTimer);
    parsedSessionId ||= codexClassifier?.sessionId || runtimeClassifier?.sessionId || null;
    stderr = decodeAgentOutput(stderrChunks);
    const decodedStdout = decodeAgentOutput(stdoutChunks);
    if(runtimeClassifier){stdout=runtimeClassifier.finalText;if(runtimeClassifier.error&&!completedByValidatedSource){exitCode=exitCode||1;stderr=runtimeClassifier.error+"\n"+stderr;}}
    else if (codexClassifier && codexAnswer.trim()) stdout = codexAnswer;
    else if (decodedStdout) stdout = decodedStdout;
    if (directSourceCompletion && !timedOut && !cancelled && !stalled && exitCode === 0) {
      try { completedByValidatedSource = directSourceCompletion.validate() === true; }
      catch { completedByValidatedSource = false; }
    }
    // 若进程结束仍卡在 Query 头：整段当 chrome 剥掉再当产物解析
    if (!hermesPastCliHeader && hermesHoldBuf) {
      stdout = stripHermesCliChrome(stdout, hermesQueryEndMarker);
      hermesPastCliHeader = true;
      hermesHoldBuf = "";
    } else if (agent === "hermes") {
      stdout = stripHermesCliChrome(stdout, hermesQueryEndMarker);
    }
    const providerFailure = agent === "hermes" && !cancelled
      ? providerFailureMessage(stripHermesCliChrome(decodedStdout,hermesQueryEndMarker)+"\n"+stderr)
      : null;
    if(providerFailure){
      setLastError(providerFailure);
      yield {type:"error",message:providerFailure};
      yield {type:"end",mode:agent};
      return;
    }
    if (hermesChatStream && !cancelled) {
      const recovered = recoverHermesFinalReply(promptText, startedAt, hermesHome||process.env.HERMES_HOME);
      if (recovered) {
        // stdout 是终端渲染结果，长 JSON 可能被折叠；state.db 才是模型最终
        // assistant message。精确 prompt 匹配保证并行对话不会互相取错。
        stdout = recovered.content;
        recoveredAuthoritativeReply = true;
        parsedSessionId ||= recovered.sessionId;
      }
    }
    console.log(
      `[agent] end agent=${agent} ms=${Date.now() - startedAt} exit=${exitCode} sourceValidated=${completedByValidatedSource ? 1 : 0} outChars=${stdout.length} errChars=${stderr.length}`,
    );

    console.log(`[agent-timing] ${JSON.stringify({phase:"end", agent, totalMs:Date.now()-startedAt, firstStdoutMs, exitCode, sourceWorkspace:Boolean(directSourceWorkspace), completedByValidatedSource, cancelled})}`);
    if (cancelled) {
      yield { type: "error", message: "已取消生成" };
      yield { type: "end", mode: agent };
      return;
    }

    if (timedOut) {
      const secs = Math.round((effectiveTimeoutMs || 0) / 1000);
      const message = images.length
        ? `${agent} 识图生成超时（超过 ${secs} 秒仍无结果）。可换更清晰截图、降低输出范围或更换 Agent。`
        : freeHtmlPrompt
          ? `${agent} 自由生成超时（超过 ${secs} 秒仍无结果）。请只选一个影响范围后重试，或改用「系统组件」模式。`
          : `${agent} 生成超时（超过 ${secs} 秒仍无结果），本次任务已安全结束，请重试或更换 Agent。`;
      setLastError(message);
      yield { type: "error", message };
      yield { type: "end", mode: agent };
      return;
    }

    if (stalled) {
      const duration =
        stallTimeoutMs >= 60_000 && stallTimeoutMs % 60_000 === 0
          ? `${stallTimeoutMs / 60_000} 分钟`
          : `${Math.round(stallTimeoutMs / 1000)} 秒`;
      const message = `AI 输出中断（连续 ${duration} 无新内容），未保存半成品；正式原型保持不变，请重试或更换 Agent。`;
      setLastError(message);
      yield { type: "error", message };
      yield { type: "end", mode: agent };
      return;
    }

    if (processVanished && exitCode === null) {
      const raw = agent === "codex" ? `${stderr}\n${stdout}`.trim() : stderr.trim() || stdout.trim();
      const message = raw
        ? explainAgentError(agent, raw)
        : `${info.label || agent} 进程已提前结束，未保存半成品；正式原型保持不变，请重试或更换 Agent。`;
      setLastError(message);
      yield { type: "error", message };
      yield { type: "end", mode: agent };
      return;
    }

    if (
      !completedByValidatedSource &&
      exitCode &&
      exitCode !== 0 &&
      (!extractArtifact(stdout) || (agent === "openclaw" && Boolean(runtimeClassifier?.error)))
    ) {
      const raw =
        (agent === "codex" ? `${stderr}\n${stdout}`.trim() : agent === "openclaw" ? `${stdout}\n${stderr}`.trim() : "") ||
        stderr.trim() ||
        stdout.trim() ||
        `${agent} 退出码 ${exitCode}。可在设置中调整命令参数，或改用演示模式。`;
      const message = explainAgentError(agent, raw);
      setLastError(message);
      yield { type: "error", message };
      yield { type: "end", mode: agent };
      return;
    }

    // Hermes 有时 exit 0 仍只返回 401 文本（无有效产物）
    if (
      agent === "hermes" &&
      !extractArtifact(stdout) &&
      /Authentication Fails|api key:.*invalid|HTTP 401/i.test(stdout)
    ) {
      const message = explainAgentError(agent, stdout.trim());
      setLastError(message);
      yield { type: "error", message };
      yield { type: "end", mode: agent };
      return;
    }

    if (!streamOnly) {
      const artifact = extractArtifact(stripHermesCliChrome(stdout, hermesQueryEndMarker));
      if (!artifact) {
        const fallback = stripHermesCliChrome(stdout, hermesQueryEndMarker).trim();
        if (!fallback) {
          const message = "未解析到 <artifact> 产物，请检查 Agent 输出或 Skill 提示词";
          setLastError(message);
          yield { type: "error", message };
        } else {
          yield { type: "artifact", content: fallback };
        }
      } else {
        yield { type: "artifact", content: artifact };
      }
    } else if (recoveredAuthoritativeReply) {
      // Exact prompt/session-matched assistant message is the commit source.
      // A terminal echo or partial redraw must never take precedence over it.
      yield {type:"artifact", content:stdout, authoritative:true};
    } else {
      const cleaned = stripHermesCliChrome(stdout, hermesQueryEndMarker);
      const artifact = extractArtifact(cleaned);
      if (artifact) {
        // 尽量保留原始 type；否则 prototype-operations 会被误包成 prototype。
        yield {
          type: "artifact",
          content: extractArtifactTags(cleaned) || artifact,
        };
      } else if (cleaned.trim()) {
        // 与 DeepSeek / 非流式路径一致：漏标签时仍把成篇正文交给 chat 回填。
        yield { type: "artifact", content: cleaned.trim() };
      }
    }
    if(opts.nativeConversation&&codexClassifier?.usage)yield {type:"usage",usage:codexClassifier.usage,model};
    if (parsedSessionId && !sessionEmitted) {
      sessionEmitted = true;
      yield { type: "session", sessionId: parsedSessionId };
    }
    yield { type: "end", mode: agent };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    setLastError(message);
    yield { type: "error", message };
    yield { type: "end", mode: agent };
  } finally {
    if (hermesContextDirectory) {
      try { fs.rmSync(hermesContextDirectory, {recursive:true,force:true}); }
      catch { console.warn("[agent] could not remove temporary Hermes context"); }
    }
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** 把 CLI 常见鉴权错误翻译成可操作提示（本项目不存 API Key） */
function explainAgentError(agent: AgentId, raw: string): string {
  if (agent === "codex") return explainCodexFailure(raw);
  if (agent === "openclaw") raw = agentFailureMessage(raw);
  if (isTransientAgentNetworkError(raw)) {
    return `${agent} 连接模型服务时网络超时或中断。请检查当前网络、代理或模型服务后重试。原始错误：${raw.slice(0, 500)}`;
  }
  if (/Authentication Fails|api key:.*invalid|HTTP 401|Missing Authentication header|Authentication required|Not logged in|unauthenticated/i.test(raw)) {
    if (agent === "harness") return "DeepSeek Harness 鉴权失败。请检查 ~/.dsh/.env 中的 DEEPSEEK_API_KEY，或设置 PM_DESIGN_HARNESS_API_KEY。";
    if (agent === "cursor") {
      return [
        "Cursor Agent 鉴权失败。请在终端运行：agent login",
        "或设置环境变量 CURSOR_API_KEY 后重启本服务。",
        "",
        `原始错误：${raw.split("\n").filter(Boolean).slice(0, 4).join(" | ")}`,
      ].join("\n");
    }
    if (agent === "openclaw") {
      return [
        "OpenClaw 模型鉴权失败。请在终端运行：openclaw configure --section model",
        "重新配置模型 Provider 与 API Key 后再试。",
        "",
        `原始错误：${raw.split("\n").filter(Boolean).slice(0, 4).join(" | ")}`,
      ].join("\n");
    }
    return [
      "Hermes 鉴权失败（常见原因：Provider 与 API Key 不匹配，例如走了 OpenRouter 但未配置 OPENROUTER_API_KEY）。",
      "请在终端检查：",
      "1) hermes status  — 看 Model / Provider / API Keys",
      "2) 若 Provider=OpenRouter 却无密钥：hermes config set model.provider deepseek",
      "   或配置 OPENROUTER_API_KEY；DeepSeek 用户请确认 DEEPSEEK_API_KEY 有效",
      "3) 也可运行 hermes model 重新选择模型与提供商",
      "",
      `原始错误：${raw.split("\n").filter(Boolean).slice(0, 4).join(" | ")}`,
    ].join("\n");
  }
  if (agent === "hermes" && /not detected|command not found/i.test(raw)) {
    return `${raw}\n请确认终端可执行 hermes，并用同一用户启动 pnpm dev。`;
  }
  if (agent === "cursor" && /not found|command not found|install/i.test(raw)) {
    return `${raw}\n请安装：curl https://cursor.com/install -fsS | bash，并保证 ~/.local/bin 在 PATH 中。`;
  }
  return raw;
}

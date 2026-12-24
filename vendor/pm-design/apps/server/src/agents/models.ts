import { harnessProcessEnv, HARNESS_MODELS } from "./harness.js";
import {isApiProvider} from '../../../shared/apiProviders.js';
import {apiProviderConfig} from './apiProviders.js';
import fs from "node:fs";
import { readCodeBuddyModels } from "./codebuddy.js";
import os from "node:os";
import path from "node:path";
import { getLocalAgentEnv } from "./localPath.js";
import type { AgentId } from "./settings.js";
import { spawnAgentProcess } from "./spawn.js";
import { decodeAgentOutput } from "./outputEncoding.js";
import {
  DEEPSEEK_MODELS,
  getDeepSeekApiKey,
  getDeepSeekDefaultModel,
} from "./deepseek.js";

export type AgentModelOption = {
  id: string;
  label: string;
  provider?: string;
};

export type AgentModelInfo = {
  currentModel: string | null;
  provider: string | null;
  models: AgentModelOption[];
  /** CLI 已安装但可能未登录 / 未配密钥 */
  authOk: boolean | null;
  authHint: string;
  /** 当前 Agent/模型是否能够接收并理解图片。 */
  visionCapable: boolean;
  visionHint: string;
};

function runCapture(
  command: string,
  args: string[],
  timeoutMs = 12000,
  env = getLocalAgentEnv(),
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawnAgentProcess(command, args, {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    let settled = false;
    let timer: NodeJS.Timeout;
    const finish = (code: number | null, fallbackError = "") => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        code,
        stdout: decodeAgentOutput(stdoutChunks),
        stderr: decodeAgentOutput(stderrChunks) || fallbackError,
      });
    };
    timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish(null, "timeout");
    }, timeoutMs);
    child.stdout?.on("data", (b: Buffer) => {
      stdoutChunks.push(Buffer.from(b));
    });
    child.stderr?.on("data", (b: Buffer) => {
      stderrChunks.push(Buffer.from(b));
    });
    child.on("error", (err) => {
      finish(1, err.message);
    });
    child.on("close", (code) => {
      finish(code);
    });
  });
}

function uniqModels(list: AgentModelOption[]): AgentModelOption[] {
  const seen = new Set<string>();
  const out: AgentModelOption[] = [];
  for (const m of list) {
    const id = m.id.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({ ...m, id });
  }
  return out;
}

function readHermesConfigYaml(): {
  model: string | null;
  provider: string | null;
  visionModel: string | null;
  visionProvider: string | null;
} {
  try {
    const p = path.join(os.homedir(), ".hermes", "config.yaml");
    if (!fs.existsSync(p)) {
      return {
        model: null,
        provider: null,
        visionModel: null,
        visionProvider: null,
      };
    }
    const text = fs.readFileSync(p, "utf8");
    const model =
      text.match(/^\s*default:\s*["']?([^\s"']+)["']?/m)?.[1] ||
      text.match(/^\s*model:\s*["']?([^\s"']+)["']?/m)?.[1] ||
      null;
    // prefer nested model.default under model:
    const block = text.match(/^model:\s*\n([\s\S]*?)(?=\n\S|\n*$)/m)?.[1] || "";
    const nestedDefault =
      block.match(/^\s*default:\s*["']?([^\s"']+)["']?/m)?.[1] || null;
    const nestedProvider =
      block.match(/^\s*provider:\s*["']?([^\s"']+)["']?/m)?.[1] || null;
    const auxiliaryBlock =
      text.match(/^auxiliary:\s*\n([\s\S]*?)(?=\n\S|\n*$)/m)?.[1] || "";
    const visionBlock =
      auxiliaryBlock.match(/^\s{2}vision:\s*\n([\s\S]*?)(?=^\s{2}\S|\s*$)/m)?.[1] ||
      "";
    const visionModel =
      visionBlock.match(/^\s*model:\s*["']?([^\s"']+)["']?/m)?.[1] || null;
    const visionProvider =
      visionBlock.match(/^\s*provider:\s*["']?([^\s"']+)["']?/m)?.[1] || null;
    return {
      model: nestedDefault || model,
      provider: nestedProvider,
      visionModel,
      visionProvider,
    };
  } catch {
    return {
      model: null,
      provider: null,
      visionModel: null,
      visionProvider: null,
    };
  }
}

/** 只把模型名明确声明为多模态的 Hermes 主模型视为可识图。 */
export function modelNameSupportsVision(model?: string | null): boolean {
  const id = String(model || "").trim().toLowerCase();
  if (!id) return false;
  return /(?:^|[\/_-])(vision|vl|multimodal)(?:$|[\/_-])|gpt-(?:4o|4\.1|5)|claude-(?:3|4|5)|gemini|pixtral|llava|qwen[^/]*(?:vl|omni)|grok[^/]*vision/.test(
    id,
  );
}

function readHermesCatalog(): AgentModelOption[] {
  try {
    const p = path.join(os.homedir(), ".hermes", "cache", "model_catalog.json");
    if (!fs.existsSync(p)) return [];
    const data = JSON.parse(fs.readFileSync(p, "utf8")) as {
      providers?: Record<
        string,
        { models?: Array<string | { id?: string; description?: string }> }
      >;
    };
    const out: AgentModelOption[] = [];
    for (const [provider, body] of Object.entries(data.providers || {})) {
      for (const item of body.models || []) {
        const id = typeof item === "string" ? item : item.id;
        if (!id) continue;
        out.push({
          id,
          label: id,
          provider,
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

const DEEPSEEK_FALLBACKS = [
  "deepseek-v4-flash",
  "deepseek-chat",
  "deepseek-reasoner",
];

async function probeHermes(command: string): Promise<AgentModelInfo> {
  const cfg = readHermesConfigYaml();
  const status = await runCapture(command, ["status"], 15000);
  const text = `${status.stdout}\n${status.stderr}`;
  const statusModel =
    text.match(/Model:\s*(\S+)/)?.[1]?.trim() || null;
  const statusProvider =
    text.match(/Provider:\s*(.+)$/m)?.[1]?.trim() || null;

  let models = readHermesCatalog();
  const provider = cfg.provider || statusProvider;
  if (provider && /deepseek/i.test(provider)) {
    models = [
      ...DEEPSEEK_FALLBACKS.map((id) => ({
        id,
        label: id,
        provider: "deepseek",
      })),
      ...models,
    ];
  }
  const current = cfg.model || statusModel;
  if (current) {
    models = [{ id: current, label: current, provider: provider || undefined }, ...models];
  }

  const authOk =
    /API Keys[\s\S]*?✓/.test(text) ||
    /DeepSeek\s+✓|OpenAI\s+✓|OpenRouter\s+✓|Anthropic\s+✓/.test(text);
  const authHint = authOk
    ? "已检测到密钥或登录"
    : "请运行 hermes status / hermes model 配置模型与密钥";
  const explicitVisionModel = String(cfg.visionModel || "").trim();
  const visionCapable =
    Boolean(explicitVisionModel) || modelNameSupportsVision(current);
  const visionHint = visionCapable
    ? explicitVisionModel
      ? `已配置 Hermes 视觉模型：${explicitVisionModel}`
      : `当前模型 ${current} 支持图片输入`
    : "Hermes 未绑定视觉模型；请配置 auxiliary.vision.model，或改用 Codex/Cursor";

  return {
    currentModel: current,
    provider: provider || null,
    models: uniqModels(models).slice(0, 80),
    authOk,
    authHint,
    visionCapable,
    visionHint,
  };
}

/** Preserve catalog ordering and exact IDs; hidden models are not picker choices. */
export function parseCodexModels(text: string): AgentModelOption[] {
  try {
    const data = JSON.parse(text);
    if (!Array.isArray(data?.models)) return [];
    return uniqModels(data.models.flatMap((m: any) =>
      m && typeof m.slug === "string" && m.visibility !== "hide"
        ? [{ id: m.slug, label: typeof m.display_name === "string" ? m.display_name : m.slug, provider: "openai-codex" }]
        : []));
  } catch { return []; }
}

/** Ask the CLI to refresh before falling back to its bundled offline catalog. */
export async function discoverCodexModels(command: string, capture = runCapture): Promise<AgentModelOption[]> {
  const refreshed = await capture(command, ["debug", "models"], 15000);
  const models = refreshed.code === 0 ? parseCodexModels(refreshed.stdout) : [];
  if (models.length) return models;
  const bundled = await capture(command, ["debug", "models", "--bundled"], 8000);
  return bundled.code === 0 ? parseCodexModels(bundled.stdout) : [];
}

async function probeCodex(command: string): Promise<AgentModelInfo> {
  const login = await runCapture(command, ["login", "status"], 8000);
  const loginText = `${login.stdout}\n${login.stderr}`;
  const authOk = login.code === 0 && !/not logged in/i.test(loginText);
  const launchError = String(login.stderr || login.stdout || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
  const authHint = authOk
    ? "已登录 Codex"
    : login.code !== 0 && launchError
      ? `Codex 启动或登录检测失败：${launchError}`
      : "未登录：请在终端运行 codex login 后再用 Codex 对话";

  const models = await discoverCodexModels(command);

  // The configured CLI model is the actual default, not necessarily catalog[0].
  let configuredModel: string | null = null;
  try {
    const config = fs.readFileSync(path.join(process.env.CODEX_HOME || path.join(os.homedir(), ".codex"), "config.toml"), "utf8");
    configuredModel = config.split(/^\s*\[/m)[0].match(/^\s*model\s*=\s*["']([^"']+)["']/m)?.[1] || null;
  } catch { /* CLI default falls back to its advertised model ordering. */ }
  const current = configuredModel || models[0]?.id || null;
  return {
    currentModel: current,
    provider: "openai-codex",
    models: uniqModels(models),
    authOk,
    authHint,
    visionCapable: true,
    visionHint: "Codex 支持通过 --image 读取图片",
  };
}

async function probeCursor(command: string): Promise<AgentModelInfo> {
  const status = await runCapture(command, ["status", "--format", "json"], 10000);
  const blob = `${status.stdout}\n${status.stderr}`;
  let authOk = false;
  try {
    const data = JSON.parse(status.stdout || "{}") as {
      isAuthenticated?: boolean;
      status?: string;
    };
    authOk = Boolean(
      data.isAuthenticated ||
        String(data.status || "").toLowerCase() === "authenticated",
    );
  } catch {
    authOk =
      /"isAuthenticated"\s*:\s*true/i.test(blob) ||
      (/logged in|authenticated/i.test(blob) &&
        !/not logged in|unauthenticated/i.test(blob));
  }

  const authHint = authOk
    ? "已登录 Cursor Agent"
    : "未登录：请在终端运行 agent login，或设置环境变量 CURSOR_API_KEY";

  let models: AgentModelOption[] = [
    { id: "composer-2.5", label: "Composer 2.5", provider: "cursor" },
    { id: "composer-2", label: "Composer 2", provider: "cursor" },
    { id: "gpt-5.4", label: "GPT-5.4", provider: "cursor" },
    { id: "sonnet-4", label: "Claude Sonnet 4", provider: "cursor" },
  ];

  if (authOk) {
    const listed = await runCapture(command, ["--list-models"], 20000);
    const text = `${listed.stdout}\n${listed.stderr}`;
    const parsed: AgentModelOption[] = [];
    for (const line of text.split(/\r?\n/)) {
      const t = line.trim();
      if (!t || /^(available|models|id|name|-)/i.test(t)) continue;
      // 常见：`composer-2.5` 或 `composer-2.5  Composer 2.5`
      const m =
        t.match(/^([a-z0-9][\w.+\-\[\]=,]+)(?:\s+[—\-:]?\s*(.+))?$/i) ||
        t.match(/^[-*]\s*([a-z0-9][\w.+\-\[\]=,]+)/i);
      if (!m) continue;
      const id = m[1].trim();
      if (!id || /^(true|false|null)$/i.test(id)) continue;
      parsed.push({
        id,
        label: (m[2] || id).trim(),
        provider: "cursor",
      });
    }
    if (parsed.length) models = parsed;
  }

  return {
    currentModel: models[0]?.id || null,
    provider: "cursor",
    models: uniqModels(models).slice(0, 80),
    authOk,
    authHint,
    visionCapable: true,
    visionHint: "Cursor Agent 可读取已绑定的本地图片",
  };
}

type OpenClawModelList = {
  models?: Array<{
    key?: string;
    name?: string;
    input?: string | string[];
    available?: boolean;
    missing?: boolean;
  }>;
};

type OpenClawModelStatus = {
  defaultModel?: string;
  resolvedDefault?: string;
  imageModel?: string | null;
  auth?: {
    missingProvidersInUse?: string[];
    unusableProfiles?: unknown[];
    providers?: unknown[];
  };
};

function parseJsonObject<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** Parse OpenClaw's configured model catalog and active model status. */
export function parseOpenClawModelInfo(
  listText: string,
  statusText: string,
): AgentModelInfo {
  const catalog = parseJsonObject<OpenClawModelList>(listText) || {};
  const status = parseJsonObject<OpenClawModelStatus>(statusText) || {};
  const current = status.resolvedDefault || status.defaultModel || null;
  let models = (catalog.models || [])
    .filter((item) => item.key && item.available !== false && !item.missing)
    .map((item) => ({
      id: String(item.key),
      label: String(item.name || item.key),
      provider: String(item.key).split("/")[0] || "openclaw",
    }));
  if (current) {
    models = [
      {
        id: current,
        label: models.find((item) => item.id === current)?.label || current,
        provider: current.split("/")[0] || "openclaw",
      },
      ...models,
    ];
  }
  const missing = status.auth?.missingProvidersInUse || [];
  const unusable = status.auth?.unusableProfiles || [];
  const hasAuth = Boolean(status.auth?.providers?.length);
  const authOk = missing.length || unusable.length ? false : hasAuth ? true : null;
  const supportsVision = Boolean(
    status.imageModel ||
      (catalog.models || []).some((item) => {
        const input = Array.isArray(item.input) ? item.input.join(",") : item.input;
        return item.key === current && /image|vision/i.test(String(input || ""));
      }),
  );
  return {
    currentModel: current,
    provider: current?.split("/")[0] || "openclaw",
    models: uniqModels(models).slice(0, 80),
    authOk,
    authHint:
      authOk === false
        ? `OpenClaw 缺少可用鉴权：${[...missing, ...unusable.map(String)].join("、")}`
        : authOk
          ? "已检测到 OpenClaw 模型与鉴权配置"
          : "已检测到 OpenClaw；模型连接会在调用时校验",
    visionCapable: supportsVision,
    visionHint: supportsVision
      ? `OpenClaw 已配置视觉模型${status.imageModel ? `：${status.imageModel}` : ""}`
      : "当前 OpenClaw 模型仅支持文本输入",
  };
}

async function probeOpenClaw(command: string): Promise<AgentModelInfo> {
  // 两个命令互不依赖，并行执行以免 Agent 页面加载时间相加。
  const [listed, status] = await Promise.all([
    runCapture(command, ["models", "list", "--all", "--json"], 20000),
    runCapture(command, ["models", "status", "--json"], 15000),
  ]);
  return parseOpenClawModelInfo(listed.stdout, status.stdout);
}

export async function probeAgentModels(
  agentId: Exclude<AgentId, "demo">,
  command: string,
): Promise<AgentModelInfo> {
  if(isApiProvider(agentId)&&agentId!=='deepseek'){
    const config=apiProviderConfig(agentId),authOk=Boolean(config.apiKey);
    return {currentModel:config.model,provider:agentId,models:config.models.map(m=>({...m,provider:agentId})),authOk,authHint:authOk?'已配置 API Key':`请到设置中的「Agent」填写 ${config.label} API Key`,visionCapable:false,visionHint:'当前接入与 DeepSeek 一致，仅支持文本输入'};
  }
  if (agentId === "deepseek") {
    const authOk = Boolean(getDeepSeekApiKey());
    return {
      currentModel: getDeepSeekDefaultModel(),
      provider: "deepseek",
      models: DEEPSEEK_MODELS.map((m) => ({ ...m, provider: "deepseek" })),
      authOk,
      authHint: authOk
        ? "已检测到 DEEPSEEK_API_KEY"
        : "请到侧栏「Agent 配置」填写 DeepSeek API Key",
      visionCapable: false,
      visionHint: "当前 DeepSeek API 适配器仅支持文本输入",
    };
  }
  if (agentId === "harness") {
    const node = await runCapture("node", ["--version"], 12000, harnessProcessEnv());
    const [major, minor] = node.stdout.trim().replace(/^v/, "").split(".").map(Number);
    const engineOk = major > 24 || (major === 24 && minor >= 9);
    const result = engineOk ? await runCapture(command, ["--profile", "headless", "--help"], 12000, harnessProcessEnv()) : { code: 1, stdout: "", stderr: "Node.js >=24.9 required" };
    const ok = result.code === 0 && result.stdout.includes("--permission-mode") && result.stdout.includes("stdin");
    return { currentModel: HARNESS_MODELS[0].id, provider: "harness", models: HARNESS_MODELS, authOk: ok ? null : false,
      authHint: ok ? "CLI 可用；沿用 ~/.dsh 的模型与凭据，实际鉴权在运行时验证"
        : !engineOk ? `Harness 检测到 Node.js ${/^v\d+\.\d+\.\d+$/.test(node.stdout.trim()) ? node.stdout.trim() : "不可用"}，需要 >=24.9；请使用包含 harness-node 的新版桌面包，或配置 PM_DESIGN_HARNESS_NODE`
        : result.code === null ? "Harness 启动检测超时（12 秒），尚不能判定版本过旧；请稍后重新检测"
        : result.code !== 0 ? "Harness 命令启动失败；Node.js 版本已满足要求，请检查 dsh 命令路径及 ~/.dsh 的访问权限"
        : "Harness 命令不支持所需的 headless 参数；请检查是否指向 dsh 0.2.2-rc.1",
      visionCapable: false, visionHint: "当前 Harness 接入支持文本与工作区文件" };
  }
  if (agentId === "hermes") return probeHermes(command);
  if (agentId === "codex") return probeCodex(command);
  if (agentId === "codebuddy") {
    const version = await runCapture(command, ["--version"], 12000);
    const ok = version.code === 0;
    return { ...readCodeBuddyModels(), provider: "codebuddy", authOk: ok ? null : false,
      authHint: ok ? "CLI 可用；沿用 CodeBuddy 登录与模型配置，实际鉴权在调用时验证。首次请在终端运行 codebuddy 完成登录。" : "CodeBuddy 启动检测失败，请检查命令路径和 Node.js 运行环境",
      visionCapable: false, visionHint: "当前 CodeBuddy 接入支持文本与工作区文件，尚未接入图片输入" };
  }
  if (agentId === "cursor") return probeCursor(command);
  if (agentId === "openclaw") return probeOpenClaw(command);
  return {
    currentModel: null,
    provider: null,
    models: [],
    authOk: null,
    authHint: "该 Agent 暂不支持在本页列举模型",
    visionCapable: false,
    visionHint: "该 Agent 尚未接入图片输入",
  };
}

/** 切换 Hermes 本机默认模型；Codex / Cursor 仅依赖本应用 settings + CLI 参数注入 */
export async function applyCliModel(
  agentId: Exclude<AgentId, "demo">,
  command: string,
  model: string,
): Promise<{ ok: boolean; message: string }> {
  if (agentId === "harness") return { ok: HARNESS_MODELS.some(item => item.id === model), message: "所选模型将在下一次任务中使用" };
  const m = model.trim();
  if (!m) return { ok: false, message: "模型名不能为空" };
  if (agentId === "hermes") {
    // 同时写 default + provider，避免被扁平成 model: xxx 后默认走 OpenRouter 导致 401
    const provider =
      m.includes("/") ? "openrouter" : /deepseek/i.test(m) ? "deepseek" : "";
    const steps: Array<[string, string]> = [
      ["model.default", m],
      ["model", m],
    ];
    if (provider) steps.unshift(["model.provider", provider]);
    let last = { code: 1 as number | null, stdout: "", stderr: "" };
    for (const [key, val] of steps) {
      last = await runCapture(command, ["config", "set", key, val], 12000);
    }
    // 若写成了扁平 model，再补一次 nested provider/default
    if (provider) {
      await runCapture(command, ["config", "set", "model.provider", provider], 8000);
      await runCapture(command, ["config", "set", "model.default", m], 8000);
    }
    if (last.code === 0) {
      return {
        ok: true,
        message: provider
          ? `已写入 Hermes 模型：${m}（provider=${provider}）`
          : `已写入 Hermes 默认模型：${m}`,
      };
    }
    return {
      ok: false,
      message: last.stderr || last.stdout || "hermes config set 失败",
    };
  }
  if (agentId === "codex") {
    return {
      ok: true,
      message: `已保存 Codex 模型偏好：${m}（调用时通过 -m 传入）`,
    };
  }
  if (agentId === "codebuddy") return { ok: true, message: `已保存 CodeBuddy 模型偏好：${m}（调用时通过 --model 传入）` };
  if (agentId === "cursor") {
    return {
      ok: true,
      message: `已保存 Cursor 模型偏好：${m}（调用时通过 --model 传入）`,
    };
  }
  if (isApiProvider(agentId)) {
    return {
      ok: true,
      message: `已保存 ${agentId} 模型偏好：${m}`,
    };
  }
  if (agentId === "openclaw") {
    return {
      ok: true,
      message: `已保存 OpenClaw 模型偏好：${m}（调用时通过 --model 传入）`,
    };
  }
  return { ok: true, message: "已保存" };
}

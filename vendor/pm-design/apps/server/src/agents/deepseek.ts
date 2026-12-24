import {runApiPrototypeFileSession} from "./apiPrototypeFileSession.js";
import {parseTokenUsage,type TokenUsage} from '../xiaopUsage.js';
import {type ApiProviderId} from '../../../shared/apiProviders.js';
import {apiProviderConfig,apiProviderParameters} from './apiProviders.js';
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { extractArtifact } from "../skills.js";
import { getStoredDeepSeekSecret } from "./secrets.js";

export const DEEPSEEK_MODELS = [
  { id: "deepseek-v4-flash", label: "DeepSeek V4 Flash" },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro" },
] as const;

export type DeepSeekEvent =
  | {type:"tool";tool:import("./hermesStream.js").ToolProgress}
  | {type:"usage";usage:TokenUsage;model:string}
  | { type: "delta"; text: string }
  | { type: "thinking"; text: string }
  | { type: "artifact"; content: string }
  | { type: "error"; message: string }
  | { type: "tick"; elapsedSec: number; message?: string }
  | { type: "end"; mode: ApiProviderId };

type FetchLike = typeof fetch;

type DeepSeekDelta = {
  content?: string | null;
  reasoning_content?: string | null;
};

type DeepSeekChunk = {
  model?: string;
  usage?:unknown;
  choices?: Array<{ delta?: DeepSeekDelta; message?: DeepSeekDelta; finish_reason?: string | null }>;
  error?: { message?: string; code?: string | number };
};

export function getDeepSeekApiKey(): string {
  const stored = getStoredDeepSeekSecret().apiKey;
  if (stored) return stored;
  const direct = String(process.env.DEEPSEEK_API_KEY || "").trim();
  if (direct) return direct;
  // 兼容用户已经通过 Hermes 配好的 DeepSeek；只在服务端读取，绝不回传前端。
  try {
    const envPath = path.join(os.homedir(), ".hermes", ".env");
    if (!fs.existsSync(envPath)) return "";
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?DEEPSEEK_API_KEY\s*=\s*(.*?)\s*$/);
      if (!m) continue;
      return String(m[1] || "")
        .replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, "$1$2")
        .trim();
    }
  } catch {
    /* missing/unreadable Hermes config */
  }
  return "";
}

export function getDeepSeekBaseUrl(): string {
  const stored = getStoredDeepSeekSecret().baseUrl;
  if (stored) return stored.replace(/\/+$/, "");
  const dedicated = String(process.env.DEEPSEEK_BASE_URL || "").trim();
  const compatible = String(process.env.OPENAI_BASE_URL || "").trim();
  const raw = dedicated || (/deepseek/i.test(compatible) ? compatible : "");
  return (raw || "https://api.deepseek.com").replace(/\/+$/, "");
}

export function getDeepSeekCredentialSummary() {
  const stored = getStoredDeepSeekSecret();
  const direct = String(process.env.DEEPSEEK_API_KEY || "").trim();
  let hermes = "";
  if (!stored.apiKey && !direct) {
    try {
      const envPath = path.join(os.homedir(), ".hermes", ".env");
      if (fs.existsSync(envPath)) {
        hermes = fs
          .readFileSync(envPath, "utf8")
          .split(/\r?\n/)
          .some((line) => /^\s*(?:export\s+)?DEEPSEEK_API_KEY\s*=\s*\S+/.test(line))
          ? "configured"
          : "";
      }
    } catch {
      /* ignore */
    }
  }
  return {
    hasApiKey: Boolean(stored.apiKey || direct || hermes),
    source: stored.apiKey ? "agent-menu" : direct ? "environment" : hermes ? "hermes" : "none",
    hasStoredApiKey: Boolean(stored.apiKey),
    baseUrl: getDeepSeekBaseUrl(),
  };
}

export function getDeepSeekDefaultModel(): string {
  return (
    String(process.env.DEEPSEEK_MODEL || "").trim() ||
    DEEPSEEK_MODELS[0].id
  );
}

function friendlyDeepSeekError(status: number, raw: string, label = "DeepSeek"): string {
  let detail = raw.trim();
  try {
    const parsed = JSON.parse(raw) as DeepSeekChunk;
    detail = parsed.error?.message || raw.trim();
  } catch {
    /* keep raw text */
  }
  const compact = detail.replace(/\s+/g, " ").slice(0, 500);
  if (status === 401 || status === 403) {
    return `${label} 鉴权失败，请到设置中的「Agent 配置」更新 API Key 后重试。`;
  }
  if (status === 429) {
    return `${label} 请求过于频繁或余额不足${compact ? `：${compact}` : ""}`;
  }
  return `${label} API 请求失败 (${status})${compact ? `：${compact}` : ""}`;
}

function extractDelta(payload: DeepSeekChunk): DeepSeekDelta {
  const choice = payload.choices?.[0];
  return choice?.delta || choice?.message || {};
}

/**
 * DeepSeek 官方 OpenAI-compatible Chat Completions 适配器。
 * reasoning_content 只发 thinking 事件；content 才进入对话正文与 artifact 落库。
 */
export async function* runDeepSeekGeneration(opts: {
  allowReasoningArtifacts?:boolean;
  prompt: string;
  provider?: ApiProviderId;
  model?: string;
  streamOnly?: boolean;
  classifyOnly?: boolean;
  fastEdit?: boolean;
  imagePaths?: string[];
  signal?: AbortSignal;
  timeoutMs?: number;
  reasoningMode?: "light" | "full";
  sourceWorkspace?: {root:string;requirePrdUpdate?:boolean;allowExecutionPlan?:boolean};
  fetchImpl?: FetchLike;
  apiKey?: string;
  baseUrl?: string;
}): AsyncGenerator<DeepSeekEvent> {
  const provider=opts.provider || 'deepseek';
  const config=provider==='deepseek'?null:apiProviderConfig(provider);
  const label=config?.label || 'DeepSeek';
  if (opts.signal?.aborted) {
    yield { type: "error", message: "已取消生成" };
    yield { type: "end", mode: provider };
    return;
  }
  if (opts.imagePaths?.length) {
    yield {
      type: "error",
      message:
        `${label} 当前仅支持文本输入，暂不能读取图片。请移除图片后重试。`,
    };
    yield { type: "end", mode: provider };
    return;
  }

  const apiKey = String(opts.apiKey ?? config?.apiKey ?? getDeepSeekApiKey()).trim();
  if (!apiKey) {
    yield {
      type: "error",
      message:
        `${label} 未配置：请到设置中的「Agent」填写 API Key 后重试。`,
    };
    yield { type: "end", mode: provider };
    return;
  }

  const fetchImpl = opts.fetchImpl || fetch;
  const model = String(opts.model || config?.model || getDeepSeekDefaultModel()).trim();
  const baseUrl = String(opts.baseUrl || config?.baseUrl || getDeepSeekBaseUrl()).replace(/\/+$/, "");
  if(opts.sourceWorkspace){
    yield* runApiPrototypeFileSession({root:opts.sourceWorkspace.root,allowPrd:opts.sourceWorkspace.requirePrdUpdate,allowExecutionPlan:opts.sourceWorkspace.allowExecutionPlan,prompt:opts.prompt,provider,model,apiKey,baseUrl,fetchImpl,signal:opts.signal,timeoutMs:opts.timeoutMs||300_000,
      parameters:provider==='deepseek'?{max_tokens:supportsFileBudget(model)?65536:16384,...deepSeekReasoningParameters({...opts,reasoningMode:opts.reasoningMode||'light'})}:apiProviderParameters(provider,model,Boolean(opts.fastEdit),opts.reasoningMode)});
    return;
  }
  const startedAt = Date.now();
  let full = "";
  let reasoningFull = "";
  let streamFailed = false;
  let response: Response;
  const messages: Array<{role:string;content:string}> = [{role:'user',content:opts.prompt}];
  const maxContinuations = provider === 'deepseek' && !opts.classifyOnly ? 2 : 0;
  const supportsLargeBudget = provider === 'deepseek' && /^(deepseek-v4(?:[.-]|$)|deepseek-flash$)/i.test(model);
  let previousUsage: TokenUsage | undefined;
  const addUsage = (a:TokenUsage|undefined,b:TokenUsage):TokenUsage => {
    const sum=(x:number|null|undefined,y:number|null)=>x==null&&y==null?null:(x||0)+(y||0);
    return {input:sum(a?.input,b.input),output:sum(a?.output,b.output),total:sum(a?.total,b.total),cached:sum(a?.cached,b.cached),reasoning:sum(a?.reasoning,b.reasoning)};
  };
  const timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : 300_000;
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const requestSignal = timeoutSignal
    ? opts.signal
      ? AbortSignal.any([opts.signal, timeoutSignal])
      : timeoutSignal
    : opts.signal;

  for (let attempt=0; ; attempt++) {
  let finishReason = '';
  let roundUsage: TokenUsage | undefined;
  const roundStart = full.length;
  try {
    requestSignal?.throwIfAborted();
    response = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        model,
        messages,
        ...(supportsLargeBudget ? {max_tokens:opts.classifyOnly?2048:65536} : {}),
        stream: true,
        stream_options: {include_usage:true},
        ...(provider==='deepseek'?{
          ...deepSeekReasoningParameters(opts,attempt>0),
        }:apiProviderParameters(provider,model,Boolean(opts.classifyOnly||opts.fastEdit),opts.classifyOnly?'light':opts.reasoningMode)),
      }),
      signal: requestSignal,
    });
  } catch (err) {
    const timedOut = Boolean(timeoutSignal?.aborted && !opts.signal?.aborted);
    const aborted =
      requestSignal?.aborted ||
      (err instanceof Error && err.name === "AbortError");
    yield {
      type: "error",
      message: timedOut
        ? `${label} 请求超时（${Math.ceil(timeoutMs / 1000)} 秒），请重试或缩小生成范围。`
        : aborted
        ? "已取消生成"
        : `无法连接 ${label} API：${err instanceof Error ? err.message : String(err)}`,
    };
    yield { type: "end", mode: provider };
    return;
  }

  if (!response.ok) {
    const raw = await response.text().catch(() => "");
    yield { type: "error", message: friendlyDeepSeekError(response.status, raw.split(apiKey).join("[redacted]"), label) };
    yield { type: "end", mode: provider };
    return;
  }

  const emitPayload = function* (payload: DeepSeekChunk): Generator<DeepSeekEvent> {
    const usage=parseTokenUsage(payload.usage);
    if(usage){roundUsage=usage;yield {type:"usage",usage:addUsage(previousUsage,usage),model:typeof payload.model === "string" && payload.model.trim() ? payload.model : model};}
    if (streamFailed) return;
    if (payload.error?.message) {
      streamFailed = true;
      yield { type: "error", message: `${label} API：${payload.error.message.split(apiKey).join('[redacted]')}` };
      return;
    }
    const reason=String(payload.choices?.[0]?.finish_reason || '');
    if(reason)finishReason=reason;
    if(reason==='content_filter'){
      streamFailed=true;
      yield {type:'error',message:`${label} 服务商返回内容拦截（finish_reason=content_filter），本次内容不保存，请调整输入后重试。`};
      return;
    }
    const delta = extractDelta(payload);
    const thinking = String(delta.reasoning_content || "");
    const content = String(delta.content || "");
    if (thinking) {
      reasoningFull += thinking;
      yield { type: "thinking", text: thinking };
    }
    if (content) {
      full += content;
      yield { type: "delta", text: content };
    }
  };

  try {
    const contentType = response.headers.get("content-type") || "";
    if (!/text\/event-stream/i.test(contentType)) {
      const payload = (await response.json()) as DeepSeekChunk;
      yield* emitPayload(payload);
    } else if (response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let lastTickAt = startedAt;
      for (;;) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const lines = buffer.split(/\r?\n/);
        buffer = done ? "" : lines.pop() || "";
        for (const line of lines) {
          const text = line.trim();
          if (!text.startsWith("data:")) continue;
          const data = text.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            yield* emitPayload(JSON.parse(data) as DeepSeekChunk);
          } catch {
            /* ignore incomplete/non-JSON SSE control line */
          }
        }
        const now = Date.now();
        if (now - lastTickAt >= 2_000 && !done) {
          lastTickAt = now;
          const elapsedSec = Math.round((now - startedAt) / 1000);
          yield {
            type: "tick",
            elapsedSec,
            message: `${label} 正在${full ? "输出" : "思考"}…已 ${elapsedSec} 秒`,
          };
        }
        if (done) break;
      }
    }
  } catch (err) {
    const timedOut = Boolean(timeoutSignal?.aborted && !opts.signal?.aborted);
    const aborted =
      requestSignal?.aborted ||
      (err instanceof Error && err.name === "AbortError");
    yield {
      type: "error",
      message: timedOut
        ? `${label} 请求超时（${Math.ceil(timeoutMs / 1000)} 秒），请重试或缩小生成范围。`
        : aborted
        ? "已取消生成"
        : `${label} 流式响应中断：${err instanceof Error ? err.message : String(err)}`,
    };
    yield { type: "end", mode: provider };
    return;
  }

  if(streamFailed){yield {type:'end',mode:provider};return;}
  if(roundUsage)previousUsage=addUsage(previousUsage,roundUsage);
  if(finishReason==='length'){
    if(attempt===0 && maxContinuations>0 && !full.length && reasoningFull.trim()){
      yield {type:'tick',elapsedSec:Math.round((Date.now()-startedAt)/1000),message:`${label} 推理达到长度上限，正在改为直接输出完整内容…`};
      // No answer was emitted: retry the original request once without another reasoning budget.
      continue;
    }
    if(attempt>=maxContinuations || full.length===roundStart || full.length>2_000_000){
      yield {type:'error',message:`${label} 输出达到本次长度上限（finish_reason=length）${attempt?`，已续写 ${attempt} 次`:''}，内容仍未完成，本次不保存。请按页面拆分后重试。`};
      yield {type:'end',mode:provider};return;
    }
    yield {type:'tick',elapsedSec:Math.round((Date.now()-startedAt)/1000),message:`${label} 正在继续未完成的内容（${attempt+1}/${maxContinuations}），完成并校验后保存…`};
    messages.push({role:'assistant',content:full.slice(roundStart)});
    messages.push({role:'user',content:'上条回复因输出长度限制在最后一个字符处中断。请从断点继续，只输出剩余内容，不重复已有字符，不重新开始，不加解释或新的 Markdown 围栏。保留尚未闭合的 HTML 标签、JSON 字符串和 artifact，直到完整结束。已有内容会与本次输出直接拼接。'});
    continue;
  }
  if(attempt>0 && (finishReason!=='stop' || full.length===roundStart)){
    yield {type:'error',message:`${label} 续写未返回完整结束确认，本次不保存，请重试。`};
    yield {type:'end',mode:provider};return;
  }
  break;
  }

  // GLM 等模型有时把完整 artifact 写进 reasoning_content、content 为空；回收后才能落库。
  if (opts.allowReasoningArtifacts!==false && !full.trim() && /<artifact\b/i.test(reasoningFull)) {
    full = reasoningFull;
    yield { type: "delta", text: full };
  }
  const artifact = extractArtifact(full);
  if (!opts.streamOnly) {
    if (artifact) yield { type: "artifact", content: artifact };
    else if (full.trim()) yield { type: "artifact", content: full.trim() };
    else {
      yield { type: "error", message: `${label} 未返回可保存的内容` };
    }
  } else if (artifact) {
    yield { type: "artifact", content: artifact };
  }
  yield { type: "end", mode: provider };
}

function supportsFileBudget(model:string){return /^(deepseek-v4(?:[.-]|$)|deepseek-flash$)/i.test(model);}

/** Explicit user mode wins over automatic edit complexity; continuation never repeats reasoning. */
function deepSeekReasoningParameters(opts:{reasoningMode?:'light'|'full';fastEdit?:boolean;classifyOnly?:boolean},continuation=false):Record<string,unknown>{
 const disabled=opts.classifyOnly||continuation||(opts.reasoningMode?opts.reasoningMode==='light':opts.fastEdit);
 return disabled?{thinking:{type:'disabled'}}:{thinking:{type:'enabled'},reasoning_effort:'high'};
}

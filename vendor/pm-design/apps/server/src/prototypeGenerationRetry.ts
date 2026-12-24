import type { GenerateEvent } from "./agents/runner.js";

/** Retry only uncommitted prototype generation. Persistence deliberately lives
 * outside this helper, so a failed save or revision conflict is never replayed. */
export async function runValidatedPrototypeGeneration(input: {
  prompt: string;
  cache?: {get:()=>string|null;put:(content:string)=>void;delete:()=>void};
  timeoutMs: number;
  generate: (prompt: string, timeoutMs: number) => AsyncIterable<GenerateEvent>;
  validate: (content: string) => string | Promise<string>;
  onEvent: (event: GenerateEvent) => void;
  onRetry: (reason: string) => void;
  signal?: AbortSignal;
  now?: () => number;
}): Promise<string> {
  const now = input.now || Date.now;
  const deadline = now() + input.timeoutMs;
  let cached:string|null=null;
  try{cached=input.cache?.get()||null;}catch{/* Telemetry/cache availability must not block generation. */}
  if(cached){
    input.signal?.throwIfAborted();
    try{const accepted=await input.validate(cached);input.onEvent({type:'tick',elapsedSec:0,message:'命中同版本生成缓存，已重新校验'});return accepted;}
    catch(error){
      input.signal?.throwIfAborted();
      if(error && typeof error==='object' && 'retryable' in error && error.retryable===false)throw error;
      try{input.cache?.delete();}catch{}
    }
  }
  let prompt = input.prompt;
  let failureReason = "未返回可保存的原型内容";

  for (let attempt = 0; attempt < 2; attempt++) {
    input.signal?.throwIfAborted();
    const remainingMs = deadline - now();
    if (remainingMs <= 0) {
      throw new Error(`原型生成已达到总时限：${failureReason}`);
    }
    let artifact: string | null = null;
    for await (const event of input.generate(prompt, attempt === 0 ? remainingMs : Math.min(remainingMs, 120_000))) {
      input.signal?.throwIfAborted();
      // A process/network failure is not a rejected candidate. Do not silently
      // repeat potentially costly agent work or expose an error before retry.
      if (event.type === "error") throw new Error(event.message);
      if (event.type === "artifact") artifact = event.content;
      else if (event.type !== "end") input.onEvent(event);
    }

    input.signal?.throwIfAborted();
    try {
      if (!artifact?.trim()) throw new Error("未返回可保存的原型内容");
      const accepted=await input.validate(artifact);
      try{input.cache?.put(accepted);}catch{}
      return accepted;
    } catch (error) {
      if(error && typeof error==='object' && 'retryable' in error && error.retryable===false)throw error;
      failureReason = error instanceof Error ? error.message : String(error);
    }
    input.signal?.throwIfAborted();
    if (attempt === 1) {
      throw new Error(`自动纠正后仍无法保存原型：${failureReason}。正式原型保持不变。`);
    }
    if (now() >= deadline) {
      throw new Error(`原型生成已达到总时限：${failureReason}`);
    }
    input.onRetry(failureReason);
    prompt = `${input.prompt}

【原型自动纠错 — 必须完成实际修复】
上一轮候选尚未保存，具体问题：${failureReason}
请基于原任务与下面的上一轮候选修复问题，重新输出一份完整的 prototype artifact。保留已经实现的用户修改，不要只恢复旧稿、删除交互或回复修复计划。
若删除或重命名表单节点，必须同步修改打开弹窗、初始化和提交函数的依赖；保留必要业务校验，不得让空节点访问中断后续交互。保持授权范围、稳定根节点和其他页面不变。

--- 上一轮未保存候选开始 ---
${artifact || "（未返回原型内容）"}
--- 上一轮未保存候选结束 ---`;
  }
  throw new Error(failureReason);
}

import { type DetectResult, detectAgents } from './agents/detect.js';
import { loadAgentSettings } from './agents/settings.js';
import { runGeneration, IMAGE_GENERATION_TIMEOUT_MS } from './agents/runner.js';
import { stylePreviewPrompt } from './styleTokenSchema.js';
export { stylePreviewPrompt } from './styleTokenSchema.js';


export function extractStylePreviewHtml(output:string) {
  const start=output.search(/<!doctype\s+html|<html[\s>]/i),end=output.toLowerCase().lastIndexOf('</html>');
  if(start<0 || end<start) throw new Error('未生成完整预览，请重试');
  const html=output.slice(start,end+7);
  if(html.length>1_500_000) throw new Error('预览内容过大，请精简规则后重试');
  return html;
}

export function selectStylePreviewAgent(agents: DetectResult[], preferred: string, requested?: unknown) {
  const usable=agents.filter(agent=>agent.available && agent.authOk!==false && agent.id!=='demo');
  if(requested != null && requested !== '') {
    const selected=usable.find(agent=>agent.id===requested);
    if(!selected) throw new Error('所选智能体不可用或未登录，请切换智能体后重试');
    return selected;
  }
  const selected=usable.find(agent=>agent.id===preferred) || usable[0];
  if(!selected) throw new Error('请先连接可用智能体，再生成实际预览');
  return selected;
}

export function stylePreviewError(error: unknown, agentLabel: string) {
  const message=error instanceof Error?error.message:String(error);
  if(/billing|insufficient.{0,30}(balance|credit)|run out of credits|余额不足|欠费/i.test(message)) {
    const provider=/deepseek/i.test(message)?'所用的 DeepSeek 服务':'所用的模型服务';
    return `${agentLabel} ${provider}余额不足，无法生成预览。请在预览上方切换其他可用智能体，或充值后重试。`;
  }
  if(/unauthorized|invalid.{0,8}api.?key|not authenticated|未登录/i.test(message)) return `${agentLabel} 登录或 API 密钥无效，请重新登录或切换智能体。`;
  return `${agentLabel}：${message.slice(0,1200)}`;
}

export async function generateStylePreview(input:Parameters<typeof stylePreviewPrompt>[0] & {agent?:unknown},signal:AbortSignal) {
  const prompt=stylePreviewPrompt(input);
  const settings=loadAgentSettings(), agents=await detectAgents();
  const selected=selectStylePreviewAgent(agents,settings.defaultAgent,input.agent);
  signal.throwIfAborted();
  let output='',artifact='';
  try {
  for await(const event of runGeneration({agent:selected.id,kind:'prototype',prompt,brief:'生成当前样式的实际预览',streamOnly:true,signal,timeoutMs:IMAGE_GENERATION_TIMEOUT_MS})) {
    if(event.type==='delta') output+=event.text;
    if(event.type==='artifact') artifact=event.content;
    if(event.type==='error') throw new Error(event.message);
  }
  signal.throwIfAborted();
  return {html:extractStylePreviewHtml(artifact || output),agentLabel:selected.label};
  } catch(error) {
    if(signal.aborted) throw error;
    throw new Error(stylePreviewError(error,selected.label));
  }
}

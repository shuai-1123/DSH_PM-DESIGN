/** Keep provider refusals distinct from timeouts and local rendering errors. */
export function agentFailureMessage(raw:string):string{
 if(/incomplete_turn|reasoning-only|Agent couldn't generate a response/i.test(raw))return 'OpenClaw 所用模型未返回完整可见答复，未生成原型。请重试或在智能体设置中切换模型。';
 if(/billing|run out of credits|insufficient.{0,30}(balance|credit)/i.test(raw))return '模型服务余额不足，生成已停止。请充值或切换模型后重试。';
 if(/openclaw.*Retrying|ExperimentalWarning: SQLite/i.test(raw)){
  const clean=raw.replace(/\\n/g,'\n').split('\n').filter(line=>!/openclaw: Retrying|ExperimentalWarning: SQLite|might change at any time|show where the warning was created/.test(line)).join('\n').trim();
  return clean||'OpenClaw 已退出，但未返回具体失败原因；Node 切换提示和 SQLite 警告不是失败原因。请重试或切换模型。';
 }
 return /ActionRequiredError[\s\S]*Request blocked|blocked under the model provider.s usage guidelines/i.test(raw)
  ? '模型供应商拒绝了本次请求，任务已停止。具体原因未返回，请查看供应商提示或联系服务方确认。'
  : raw;
}

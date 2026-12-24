/** stderr contains prompts and progress too. Only expose terminal failure lines. */
export function explainCodexFailure(raw: string): string {
  const lines = raw.replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/);
  const errors = lines.flatMap(line => {
    try {
      const event = JSON.parse(line);
      if (event.type === 'turn.failed' || event.type === 'error') {
        const message = event.error?.message || event.message;
        return typeof message === 'string' && !/^Reconnecting\.\.\./i.test(message) ? [message] : [];
      }
    } catch { /* Not a JSONL event. */ }
    const match = line.match(/^ERROR:\s*(.+)$/);
    if (!match || /^Reconnecting\.\.\./i.test(match[1])) return [];
    let message = match[1];
    try {
      const parsed = JSON.parse(message);
      message = parsed.detail || parsed.error?.message || parsed.message || message;
    } catch { /* Plain CLI error. */ }
    return typeof message === 'string' ? [message] : [];
  });
  const failure = errors.at(-1);
  if (!failure) return 'Codex 任务执行失败，未取得明确的终止原因。请查看执行日志或重试。';
  const unsupported = failure.match(/['"]([^'"]+)['"] model is not supported when using Codex with a ChatGPT account/i);
  if (unsupported) {
    return `当前 ChatGPT 登录不支持 Codex 模型「${unsupported[1]}」。请在 Agent 设置中选择“跟随默认配置”或当前账号可用的模型后重试。`;
  }
  return `Codex 执行失败：${failure.slice(0, 1000)}`;
}

/** Conservative portable estimate, not a provider tokenizer or billed usage. */
export function estimateChatTokens(text: string): number {
  let units = 0;
  for (const char of text) units += /[\u3400-\u9fff\uf900-\ufaff]/u.test(char) ? 1.5 : char.codePointAt(0)! > 127 ? 1 : /\s/.test(char) ? .2 : /[a-zA-Z0-9]/.test(char) ? .34 : .6;
  return Math.ceil(units);
}
export type ChatContextReport = {
  management?:'pm'|'native'|'task'; managementReason?:string; nativeAgent?:string; nativeSessionState?:'new'|'resumed';
  nativeInputTokens?:number; nativeOutputTokens?:number;
  estimatedInputTokens: number; inputBudgetTokens: number; contextWindowTokens: number;
  reservedOutputTokens: number; model: string; windowSource: 'configured'|'conservative';
  compressed: boolean; summaryMode: 'none'|'semantic'|'extractive'; referencedDocuments: string[];
};
export function chatContextBudget(model: string, windows: Record<string, number> = {}) {
  const configured = windows[model];
  const valid = Number.isFinite(configured) && configured >= 8192 && configured <= 4_000_000;
  const contextWindowTokens = valid ? Math.floor(configured) : 32768;
  const reservedOutputTokens = Math.min(16384, Math.max(2048, Math.floor(contextWindowTokens * .25)));
  return {contextWindowTokens, reservedOutputTokens,
    // Space for provider envelopes, images and estimation error remains outside this text budget.
    inputBudgetTokens: Math.floor((contextWindowTokens - reservedOutputTokens) * .8),
    model, windowSource: valid ? 'configured' as const : 'conservative' as const};
}
/** Preserve both the introduction and the latest correction, with an explicit omission marker. */
export function fitChatText(text: string, tokens: number): string {
  if (estimateChatTokens(text) <= tokens) return text;
  const marker = '\n[中间内容已节选，不能视为完整原文]\n';
  if (tokens < estimateChatTokens(marker) + 4) return '';
  let low = 0, high = text.length;
  while (low < high) {
    const count = Math.ceil((low + high) / 2), head = Math.ceil(count * .4);
    const candidate = text.slice(0, head) + marker + text.slice(-(count - head) || text.length);
    if (estimateChatTokens(candidate) <= tokens) low = count; else high = count - 1;
  }
  const head = Math.ceil(low * .4), tail = low - head;
  return text.slice(0, head) + marker + (tail ? text.slice(-tail) : '');
}

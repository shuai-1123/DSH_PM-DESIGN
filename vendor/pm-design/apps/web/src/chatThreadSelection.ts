export type SelectableChatThread = {
  id: string;
  scopeId: string;
};

/**
 * 进入某个影响范围时优先恢复该范围自己的对话。
 * 项目级对话仍保留在下拉列表中，但不能自动抢占范围对话，否则它携带的
 * 多范围历史会干扰当前修改；用户仍可在列表中主动切回项目对话。
 */
export function chooseChatThreadForScope<T extends SelectableChatThread>(
  threads: T[],
  scopeId: string,
  preferredThreadId?: string | null,
  currentThreadId?: string | null,
): T | null {
  const scope = String(scopeId || "").trim();
  const preferred = threads.find((thread) => thread.id === preferredThreadId);
  const current = threads.find((thread) => thread.id === currentThreadId);
  if (scope) {
    if (current?.scopeId === scope) return current;
    if (preferred?.scopeId === scope) return preferred;
    const latestScoped = [...threads]
      .reverse()
      .find((thread) => thread.scopeId === scope);
    if (latestScoped) return latestScoped;
  }
  return preferred || current || threads[0] || null;
}

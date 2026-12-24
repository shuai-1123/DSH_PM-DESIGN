// Keep the confirmed turn's business context while using the selected runtime.
export function prototypeScopeContext<T extends { agent: string; model?: string }>(
  original: T, current: { agent: string; model?: string },
): T {
  return { ...original, agent: current.agent, model: current.model };
}

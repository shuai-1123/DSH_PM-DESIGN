/** Shared mode selection support. Execution uses native controls where available, otherwise prompt guidance. */
export type ReasoningMode = 'light' | 'full';
export const reasoningModeAgents = ['openclaw','hermes','cursor','codex','kimi','codebuddy','harness','deepseek','glm','qwen'] as const;
export function supportsReasoningMode(agent:string | null | undefined):boolean {
 return (reasoningModeAgents as readonly string[]).includes(agent || '');
}

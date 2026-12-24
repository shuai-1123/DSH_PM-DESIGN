/** Experimental execution profile. false preserves the pre-experiment execution path. */
export const AI_EXECUTION_OPTIMIZATION_DEFAULT = false;
/** Deployment override: 1 enables, 0 disables. No user-facing setting or global Codex changes. */
export function configuredExecutionOptimization():boolean {
 const value=process.env.PM_DESIGN_AI_EXECUTION_OPTIMIZATION;
 return value==='1'?true:value==='0'?false:AI_EXECUTION_OPTIMIZATION_DEFAULT;
}

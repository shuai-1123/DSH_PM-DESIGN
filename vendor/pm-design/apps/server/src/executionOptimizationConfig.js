"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AI_EXECUTION_OPTIMIZATION_DEFAULT = void 0;
exports.configuredExecutionOptimization = configuredExecutionOptimization;
/** Experimental execution profile. false preserves the pre-experiment execution path. */
exports.AI_EXECUTION_OPTIMIZATION_DEFAULT = false;
/** Deployment override: 1 enables, 0 disables. No user-facing setting or global Codex changes. */
function configuredExecutionOptimization() {
    var value = process.env.PM_DESIGN_AI_EXECUTION_OPTIMIZATION;
    return value === '1' ? true : value === '0' ? false : exports.AI_EXECUTION_OPTIMIZATION_DEFAULT;
}

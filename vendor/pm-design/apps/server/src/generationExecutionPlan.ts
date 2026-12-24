import {ADDITIONAL_API_PROVIDERS} from '../../shared/apiProviders.js';
import type {AgentId} from './agents/settings.js';
export function generationExecutionPlan(input:{agent:AgentId;configuredModel?:string;automatic:boolean;brief:string;scopes:string[];mode:string;hasBase:boolean;aiComplexity?:'light'|'standard'|'high'}){
 const complexity=input.aiComplexity || 'standard';
 let model=input.configuredModel;
 if(input.automatic && input.aiComplexity){
  const provider=input.agent;
  if(provider==='deepseek')model=complexity==='high'?'deepseek-v4-pro':'deepseek-v4-flash';
  if(provider==='qwen')model=ADDITIONAL_API_PROVIDERS.qwen.models[complexity==='light'?1:complexity==='high'?2:0].id;
  if(provider==='glm')model=ADDITIONAL_API_PROVIDERS.glm.models[complexity==='light'?1:0].id;
  // Preserve a configured Kimi model; speed variants need account-specific availability.
 }
 return {complexity,model,scopes:[...new Set(input.scopes)],protocol:input.mode==='free'?'html':'pages/blocks JSON',preserveOtherPages:input.hasBase,parallelism:input.mode==='components'&&!input.hasBase&&input.scopes.length>1&&['deepseek','kimi','qwen','glm','demo'].includes(input.agent)?2:1};
}

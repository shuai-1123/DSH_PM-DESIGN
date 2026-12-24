import{tokenPlanConfigured,tokenPlanSettings,currentTokenPlanModels,configuredPlanModel,tokenPlanView}from'./xiaopTokenPlan.js';
import {visibleXiaopModels} from '../../shared/xiaopModels.js';
import {hermesCloudConfig} from './hermesCloud.js';
export const TENCENT_BASE='https://tokenhub.tencentmaas.com/plan/v3';
// Tencent general Token Plan catalog, verified 2026-11-14. Routing aliases remain accepted for existing configurations.
export const TENCENT_MODELS=[
 ['hy4-flash','Hy4 Flash'],['tc-code-latest','Auto'],['deepseek-v4.1-flash-1017','DeepSeek V4.1 Flash 1017'],['deepseek-v4-pro-0813','DeepSeek V4 Pro 0813'],['deepseek/deepseek-flash','DeepSeek V4.1 Flash · 原厂'],['hy4','Hy4'],['hy4-preview','Hy4 Preview'],['minimax-m3','MiniMax M3'],['minimax-m-3-0','MiniMax M3 · 别名'],['glm-5.3','GLM 5.3'],['glm-5-3','GLM 5.3 · 别名'],['glm-5.3-flash','GLM 5.3 Flash'],['kimi-k2.7-code','Kimi K2.7 Code'],['kimi-k3','Kimi K3'],['mimo-v2.6-flash','MiMo V2.6 Flash'],['glm-5.2','GLM 5.2'],['glm-5-2','GLM 5.2 · 别名'],['minimax-m2.7','MiniMax M2.7 · 11月17日下线'],['minimax-m-2-7','MiniMax M2.7 · 别名 · 11月17日下线'],['deepseek-v4-flash-202605','DeepSeek V4 Flash'],['deepseek/deepseek-v4-flash-0731','DeepSeek V4 Flash 0731 · 原厂'],['deepseek/deepseek-v4-flash','DeepSeek V4 Flash · 原厂'],['deepseek-v4-pro-202606','DeepSeek V4 Pro'],['deepseek/deepseek-v4-pro-0813','DeepSeek V4 Pro 0813 · 原厂'],['deepseek/deepseek-v4-pro','DeepSeek V4 Pro · 原厂'],
].map(([id,name])=>({id,name}));
/** Hermes owns the upstream credentials. Only public model metadata is exposed here. */
export function inferenceConfig(selected?:unknown){
 const config=hermesCloudConfig();
 if(config.modelProvider!=='tencent')return config;
 const model=tokenPlanConfigured()?configuredPlanModel('chat',selected):selected===undefined||selected===''?config.model:selected;
 if(typeof model!=='string'||!(tokenPlanConfigured()?currentTokenPlanModels():TENCENT_MODELS).some(m=>m.id===model))throw new Error('所选模型已不可用，请刷新模型列表');
 return {...config,model};
}
export function providerStatus(){try{const config=inferenceConfig();return {configured:config.isolationPolicy==='stateless-tools-off-v1',provider:'hermes',modelProvider:config.modelProvider,defaultModel:config.model,models:config.modelProvider==='tencent'?visibleXiaopModels(TENCENT_MODELS):[]};}catch{return {configured:false,provider:'hermes',defaultModel:'',models:[]};}}

/** Intent routing is bounded separately and can use a deployment-selected lightweight model. */
export function xiaopIntentModel(selected?:unknown):unknown {
 if(tokenPlanConfigured())return configuredPlanModel('intent',selected);
 if(process.env.PM_XIAOP_INTENT_MODEL)return process.env.PM_XIAOP_INTENT_MODEL;
 try{if(inferenceConfig().modelProvider==='tencent')return 'deepseek-v4.1-flash-1017';}catch{/* Desktop proxy delegates model choice to the gateway. */}
 return selected;
}

/** Auto prioritizes first output for prototypes; explicit model choices remain intact. */
export function xiaopPrototypeModel(selected?:unknown):unknown {
 if(tokenPlanConfigured())return configuredPlanModel('prototype',selected);
 return selected==='tc-code-latest'?process.env.PM_XIAOP_FAST_PROTOTYPE_MODEL||'deepseek-v4.1-flash-1017':selected;
}

/** Ordinary chat starts the answer directly; document analysis and reviews retain bounded reasoning. */
export function xiaopReasoningEffort(path:string,body:{selection?:{mode?:string};reviewAgent?:unknown}):'none'|'low'{
 if(path==='/intent'||body.reviewAgent)return 'low';
 return body.selection?.mode&&body.selection.mode!=='chat'&&body.selection.mode!=='prototype'?'low':'none';
}

/** Auto is a latency-oriented choice across Xiaop chat, not an opaque upstream reasoning alias. */
export function xiaopChatModel(selected?:unknown):unknown {
 if(tokenPlanConfigured())return configuredPlanModel('chat',selected);
 return selected==='tc-code-latest'?process.env.PM_XIAOP_FAST_CHAT_MODEL||'deepseek-v4.1-flash-1017':selected;
}

export async function liveProviderStatus(){if(!tokenPlanConfigured())return providerStatus();const view=await tokenPlanView();return {...providerStatus(),tokenPlan:view.activePlan,planRevision:view.revision,models:view.models,defaultModel:view.profiles[view.activePlan].chat,catalogUpdatedAt:view.catalog.fetchedAt};}

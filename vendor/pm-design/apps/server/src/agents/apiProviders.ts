import {ADDITIONAL_API_PROVIDERS,type AdditionalApiProvider} from '../../../shared/apiProviders.js';
import {getStoredApiSecret} from './secrets.js';
export function apiProviderConfig(id: AdditionalApiProvider) {
 const definition=ADDITIONAL_API_PROVIDERS[id],stored=getStoredApiSecret(id);
 const environment=definition.envKeys.map(key=>String(process.env[key]||'').trim()).find(Boolean)||'';
 return {label:definition.label,apiKey:stored.apiKey||environment,baseUrl:(stored.baseUrl||String(process.env[definition.envBase]||'').trim()||definition.baseUrl).replace(/\/+$/,''),model:String(process.env[definition.envModel]||'').trim()||definition.models[0].id,models:definition.models};
}
export function apiProviderSummary(id: AdditionalApiProvider) {
 const config=apiProviderConfig(id),stored=getStoredApiSecret(id);
 return {hasApiKey:Boolean(config.apiKey),hasStoredApiKey:Boolean(stored.apiKey),source:stored.apiKey?'agent-menu':config.apiKey?'environment':'none',baseUrl:config.baseUrl};
}
export function apiProviderParameters(id: AdditionalApiProvider,model: string,fast: boolean,reasoningMode?: "light" | "full"): Record<string,unknown> {
 // A user choice takes precedence over automatic fast-edit heuristics.
 fast = reasoningMode ? reasoningMode === "light" : fast;
 if(id==='qwen')return {max_tokens:16384,...(/^(qwen-plus|qwen-flash|qwen3(?:\.\d+)?-(?:max|plus|flash|\d+b)(?:-|$))/.test(model)?{enable_thinking:!fast}:{})};
 // GLM 默认/轻量关闭思考：开启时常见把整份 HTML 写进 reasoning_content，正文为空、界面一直“思考中”。
 if(id==='glm')return {max_tokens:16384,...(/^glm-(4\.[567]|5)/.test(model)?{thinking:{type:fast||reasoningMode!=='full'?'disabled':'enabled'}}:{})};
 // K3.1 always reasons; it rejects the K2 thinking switch.
 if(/^kimi-k3(?:[.-]|$)/.test(model))return {max_completion_tokens:32768,reasoning_effort:reasoningMode==='full'?'high':'low'};
 if(/^kimi-k2\.6/.test(model))return {max_tokens:32768,thinking:{type:reasoningMode==='full'?'enabled':'disabled'}};
 return {max_tokens:16384};
}

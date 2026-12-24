"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADDITIONAL_API_PROVIDERS = exports.API_PROVIDER_IDS = void 0;
exports.isApiProvider = isApiProvider;
exports.API_PROVIDER_IDS = ['deepseek', 'kimi', 'glm', 'qwen'];
function isApiProvider(id) { return exports.API_PROVIDER_IDS.includes(id); }
exports.ADDITIONAL_API_PROVIDERS = {
    kimi: { label: 'Kimi', baseUrl: 'https://api.moonshot.cn/v1', envKeys: ['MOONSHOT_API_KEY', 'KIMI_API_KEY'], envBase: 'KIMI_BASE_URL', envModel: 'KIMI_MODEL', models: [{ id: 'kimi-k3.1-pro', label: 'Kimi K3.1 Pro' }, { id: 'kimi-k3.1-pro-highspeed', label: 'Kimi K3.1 Pro 高速版' }, { id: 'kimi-k3', label: 'Kimi K3' }] },
    glm: { label: 'GLM', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', envKeys: ['ZHIPUAI_API_KEY', 'ZHIPU_API_KEY', 'GLM_API_KEY'], envBase: 'GLM_BASE_URL', envModel: 'GLM_MODEL', models: [{ id: 'glm-4.7', label: 'GLM 4.7' }, { id: 'glm-4.7-flashx', label: 'GLM 4.7 FlashX' }] },
    qwen: { label: '千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', envKeys: ['DASHSCOPE_API_KEY', 'QWEN_API_KEY'], envBase: 'QWEN_BASE_URL', envModel: 'QWEN_MODEL', models: [{ id: 'qwen-plus', label: '千问 Plus' }, { id: 'qwen-flash', label: '千问 Flash' }, { id: 'qwen-max', label: '千问 Max' }] },
};

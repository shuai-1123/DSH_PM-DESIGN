import fs from "node:fs";
import { AGENT_SECRETS_PATH, DATA_DIR } from "../config.js";

export type SecretProvider = 'deepseek' | 'kimi' | 'glm' | 'qwen';
type AgentSecrets = Partial<Record<SecretProvider,{apiKey?:string;baseUrl?:string}>>;

function loadSecrets(): AgentSecrets {
  try {
    if (!fs.existsSync(AGENT_SECRETS_PATH)) return {};
    return JSON.parse(fs.readFileSync(AGENT_SECRETS_PATH, "utf8")) as AgentSecrets;
  } catch {
    return {};
  }
}

function saveSecrets(next: AgentSecrets) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(AGENT_SECRETS_PATH, JSON.stringify(next, null, 2), {
    mode: 0o600,
  });
  try {
    fs.chmodSync(AGENT_SECRETS_PATH, 0o600);
  } catch {
    /* Windows 等环境可能不支持 chmod */
  }
}

export function getStoredApiSecret(provider: SecretProvider) {
  const value = loadSecrets()[provider] || {};
  return {
    apiKey: String(value.apiKey || "").trim(),
    baseUrl: String(value.baseUrl || "").trim(),
  };
}

export function updateStoredApiSecret(provider: SecretProvider, patch: {
  apiKey?: string;
  baseUrl?: string;
  clearApiKey?: boolean;
}) {
  const current = loadSecrets();
  const deepseek = { ...(current[provider] || {}) };
  if (patch.clearApiKey) delete deepseek.apiKey;
  else if (patch.apiKey !== undefined && patch.apiKey.trim()) {
    deepseek.apiKey = patch.apiKey.trim();
  }
  if (patch.baseUrl !== undefined) {
    const baseUrl = patch.baseUrl.trim().replace(/\/+$/, "");
    if (baseUrl) deepseek.baseUrl = baseUrl;
    else delete deepseek.baseUrl;
  }
  const next = { ...current, [provider]: deepseek };
  saveSecrets(next);
  return getStoredApiSecret(provider);
}

export const getStoredDeepSeekSecret = () => getStoredApiSecret('deepseek');
export const updateStoredDeepSeekSecret = (patch: Parameters<typeof updateStoredApiSecret>[1]) => updateStoredApiSecret('deepseek',patch);

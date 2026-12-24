import './AgentAdvancedSettings.css';
import {ADDITIONAL_API_PROVIDERS,API_PROVIDER_IDS,isApiProvider,type ApiProviderId} from '../../../shared/apiProviders';
import { useEffect, useMemo, useState, useRef } from "react";
import { api, type AgentId } from "../api";
import { AgentIcon } from "./AgentIcon";

type AgentConfig = {
  command: string;
  args: string[];
  promptViaStdin: boolean;
  model?: string;
};

type AgentSettings = Record<Exclude<AgentId,"demo">, AgentConfig> & {
  defaultAgent: AgentId;
  lastError: string;
};

type AgentStatus = {
  id: AgentId;
  label: string;
  available: boolean;
  currentModel: string | null;
  models: Array<{ id: string; label: string }>;
  authOk: boolean | null;
  authHint: string;
  visionCapable: boolean;
  visionHint: string;
};

type CredentialSummary = Record<ApiProviderId, {
 hasApiKey:boolean;hasStoredApiKey:boolean;source:'agent-menu'|'environment'|'hermes'|'none';baseUrl:string;
}>;
const EMPTY_KEYS = {deepseek:'',kimi:'',glm:'',qwen:''};
const EMPTY_CLEARS = {deepseek:false,kimi:false,glm:false,qwen:false};
const DEFAULT_URLS = {deepseek:'https://api.deepseek.com',...Object.fromEntries(Object.entries(ADDITIONAL_API_PROVIDERS).map(([id,config])=>[id,config.baseUrl]))} as Record<ApiProviderId,string>;

type StatusResponse = {
  agents: AgentStatus[];
  settings: AgentSettings;
  credentials: CredentialSummary;
};

type ConfigurationResponse = Omit<StatusResponse, "agents">;

const CONFIGURABLE = ["codex", "deepseek", "hermes", "openclaw", "kimi", "glm", "qwen", "cursor", "harness", "codebuddy"] as const;
type ConfigurableAgent = (typeof CONFIGURABLE)[number];

const LABELS: Record<ConfigurableAgent, string> = {
  hermes: "Hermes",
  deepseek: "DeepSeek",
  kimi: "Kimi", glm: "GLM", qwen: "千问",
  codex: "Codex",
  codebuddy: "CodeBuddy",
  harness: "DeepSeek Harness",
  cursor: "Cursor",
  openclaw: "OpenClaw",
};

function cloneSettings(value: AgentSettings): AgentSettings {
  return structuredClone(value);
}

export function AgentSettingsPanel({ onView, onAvailabilityChange }: { onView: () => void; onAvailabilityChange?: (count:number|null)=>void }) {
  const [settings, setSettings] = useState<AgentSettings | null>(null);
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [credentials, setCredentials] = useState<CredentialSummary | null>(null);
  const [apiKeys, setApiKeys] = useState({...EMPTY_KEYS});
  const [baseUrls, setBaseUrls] = useState({...DEFAULT_URLS});
  const [clearApiKeys, setClearApiKeys] = useState({...EMPTY_CLEARS});
  const [busy, setBusy] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [defaultBusy, setDefaultBusy] = useState<ConfigurableAgent | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const configurationReady=useRef(false);
  const statusRequest=useRef(0);

  useEffect(() => {
    onView();
  }, [onView]);

  async function loadConfiguration() {
    setError("");
    const data = await api<ConfigurationResponse>("/api/agents/configuration");
    configurationReady.current=true;
    setSettings(cloneSettings(data.settings));
    setCredentials(data.credentials);
    setBaseUrls(Object.fromEntries(API_PROVIDER_IDS.map(id=>[id,data.credentials?.[id]?.baseUrl||DEFAULT_URLS[id]])) as Record<ApiProviderId,string>);
  }

  async function refreshStatus(force = false) {
    const requestId=++statusRequest.current;
    setDetecting(true);
    try {
      const data = await api<StatusResponse>(
        `/api/agents/status${force ? "?force=1" : ""}`,
      );
      if(requestId!==statusRequest.current)return;
      setAgents(data.agents || []);
      setCredentials(data.credentials);
      if(!configurationReady.current){setBaseUrls(Object.fromEntries(API_PROVIDER_IDS.map(id=>[id,data.credentials?.[id]?.baseUrl||DEFAULT_URLS[id]])) as Record<ApiProviderId,string>);configurationReady.current=true;}
      setSettings((current) => current || cloneSettings(data.settings));
    } finally {
      if(requestId===statusRequest.current)setDetecting(false);
    }
  }

  useEffect(() => {
    // 配置读取很快，Agent 探测可能较慢；并行执行可先展示表单，
    // 同时缩短全部状态可用所需的总时间。
    void Promise.allSettled([loadConfiguration(), refreshStatus()]).then(
      (results) => {
        if (results.some((result) => result.status === "fulfilled")) return;
        const reason = results[0]?.status === "rejected" ? results[0].reason : null;
        setError(reason instanceof Error ? reason.message : "Agent 配置加载失败");
      },
    );
  }, []);

  async function setDefaultAgent(id: ConfigurableAgent) {
    if (!settings || settings.defaultAgent === id || defaultBusy) return;
    const previous = settings.defaultAgent;
    setSettings({ ...settings, defaultAgent: id });
    setDefaultBusy(id);
    setError("");
    try {
      const data = await api<{ settings: AgentSettings; message?: string }>(
        "/api/agents/selection",
        { method: "PUT", body: JSON.stringify({ defaultAgent: id }) },
      );
      setSettings((current) =>
        current
          ? { ...current, defaultAgent: data.settings.defaultAgent }
          : cloneSettings(data.settings),
      );
      setMessage(data.message || `${LABELS[id]} 已设为默认智能体`);
    } catch (err) {
      setSettings((current) =>
        current ? { ...current, defaultAgent: previous } : current,
      );
      setError(err instanceof Error ? err.message : "默认智能体切换失败");
    } finally {
      setDefaultBusy(null);
    }
  }

  const statusById = useMemo(
    () => new Map(agents.map((item) => [item.id, item])),
    [agents],
  );

  const availableCount = useMemo(
    () => agents.filter((item) => item.available && item.authOk !== false).length,
    [agents],
  );

  useEffect(()=>{onAvailabilityChange?.(agents.length?availableCount:null);},[agents.length,availableCount,onAvailabilityChange]);

  function patchAgent(id: ConfigurableAgent, patch: Partial<AgentConfig>) {
    setSettings((current) =>
      current
        ? { ...current, [id]: { ...current[id], ...patch } }
        : current,
    );
  }

  async function save() {
    if (!settings) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await api<StatusResponse & { message?: string }>(
        "/api/agents/configuration",
        {
          method: "PUT",
          body: JSON.stringify({
            settings,
            credentials: Object.fromEntries(API_PROVIDER_IDS.map(id=>[id,{
              ...(apiKeys[id].trim()?{apiKey:apiKeys[id].trim()}:{}),
              baseUrl:baseUrls[id].trim(),clearApiKey:clearApiKeys[id],
            }])),
          }),
        },
      );
      setSettings(cloneSettings(data.settings));
      setAgents(data.agents || []);
      setCredentials(data.credentials);
      setApiKeys({...EMPTY_KEYS});
      setClearApiKeys({...EMPTY_CLEARS});
      setMessage(data.message || "Agent 配置已保存");
      void refreshStatus().catch(err=>setError(`配置已保存，但状态检测失败：${err instanceof Error?err.message:"请重试"}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setBusy(false);
    }
  }

  if (!settings) {
    return <div className="panel">{error ? <div className="error">{error}</div> : "正在加载 Agent 配置…"}</div>;
  }


  return (
    <div className="agent-settings-page">
      {!onAvailabilityChange?<section className="panel agent-settings-head">
        <div className="agent-settings-hero-copy">
          <span className="agent-settings-eyebrow">智能体工作台</span>
          <h2>连接你的本机 AI 能力</h2>
          <p>统一管理智能体、模型和连接信息，让每次生成都调用正确的工具。</p>
          <div className="agent-settings-summary">
            <span><strong>{agents.length ? availableCount : "—"}</strong> 个 Agent 可用</span>
          </div>
        </div>
        <div className="agent-settings-hero-side">
          <div className="agent-settings-art" aria-hidden>
            <span className="agent-settings-art-core">AI</span>
            <i className="is-one" /><i className="is-two" /><i className="is-three" />
            <b className="is-one" /><b className="is-two" /><b className="is-three" />
          </div>
        </div>
      </section>:null}

      <div className="agent-settings-grid">
        {CONFIGURABLE.map((id) => {
          const config = settings[id];
          const status = statusById.get(id);
          const isApiModel = isApiProvider(id);
          const keyId = id as ApiProviderId;
          const keySource = credentials?.[keyId]?.source;
          const keyHint = !credentials?.[keyId]?.hasApiKey?'未配置':keySource==='agent-menu'?'已保存在 Agent 配置':keySource==='hermes'?'当前读取自 ~/.hermes/.env':'当前读取自环境变量或项目 .env';
          const statusText = status?.available
            ? status.authOk === false ? "需要登录或配置" : id === "codebuddy" && status.authOk === null ? "已安装 · 待验证" : "可用"
            : isApiModel ? "未配置 Key" : "未检测到";
          return (
            <section
              className={`panel agent-config-card agent-config-card--${id}${settings.defaultAgent === id ? " is-default" : ""}`}
              key={id}
            >
              <header className="agent-config-card-head">
                <span className="agent-config-title">
                  <span className="agent-config-logo">
                    <AgentIcon agent={id} size={26} />
                  </span>
                  <span className="agent-config-name">
                    <strong>{LABELS[id]}</strong>
                    <small>{isApiModel ? "API 模型服务" : "本机智能体"}</small>
                  </span>
                </span>
                <span className="agent-config-head-actions">
                  <span className={`agent-config-status ${status?.available && status.authOk !== false ? "is-ok" : ""}`}>
                    <i aria-hidden />
                    {detecting && !status ? "检测中" : statusText}
                  </span>
                  <button
                    type="button"
                    className={`agent-default-toggle${settings.defaultAgent === id ? " is-active" : ""}`}
                    aria-pressed={settings.defaultAgent === id}
                    disabled={Boolean(defaultBusy)}
                    onClick={() => void setDefaultAgent(id)}
                  >
                    {settings.defaultAgent === id
                      ? "默认智能体"
                      : defaultBusy === id
                        ? "设置中…"
                        : "设为默认"}
                  </button>
                </span>
              </header>

              {isApiModel ? (
                <>
                  <label className="field">
                    <span>API Key</span>
                    <input
                      type="password"
                      value={apiKeys[keyId]||""}
                      placeholder={keyHint}
                      autoComplete="new-password"
                      onChange={(event) => {
                        setApiKeys(previous=>({...previous,[keyId]:event.target.value}));
                        if (event.target.value) setClearApiKeys(previous=>({...previous,[keyId]:false}));
                      }}
                    />
                  </label>
                  <div className="agent-secret-row">
                    <span className="meta">{keyHint}</span>
                    {credentials?.[keyId]?.hasStoredApiKey ? (
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => {
                          setApiKeys(previous=>({...previous,[keyId]:""}));
                          setClearApiKeys(previous=>({...previous,[keyId]:true}));
                        }}
                      >
                        {clearApiKeys[keyId] ? "保存后清除" : "清除已保存 Key"}
                      </button>
                    ) : null}
                  </div>
                  <label className="field">
                    <span>Base URL</span>
                    <input value={baseUrls[keyId]||""} onChange={(event) => setBaseUrls(previous=>({...previous,[keyId]:event.target.value}))} />
                  </label>
                </>
              ) : null}

              <label className="field">
                <span>模型</span>
                {id === "codex" || id === "codebuddy" || isApiModel ? (
                  <>
                    <input
                      list={`agent-${id}-models`}
                      value={config.model || ""}
                      placeholder="选择或输入模型 ID；留空使用默认模型"
                      onChange={(event) => patchAgent(id, { model: event.target.value })}
                    />
                    <datalist id={`agent-${id}-models`}>
                      {(status?.models || []).map((model) => <option key={model.id} value={model.id}>{model.label}</option>)}
                    </datalist>
                  </>
                ) : status?.models?.length ? (
                  <select value={config.model || status.currentModel || ""} onChange={(event) => patchAgent(id, { model: event.target.value })}>
                    {!config.model ? <option value="">使用 Agent 默认模型</option> : null}
                    {status.models.map((model) => <option key={model.id} value={model.id}>{model.label}</option>)}
                  </select>
                ) : (
                  <input
                    value={config.model || ""}
                    placeholder="留空使用 Agent 默认模型"
                    onChange={(event) => patchAgent(id, { model: event.target.value })}
                  />
                )}
              </label>
              {status?.authHint ? <p className="meta agent-config-hint">{status.authHint}</p> : null}
              {status?.visionHint ? (
                <p className="meta agent-config-hint">
                  识图能力：{status.visionCapable ? "支持" : "不支持"} · {status.visionHint}
                </p>
              ) : null}
              {!isApiModel?<details className="agent-advanced-settings">
                <summary><span>高级设置</span><small>自定义启动方式</small></summary>
                <div className="agent-advanced-body">
                  <p>默认配置通常无需调整，可用于自定义安装或连接排障。</p>
                  <label className="field">
                    <span>启动命令</span>
                    <input value={config.command} onChange={(event) => patchAgent(id, { command: event.target.value })} />
                  </label>
                  <label className="field">
                    <span>启动参数（每行一个）</span>
                    <textarea
                      rows={4}
                      value={config.args.join("\n")}
                      onChange={(event) => patchAgent(id, { args: event.target.value.split("\n").filter(Boolean) })}
                    />
                  </label>
                  <label className="agent-stdin-check">
                    <input
                      type="checkbox"
                      checked={config.promptViaStdin}
                      onChange={(event) => patchAgent(id, { promptViaStdin: event.target.checked })}
                    />
                    通过标准输入传递提示词（stdin）
                  </label>
                </div>
              </details>:null}
            </section>
          );
        })}
      </div>

      <div className="agent-settings-actions">
        <span>保存后将重新检测全部 Agent 的连接状态</span>
        <div>
          <button type="button" className="btn" disabled={busy || detecting} onClick={() => void refreshStatus(true).catch(err=>setError(err instanceof Error?err.message:"检测失败"))}>
            {detecting ? "检测中…" : "重新检测"}
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void save()}>
            {busy ? "保存并检测中…" : "保存 Agent 配置"}
          </button>
        </div>
      </div>
      {error ? <div className="error">{error}</div> : null}
      {message ? <div className="ok">{message}</div> : null}
    </div>
  );
}

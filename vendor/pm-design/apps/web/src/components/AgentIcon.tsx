import type { AgentId } from "../api";

const ICONS: Partial<Record<AgentId, { src: string; label: string }>> = {
  xiaop: { src: "/icon-192.png", label: "PM Design官方" },
  hermes: { src: "/agent-icons/hermes.png", label: "Hermes" },
  deepseek: { src: "/agent-icons/deepseek.svg?v=2", label: "DeepSeek" },
  kimi: { src: "/agent-icons/kimi.ico?v=1", label: "Kimi" },
  glm: { src: "/agent-icons/glm.ico?v=1", label: "GLM" },
  qwen: { src: "/agent-icons/qwen.png?v=1", label: "千问" },
  codex: { src: "/agent-icons/codex.png", label: "Codex" },
  harness: { src: "/agent-icons/deepseek.svg?v=2", label: "DeepSeek Harness" },
  cursor: { src: "/agent-icons/cursor.png", label: "Cursor" },
  openclaw: { src: "/agent-icons/openclaw.svg?v=1", label: "OpenClaw" },
};

type Props = {
  agent: AgentId | string;
  size?: number;
  className?: string;
};

/** 已配置品牌使用本地图标；其它智能体显示首字母图标。 */
export function AgentIcon({ agent, size = 18, className = "" }: Props) {
  const meta = ICONS[agent as AgentId];
  if (!meta) {
    const letter = agent === "xiaop" ? "P" : String(agent).slice(0, 1).toUpperCase() || "?";
    return (
      <span
        className={`agent-icon agent-icon-fallback ${className}`.trim()}
        style={{ width: size, height: size, fontSize: Math.max(10, size * 0.55) }}
        aria-hidden
      >
        {letter}
      </span>
    );
  }
  return (
    <img
      className={`agent-icon ${className}`.trim()}
      src={meta.src}
      alt=""
      width={size}
      height={size}
      title={meta.label}
      draggable={false}
    />
  );
}

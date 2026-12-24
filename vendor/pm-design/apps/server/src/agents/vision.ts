import type { DetectResult } from "./detect.js";
import {
  isChatCliAgent,
  type ChatCliAgentId,
} from "./settings.js";

export type RoutedVisionAgent = {
  agent: ChatCliAgentId;
  label: string;
  autoSwitched: boolean;
  previousAgent: string;
};

function isUsableVisionAgent(
  item: DetectResult | undefined,
): item is DetectResult & { id: ChatCliAgentId } {
  if (!item || !isChatCliAgent(item.id)) return false;
  if (!item.available || item.authOk === false) return false;
  return item.visionCapable === true;
}

export function listUsableVisionChatAgents(
  agents: DetectResult[],
): Array<{ agent: ChatCliAgentId; label: string }> {
  const out: Array<{ agent: ChatCliAgentId; label: string }> = [];
  for (const id of ["codex", "cursor", "hermes"] as const) {
    const candidate = agents.find((item) => item.id === id);
    if (!isUsableVisionAgent(candidate)) continue;
    out.push({ agent: candidate.id, label: candidate.label });
  }
  return out;
}

/**
 * 图片任务必须路由给真正声明支持视觉的 Agent。
 * 优先保留用户当前选择，未指定时才自动选择；显式选择不可用时交由用户处理。
 */
export function resolveVisionChatAgent(
  agents: DetectResult[],
  preferred?: string | null,
): RoutedVisionAgent | null {
  const requested = String(preferred || "").trim();
  const preferredInfo = agents.find((item) => item.id === requested);
  if (isUsableVisionAgent(preferredInfo)) {
    return {
      agent: preferredInfo.id,
      label: preferredInfo.label,
      autoSwitched: false,
      previousAgent: requested,
    };
  }

  if (requested) return null;

  for (const candidate of listUsableVisionChatAgents(agents)) {
    return {
      agent: candidate.agent,
      label: candidate.label,
      autoSwitched: Boolean(requested && requested !== candidate.agent),
      previousAgent: requested,
    };
  }
  return null;
}

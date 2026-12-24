export type ChatInteractionMode = "modify" | "chat" | "question" | "flow";

/**
 * 新版工作室由用户显式选择对话模式。返回 null 时表示旧客户端，继续走
 * 既有意图识别兼容路径。
 * flow：对话页固定走结构化流程（discovery），不进修改/闲聊分流。
 */
export function parseChatInteractionMode(
  value: unknown,
): ChatInteractionMode | null {
  return value === "modify" || value === "chat" || value === "question" || value === "flow"
    ? value
    : null;
}

export function shouldForceModifyForm(input: {
  mode: ChatInteractionMode | null;
  commandMessage: boolean;
}): boolean {
  return input.mode === "modify" && !input.commandMessage;
}

/** 对话页发普通消息：一律弹出「生成模式」结构化表单。 */
export function shouldForceDiscoveryForm(input: {
  mode: ChatInteractionMode | null;
  commandMessage: boolean;
}): boolean {
  return input.mode === "flow" && !input.commandMessage;
}

export function shouldInferChatIntent(
  mode: ChatInteractionMode | null,
): boolean {
  return mode === null;
}

export function isReadOnlyChatMode(
  mode: ChatInteractionMode | null,
): boolean {
  return mode === "chat" || mode === "question";
}

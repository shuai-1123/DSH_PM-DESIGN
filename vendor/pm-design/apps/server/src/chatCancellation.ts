type ActiveChat = {
  controller: AbortController;
  runId: string;
};

/**
 * 对话取消注册表。
 *
 * cancelledRuns 是短期“取消墓碑”：停止请求可能比创建对话的 POST 更早到达，
 * 因此不能只中止当前 controller，还要阻止同一 runId 随后启动。
 */
export class ChatCancellationRegistry {
  private readonly active = new Map<string, ActiveChat>();
  private readonly cancelledRuns = new Map<string, number>();

  constructor(
    private readonly tombstoneTtlMs = 5 * 60_000,
    private readonly now: () => number = Date.now,
  ) {}

  private projectKey(userId: string, projectId: string, threadId = "") {
    return `${userId}::${projectId}::${threadId || "legacy"}`;
  }

  private runKey(userId: string, projectId: string, runId: string, threadId = "") {
    return `${this.projectKey(userId, projectId, threadId)}::${runId}`;
  }

  private pruneCancelled() {
    const now = this.now();
    for (const [key, expiresAt] of this.cancelledRuns) {
      if (expiresAt <= now) this.cancelledRuns.delete(key);
    }
  }

  register(
    userId: string,
    projectId: string,
    controller: AbortController,
    runId: string,
    threadId = "",
  ) {
    const key = this.projectKey(userId, projectId, threadId);
    const previous = this.active.get(key);
    if (previous && previous.controller !== controller) {
      try {
        previous.controller.abort();
      } catch {
        /* ignore */
      }
    }
    this.active.set(key, { controller, runId });
  }

  /** 精确取消 runId；未传 runId 时仅兼容旧客户端，取消当前活动回合。 */
  cancel(userId: string, projectId: string, runId?: string, threadId = ""): boolean {
    this.pruneCancelled();
    const normalizedRunId = String(runId || "").trim();
    if (normalizedRunId) {
      this.cancelledRuns.set(
        this.runKey(userId, projectId, normalizedRunId, threadId),
        this.now() + this.tombstoneTtlMs,
      );
    }

    const active = this.active.get(this.projectKey(userId, projectId, threadId));
    if (!active || (normalizedRunId && active.runId !== normalizedRunId)) {
      return false;
    }
    try {
      active.controller.abort();
    } catch {
      /* ignore */
    }
    return true;
  }

  isCancelledBeforeStart(userId: string, projectId: string, runId: string, threadId = "") {
    this.pruneCancelled();
    return this.cancelledRuns.has(this.runKey(userId, projectId, runId, threadId));
  }

  isActive(userId: string, projectId: string, runId: string, threadId = "") {
    return this.active.get(this.projectKey(userId, projectId, threadId))?.runId === runId;
  }

  clear(
    userId: string,
    projectId: string,
    controller: AbortController,
    runId: string,
    threadId = "",
  ) {
    const key = this.projectKey(userId, projectId, threadId);
    const active = this.active.get(key);
    if (active?.controller === controller && active.runId === runId) {
      this.active.delete(key);
    }
  }
}

export const chatCancellationRegistry = new ChatCancellationRegistry();

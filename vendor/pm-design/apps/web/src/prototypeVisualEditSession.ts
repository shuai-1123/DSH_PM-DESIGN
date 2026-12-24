/** Node operations must remain bound to the exact formal version shown at entry. */
export type PrototypeVisualEditSession = { html: string; revision: number };

export function createPrototypeVisualEditSession(html: string, revision: number): PrototypeVisualEditSession {
  if (!html.trim() || !Number.isInteger(revision) || revision < 1) {
    throw new Error("正式原型尚未加载完成，请稍后再进入编辑");
  }
  return { html, revision };
}

export function visualEditSaveRevision(session: PrototypeVisualEditSession | null, currentRevision: number): number {
  if (!session || session.revision !== currentRevision) {
    throw new Error("原型版本已更新，本次编辑基于旧版本。请退出编辑并重新选择节点后修改");
  }
  return session.revision;
}

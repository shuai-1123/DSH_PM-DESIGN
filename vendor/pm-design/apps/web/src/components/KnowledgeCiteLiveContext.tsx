import { createContext, useContext, type ReactNode } from "react";

export type KnowledgeCiteLiveValue = {
  projectId: string | null;
  /** 需求名或 Brief，用来把知识整理成「和这个需求相关的影响逻辑」 */
  queryHint?: string;
};

const KnowledgeCiteLiveContext = createContext<KnowledgeCiteLiveValue>({
  projectId: null,
});

export function KnowledgeCiteLiveProvider({
  projectId,
  queryHint,
  children,
}: KnowledgeCiteLiveValue & { children: ReactNode }) {
  return (
    <KnowledgeCiteLiveContext.Provider
      value={{ projectId: projectId || null, queryHint }}
    >
      {children}
    </KnowledgeCiteLiveContext.Provider>
  );
}

export function useKnowledgeCiteLive() {
  return useContext(KnowledgeCiteLiveContext);
}

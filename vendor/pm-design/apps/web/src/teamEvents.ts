/** 切换当前团队后广播，列表页监听后重新拉取数据（无需整页刷新） */
export const TEAM_CHANGED_EVENT = "pm-design-team-changed";

export type TeamInfo = {
  id: string;
  name: string;
  kind: "personal" | "org";
  role?: string;
};

export type TeamChangedDetail = {
  teamId: string;
  teamName: string;
  kind?: "personal" | "org";
};

export function emitTeamChanged(detail: TeamChangedDetail) {
  try {
    window.dispatchEvent(
      new CustomEvent(TEAM_CHANGED_EVENT, { detail }),
    );
  } catch {
    /* ignore */
  }
}

export function subscribeTeamChanged(
  onChange: (detail: TeamChangedDetail) => void,
): () => void {
  const handler = (e: Event) => {
    const ce = e as CustomEvent<TeamChangedDetail>;
    if (ce.detail?.teamId) onChange(ce.detail);
  };
  window.addEventListener(TEAM_CHANGED_EVENT, handler);
  return () => window.removeEventListener(TEAM_CHANGED_EVENT, handler);
}

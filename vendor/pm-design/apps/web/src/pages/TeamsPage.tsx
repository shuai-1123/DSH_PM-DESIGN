import {EmptyState} from "../components/EmptyState";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { TeamManagePanel } from "../components/TeamManagePanel";
import { appNavItems } from "../appNav";
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { TeamInfo } from "../teamEvents";
import { subscribeTeamChanged } from "../teamEvents";

/**
 * 团队设置页：与顶栏「成员与设置」共用同一管理面板。
 * 主路径仍是顶栏下拉；本页作次要入口。
 */
export function TeamsPage() {
  const [activeTeamId, setActiveTeamId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const r = await api<{ teams: TeamInfo[]; activeTeamId: string }>(
      "/api/teams",
    );
    setActiveTeamId(r.activeTeamId || r.teams?.[0]?.id || "");
  }, []);

  useEffect(() => {
    load().catch((e) =>
      setError(e instanceof Error ? e.message : "加载失败"),
    );
    return subscribeTeamChanged((d) => {
      setActiveTeamId(d.teamId);
    });
  }, [load]);

  return (
    <WorkspaceShell items={appNavItems()}>

      <div className="od-main workspace-feature-page">
        <WorkspacePageHeader title="团队" eyebrow="TEAMS" />
        <div className="od-content teams-page">
          <p className="meta">
            在左下角账号上方切换个人版或团队版，通过账号菜单管理团队；本页可管理<strong>当前团队</strong>
            的成员与设置。需求、表单、Skill、样式、原型库、知识库均按当前团队隔离。
          </p>
          {error ? <p className="form-error">{error}</p> : null}
          {activeTeamId ? (
            <TeamManagePanel teamId={activeTeamId} />
          ) : (
            <EmptyState title="还没有团队" description="在左下角账号菜单中创建团队，或接受已有团队的邀请。"/>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}

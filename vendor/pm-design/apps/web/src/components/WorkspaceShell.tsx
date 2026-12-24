import {teamNavItems} from '../appNav';
import { useLocation, useNavigate } from "react-router-dom";
import { menuCommands, type MenuCommand } from "../menuSearch";
import { allowProjectNavigation } from "../projectNavigationGuard";
import type { SettingsTab } from "./SettingsDialog";
import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import {
  subscribeTeamChanged,
  type TeamInfo,
} from "../teamEvents";
import { IconRail, type RailItem } from "./IconRail";
import { SidebarAccountMenu } from "./SidebarAccountMenu";
import { ProjectTabBar } from "./ProjectTabBar";

const MenuSearchDialog = lazy(() => import("./MenuSearchDialog").then(m => ({default:m.MenuSearchDialog})));
const FeedbackDialog = lazy(() => import("./FeedbackDialog").then(m => ({default:m.FeedbackDialog})));
const SettingsDialog = lazy(() => import("./SettingsDialog").then(m => ({default:m.SettingsDialog})));

type Props = {
  items: RailItem[];
  /** 额外页脚，显示在底部用户菜单上方 */
  footer?: ReactNode;
  children: ReactNode;
  /** 当前打开项目（有则高亮对应 Tab，并写入会话） */
  activeProjectId?: string;
  activeProjectName?: string;
  /** 顶栏右侧额外内容 */
  topbarExtra?: ReactNode;
  /** 是否在侧栏底部显示个人版 / 团队版切换，默认 true */
  showTeamSwitcher?: boolean;
  collapseMenuKey?: string;
};

/**
 * 统一壳层：顶栏多项目 Tab + 左侧菜单 + 侧栏底部工作空间切换。
 * 个人版账号不展示团队切换与侧栏「团队」；个人空间同理隐藏侧栏「团队」。
 * 侧栏底部显示用户名称及账号菜单。
 */
export function WorkspaceShell({
  items,
  footer,
  children,
  activeProjectId,
  activeProjectName,
  topbarExtra,
  showTeamSwitcher = true,
  collapseMenuKey,
}: Props) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [feedbackOpen,setFeedbackOpen] = useState(false);
  const [searchOpen,setSearchOpen] = useState(false);
  const [settingsTeamId,setSettingsTeamId]=useState<string|undefined>();
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);
  useEffect(() => {
    if(location.state?.feedbackOpen){
      setFeedbackOpen(true);
      navigate(location.pathname + location.search,{replace:true,state:{...location.state,feedbackOpen:undefined}});
    }
    const requested = location.state?.settingsTab;
    if (["skills","styles","knowledge","agents","storage","plugins","channels","teams"].includes(requested)) {
      setSettingsTab(requested);
      navigate(location.pathname + location.search, {replace:true,state:{...location.state,settingsTab:undefined}});
    }
  }, [location.key]);
  useEffect(()=>{
    const shortcut=(event:KeyboardEvent)=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&!settingsTab&&!feedbackOpen){event.preventDefault();setSearchOpen(value=>!value);}};
    window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);
  },[settingsTab,feedbackOpen]);
  async function selectCommand(command:MenuCommand) {
    if(command.settingsTab){setSearchOpen(false);setSettingsTab(command.settingsTab);return;}
    if(command.to && await allowProjectNavigation(null)){setSearchOpen(false);navigate(command.to);}
  }
  const personalEdition = user?.edition !== "team";
  const [teamKind, setTeamKind] = useState<"personal" | "org" | "">("");

  useEffect(() => {
    if (personalEdition) {
      setTeamKind("personal");
      return;
    }
    let cancelled = false;
    api<{ teams: TeamInfo[]; activeTeamId: string }>("/api/teams")
      .then((r) => {
        if (cancelled) return;
        const active =
          r.teams?.find((t) => t.id === r.activeTeamId) || r.teams?.[0];
        setTeamKind(active?.kind || "");
      })
      .catch(() => {
        if (!cancelled) setTeamKind("");
      });
    const unsub = subscribeTeamChanged((detail) => {
      setTeamKind(detail.kind || "");
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [personalEdition]);

  const railItems = useMemo(() => {
    let next = (personalEdition?items:teamNavItems()).filter((item) => !["/skills","/styles","/knowledge","/agents","/feedback","/settings","/knowledge-square"].includes(item.to));
    // 个人版账号：隐藏全部团队入口；个人空间同理隐藏侧栏「团队」
    if (personalEdition || teamKind === "personal") {
      next = next.filter((item) => item.to !== "/teams");
    }
    // 运营管理入口仅对管理员显示；普通成员可进入 Skill 页面只读查看。
    if (user?.accountRole !== "admin") {
      next = next.filter((item) => item.to !== "/versions" && item.to !== "/reservations" && !item.to.endsWith("/skill-templates"));
    }
    return next;
  }, [items, teamKind, user?.accountRole, personalEdition]);


  return (
    <div className={`od-shell od-shell-desktop${window.pmDesignDesktop ? "" : " is-browser"}`}>
      <div className="od-shell-top">
        <ProjectTabBar
          activeId={activeProjectId}
          activeName={activeProjectName}
        />
        {topbarExtra ? (
          <div className="od-shell-top-extra">{topbarExtra}</div>
        ) : null}

      </div>
      <IconRail
        onSearch={() => setSearchOpen(true)}
        autoCollapseKey={collapseMenuKey}
        items={railItems}
        footer={
          <>
            {footer}
            <SidebarAccountMenu showWorkspaceSwitcher={showTeamSwitcher} onTeams={teamId => {setSettingsTeamId(teamId);setSettingsTab("teams");}} onFeedback={() => setFeedbackOpen(true)} onSettings={() => setSettingsTab("skills")} />
          </>
        }
      />
      <div className="od-shell-body">{children}</div>
      {searchOpen ? <Suspense fallback={null}><MenuSearchDialog commands={menuCommands()} onSelect={selectCommand} onClose={()=>setSearchOpen(false)} /></Suspense> : null}
      {feedbackOpen ? <Suspense fallback={null}><FeedbackDialog onClose={()=>setFeedbackOpen(false)} /></Suspense> : null}
      {settingsTab ? <Suspense fallback={null}><SettingsDialog initialTeamId={settingsTeamId} initialTab={settingsTab} onClose={() => setSettingsTab(null)} /></Suspense> : null}
    </div>
  );
}

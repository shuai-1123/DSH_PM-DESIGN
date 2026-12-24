import {prefetchRoute} from '../routePrefetch';
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AppMenuIcon } from "./AppMenuIcon";
import { useLocation, useNavigate } from "react-router-dom";
import {
  closeOpenProjectTab,
  listOpenProjectTabs,
  subscribeOpenProjectTabs,
  upsertOpenProjectTab,
  type OpenProjectTab,
} from "../openProjectTabs";
import { allowProjectNavigation } from "../projectNavigationGuard";

type Props = {
  /** 当前打开的项目 id（在工作室内时传入） */
  activeId?: string;
  /** 当前项目显示名 */
  activeName?: string;
};

export function ProjectTabBar({ activeId, activeName }: Props) {
  const nav = useNavigate();
  const location = useLocation();
  const [tabs, setTabs] = useState<OpenProjectTab[]>(() =>
    listOpenProjectTabs(),
  );
  const navigatingRef = useRef(false);

  useEffect(() => {
    return subscribeOpenProjectTabs(() => setTabs(listOpenProjectTabs()));
  }, []);

  useEffect(() => {
    if (!activeId) return;
    const path = `${location.pathname}${location.search}`;
    upsertOpenProjectTab({
      id: activeId,
      name: activeName || "未命名",
      path,
    });
  }, [activeId, activeName, location.pathname, location.search]);

  const desktop = true; // Shared browser and desktop tab layout.
  // 浏览器与桌面版均显示首页和已打开项目标签。
  if (tabs.length === 0 && !desktop) return null;

  async function runGuardedNavigation(
    targetProjectId: string | null,
    navigate: () => void,
  ) {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    try {
      if (!(await allowProjectNavigation(targetProjectId))) return;
      navigate();
    } finally {
      navigatingRef.current = false;
    }
  }

  function onSelect(tab: OpenProjectTab) {
    if (tab.id === activeId) return;
    void runGuardedNavigation(tab.id, () => {
      nav(tab.path || `/projects/${tab.id}`);
    });
  }

  function onClose(e: MouseEvent, tab: OpenProjectTab) {
    e.stopPropagation();
    e.preventDefault();
    const closeAndNavigate = () => {
      const { next } = closeOpenProjectTab(tab.id);
      setTabs(listOpenProjectTabs());
      if (tab.id !== activeId) return;
      if (next) {
        nav(next.path || `/projects/${next.id}`);
      } else {
        nav("/requirements");
      }
    };
    if (tab.id !== activeId) {
      closeAndNavigate();
      return;
    }
    const index = tabs.findIndex((item) => item.id === tab.id);
    const remaining = tabs.filter((item) => item.id !== tab.id);
    const next = remaining[Math.min(index, remaining.length - 1)] || null;
    void runGuardedNavigation(next?.id || null, closeAndNavigate);
  }

  return (
    <div
      className={`project-tab-bar${desktop ? " is-desktop" : ""}`}
      role="tablist"
      aria-label="已打开的项目"
    >
      <div className="project-tab-bar-scroll">
        {desktop ? <button type="button" role="tab" onPointerEnter={()=>prefetchRoute("/")} onFocus={()=>prefetchRoute("/")} aria-selected={location.pathname === "/"} className={`project-tab desktop-home-tab${location.pathname === "/" ? " is-active" : ""}`} onClick={() => void runGuardedNavigation(null, () => nav("/"))}><AppMenuIcon name="home" /><span className="project-tab-label">首页</span></button> : null}
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`project-tab${active ? " is-active" : ""}`}
              title={tab.name}
              onPointerEnter={() => prefetchRoute(tab.path || `/projects/${tab.id}`)}
              onFocus={() => prefetchRoute(tab.path || `/projects/${tab.id}`)}
              onClick={() => onSelect(tab)}
              onAuxClick={(e) => {
                if (e.button === 1) onClose(e, tab);
              }}
            >
              <span className="project-tab-icon" aria-hidden>
                {active ? "▦" : "◫"}
              </span>
              <span className="project-tab-label">{tab.name}</span>
              <span
                className="project-tab-close"
                role="button"
                tabIndex={-1}
                title="关闭"
                aria-label={`关闭 ${tab.name}`}
                onClick={(e) => onClose(e, tab)}
              >
                ×
              </span>
            </button>
          );
        })}
        <button
          type="button"
          className="project-tab-add"
          title="打开设计列表"
          aria-label="创建或打开设计"
          onClick={() => {
            void runGuardedNavigation(null, () => nav("/requirements"));
          }}
        >
          +
        </button>
      </div>
    </div>
  );
}

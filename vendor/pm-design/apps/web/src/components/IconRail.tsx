import {prefetchRoute} from '../routePrefetch';
import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useId, useRef, useState } from "react";
import { AiLoadingRobot } from "./AiLoadingRobot";
import { BrandMark } from "./BrandMark";
import { AppMenuIcon, type AppMenuIconName } from "./AppMenuIcon";

const STORAGE_KEY = "pm-design-rail-collapsed";

export type RailItem = {
  to: string;
  label: string;
  icon: AppMenuIconName;
  end?: boolean;
  onClick?: () => void;
  children?: RailItem[];
};

type Props = {
  items: RailItem[];
  footer?: React.ReactNode;
  autoCollapseKey?: string;
  onSearch?: () => void;
  /** @deprecated 品牌已统一为 BrandMark，保留参数避免调用方报错 */
  brandTitle?: string;
};

export function IconRail({ items, footer, autoCollapseKey, onSearch }: Props) {
  const [collapsed, setCollapsed] = useState(() => {
    if (autoCollapseKey) return true;
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return true;
    }
  });
  const location = useLocation();
  const compact = true; // Web and desktop share the permanent icon rail.
  const [assetsOpen,setAssetsOpen] = useState(() => !compact && ["/prototype-library","/documents"].includes(location.pathname));
  useEffect(()=>{setAssetsOpen(!compact && ['/prototype-library','/documents'].includes(location.pathname));},[location.pathname,compact]);
  const [version, setVersion] = useState(__PM_DESIGN_VERSION__);

  useEffect(() => {
    let cancelled = false;
    window.pmDesignDesktop?.getVersion().then((value) => {
      if (!cancelled && value) setVersion(value);
    }).catch(() => { /* Keep the build version when IPC is unavailable. */ });
    return () => { cancelled = true; };
  }, []);

  const [preview, setPreview] = useState(false);
  const panelId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const visible = compact || !collapsed || preview;
  useEffect(() => {
    if (!compact || !assetsOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) setAssetsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [compact, assetsOpen]);

  useEffect(() => {
    if (autoCollapseKey) {
      setCollapsed(true);
      setPreview(false);
    }
  }, [autoCollapseKey]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  return (
    <div
      className={`icon-rail-host${collapsed && !compact ? " is-hidden" : ""}${compact ? " is-desktop" : ""}`}
      onPointerLeave={() => {
        if (!panelRef.current?.contains(document.activeElement)) setPreview(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) { setPreview(false); if (compact) setAssetsOpen(false); }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && compact) { setAssetsOpen(false); }
        if (event.key === "Escape" && collapsed && !compact) {
          setPreview(false);
          toggleRef.current?.focus();
        }
      }}
    >
      {collapsed && !compact && <div className="icon-rail-hover-edge" onPointerEnter={() => setPreview(true)} aria-hidden="true" />}
      {!compact && <div className="icon-rail-windowbar">
        <button
          ref={toggleRef}
          type="button"
          className="icon-rail-toggle"
          onPointerEnter={(event) => {
            if (event.pointerType !== "touch" && collapsed) setPreview(true);
          }}
          onClick={() => {
            setCollapsed((value) => !value);
            setPreview(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && collapsed) {
              event.preventDefault();
              setPreview(true);
            }
          }}
          title={collapsed ? "固定展开菜单" : "隐藏菜单"}
          aria-label={collapsed ? "固定展开菜单" : "隐藏菜单"}
          aria-expanded={visible}
          aria-controls={panelId}
          aria-pressed={!collapsed}
        >
          <AppMenuIcon name="sidebar" />
        </button>
      </div>}
      <aside ref={panelRef} id={panelId} aria-label="主菜单" className={`icon-rail expanded${collapsed && !compact ? " is-floating" : ""}`} hidden={!visible}>
        <div className="icon-rail-top">
          {compact ? <NavLink to="/" className="desktop-rail-brand" title="PM Design" aria-label="PM Design 首页"><img src="/pm-design-blue-v2.png" alt="PM Design" /></NavLink> : <BrandMark variant="rail" />}
          <span className="icon-rail-version" title={`当前版本 ${version}`}>{version}</span>
          {onSearch ? <button type="button" className="icon-rail-search" aria-label="搜索功能" data-menu-tooltip="搜索（⌘ / Ctrl K）" onClick={onSearch}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></button> : null}
        </div>

        <nav className="icon-rail-nav">
          {items.map((item) => item.children ? (
            <div className="icon-rail-group" key={item.to}>
              <button type="button" data-menu-tooltip={item.label} aria-label={item.label} className={`icon-rail-item icon-rail-group-toggle${item.children.some(child=>location.pathname===child.to)?" active":""}`} aria-expanded={assetsOpen} onClick={()=>setAssetsOpen(value=>!value)}>
                <span className="icon-rail-glyph"><AppMenuIcon name={item.icon}/></span><span className="icon-rail-label">{item.label}</span><span className="icon-rail-group-chevron" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none"><path d={assetsOpen ? "m4 6 4 4 4-4" : "m6 4 4 4-4 4"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
              </button>
              {assetsOpen ? <div className="icon-rail-children">{item.children.map(child=><NavLink key={child.to} to={child.to} onPointerEnter={()=>prefetchRoute(child.to)} onFocus={()=>prefetchRoute(child.to)} end={child.end} className={({isActive})=>`icon-rail-item${isActive?' active':''}`}><span className="icon-rail-child-label">{child.label}</span></NavLink>)}</div> : null}
            </div>
          ) : (
            <NavLink
              key={item.to + item.label}
              to={item.to}
              onPointerEnter={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              end={item.end}
              aria-label={item.label}
              data-menu-tooltip={item.label}
              onClick={(event) => { setAssetsOpen(false); if(item.to === "/settings" && item.onClick) event.preventDefault(); item.onClick?.(); }}
              className={({ isActive }) =>
                isActive ? "icon-rail-item active" : "icon-rail-item"
              }
            >
              <span className="icon-rail-glyph" aria-hidden>
                {item.to === "/xiaop" ? <AiLoadingRobot /> : <AppMenuIcon name={item.icon} />}
              </span>
              <span className="icon-rail-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="icon-rail-footer">{footer}</div>

      </aside>
    </div>
  );
}

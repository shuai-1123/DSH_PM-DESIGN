import type { ReactElement } from "react";
import type { BuilderBlockType, ScopePlatform } from "../scopeBuilder";

type Props = {
  /** 当前影响范围是弹窗时，只显示「弹窗」 */
  surfaceKind: "screen" | "modal" | "drawer";
  /** 端类型文案 */
  platform?: ScopePlatform | null;
  disabled?: boolean;
  onPick: (type: BuilderBlockType) => void;
};

const ITEMS: Array<{
  type: BuilderBlockType;
  label: string;
  forScreen: boolean;
  forModal: boolean;
  /** 仅移动端显示（如返回） */
  mobileOnly?: boolean;
  /** 仅 Web 显示 */
  webOnly?: boolean;
}> = [
  { type: "menu", label: "菜单", forScreen: true, forModal: false },
  { type: "table", label: "列表", forScreen: true, forModal: false },
  { type: "modal", label: "弹窗", forScreen: true, forModal: true },
  { type: "detail", label: "表单", forScreen: true, forModal: false },
  { type: "query", label: "查询条件", forScreen: true, forModal: false },
  { type: "action", label: "操作项", forScreen: true, forModal: false },
  {
    type: "back",
    label: "返回",
    forScreen: true,
    forModal: false,
    mobileOnly: true,
  },
  {
    type: "pageTitle",
    label: "页面标题",
    forScreen: true,
    forModal: false,
    mobileOnly: true,
  },
  {
    type: "shortcut",
    label: "快捷卡片",
    forScreen: true,
    forModal: false,
    mobileOnly: true,
  },
  {
    type: "cardList",
    label: "卡片列表",
    forScreen: true,
    forModal: false,
    mobileOnly: true,
  },
];

function IconList() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <rect x="2" y="2" width="5" height="5" rx="1" fill="#3b82f6" opacity="0.9" />
      <rect x="9" y="2" width="5" height="5" rx="1" fill="#93c5fd" />
      <rect x="2" y="9" width="5" height="5" rx="1" fill="#93c5fd" />
      <rect x="9" y="9" width="5" height="5" rx="1" fill="#3b82f6" opacity="0.9" />
    </svg>
  );
}

function IconModal() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <rect
        x="2.5"
        y="3.5"
        width="11"
        height="9"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M5 7.5h6M5 10h4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconDetail() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <rect
        x="3"
        y="2"
        width="10"
        height="12"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconQuery() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <circle
        cx="7"
        cy="7"
        r="3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M10 10l3 3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconAction() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <rect
        x="2"
        y="5"
        width="12"
        height="6"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M5 8h6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconMenu() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M3 4h10M3 8h10M3 12h7"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconBack() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M10 3.5L5.5 8 10 12.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPageTitle() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M3 4h10M5.5 4v8M10.5 4v8M4.5 12h7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconShortcut() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <rect
        x="1.5"
        y="2.5"
        width="13"
        height="11"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect x="3.5" y="5.5" width="3" height="3" rx="0.6" fill="currentColor" opacity="0.85" />
      <rect x="6.5" y="5.5" width="3" height="3" rx="0.6" fill="currentColor" opacity="0.45" />
      <rect x="9.5" y="5.5" width="3" height="3" rx="0.6" fill="currentColor" opacity="0.85" />
    </svg>
  );
}

function IconCardList() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <rect
        x="2"
        y="2"
        width="12"
        height="5.5"
        rx="1.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect
        x="2"
        y="9"
        width="12"
        height="5"
        rx="1.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M4 4.2h5M4 10.8h4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const ICONS: Record<BuilderBlockType, () => ReactElement> = {
  menu: IconMenu,
  table: IconList,
  modal: IconModal,
  detail: IconDetail,
  query: IconQuery,
  action: IconAction,
  back: IconBack,
  pageTitle: IconPageTitle,
  shortcut: IconShortcut,
  cardList: IconCardList,
};

/** 原型上方组件条：点击后弹窗配置，确认写回页面 */
export function ScopeComponentToolbar({
  surfaceKind,
  platform,
  disabled,
  onPick,
}: Props) {
  const isModal = surfaceKind === "modal" || surfaceKind === "drawer";
  const isMobile = platform === "mobile";
  const items = ITEMS.filter((i) => {
    if (isModal ? !i.forModal : !i.forScreen) return false;
    if (i.mobileOnly && !isMobile) return false;
    if (i.webOnly && isMobile) return false;
    return true;
  });
  const platformLabel = isMobile ? "移动端" : "web端";

  return (
    <div className="scope-comp-toolbar" aria-label="原型组件">
      <span className="scope-comp-platform">{platformLabel}</span>
      <div className="scope-comp-list">
        {items.map((item) => {
          const Icon = ICONS[item.type];
          return (
            <button
              key={item.type}
              type="button"
              className="scope-comp-chip"
              disabled={disabled}
              title={`添加${item.label}`}
              onClick={() => onPick(item.type)}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

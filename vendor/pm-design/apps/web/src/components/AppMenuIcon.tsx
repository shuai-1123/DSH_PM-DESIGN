export type AppMenuIconName =
  | "home"
  | "requirements"
  | "collection"
  | "design"
  | "drawing"
  | "skills"
  | "prototype-library"
  | "styles"
  | "knowledge"
  | "knowledge-square"
  | "documents"
  | "teams"
  | "agents"
  | "settings"
  | "feedback"
  | "logout"
  | "sidebar"
  | "collapse"
  | "expand";

type Props = {
  name: AppMenuIconName;
};

const commonProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  focusable: false,
  "aria-hidden": true,
};

/**
 * PM Design 主菜单图标。
 * 所有图标共用 24px 网格、圆角端点和相同线宽，避免系统字符在不同平台下跳动。
 */
export function AppMenuIcon({ name }: Props) {
  const paths = {
    home: (
      <>
        <path d="M3.75 10.65 12 3.9l8.25 6.75" />
        <path d="M5.75 9.35v9.4c0 .75.6 1.35 1.35 1.35h9.8c.75 0 1.35-.6 1.35-1.35v-9.4" />
        <path className="app-menu-icon-accent" d="M9.35 20.1v-5.5h5.3v5.5" />
      </>
    ),
    drawing: (<><rect x="3" y="8" width="7" height="8" rx="2" /><path d="M10 12h4m0-6v12m0-12h3m-3 12h3" /><rect x="17" y="3.5" width="5" height="5" rx="1.5" /><rect x="17" y="15.5" width="5" height="5" rx="1.5" /></>),
    design: (
      <>
        <path d="M12.5 4.25H5.75A2 2 0 0 0 3.75 6.25v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V11.5" />
        <path className="app-menu-icon-accent" d="m10 14 1-4 7-7a1.4 1.4 0 0 1 2 0l1 1a1.4 1.4 0 0 1 0 2l-7 7-4 1Z" />
        <path d="m16.5 4.5 3 3M7.5 17h6" />
      </>
    ),
    collection: (<><path d="M5 10.5 3.5 15v4a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-4L19 10.5"/><path d="M3.5 15h5l1.5 2h4l1.5-2h5"/><path className="app-menu-icon-accent" d="M12 3.5v8m-3-3 3 3 3-3"/></>),
    requirements: (
      <>
        <rect x="4.25" y="3.25" width="15.5" height="17.5" rx="2.25" />
        <path className="app-menu-icon-accent" d="m7.65 8.2 1.15 1.15 2.05-2.2" />
        <path d="M13.25 8.3h3.3M7.65 14h8.9M7.65 17.25h6.25" />
      </>
    ),
    skills: (
      <>
        <path d="m12 3.25 1.35 3.4L16.75 8l-3.4 1.35L12 12.75l-1.35-3.4L7.25 8l3.4-1.35L12 3.25Z" />
        <path className="app-menu-icon-accent" d="m18.15 13.1.8 2.05 2.05.8-2.05.8-.8 2.05-.8-2.05-2.05-.8 2.05-.8.8-2.05Z" />
        <path d="m6.1 13.7.65 1.65 1.65.65-1.65.65-.65 1.65-.65-1.65L3.8 16l1.65-.65.65-1.65Z" />
      </>
    ),
    "prototype-library": (
      <>
        <rect x="3.5" y="4" width="13.5" height="12" rx="2" />
        <path d="M3.5 7.6h13.5" />
        <path className="app-menu-icon-accent" d="M7 19.75h11.25A2.25 2.25 0 0 0 20.5 17.5V8.75" />
        <path d="M6.25 5.8h.01M8.5 5.8h.01" />
      </>
    ),
    styles: (
      <>
        <path d="M12 3.25a8.75 8.75 0 1 0 0 17.5h1.15a1.75 1.75 0 0 0 0-3.5h-.65a1.55 1.55 0 0 1 0-3.1h2.1A6.15 6.15 0 0 0 20.75 8 8.75 8.75 0 0 0 12 3.25Z" />
        <circle className="app-menu-icon-accent" cx="7.65" cy="10.1" r=".8" fill="currentColor" stroke="none" />
        <circle cx="9.4" cy="6.9" r=".8" fill="currentColor" stroke="none" />
        <circle cx="13.2" cy="6.25" r=".8" fill="currentColor" stroke="none" />
        <circle cx="16.5" cy="8.15" r=".8" fill="currentColor" stroke="none" />
      </>
    ),
    knowledge: (
      <>
        <path d="M4 5.6c2.5-.8 5.25-.35 8 1.35v13.1c-2.75-1.7-5.5-2.15-8-1.35V5.6Z" />
        <path d="M20 5.6c-2.5-.8-5.25-.35-8 1.35v13.1c2.75-1.7 5.5-2.15 8-1.35V5.6Z" />
        <path className="app-menu-icon-accent" d="M7 9.2c1.1-.05 2.1.2 3.05.7M14 9.9c.95-.5 1.95-.75 3.05-.7" />
      </>
    ),
    "knowledge-square": (
      <>
        <rect x="3.75" y="4" width="16.5" height="16" rx="2.5" />
        <path className="app-menu-icon-accent" d="M7.2 8h9.6M7.2 11.5h6.1M7.2 15h8.2" />
        <path d="m16.1 13.7.55 1.35 1.35.55-1.35.55-.55 1.35-.55-1.35-1.35-.55 1.35-.55.55-1.35Z" />
      </>
    ),
    documents: (
      <>
        <path d="M6 3.5h7.15L18 8.35V20.5H6V3.5Z" />
        <path className="app-menu-icon-accent" d="M13 3.5v5h5" />
        <path d="M8.8 12.25h6.4M8.8 15.25h6.4M8.8 18.25h4" />
      </>
    ),
    teams: (
      <>
        <circle cx="9" cy="8.25" r="3" />
        <path d="M3.75 19.6v-1.35A4.25 4.25 0 0 1 8 14h2a4.25 4.25 0 0 1 4.25 4.25v1.35" />
        <path className="app-menu-icon-accent" d="M15.2 5.75a2.75 2.75 0 0 1 0 5.35M16.5 14.1a4.15 4.15 0 0 1 3.75 4.15v1.35" />
      </>
    ),
    agents: (
      <>
        <path d="m12 3.2 7.45 4.3v9L12 20.8l-7.45-4.3v-9L12 3.2Z" />
        <path className="app-menu-icon-accent" d="m12 7.4.9 2.25 2.25.9-2.25.9L12 13.7l-.9-2.25-2.25-.9 2.25-.9L12 7.4Z" />
        <path d="M7.5 16.25h9" />
      </>
    ),
    settings: (
      <>
        <path d="M4 7h5M15 7h5M4 17h3M13 17h7" />
        <circle className="app-menu-icon-accent" cx="12" cy="7" r="3" />
        <circle cx="10" cy="17" r="3" />
      </>
    ),
    feedback: (
      <>
        <path d="M4 5.75A2.25 2.25 0 0 1 6.25 3.5h11.5A2.25 2.25 0 0 1 20 5.75v8.5a2.25 2.25 0 0 1-2.25 2.25H10l-4.75 3v-3.2A2.25 2.25 0 0 1 4 14.25v-8.5Z" />
        <path className="app-menu-icon-accent" d="M8 8h8M8 11.75h5.25" />
      </>
    ),
    logout: (
      <>
        <path d="M10 4.25H5.75A1.75 1.75 0 0 0 4 6v12a1.75 1.75 0 0 0 1.75 1.75H10" />
        <path className="app-menu-icon-accent" d="M14.25 8 18.5 12l-4.25 4M8.5 12h10" />
      </>
    ),
    sidebar: (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
        <path d="M9 4.5v15" />
      </>
    ),
    collapse: <path d="m14.5 7-5 5 5 5" />,
    expand: <path d="m9.5 7 5 5-5 5" />,
  } satisfies Record<AppMenuIconName, React.ReactNode>;

  return <svg {...commonProps}>{paths[name]}</svg>;
}

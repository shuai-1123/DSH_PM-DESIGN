import type { RailItem } from "./components/IconRail";

const LAST_PROJECT_KEY = "pm-design-last-project-id";

export function rememberLastProjectId(projectId: string) {
  try {
    localStorage.setItem(LAST_PROJECT_KEY, projectId);
  } catch {
    /* ignore */
  }
}

export function readLastProjectId(): string {
  try {
    return localStorage.getItem(LAST_PROJECT_KEY) || "";
  } catch {
    return "";
  }
}

/**
 * 侧栏菜单（个人空间由 WorkspaceShell 隐藏「团队」；非管理员隐藏「版本」）。
 * Skill、样式、知识库、Agent、存储与插件统一放在设置弹窗；反馈位于账号菜单。
 * 团队：主路径在顶栏右上角切换；组织团队侧栏「团队」为次要入口（成员与设置）。
 * 预约、账号及版本发布位于独立 /admin 后台。
 * Agent / 设置：账号与本机级功能，永远走全局路由，不依赖最近项目权限。
 */
export function appNavItems(_projectId?: string): RailItem[] {
  return [
    { to: "/", label: "首页", icon: "home", end: true },
    { to: "/requirement-collection", label: "需求收集", icon: "collection", end: true },
    { to: "/requirement-pool", label: "需求池", icon: "requirements", end: true },
    { to: "/drawings", label: "画图", icon: "drawing", end: true },
    { to: "/requirements", label: "设计", icon: "design", end: true },
    {
      to: "product-assets", label: "产品沉淀", icon: "prototype-library",
      children: [
        {to:"/prototype-library",label:"原型库",icon:"prototype-library",end:true},
        {to:"/documents",label:"文档库",icon:"documents",end:true},
      ],
    },
    {
      to: "/teams",
      label: "团队",
      icon: "teams",
      end: true,
    },
  ];
}

/** Team data-plane navigation intentionally exposes only shared product features. */
export function teamNavItems(): RailItem[] {
 return [
  {to:'/',label:'首页',icon:'home',end:true},
  {to:'/requirements',label:'设计',icon:'design',end:true},
  {to:'/prototype-library',label:'原型库',icon:'prototype-library',end:true},
 ];
}

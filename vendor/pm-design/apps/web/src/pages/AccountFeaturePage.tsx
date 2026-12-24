import { Navigate } from "react-router-dom";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { lazy, Suspense } from "react";
import { appNavItems } from "../appNav";
import { useAuth } from "../auth";

const FlowFormsPanel = lazy(() => import("../components/FlowFormsPanel").then((m) => ({ default: m.FlowFormsPanel })));
const SkillTemplatesPanel = lazy(() => import("../components/SkillTemplatesPanel").then((m) => ({ default: m.SkillTemplatesPanel })));
const PrototypeLibraryPanel = lazy(() => import("../components/PrototypeLibraryPanel").then((m) => ({ default: m.PrototypeLibraryPanel })));
const StylesPanel = lazy(() => import("../components/StylesPanel").then((m) => ({ default: m.StylesPanel })));
const KnowledgePanel = lazy(() => import("../components/KnowledgePanel").then((m) => ({ default: m.KnowledgePanel })));
const AgentSettingsPanel = lazy(() => import("../components/AgentSettingsPanel").then((m) => ({ default: m.AgentSettingsPanel })));
const SettingsPanel = lazy(() => import("../components/SettingsPanel").then((m) => ({ default: m.SettingsPanel })));
const noop = () => undefined;

type Kind =
  | "forms"
  | "skills"
  | "prototype-library"
  | "styles"
  | "knowledge"
  | "agents"
  | "settings";

type Props = {
  kind: Kind;
};

/**
 * 表单 / Skill / 原型库 / 样式 / 知识库：按当前团队直接展示，无需先打开需求。
 */
export function AccountFeaturePage({ kind }: Props) {
  const { user } = useAuth();
  if (["skills","styles","knowledge","agents","settings"].includes(kind)) return <Navigate to="/" replace state={{settingsTab:kind === "settings" ? "skills" : kind}} />;
  const canEditSkill = user?.accountRole === "admin";
  const title =
    kind === "forms"
      ? "表单"
      : kind === "skills"
        ? "skill"
        : kind === "prototype-library"
          ? "原型库"
          : kind === "styles"
            ? "样式"
            : kind === "knowledge"
              ? "知识库"
              : kind === "agents"
                ? "agent"
                : "设置";

  return (
    <WorkspaceShell items={appNavItems()}>

      <div className="od-main workspace-feature-page">
        <WorkspacePageHeader title={title} eyebrow={{forms:"FORMS",skills:"SKILLS","prototype-library":"PROTOTYPE LIBRARY",styles:"STYLES",knowledge:"KNOWLEDGE BASE",agents:"AGENTS",settings:"SETTINGS"}[kind]} />
        <div
          className={`od-content${
            kind === "skills"
              ? " od-content-skill"
              : kind === "prototype-library"
                ? " od-content-proto-lib"
                : ""
          }`}
        >
          <Suspense fallback={<div className="feature-panel-loading">正在加载…</div>}>
            {kind === "forms" ? (
              <FlowFormsPanel canEdit onView={noop} />
            ) : kind === "skills" ? (
              <SkillTemplatesPanel
                canEdit={canEditSkill}
                onView={noop}
              />
            ) : kind === "prototype-library" ? (
              <PrototypeLibraryPanel canEdit onView={noop} />
            ) : kind === "styles" ? (
              <StylesPanel canEdit onView={noop} />
            ) : kind === "knowledge" ? (
              <KnowledgePanel canEdit onView={noop} />
            ) : kind === "agents" ? (
              <AgentSettingsPanel onView={noop} />
            ) : (
              <SettingsPanel onView={noop} />
            )}
          </Suspense>
        </div>
      </div>
    </WorkspaceShell>
  );
}

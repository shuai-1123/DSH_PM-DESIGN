import {ReviewWindowPage} from './pages/ReviewWindowPage';
import {GenerationActivity} from './components/GenerationActivity';
import { InstalledReleaseHighlights } from "./components/ReleaseHighlightsDialog";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import { LoginPage } from "./pages/LoginPage";
import { AppLaunchScreen } from "./components/AppLaunchScreen";

const AdminXiaopModelsPage = lazy(() => import('./pages/AdminXiaopModelsPage').then(module=>({default:module.AdminXiaopModelsPage})));
const RequirementCollectionPage = lazy(() => import('./pages/RequirementCollectionPage').then(m=>({default:m.RequirementCollectionPage})));
const RequirementPoolPage = lazy(() => import("./pages/RequirementPoolPage").then(module => ({default:module.RequirementPoolPage})));
const AdminNewsSourcesPage = lazy(() => import("./pages/AdminNewsSourcesPage").then(module => ({default:module.AdminNewsSourcesPage})));
const IntegrationsPage = lazy(() => import("./pages/IntegrationsPage").then(module => ({default:module.IntegrationsPage})));
const AdminTeamApplicationsPage = lazy(() => import("./pages/AdminTeamApplicationsPage").then(module => ({default:module.AdminTeamApplicationsPage})));
const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage").then(module => ({default:module.AdminLoginPage})));
const HelpCenterPage = lazy(() => import("./pages/HelpCenterPage").then(m=>({default:m.HelpCenterPage})));
const AdminHelpCenterPage = lazy(() => import("./pages/AdminHelpCenterPage").then(m=>({default:m.AdminHelpCenterPage})));
const DrawingsPage = lazy(() => import("./pages/DrawingsPage").then(module => ({default:module.DrawingsPage})));
const HomePage = lazy(() => import("./pages/HomePage").then((module) => ({ default: module.HomePage })));
const RequirementsListPage = lazy(() => import("./pages/RequirementsListPage").then((module) => ({ default: module.RequirementsListPage })));
const DocumentLibraryPage = lazy(() => import("./pages/DocumentLibraryPage").then((module) => ({ default: module.DocumentLibraryPage })));
const AccountFeaturePage = lazy(() => import("./pages/AccountFeaturePage").then((module) => ({ default: module.AccountFeaturePage })));
const TeamsPage = lazy(() => import("./pages/TeamsPage").then((module) => ({ default: module.TeamsPage })));
const AdminVersionsPage = lazy(() => import("./pages/AdminVersionsPage").then((module) => ({ default: module.AdminVersionsPage })));
const AdminSystemRulesPage = lazy(() => import("./pages/AdminSystemRulesPage").then((module) => ({ default: module.AdminSystemRulesPage })));
const StudioPage = lazy(() => import("./pages/StudioPage").then((module) => ({ default: module.StudioPage })));
const SharePage = lazy(() => import("./pages/SharePage").then((module) => ({ default: module.SharePage })));
const TeamInvitePage = lazy(() => import("./pages/TeamInvitePage").then((module) => ({ default: module.TeamInvitePage })));
const FeedbackPage = lazy(() => import("./pages/FeedbackPage").then((module) => ({ default: module.FeedbackPage })));
const AdminFeedbackPage = lazy(() => import("./pages/AdminFeedbackPage").then((module) => ({ default: module.AdminFeedbackPage })));
const AdminAccountsPage = lazy(() => import("./pages/AdminAccountsPage").then((module) => ({ default: module.AdminAccountsPage })));
const AdminReservationsPage = lazy(() => import("./pages/AdminReservationsPage").then((module) => ({ default: module.AdminReservationsPage })));
const KnowledgeSquarePage = lazy(() => import("./pages/KnowledgeSquarePage").then((module) => ({ default: module.KnowledgeSquarePage })));
const AdminKnowledgeSquarePage = lazy(() => import("./pages/AdminKnowledgeSquarePage").then((module) => ({ default: module.AdminKnowledgeSquarePage })));

function Private({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <AppLaunchScreen compact message="正在验证登录状态" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <AppLaunchScreen compact message="正在进入管理后台" />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.accountRole !== "admin") return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

/** 个人版账号不进入团队相关页 */
function TeamEditionOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <AppLaunchScreen compact message="正在加载团队空间" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.edition !== "team") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <><GenerationActivity /><InstalledReleaseHighlights /><Suspense fallback={<AppLaunchScreen compact message="正在加载页面" />}>
      <Routes>
        <Route path="/review-window" element={<Private><ReviewWindowPage /></Private>} />
        <Route path="/drawings" element={<Private><DrawingsPage /></Private>} />
        <Route path="/requirement-collection" element={<Private><RequirementCollectionPage /></Private>} />
        <Route path="/requirement-pool" element={<Private><RequirementPoolPage /></Private>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/share/:token" element={<SharePage />} />
        <Route path="/invite/team/:token" element={<TeamInvitePage />} />
        <Route
          path="/"
          element={
            <Private>
              <HomePage />
            </Private>
          }
        />
        <Route
          path="/requirements"
          element={
            <Private>
              <RequirementsListPage />
            </Private>
          }
        />
        <Route
          path="/forms"
          element={
            <Private>
              <AccountFeaturePage kind="forms" />
            </Private>
          }
        />
        <Route
          path="/skills"
          element={
            <Private>
              <AccountFeaturePage kind="skills" />
            </Private>
          }
        />
        <Route
          path="/prototype-library"
          element={
            <Private>
              <AccountFeaturePage kind="prototype-library" />
            </Private>
          }
        />
        <Route
          path="/styles"
          element={
            <Private>
              <Navigate to="/skills" replace />
            </Private>
          }
        />
        <Route
          path="/knowledge"
          element={
            <Private>
              <AccountFeaturePage kind="knowledge" />
            </Private>
          }
        />
        <Route path="/knowledge-square" element={<Private><KnowledgeSquarePage /></Private>} />
        <Route path="/knowledge-square/:articleId" element={<Private><KnowledgeSquarePage /></Private>} />
        <Route
          path="/teams"
          element={
            <TeamEditionOnly>
              <TeamsPage />
            </TeamEditionOnly>
          }
        />
        <Route
          path="/documents"
          element={
            <Private>
              <DocumentLibraryPage />
            </Private>
          }
        />
        <Route path="/help" element={<HelpCenterPage/>} />
        <Route path="/help/:slug" element={<HelpCenterPage/>} />
        <Route path="/admin/help" element={<AdminOnly><AdminHelpCenterPage/></AdminOnly>} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/reservations" replace />} />
        <Route path="/admin/reservations" element={<AdminOnly><AdminReservationsPage /></AdminOnly>} />
        <Route path="/admin/accounts" element={<AdminOnly><AdminAccountsPage /></AdminOnly>} />
        <Route path="/admin/team-applications" element={<AdminOnly><AdminTeamApplicationsPage /></AdminOnly>} />
        <Route path="/admin/feedback" element={<AdminOnly><AdminFeedbackPage /></AdminOnly>} />
        <Route path="/admin/releases" element={<AdminOnly><AdminVersionsPage /></AdminOnly>} />
        <Route path="/admin/xiaop-models" element={<AdminOnly><AdminXiaopModelsPage /></AdminOnly>} />
        <Route path="/admin/news-sources" element={<AdminOnly><AdminNewsSourcesPage /></AdminOnly>} />
        <Route path="/admin/system-rules" element={<AdminOnly><AdminSystemRulesPage /></AdminOnly>} />
        <Route path="/admin/knowledge-square" element={<AdminOnly><AdminKnowledgeSquarePage /></AdminOnly>} />
        <Route path="/versions" element={<Navigate to="/admin/releases" replace />} />
        <Route path="/reservations" element={<Navigate to="/admin/reservations" replace />} />
        <Route path="/members" element={<Navigate to="/" replace />} />
        <Route
          path="/agents"
          element={
            <Private>
              <AccountFeaturePage kind="agents" />
            </Private>
          }
        />
        <Route
          path="/settings"
          element={
            <Private>
              <AccountFeaturePage kind="settings" />
            </Private>
          }
        />
        <Route path="/integrations" element={<Private><Navigate to="/" replace state={{settingsTab:"plugins"}} /></Private>} />
        <Route path="/feedback" element={<Private><Navigate to="/" replace state={{feedbackOpen:true}} /></Private>} />
        <Route
          path="/projects/:projectId/*"
          element={
            <Private>
              <StudioPage />
            </Private>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense></>
  );
}

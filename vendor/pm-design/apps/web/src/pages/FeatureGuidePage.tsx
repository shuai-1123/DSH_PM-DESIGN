import { Link } from "react-router-dom";
import { WorkspaceShell } from "../components/WorkspaceShell";
import { appNavItems } from "../appNav";

type Props = {
  title: string;
  description: string;
};

/** 尚未打开过任何需求时的引导（保留原菜单位置，不拿卡片列表顶替功能页） */
export function FeatureGuidePage({ title, description }: Props) {
  return (
    <WorkspaceShell items={appNavItems()}>
      <div className="od-main od-requirements-page">
        <header className="od-topbar">
          <div className="od-topbar-left">
            <strong>{title}</strong>
          </div>
        </header>
        <main className="od-feature-guide">
          <h1>{title}</h1>
          <p className="meta">{description}</p>
          <p className="meta">
            请先到「需求」打开一个项目；之后再点本菜单，会直接进入该项目的{title}
            功能。
          </p>
          <Link to="/requirements" className="btn btn-primary">
            去选需求项目
          </Link>
        </main>
      </div>
    </WorkspaceShell>
  );
}

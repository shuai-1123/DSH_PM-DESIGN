import {hasShareDisplayContent} from '../../../shared/shareContent';
import {ShareUnlock,useSharePayload} from '../components/ShareUnlock';
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ShareStudioView,
  type ShareStudioDocs,
  type ShareProjectFile,
} from "../components/ShareStudioView";
import { ShareLoadingScreen } from "../components/ShareLoadingScreen";
import type { ScopeBindingOverride } from "../impactScope";
import type { ShareScopeSnapshot } from "../shareRemote";

type SharePayload = {
  share?: { passwordProtected?: boolean; allowDownloads?:boolean };
  project: { id: string; name: string; description: string };
  documents: ShareStudioDocs;
  bindings?: ScopeBindingOverride[];
  navOrder?: string[];
  scopes?: ShareScopeSnapshot[];
  projectFiles?: ShareProjectFile[];
};

/** 本机公开分享页：复用与工作室一致的 ShareStudioView */
export function SharePage() {
  const { token = "" } = useParams();
  const shareUrl=`/api/share/${encodeURIComponent(token)}`;
  const {data,error,locked,reload}=useSharePayload<SharePayload>(shareUrl);
  useEffect(()=>{if(data)document.title=data.project?.name?`${data.project.name} · PM Design`:'分享预览 · PM Design';},[data]);
  if(locked)return <ShareUnlock url={shareUrl} onUnlocked={reload}/>;

  if (error) {
    return (
      <div className="center-screen share-page-empty">
        <div className="panel" style={{ maxWidth: 420 }}>
          <h1>无法打开分享</h1>
          <p className="meta">{error}</p>
          <Link to="/" className="btn btn-primary">
            回首页
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return <ShareLoadingScreen />;
  }

  if (!hasShareDisplayContent(data.documents, data.bindings)) {
    return (
      <div className="center-screen share-page-empty">
        <div className="panel" style={{ maxWidth: 420 }}>
          <h1>分享内容为空</h1>
          <p className="meta">
            当前链接里还没有原型或 PRD。请重新生成分享或上传最新内容后再打开。
          </p>
          <Link to="/" className="btn btn-primary">
            回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ShareStudioView
      projectName={data.project.name}
      documents={data.documents}
      bindings={data.bindings}
      navOrder={data.navOrder}
      scopes={data.scopes}
      projectFiles={data.projectFiles}
      shareToken={token}
      passwordProtected={data.share?.passwordProtected}
      allowDownloads={data.share?.allowDownloads}
    />
  );
}

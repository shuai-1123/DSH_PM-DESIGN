import {hasShareDisplayContent} from '../../shared/shareContent';
import {ShareUnlock,useSharePayload} from '../../web/src/components/ShareUnlock';
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ShareStudioView,
  type ShareStudioDocs,
  type ShareProjectFile,
} from "../../web/src/components/ShareStudioView";
import { ShareLoadingScreen } from "../../web/src/components/ShareLoadingScreen";
import type { ScopeBindingOverride } from "../../web/src/impactScope";
import type { ShareScopeSnapshot } from "../../web/src/shareRemote";
import "../../web/src/styles.css";

type SharePayload = {
  share?: { token?: string; passwordProtected?: boolean; allowDownloads?:boolean };
  project?: { name?: string };
  documents?: ShareStudioDocs;
  bindings?: ScopeBindingOverride[];
  navOrder?: string[];
  scopes?: ShareScopeSnapshot[];
  projectFiles?: ShareProjectFile[];
  error?: string;
};

function emptyDocs(): ShareStudioDocs {
  return {
    requirements: { content: "" },
    prd: { content: "" },
    prototype: { content: "" },
  };
}

function ShareHostApp() {
  const token = location.pathname.split("/").filter(Boolean).pop() || "";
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
        </div>
      </div>
    );
  }

  if (!data) {
    return <ShareLoadingScreen />;
  }

  const documents = data.documents || emptyDocs();
  if (!hasShareDisplayContent(documents, data.bindings)) {
    return (
      <div className="center-screen share-page-empty">
        <div className="panel" style={{ maxWidth: 420 }}>
          <h1>分享内容为空</h1>
          <p className="meta">
            当前链接里还没有原型或 PRD。请在工作台打开「分享」，点「重新上传最新内容」后再打开此链接。
          </p>
        </div>
      </div>
    );
  }

  return (
    <ShareStudioView
      projectName={data.project?.name || "未命名项目"}
      documents={documents}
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

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<ShareHostApp />);
}

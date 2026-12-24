import {sharePublisherFetch} from '../../../../../src/share-publisher-client';
import {getAuthCloudBase} from "./api";
import {shareAccountAuthorization,assertShareAccountUnchanged,shareFailureMessage,verifyCloudShareIdentity,diagnoseShareFailure} from "./shareIdentity";
/** 远程分享：安装包内置服务器地址与发布密钥（所有用户一致，设置页不可改） */

import {
  BUILTIN_SHARE_PUBLISH_KEY,
  BUILTIN_SHARE_SERVER_BASE_URL,
} from "./shareBuiltinConfig";

const REMOTE_SHARE_PREFIX = "pm-design-remote-share:";

export type ShareRemoteSettings = {
  /** 例如 https://pm.example.com ，不要带末尾 / */
  serverBaseUrl: string;
  /** 与服务器环境变量 SHARE_PUBLISH_SECRET 相同 */
  publishKey: string;
};

export type RemoteShareRecord = {
  token: string;
  path: string;
  url: string;
  createdAt: string;
  baseUrl: string;
  /** 归属账号，防止换号后误用别人的 token */
  ownerUserId?: string;
  projectId?: string;
};

/** 始终返回安装包内置配置（忽略本机旧 localStorage） */
export function loadShareRemoteSettings(): ShareRemoteSettings {
  return {
    serverBaseUrl: BUILTIN_SHARE_SERVER_BASE_URL,
    publishKey: BUILTIN_SHARE_PUBLISH_KEY,
  };
}

/** @deprecated 分享地址/密钥已打进安装包，不再支持用户修改 */
export function saveShareRemoteSettings(_next: ShareRemoteSettings) {
  return loadShareRemoteSettings();
}

export function isRemoteShareConfigured(settings?: ShareRemoteSettings) {
  const s = settings || loadShareRemoteSettings();
  return Boolean(s.serverBaseUrl && s.publishKey);
}

/** 按「账号 + 项目」隔离本机记录，避免换账号后串链 */
function remoteShareStorageKey(ownerUserId: string, projectId: string) {
  return `${REMOTE_SHARE_PREFIX}${ownerUserId}:${projectId}`;
}

export function loadRemoteShareRecord(
  projectId: string,
  ownerUserId?: string,
): RemoteShareRecord | null {
  try {
    const keys = ownerUserId
      ? [
          remoteShareStorageKey(ownerUserId, projectId),
          // 兼容旧版只按 projectId 存的记录
          REMOTE_SHARE_PREFIX + projectId,
        ]
      : [REMOTE_SHARE_PREFIX + projectId];

    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as RemoteShareRecord;
      if (!parsed?.token || !parsed?.url) continue;
      if (
        ownerUserId &&
        parsed.ownerUserId &&
        parsed.ownerUserId !== ownerUserId
      ) {
        continue;
      }
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveRemoteShareRecord(
  projectId: string,
  record: RemoteShareRecord | null,
  ownerUserId?: string,
) {
  const owner = ownerUserId || record?.ownerUserId || "";
  const key = owner
    ? remoteShareStorageKey(owner, projectId)
    : REMOTE_SHARE_PREFIX + projectId;
  // 清理旧键，避免串号
  localStorage.removeItem(REMOTE_SHARE_PREFIX + projectId);
  if (!record) {
    if (owner) localStorage.removeItem(remoteShareStorageKey(owner, projectId));
    localStorage.removeItem(key);
    return;
  }
  localStorage.setItem(
    key,
    JSON.stringify({
      ...record,
      ownerUserId: owner || record.ownerUserId,
      projectId,
    }),
  );
}

/** 列出本机已保存的远程分享记录（用于文档库同步） */
export function listLocalRemoteShareRecords(
  ownerUserId?: string,
): Array<RemoteShareRecord & { projectId: string }> {
  const out: Array<RemoteShareRecord & { projectId: string }> = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(REMOTE_SHARE_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      let parsed: RemoteShareRecord;
      try {
        parsed = JSON.parse(raw) as RemoteShareRecord;
      } catch {
        continue;
      }
      if (!parsed?.token || !parsed?.url) continue;
      if (
        ownerUserId &&
        parsed.ownerUserId &&
        parsed.ownerUserId !== ownerUserId
      ) {
        continue;
      }
      const projectId =
        parsed.projectId ||
        key.slice(REMOTE_SHARE_PREFIX.length).replace(/^[^:]+:/, "");
      if (!projectId) continue;
      out.push({ ...parsed, projectId });
    }
  } catch {
    /* ignore */
  }
  return out;
}

export type ShareScopeSnapshot = {
  id: string;
  title: string;
  prdMarkdown: string;
  screenId?: string;
  overlayId?: string;
  surfaceKind?: string;
  parentScreenId?: string;
  /** 与工作室目录一致的端类型 / 联动状态 */
  platform?: "web" | "mobile" | null;
  linkStatus?: string;
  bindingMode?: "auto" | "manual";
  isManualScope?: boolean;
  /** 已按影响范围激活的原型 HTML（分享页直接用） */
  prototypeHtml?: string;
};

export async function publishShareSnapshot(opts: {
  baseUrl: string;
  publishKey: string;
  token?: string;
  /** 当前登录账号 id：用于服务器按账号隔离链接 */
  ownerUserId: string;
  /** 本机项目 id */
  projectId?: string;
  projectName: string;
  projectDescription?: string;
  documents: {
    requirements: { content: string; revision: number };
    prd: { content: string; revision: number };
    prototype: { content: string; revision: number };
  };
  bindings?: unknown[];
  navOrder?: string[];
  scopes?: ShareScopeSnapshot[];
  /** PRD 等文档内的图片附件（远程分享主机无本机磁盘） */
  attachments?: Record<
    string,
    { filename: string; mime: string; contentBase64: string }
  >;
  /** 需求附件清单（分享页可下载） */
  projectFiles?: Array<{
    id: string;
    filename: string;
    mime: string;
    size: number;
  }>;
}): Promise<RemoteShareRecord> {
  const base = opts.baseUrl.replace(/\/$/, "");
  if (!/^https?:\/\//i.test(base)) {
    throw new Error(
      "分享服务器地址必须以 http:// 或 https:// 开头，例如 https://pm.example.com",
    );
  }
  if (!String(opts.ownerUserId || "").trim()) {
    throw new Error("未登录账号，无法生成按账号隔离的分享链接");
  }
  const authorization=shareAccountAuthorization();
  const identity={authorization,ownerUserId:opts.ownerUserId,authBase:getAuthCloudBase()};
  await verifyCloudShareIdentity(authorization,opts.ownerUserId,identity.authBase);
  assertShareAccountUnchanged(authorization);
  let uploadAttachments:Record<string,{filename:string;mime:string;contentBase64:string;assetKey?:string}>={...(opts.attachments||{})};
  if(Object.keys(uploadAttachments).length){
    const capabilities=await sharePublisherFetch(`${base}/api/share/asset-capabilities`,{signal:AbortSignal.timeout(15000)});
    if(!capabilities.ok&&capabilities.status!==404)throw Error('无法确认分享服务器的附件能力，请稍后重试');
    const supported=capabilities.ok&&(await capabilities.json()).independentAttachments===true;
    if(supported){
      const entries=Object.entries(uploadAttachments);let cursor=0;
      const upload=async()=>{while(cursor<entries.length){const [id,attachment]=entries[cursor++];
        assertShareAccountUnchanged(authorization);
        const response=await sharePublisherFetch(`${base}/api/share/assets`,{method:'POST',headers:{'Content-Type':'application/json','X-Share-Publish-Key':opts.publishKey,Authorization:authorization},body:JSON.stringify(attachment),signal:AbortSignal.timeout(120000)});
        const result=await response.json().catch(()=>({}));if(!response.ok||!result.assetKey)throw Error(await diagnoseShareFailure(response.status,result,`附件 ${attachment.filename} 上传失败`,identity));
        uploadAttachments[id]={...attachment,contentBase64:'',assetKey:result.assetKey};
      }};
      await Promise.all(Array.from({length:Math.min(2,entries.length)},upload));
    }
  }
  const url = `${base}/api/share/publish`;
  let res: Response;
  assertShareAccountUnchanged(authorization);
  try {
    res = await sharePublisherFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Share-Publish-Key": opts.publishKey,
        Authorization: authorization,
      },
      body: JSON.stringify({
        token: opts.token || undefined,
        ownerUserId: opts.ownerUserId,
        projectId: opts.projectId || undefined,
        projectName: opts.projectName,
        projectDescription: opts.projectDescription || "",
        documents: opts.documents,
        bindings: opts.bindings || [],
        navOrder: opts.navOrder || [],
        scopes: opts.scopes || [],
        attachments: uploadAttachments,
        projectFiles: opts.projectFiles || [],
      }),
    });
  } catch {
    throw new Error(
      `连不上分享服务器（${base}）。请检查：1）分享服务是否在跑；2）能否在浏览器打开 ${base}/api/share/health ；3）若本机是 https 页面，服务器也要用 https；4）云服务器安全组是否放行端口。`,
    );
  }
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    share?: {
      token: string;
      path: string;
      url: string;
      createdAt: string;
    };
  };
  if (!res.ok || !body.share) {
    throw new Error(await diagnoseShareFailure(res.status,body,`上传失败（${res.status}）`,identity));
  }
  return {
    token: body.share.token,
    path: body.share.path,
    url: body.share.url || `${base}${body.share.path}`,
    createdAt: body.share.createdAt,
    baseUrl: base,
    ownerUserId: opts.ownerUserId,
    projectId: opts.projectId,
  };
}

export async function revokeRemoteShareSnapshot(opts: {
  baseUrl: string;
  publishKey: string;
  token: string;
}) {
  const base = opts.baseUrl.replace(/\/$/, "");
  const authorization=shareAccountAuthorization();
  const res = await sharePublisherFetch(
    `${base}/api/share/${encodeURIComponent(opts.token)}`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        "X-Share-Publish-Key": opts.publishKey,
        Authorization: authorization,
      },
    },
  );
  const body = (await res.json().catch(() => ({}))) as { error?: string;code?:string };
  if (!res.ok) {
    throw new Error(shareFailureMessage(res.status,body,`关闭失败（${res.status}）`));
  }
}

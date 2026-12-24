import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getAttachmentsByIds, getAttachmentAbsolutePath, isImageAttachment, type AttachmentRow } from "./attachments.js";
import { isTrustedCloudBase, type CloudBridgeStore } from "./cloudDataBridge.js";
import { trustedTeamServerSession } from "./teamServerTrust.js";
import { publicTeamBytes } from "./teamDataServer.js";

export class ChatAttachmentError extends Error {}
type Cloud = Pick<CloudBridgeStore, "projectId" | "base" | "token">;
type Download = (cloud: Cloud, apiPath: string, signal?: AbortSignal) => Promise<{
  ok: boolean; status: number; data: Buffer; headers: Record<string, string>;
}>;
const MAX_BYTES = 8 * 1024 * 1024;

const download: Download = (cloud, apiPath, signal) => publicTeamBytes(cloud.base, apiPath, {
  headers: { Authorization: "Bearer " + cloud.token }, signal, maxBytes: MAX_BYTES,
});

function filenameFromHeaders(headers: Record<string,string>, fallback: string) {
  const disposition = headers["content-disposition"] || "";
  const encoded = disposition.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i)?.[1];
  let name = disposition.match(/filename\s*=\s*"([^"]+)"/i)?.[1] || fallback;
  if (encoded) { try { name = decodeURIComponent(encoded); } catch {} }
  return path.basename(name).replace(/[^\w.\u4e00-\u9fff()-]+/g, "_").slice(0,200) || fallback;
}

/** Resolve the explicitly attached files in the same project/authority as the chat.
 * Team files are request-scoped; never read an identically named local attachment.
 * No agent starts with silently missing inputs. */
export async function prepareChatAttachments(input: {
  projectId: string; ids: string[]; message: string; fullPrototypeHtml?: boolean; cloud?: Cloud; signal?: AbortSignal;
}, dependencies: { download?: Download; tempRoot?: string } = {}) {
  const ids = [...new Set(input.ids.filter(Boolean))].slice(0,8);
  const rows: AttachmentRow[] = [];
  const imagePaths: string[] = [];
  let directory = "";
  const cleanup = () => { if (directory) { fs.rmSync(directory,{recursive:true,force:true}); directory=""; } };
  const writeImage = (row: AttachmentRow, bytes: Buffer) => {
    if (!isImageAttachment(row)) return;
    if (!bytes.length) throw new ChatAttachmentError("参考图片为空，请重新上传后重试");
    if (!directory) directory = fs.mkdtempSync(path.join(dependencies.tempRoot || os.tmpdir(), "pm-chat-input-"));
    const target = path.join(directory, String(imagePaths.length) + "_" + path.basename(row.filename));
    fs.writeFileSync(target,bytes,{mode:0o600});
    imagePaths.push(target);
  };
  try {
    if (input.cloud) {
      const cloud = input.cloud;
      if (cloud.projectId !== input.projectId) throw new ChatAttachmentError("附件所属项目与当前任务不一致");
      if (!isTrustedCloudBase(cloud.base) && !trustedTeamServerSession(cloud.base,cloud.token)) {
        throw new ChatAttachmentError("附件服务器不在当前可信团队会话中，请重新连接团队");
      }
      for (const id of ids) {
        input.signal?.throwIfAborted();
        let result: Awaited<ReturnType<Download>>;
        try {
          result = await (dependencies.download || download)(cloud,
            "/api/projects/" + encodeURIComponent(input.projectId) + "/attachments/" + encodeURIComponent(id) + "/file",input.signal);
        } catch (error) {
          input.signal?.throwIfAborted();
          throw new ChatAttachmentError("团队附件下载失败：" + (error instanceof Error ? error.message : "连接中断"));
        }
        if (!result.ok) throw new ChatAttachmentError(
          result.status===401 ? "团队会话已过期，无法读取参考附件，请重新登录后重试" :
          result.status===403 ? "当前账号无权读取参考附件" :
          result.status===404 ? "参考附件不存在或已删除，请重新上传后重试" :
          "团队附件读取失败（HTTP " + result.status + "），请稍后重试");
        if (result.data.length > MAX_BYTES) throw new ChatAttachmentError("附件超过 8MB，请压缩后重新上传");
        const mime = (result.headers["content-type"] || "application/octet-stream").split(";")[0];
        const filename = filenameFromHeaders(result.headers,"attachment-" + rows.length);
        const row: AttachmentRow = { id,projectId:input.projectId,filename,mime,size:result.data.length,
          extractedText: /^text\/|application\/json/.test(mime) || /\.(txt|md|csv|json|xml|html)$/i.test(filename)
            ? result.data.toString("utf8").slice(0,100_000) : "",createdAt:"" };
        if (input.fullPrototypeHtml && /\.html?$/i.test(filename)) row.extractedText = result.data.toString("utf8");
        rows.push(row); writeImage(row,result.data);
      }
    } else {
      const local = getAttachmentsByIds(input.projectId,ids);
      if (local.length !== ids.length) throw new ChatAttachmentError("参考附件不存在或已删除，请重新上传后重试");
      for (const row of local) {
        if (!row.storagePath) throw new ChatAttachmentError("参考附件缺少文件路径，请重新上传后重试");
        const file = getAttachmentAbsolutePath(input.projectId,row.storagePath);
        let bytes: Buffer;
        try {
          if (fs.statSync(file).size > MAX_BYTES) throw new Error("文件超过 8MB");
          bytes=fs.readFileSync(file);
        } catch {
          throw new ChatAttachmentError("参考附件文件不可读取，请重新上传后重试");
        }
        rows.push(input.fullPrototypeHtml && /\.html?$/i.test(row.filename)
          ? {...row, extractedText:bytes.toString("utf8")} : row);
        writeImage(row,bytes);
      }
    }
    if (/【截图还原硬规则】|本轮已附带用户首轮截图/.test(input.message) && !imagePaths.length) {
      throw new ChatAttachmentError("本轮要求依据截图生成，但未收到可读取的参考图片，请重新附图后重试");
    }
    input.signal?.throwIfAborted();
    return { rows, imagePaths, cleanup };
  } catch (error) { cleanup(); throw error; }
}

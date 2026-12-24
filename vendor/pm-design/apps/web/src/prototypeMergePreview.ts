/**
 * 流式原型预览：把 AI 增量 HTML 合并进现有原型（Open Design 式边生成边渲染）。
 */
import {cleanPrototypeHtmlForPreview} from './prototypeSanitize';
import {formatDocContentForPreview} from './docPreviewFormat';

/**
 * 正式版本与流式预览的仲裁规则。
 *
 * 流式 HTML 只能覆盖它开始时所基于的正式 revision。一旦服务端写入了更高
 * revision，数据库正式稿必须立即成为唯一预览来源，不能再被旧的内存稿遮住。
 */
export function resolveCommittedPrototypePreview(
  formalHtml: string,
  formalRevision: number,
  liveHtml: string | null | undefined,
  liveBaseRevision: number,
  viewingHistory = false,
): string {
  const formal = String(formalHtml || "");
  const live = String(liveHtml || "");
  if (viewingHistory || formal.trim() || !live.trim()) return formal;
  return Number(formalRevision || 0) <= Number(liveBaseRevision || 0)
    ? live
    : formal;
}

/** A live artifact is the new authored document, never a splice of old UI.
 * Revision/history arbitration remains in resolveCommittedPrototypePreview. */
export function mergeLivePrototypePreview(baseHtml:string,incomingHtml:string,_opts?:{focusScopes?:string[]}):string {
 return incomingHtml.trim()?cleanPrototypeHtmlForPreview(incomingHtml):String(baseHtml||'');
}
export function buildLivePrototypePreview(baseHtml:string,incomingRaw:string,opts?:{focusScopes?:string[];partial?:boolean}):string {
 const incoming=formatDocContentForPreview('prototype',incomingRaw);
 return incoming||String(baseHtml||'');
}

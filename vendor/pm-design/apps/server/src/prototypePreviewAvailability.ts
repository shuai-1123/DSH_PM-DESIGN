/** Browser infrastructure failures do not invalidate generated source. Explicit
 * page failures and cancellation must still propagate to the caller. */
export class PreviewBrowserUnavailableError extends Error {readonly retryable=false;}
export type GeneratedPreviewSession = {
  unavailable?: boolean;
  onUnavailable?: (error: PreviewBrowserUnavailableError) => void;
};
export const UNVERIFIED_PREVIEW_NOTICE = '浏览器真实验证失败，保留AI返回数据';
export async function verifyAvailablePrototypeBrowser(
  verify: () => Promise<unknown>, session?: GeneratedPreviewSession, signal?: AbortSignal,
): Promise<boolean> {
  signal?.throwIfAborted();
  if (session?.unavailable) return false;
  try { await verify(); signal?.throwIfAborted(); return true; }
  catch (error) {
    signal?.throwIfAborted();
    if (!session || !(error instanceof PreviewBrowserUnavailableError)) throw error;
    session.unavailable = true;
    session.onUnavailable?.(error);
    return false;
  }
}

/** Only transport failures: never retry authentication, cancellation or invalid input. */
export function isTransientAgentNetworkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  if (/abort|cancel|已取消|401|403|unauth|not logged in|invalid.*(?:key|image)/i.test(message)) return false;
  return /ETIMEDOUT|ECONNRESET|EAI_AGAIN|socket hang up|read timed out|connect timeout/i.test(message);
}

/** Retry a read-only recognition prompt once, sharing the original deadline. */
export async function retryRecognition<T>(run: (remainingMs:number)=>Promise<T>, timeoutMs:number, onRetry:()=>void, delayMs=1500, signal?:AbortSignal):Promise<T> {
  signal?.throwIfAborted();
  const deadline=Date.now()+timeoutMs;
  try { return await run(timeoutMs); }
  catch(error) {
    signal?.throwIfAborted();
    if(!isTransientAgentNetworkError(error) || deadline-Date.now()<=delayMs)throw error;
    onRetry();
    await new Promise<void>((resolve,reject)=>{
      const abort=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);reject(signal?.reason||new DOMException('已取消','AbortError'));};
      const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},delayMs);
      signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
    });
    signal?.throwIfAborted();
    const remaining=deadline-Date.now();
    if(remaining<=0)throw error;
    return run(remaining);
  }
}

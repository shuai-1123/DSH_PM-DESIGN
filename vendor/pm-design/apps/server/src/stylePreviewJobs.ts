import { AGENT_GENERATION_TIMEOUT_MS } from "./generationTimeout.js";
export class StylePreviewJobs {
  private jobs=new Map<string,AbortController>();
  has(userId:string) {return this.jobs.has(userId);}
  cancel(userId:string) {this.jobs.get(userId)?.abort();}
  async run<T>(userId:string,work:(signal:AbortSignal)=>Promise<T>,external:AbortSignal,timeoutMs=AGENT_GENERATION_TIMEOUT_MS):Promise<T> {
    if(this.has(userId)) throw new Error('已有预览任务正在运行');
    const controller=new AbortController();this.jobs.set(userId,controller);
    let timer:ReturnType<typeof setTimeout>|undefined;
    let rejectAbort:(reason:Error)=>void=()=>{};
    const release=()=>{if(this.jobs.get(userId)===controller) this.jobs.delete(userId);};
    const onAbort=()=>{release();rejectAbort(new Error('预览生成已取消'));};
    const abort=()=>controller.abort();
    const stopped=new Promise<never>((_,reject)=>{rejectAbort=reject;});
    controller.signal.addEventListener('abort',onAbort,{once:true});
    external.addEventListener('abort',abort,{once:true});
    timer=setTimeout(()=>{rejectAbort(new Error(`预览生成超过 ${Math.ceil(timeoutMs / 60_000)} 分钟，已停止。请重试或切换智能体。`));controller.abort();},timeoutMs);
    if(external.aborted) controller.abort();
    try {
      return await Promise.race([stopped,Promise.resolve().then(()=>{controller.signal.throwIfAborted();return work(controller.signal);})]);
    } finally {
      clearTimeout(timer);external.removeEventListener('abort',abort);controller.signal.removeEventListener('abort',onAbort);release();
    }
  }
}

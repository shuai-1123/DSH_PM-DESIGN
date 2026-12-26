export function createToolQueue({waitMs=30000}={}){
 let tail=Promise.resolve();
 return {run(operation,{signal,onStart=()=>{}}={}){
  let started=false,cancelled=false,timer,abort,resolve,reject;
  const result=new Promise((yes,no)=>{resolve=yes;reject=no;});
  const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);};
  abort=()=>{if(started||cancelled)return;cancelled=true;cleanup();reject(signal?.reason||new Error('排队任务已取消，尚未执行'));};
  signal?.addEventListener('abort',abort,{once:true});
  timer=setTimeout(()=>{if(started||cancelled)return;cancelled=true;cleanup();reject(new Error('PM Design 工具排队超过 30 秒，尚未执行。请检查前一个工具状态，不要重复提交保存。'));},waitMs);
  if(signal?.aborted)abort();
  tail=tail.catch(()=>{}).then(async()=>{if(cancelled)return;started=true;cleanup();try{onStart();resolve(await operation());}catch(error){reject(error);}});
  return result;
 }};
}

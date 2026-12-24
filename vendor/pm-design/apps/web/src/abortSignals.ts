/** Safari-compatible cancellation helpers; never mutate browser globals. */
export function abortSignalAny(signals:readonly AbortSignal[]):AbortSignal {
 if(typeof AbortSignal.any==='function')return AbortSignal.any([...signals]);
 const controller=new AbortController();
 const listeners:Array<[AbortSignal,()=>void]>=[];
 const clean=()=>{for(const [signal,listener] of listeners)signal.removeEventListener('abort',listener);listeners.length=0;};
 const abort=(signal:AbortSignal)=>{if(!controller.signal.aborted)controller.abort(signal.reason);clean();};
 for(const signal of signals){
  if(signal.aborted){abort(signal);break;}
  const listener=()=>abort(signal);listeners.push([signal,listener]);signal.addEventListener('abort',listener,{once:true});
 }
 return controller.signal;
}
export function abortSignalTimeout(milliseconds:number):AbortSignal {
 if(typeof AbortSignal.timeout==='function')return AbortSignal.timeout(milliseconds);
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(new DOMException('请求超时','TimeoutError')),milliseconds);
 controller.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
 return controller.signal;
}
export function throwIfSignalAborted(signal?:AbortSignal|null):void {
 if(signal?.aborted)throw signal.reason??new DOMException('请求已取消','AbortError');
}

import {useSyncExternalStore,type ReactNode} from 'react';
import type {AutosaveStatus} from '../documentAutosave';
type Controller={subscribe:(listener:()=>void)=>()=>void;getStatusSnapshot:()=>AutosaveStatus;flush:()=>Promise<boolean>};
const labels={idle:'',pending:'待保存',saving:'保存中…',saved:'已保存',failed:'保存失败，草稿已保留'} as const;
/** Save receipts update this small subscriber, not the entire prototype workspace. */
export function DocumentAutosaveIndicator({controller}:{controller:Controller}){
 const status=useSyncExternalStore(controller.subscribe,controller.getStatusSnapshot,controller.getStatusSnapshot);
 return labels[status]?<span className="meta" role="status">{labels[status]}{status==='failed'?<button type="button" className="btn btn-ghost" onClick={()=>void controller.flush()}>重试</button>:null}</span>:null;
}
export function DocumentAutosaveNotice({controller,children,active=true}:{controller:Controller;children:ReactNode;active?:boolean}){
 const status=useSyncExternalStore(controller.subscribe,controller.getStatusSnapshot,controller.getStatusSnapshot);
 return active&&(status==='pending'||status==='saving')?null:<>{children}</>;
}

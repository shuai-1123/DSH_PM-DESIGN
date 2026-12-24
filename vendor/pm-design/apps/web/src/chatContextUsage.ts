import {isXiaopContextError} from '../../shared/xiaopContext';
import {measureXiaopContext} from '../../shared/xiaopContext';
import {stripChatExecutionMeta} from './chatExecutionMeta';
/** A portable conversation budget, not an upstream model token count. */
export function measureChatContext(messages: readonly {role:string;content:string}[], draft='') {
 return measureXiaopContext([...messages.map(m=>({role:m.role,content:stripChatExecutionMeta(m.content)})),...(draft.trim()?[{role:'user',content:draft}]:[])]);
}
export function rolloverScope(thread: {scopeId:string;scopeTitle:string}|undefined, focusId?:string|null, focusTitle?:string|null) {
 const scopeId=thread?.scopeId||focusId;
 const scopeTitle=thread?.scopeTitle||focusTitle;
 return scopeId&&scopeTitle?{scopeId,scopeTitle}:null;
}

/** A long transcript is handled by server-side compression; only a provider overflow needs continuation. */
export function shouldRolloverChatContext(mode:string, exceeded:boolean, error:string, hasHistory:boolean) {
  const providerOverflow=hasHistory&&!error.includes('系统未截断当前请求')&&isXiaopContextError(error);
  return (mode!=='chat'&&exceeded)||providerOverflow;
}

export function shouldAutoContinueFreeChat(mode:string,error:string,flags:{alreadyRetried:boolean;cancelled:boolean;hasSavedArtifact:boolean}) {
  return mode==='chat'&&!flags.alreadyRetried&&!flags.cancelled&&!flags.hasSavedArtifact&&shouldRolloverChatContext(mode,false,error,true);
}

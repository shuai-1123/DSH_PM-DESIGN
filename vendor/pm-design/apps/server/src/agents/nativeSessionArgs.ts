export type NativeAgent = 'codex'|'hermes'|'openclaw'|'harness'|'codebuddy';
export type NativeConversation = {sessionId?:string;workspace:string;sessionKey?:string};
export function isNativeAgent(agent:string):agent is NativeAgent{return ['codex','hermes','openclaw','harness','codebuddy'].includes(agent);}
export function validNativeSessionId(value:unknown):value is string{return typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(value)&&!['latest','last','default','main'].includes(value.toLowerCase());}
/** Keep caller permissions/model settings. Never use an ambient --last/latest session. */
export function nativeSessionArgs(agent:NativeAgent,args:string[],session:NativeConversation):string[]{
 let next=[...args];
 if(agent==='codex'){
  if(!next.includes('exec'))throw new Error('当前 Codex 命令不是 exec 模式');
  const existing=next.indexOf('resume');if(existing>=0)throw new Error('请移除自定义命令中固定的 Codex resume；会话由项目独立绑定');
  if(next.some(arg=>['--last','--all','--ephemeral'].includes(arg)))throw new Error('当前 Codex 参数不支持独立持久会话');
  if(!session.sessionId)return next;
  if(!validNativeSessionId(session.sessionId))throw new Error('原生会话标识无效');
  const result:string[]=[];
  for(let i=0;i<next.length;i++){
   const arg=next[i];
   if(arg==='-s'||arg==='--sandbox'){result.push('-c',`sandbox_mode=${JSON.stringify(next[++i])}`);continue;}
   if(arg.startsWith('--sandbox=')){result.push('-c',`sandbox_mode=${JSON.stringify(arg.slice(10))}`);continue;}
   if(['-C','--cd','--add-dir','--color'].includes(arg)){i++;continue;}
   if(/^(?:--cd|--add-dir|--color)=/.test(arg))continue;
   if(arg==='--full-auto'){result.push('-c','approval_policy="on-request"','-c','sandbox_mode="workspace-write"');continue;}
   result.push(arg);
  }
  const index=result.indexOf('exec');result.splice(index+1,0,'resume',session.sessionId);
  return result;
 }
 if(agent==='hermes'){
  if(next.some(arg=>['--resume','-r','--continue','-c'].includes(arg)))throw new Error('请移除固定的 Hermes 续聊参数；会话由项目独立绑定');
  if(session.sessionId){if(!validNativeSessionId(session.sessionId))throw new Error('原生会话标识无效');const i=next.indexOf('-q');next.splice(i<0?next.length:i,0,'--resume',session.sessionId);}
  return next;
 }
 if(agent==='codebuddy'){
  if(next.some(arg=>['--resume','-r','--continue','-c','--session-id','--no-session-persistence'].includes(arg)||/^(?:--resume|--session-id)=/.test(arg)))throw new Error('请移除固定的 CodeBuddy 续聊参数；会话由项目独立绑定');
  if(session.sessionId){if(!validNativeSessionId(session.sessionId))throw new Error('原生会话标识无效');next.push('--resume',session.sessionId);}
  return next;
 }
 if(agent==='harness'){
  if(next.some(arg=>arg==='--session-id'||arg.startsWith('--session-id=')))throw new Error('请移除固定的 Harness 会话参数');
  if(session.sessionId){if(!validNativeSessionId(session.sessionId))throw new Error('原生会话标识无效');next.push('--session-id',session.sessionId);}
  return next;
 }
 if(!session.sessionKey||!validNativeSessionId(session.sessionKey))throw new Error('OpenClaw 会话键无效');
 // Retain the configured agent, but never a phone target, delivery target, or another session.
 const cleaned:string[]=[];
 for(let i=0;i<next.length;i++){
  if(['--session-id','--session-key','--to','-t','--reply-to','--reply-channel'].includes(next[i])){i++;continue;}
  if(/^(?:--session-id|--session-key|--to|--reply-to|--reply-channel)=/.test(next[i])||next[i]==='--deliver')continue;
  cleaned.push(next[i]);
 }
 const index=cleaned.findIndex(arg=>arg==='--message'||arg==='-m'||arg==='--message-file');cleaned.splice(index<0?cleaned.length:index,0,'--session-key',session.sessionKey);
 return cleaned;
}
/** Stateless fallback must not accidentally continue a configured ambient session. */
export function managedSessionArgs(agent:string,args:string[],workspace:string,uniqueKey:string):string[]{
 if(agent==='openclaw'){
  const index=args.indexOf('--agent');const selected=index>=0?args[index+1]:'main';
  return nativeSessionArgs('openclaw',args,{workspace,sessionKey:`agent:${selected}:pm-managed:${uniqueKey}`});
 }
 let next:string[]=[];
 for(let i=0;i<args.length;i++){
  const arg=args[i];
  if(agent==='codex'&&arg==='resume'){if(args[i+1]&&!args[i+1].startsWith('-'))i++;continue;}
  if(agent==='codex'&&['--last','--all'].includes(arg))continue;
  if(agent==='hermes'&&['--resume','-r','--continue','-c'].includes(arg)){if(args[i+1]&&!args[i+1].startsWith('-'))i++;continue;}
  if(agent==='codebuddy'&&['--resume','-r','--session-id'].includes(arg)){if(args[i+1]&&!args[i+1].startsWith('-'))i++;continue;}
  if(agent==='codebuddy'&&(['--continue','-c'].includes(arg)||/^(?:--resume|--session-id)=/.test(arg)))continue;
  if(agent==='harness'&&arg==='--session-id'){i++;continue;}
  if(agent==='harness'&&arg.startsWith('--session-id='))continue;
  next.push(arg);
 }
 if(agent==='codex'&&!next.includes('--ephemeral'))next.push('--ephemeral');
 return next;
}

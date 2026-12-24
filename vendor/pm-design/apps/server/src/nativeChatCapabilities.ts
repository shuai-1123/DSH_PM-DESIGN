import {createHash} from 'node:crypto';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {spawnAgentProcess} from './agents/spawn.js';import {getLocalAgentEnv} from './agents/localPath.js';import {harnessProcessEnv} from './agents/harness.js';import type {AgentCommandConfig} from './agents/settings.js';import type {NativeAgent} from './agents/nativeSessionArgs.js';
const cache=new Map<string,{at:number;promise:Promise<{supported:boolean;reason:string}>}>();
const stamp=(file:string)=>{try{const s=fs.statSync(file);return [file,s.mtimeMs,s.size];}catch{return [file,0,0];}};
function accountIdentity(file:string,agent:NativeAgent){
 try{
  const raw=fs.readFileSync(file,'utf8');
  if(agent==='codex'){
   try{const auth=JSON.parse(raw);const account=auth.tokens?.account_id||auth.account_id;
    if(typeof account==='string'&&account)return createHash('sha256').update(JSON.stringify([file,auth.auth_mode||'',account])).digest('hex');
   }catch{}
  }
  return createHash('sha256').update(file+'\n'+raw).digest('hex');
 }catch{return file+':missing';}
}
export function nativeConfigurationFingerprint(agent:NativeAgent,command:string,cfg:AgentCommandConfig,model:string,home=os.homedir()){
 const buddyRoot=process.env.CODEBUDDY_CONFIG_DIR||path.join(home,'.codebuddy');
 let buddyAuthFiles:string[]=[];
 if(agent==='codebuddy'){try{buddyAuthFiles=fs.readdirSync(buddyRoot).filter(name=>/auth|credential|login|token|settings|models/i.test(name)&&/\.json$/.test(name)).sort().map(name=>path.join(buddyRoot,name));}catch{}}
 const files=agent==='codebuddy'?[...buddyAuthFiles,path.join(home,'.codebuddy.json')]:agent==='codex'?[path.join(process.env.CODEX_HOME||path.join(home,'.codex'),'auth.json')]:agent==='hermes'?[path.join(process.env.HERMES_HOME||path.join(home,'.hermes'),'.env')]:agent==='harness'?[path.join(process.env.DSH_HOME||path.join(home,'.dsh'),'.env')]:[path.join(process.env.OPENCLAW_STATE_DIR||path.join(home,'.openclaw'),'openclaw.json')];
 return createHash('sha256').update(JSON.stringify([agent,command,cfg.args,cfg.promptViaStdin,model,stamp(command),...files.map(file=>accountIdentity(file,agent)),agent==='codex'?stamp(path.join(process.env.CODEX_HOME||path.join(home,'.codex'),'config.toml')):agent==='hermes'?stamp(path.join(process.env.HERMES_HOME||path.join(home,'.hermes'),'config.yaml')):null,process.env.CODEX_HOME,process.env.HERMES_HOME,process.env.DSH_HOME,process.env.OPENCLAW_CONFIG_PATH,...(agent==='codebuddy'?[buddyRoot,createHash('sha256').update(process.env.CODEBUDDY_API_KEY||'').digest('hex')]:[])])).digest('hex');
}
export function probeNativeChatCapability(agent:NativeAgent,command:string,fingerprint:string,signal?:AbortSignal):Promise<{supported:boolean;reason:string}>{
 if(signal?.aborted)return Promise.reject(new DOMException('Aborted','AbortError'));
 const existing=cache.get(fingerprint);if(existing&&Date.now()-existing.at<300000)return existing.promise;
 const args=agent==='codex'?['app-server','--help']:agent==='hermes'?['chat','--help']:agent==='harness'?['--profile','headless','--help']:agent==='codebuddy'?['--help']:['agent','--help'];
 const promise=new Promise<{supported:boolean;reason:string}>(resolve=>{
  let text='',done=false;const child=spawnAgentProcess(command,args,{env:agent==='harness'?harnessProcessEnv():getLocalAgentEnv(),stdio:['ignore','pipe','pipe']});
  const finish=(ok:boolean)=>{if(done)return;done=true;clearTimeout(timer);resolve({supported:ok,reason:ok?'':'当前 CLI 未确认支持独立会话恢复，使用 PM 托管上下文'});};
  const timer=setTimeout(()=>{child.kill();finish(false);},10000);
  const append=(part:Buffer)=>{text=(text+part.toString()).slice(-100000);};child.stdout?.on('data',append);child.stderr?.on('data',append);
  child.on('error',()=>finish(false));child.on('close',code=>finish(code===0&&(agent==='codex'?/app.server|stdio/i.test(text):agent==='hermes'||agent==='codebuddy'?/--resume/.test(text):agent==='harness'?/--session-id/.test(text):/--session-key/.test(text))));
 });cache.set(fingerprint,{at:Date.now(),promise});return promise;
}

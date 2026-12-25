import {spawn} from 'node:child_process';
import readline from 'node:readline';
import path from 'node:path';
import {runtimeExecutable,pluginVersion} from './runtime.mjs';
export function mcpEnvironment(base,parent=process.env){
 const keys=['PATH','Path','HOME','USERPROFILE','SystemRoot','SYSTEMROOT','WINDIR','windir','TEMP','TMP','APPDATA','LOCALAPPDATA','ComSpec','PATHEXT'];
 return {...Object.fromEntries(keys.filter(key=>parent[key]!==undefined).map(key=>[key,parent[key]])),ELECTRON_RUN_AS_NODE:'1',PM_DESIGN_BASE_URL:base};
}
export class McpConnection {
  child=null;pending=new Map();sequence=0;
  constructor(runtime){this.runtime=runtime;}
  async start(){
    if(this.child)return;
    const base=await this.runtime.start();
    const root=this.runtime.executionRoot||this.runtime.root;
    this.child=spawn(runtimeExecutable(root),[path.join(root,'runtime/mcp/server.mjs')],{cwd:path.join(root,'runtime'),env:mcpEnvironment(base),stdio:['pipe','pipe','pipe'],windowsHide:true});
    readline.createInterface({input:this.child.stdout}).on('line',line=>{let message;try{message=JSON.parse(line);}catch{return;}if(message.method&&message.id){this.child?.stdin.write(JSON.stringify({jsonrpc:'2.0',id:message.id,error:{code:-32601,message:'请在 Harness 对话中明确选择 Skill 后重试'}})+'\n');return;}const pending=this.pending.get(message.id);if(!pending)return;this.pending.delete(message.id);clearTimeout(pending.timer);message.error?pending.reject(new Error(message.error.message)):pending.resolve(message.result);});
    this.child.stderr.on('data',()=>{});
    this.child.on('error',error=>this.#fail(error));
    this.child.on('exit',()=>{this.child=null;this.#fail(new Error('PM Design 工具连接已关闭'));});
    await this.call('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'pm-design-harness-app',version:pluginVersion}});
  }
  #fail(error){for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(error);}this.pending.clear();}
  call(method,params,signal){
    if(signal?.aborted)return Promise.reject(signal.reason);
    return new Promise((resolve,reject)=>{
      if(!this.child)return reject(new Error('PM Design 工具尚未连接'));
      const id=++this.sequence;
      const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('PM Design 工具执行超时，请核对正式保存状态后重试'));},660000);timer.unref();
      const abort=()=>{this.stop();reject(signal.reason||new Error('任务已取消，请核对正式保存状态'));};
      signal?.addEventListener('abort',abort,{once:true});
      this.pending.set(id,{timer,resolve:value=>{signal?.removeEventListener('abort',abort);resolve(value);},reject:error=>{signal?.removeEventListener('abort',abort);reject(error);}});
      this.child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
    });
  }
  async stop(){const child=this.child;this.child=null;this.#fail(new Error('PM Design 工具已停止'));if(!child||child.exitCode!==null||child.signalCode!==null)return;await new Promise(resolve=>{const timer=setTimeout(()=>child.kill('SIGKILL'),3000);timer.unref();child.once('exit',()=>{clearTimeout(timer);resolve();});child.kill();});}
}

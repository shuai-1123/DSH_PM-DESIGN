import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ensureRuntimeCache} from './runtime-cache.mjs';

export const pluginRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const pluginVersion=JSON.parse(fs.readFileSync(path.join(pluginRoot,'package.json'),'utf8')).version;
export function runtimeExecutable(root=pluginRoot){const file=path.join(root,'runtime/bin',process.platform==='win32'?'node.exe':'node');return fs.existsSync(file)?file:process.execPath;}
export function dataDirectory(env=process.env){
  return path.resolve(env.PM_DESIGN_HARNESS_DATA_DIR || path.join(env.DSH_HOME || path.join(os.homedir(),'.dsh'),'storages','pm-design-app'));
}
export function childEnvironment({dataDir,port,root=pluginRoot}){
  // Do not inherit original PM Design paths, tokens, cloud gateway or model keys.
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^PM_DESIGN_|^(PORT|HOST|JWT_SECRET|SHARE_PUBLISH_SECRET)$/.test(key)&&!/^(OPENAI|ANTHROPIC|DEEPSEEK|DASHSCOPE|GEMINI|AZURE_OPENAI|XIAOP)_/.test(key)));
  return {...env,...(process.env.PM_DESIGN_DSH_SHARE_GATEWAY?{PM_DESIGN_DSH_SHARE_GATEWAY:process.env.PM_DESIGN_DSH_SHARE_GATEWAY}:{}),ELECTRON_RUN_AS_NODE:'1',NODE_ENV:'production',PM_DESIGN_ROOT:path.join(root,'runtime'),PM_DESIGN_DATA_DIR:dataDir,PM_DESIGN_SKILLS_DIR:path.join(root,'runtime/skills'),PM_DESIGN_WEB_DIST:path.join(root,'runtime/web'),PM_DESIGN_HARNESS_MODE:'1',PORT:String(port),HOST:'127.0.0.1'};
}
async function freePort(preferred=0){return new Promise((resolve,reject)=>{const s=createServer();s.on('error',reject);s.listen(preferred,'127.0.0.1',()=>{const port=s.address().port;s.close(error=>error?reject(error):resolve(port));});});}
export class BusinessRuntime {
  child=null;url=null;log=null;starting=null;lock=null;
  constructor({dataDir=dataDirectory(),root=pluginRoot}={}){this.dataDir=dataDir;this.root=root;this.executionRoot=root;}
  async start(){
    if(this.child&&this.url)return this.url;
    if(this.starting)return this.starting;
    this.starting=this.#start();
    try{return await this.starting;}catch(error){await this.stop();this.#releaseLock();throw error;}finally{this.starting=null;}
  }
  async #start(){
    fs.mkdirSync(this.dataDir,{recursive:true,mode:0o700});
    const lock=path.join(this.dataDir,'runtime.lock');
    if(fs.existsSync(lock)){let owner;try{owner=JSON.parse(fs.readFileSync(lock,'utf8'));}catch{}let live=false;if(Number.isInteger(owner?.pid)){try{process.kill(owner.pid,0);live=true;}catch(error){live=error.code!=='ESRCH';}}if(live)throw new Error('此 PM Design 插件数据空间已在另一个 Harness 实例中运行，请先关闭该实例。');fs.unlinkSync(lock);}
    const fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,JSON.stringify({pid:process.pid}));fs.closeSync(fd);this.lock=lock;
    this.executionRoot=ensureRuntimeCache(this.root,this.dataDir);
    const entry=path.join(this.executionRoot,'runtime/server/index.js');
    if(!fs.existsSync(entry))throw new Error('插件资源尚未构建，请运行 npm run build');
    const portFile=path.join(this.dataDir,'service-port.json');let preferred=0;try{preferred=JSON.parse(fs.readFileSync(portFile,'utf8')).port||0;}catch{}
    const port=await freePort(preferred);fs.writeFileSync(portFile,JSON.stringify({port}),{mode:0o600});
    this.log=fs.openSync(path.join(this.dataDir,'service.log'),'a',0o600);
    const platformFile=path.join(this.root,'runtime/platform.json');
    if(fs.existsSync(platformFile)){const target=JSON.parse(fs.readFileSync(platformFile,'utf8'));if(target.platform!==process.platform||target.arch!==process.arch)throw new Error(`此安装包适用于 ${target.platform} ${target.arch}，当前系统为 ${process.platform} ${process.arch}`);}
    const child=spawn(runtimeExecutable(this.executionRoot),[path.join(this.executionRoot,'src/service-entry.mjs')],{cwd:path.join(this.executionRoot,'runtime'),env:childEnvironment({dataDir:this.dataDir,port,root:this.executionRoot}),stdio:['ignore',this.log,this.log,'ipc'],windowsHide:true});
    this.child=child;
    let startupError;
    child.once('error',error=>{startupError=error;});
    child.once('exit',()=>{if(this.child===child){this.child=null;this.url=null;}if(this.log!==null){fs.closeSync(this.log);this.log=null;}this.#releaseLock();});
    const url=`http://127.0.0.1:${port}`;
    const deadline=Date.now()+45000;
    while(Date.now()<deadline){
      if(startupError||child.exitCode!==null||child.signalCode!==null)throw startupError||new Error(`PM Design 服务启动失败（${child.signalCode||child.exitCode}），请查看 ${path.join(this.dataDir,'service.log')}`);
      try{const response=await fetch(url+'/api/health',{signal:AbortSignal.timeout(800)});const info=await response.json();if(response.ok&&info.pid===child.pid){this.url=url;return url;}}catch{}
      await new Promise(resolve=>setTimeout(resolve,150));
    }
    await this.stop();throw new Error('PM Design 服务启动超时，请查看插件 service.log');
  }
  async stop(){
    const child=this.child;this.url=null;
    if(!child||!child.pid||child.exitCode!==null||child.signalCode!==null){this.child=null;if(this.log!==null){fs.closeSync(this.log);this.log=null;}this.#releaseLock();return;}
    await new Promise(resolve=>{const timer=setTimeout(()=>{child.kill('SIGKILL');},3000);timer.unref();child.once('exit',()=>{clearTimeout(timer);resolve();});child.kill('SIGTERM');});
    if(this.child===child)this.child=null;
  }
  #releaseLock(){if(this.lock){try{fs.unlinkSync(this.lock);}catch{}this.lock=null;}}
}

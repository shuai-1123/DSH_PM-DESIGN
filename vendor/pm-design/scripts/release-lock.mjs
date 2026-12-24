import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {createHash,randomUUID} from "node:crypto";
export function releaseLockPath(root,kind="pipeline"){
 return path.join(os.tmpdir(),"pm-release-"+createHash("sha256").update(path.resolve(root)+"\0"+kind).digest("hex").slice(0,24)+".lock");
}
export function processAlive(pid){try{process.kill(Number(pid),0);return Number(pid)>0;}catch(error){return error.code==="EPERM";}}
function read(file){try{return JSON.parse(fs.readFileSync(file,"utf8"));}catch{return null;}}
export function acquireReleaseLock(root,kind="pipeline"){
 const file=releaseLockPath(root,kind),token=randomUUID();
 const claim=()=>{const fd=fs.openSync(file,"wx",0o600);fs.writeFileSync(fd,JSON.stringify({pid:process.pid,workerPid:null,token,createdAt:new Date().toISOString()}));fs.closeSync(fd);};
 try{claim();}catch(error){
  if(error.code!=="EEXIST")throw error;
  // Serialize stale-lock recovery; every reaper rereads ownership under this gate.
  const gate=file+".recovery";
  try{fs.mkdirSync(gate);}catch{throw new Error("另一个发布任务正在检查锁，请稍后重试");}
  try{
   const owner=read(file);
   if(!owner||processAlive(owner.pid)||(owner.workerPid&&processAlive(owner.workerPid)))throw new Error("已有发布/上传进程仍在运行，不能重复启动；请等待其退出");
   fs.unlinkSync(file);claim();
  }finally{fs.rmdirSync(gate);}
 }
 return {
  setWorker(pid){const owner=read(file);if(owner?.token!==token)throw new Error("发布锁已失效");fs.writeFileSync(file,JSON.stringify({...owner,workerPid:pid}),{mode:0o600});},
  release(){const owner=read(file);if(owner?.token===token)fs.unlinkSync(file);},
  file,token,
 };
}

export function isReleaseLockActive(root,kind="pipeline"){const file=releaseLockPath(root,kind);if(!fs.existsSync(file))return false;const owner=read(file);return !owner||processAlive(owner.pid)||!!(owner.workerPid&&processAlive(owner.workerPid));}

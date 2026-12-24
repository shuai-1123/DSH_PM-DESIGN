import {createHash,randomUUID} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {DocType} from './db.js';
import {preparePrototypeSourceWorkspace,validatePrototypeCandidate} from './prototypeWorkspace.js';
import {sealPrototypeSource,stripAcceptedSeal} from './prototypeAcceptedContent.js';
export type ImportScope={surfaceIds?:string[];scopes?:string[];allowMissingSurfaceCreation?:boolean;wholeDocument?:boolean};
export type ImportWrite={type:DocType;content:string;expectedRevision:number;acceptedPrototypeDigest?:string};
type Prepared={writes:ImportWrite[];binding:{bindingsJson:string;expectedRevision:number}|null;reports:unknown[];warning?:string;browserVerified:boolean};
const stable=(value:any):any=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])])):value;
export const importRequestDigest=(body:any)=>createHash('sha256').update(JSON.stringify(stable({writes:body.writes,binding:body.binding??null,prototypeScope:body.prototypeScope??null,reason:body.reason,importProtocol:body.importProtocol}))).digest('hex');
// Process-local receipts deliberately expire across service restarts. No database
// or project contents are changed by a preview. Cached bytes are exactly those verified.
export class PluginImportPreviews{
 private entries=new Map<string,{owner:string;project:string;hash:string;expires:number;data:Prepared;size:number}>();
 constructor(private now=()=>Date.now()){}
 private prune(){for(const [id,item] of this.entries)if(item.expires<=this.now())this.entries.delete(id);}
 issue(owner:string,project:string,body:unknown,data:Prepared){
  this.prune();const size=Buffer.byteLength(JSON.stringify(data));if(size>64*1024*1024)throw new Error('预检候选过大');
  let total=[...this.entries.values()].reduce((n,e)=>n+e.size,0);
  while(this.entries.size&&(this.entries.size>=32||total+size>128*1024*1024)){const key=this.entries.keys().next().value!;total-=this.entries.get(key)!.size;this.entries.delete(key);}
  const id=randomUUID(),expires=this.now()+30*60_000;
  this.entries.set(id,{owner,project,hash:importRequestDigest(body),expires,data:structuredClone(data),size});
  return {previewId:id,expiresAt:new Date(expires).toISOString(),candidateDigests:data.writes.map(w=>({type:w.type,digest:createHash('sha256').update(w.content).digest('hex'),baseRevision:w.expectedRevision}))};
 }
 read(id:string,owner:string,project:string,body:unknown):Prepared{
  this.prune();const entry=this.entries.get(id);
  if(!entry||entry.owner!==owner||entry.project!==project)throw new Error('预检凭据无效或已过期，请重新预检');
  if(entry.hash!==importRequestDigest(body))throw new Error('候选内容、版本或授权范围与预检不一致，请重新预检');
  return structuredClone(entry.data);
 }
 consume(id:string){this.entries.delete(id);}
}
export const pluginImportPreviews=new PluginImportPreviews();
export function prepareCompleteFileImport(base:string,candidate:string,scope:ImportScope|undefined):string{
 if(!scope||(!scope.wholeDocument&&!scope.surfaceIds?.length&&!scope.scopes?.length))throw new Error('请明确本次影响范围 scopes；精确定位可选 surfaceIds，整份文档导入需明确 wholeDocument');
 if(scope.wholeDocument&&(scope.surfaceIds?.length||scope.scopes?.length))throw new Error('整份导入和局部范围不能同时选择');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pm-plugin-preview-'));
 try{
  const workspace=preparePrototypeSourceWorkspace({projectId:'plugin',runId:'preview',baseRevision:0,currentHtml:base,task:'按用户授权范围回填完整文件',allowedScopes:scope.scopes||[],allowedSurfaceIds:scope.surfaceIds||[],allowMissingSurfaceCreation:scope.allowMissingSurfaceCreation===true,completeFileDelivery:true,workspaceRoot:root});
  if(base===candidate)return sealPrototypeSource(stripAcceptedSeal(candidate));
  const result=validatePrototypeCandidate(workspace,candidate,{writePreview:false});
  if(!result.ok)throw new Error(result.reason);return result.html;
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}

import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

export function candidateWorkspace(root,agentId){
 if(!agentId||agentId==='unscoped')throw Error('候选文件需要可识别的 Harness 会话');
 return path.join(root,'candidates',createHash('sha256').update(agentId).digest('hex').slice(0,32));
}
export function materializeCandidateFiles(args,{workspace,agentId,maxBytes=16*1024*1024}){
 if(!args.documentFiles)return args;
 if(args.documents!==undefined)throw Error('documents 与 documentFiles 只能选择一种，不能混合候选来源');
 const allowed=candidateWorkspace(workspace,agentId),documents={};let bytes=0;
 for(const [type,entry]of Object.entries(args.documentFiles)){
  if(!['prototype','prd','requirements'].includes(type)||!entry||typeof entry.path!=='string'||!/^[a-f0-9]{64}$/i.test(entry.sha256||''))throw Error('候选文件需指定有效类型、path 和 SHA-256');
  const file=path.resolve(allowed,entry.path),relative=path.relative(allowed,file);
  if(!relative||relative.startsWith('..'+path.sep)||relative==='..'||path.isAbsolute(relative))throw Error('候选文件必须位于当前 Harness 会话的候选目录');
  // Refuse links in every component, including the session directory itself.
  let current=workspace;for(const part of path.relative(workspace,file).split(path.sep)){current=path.join(current,part);if(fs.lstatSync(current).isSymbolicLink())throw Error('候选文件路径不能包含符号链接');}
  const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
  try{
   const stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size>maxBytes-bytes)throw Error('候选文件过大或不是普通文件');
   const body=fs.readFileSync(fd);bytes+=body.length;if(bytes>maxBytes)throw Error('候选文件总量超过限制');
   if(createHash('sha256').update(body).digest('hex')!==entry.sha256.toLowerCase())throw Error('候选文件在读取前发生变化，请核对文件 SHA-256 后重新预检');
   documents[type]=new TextDecoder('utf-8',{fatal:true}).decode(body);
  }finally{fs.closeSync(fd);}
 }
 if(!Object.keys(documents).length)throw Error('候选文件不能为空');
 const {documentFiles,...rest}=args;return {...rest,documents};
}

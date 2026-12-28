import fs from 'node:fs';import path from 'node:path';import{createRequire}from'node:module';import{pipeline}from'node:stream/promises';import{assertNoLinks,digest,packageIdentity}from'./install-safety.mjs';import{createHash}from'node:crypto';
const hash=value=>createHash('sha256').update(value).digest('hex');
export function safeUpdatePath(name){
 if(typeof name!=='string'||!name||name.length>500||name.includes('\\')||name.startsWith('/')||name.split('/').some(p=>!p||p==='.'||p==='..'||/[\x00-\x1f:]/.test(p)||/[. ]$/.test(p)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p))||/^(?:data|storages|attachments|uploads|\.git)(?:\/|$)|^runtime\/data(?:\/|$)/i.test(name))throw Error('增量包包含不允许的文件路径');
 return name;
}
export function selectDelta(manifest,{version,platform,arch,downloadBase,fullSize}){
 if(!Array.isArray(manifest.deltas))return null;
 const delta=manifest.deltas.find(d=>d.fromVersion===version&&d.platform===platform&&d.arch===arch);
 if(!delta)return null;
 const name=`pm-design-harness-${version}-to-${manifest.version}-${platform}-${arch}.delta.zip`;
 if(delta.name!==name||delta.url!==new URL(manifest.version+'/'+name,downloadBase).href||!Number.isSafeInteger(delta.size)||delta.size<=0||delta.size>=fullSize||!/^[a-f0-9]{64}$/i.test(delta.sha256||''))return null;
 return {...delta,toVersion:manifest.version};
}
function inventory(entries){
 if(!Array.isArray(entries)||!entries.length||entries.length>30000)throw Error('增量文件清单无效');
 const result=new Map(),names=new Set();let size=0;
 for(const entry of entries){safeUpdatePath(entry.path);const key=entry.path.toLowerCase();if(names.has(key)||!/^[a-f0-9]{64}$/.test(entry.sha256||'')||!Number.isSafeInteger(entry.size)||entry.size<0||!['file','executable'].includes(entry.mode))throw Error('增量文件清单重复或无效');names.add(key);size+=entry.size;if(size>1500*1024*1024)throw Error('增量展开大小超出限制');result.set(entry.path,entry);}
 return result;
}
function installedDigest(file,entry,basePackage){
 if(entry.path!=='package.json')return digest(file);
 const actual=JSON.parse(fs.readFileSync(file,'utf8')),expected=JSON.parse(basePackage);
 if(JSON.stringify(actual.os)==='["win32"]'&&expected.os===undefined)delete actual.os;
 if(JSON.stringify(actual.cpu)==='["x64"]'&&expected.cpu===undefined)delete actual.cpu;
 // pnpm's tarball adds only the audited platform selectors. Every other field
 // must match the base package; no modified code or package metadata is ignored.
 const ordered=obj=>Array.isArray(obj)?obj.map(ordered):obj&&typeof obj==='object'?Object.fromEntries(Object.keys(obj).sort().map(k=>[k,ordered(obj[k])])):obj;
 if(JSON.stringify(ordered(actual))!==JSON.stringify(ordered(expected)))throw Error('本机插件清单与增量基线不一致');return entry.sha256;
}
export async function assembleDelta(archive,parent,{root,fromVersion,version,onProgress=()=>{}}){
 packageIdentity(root,fromVersion);assertNoLinks(parent);
 const require=createRequire(path.join(root,'runtime/package.json')),zip=await require('unzipper').Open.file(archive);
 if(zip.files.length>30001)throw Error('增量文件数量超出限制');
 const names=new Set();let inflated=0;
 for(const file of zip.files){safeUpdatePath(file.path);if(names.has(file.path.toLowerCase())||file.type!=='File'||((file.externalFileAttributes>>>16)&0o170000)===0o120000)throw Error('增量包包含重复、链接或目录项');names.add(file.path.toLowerCase());inflated+=file.uncompressedSize;if(inflated>1500*1024*1024)throw Error('增量展开大小超出限制');}
 const metadata=zip.files.find(f=>f.path==='delta.json');if(!metadata||metadata.uncompressedSize>16*1024*1024)throw Error('增量清单缺失或过大');
 const meta=JSON.parse((await metadata.buffer()).toString('utf8'));
 if(meta.schemaVersion!==1||meta.packageName!=='@pm-design/harness-app'||meta.fromVersion!==fromVersion||meta.toVersion!==version||typeof meta.basePackage!=='string')throw Error('增量包版本或插件身份不匹配');
 const base=inventory(meta.baseFiles),target=inventory(meta.targetFiles);
 if(!base.has('package.json')||hash(meta.basePackage)!==base.get('package.json').sha256)throw Error('增量基线清单不一致');
 const changed=[...target.values()].filter(f=>base.get(f.path)?.sha256!==f.sha256||base.get(f.path)?.mode!==f.mode),payload=new Map(zip.files.filter(f=>f.path!=='delta.json').map(f=>[f.path,f]));
 if(payload.size!==changed.length||changed.some(f=>!payload.has('files/'+f.path)))throw Error('增量内容与目标清单不一致');
 for(const entry of base.values()){const file=path.join(root,entry.path);assertNoLinks(file);if(!fs.statSync(file).isFile()||installedDigest(file,entry,meta.basePackage)!==entry.sha256)throw Error('本机文件与增量基线不一致，改用完整包');}
 const staged=path.join(parent,'pm-design-harness-win-x64');fs.mkdirSync(staged,{recursive:false});let completedFiles=0;
 for(const entry of target.values()){
  const file=path.join(staged,entry.path);fs.mkdirSync(path.dirname(file),{recursive:true});
  const part=payload.get('files/'+entry.path);
  if(part){if(part.uncompressedSize!==entry.size)throw Error('增量文件大小不一致');await pipeline(part.stream(),fs.createWriteStream(file,{flags:'wx'}));}
  else fs.copyFileSync(path.join(root,entry.path),file,fs.constants.COPYFILE_EXCL);
  if(fs.statSync(file).size!==entry.size||digest(file)!==entry.sha256)throw Error('增量目标文件校验失败');
  fs.chmodSync(file,entry.mode==='executable'?0o755:0o644);onProgress({completedFiles:++completedFiles,totalFiles:target.size});
 }
 packageIdentity(staged,version);for(const name of ['src/index.mjs','src/update-worker.mjs','dist/client.js','runtime/server/index.js','runtime/bin/node.exe'])if(!target.has(name))throw Error('增量目标缺少必要文件');
 return {staged,inventory:[...target.values()],changedFiles:changed.length,reusedFiles:target.size-changed.length};
}

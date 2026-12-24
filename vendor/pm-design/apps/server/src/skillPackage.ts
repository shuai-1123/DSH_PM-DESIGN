import {validateSkillPackageFiles,instructionSkillFiles,safeSkillFilePath,MAX_SKILL_PACKAGE_BYTES,MAX_SKILL_PACKAGE_FILES,type SkillPackageFiles} from '../../shared/skillPackageFiles.js';
// @ts-ignore unzipper exposes this buffer-only implementation without TypeScript declarations.
import directory from "unzipper/lib/Open/directory.js";
import {PassThrough} from "node:stream";
function openZip(buffer:Buffer){return directory({size:()=>Promise.resolve(buffer.length),stream:(offset:number,length?:number)=>{const stream=new PassThrough();stream.end(buffer.subarray(offset,length?offset+length:undefined));return stream;}});}
// 部分网络访问 raw.githubusercontent.com 较慢；导入允许单个请求等待最多 5 分钟。
const GITHUB_REQUEST_TIMEOUT_MS = 5 * 60_000;
const GITHUB_DOWNLOAD_CONCURRENCY = 6;

function parseGithub(input:string){
  const raw=input.trim().replace(/\.git$/i,"");
  const m=raw.match(/github\.com\/([^/]+)\/([^/#?]+)/i)||raw.match(/^([^/\s]+)\/([^/\s]+)$/);
  if(!m) throw new Error("请输入 GitHub 仓库地址或 owner/repo");
  const branchPath=raw.match(/github\.com\/[^/]+\/[^/]+\/(?:tree|blob)\/([^/]+)(?:\/(.*))?$/);
  return {owner:m[1],repo:m[2],ref:branchPath?decodeURIComponent(branchPath[1]):undefined,entry:branchPath?.[2]?.replace(/\/SKILL\.md$/i,'')};
}
function resolveSkillEntry(paths:string[],repoName=""){
  const candidates=paths.filter(p=>/(^|\/)SKILL\.md$/i.test(p));
  if(!candidates.length) throw new Error("压缩包中未找到 SKILL.md");
  const preferred=["SKILL.md","skills/SKILL.md",repoName?`skills/${repoName}/SKILL.md`:"",repoName?`${repoName}/SKILL.md`:""];
  return preferred.find(p=>p&&candidates.some(x=>x.toLowerCase()===p.toLowerCase()))||[...candidates].sort((a,b)=>a.split("/").length-b.split("/").length||a.localeCompare(b))[0];
}
function createImportedSkill(input:SkillPackageFiles,fallbackName:string,meta:{sourceType:string;sourceUrl?:string;sourceRef?:string;description?:string}){
  const packageFiles=validateSkillPackageFiles(input),files=instructionSkillFiles(packageFiles);
  const entry=files["SKILL.md"]||"";
  const metadataEntry=entry.replace(/^\uFEFF/,'');
  const frontName=metadataEntry.match(/^---[\s\S]*?\nname:\s*["']?([^\n"']+)/m)?.[1]?.trim();
  const frontDesc=metadataEntry.match(/^---[\s\S]*?\ndescription:\s*["']?([^\n"']+)/m)?.[1]?.trim();
  return {name:frontName||fallbackName,description:frontDesc||meta.description||"",entryContent:entry,files,packageFiles,sourceType:meta.sourceType,sourceUrl:meta.sourceUrl||"",sourceRef:meta.sourceRef||""};
}
function isRetryableGithubError(error: unknown) {
  if (!(error instanceof Error)) return false;
  return error.name === "AbortError" || error.name === "TimeoutError" || /fetch failed|network|socket|timeout|aborted/i.test(error.message);
}
async function githubFetch(url:string, init:RequestInit={}, label="GitHub 数据",deadline=Date.now()+GITHUB_REQUEST_TIMEOUT_MS){
  let lastError: unknown;
  for(let attempt=0;attempt<2;attempt+=1){
    try{
      const remaining=Math.max(1,deadline-Date.now());
      const response=await fetch(url,{
        ...init,
        headers:{"User-Agent":"PM-Design-Skill-Importer",...(init.headers||{})},
        signal:AbortSignal.timeout(remaining),
      });
      if(response.ok) return response;
      if(response.status===404) throw new Error(label==="仓库信息"?"未找到公开仓库":`${label}不存在`);
      if(response.status===403) throw new Error("GitHub 访问频率受限，请稍后重试");
      if(response.status<500 || attempt===1) throw new Error(`${label}下载失败（HTTP ${response.status}）`);
    }catch(error){
      lastError=error;
      if(!isRetryableGithubError(error) || attempt===1 || Date.now()>=deadline) break;
    }
  }
  if(isRetryableGithubError(lastError)) throw new Error(`${label}下载超时，请检查网络后重试`);
  throw lastError instanceof Error?lastError:new Error(`${label}下载失败`);
}
async function githubJson(url:string,label:string,deadline:number){
  const response=await githubFetch(url,{headers:{Accept:"application/vnd.github+json"}},label,deadline);
  return response.json() as Promise<any>;
}
async function mapConcurrent<T,R>(items:T[],limit:number,worker:(item:T)=>Promise<R>){
  const output=new Array<R>(items.length); let cursor=0;
  async function run(){
    while(cursor<items.length){
      const index=cursor; cursor+=1; output[index]=await worker(items[index]);
    }
  }
  await Promise.all(Array.from({length:Math.min(limit,items.length)},()=>run()));
  return output;
}
function filePayload(buffer:Buffer){let content:string;try{content=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffer);if(content.includes('\0'))throw Error();return {encoding:'utf8' as const,content};}catch{return {encoding:'base64' as const,content:buffer.toString('base64')};}}
async function boundedBuffer(response:Response){const chunks:Uint8Array[]=[];let bytes=0;const reader=response.body?.getReader();if(!reader)throw new Error('文件下载无内容');try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>MAX_SKILL_PACKAGE_BYTES)throw new Error('Skill 文件包不能超过 12MB');chunks.push(value);}return Buffer.concat(chunks);}finally{await reader.cancel().catch(()=>{});}}
export async function readSkillFromGithub(input:string){
 const deadline=Date.now()+GITHUB_REQUEST_TIMEOUT_MS;const {owner,repo,ref,entry}=parseGithub(input);const info=await githubJson(`https://api.github.com/repos/${owner}/${repo}`,'仓库信息',deadline);const branch=ref||String(info.default_branch||'main');
 const commit=await githubJson(`https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}`,'仓库版本',deadline);const pinned=String(commit.sha||'');if(!pinned)throw new Error('无法读取 GitHub 仓库版本');
 const tree=await githubJson(`https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(pinned)}?recursive=1`,'仓库文件列表',deadline);if(tree.truncated)throw new Error('仓库目录过大，请改为导入单个 Skill ZIP');
 const blobs=(Array.isArray(tree.tree)?tree.tree:[]).filter((x:any)=>x.type==='blob');const paths=blobs.map((x:any)=>String(x.path||''));let entryPath:string;
 try{entryPath=entry?resolveSkillEntry(paths.filter((p:string)=>p.startsWith(entry.replace(/\/$/,'')+'/')),repo):resolveSkillEntry(paths,repo);}catch{throw new Error('仓库指定目录中未找到 SKILL.md');}
 const rootPrefix=entryPath.slice(0,-'SKILL.md'.length);const selected=blobs.filter((x:any)=>String(x.path).startsWith(rootPrefix));if(selected.length>MAX_SKILL_PACKAGE_FILES)throw new Error(`Skill 文件过多，最多 ${MAX_SKILL_PACKAGE_FILES} 个`);if(selected.reduce((n:number,x:any)=>n+Number(x.size||0),0)>MAX_SKILL_PACKAGE_BYTES)throw new Error('Skill 文件包不能超过 12MB');
 const downloaded=await mapConcurrent<any,{path:string;buffer:Buffer}>(selected,GITHUB_DOWNLOAD_CONCURRENCY,async file=>{const relativePath=String(file.path).slice(rootPrefix.length);if(!safeSkillFilePath(relativePath))throw new Error('Skill 文件路径无效');const raw=`https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(pinned)}/${String(file.path).split('/').map(encodeURIComponent).join('/')}`;return {path:relativePath.toLowerCase()==='skill.md'?'SKILL.md':relativePath,buffer:await boundedBuffer(await githubFetch(raw,{},file.path,deadline))};});
 const packageFiles:SkillPackageFiles=Object.create(null);for(const file of downloaded){if(packageFiles[file.path])throw new Error('Skill 包内文件路径重复');packageFiles[file.path]=filePayload(file.buffer);}
 return createImportedSkill(packageFiles,repo,{sourceType:'github',sourceUrl:`https://github.com/${owner}/${repo}`,sourceRef:pinned,description:String(info.description||'')});
}
export async function readSkillFromZip(archive:Buffer,fileName='skill.zip'){
 if(!archive.length)throw new Error('请选择 ZIP 压缩包');if(archive.length>MAX_SKILL_PACKAGE_BYTES)throw new Error('ZIP 压缩包不能超过 12MB');let directory:any;try{directory=await openZip(archive);}catch{throw new Error('ZIP 压缩包无法解压或已损坏');}
 const entries=(directory.files||[]).filter((entry:any)=>entry.type!=='Directory').map((entry:any)=>({entry,path:String(entry.path||'').replace(/\\/g,'/').replace(/^\.\//,'')}));if(entries.some((item:any)=>!safeSkillFilePath(item.path)))throw new Error('ZIP 包含无效文件路径');
 const fallback=fileName.replace(/\.zip$/i,'')||'外部 Skill';const entryPath=resolveSkillEntry(entries.map((x:any)=>x.path),fallback);const rootPrefix=entryPath.slice(0,-'SKILL.md'.length);const selected=entries.filter((item:any)=>item.path.startsWith(rootPrefix));if(selected.length>MAX_SKILL_PACKAGE_FILES)throw new Error(`Skill 文件过多，最多 ${MAX_SKILL_PACKAGE_FILES} 个`);
 const packageFiles:SkillPackageFiles=Object.create(null);let total=0;
 for(const item of selected){if(Number(item.entry.uncompressedSize)>MAX_SKILL_PACKAGE_BYTES-total)throw new Error('Skill 文件包不能超过 12MB');const chunks:Buffer[]=[];const stream=item.entry.stream();for await(const part of stream){const chunk=Buffer.from(part);total+=chunk.length;if(total>MAX_SKILL_PACKAGE_BYTES){stream.destroy();throw new Error('Skill 文件包不能超过 12MB');}chunks.push(chunk);}const relative=item.path.slice(rootPrefix.length);const key=relative.toLowerCase()==='skill.md'?'SKILL.md':relative;if(packageFiles[key])throw new Error('Skill 包内文件路径重复');packageFiles[key]=filePayload(Buffer.concat(chunks));}
 return createImportedSkill(packageFiles,fallback,{sourceType:'zip',sourceRef:fileName});
}

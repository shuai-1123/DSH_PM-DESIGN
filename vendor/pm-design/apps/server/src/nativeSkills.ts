import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
export const NATIVE_SKILL_LABELS = {codex:'Codex', hermes:'Hermes', openclaw:'OpenClaw', harness:'DeepSeek Harness', codebuddy:'CodeBuddy'} as const;
export type NativeSkillAgent = keyof typeof NATIVE_SKILL_LABELS;
export type NativeSkillOption = {id:string;name:string;description:string;agent:NativeSkillAgent;source:string};
type Entry = NativeSkillOption & {file:string};
const MAX_BYTES=256*1024;
export function isNativeSkillId(id?:string):boolean {return Boolean(id?.startsWith('local-skill:'));}
function scalar(text:string,key:string):string {
 const value=text.match(new RegExp('^'+key+':[^\\S\\r\\n]*(.*)$','m'))?.[1]?.trim() || '';
 if (/^[>|][-+]?$/u.test(value)) {const lines=text.split('\n');const i=lines.findIndex(l=>l.startsWith(key+':'));return lines.slice(i+1).filter((l,n,all)=>/^\s+\S/.test(l)&&all.slice(0,n).every(v=>!v.trim()||/^\s/.test(v))).map(l=>l.trim()).join(' ').slice(0,600);}
 return value.replace(/^(['"])(.*)\1$/,'$2').slice(0,600);
}
function json(file:string):any {try {return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return {};}}
/** Only installed local files are read. No scripts, cloud sync or arbitrary request paths. */
export function discoverNativeSkills(home=os.homedir(), env:NodeJS.ProcessEnv=process.env):Entry[] {
 const roots:Array<{agent:NativeSkillAgent;dir:string}>=[];
 const add=(agent:NativeSkillAgent,...dirs:string[])=>dirs.forEach(dir=>roots.push({agent,dir}));
 const codex=env.CODEX_HOME||path.join(home,'.codex');
 add('codex',path.join(codex,'skills'),path.join(home,'.agents/skills'));
 add('codebuddy',path.join(env.CODEBUDDY_CONFIG_DIR||path.join(home,'.codebuddy'),'skills'));
 add('hermes',path.join(env.HERMES_HOME||path.join(home,'.hermes'),'skills'));
 const claw=env.OPENCLAW_STATE_DIR||path.join(home,'.openclaw');
 const cfg=json(env.OPENCLAW_CONFIG_PATH||path.join(claw,'openclaw.json'));
 const workspaces=[cfg.agents?.defaults?.workspace,...(Array.isArray(cfg.agents?.list)?cfg.agents.list.map((a:any)=>a.workspace):[])].filter((v):v is string=>typeof v==='string');
 const expand=(s:string)=>s.startsWith('~/')?path.join(home,s.slice(2)):s;
 for(const workspace of [...workspaces,path.join(claw,'workspace')])add('openclaw',path.join(expand(workspace),'skills'),path.join(expand(workspace),'.agents/skills'));
 add('openclaw',path.join(home,'.agents/skills'),path.join(claw,'skills'));
 for(const dir of (Array.isArray(cfg.skills?.load?.extraDirs)?cfg.skills.load.extraDirs:[]))if(typeof dir==='string')add('openclaw',expand(dir));
 add('harness',path.join(env.DSH_HOME||path.join(home,'.dsh'),'skills'),path.join(env.DSH_AGENTS_HOME||path.join(home,'.agents'),'skills'));
 // Cache alone is not proof of installation: include only enabled Codex plugins.
 try {const config=fs.readFileSync(path.join(codex,'config.toml'),'utf8');
  for(const section of config.split(/(?=^\[)/m)) {
   const key=section.match(/^\[plugins\.["']([^"']+)["']\]/)?.[1];
   if(!key||!/^enabled\s*=\s*true\s*$/m.test(section))continue;
   const at=key.lastIndexOf('@');if(at<1)continue;
   const base=path.join(codex,'plugins/cache',key.slice(at+1),key.slice(0,at));
   if(!fs.existsSync(base))continue;
   const versions=fs.readdirSync(base).filter(v=>!v.startsWith('.')).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
   if(versions[0])add('codex',path.join(base,versions[0],'skills'));
  }
 }catch{}
 const entries:Entry[]=[];const seen=new Set<string>();let visited=0;
 for(const root of roots){
  const walk=(dir:string,depth:number)=>{if(depth>6||visited++>6000||entries.length>=600)return;
   let real:string;try{real=fs.realpathSync(dir);if(seen.has(root.agent+':'+real))return;seen.add(root.agent+':'+real);}catch{return;}
   const file=path.join(real,'SKILL.md');
   try {const stat=fs.statSync(file);if(stat.isFile()&&stat.size<=MAX_BYTES){const text=fs.readFileSync(file,'utf8');const front=text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1]||'';
    entries.push({id:'local-skill:'+root.agent+':'+createHash('sha256').update(file).digest('hex').slice(0,24),agent:root.agent,source:NATIVE_SKILL_LABELS[root.agent],file,name:scalar(front,'name')||path.basename(real),description:scalar(front,'description')});return;}}
   catch{}
   try{for(const child of fs.readdirSync(real,{withFileTypes:true})){if(child.name.startsWith('.')&&child.name!=='.system'||['node_modules','archive','disabled'].includes(child.name))continue;if(child.isDirectory()||child.isSymbolicLink())walk(path.join(real,child.name),depth+1);}}catch{}
  };walk(root.dir,0);
 }
 return entries.sort((a,b)=>a.source.localeCompare(b.source)||a.name.localeCompare(b.name));
}
export function listNativeSkills(){return discoverNativeSkills().map(({file:_,...option})=>option);}
export function readNativeSkill(id:string,agent?:string,home=os.homedir(),env:NodeJS.ProcessEnv=process.env):{name:string;content:string} {
 const entry=discoverNativeSkills(home,env).find(s=>s.id===id);
 if(!entry)throw new Error('本机 Skill 已移除或不可读取，请重新选择');
 if(agent&&entry.agent!==agent)throw new Error('所选本机 Skill 与当前智能体不匹配，请重新选择 Skill');
 if(fs.statSync(entry.file).size>MAX_BYTES)throw new Error('本机 Skill 超过读取大小限制');
 const content=fs.readFileSync(entry.file,'utf8');
 const dir=path.dirname(entry.file);const resources:string[]=[];let budget=64*1024;
 const visit=(folder:string,depth:number)=>{if(depth>3||resources.length>=24||budget<=0)return;
  for(const child of fs.readdirSync(folder,{withFileTypes:true})){
   if(child.name.startsWith('.')||child.name==='node_modules'||child.name==='SKILL.md')continue;
   const file=path.join(folder,child.name);let real:string;try{real=fs.realpathSync(file);}catch{continue;}
   if(!real.startsWith(dir+path.sep)||child.isSymbolicLink())continue;
   if(child.isDirectory()){try{visit(file,depth+1);}catch{continue;}}
   else if(child.isFile()&&/\.(md|txt|json|ya?ml)$/i.test(child.name)&&fs.statSync(file).size<=Math.min(budget,16384)&&resources.length<24){const value=fs.readFileSync(file,'utf8');budget-=Buffer.byteLength(value);resources.push('### '+path.relative(dir,file)+'\n'+value);}
  }
 };visit(dir,0);
 return {name:entry.name,content:[`【本机 Skill：${entry.source} / ${entry.name}】`,`原始文件：${entry.file}；相对资源路径以 ${dir} 为基准。仅使用与本轮任务相关的资源；脚本未由 PM Design 执行。`,content,...resources,'本机 Skill 用于指导本轮任务；PM Design 的输出格式、用户指定改动范围和保存协议仍须遵守。'].join('\n\n')};
}

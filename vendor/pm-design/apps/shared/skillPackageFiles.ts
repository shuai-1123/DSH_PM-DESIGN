export type SkillPackageFile={encoding:'utf8'|'base64';content:string};
export type SkillPackageFiles=Record<string,SkillPackageFile>;
export const MAX_SKILL_PACKAGE_BYTES=12*1024*1024;
export const MAX_SKILL_PACKAGE_FILES=200;
export const INSTRUCTION_SKILL_FILE=/^(?:SKILL\.md|README(?:-[\w-]+)?\.md|agents\/[\w./-]+\.ya?ml|references\/[\w./-]+\.(?:md|txt|json|ya?ml)|assets\/[\w./-]+\.(?:md|txt))$/i;
export function safeSkillFilePath(path:string){return Boolean(path&&path.length<=512&&!/[\\:\x00-\x1f]/.test(path)&&!path.startsWith('/')&&path.split('/').every(part=>part&&part!=='.'&&part!=='..'&&!['__proto__','constructor','prototype'].includes(part)));}
export function skillFileBytes(file:SkillPackageFile){return file.encoding==='utf8'?new TextEncoder().encode(file.content).length:Math.floor(file.content.length*3/4)-(file.content.endsWith('==')?2:file.content.endsWith('=')?1:0);}
export function validateSkillPackageFiles(input:unknown):SkillPackageFiles{
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Skill 文件包格式无效');const entries=Object.entries(input);if(entries.length>MAX_SKILL_PACKAGE_FILES)throw new Error(`Skill 文件不能超过 ${MAX_SKILL_PACKAGE_FILES} 个`);
 const files:SkillPackageFiles=Object.create(null);let total=0;
 for(const [path,file] of entries){if(!safeSkillFilePath(path))throw new Error('Skill 文件路径无效：'+path);const value=file as SkillPackageFile;if(!value||typeof value.content!=='string'||!['utf8','base64'].includes(value.encoding))throw new Error('Skill 文件内容无效：'+path);
 if(value.content.length>MAX_SKILL_PACKAGE_BYTES*1.4)throw new Error('Skill 文件包不能超过 12MB');if(value.encoding==='base64'&&(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value.content)))throw new Error('二进制文件编码无效：'+path);
 total+=skillFileBytes(value);if(total>MAX_SKILL_PACKAGE_BYTES)throw new Error('Skill 文件包不能超过 12MB');files[path]={encoding:value.encoding,content:value.content};}
 if(!files['SKILL.md']||files['SKILL.md'].encoding!=='utf8'||!files['SKILL.md'].content.trim())throw new Error('SKILL.md 不能为空');return files;
}
export function instructionSkillFiles(files:SkillPackageFiles){const result:Record<string,string>=Object.create(null);for(const [path,file] of Object.entries(files))if(file.encoding==='utf8'&&INSTRUCTION_SKILL_FILE.test(path))result[path]=file.content;return result;}
export function compileSkillPackage(files:SkillPackageFiles){
 const text=instructionSkillFiles(files);const resources=Object.entries(text).filter(([path])=>path!=='SKILL.md').sort(([a],[b])=>a.localeCompare(b));
 const content=text['SKILL.md']+(resources.length?'\n\n【Skill 包内文本资源】以下路径对应的内容已附在正文中，无需访问原始相对路径。\n'+resources.map(([path,text])=>{const fence='`'.repeat(Math.max(3,...(text.match(/`+/g)||[]).map(run=>run.length+1)));return `\n资源：${path}\n${fence}text\n${text}\n${fence}`;}).join('\n'):'');
 if(new TextEncoder().encode(content).length>2*1024*1024)throw new Error('Skill 正文与引用文本总大小不能超过 2MB');return content;
}
/** Recover older imports that stored references as fenced appendices. Never invent missing files. */
export function recoverLegacySkillPackage(content:string):SkillPackageFiles|undefined{
 const marker='\n\n【Skill 包内文本资源】以下路径对应的内容已附在正文中，无需访问原始相对路径。\n';const i=content.indexOf(marker);if(i<0)return undefined;const files:SkillPackageFiles=Object.create(null);files['SKILL.md']={encoding:'utf8',content:content.slice(0,i)};
 const tail=content.slice(i+marker.length);const pattern=/^资源：([^\n]+)\n(`{3,})text\n([\s\S]*?)\n\2(?=\n|$)/gm;for(const match of tail.matchAll(pattern)){if(!safeSkillFilePath(match[1])||files[match[1]])return undefined;files[match[1]]={encoding:'utf8',content:match[3]};}
 // Only recover a fully understood appendix; arbitrary historical edits remain in the original document.
 if(Object.keys(files).length===1||tail.replace(pattern,'').trim())return undefined;return validateSkillPackageFiles(files);
}
export function storedSkillPackage(json:unknown,content:string){if(typeof json==='string'&&json&&json!=='{}'){try{return validateSkillPackageFiles(JSON.parse(json));}catch{throw new Error('Skill 文件包无法读取，请恢复备份后重试');}}return recoverLegacySkillPackage(content);}

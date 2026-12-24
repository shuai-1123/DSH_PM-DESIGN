import type {SkillPackageFiles} from '../../shared/skillPackageFiles';
import {PROTOTYPE_SKILL_FILE_PATHS} from '../../shared/prototypeSkillFilePaths';
import {PROTOTYPE_SKILL_SECTIONS,readPrototypeSkillSection,type PrototypeSkillSection} from './prototypeSkillSections';
export type SkillPlatform='web'|'mobile';
const visual=PROTOTYPE_SKILL_SECTIONS.filter(s=>s.id!=='rules'&&s.id!=='extra');
export function platformComponentPath(platform:SkillPlatform,section:PrototypeSkillSection){return `references/styles/${platform}/${PROTOTYPE_SKILL_FILE_PATHS[section].split('/').pop()}`;}
function legacyParts(content:string){
 const parts:Array<{section:PrototypeSkillSection;start:number;end:number;body:string}>=[];
 let fence='';let offset=0;
 for(const line of content.match(/[^\n]*\n|[^\n]+$/g)||[]){
  const code=line.match(/^ {0,3}(`{3,}|~{3,})/);
  if(code){if(!fence)fence=code[1][0];else if(code[1][0]===fence&&/^ {0,3}(?:`+|~+)\s*$/.test(line))fence='';}
  if(!fence){const heading=line.trim().match(/^## (.+)视觉规范$/);const item=heading&&visual.find(s=>s.label===heading[1]);
   if(item){if(parts.length)parts[parts.length-1].end=offset;parts.push({section:item.id,start:offset,end:content.length,body:''});}
  }offset+=line.length;
 }
 return parts.map(p=>({...p,body:content.slice(p.start,p.end).trim()}));
}
export function prototypeSkillSectionFile(files:SkillPackageFiles,section:PrototypeSkillSection,platform?:SkillPlatform){
 const scoped=platform&&section!=='rules'&&section!=='extra'?platformComponentPath(platform,section):'';
 if(scoped&&files[scoped])return scoped;
 const canonical=PROTOTYPE_SKILL_FILE_PATHS[section],old=`references/styles/${section}.md`;
 return files[canonical]?canonical:files[old]?old:scoped||canonical;
}
export function hasPrototypeComponentFiles(files:SkillPackageFiles){return Boolean(files['references/generation.md'])||Object.keys(files).some(path=>path.startsWith('references/styles/'));}
function sectionContent(files:SkillPackageFiles,section:PrototypeSkillSection,platform?:SkillPlatform){
 const file=files[prototypeSkillSectionFile(files,section,platform)];if(file?.encoding==='utf8')return file.content;
 if(section==='rules'||section==='extra')return '';
 const platforms=platform?[platform]:['web','mobile'] as const;
 return platforms.map(p=>{const source=files[`references/styles/${p}.md`];if(source?.encoding!=='utf8')return '';
  const body=legacyParts(source.content).filter(v=>v.section===section).map(v=>v.body).join('\n\n');
  return body?(platform?body:`## ${p==='web'?'Web':'移动端'}规范\n\n${body}`):'';
 }).filter(Boolean).join('\n\n');
}
export function prototypeSkillFileView(files:SkillPackageFiles,platform?:SkillPlatform){return PROTOTYPE_SKILL_SECTIONS.map(section=>`<!-- pm-skill-section:${section.id} -->\n${sectionContent(files,section.id,platform)}\n<!-- /pm-skill-section -->\n`).join('\n');}
export function indexPrototypeFiles(files:SkillPackageFiles){
 const root=files['SKILL.md'];if(root?.encoding!=='utf8')return files;
 const missing=Object.keys(files).filter(p=>p.startsWith('references/')&&!root.content.includes(p));
 if(missing.length)files['SKILL.md']={...root,content:root.content+'\n\n## 补充文件索引\n\n'+missing.map(p=>'- `'+p+'`').join('\n')+'\n'};
 return files;
}
/** Explicit saving migrates recognized blocks; exact originals remain outside active instructions. */
export function migrateLegacyPrototypeStyles(files:SkillPackageFiles){
 const next={...files};let migrated=false;
 for(const platform of ['web','mobile'] as const){
  const path=`references/styles/${platform}.md`,file=next[path];if(file?.encoding!=='utf8')continue;
  const parts=legacyParts(file.content);if(!parts.length)continue;migrated=true;
  let backup=`backups/styles/${platform}.md`,i=1;
  while(next[backup]&&next[backup].content!==file.content)backup=`backups/styles/${platform}-${i++}.md`;
  next[backup]={...file};
  for(const part of parts){const target=platformComponentPath(platform,part.section);if(!next[target])next[target]={encoding:'utf8',content:parts.filter(p=>p.section===part.section).map(p=>p.body).join('\n\n')};}
  let rest='',at=0;for(const part of parts){rest+=file.content.slice(at,part.start);at=part.end;}rest+=file.content.slice(at);
  next[path]={...file,content:rest.trim()||`# ${platform} 规范\n\n组件规则见同目录下的 ${platform}/ 文件。`};
 }
 return migrated?indexPrototypeFiles(next):next;
}
export function updatePrototypeSkillFiles(files:SkillPackageFiles,view:string,platform?:SkillPlatform){
 const previous=prototypeSkillFileView(files,platform);
 const changed=PROTOTYPE_SKILL_SECTIONS.filter(s=>readPrototypeSkillSection(previous,s.id)!==readPrototypeSkillSection(view,s.id));
 if(!changed.length)return files;
 const next=migrateLegacyPrototypeStyles(files);
 for(const section of changed)next[platform&&section.id!=='rules'&&section.id!=='extra'?platformComponentPath(platform,section.id):prototypeSkillSectionFile(next,section.id)]={encoding:'utf8',content:readPrototypeSkillSection(view,section.id)};
 return Object.keys(next).length>Object.keys(files).length?indexPrototypeFiles(next):next;
}

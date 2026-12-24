import {createHash} from 'node:crypto';
import legacyStylePackages from './team-storage/officialStylePackageHistory.json';
import {PROTOTYPE_SKILL_FILE_PATHS} from '../../shared/prototypeSkillFilePaths.js';
import {officialSkills} from './team-storage/officialSkills.generated.js';
import {PROTOTYPE_STYLES} from '../../web/src/prototypeStyles.js';
import {readPrototypeSkillSection,PROTOTYPE_SKILL_SECTIONS} from '../../web/src/prototypeSkillSections.js';
import {completePrototypeSkill} from '../../shared/unifiedPrototypeSkill.js';
import {compileSkillPackage,validateSkillPackageFiles,type SkillPackageFiles} from '../../shared/skillPackageFiles.js';
import {MULTI_PLATFORM_PROTOTYPE_CONTRACT,prototypeSkillContent} from './prototypePromptPolicy.js';
export function officialSkillContentMatches(kind:string,content:string){const seed=officialSkills.find(s=>s.kind===kind);return Boolean(seed&&[seed.content,seed.legacyContent,...('previousContents' in seed?seed.previousContents:[])].some(text=>text.trim()===content.trim()));}
export function officialPrototypeStylePackage(name:string,legacy:string,includePlatforms=true){
 const files:SkillPackageFiles=Object.create(null);const interaction=legacy.match(/^交互与结构：[^\n]+/m)?.[0]||'';const source=interaction?legacy.replace(interaction,''):legacy;
 for(const section of PROTOTYPE_SKILL_SECTIONS){let body=readPrototypeSkillSection(source,section.id);if(!body&&['rules','extra'].includes(section.id))continue;if(!body)body=`# ${section.label}\n\n沿用基础风格；此组件尚未配置单独的视觉规则，仅在业务需要该组件时使用。`;
  const file=PROTOTYPE_SKILL_FILE_PATHS[section.id];files[file]={encoding:'utf8',content:body};
 }
 if(interaction)files['references/interaction.md']={encoding:'utf8',content:'# 交互与结构\n\n'+interaction};
 const seed=officialSkills.find(s=>s.kind==='prototype')!;
 // Common component behavior has no palette or geometry. Append only this Skill's visual parameters.
 for(const section of PROTOTYPE_SKILL_SECTIONS){if(['rules','extra'].includes(section.id))continue;const file=PROTOTYPE_SKILL_FILE_PATHS[section.id];const common=seed.packageFiles[file as keyof typeof seed.packageFiles]?.content.split('## Web 专属参数（保留原样）')[0].trim();if(common)files[file]={encoding:'utf8',content:common+'\n\n## 当前样式参数\n\n'+files[file].content};}
 files['references/styles/shared.md']=seed.packageFiles['references/styles/shared.md'];
 if(includePlatforms){
  files['references/platforms.md']=seed.packageFiles['references/platforms.md'];
  // Do not attach the OMS Web preset to a different selected theme.
  files['references/styles/web.md']={encoding:'utf8',content:'# Web 端规范\n\n本端视觉参数以本 Skill 的 foundation.md、组件文件及 notes.md 为准。共用原则见 shared.md；不叠加其他主题的 Web 参数。只有整页使用页面框架，组件预览不生成侧栏或顶部栏。'};
  files['references/styles/mobile.md']=seed.packageFiles['references/styles/mobile.md'];
 }
 files['SKILL.md']={encoding:'utf8',content:`# ${name}\n\n这是一个完整原型 Skill。生成规则、交互要求和组件视觉规则按文件维护。\n\n## 文件目录\n${Object.keys(files).sort().map(path=>'- `'+path+'`').join('\n')}\n\n## 视觉规范\n视觉按 references/styles/ 内的基础风格和组件文件维护。\n\n## 使用方式\n生成和修改读取同一套当前 Skill 文件；先读 shared.md，再读当前端和本轮组件规则。组件专属视觉规则优先于本端基础风格，用户本次明确要求优先。模板示例不扩大业务范围，不叠加另一套默认样式。系统权限、范围、稳定节点和保存协议仍由宿主程序维护。\n`};
 return validateSkillPackageFiles(files);
}
let prototypeVariants:Array<{content:string;files:SkillPackageFiles}>|undefined;
/** Only exact canonical seeds are converted; one character of user edits makes a row ineligible. */
export function officialSkillPackageForContent(kind:string,content:string):SkillPackageFiles|undefined{
 const seed=officialSkills.find(s=>s.kind===kind);if(!seed)return undefined;if(officialSkillContentMatches(kind,content))return validateSkillPackageFiles(seed.packageFiles);
 if(kind==='prototype'){
  const prior=legacyStylePackages.find(item=>item.digest===createHash('sha256').update(content.trim()).digest('hex'));
  if(prior){const style=PROTOTYPE_STYLES.find(style=>style.name===prior.name);if(style)return officialPrototypeStylePackage(style.name,completePrototypeSkill(style.name,prototypeSkillContent(seed.legacyContent),style.prompt));}

  if(!prototypeVariants){prototypeVariants=[];for(const style of PROTOTYPE_STYLES)for(const rules of [seed.content,prototypeSkillContent(seed.legacyContent),prototypeSkillContent(seed.legacyContent).replace(MULTI_PLATFORM_PROTOTYPE_CONTRACT+'\n',''),seed.legacyContent]){const legacy=completePrototypeSkill(style.name,rules,style.prompt);const files=officialPrototypeStylePackage(style.name,legacy);prototypeVariants.push({content:legacy.trim(),files},{content:compileSkillPackage(files).trim(),files},{content:compileSkillPackage(officialPrototypeStylePackage(style.name,legacy,false)).trim(),files});}}
  const matched=prototypeVariants.find(variant=>variant.content===content.trim());if(matched)return validateSkillPackageFiles(matched.files);
 }
 return undefined;
}

export function currentOfficialPackage(kind:string,name:string){
 const seed=officialSkills.find(s=>s.kind===kind);if(!seed)return undefined;
 const style=kind==='prototype'?PROTOTYPE_STYLES.find(s=>s.name===name):undefined;
 return style?officialPrototypeStylePackage(style.name,completePrototypeSkill(style.name,prototypeSkillContent(seed.legacyContent),style.prompt)):validateSkillPackageFiles(seed.packageFiles);
}
export function knownOfficialName(kind:string,name:string){
 const seed=officialSkills.find(s=>s.kind===kind);
 return name===seed?.name||(kind==='prototype'&&(['原型','PM Design 官方 Skill',...PROTOTYPE_STYLES.map(s=>s.name)].includes(name)));
}

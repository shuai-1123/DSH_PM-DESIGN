import {migrateLegacyPrototypeStyles,indexPrototypeFiles,platformComponentPath} from './prototypeSkillFileView';
import {compileSkillPackage,recoverLegacySkillPackage,validateSkillPackageFiles,type SkillPackageFiles} from '../../shared/skillPackageFiles';
import {prototypeGenerationRules} from '../../shared/unifiedPrototypeSkill';
import {STYLE_COMPONENTS} from './styleTokenSchema';
export const SCREENSHOT_PLATFORMS=[{id:'web',label:'Web 规范'},{id:'mobile',label:'移动端规范'}] as const;
export type ScreenshotPlatform=typeof SCREENSHOT_PLATFORMS[number]['id'];
export type ScreenshotDraft={content:string};
export function screenshotRecognized(drafts:Record<string,ScreenshotDraft>,platform:ScreenshotPlatform){return STYLE_COMPONENTS.filter(item=>drafts[platform+':'+item.id]?.content.trim());}
/** One Skill stores both platforms. Editing a tab must never filter the saved package. */
export function buildScreenshotSkillPackage(name:string,drafts:Record<string,ScreenshotDraft>,base?:{content:string;packageFiles?:SkillPackageFiles}){
 const counts=Object.fromEntries(SCREENSHOT_PLATFORMS.map(p=>[p.id,screenshotRecognized(drafts,p.id).length])) as Record<ScreenshotPlatform,number>;
 if(!counts.web&&!counts.mobile)return null;
 const previous:SkillPackageFiles=base?.packageFiles||recoverLegacySkillPackage(base?.content||'')||(base?.content?{'SKILL.md':{encoding:'utf8',content:base.content}}:{});
 const files:SkillPackageFiles=migrateLegacyPrototypeStyles(previous||{});
 // Keep generation/delivery/interaction resources and attachments, but never import unrelated visual defaults.

 files['references/generation.md'] ||= {encoding:'utf8',content:base?.content?prototypeGenerationRules(base.content):'按本轮业务需求和 PRD 生成自包含原型，保留稳定页面、弹窗和交互标识；遵循系统权限、范围、输出与保存协议。'};
 files['references/styles/shared.md'] ||= {encoding:'utf8',content:'# 多端样式使用规则\n\n同一个 Skill 可同时包含 Web 与移动端规范；按每个页面的 platform 分别读取对应规范，不把当前编辑页签当作整份 Skill 的适用端。\n用户明确要求优先，其次是当前端组件专属规则，再继承当前端基础风格。组件规则只作用于本组件，不跨端覆盖。没有识别的端或组件须明确缺失，结合当前业务及已有样式补充，不把 Web 侧栏和宽表缩小当作移动端，也不凭空复制另一端的尺寸。\n页面范围由需求和确认清单决定，不因某端未上传截图而遗漏已授权页面。'};
 for(const platform of SCREENSHOT_PLATFORMS)for(const item of screenshotRecognized(drafts,platform.id)){
  files[platformComponentPath(platform.id,item.id)]={encoding:'utf8',content:'# '+platform.label+' · '+item.label+'\n\n仅用于 platform='+platform.id+' 的'+item.label+'。\n\n'+drafts[platform.id+':'+item.id].content};
 }
 files['SKILL.md'] ||= {encoding:'utf8',content:'# '+name.trim()+'\n\n同一个原型 Skill 支持 Web 与移动端。以下文件共同组成完整 Skill，按当前任务的页面平台选择对应视觉规范，保留所有已授权页面。\n\n## 文件目录\n\n'+Object.keys(files).filter(path=>files[path].encoding==='utf8'&&path.startsWith('references/')).map(path=>'- `'+path+'`').join('\n')+'\n'};
 const packageFiles=validateSkillPackageFiles(indexPrototypeFiles(files));return {packageFiles,content:compileSkillPackage(packageFiles),counts};
}

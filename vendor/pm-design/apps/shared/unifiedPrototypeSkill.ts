import {recoverLegacySkillPackage} from './skillPackageFiles.js';
export function prototypeGenerationRules(content:string){
 const files=recoverLegacySkillPackage(content);if(files?.['references/generation.md']?.encoding==='utf8')return files['references/generation.md'].content;
 const visual=content.indexOf('\n## 视觉规范\n');if(visual<0)return content;
 const start=content.indexOf('\n## 生成规则\n');return content.slice(start>=0?start+'\n## 生成规则\n'.length:0,visual).trim();
}
export function completePrototypeSkill(name:string,rules:string,visual:string){
 return `# ${name}\n\n## 生成规则\n\n${prototypeGenerationRules(rules)}\n\n## 视觉规范\n\n${visual}\n\n以上生成规则、交互要求和视觉规范共同构成一个原型 Skill；不要叠加另一套默认样式。`;
}

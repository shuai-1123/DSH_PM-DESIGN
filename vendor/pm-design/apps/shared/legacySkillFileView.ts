import {storedSkillPackage,validateSkillPackageFiles,type SkillPackageFiles} from './skillPackageFiles.js';
import {PROTOTYPE_SKILL_FILE_PATHS} from './prototypeSkillFilePaths.js';
/** A reversible editing view of the saved text, not a replacement with a newer official seed. */
export function splitSavedSkillFiles(kind:string,source:string):SkillPackageFiles|undefined{
 const starts:Array<{at:number;title:string}>=[];let offset=0,fence='',length=0;
 for(const line of source.match(/[^\n]*\n|[^\n]+$/g)||[]){const text=line.replace(/\r?\n$/,'');const code=text.match(/^ {0,3}(`{3,}|~{3,})/);if(code){if(!fence){fence=code[1][0];length=code[1].length;}else if(code[1][0]===fence&&code[1].length>=length&&/^ {0,3}[`~]+\s*$/.test(text))fence='';offset+=line.length;continue;}
  if(!fence){const heading=text.match(/^(#{2,3})\s+(.+?)\s*$/);if(heading&&(heading[1].length===2||/\[(?:component|style):/.test(heading[2])||kind==='prototype'&&/按钮尺寸/.test(heading[2])))starts.push({at:offset,title:heading[2]});}offset+=line.length;
 }
 if(!starts.length)return undefined;
 const files:SkillPackageFiles=Object.create(null);const add=(path:string,text:string)=>{files[path]={encoding:'utf8',content:(files[path]?.content||'')+text};};
 for(const [i,part] of starts.entries()){let path:string;const title=part.title;const component=title.match(/\[component:([a-zA-Z]+)\]/)?.[1];const style=title.match(/\[style:([^\]]+)\]/)?.[1];
  if(kind==='prototype'){
   if(component&&Object.hasOwn(PROTOTYPE_SKILL_FILE_PATHS,component))path=PROTOTYPE_SKILL_FILE_PATHS[component as keyof typeof PROTOTYPE_SKILL_FILE_PATHS];
   else if(style){const mapping:Record<string,keyof typeof PROTOTYPE_SKILL_FILE_PATHS>={table:'list',card:'detail',modal:'formDialog',form:'query',button:'action'};path=PROTOTYPE_SKILL_FILE_PATHS[Object.hasOwn(mapping,style)?mapping[style]:'foundation'];}
   else if(/生成规则/.test(title))path='references/generation.md';else if(/输出|交付要求|交付约束/.test(title))path='references/delivery.md';else if(/按钮/.test(title))path='references/styles/buttons.md';else if(/交互|跳转|弹窗|抽屉/.test(title))path='references/interaction.md';else if(/布局|页面|菜单|导航/.test(title))path='references/layout.md';else if(/视觉|样式|基础风格/.test(title))path='references/styles/foundation.md';else path='references/notes.md';
  }else if(/分析结构|分析方法|分析流程|分析步骤/.test(title))path='references/method.md';else if(/输出格式|输出结构|输出模板/.test(title))path='references/template.md';else if(/输出要求|输出约束|交付要求|交付约束|绝对禁止/.test(title))path='references/delivery.md';else if(/检查清单|待补充|评分口径|待确认/.test(title))path='references/checklist.md';else if(kind==='prd'&&/各小节|每个影响范围章节|怎么写/.test(title))path='references/writing.md';else if(/结构|骨架|模板|示例|建议章节/.test(title))path='references/template.md';else path='references/method.md';
  add(path,source.slice(part.at,starts[i+1]?.at??source.length));
 }
 const preamble=source.slice(0,starts[0].at);files['SKILL.md']={encoding:'utf8',content:preamble+(preamble.endsWith('\n')?'\n':'\n\n')+'## 文件目录\n\n'+Object.keys(files).map(path=>'- `'+path+'`').join('\n')+'\n\n以上文件根据当前保存的正文拆分，请结合各文件完成本次任务。\n'};
 try{return validateSkillPackageFiles(files);}catch{return undefined;}
}
export function editableSavedSkillPackage(kind:string,json:unknown,content:string){const saved=storedSkillPackage(json,content);const packageFiles=saved||splitSavedSkillFiles(kind,content);return {packageFiles,packageFilesDerived:Boolean(packageFiles&&(!json||json==='{}'))};}

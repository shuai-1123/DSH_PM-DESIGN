import {componentSections,normalizeStyleTokens,STYLE_COMPONENTS,type StyleComponent,type StyleTokens} from './styleTokenSchema';
export const PROTOTYPE_SKILL_SECTIONS=[{id:'rules',label:'生成规则'},...STYLE_COMPONENTS,{id:'extra',label:'补充规则'}] as const;
export type PrototypeSkillSection=typeof PROTOTYPE_SKILL_SECTIONS[number]['id'];
type Segment={start:number;end:number;group:PrototypeSkillSection|'metadata';managed?:boolean};
const groups=new Set(PROTOTYPE_SKILL_SECTIONS.map(s=>s.id));
const styleGroup:Record<string,PrototypeSkillSection>={table:'list',card:'detail',modal:'formDialog',form:'query',button:'action'};
const titles:Record<string,PrototypeSkillSection>={'基础风格':'foundation','生成规则':'rules','列表':'list','详情':'detail','提示弹窗':'notice','表单弹窗':'formDialog','查询条件':'query','按钮':'action','补充规则':'extra'};
/** Offsets preserve all unrelated Markdown, including arbitrary imported text and fenced code. */
export function prototypeSkillSegments(source:string):Segment[]{
 const segments:Segment[]=[];let group:Segment['group']=/^# [^\n]+\n[\s\S]*?^## 生成规则\s*$/m.test(source)?'metadata':'rules';let start=0,offset=0,visual=false,fence='',fenceLength=0,managed:PrototypeSkillSection|undefined;
 function split(at:number,next:Segment['group'],isManaged=false){if(at>start)segments.push({start,end:at,group,managed:Boolean(managed)});start=at;group=next;if(isManaged)managed=next as PrototypeSkillSection;}
 for(const line of source.match(/[^\n]*\n|[^\n]+$/g)||[]){
  const text=line.replace(/\r?\n$/,'');
  if(managed){if(text==='<!-- /pm-skill-section -->'){offset+=line.length;segments.push({start,end:offset,group,managed:true});start=offset;managed=undefined;group=visual?'extra':'rules';fence='';continue;}offset+=line.length;continue;}
  const managedOpen=text.match(/^<!-- pm-skill-section:([a-zA-Z]+) -->$/);if(!fence&&managedOpen&&groups.has(managedOpen[1] as PrototypeSkillSection)){split(offset,managedOpen[1] as PrototypeSkillSection,true);offset+=line.length;continue;}
  const code=text.match(/^ {0,3}(`{3,}|~{3,})/);
  if(code){if(!fence){fence=code[1][0];fenceLength=code[1].length;}else if(code[1][0]===fence&&code[1].length>=fenceLength&&/^ {0,3}(?:`+|~+)\s*$/.test(text))fence='';offset+=line.length;continue;}
  if(fence){offset+=line.length;continue;}
  const open=text.match(/^<!-- pm-skill-section:([a-zA-Z]+) -->$/);
  if(open&&groups.has(open[1] as PrototypeSkillSection)&&!managed){split(offset,open[1] as PrototypeSkillSection,true);}
  else if(managed&&text==='<!-- /pm-skill-section -->'){offset+=line.length;segments.push({start,end:offset,group,managed:true});start=offset;managed=undefined;group=visual?'extra':'rules';continue;}
  else if(!managed){const heading=text.match(/^(#{1,6})\s+(.+?)\s*$/);if(heading){const title=heading[2];let next:Segment['group']|undefined;
   if(title==='生成规则')next='rules';
   else if(title==='视觉规范'){visual=true;split(offset,'metadata');offset+=line.length;segments.push({start,end:offset,group:'metadata'});start=offset;group='foundation';continue;}
   else {const component=title.match(/\[component:([a-zA-Z]+)\]/)?.[1];const style=title.match(/\[style:([^\]]+)\]/)?.[1];if(component&&groups.has(component as PrototypeSkillSection)){visual=true;next=component as PrototypeSkillSection;}else if(style){visual=true;next=styleGroup[style]||'foundation';}else if(visual)next=titles[title]||(heading[1].length<=2?'extra':undefined);}
   if(next)split(offset,next);
  }else if(text.startsWith('以上生成规则、交互要求和视觉规范共同构成'))split(offset,'extra');}
  offset+=line.length;
 }
 if(source.length>start)segments.push({start,end:source.length,group,managed:Boolean(managed)});return segments;
}
export function readPrototypeSkillSection(source:string,section:PrototypeSkillSection){return prototypeSkillSegments(source).filter(s=>s.group===section).map(s=>{const text=source.slice(s.start,s.end);return s.managed?text.replace(/^<!-- pm-skill-section:[a-zA-Z]+ -->\r?\n/,'').replace(/\n?<!-- \/pm-skill-section -->\r?\n?$/,''):text;}).join('').trim();}
export function replacePrototypeSkillSection(source:string,section:PrototypeSkillSection,value:string){
 if(readPrototypeSkillSection(source,section)===value.trim())return source;
 const matches=prototypeSkillSegments(source).filter(s=>s.group===section);const block=`<!-- pm-skill-section:${section} -->\n${value.trim()}\n<!-- /pm-skill-section -->\n`;
 if(!matches.length)return source+(source.endsWith('\n')?'\n':'\n\n')+block;
 let next='',at=0;for(const [i,s] of matches.entries()){next+=source.slice(at,s.start)+(i===0?block:'');at=s.end;}return next+source.slice(at);
}
export function screenshotComponentRules(component:StyleComponent,tokens:StyleTokens,notes=''){
 const normalized=normalizeStyleTokens(tokens);const label=STYLE_COMPONENTS.find(c=>c.id===component)!.label;
 const lines=[`## ${label} [component:${component}]`,''];
 for(const section of componentSections(component,normalized.base?.platform||'web'))for(const field of section.fields){const value=normalized[section.id]?.[field.key]?.trim();if(value)lines.push(`- ${section.label} / ${field.label}：${value}${field.unit&&!value.endsWith(field.unit)?field.unit:''}`);}
 if(lines.length===2&&!notes.trim())throw new Error('未识别出当前组件的有效规则，请更换清晰截图重试');
 if(notes.trim())lines.push('','### 截图补充说明',notes.trim());
 return lines.join('\n');
}

import {resolveInteractionPlan,interactionPlanPrompt,type PrototypeInteractionPlan} from './prototypeInteractionPlan.js';
import {parseFragment} from 'parse5';
import {listPrototypeSurfacesDeep} from './prototypeSafety.js';
import type {PrototypeTaskDecision} from './prototypeTaskDecision.js';
export type PrototypeEditPlan = {
  interactions?:PrototypeInteractionPlan;
  replacementSurfaceIds?:string[];
  references: Array<{surfaceId:string;forSurfaceIds:string[];alignFields:boolean;alignLayout:boolean;html:string}>;
  presentationChanges:Array<{surfaceId:string;fromKind:string;toKind:string;parentScreenId:string|null}>;
};
/** Classifier output can only narrow existing write authority. References never grant it. */
export function resolvePrototypeEditPlan(html:string, ids:string[], decision:PrototypeTaskDecision|null, scopes:string[]=[]):PrototypeEditPlan {
 const surfaces=listPrototypeSurfacesDeep(html), writes=new Set(ids);
 const unique=(id:string)=>{const all=surfaces.filter(s=>s.id===id);return all.length===1?all[0]:null;};
 const references=(decision?.references||[]).flatMap(ref=>{const source=unique(ref.surfaceId), targets=ref.forSurfaceIds.filter(id=>writes.has(id)&&unique(id));return source&&!writes.has(ref.surfaceId)&&!surfaces.some(target=>target.id&&writes.has(target.id)&&target.start>source.start&&target.start<source.start+source.html.length)&&targets.length?[{...ref,forSurfaceIds:targets,html:source.html}]:[];});
 const presentationChanges=(decision?.presentationChanges||[]).flatMap(change=>{const source=unique(change.surfaceId);return source&&writes.has(change.surfaceId)&&source.kind!==change.toKind?[{...change,fromKind:source.kind,parentScreenId:source.parentScreenId || null}]:[];});
 const replacements=[...new Set(decision?.replacementSurfaceIds||[])].filter(id=>writes.has(id)&&unique(id));
 const interactions=resolveInteractionPlan(decision?.interactions,html,ids,scopes);
 return {...(interactions?{interactions}:{}),...(replacements.length?{replacementSurfaceIds:replacements}:{}),references,presentationChanges};
}
export function prototypeEditPlanPrompt(plan?:PrototypeEditPlan):string {
 if(!plan)return '';
 if(!plan.references.length&&!plan.presentationChanges.length&&!plan.replacementSurfaceIds?.length)return interactionPlanPrompt(plan.interactions);
 return [interactionPlanPrompt(plan.interactions),'【只读参考与目标呈现计划，优先于通用保留根 class 的规则】',
 '只能写入已授权稳定 ID。参考页面必须保留，读取参考不需要扩大修改范围。对齐字段须读取真实字段，不编造字段，不复制演示值；详情保持只读与当前记录数据。缺少字段必须主动补齐：已有1个、参考10个就保留已有数据并补齐其余9个，不能仅回复缺字段；未知值显示占位，不伪造记录。字数提示、校验提示、单位和示例不是字段名。布局对齐应遵循参考的实际列数及组件规范。',
 ...(plan.replacementSurfaceIds||[]).map(id=>`目标 ${id} 为用户明确要求的内容替换：直接替换该目标内部的旧字段、旧布局与旧组件，不要求保留旧 class 或旧业务节点；保留稳定 ID、宿主、入口和数据绑定，其他页面不变。`),
 ...plan.references.map(r=>`只读参考 ${r.surfaceId} → ${r.forSurfaceIds.join(',')}；字段对齐=${r.alignFields}；布局对齐=${r.alignLayout}。源码：\n${r.html}`),
 ...plan.presentationChanges.map(c=>`目标 ${c.surfaceId} 从 ${c.fromKind} 转为 ${c.toKind}，保留稳定 ID 与宿主关系；允许调整该目标根标签/class/角色。必须真正改变呈现方式，不能只把抽屉宽度设为100vw。检查原入口、数据填充、返回/取消、遮罩和脚本依赖，仅调整指向该目标的交互，不得重写其他页面。整页不得保留抽屉/弹窗角色或遮罩。`),
 '保存前实际点击原入口及返回，检查控制台无错误。参考与依赖不应冒充新增影响范围。'].join('\n');
}
type Field = {key:string;label:string;node:any};
const attr=(node:any,name:string)=>node.attrs?.find((a:any)=>a.name===name)?.value;
const ignored=(n:any)=>['script','style','template','input','select','textarea','button','option'].includes(n.tagName)||/(?:^|[\s_-])(?:counter|count|hint|help|error|tooltip)(?:$|[\s_-])/i.test(attr(n,'class')||'');
const fieldKey=(text:string)=>text.replace(/(?:^|\s)\d+\s*[/／]\s*\d+\s*$/,'').normalize('NFKC').replace(/[\s*＊：:]/g,'').trim();
function fieldText(n:any):string {return n.nodeName==='#text'?(/^\s*\d+\s*[/／]\s*\d+\s*$/.test(n.value)?'':n.value):ignored(n)?'':(n.childNodes||[]).map(fieldText).join('');}
function fieldDescriptors(html:string):Field[]{
 const root:any=parseFragment(html,{sourceCodeLocationInfo:true});const result:Field[]=[];
 const walk=(n:any)=>{if(ignored(n))return;const cls=attr(n,'class')||'';
 if(['label','dt','th'].includes(n.tagName)||/(?:^|\s)(?:field-label|form-label|pm-label|pm-field-label)(?:$|\s)/.test(cls)){const label=fieldText(n).replace(/^\s*[*＊]\s*/,'').replace(/(?:^|\s)\d+\s*[/／]\s*\d+\s*$/,'').replace(/[*＊：:]\s*$/g,'').trim();const key=fieldKey(label);if(key&&!['操作','序号','是','否'].includes(key))result.push({key,label,node:n});}
 for(const child of n.childNodes||[])walk(child);};walk(root);return result.filter((f,i)=>result.findIndex(x=>x.key===f.key)===i);
}
function referenceTables(html:string):Array<{node:any;fields:Field[]}>{
 const root:any=parseFragment(html,{sourceCodeLocationInfo:true}),result:Array<{node:any;fields:Field[]}>=[];
 const visit=(node:any)=>{if(node.tagName==='table'){const location=node.sourceCodeLocation;if(location){const fields=fieldDescriptors(html.slice(location.startOffset,location.endOffset)).filter(f=>f.node.tagName==='th');if(fields.length)result.push({node,fields});}}for(const child of node.childNodes||[])visit(child);};visit(root);return result;
}
export function prototypeFieldNames(html:string):string[]{return fieldDescriptors(html).map(f=>f.key);}
const escaped=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
/** Complete readonly fields from the reference schema, never copy sample record values.
 * Reuse a proven detail row; unknown structures are left for the model repair pass. */
export function completePrototypeReferenceFields(html:string,plan?:PrototypeEditPlan):{html:string;added:number}{
 let added=0;
 for(const reference of plan?.references||[]){if(!reference.alignFields)continue;
 for(const id of reference.forSurfaceIds){const target=listPrototypeSurfacesDeep(html).find(s=>s.id===id);if(!target)continue;
 const current=fieldDescriptors(target.html),existing=new Set(current.map(f=>f.key));
 const missing=fieldDescriptors(reference.html).filter(f=>f.node.tagName!=='th'&&!existing.has(f.key));if(!missing.length)continue;
 let insertion='',position=-1;
 const definition=current.find(f=>f.node.tagName==='dt'&&(f.node.parentNode?.tagName==='dl'||f.node.parentNode?.parentNode?.tagName==='dl'));
 if(definition){const row=definition.node.parentNode;const container=row.tagName==='dl'?row:row.parentNode;const dd=row.childNodes.find((n:any)=>n.tagName==='dd');if(!dd)continue;
 const presentation=(n:any)=>['class','style'].map(key=>attr(n,key)?` ${key}="${escaped(attr(n,key))}"`:'').join('');
 insertion=missing.map(f=>{const pair=`<dt${presentation(definition.node)}>${escaped(f.label)}</dt><dd${presentation(dd)}>—</dd>`;return row===container?pair:`<div${presentation(row)}>${pair}</div>`;}).join('');position=container.sourceCodeLocation?.endTag?.startOffset??-1;
 }else{
 const template=current.find(f=>f.node.tagName==='label'&&f.node.parentNode&&f.node.parentNode.childNodes?.some((n:any)=>n!==f.node&&n.tagName&&(!['input','textarea','select'].includes(n.tagName)||attr(n,'readonly')!==undefined||attr(n,'disabled')!==undefined))&&f.node.parentNode.childNodes.filter((n:any)=>n.tagName==='label').length===1);
 if(!template)continue;const row=template.node.parentNode;
 const controls:any[]=[];const scan=(n:any)=>{if(['input','textarea','select','button'].includes(n.tagName))controls.push(n);for(const c of n.childNodes||[])scan(c);};scan(row);
 if(controls.some(n=>n.tagName==='button'||attr(n,'readonly')===undefined&&attr(n,'disabled')===undefined))continue;
 const siblings=row.childNodes.filter((n:any)=>n.tagName&&n!==template.node);if(siblings.length!==1)continue;
 const value=siblings[0];if(['script','style','button'].includes(value.tagName))continue;
 const container=row.parentNode;if(!container?.sourceCodeLocation?.endTag)continue;
 const rowClass=attr(row,'class'),labelClass=attr(template.node,'class'),valueClass=attr(value,'class');
 const tag=['div','li','section'].includes(row.tagName)?row.tagName:'div';
 insertion=missing.map(f=>`<${tag}${rowClass?` class="${escaped(rowClass)}"`:''}><label${labelClass?` class="${escaped(labelClass)}"`:''}>${escaped(f.label)}</label><div${valueClass?` class="${escaped(valueClass)}"`:''}>—</div></${tag}>`).join('');position=container.sourceCodeLocation.endTag.startOffset;
 }
 if(position<0)continue;const completed=target.html.slice(0,position)+insertion+target.html.slice(position);
 html=html.slice(0,target.start)+completed+html.slice(target.start+target.html.length);added+=missing.length;
 }}
 // Table columns are a schema too. Complete them as readonly tables instead of
 // flattening product/recipient columns into unrelated detail fields.
 for(const reference of plan?.references||[]){if(!reference.alignFields)continue;
 for(const id of reference.forSurfaceIds){for(const sourceTable of referenceTables(reference.html)){
 const target=listPrototypeSurfacesDeep(html).find(s=>s.id===id);if(!target)continue;
 const targetTree:any=parseFragment(target.html);let editable=false;const scanControls=(n:any)=>{if(['input','select','textarea'].includes(n.tagName)&&attr(n,'readonly')===undefined&&attr(n,'disabled')===undefined)editable=true;for(const child of n.childNodes||[])scanControls(child);};scanControls(targetTree);if(editable)continue;
 const desired=sourceTable.fields;const tables=referenceTables(target.html);
 if(tables.some(t=>desired.every(f=>t.fields.some(x=>x.key===f.key))))continue;
 // Preserve existing editable/partially bound tables for the model repair pass.
 if(tables.some(t=>desired.filter(f=>t.fields.some(x=>x.key===f.key)).length>=2))continue;
 const tree:any=parseFragment(target.html,{sourceCodeLocationInfo:true});let body:any=null,footer:any=null;
 const find=(n:any)=>{if(n.tagName==='dl'&&!body){const parent=n.parentNode;body=parent?.tagName==='section'?parent.parentNode:parent;}if(n.tagName==='footer'&&!footer)footer=n;for(const child of n.childNodes||[])find(child);};find(tree);
 const root=tree.childNodes.find((n:any)=>n.tagName);const position=body?.sourceCodeLocation?.endTag?.startOffset??footer?.sourceCodeLocation?.startOffset??root?.sourceCodeLocation?.endTag?.startOffset;if(position===undefined)continue;
 const tableClass=attr(sourceTable.node,'class');const markup=`<div style="max-width:100%;overflow-x:auto"><table${tableClass?` class="${escaped(tableClass)}"`:''} style="width:100%;border-collapse:collapse"><thead><tr>${desired.map(f=>`<th>${escaped(f.label.replace(/^[*＊]\s*/,''))}</th>`).join('')}</tr></thead><tbody><tr>${desired.map(()=>'<td>—</td>').join('')}</tr></tbody></table></div>`;
 const current=new Set(prototypeFieldNames(target.html));added+=desired.filter(f=>!current.has(f.key)).length;
 const completed=target.html.slice(0,position)+markup+target.html.slice(position);html=html.slice(0,target.start)+completed+html.slice(target.start+target.html.length);
 }}}
 return {html,added};
}
export function validatePrototypeEditPlan(html:string,plan?:PrototypeEditPlan,checkReferences=true,checkContent=true):string|null {
 if(!plan)return null;const surfaces=listPrototypeSurfacesDeep(html);
 const canonical=(value:string)=>value.replace(/\sdata-pm-node-id=(?:"[^"]*"|'[^']*')/g,'').replace(/\s+/g,' ').trim();
 for(const ref of plan.references){const source=surfaces.find(s=>s.id===ref.surfaceId);if(checkReferences&&(!source||canonical(source.html)!==canonical(ref.html)))return `只读参考 ${ref.surfaceId} 被修改，请保留参考，仅改授权目标`;
 if(checkContent&&ref.alignFields)for(const id of ref.forSurfaceIds){const target=surfaces.find(s=>s.id===id);if(!target)return `授权目标 ${id} 尚未生成，请完成该目标`;const actual=new Set(prototypeFieldNames(target.html));const missing=prototypeFieldNames(ref.html).filter(x=>!actual.has(x));if(missing.length)return `目标 ${id} 尚未对齐只读参考 ${ref.surfaceId} 的字段：${missing.join('、')}`;}}
 if(checkContent)for(const change of plan.presentationChanges){const target=surfaces.find(s=>s.id===change.surfaceId);if(!target||target.kind!==change.toKind)return `目标 ${change.surfaceId} 尚未从 ${change.fromKind} 转换为 ${change.toKind}`;
 if(change.parentScreenId&&target.parentScreenId!==change.parentScreenId)return `目标 ${change.surfaceId} 的宿主关系改变`;
 const root=target.html.slice(0,target.html.indexOf('>')+1);if(change.toKind==='screen'&&(/class=["'][^"']*\b(?:drawer|modal|pm-drawer|pm-modal)\b/i.test(root)||/role=["']dialog|aria-modal=["']true/i.test(root)))return `目标 ${change.surfaceId} 仍保留弹窗/抽屉角色，不能仅修改宽度`;}
 return null;
}

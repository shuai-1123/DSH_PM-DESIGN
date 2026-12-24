import {useEffect,useState} from 'react';
import type {PrototypeVisualOperation,PrototypeVisualSelection} from './ScaledPrototypeFrame';
const fields=[['color','文字颜色'],['background-color','背景颜色'],['font-size','字号'],['font-weight','字重'],['width','宽度'],['height','高度'],['padding','内边距'],['margin','外边距'],['border','边框'],['border-radius','圆角'],['display','布局方式'],['gap','间距'],['justify-content','水平排列'],['align-items','垂直排列']] as const;
function styleFields(css:string){const style=readStyle(css);return Object.fromEntries(fields.map(([name])=>[name,style.getPropertyValue(name)]));}
function readStyle(css:string){const style=document.createElement('span').style;style.cssText=css;return style;}
export function PrototypeElementInspector({selection,onApply,onParent,disabled}:{selection:PrototypeVisualSelection;onApply:(operation:PrototypeVisualOperation)=>void;onParent:()=>void;disabled:boolean}){
 const [fieldValues,setFieldValues]=useState<Record<string,string>>(()=>styleFields(selection.inlineStyle||''));
 const [css,setCss]=useState(selection.inlineStyle||''),[html,setHtml]=useState(selection.outerHTML||''),[error,setError]=useState('');
 useEffect(()=>{setCss(selection.inlineStyle||'');setFieldValues(styleFields(selection.inlineStyle||''));setHtml(selection.outerHTML||'');setError('');},[selection.nodeId,selection.inlineStyle,selection.outerHTML]);
 const dynamic=Boolean(selection.dynamicTarget);
 return <div className="prototype-element-inspector">
  {selection.parentNodeId?<button className="btn" disabled={disabled} onClick={onParent}>选择父级容器</button>:null}
  {dynamic?<p className="meta">动态内容可直接修改文字；图片、结构和交互可通过「编辑源码」修改生成规则。</p>:<>
  <details><summary>外观与布局</summary><div className="prototype-inspector-fields">{fields.map(([name,label])=><label key={name}>{label}<input aria-label={label} value={fieldValues[name]||''} placeholder="保持原样" disabled={disabled} onChange={event=>setFieldValues(current=>({...current,[name]:event.target.value}))}/></label>)}</div>
  <label className="prototype-inspector-code">CSS 样式<textarea aria-label="CSS 样式" value={css} disabled={disabled} onChange={e=>{setCss(e.target.value);setFieldValues(styleFields(e.target.value));}}/></label>
  <button className="btn" disabled={disabled} onClick={()=>{const next=readStyle(css),before=readStyle(selection.inlineStyle||'');for(const [name,label]of fields){let value=(fieldValues[name]||'').trim();if(value&&/^-?\d+(?:\.\d+)?$/.test(value)&&!['font-weight','opacity','line-height','display'].includes(name))value+='px';if(value){const check=readStyle('');check.setProperty(name,value);if(!check.getPropertyValue(name)){setError(label+'格式无效');return;}next.setProperty(name,value);}else next.removeProperty(name);}if(css.trim()&&!next.length){setError('请输入有效的 CSS 样式');return;}const names=new Set([...Array.from(before),...Array.from(next)]);onApply({op:'set_style',nodeId:selection.nodeId,style:Object.fromEntries([...names].map(name=>[name,next.getPropertyValue(name)||null]))});setError('');}}>应用外观</button></details>
  <details><summary>元素结构（HTML）</summary>{selection.canEditStructure?<><label className="prototype-inspector-code">编辑选中元素<textarea aria-label="元素 HTML" value={html} disabled={disabled} onChange={e=>setHtml(e.target.value)}/></label><button className="btn" disabled={disabled} onClick={()=>{const tag=selection.tag.toLowerCase();const host=/^(path|g|rect|circle|ellipse|line|polyline|polygon|text|use)$/.test(tag)?document.createElementNS('http://www.w3.org/2000/svg','svg'):document.createElement(/^(td|th)$/.test(tag)?'tr':tag==='tr'?'tbody':/^(thead|tbody|tfoot|caption|colgroup)$/.test(tag)?'table':/^(option|optgroup)$/.test(tag)?'select':'div');host.innerHTML=html;if(host.children.length!==1){setError('元素 HTML 需要保留一个根元素');return;}onApply({op:'set_outer_html',nodeId:selection.nodeId,html});setError('');}}>应用结构</button></>:<p className="meta">页面根节点或含动态生成内容的结构，请通过「编辑源码」修改。</p>}</details>
  </>}{error?<p role="alert">{error}</p>:null}
 </div>;
}

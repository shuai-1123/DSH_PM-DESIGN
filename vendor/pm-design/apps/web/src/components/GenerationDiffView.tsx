import {useMemo} from 'react';
import {generationSourceDiff,prototypePageChanges} from '../generationDiff';
export function GenerationDiffView({before,after,prototype}:{before:string;after:string;prototype:boolean}){
 const parts=useMemo(()=>generationSourceDiff(before,after),[before,after]);
 const pages=useMemo(()=>prototype?prototypePageChanges(before,after):[],[before,after,prototype]);
 return <section aria-label="本次生成差异">{pages.length?<ul>{pages.map(p=><li key={p.id}>{p.label}：{p.status==='added'?'新增':p.status==='removed'?'删除':'修改'}</li>)}</ul>:null}{parts===null?<p>内容较大或差异过多，请使用下方完整源码对照。</p>:parts.length===0?<p>内容没有变化。</p>:<details><summary>展开源码增删高亮（绿色新增、红色删除）</summary><pre style={{maxHeight:300,overflow:'auto',whiteSpace:'pre-wrap'}}>{parts.map((p,i)=><span key={i} style={{background:p.added?'#dcfce7':p.removed?'#fee2e2':undefined,color:p.added?'#14532d':p.removed?'#7f1d1d':undefined,textDecoration:p.removed?'line-through':undefined}}>{p.value}</span>)}</pre></details>}</section>;
}

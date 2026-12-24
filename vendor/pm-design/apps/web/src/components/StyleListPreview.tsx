import { useState } from 'react';
import type { StyleTokens } from '../styleTokenSchema';
import { listPreviewStructure } from '../listStylePreview';
const size=(v:string|undefined,f:number)=>Number.isFinite(parseFloat(v||''))?Math.max(0,Math.min(48,parseFloat(v!))):f;
const color=(value:string|undefined,fallback:string)=>value && CSS.supports('color',value)?value:fallback;
export function StyleListPreview({tokens}:{tokens:StyleTokens}) {
  const structure=listPreviewStructure(tokens), table=tokens.table || {}, pagination=tokens.pagination || {};
  const [selected,setSelected]=useState<number[]>([]);
  const [page,setPage]=useState(1);
  const rows=[0,1,2];
  const toggle=(id:number)=>setSelected(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
  return <div className="style-list-preview">
    <div className="style-list-scroll"><table style={{minWidth:Math.max(360,structure.columns.length*110+(structure.selection?40:0)+(structure.index?50:0)+(structure.actions?100:0))}}>
      <thead style={{background:color(table.headerBg,'#eef4ff'),color:color(table.headerText,'#354563')}}><tr>
        {structure.selection?<th><input type="checkbox" aria-label="全选预览行" checked={selected.length===rows.length} onChange={e=>setSelected(e.target.checked?rows:[])}/></th>:null}
        {structure.index?<th>序号</th>:null}
        {structure.columns.map((name,index)=><th key={index}>{name}</th>)}
        {structure.actions?<th>操作</th>:null}
      </tr></thead>
      <tbody>{rows.map(row=><tr key={row} style={{height:structure.rowHeight,borderBottom:`1px solid ${color(table.rowBorder,'#e7ecf3')}`,background:selected.includes(row)?'#edf4ff':undefined}}>
        {structure.selection?<td><input type="checkbox" aria-label={`选择预览行 ${row+1}`} checked={selected.includes(row)} onChange={()=>toggle(row)}/></td>:null}
        {structure.index?<td>{(page-1)*3+row+1}</td>:null}
        {structure.columns.map((name,col)=><td key={col}>{/状态/.test(name)?'正常':/号|ID/i.test(name)?`DE${10240+(page-1)*3+row}`:`示例${row+1}`}</td>)}
        {structure.actions?<td style={{color:color(table.link,tokens.base?.primary || '#2f6fed')}}>详情 · 更多</td>:null}
      </tr>)}</tbody>
    </table></div>
    {structure.pagination?<footer style={{justifyContent:pagination.position==='left'?'flex-start':pagination.position==='center'?'center':'flex-end'}}><span>共 9 条 · 每页 3 条</span><div>{[1,2,3].map(number=><button type="button" aria-label={`预览第 ${number} 页`} aria-current={page===number?'page':undefined} key={number} style={{background:page===number?color(pagination.activeBg,tokens.base?.primary || '#2f6fed'):undefined,color:page===number?color(pagination.activeText,'#fff'):undefined,borderColor:color(pagination.border,'#dce4f1'),borderRadius:size(pagination.radius,4),width:size(pagination.size,28),height:size(pagination.size,28)}} onClick={()=>{setPage(number);setSelected([]);}}>{number}</button>)}</div></footer>:null}
    <small className="style-list-preview-note">示例数据{structure.inferred?' · 列名未配置时使用示例列，可在下方补充实际列名':''}</small>
  </div>;
}

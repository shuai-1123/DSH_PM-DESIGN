import {useLayoutEffect,useRef,useState} from 'react';
import {mindmapTableColumnWidths} from './tableLayout';
import {changeMindmapTableAxis,MAX_MINDMAP_TABLE_COLUMNS,MAX_MINDMAP_TABLE_ROWS,setMindmapTableCell,type MindmapTable as TableData} from './model';

type Props={table:TableData;canEdit?:boolean;onChange?:(table:TableData)=>void;onRemove?:()=>void;onSelect?:()=>void};
export function MindmapTable({table,canEdit=false,onChange,onRemove,onSelect}:Props){
 const container=useRef<HTMLDivElement>(null);
 const widths=mindmapTableColumnWidths(table);
 useLayoutEffect(()=>{
  const inputs=Array.from(container.current?.querySelectorAll('textarea')||[]);
  inputs.forEach(input=>{input.style.height='0px';});
  const heights=inputs.map(input=>Math.max(34,input.scrollHeight));
  inputs.forEach((input,index)=>{input.style.height=`${heights[index]}px`;});
 },[table.rows]);
 const [cell,setCell]=useState({row:0,column:0});
 const row=Math.min(cell.row,table.rows.length-1),column=Math.min(cell.column,table.rows[0].length-1);
 const change=(axis:'row'|'column',action:'add'|'delete')=>{
  const index=axis==='row'?row:column;
  onChange?.(changeMindmapTableAxis(table,axis,action,index));
  if(action==='add')setCell({row:axis==='row'?row+1:row,column:axis==='column'?column+1:column});
 };
 return <div ref={container} className="pm-mindmap-table" data-mindmap-table-id={table.id} role="group" aria-label="思维导图表格" tabIndex={canEdit?0:undefined}
  onClick={canEdit?event=>{event.stopPropagation();if(!(event.target as HTMLElement).closest('input,textarea,button,select,[contenteditable=true]'))event.currentTarget.focus();}:undefined}
  onDoubleClick={canEdit?event=>event.stopPropagation():undefined}
  onPointerDown={canEdit?event=>event.stopPropagation():undefined}
  onFocus={canEdit?onSelect:undefined}
  onKeyDown={canEdit?event=>{event.stopPropagation();const target=event.target as HTMLElement;const typing=!!target.closest('input,textarea,select,[contenteditable=true]');if(!typing&&!event.repeat&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.nativeEvent.isComposing&&['x','delete','backspace'].includes(event.key.toLowerCase())){event.preventDefault();onRemove?.();return;}if(event.key==='Enter'&&(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)&&!event.shiftKey&&!event.nativeEvent.isComposing&&event.keyCode!==229)event.preventDefault();}:undefined}>
  {canEdit?<div className="pm-mindmap-table-toolbar" role="toolbar" aria-label="表格操作">
   <button type="button" title="在当前行下方插入一行" disabled={table.rows.length>=MAX_MINDMAP_TABLE_ROWS} onClick={()=>change('row','add')}>＋ 行</button>
   <button type="button" title="删除当前行，至少保留一行" disabled={table.rows.length<=1} onClick={()=>change('row','delete')}>－ 行</button>
   <button type="button" title="在当前列右侧插入一列" disabled={table.rows[0].length>=MAX_MINDMAP_TABLE_COLUMNS} onClick={()=>change('column','add')}>＋ 列</button>
   <button type="button" title="删除当前列，至少保留一列" disabled={table.rows[0].length<=1} onClick={()=>change('column','delete')}>－ 列</button>
   <button type="button" className="pm-mindmap-table-remove" aria-label="移除表格" title="移除整个表格" onClick={onRemove}>×</button>
  </div>:null}
  <div className="pm-mindmap-table-scroll"><table aria-label="节点表格" style={{width:widths.reduce((sum,width)=>sum+width,0),tableLayout:"fixed"}}><colgroup>{widths.map((width,index)=><col key={index} style={{width}}/>)}</colgroup><tbody>{table.rows.map((cells,r)=><tr key={r}>{cells.map((value,c)=>{
   const Cell=r===0?'th':'td';
   return <Cell key={c} scope={r===0?'col':undefined} className={canEdit&&row===r&&column===c?'is-active':''}>{canEdit?<textarea rows={1} title="随文字自动调整大小，Shift+Enter 换行"
    aria-label={`第 ${r+1} 行第 ${c+1} 列`} value={value} placeholder={r===0?`列 ${c+1}`:''}
    onFocus={()=>{setCell({row:r,column:c});onSelect?.();}} onChange={event=>onChange?.(setMindmapTableCell(table,r,c,event.target.value))}
   />:value||'\u00a0'}</Cell>;
  })}</tr>)}</tbody></table></div>
  {canEdit?<div className="pm-mindmap-table-status">第 {row+1} 行 · 第 {column+1} 列 <span>{table.rows.length} 行 × {table.rows[0].length} 列</span></div>:null}
 </div>;
}

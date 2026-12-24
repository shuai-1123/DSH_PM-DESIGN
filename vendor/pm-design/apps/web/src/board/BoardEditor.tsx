import {DrawingToolstrip} from '../components/DrawingToolstrip';
import {BoardRichText} from './BoardRichText';
import {boardTextRuns,toggleBoardTextBold} from '../../../shared/boardText';
import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {parseBoard,type BoardDoc,type BoardItem} from '../../../shared/board';
import './BoardEditor.css';
import {collectClipboardImageFiles} from '../clipboardImages';

let textMeasure:CanvasRenderingContext2D|null|undefined;
function tableColumnWidths(item:Extract<BoardItem,{type:'table'}>):number[]{
 if(textMeasure===undefined&&typeof document!=='undefined')textMeasure=document.createElement('canvas').getContext('2d');
 const font=typeof document==='undefined'?'sans-serif':getComputedStyle(document.body).fontFamily;
 const widths=item.cells[0].map((_,column)=>Math.max(80,...item.cells.map((row,index)=>{
  if(textMeasure)textMeasure.font=`${index===0?600:400} 14px ${font}`;
  const text=row[column]||'';
  return Math.ceil(textMeasure?textMeasure.measureText(text).width:Array.from(text).length*14)+28;
 })));
 const extra=Math.max(0,item.width-2-widths.reduce((sum,width)=>sum+width,0))/widths.length;
 return widths.map(width=>width+extra);
}
function itemWidth(item:BoardItem):number{
 if(item.type==='table')return Math.max(item.width,tableColumnWidths(item).reduce((sum,width)=>sum+width,0)+2);
 if(item.type!=='text')return item.width;
 if(textMeasure===undefined&&typeof document!=='undefined')textMeasure=document.createElement('canvas').getContext('2d');
 const font=typeof document==='undefined'?'sans-serif':getComputedStyle(document.body).fontFamily;
 let lineWidth=0,width=0;
 for(const run of boardTextRuns(item)){if(textMeasure)textMeasure.font=`${run.bold?600:400} ${item.fontSize}px ${font}`;const lines=run.text.split('\n');for(let index=0;index<lines.length;index++){if(index){width=Math.max(width,lineWidth);lineWidth=0;}const line=lines[index].replace(/\t/g,'        ');lineWidth+=textMeasure?textMeasure.measureText(line).width:Array.from(line).length*item.fontSize;}}width=Math.max(width,lineWidth);
 return Math.max(item.width,Math.ceil(width)+28);
}
function itemHeight(item:BoardItem):number{return item.type==='text'?Math.max(item.height,item.text.split('\n').length*item.fontSize*1.5+26):item.height;}

export function BoardEditor({source,onChange,canEdit=true}:{source:string;onChange:(source:string)=>void;canEdit?:boolean}){
 const [doc,setDoc]=useState<BoardDoc>(()=>parseBoard(source));
 const [pasteError,setPasteError]=useState('');
 const sourceVersion=useRef(0);
 const [tool,setTool]=useState<'select'|'pan'|'text'|'table'|'divider'>('select');
 const pan=useRef<{x:number;y:number;left:number;top:number}|null>(null);
 const [selected,setSelected]=useState(''),[editing,setEditing]=useState('');
 const [textSelection,setTextSelection]=useState({id:'',start:0,end:0});
 const [tableCell,setTableCell]=useState({id:'',row:0,column:0});
 const current=useRef(doc),viewport=useRef<HTMLDivElement>(null);
 const gesture=useRef<{id:string;x:number;y:number;original:BoardItem;resize:boolean;widthOnly:boolean}|null>(null);
 useEffect(()=>{
  sourceVersion.current++;
  const next=parseBoard(source);
  // A successful save echoes the current document; keep selection and editing alive.
  if(JSON.stringify(next)!==JSON.stringify(current.current)){
   current.current=next;setDoc(next);setSelected('');setEditing('');gesture.current=null;pan.current=null;
  }
  return ()=>{sourceVersion.current++;};
 },[source]);
 useEffect(()=>{if(!canEdit){setEditing('');gesture.current=null;pan.current=null;}},[canEdit]);
 function update(next:BoardDoc){current.current=next;setDoc(next);if(canEdit)onChange(JSON.stringify(next));}
 function patch(id:string,values:Partial<BoardItem>){update({...current.current,items:current.current.items.map(n=>n.id===id?{...n,...values} as BoardItem:n)});}
 function add(type:'text'|'table'|'divider',point?:{x:number;y:number}){
  if(current.current.items.length>=200)return;
  const id=crypto.randomUUID(),v=viewport.current,z=current.current.zoom;
  const x=Math.min(9500,Math.max(0,Math.round(point?.x??((v?.scrollLeft||0)/z+60)))),y=Math.min(9500,Math.max(0,Math.round(point?.y??((v?.scrollTop||0)/z+60))));
  const n:BoardItem=type==='divider'?{id,type,x,y,width:480,height:40}:type==='text'?{id,type,x,y,width:280,height:100,text:'双击编辑文字',fontSize:20,bold:false}:{id,type,x,y,width:480,height:180,cells:[['列 1','列 2','列 3'],['','',''],['','','']]};
  update({...current.current,items:[...current.current.items,n]});setSelected(id);setEditing(type==='text'?id:'');setTool('select');viewport.current?.closest<HTMLElement>('.board-editor')?.focus({preventScroll:true});
 }
 function start(e:PointerEvent<HTMLDivElement>,item:BoardItem,resize=false,widthOnly=false){
  if(!canEdit||e.button!==0)return;e.stopPropagation();setSelected(item.id);
  if((e.target as HTMLElement).closest('textarea,button,select,[contenteditable="true"]')||editing===item.id&&!resize)return;
  const input=!!(e.target as HTMLElement).closest('input');if(!input)e.preventDefault();gesture.current={id:item.id,x:e.clientX,y:e.clientY,original:{...item,width:itemWidth(item),height:itemHeight(item)},resize,widthOnly};if(!input)(e.currentTarget.closest<HTMLDivElement>('.board-item')||e.currentTarget).setPointerCapture(e.pointerId);
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const g=gesture.current;if(!g||!canEdit)return;
  if(!g.resize&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<5)return;
  e.preventDefault();if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId);
  const dx=(e.clientX-g.x)/current.current.zoom,dy=(e.clientY-g.y)/current.current.zoom;
  patch(g.id,g.resize?{width:Math.min(4000,Math.max(g.original.type==='table'?g.original.cells[0].length*80:g.original.type==='divider'?80:120,g.original.width+dx)),height:g.widthOnly?g.original.height:Math.min(4000,Math.max(g.original.type==='table'?g.original.cells.length*40:40,g.original.height+dy))}:{x:Math.min(10000,Math.max(0,g.original.x+dx)),y:Math.min(10000,Math.max(0,g.original.y+dy))});
 }
 async function pasteImages(files:File[]){
  const version=sourceVersion.current;setPasteError('');
  try{
   for(const file of files){
    if(current.current.items.length>=200)throw new Error('画板最多支持 200 个元素');
    if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>6*1024*1024)throw new Error('请粘贴 6 MB 以内的 PNG、JPEG、WebP 或 GIF 图片');
    const src=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('读取图片失败'));reader.readAsDataURL(file);});
    const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('图片无法读取'));img.src=src;});
    if(version!==sourceVersion.current)return;
    const scale=Math.min(1,640/image.naturalWidth,480/image.naturalHeight),v=viewport.current,z=current.current.zoom;
    const item:BoardItem={id:crypto.randomUUID(),type:'image',src,alt:(file.name||'粘贴图片').slice(0,500),x:Math.min(9500,(v?.scrollLeft||0)/z+60),y:Math.min(9500,(v?.scrollTop||0)/z+60),width:Math.max(80,image.naturalWidth*scale),height:Math.max(40,image.naturalHeight*scale)};
    update({...current.current,items:[...current.current.items,item]});setSelected(item.id);setEditing('');setTool('select');
   }
  }catch(error){setPasteError(error instanceof Error?error.message:'粘贴图片失败');}
 }
 const active=doc.items.find(n=>n.id===selected);
 const width=Math.max(1600,...doc.items.map(n=>n.x+itemWidth(n)+120)),height=Math.max(1000,...doc.items.map(n=>n.y+itemHeight(n)+120));
 function tableSize(axis:'row'|'column',delta:number){
  if(active?.type!=='table')return;let cells=active.cells.map(row=>[...row]);
  const row=tableCell.id===active.id?Math.min(tableCell.row,cells.length-1):0;
  const column=tableCell.id===active.id?Math.min(tableCell.column,cells[0].length-1):0;
  if(delta<0&&(axis==='row'?cells.length:cells[0].length)<=1)return;
  if(axis==='row'){if(delta>0)cells.push(cells[0].map(()=>''));else cells.splice(row,1);}
  else cells=cells.map(values=>delta>0?[...values,'']:values.filter((_,index)=>index!==column));
  setTableCell({id:active.id,row:Math.min(row,cells.length-1),column:Math.min(column,cells[0].length-1)});
  patch(active.id,{cells,width:Math.max(active.width,cells[0].length*80),height:Math.max(active.height,cells.length*40)});
 }
 return <section className={`board-editor${canEdit?"":" is-readonly"}`} aria-label="画板编辑器" tabIndex={0} onPaste={e=>{if(!canEdit)return;const files=collectClipboardImageFiles(e.nativeEvent);if(!files.length)return;e.preventDefault();e.stopPropagation();void pasteImages(files);}} onKeyDown={e=>{
  if((e.target as HTMLElement).closest('input,textarea,select,[contenteditable="true"]')||e.nativeEvent.isComposing)return;
  if(canEdit&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&selected&&['x','delete','backspace'].includes(e.key.toLowerCase())&&(e.target===e.currentTarget||(e.target as HTMLElement).closest('[data-board-item]'))){e.preventDefault();e.stopPropagation();update({...current.current,items:current.current.items.filter(item=>item.id!==selected)});setSelected('');setEditing('');setTool('select');return;}
  if(e.key==='Escape'){setTool('select');setSelected('');setEditing('');}
  if(canEdit&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const next=({h:'pan',v:'select','1':'select',t:'text','2':'text',b:'table','3':'table',l:'divider','4':'divider'} as const)[e.key.toLowerCase() as 'h'];if(next){e.preventDefault();setEditing('');setTool(next);}}
 }}>
 {pasteError?<div role="alert" className="board-paste-error">{pasteError}</div>:null}
 {canEdit?<DrawingToolstrip label="画板组件库" active={tool} hint={tool==='text'?'点击画布放置文字 · Esc 取消':tool==='table'?'点击画布放置表格 · Esc 取消':tool==='divider'?'点击画布放置分割线 · Esc 取消':tool==='pan'?'按住画布拖动':undefined} tools={[
 {id:'pan',label:'拖动画布',icon:'hand',shortcut:'H',onClick:()=>{setEditing('');setTool('pan');}},
 {id:'select',label:'选择',icon:'select',shortcut:'1',onClick:()=>{setEditing('');setTool('select');}},
 ...([{id:'text',label:'文字',icon:'text',shortcut:'2'},{id:'table',label:'表格',icon:'table',shortcut:'3'},{id:'divider',label:'分割线',icon:'line',shortcut:'4'}] as const).map(item=>({...item,disabled:doc.items.length>=200,onClick:()=>{setEditing('');setTool(item.id);}}))
 ]}/>:null}
 <div className="board-toolbar" aria-label="画板工具">
 {canEdit?<>
 {active?.type==='text'?<><label className="board-font-size">字号 <select aria-label="文字字号" value={active.fontSize} onChange={e=>patch(active.id,{fontSize:Number(e.target.value)})}>{[12,14,16,18,20,24,32,48,72].map(n=><option key={n}>{n}</option>)}</select></label><button className="btn" title="选中文字后加粗" disabled={textSelection.id!==active.id||textSelection.start===textSelection.end} aria-pressed={textSelection.id===active.id&&textSelection.start<textSelection.end&&boardTextRuns(active).filter(run=>run.end>textSelection.start&&run.start<textSelection.end).every(run=>run.bold)} onPointerDown={event=>event.preventDefault()} onClick={()=>patch(active.id,toggleBoardTextBold(active,textSelection.start,textSelection.end))}>加粗</button></>:null}
 {active?.type==='table'?<><button className="btn" disabled={active.cells.length>=50} onClick={()=>tableSize('row',1)}>＋ 行</button><button className="btn" disabled={active.cells[0].length>=20} onClick={()=>tableSize('column',1)}>＋ 列</button><button className="btn" disabled={active.cells.length<=1} onClick={()=>tableSize('row',-1)}>删除选中行</button><button className="btn" disabled={active.cells[0].length<=1} onClick={()=>tableSize('column',-1)}>删除选中列</button></>:null}
 </>:null}<div className="board-zoom"><button className="btn" aria-label="缩小画板" disabled={doc.zoom<=.25} onClick={()=>update({...doc,zoom:Math.max(.25,doc.zoom-.25)})}>−</button><button className="btn" aria-label="恢复原始比例" onClick={()=>update({...doc,zoom:1})}>{Math.round(doc.zoom*100)}%</button><button className="btn" aria-label="放大画板" disabled={doc.zoom>=2} onClick={()=>update({...doc,zoom:Math.min(2,doc.zoom+.25)})}>＋</button></div>
 </div>
 <div className={`board-viewport board-tool-${tool}`} ref={viewport} onPointerDownCapture={e=>{
  if(!canEdit||e.button!==0||tool==='select')return;
  const el=e.currentTarget;
  if(tool==='pan'){e.preventDefault();e.stopPropagation();pan.current={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};el.setPointerCapture(e.pointerId);return;}
  e.preventDefault();e.stopPropagation();const rect=el.getBoundingClientRect();add(tool,{x:(e.clientX-rect.left+el.scrollLeft)/doc.zoom,y:(e.clientY-rect.top+el.scrollTop)/doc.zoom});
 }} onPointerMove={e=>{if(!pan.current)return;e.preventDefault();e.currentTarget.scrollLeft=pan.current.left-(e.clientX-pan.current.x);e.currentTarget.scrollTop=pan.current.top-(e.clientY-pan.current.y);}} onPointerUp={()=>pan.current=null} onPointerCancel={()=>pan.current=null} onLostPointerCapture={()=>pan.current=null} onPointerDown={e=>{if(e.target===e.currentTarget){setSelected('');setEditing('');}}}>
 <div style={{width:width*doc.zoom,height:height*doc.zoom}}><div className="board-surface" style={{width,height,transform:`scale(${doc.zoom})`}} onPointerDown={e=>{if(e.target===e.currentTarget){setSelected('');setEditing('');e.currentTarget.closest<HTMLElement>('.board-editor')?.focus();}}}>
 {!doc.items.length?<div className="board-empty"><span aria-hidden="true">＋</span>添加文字、表格，或按 Ctrl / ⌘ + V 粘贴图片</div>:null}
 {doc.items.map(item=><div key={item.id} data-board-item={item.type} className={`board-item is-${item.type}${selected===item.id?' is-selected':''}`} style={{left:item.x,top:item.y,width:itemWidth(item),height:itemHeight(item)}} onPointerDown={e=>start(e,item)} onPointerMove={move} onPointerUp={()=>gesture.current=null} onPointerCancel={()=>gesture.current=null} onLostPointerCapture={()=>gesture.current=null} onClick={e=>{if(canEdit&&!(e.target as HTMLElement).closest('input,textarea,[contenteditable="true"]'))e.currentTarget.closest<HTMLElement>('.board-editor')?.focus();}} onDoubleClick={()=>{if(canEdit&&item.type==='text')setEditing(item.id);}}>
 {item.type==='image'?<img className="board-image" src={item.src} alt={item.alt} draggable={false}/>:item.type==='divider'?<div className="board-divider" role="separator" aria-label="分割线"/>:item.type==='text'?<BoardRichText item={item} editing={canEdit&&editing===item.id} onChange={value=>patch(item.id,value)} onSelection={range=>setTextSelection({id:item.id,...range})} onBlur={()=>setEditing('')}/>:<><div className="board-table-grip" aria-label="拖动表格"/><table><colgroup>{tableColumnWidths(item).map((width,index)=><col key={index} style={{width}}/>)}</colgroup><tbody>{item.cells.map((row,r)=><tr key={r}>{row.map((cell,c)=><td key={c} className={canEdit&&selected===item.id&&(tableCell.id===item.id?Math.min(tableCell.row,item.cells.length-1)===r&&Math.min(tableCell.column,row.length-1)===c:r===0&&c===0)?'is-active':undefined}><input readOnly={!canEdit} aria-label={`第 ${r+1} 行第 ${c+1} 列`} maxLength={2000} value={cell} onFocus={()=>{if(canEdit){setSelected(item.id);setTableCell({id:item.id,row:r,column:c});}}} onChange={e=>patch(item.id,{cells:item.cells.map((old,i)=>i===r?old.map((v,j)=>j===c?e.target.value:v):old)})}/></td>)}</tr>)}</tbody></table></>}
 {canEdit&&selected===item.id?<div className={item.type==='divider'?'board-divider-resize':'board-resize'} aria-label={item.type==='divider'?'调整分割线长度':'调整元素大小'} title={item.type==='divider'?'拖动调整分割线长度':'调整元素大小'} onPointerDown={e=>start(e,item,true,item.type==='divider')}/>:null}
 </div>)}
 </div></div>
 </div></section>;
}

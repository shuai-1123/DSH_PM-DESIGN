/** Keep the ends of a marked, overflowing desktop list reachable. This only
 * supplies missing sticky columns; authored sticky layouts and complex tables
 * retain control. No handlers, row data, column order or scroll position change. */
export function installAuthorListLayout(doc: Document): () => void {
 const win=doc.defaultView;
 if(!win)return ()=>{};
 const style=doc.createElement('style');style.dataset.pmListLayout='1';doc.head.appendChild(style);
 let queued=0;
 const color=(node:Element|null):string=>{
  while(node){const value=win.getComputedStyle(node).backgroundColor;if(value!=='transparent'&&value!=='rgba(0, 0, 0, 0)')return value;node=node.parentElement;}
  return '#fff';
 };
 const apply=()=>{
  queued=0;const rules:string[]=[];
  for(const table of doc.querySelectorAll<HTMLTableElement>('table[data-pm-component="list"],[data-pm-component="list"] table')){
   if(!table.id||table.closest('[data-pm-platform="mobile"]')||!table.offsetWidth)continue;
   const header=table.tHead?.rows;
   if(!header||header.length!==1||Array.from(table.rows).some(row=>Array.from(row.cells).some(cell=>cell.colSpan!==1||cell.rowSpan!==1)))continue;
   let host=table.parentElement;
   while(host&&host!==doc.body&&!/(auto|scroll)/.test(win.getComputedStyle(host).overflowX))host=host.parentElement;
   if(!host||host===doc.body)continue;
   const overflowing=host.clientWidth<table.offsetWidth-1;
   const cells=Array.from(header[0].cells),last=cells.length-1;
   if(last<2||Array.from(table.rows).some(row=>row.cells.length!==cells.length))continue;
   const selected:Array<[number,'left'|'right']>=[];
   if(cells[0].classList.contains('col-index')||cells[0].textContent?.trim()==='序号')selected.push([0,'left']);
   if(cells[last].classList.contains('col-ops')||cells[last].textContent?.trim()==='操作')selected.push([last,'right']);
   const selector='#'+CSS.escape(table.id)+'#'+CSS.escape(table.id);
   for(const [index,side] of selected){
    // Do not override a complete authored fixed column.
    if(Array.from(table.rows).every(row=>['sticky','fixed'].includes(win.getComputedStyle(row.cells[index]).position)))continue;
    let width=cells[index].getBoundingClientRect().width;
    if(side==='right')for(const row of Array.from(table.rows).slice(1)){
     const cell=row.cells[index];if(!cell)continue;
     const actions=Array.from(cell.querySelectorAll<HTMLElement>('button,a')).filter(el=>el.offsetWidth>0);
     if(!actions.length)continue;
     const cellStyle=win.getComputedStyle(cell),parentStyle=win.getComputedStyle(actions[0].parentElement!);
     const gap=parseFloat(parentStyle.columnGap)||4;
     const needed=actions.reduce((sum,el)=>sum+Math.max(el.scrollWidth,el.getBoundingClientRect().width),0)+gap*Math.max(0,actions.length-1)+(parseFloat(cellStyle.paddingLeft)||0)+(parseFloat(cellStyle.paddingRight)||0)+8;
     width=Math.max(width,Math.ceil(needed));
    }
    // Keep authored widths when they already fit all actions.
    if(width>cells[index].getBoundingClientRect().width+1)rules.push(`${selector}>thead>tr>th:nth-child(${index+1}){width:${width}px}`);
    if(!overflowing)continue;
    for(const [rowIndex,row] of Array.from(table.rows).entries()){
     const cell=row.cells[index];if(!cell||['sticky','fixed'].includes(win.getComputedStyle(cell).position))continue;
     const section=row.parentElement!,sectionIndex=Array.from(section.children).indexOf(row)+1;
     rules.push(`${selector}>${section.tagName.toLowerCase()}>tr:nth-child(${sectionIndex})>:nth-child(${index+1}){position:sticky;${side}:0;z-index:${rowIndex===0?3:2};background-color:${color(cell)}}`);
    }
   }
  }
  const css=rules.join('\n');if(style.textContent!==css)style.textContent=css;
 };
 // Layout owned by this adapter must not be mistaken for authored sticky CSS
 // on a subsequent refresh; disable it while measuring the original cascade.
 const refresh=()=>{style.disabled=true;try{apply();}finally{style.disabled=false;}};
 const schedule=()=>{if(!queued)queued=win.requestAnimationFrame(refresh);};
 const observer=new MutationObserver(records=>{if(records.some(r=>r.target!==style&&!style.contains(r.target)))schedule();});
 observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden']});
 win.addEventListener('resize',schedule);refresh();
 return ()=>{observer.disconnect();win.removeEventListener('resize',schedule);win.cancelAnimationFrame(queued);style.remove();};
}

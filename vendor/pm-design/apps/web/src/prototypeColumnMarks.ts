/** Table-header marks follow the rendered column, including dynamically replaced rows. */
export const COLUMN_MARK_RUNTIME = `(function(){
 if(window.__pmColumnMarksInstalled)return;
 window.__pmColumnMarksInstalled=true;
 var style=document.createElement('style');style.id='pm-column-mark-style';
 style.textContent='th[data-pm-column-mark]{outline:2px solid #e11d48!important;outline-offset:-2px!important}td[data-pm-column-mark]{box-shadow:inset 2px 0 #e11d48,inset -2px 0 #e11d48!important}td[data-pm-column-end]{border-bottom:2px solid #e11d48!important}';
 style.dataset.pmColumnMarkStyle='1';
 function apply(){
  var desired=new Map(),ends=new Set();
  document.querySelectorAll('th[data-pm-mark="1"]').forEach(function(header){
   var table=header.closest('table'),row=header.parentElement;if(!table||!row)return;
   var start=0;for(var cell of row.cells){if(cell===header)break;start+=cell.colSpan||1;}
   var end=start+(header.colSpan||1),owner=header.getAttribute('data-pm-mark-id')||'column';
   desired.set(header,owner);var markedRows=[];
   Array.from(table.rows).forEach(function(tr){
    if(tr===row||tr.closest('thead'))return;
    var offset=0,marked=[];
    Array.from(tr.cells).forEach(function(td){var next=offset+(td.colSpan||1);
     if(offset<end&&next>start){desired.set(td,owner);marked.push(td);}offset=next;});
    if(marked.length)markedRows.push(marked);
   });
   if(markedRows.length)markedRows[markedRows.length-1].forEach(function(td){ends.add(td);});
  });
  if(desired.size){if(!style.isConnected)document.head.appendChild(style);}else if(style.isConnected)style.remove();
  document.querySelectorAll('[data-pm-column-mark]').forEach(function(el){if(!desired.has(el))el.removeAttribute('data-pm-column-mark');});
  document.querySelectorAll('[data-pm-column-end]').forEach(function(el){if(!ends.has(el))el.removeAttribute('data-pm-column-end');});
  desired.forEach(function(owner,el){if(el.getAttribute('data-pm-column-mark')!==owner)el.setAttribute('data-pm-column-mark',owner);});
  ends.forEach(function(el){if(!el.hasAttribute('data-pm-column-end'))el.setAttribute('data-pm-column-end','1');});
 }
 var scheduled=false;
 var observer=new MutationObserver(function(){if(scheduled)return;scheduled=true;requestAnimationFrame(function(){scheduled=false;apply();});});
 observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-pm-mark','data-pm-mark-id','colspan','rowspan']});
 window.__pmApplyColumnMarks=apply;apply();
})();`;

export function ensureColumnMarkRuntime(doc: Document): void {
 if(doc.getElementById('pm-column-mark-runtime'))return;
 const script=doc.createElement('script');script.id='pm-column-mark-runtime';script.textContent=COLUMN_MARK_RUNTIME;doc.body.appendChild(script);
}

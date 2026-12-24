import {parse} from 'parse5';
/** Repair only an explicit class-switched display contract contradicted by inline display. */
export function repairClassSwitchedScreenDisplay(html:string):string {
 if(!/\.screen\s*\{[^}]*display\s*:\s*none/i.test(html)||!/\.screen\.active\s*\{[^}]*display\s*:\s*(?:flex|grid|block)/i.test(html)||!/classList\.(?:remove|toggle)\(\s*['"]active['"]/.test(html))return html;
 const root:any=parse(html,{sourceCodeLocationInfo:true}),edits:{start:number;end:number;text:string}[]=[];
 const walk=(n:any)=>{
  const attr=(key:string)=>n.attrs?.find((a:any)=>a.name===key)?.value||'';
  if(attr('class').split(/\s+/).includes('screen')){
   const style=attr('style'),location=n.sourceCodeLocation?.attrs?.style;
   if(location&&/(?:^|;)\s*display\s*:\s*(?:flex|grid|block)(?:\s*!important)?\s*(?:;|$)/i.test(style)){
    const next=style.replace(/(^|;)\s*display\s*:\s*(?:flex|grid|block)(?:\s*!important)?\s*(?=;|$)/gi,'$1');
    edits.push({start:location.startOffset,end:location.endOffset,text:'style="'+next.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"'});
   }
  }
  for(const c of n.childNodes||[])walk(c);
 };walk(root);
 for(const e of edits.sort((a,b)=>b.start-a.start))html=html.slice(0,e.start)+e.text+html.slice(e.end);
 return html;
}

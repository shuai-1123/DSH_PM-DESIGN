import { parsePrototypeReadOnly as parse } from "./prototypeReadCache.js";

/** Normalize literal inline toggles only for known overlay surfaces; preserve all other bytes. */
export function repairInlineSurfaceVisibility(html:string):string {
  const doc:any=parse(html,{sourceCodeLocationInfo:true});
  const ids=new Set<string>();const elements:any[]=[];
  function walk(node:any){
    if(node.tagName){elements.push(node);const attrs=Object.fromEntries((node.attrs||[]).map((a:any)=>[a.name,a.value]));
      if(attrs.id && (/(?:^|\s)(?:modal|drawer|modal-overlay|drawer-overlay)(?:\s|$)/.test(attrs.class||'')||attrs.role==='dialog'))ids.add(attrs.id);
    }
    for(const child of node.childNodes||[])walk(child);
  }walk(doc);
  const edits:{start:number;end:number;text:string}[]=[];
  for(const el of elements){
    const handler=el.attrs?.find((a:any)=>a.name==='onclick')?.value;
    const loc=el.sourceCodeLocation?.attrs?.onclick;if(!handler||!loc)continue;
    const aliases=new Set<string>();
    for(const m of handler.matchAll(/\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*document\.getElementById\(\s*(['"])([^'"]+)\2\s*\)/g))if(ids.has(m[3]))aliases.add(m[1]);
    const next=handler.replace(/(document\.getElementById\(\s*(['"])([^'"]+)\2\s*\)|\b[A-Za-z_$][\w$]*)\.style\.display\s*=\s*(['"])(none|block|flex|grid|inline-block|inline-flex)\4\s*;?/g,(whole:string,node:string,_q:string,id:string,_q2:string,display:string)=>{
      if(id?!ids.has(id):!aliases.has(node))return whole;
      // Keep repeated sanitation byte-stable.
      const toggle=`${node}.classList.${display==='none'?'remove':'add'}('show')`; 
      if(handler.includes(toggle))return whole;
      return `(${toggle},${whole.trimEnd().replace(/;$/, '')})${whole.trimEnd().endsWith(';')?';':''}`;
    });
    if(next!==handler)edits.push({start:loc.startOffset,end:loc.endOffset,text:`onclick="${next.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"`});
  }
  let out=html;for(const edit of edits.sort((a,b)=>b.start-a.start))out=out.slice(0,edit.start)+edit.text+out.slice(edit.end);
  return out;
}

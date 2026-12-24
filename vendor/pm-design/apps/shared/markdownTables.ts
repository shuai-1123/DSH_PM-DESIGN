/** Recover only complete GFM tables accidentally prefixed as separate list items.
 * This is presentation compatibility: it does not save or rewrite documents. */
export function repairListWrappedTables(markdown:string):string{
 const lines=markdown.split(/\r?\n/),out:string[]=[];let fence='',fenceSize=0,changed=false;
 const unwrap=(line:string)=>line.match(/^[-*+][ \t]+(\|.*\|)[ \t]*$/)?.[1];
 const cells=(row:string)=>row.slice(1,-1).split(/(?<!\\)\|/).map(cell=>cell.trim());
 for(let i=0;i<lines.length;i++){
  const line=lines[i],marker=line.match(/^ {0,3}(`{3,}|~{3,})/);
  if(fence){out.push(line);if(marker&&marker[1][0]===fence&&marker[1].length>=fenceSize&&line.slice(marker[0].length).trim()==='')fence='';continue;}
  if(marker){fence=marker[1][0];fenceSize=marker[1].length;out.push(line);continue;}
  const header=unwrap(line),separator=i+1<lines.length?unwrap(lines[i+1]):undefined;
  if(header&&separator){
   const columns=cells(header).length,dividers=cells(separator);
   if(columns>=2&&dividers.length===columns&&dividers.every(cell=>/^:?-{3,}:?$/.test(cell))){
    const rows=[header,separator];let end=i+2;
    while(end<lines.length){const row=unwrap(lines[end]);if(!row||cells(row).length!==columns)break;rows.push(row);end++;}
    changed=true;if(out.length&&out[out.length-1].trim())out.push('');out.push(...rows);i=end-1;continue;
   }
  }
  out.push(line);
 }
 return changed?out.join('\n'):markdown;
}

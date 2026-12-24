import {mindmapNodeWidth,type MindmapNode,type MindmapTable} from './model';

export const MIN_TABLE_COLUMN_WIDTH=104;
export const MAX_TABLE_COLUMN_WIDTH=320;
/** Keep editor, Markdown previews and readonly embeds on the same content-based layout. */
export function mindmapTableColumnWidths(table:MindmapTable):number[]{
 return table.rows[0].map((_,column)=>Math.min(MAX_TABLE_COLUMN_WIDTH,Math.max(MIN_TABLE_COLUMN_WIDTH,...table.rows.map(row=>{
  const longest=(row[column]||'').split('\n').reduce((max,line)=>Math.max(max,Array.from(line).reduce((sum,char)=>sum+(/\p{Mark}|[\u200d\ufe0f]/u.test(char)?0:char==='\t'?28:char.codePointAt(0)!>0x2e7f?13:/[ilI.,:;'!| ]/.test(char)?4:/[MW@#]/.test(char)?10:8),0)),0);
  return longest+24;
 }))));
}
export function mindmapTableNodeWidth(node:MindmapNode):number|undefined{
 const explicit=mindmapNodeWidth(node.w);if(explicit!==undefined)return explicit;
 if(!node.tables?.length)return undefined;
 return Math.min(1040,Math.max(390,...node.tables.map(table=>mindmapTableColumnWidths(table).reduce((sum,width)=>sum+width,0)+44)));
}

/** Label width follows its longest line and leaves room for inline editing. */
export function mindmapNodeContentWidth(node:MindmapNode,isRoot=false):number{
 const explicit=mindmapNodeWidth(node.w);if(explicit!==undefined)return explicit;
 const size=isRoot?16:13;
 const textWidth=node.label.split('\n').reduce((max,line)=>Math.max(max,Array.from(line).reduce((sum,char)=>sum+(/\p{Mark}|[\u200d\ufe0f]/u.test(char)?0:char==='\t'?size*2.2:char.codePointAt(0)!>0x2e7f?size:/[ilI.,:;'!| ]/.test(char)?size*.32:/[MW@#]/.test(char)?size*.8:size*.62),0)),0);
 const labelWidth=Math.min(1000,Math.max(96,Math.ceil(textWidth)+(isRoot?52:36)));
 return Math.max(labelWidth,mindmapTableNodeWidth(node)||0);
}

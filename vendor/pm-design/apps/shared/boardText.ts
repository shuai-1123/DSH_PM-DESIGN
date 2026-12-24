import type {BoardText,BoardBoldRange} from './board';
export function boardTextRuns(item:BoardText):Array<{text:string;bold:boolean;start:number;end:number}>{
 const ranges=item.bold?[{start:0,end:item.text.length}]:item.boldRanges||[];
 const points=[...new Set([0,item.text.length,...ranges.flatMap(r=>[r.start,r.end])])].sort((a,b)=>a-b);
 return points.slice(0,-1).map((start,index)=>{const end=points[index+1];return {text:item.text.slice(start,end),bold:ranges.some(r=>r.start<=start&&r.end>=end),start,end};});
}
export function toggleBoardTextBold(item:BoardText,start:number,end:number):Pick<BoardText,'bold'|'boldRanges'>{
 start=Math.max(0,Math.min(item.text.length,start));end=Math.max(start,Math.min(item.text.length,end));
 if(start===end)return {bold:item.bold,boldRanges:item.boldRanges};
 const mask=new Uint8Array(item.text.length);for(const run of boardTextRuns(item))if(run.bold)mask.fill(1,run.start,run.end);
 const bold=!mask.subarray(start,end).every(value=>value===1);mask.fill(bold?1:0,start,end);
 const ranges:BoardBoldRange[]=[];for(let i=0;i<mask.length;){if(!mask[i]){i++;continue;}const from=i;while(i<mask.length&&mask[i])i++;ranges.push({start:from,end:i});}
 return {bold:false,boldRanges:ranges};
}

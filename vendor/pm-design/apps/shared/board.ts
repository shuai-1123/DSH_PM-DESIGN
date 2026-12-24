export type BoardBoldRange = {start:number;end:number};
export type BoardText = {id:string;type:'text';x:number;y:number;width:number;height:number;text:string;fontSize:number;bold:boolean;boldRanges?:BoardBoldRange[]};
export type BoardTable = {id:string;type:'table';x:number;y:number;width:number;height:number;cells:string[][]};
export type BoardDivider = {id:string;type:'divider';x:number;y:number;width:number;height:number};
export type BoardImage = {id:string;type:'image';x:number;y:number;width:number;height:number;src:string;alt:string};
export type BoardItem = BoardText | BoardTable | BoardDivider | BoardImage;
export type BoardDoc = {v:1;items:BoardItem[];zoom:number};
export const emptyBoard = ():BoardDoc=>({v:1,items:[],zoom:1});
export function parseBoard(source:string):BoardDoc {
 const d=JSON.parse(source);
 if(d?.v!==1||!Array.isArray(d.items)||d.items.length>200)throw new Error('画板内容无效');
 const ids=new Set<string>();
 for(const n of d.items){
  if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id))throw new Error('画板元素 ID 无效');ids.add(n.id);
  if(![n.x,n.y,n.width,n.height].every(Number.isFinite)||n.x<0||n.y<0||n.x>10000||n.y>10000||n.width<80||n.width>4000||n.height<40||n.height>4000)throw new Error('画板元素尺寸或位置无效');
  if(n.type==='text'){
   if(typeof n.text!=='string'||n.text.length>20000||!Number.isFinite(n.fontSize)||n.fontSize<12||n.fontSize>72||typeof n.bold!=='boolean')throw new Error('画板文字无效');
   if(n.boldRanges!==undefined&&(!Array.isArray(n.boldRanges)||n.boldRanges.length>10000||n.boldRanges.some((range:any)=>!range||!Number.isInteger(range.start)||!Number.isInteger(range.end)||range.start<0||range.end<=range.start||range.end>n.text.length)))throw new Error('画板文字格式无效');
  }else if(n.type==='table'){
   if(!Array.isArray(n.cells)||n.cells.length<1||n.cells.length>50||!Array.isArray(n.cells[0])||n.cells[0].length<1||n.cells[0].length>20||n.cells.some((row:unknown)=>!Array.isArray(row)||row.length!==n.cells[0].length||row.some((c:unknown)=>typeof c!=='string'||c.length>2000)))throw new Error('画板表格无效');
  }else if(n.type==='image'){
   if(typeof n.src!=='string'||n.src.length>8*1024*1024+100||!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(n.src)||typeof n.alt!=='string'||n.alt.length>500)throw new Error('画板图片无效');
  }else if(n.type!=='divider')throw new Error('不支持的画板元素');
 }
 const zoom=d.zoom??1;if(!Number.isFinite(zoom)||zoom<.25||zoom>2)throw new Error('画板缩放比例无效');
 return {...d,zoom};
}

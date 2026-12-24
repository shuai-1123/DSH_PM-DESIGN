import {emptyBoard,parseBoard} from './board.js';
import {normalizeFlowViewport} from "./flowViewport.js";
export type DrawingKind = 'mindmap' | 'flowchart' | 'board';
export type Drawing = {id:string;name:string;kind:DrawingKind;source:string;revision:number;createdAt:string;updatedAt:string};
export const drawingLabels:Record<DrawingKind,string>={mindmap:'思维导图',flowchart:'流程图',board:'画板'};
export function drawingName(value:unknown):string {
 if(typeof value!=='string'||!value.trim()||value.trim().length>100)throw new Error('请填写 1–100 字的图稿名称');
 return value.trim();
}
export function drawingKind(value:unknown):DrawingKind {
 if(value!=='mindmap'&&value!=='flowchart'&&value!=='board')throw new Error('请选择思维导图、流程图或画板');return value;
}
export function initialDrawing(kind:DrawingKind,name:string):string {
 if(kind==='board')return JSON.stringify(emptyBoard());
 return JSON.stringify(kind==='mindmap'?{v:1,rootId:'',theme:'colorful',nodes:[]}:{v:1,nodes:[],edges:[]});
}
export function validateDrawingSource(kind:DrawingKind,source:unknown):string {
 if(typeof source!=='string'||source.length>1_000_000)throw new Error('图稿内容无效或过大');
 if(kind==='board')return JSON.stringify(parseBoard(source));
 let doc:any;try{doc=JSON.parse(source);}catch{throw new Error('图稿格式无效');}
 if(doc?.v!==1||!Array.isArray(doc.nodes)||doc.nodes.length>2000)throw new Error('图稿节点无效');
 const ids=new Set<string>();for(const n of doc.nodes){if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id))throw new Error('图稿节点 ID 无效');ids.add(n.id);}
 if(kind==='mindmap'){
  if(!doc.nodes.length){if(doc.rootId!=='')throw new Error('空白导图格式无效');return JSON.stringify(doc);}
  const nodes=new Map<string,any>(doc.nodes.map((n:any)=>[n.id,n]));if(!ids.has(doc.rootId)||nodes.get(doc.rootId)?.parentId)throw new Error('思维导图缺少中心主题');
  for(const n of doc.nodes){if(typeof n.label!=='string'||n.label.length>10000)throw new Error('主题文字无效');const seen=new Set<string>();let curr:any=n;
   while(curr.id!==doc.rootId){if(seen.has(curr.id)||!nodes.has(curr.parentId))throw new Error('思维导图层级无效');seen.add(curr.id);curr=nodes.get(curr.parentId);}
  }
 }else{
  if(doc.viewport!==undefined&&!normalizeFlowViewport(doc.viewport))throw new Error("流程图视图位置或缩放比例无效");
  for(const n of doc.nodes)if(!['start','process','decision','end','text','brace'].includes(n.t)||typeof n.l!=='string'||![n.x,n.y].every(Number.isFinite))throw new Error('流程图节点无效');
  if(!Array.isArray(doc.edges)||doc.edges.length>6000||doc.edges.some((e:any)=>!e||typeof e.id!=='string'||!ids.has(e.s)||!ids.has(e.t)))throw new Error('流程图连线无效');
  if(doc.lanes!==undefined&&(!Array.isArray(doc.lanes)||doc.lanes.some((l:any)=>!l||typeof l.id!=='string'||typeof l.l!=='string'||(![l.y,l.h].every(Number.isFinite)||(l.cross!==undefined&&!Number.isFinite(l.cross))))))throw new Error('泳道格式无效');
 }
 return JSON.stringify(doc);
}

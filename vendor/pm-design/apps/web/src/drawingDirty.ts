import type {DrawingKind} from '../../shared/drawings';
import {parseBoard} from '../../shared/board';
import {parseMindmapDoc,serializeMindmapDoc} from './mindmap/model';
import {parseFlowDoc,serializeFlowDoc} from './flowchart/model';
function ordered(value:unknown):unknown{
 if(Array.isArray(value))return value.map(ordered);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>[key,ordered(v)]));
 return value;
}
function signature(kind:DrawingKind,source:string):string{
 const doc=JSON.parse(source);
 if(kind==='board')delete doc.zoom;
 if(kind==='flowchart')delete doc.viewport;
 if(kind==='mindmap'&&Array.isArray(doc.nodes))for(const node of doc.nodes)delete node.collapsed;
 return JSON.stringify(ordered(doc));
}
export function drawingComparisonBase(kind:DrawingKind,source:string){
 let raw:string|undefined,normalized:string|undefined;
 try{raw=signature(kind,source);}catch{/* Invalid legacy content stays protected. */}
 try{const parsed=kind==='board'?JSON.stringify(parseBoard(source)):kind==='mindmap'?serializeMindmapDoc(parseMindmapDoc(source)):serializeFlowDoc(parseFlowDoc(source));normalized=signature(kind,parsed);}catch{/* Never rewrite the stored source to establish a baseline. */}
 return {kind,source,raw,normalized};
}
export function drawingHasChanges(base:ReturnType<typeof drawingComparisonBase>,draft:string):boolean{
 if(draft===base.source)return false;
 try{const current=signature(base.kind,draft);return current!==base.raw&&current!==base.normalized;}catch{return true;}
}

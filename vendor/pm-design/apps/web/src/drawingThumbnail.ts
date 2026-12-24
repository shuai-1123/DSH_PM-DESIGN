/** A corrupt or newer drawing must never prevent the rest of the list rendering. */
export function drawingThumbnailSource(kind:string,source:string):any|null {
 try {
  const doc=JSON.parse(source);
  if(!doc||typeof doc!=='object'||Array.isArray(doc))return null;
  if(kind==='board')return Array.isArray(doc.items)?{...doc,items:doc.items.filter(isRecord)}:null;
  if(kind!=='mindmap'&&kind!=='flowchart')return null;
  if(!Array.isArray(doc.nodes))return null;
  return {...doc,nodes:doc.nodes.filter(isRecord),edges:Array.isArray(doc.edges)?doc.edges.filter(isRecord):[],lanes:Array.isArray(doc.lanes)?doc.lanes.filter(isRecord):[]};
 }catch{return null;}
}
function isRecord(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}

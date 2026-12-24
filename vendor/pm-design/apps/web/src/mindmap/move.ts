import type {MindmapDoc} from './model';
export type MindmapMovePlacement='child'|'parent'|'before'|'after';

export function mindmapMoveError(doc:MindmapDoc,id:string,targetId:string,placement:MindmapMovePlacement):string|null{
 const nodes=new Map(doc.nodes.map(node=>[node.id,node]));
 if(!nodes.has(id)||!nodes.has(targetId))return '找不到移动的节点';
 if(id===doc.rootId)return '中心主题不能移动';
 if(id===targetId)return '不能移动到自身';
 if(targetId===doc.rootId&&placement!=='child')return '中心主题只能接收子节点';
 const seen=new Set<string>();let cursor:string|undefined=targetId;
 while(cursor){if(cursor===id)return '不能移入自己的后代节点';if(seen.has(cursor))return '导图层级无效';seen.add(cursor);cursor=nodes.get(cursor)?.parentId;}
 return null;
}
/** Only the moved node's parent (and the target's for parent insertion) changes.
 * Descendants, tables, widths and stable IDs travel with the existing branch. */
export function moveMindmapNode(doc:MindmapDoc,id:string,targetId:string,placement:MindmapMovePlacement):MindmapDoc{
 if(mindmapMoveError(doc,id,targetId,placement))return doc;
 const source=doc.nodes.find(node=>node.id===id)!,target=doc.nodes.find(node=>node.id===targetId)!;
 if(placement==='child'&&source.parentId===targetId&&doc.nodes.filter(node=>node.parentId===targetId).at(-1)?.id===id)return doc;
 const moved={...source,parentId:placement==='child'?targetId:target.parentId};
 const nodes=doc.nodes.filter(node=>node.id!==id).map(node=>placement==='parent'&&node.id===targetId?{...node,parentId:id}:node);
 const targetIndex=nodes.findIndex(node=>node.id===targetId);
 const at=placement==='child'?nodes.length:targetIndex+(placement==='after'?1:0);
 nodes.splice(at,0,moved);return {...doc,nodes};
}
export function mindmapDropPlacement(top:number,height:number,y:number):MindmapMovePlacement{
 const edge=Math.min(14,height/4);
 return y<top+edge?'before':y>top+height-edge?'after':'child';
}

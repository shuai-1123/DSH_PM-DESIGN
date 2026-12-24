export const FLOW_READABLE_ZOOM=1;
export type ReadableFlowNode={id:string;kind:string;x:number;y:number;w:number;h:number;parentId?:string};
/** Fit short graphs; for long graphs show the beginning at readable size, never rewrite layout. */
export function readableFlowViewport(nodes:ReadonlyArray<ReadableFlowNode>,width:number,height:number){
 if(width<=0||height<=0||!nodes.length)return undefined;
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const position=(node:ReadableFlowNode)=>{let x=node.x,y=node.y,parent=node.parentId;const seen=new Set([node.id]);while(parent&&!seen.has(parent)){seen.add(parent);const value=byId.get(parent);if(!value)break;x+=value.x;y+=value.y;parent=value.parentId;}return {...node,x,y};};
 const all=nodes.filter(n=>n.kind!=='lane').map(position);
 const business=all.filter(n=>n.kind!=='text'&&n.kind!=='brace');
 const items=business.length?business:all;if(!items.length)return undefined;
 const left=Math.min(...items.map(n=>n.x)),top=Math.min(...items.map(n=>n.y)),right=Math.max(...items.map(n=>n.x+n.w)),bottom=Math.max(...items.map(n=>n.y+n.h));
 const padding=40,usableW=Math.max(1,width-2*padding),usableH=Math.max(1,height-2*padding);
 const fit=Math.min(1.25,usableW/Math.max(1,right-left),usableH/Math.max(1,bottom-top));
 if(fit>=FLOW_READABLE_ZOOM)return {x:width/2-(left+right)/2*fit,y:height/2-(top+bottom)/2*fit,zoom:fit};
 const entry=items.filter(n=>n.kind==='start').sort((a,b)=>a.y-b.y||a.x-b.x)[0]||[...items].sort((a,b)=>a.y-b.y||a.x-b.x)[0];
 const centerX=right-left<=usableW?(left+right)/2:entry.x+entry.w/2;
 return {x:width/2-centerX,y:padding-Math.min(top,entry.y),zoom:FLOW_READABLE_ZOOM};
}

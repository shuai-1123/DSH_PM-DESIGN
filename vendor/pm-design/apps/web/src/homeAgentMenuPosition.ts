export function homeAgentMenuPosition(anchor:{left:number;right:number;top:number;bottom:number},viewport:{width:number;height:number}){
 const edge=12,gap=8;
 const width=Math.min(340,Math.max(0,viewport.width-edge*2));
 const below=Math.max(0,viewport.height-edge-anchor.bottom-gap);
 const above=Math.max(0,anchor.top-edge-gap);
 const downward=below>=Math.min(360,above);
 const maxHeight=Math.min(420,downward?below:above);
 const left=Math.max(edge,Math.min(anchor.right-width,viewport.width-edge-width));
 return {position:'fixed' as const,left,width,maxHeight,...(downward?{top:Math.max(edge,anchor.bottom+gap)}:{bottom:Math.max(edge,viewport.height-anchor.top+gap)})};
}

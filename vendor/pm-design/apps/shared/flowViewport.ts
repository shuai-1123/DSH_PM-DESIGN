export type FlowViewport = { x:number; y:number; zoom:number };
/** Invalid legacy or imported views fall back to fitting the graph. */
export function normalizeFlowViewport(value:unknown):FlowViewport|undefined {
  if(!value || typeof value!=="object")return undefined;
  const {x,y,zoom}=value as FlowViewport;
  if(![x,y,zoom].every(n=>typeof n==="number"&&Number.isFinite(n)) || zoom<0.05 || zoom>3)return undefined;
  return {x,y,zoom};
}

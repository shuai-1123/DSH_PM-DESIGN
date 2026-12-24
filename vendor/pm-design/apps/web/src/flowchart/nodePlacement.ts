import { approxNodeSize, assignNodeToLaneAt, getLaneOrient, lanePosition, newNodeId, typeLabel, type FlowDoc, type FlowNodeType } from "./model";

export const FLOW_NODE_DRAG_TYPE = "application/x-pm-flow-node";
export function isFlowNodeType(value: string): value is FlowNodeType {
  return ["start", "process", "decision", "end", "text", "brace"].includes(value);
}

/** Cursor denotes the new node's center, in flow coordinates, never screen pixels. */
export function placeFlowNode(doc: FlowDoc, type: FlowNodeType, center: {x:number;y:number}, id = newNodeId("n")): FlowDoc {
  const size = approxNodeSize(type, undefined, undefined, typeLabel(type));
  const node = {id, t:type, l:typeLabel(type), x:Math.round((center.x-size.w/2)/16)*16, y:Math.round((center.y-size.h/2)/16)*16};
  return assignNodeToLaneAt({...doc,nodes:[...doc.nodes,node]}, id, node.x, node.y);
}

export function flowNodeAbsolutePosition(doc: FlowDoc, id: string) {
  const node = doc.nodes.find(n=>n.id===id)!;
  const lane = doc.lanes?.find(l=>l.id===node.lane);
  const origin=lanePosition(lane,getLaneOrient(doc));
  return {x:node.x+origin.x,y:node.y+origin.y};
}

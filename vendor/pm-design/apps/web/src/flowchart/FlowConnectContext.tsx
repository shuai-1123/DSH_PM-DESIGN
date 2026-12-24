import { createContext, useContext } from "react";
import type { FlowPoint } from "./orthoPath";

export type FlowLinkRole = "source" | "target" | null;

type FlowConnectCtx = {
  updateLaneBreadth: (id:string, breadth:number, commit:boolean) => void;
  updateLaneLength: (length: number, commit: boolean) => void;
  /** 正在从此节点连出；null = 普通模式 */
  connectFromId: string | null;
  /** 是否可双击改名 / 改线上文字 / 拖线 */
  canEditLabels: boolean;
  /** 正在原地编辑的节点 / 泳道 id */
  editingId: string | null;
  beginEdit: (id: string) => void;
  commitEdit: (id: string, label: string) => void;
  cancelEdit: () => void;
  /** 正在编辑的连线 id */
  editingEdgeId: string | null;
  beginEditEdge: (id: string) => void;
  commitEditEdge: (id: string, label: string) => void;
  cancelEditEdge: () => void;
  /** 更新连线折点；commit=true 时写回文档 */
  updateEdgeWaypoints: (
    edgeId: string,
    waypoints: FlowPoint[],
    commit: boolean,
  ) => void;
  /** 节点缩放结束后持久化位置和尺寸 */
  commitNodeResize: (
    nodeId: string,
    box: { x: number; y: number; width: number; height: number },
  ) => void;
};

const noop = () => undefined;

const FlowConnectContext = createContext<FlowConnectCtx>({
  connectFromId: null,
  canEditLabels: false,
  editingId: null,
  beginEdit: noop,
  commitEdit: noop,
  cancelEdit: noop,
  editingEdgeId: null,
  beginEditEdge: noop,
  commitEditEdge: noop,
  cancelEditEdge: noop,
  updateEdgeWaypoints: noop,
  commitNodeResize: noop,
  updateLaneLength: noop,
  updateLaneBreadth: noop,
});

export function FlowConnectProvider({
  connectFromId,
  canEditLabels = false,
  editingId = null,
  beginEdit = noop,
  commitEdit = noop,
  cancelEdit = noop,
  editingEdgeId = null,
  beginEditEdge = noop,
  commitEditEdge = noop,
  cancelEditEdge = noop,
  updateEdgeWaypoints = noop,
  commitNodeResize = noop,
  updateLaneLength = noop,
  updateLaneBreadth = noop,
  children,
}: {
  connectFromId: string | null;
  canEditLabels?: boolean;
  editingId?: string | null;
  beginEdit?: (id: string) => void;
  commitEdit?: (id: string, label: string) => void;
  cancelEdit?: () => void;
  editingEdgeId?: string | null;
  beginEditEdge?: (id: string) => void;
  commitEditEdge?: (id: string, label: string) => void;
  cancelEditEdge?: () => void;
  updateEdgeWaypoints?: (
    edgeId: string,
    waypoints: FlowPoint[],
    commit: boolean,
  ) => void;
  commitNodeResize?: (
    nodeId: string,
    box: { x: number; y: number; width: number; height: number },
  ) => void;
  updateLaneBreadth?: (id:string, breadth:number, commit:boolean) => void;
  updateLaneLength?: (length: number, commit: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <FlowConnectContext.Provider
      value={{
        connectFromId,
        canEditLabels,
        editingId,
        beginEdit,
        commitEdit,
        cancelEdit,
        editingEdgeId,
        beginEditEdge,
        commitEditEdge,
        cancelEditEdge,
        updateEdgeWaypoints,
        commitNodeResize,
        updateLaneLength,
        updateLaneBreadth,
      }}
    >
      {children}
    </FlowConnectContext.Provider>
  );
}

export function useFlowConnect(): FlowConnectCtx {
  return useContext(FlowConnectContext);
}

export function linkRoleFor(
  nodeId: string,
  connectFromId: string | null,
): FlowLinkRole {
  if (!connectFromId) return null;
  if (nodeId === connectFromId) return "source";
  return "target";
}

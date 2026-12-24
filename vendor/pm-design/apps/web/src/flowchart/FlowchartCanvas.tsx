import {readableFlowViewport,FLOW_READABLE_ZOOM} from './readableViewport';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Background,
  ConnectionLineType,
  ConnectionMode,
  Controls,
  SelectionMode,
  ReactFlow,
  ReactFlowProvider,
  reconnectEdge,
  useEdgesState,
  useNodesState,
  useNodesInitialized,
  useStore,
  useReactFlow,
  type Connection,
  type Edge,
  type FinalConnectionState,
  type Node,
  addEdge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  getLaneLength,
  resizeLaneLength,
  resizeLaneBreadth,
  lanePosition,
  syncLaneWaypoints,
  moveLaneGroup,
  type FlowDoc,
  type FlowLane,
  type FlowNode,
  type FlowNodeType,
  type LaneOrient,
  FLOW_ALIGN_SNAP,
  assignNodeToLaneAt,
  approxNodeSize,
  getLaneOrient,
  hasLanes,
  newNodeId,
  normalizeHandleId,
  resolveFlowEdgeHandles,
  typeLabel,
} from "./model";
import {
  flowchartNodeTypes,
  type FlowRfData,
  type LaneRfData,
} from "./FlowchartNodes";
import { flowchartEdgeTypes } from "./FlowchartEdge";
import { FlowConnectProvider } from "./FlowConnectContext";
import type { FlowPoint } from "./orthoPath";
import { FLOW_NODE_DRAG_TYPE, isFlowNodeType, placeFlowNode, flowNodeAbsolutePosition } from "./nodePlacement";
import {normalizeFlowViewport} from "../../../shared/flowViewport";

type Props = {
  doc: FlowDoc;
  editable?: boolean;
  onDocChange?: (doc: FlowDoc) => void;
  onNodeSelect?: (nodeId: string, label: string) => void;
  /** 点空白 / Esc 取消选中时通知父级清空工具栏选中 */
  onClearSelection?: () => void;
  onLinkingChange?: (linking: boolean) => void;
  className?: string;
  /**
   * 嵌入预览：适中放大并居中；编辑弹窗同样居中铺满
   */
  preview?: boolean;
  /** 编辑器恢复保存的视图，文档内小预览仍自动适配。 */
  rememberViewport?: boolean;
  /** Full editors prioritize readable content; compact Markdown thumbnails may fit the whole graph. */
  readable?: boolean;
  paletteFooter?: ReactNode;
};

const GRID = 16;

/** 文档坐标下节点中心（含泳道偏移） */
function nodeCenterAbs(
  node: FlowNode,
  lanes: FlowLane[],
  orient: LaneOrient,
): { x: number; y: number } {
  const origin=lanePosition(lanes.find(l=>l.id===node.lane),orient);
  const absX=node.x+origin.x,absY=node.y+origin.y;
  const size = approxNodeSize(node.t, node.w, node.h, node.l);
  return { x: absX + size.w / 2, y: absY + size.h / 2 };
}

/**
 * 横/竖连线时把目标节点中心对齐到源节点，保证锚点在一条直线上。
 * 返回更新后的节点坐标（相对泳道）。
 */
function alignNodeForStraightEdge(
  from: FlowNode,
  to: FlowNode,
  sourceHandle: string,
  targetHandle: string,
  lanes: FlowLane[],
  orient: LaneOrient,
): { x: number; y: number } | null {
  const sh = normalizeHandleId(sourceHandle, "source") || "bottom";
  const th = normalizeHandleId(targetHandle, "target") || "top";
  const verticalPair =
    (sh === "bottom" && th === "top") || (sh === "top" && th === "bottom");
  const horizontalPair =
    (sh === "right" && th === "left") || (sh === "left" && th === "right");
  if (!verticalPair && !horizontalPair) return null;

  const fromC = nodeCenterAbs(from, lanes, orient);
  const toC = nodeCenterAbs(to, lanes, orient);
  const toSize = approxNodeSize(to.t, to.w, to.h, to.l);
  const toOrigin=lanePosition(lanes.find(l=>l.id===to.lane),orient);

  if (verticalPair && Math.abs(toC.x - fromC.x) <= FLOW_ALIGN_SNAP) {
    const absX = fromC.x - toSize.w / 2;
    const x = Math.round(absX-toOrigin.x);
    return { x, y: to.y };
  }
  if (horizontalPair && Math.abs(toC.y - fromC.y) <= FLOW_ALIGN_SNAP) {
    const absY = fromC.y - toSize.h / 2;
    const y = Math.round(absY-toOrigin.y);
    return { x: to.x, y };
  }
  return null;
}

/** 与工具栏「添加节点」一致 */
export const FLOW_ADD_TYPES: Array<{ t: FlowNodeType; label: string }> = [
  { t: "start", label: "开始" },
  { t: "process", label: "处理" },
  { t: "decision", label: "判断" },
  { t: "end", label: "结束" },
];

const FLOW_PALETTE_TYPES = [...FLOW_ADD_TYPES, {t:"text" as const,label:"文字"},{t:"brace" as const,label:"大括号"}];

type AnyNode = Node<FlowRfData | LaneRfData>;

function clientPoint(
  event: MouseEvent | TouchEvent,
): { x: number; y: number } | null {
  if ("changedTouches" in event && event.changedTouches[0]) {
    return {
      x: event.changedTouches[0].clientX,
      y: event.changedTouches[0].clientY,
    };
  }
  if ("clientX" in event) {
    return { x: event.clientX, y: event.clientY };
  }
  return null;
}

function laneNodes(
  lanes: FlowLane[],
  orient: LaneOrient,
  length: number,
): Node<LaneRfData>[] {
  return lanes.map((lane) => ({
    id: lane.id,
    type: "lane",
    position: lanePosition(lane,orient),
    data: { label: lane.l, orient, length, breadth:lane.h },
    dragHandle: ".pm-flow-lane-label, .pm-flow-lane-body",
    deletable: false,
    selectable: false,
    connectable: false,
    style:
      orient === "v"
        ? {
            width: lane.h,
            height: length,
            zIndex: 0,
          }
        : {
            width: length,
            height: lane.h,
            zIndex: 0,
          },
  }));
}

function toRfNodes(doc: FlowDoc): AnyNode[] {
  const lanes = doc.lanes || [];
  const orient = getLaneOrient(doc);
  const laneLayer = laneNodes(lanes, orient, getLaneLength(doc));
  const flowLayer: Node<FlowRfData>[] = doc.nodes.map((n) => {
    const size = approxNodeSize(n.t, n.w, n.h, n.l);
    const base: Node<FlowRfData> = {
      id: n.id,
      type: "flow",
      position: { x: n.x, y: n.y },
      data: { label: n.l, nodeType: n.t },
      connectable: n.t !== "brace",
      zIndex: 2,
      style: { width: size.w, height: size.h },
    };
    if (n.lane && lanes.some((l) => l.id === n.lane)) {
      return {
        ...base,
        parentId: n.lane,
      };
    }
    return base;
  });
  return [...laneLayer, ...flowLayer];
}

function toRfEdges(doc: FlowDoc): Edge[] {
  return doc.edges.map((e) => ({
    id: e.id,
    type: "flow",
    source: e.s,
    target: e.t,
    sourceHandle: resolveFlowEdgeHandles(doc, e).sh,
    targetHandle: resolveFlowEdgeHandles(doc, e).th,
    label: e.l || undefined,
    data: e.wp?.length ? { waypoints: e.wp.map((p) => ({ ...p })) } : {},
    style: { stroke: "#64748b", strokeWidth: 2 },
  }));
}

/** 根据相对位置选终点锚点，尽量正对起点 */
function pickTargetHandle(
  sourceHandle: string | null | undefined,
  dx: number,
  dy: number,
): string {
  const sh = normalizeHandleId(sourceHandle, "source");
  if (sh === "right") return "left";
  if (sh === "left") return "right";
  if (sh === "bottom") return "top";
  if (sh === "top") return "bottom";
  if (Math.abs(dx) > Math.abs(dy)) return dx >= 0 ? "left" : "right";
  return dy >= 0 ? "top" : "bottom";
}

function fromRf(nodes: AnyNode[], edges: Edge[], prev: FlowDoc): FlowDoc {
  const laneIdSet = new Set((prev.lanes || []).map((l) => l.id));
  const orient = getLaneOrient(prev);
  const lanes: FlowLane[] = (prev.lanes || []).map((lane) => {
    const rf = nodes.find((n) => n.id === lane.id && n.type === "lane");
    const thick =
      orient === "v"
        ? Number(rf?.style?.width) || lane.h
        : Number(rf?.style?.height) || lane.h;
    const h = Math.max(120, thick);
    const offset = rf
      ? Math.round(orient === "v" ? rf.position.x : rf.position.y)
      : lane.y;
    return {
      ...lane,
      l:
        rf && "label" in (rf.data || {})
          ? String((rf.data as LaneRfData).label || lane.l)
          : lane.l,
      y: offset,
      cross: rf ? Math.round(orient === "v" ? rf.position.y : rf.position.x) : lane.cross || 0,
      h,
    };
  });

  const flowNodes = nodes
    .filter((n) => n.type === "flow")
    .map((n) => {
      const data = n.data as FlowRfData;
      const original = prev.nodes.find(node => node.id === n.id);
      const width = n.width ?? original?.w;
      const height = n.height ?? original?.h;
      const parent =
        n.parentId && laneIdSet.has(n.parentId) ? n.parentId : undefined;
      return {
        id: n.id,
        t: data.nodeType,
        l: data.label,
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
        ...(Number.isFinite(Number(width)) ? { w: Math.round(Number(width)) } : {}),
        ...(Number.isFinite(Number(height)) ? { h: Math.round(Number(height)) } : {}),
        ...(parent ? { lane: parent } : {}),
      };
    });

  return syncLaneWaypoints(prev,{
    v: 1,
    nodes: flowNodes,
    ...(prev.viewport ? {viewport:prev.viewport} : {}),
    edges: edges
      .filter((e) => !laneIdSet.has(e.source) && !laneIdSet.has(e.target))
      .map((e) => {
        const sh = normalizeHandleId(e.sourceHandle, "source");
        const th = normalizeHandleId(e.targetHandle, "target");
        const data = (e.data || {}) as { waypoints?: Array<{ x: number; y: number }> };
        const wp = Array.isArray(data.waypoints)
          ? data.waypoints
              .map((p) => ({
                x: Math.round(Number(p.x)),
                y: Math.round(Number(p.y)),
              }))
              .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
          : [];
        return {
          id: e.id,
          s: e.source,
          t: e.target,
          ...(typeof e.label === "string" && e.label.trim()
            ? { l: e.label.trim() }
            : {}),
          ...(sh ? { sh } : {}),
          ...(th ? { th } : {}),
          ...(wp.length ? { wp } : {}),
        };
      }),
    lanes,
    ...(lanes.length ? { laneOrient: orient, ...(prev.laneLength !== undefined ? {laneLength:getLaneLength(prev)} : {}) } : {}),
  });
}

/** 仅打开画布时适配一次：放大并居中；增删节点后保持当前缩放与位置 */
function FitViewOnce({
  padding,
  maxZoom,
  initiallyEmpty,
  readable=false,
}: {
  initiallyEmpty: boolean;
  readable?:boolean;
  padding: number;
  maxZoom?: number;
}) {
  const { fitView,getNodes,setViewport } = useReactFlow();
  const width=useStore(state=>state.width),height=useStore(state=>state.height);
  const initialized = useNodesInitialized();
  const fitted = useRef(initiallyEmpty);
  useEffect(() => {
    if (!initialized || fitted.current || !width || !height) return;
    const run = () => {
      if(fitted.current)return;
      fitted.current = true;
      if(readable){
        const view=readableFlowViewport(getNodes().map(node=>({id:node.id,kind:node.type==='lane'?'lane':String(node.data.nodeType||node.type),parentId:node.parentId,x:node.position.x,y:node.position.y,w:node.measured?.width||Number(node.style?.width)||112,h:node.measured?.height||Number(node.style?.height)||40})),width,height);
        if(view)void setViewport(view,{duration:0});
        return;
      }
      fitView({
        minZoom: 0.05,
        padding,
        duration: 200,
        includeHiddenNodes: false,
        ...(typeof maxZoom === "number" ? { maxZoom } : {}),
      });
    };
    // 等布局量完再居中，避免偏到一角或缩得过小
    const t1 = window.setTimeout(run, 40);
    const t2 = window.setTimeout(run, 200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // 故意只在挂载时执行
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized, fitView, padding, maxZoom,readable,width,height,getNodes,setViewport]);
  return null;
}

function CanvasInner({
  doc,
  editable = false,
  onDocChange,
  onNodeSelect,
  onClearSelection,
  onLinkingChange,
  className,
  preview = false,
  rememberViewport = false,
  readable=editable,
  paletteFooter,
}: Props) {
  const { getNodes, getEdges, screenToFlowPosition, flowToScreenPosition, getViewport } = useReactFlow();
  const storedViewport=rememberViewport?normalizeFlowViewport(doc.viewport):undefined;
  const savedViewport=storedViewport&&(!readable||storedViewport.zoom>=FLOW_READABLE_ZOOM)?storedViewport:undefined;
  const [nodes, setNodes, onNodesChange] = useNodesState(toRfNodes(doc));
  const [edges, setEdges, onEdgesChange] = useEdgesState(toRfEdges(doc));
  /** 从蓝点拖出箭头的起点 */
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  /** 松手后：弹出与工具栏相同的「添加节点」类型列表 */
  const [pickingTarget, setPickingTarget] = useState(false);
  /** 选类型菜单相对画布壳的位置（落点附近，非整屏遮罩） */
  const [pickMenuPos, setPickMenuPos] = useState<{
    left: number;
    top: number;
  } | null>(null);
  /** 双击原地改名 */
  const [editingId, setEditingId] = useState<string | null>(null);
  /** 双击连线改线上文字 */
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
  const laneDragBase = useRef<FlowDoc | null>(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const connectFromRef = useRef<string | null>(null);
  connectFromRef.current = connectFromId;
  /** 拖线时按住的起点锚点，连接后必须保持不变 */
  const connectFromHandleRef = useRef<string | null>(null);
  const connectedRef = useRef(false);
  const draggingLinkRef = useRef(false);
  /** 松手处的画布坐标，用于放置新建节点 */
  const dropPosRef = useRef<{ x: number; y: number } | null>(null);
  /** 避免本画布写回父级后再被 useEffect 整表重置，打断连线 */
  const skipSyncRef = useRef(false);
  const onLinkingChangeRef = useRef(onLinkingChange);
  onLinkingChangeRef.current = onLinkingChange;
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const paletteTypeRef = useRef<FlowNodeType | null>(null);
  const [dropPreview, setDropPreview] = useState<{type:FlowNodeType;left:number;top:number;width:number;height:number} | null>(null);
  const pickMenuRef = useRef<HTMLDivElement>(null);
  const onClearSelectionRef = useRef(onClearSelection);
  onClearSelectionRef.current = onClearSelection;

  useEffect(() => {
    if (skipSyncRef.current) {
      skipSyncRef.current = false;
      return;
    }
    setNodes(toRfNodes(doc));
    // 合并已有连线状态，避免加节点后旧线折点/锚点丢失导致「样式」突变
    setEdges((current) => {
      const prevById = new Map(current.map((e) => [e.id, e]));
      return toRfEdges(doc).map((e) => {
        const prev = prevById.get(e.id);
        if (!prev) return e;
        const nextData = (e.data || {}) as { waypoints?: FlowPoint[] };
        const prevData = (prev.data || {}) as { waypoints?: FlowPoint[] };
        const wp =
          nextData.waypoints?.length
            ? nextData.waypoints
            : prevData.waypoints?.length
              ? prevData.waypoints
              : undefined;
        return {
          ...e,
          sourceHandle: e.sourceHandle || prev.sourceHandle,
          targetHandle: e.targetHandle || prev.targetHandle,
          label: e.label ?? prev.label,
          data: wp?.length ? { waypoints: wp.map((p) => ({ ...p })) } : {},
        };
      });
    });
  }, [doc, setNodes, setEdges]);

  const clearLinking = useCallback(() => {
    setConnectFromId(null);
    setPickingTarget(false);
    setPickMenuPos(null);
    connectFromRef.current = null;
    connectFromHandleRef.current = null;
    draggingLinkRef.current = false;
    dropPosRef.current = null;
  }, []);

  const clearCanvasSelection = useCallback(() => {
    setEditingId(null);
    setEditingEdgeId(null);
    setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
    setEdges((eds) => eds.map((e) => ({ ...e, selected: false })));
    onClearSelectionRef.current?.();
  }, [setNodes, setEdges]);

  const beginEdit = useCallback(
    (id: string) => {
      if (!editable || pickingTarget) return;
      setEditingEdgeId(null);
      setEditingId(id);
      const lane = docRef.current.lanes?.find((l) => l.id === id);
      const node = docRef.current.nodes.find((n) => n.id === id);
      onNodeSelect?.(id, lane?.l || node?.l || "");
    },
    [editable, onNodeSelect, pickingTarget],
  );

  const cancelEdit = useCallback(() => {
    setEditingId(null);
  }, []);

  const commitEdit = useCallback(
    (id: string, label: string) => {
      if (!onDocChange) {
        setEditingId(null);
        return;
      }
      const next = renameSelectedNode(docRef.current, id, label);
      const lane = next.lanes?.find((l) => l.id === id);
      const node = next.nodes.find((n) => n.id === id);
      skipSyncRef.current = true;
      setNodes(toRfNodes(next));
      onDocChange(next);
      onNodeSelect?.(id, lane?.l || node?.l || label);
      setEditingId(null);
    },
    [onDocChange, onNodeSelect, setNodes],
  );

  const beginEditEdge = useCallback(
    (id: string) => {
      if (!editable || pickingTarget) return;
      setEditingId(null);
      setEditingEdgeId(id);
    },
    [editable, pickingTarget],
  );

  const cancelEditEdge = useCallback(() => {
    setEditingEdgeId(null);
  }, []);

  const commitEditEdge = useCallback(
    (id: string, label: string) => {
      if (!onDocChange) {
        setEditingEdgeId(null);
        return;
      }
      const next = renameEdge(docRef.current, id, label);
      docRef.current = next;
      skipSyncRef.current = true;
      setEdges(toRfEdges(next));
      onDocChange(next);
      setEditingEdgeId(null);
    },
    [onDocChange, setEdges],
  );

  /** 拖折线：先更新画布，松手再写回文档 */
  const updateEdgeWaypoints = useCallback(
    (edgeId: string, waypoints: FlowPoint[], commit: boolean) => {
      setEdges((eds) =>
        eds.map((e) =>
          e.id === edgeId
            ? {
                ...e,
                data: {
                  ...(e.data || {}),
                  waypoints: waypoints.length
                    ? waypoints.map((p) => ({ ...p }))
                    : undefined,
                },
              }
            : e,
        ),
      );
      if (!commit || !onDocChange) return;
      const prev = docRef.current;
      const next: FlowDoc = {
        ...prev,
        edges: prev.edges.map((e) => {
          if (e.id !== edgeId) return e;
          if (!waypoints.length) {
            const { wp: _drop, ...rest } = e;
            return rest;
          }
          return {
            ...e,
            wp: waypoints.map((p) => ({
              x: Math.round(p.x),
              y: Math.round(p.y),
            })),
          };
        }),
      };
      skipSyncRef.current = true;
      docRef.current = next;
      onDocChange(next);
    },
    [onDocChange, setEdges],
  );

  const updateLaneLength = useCallback((length: number, commit: boolean) => {
    if (!editable || !onDocChange) return;
    const next = resizeLaneLength(docRef.current, length);
    const value = getLaneLength(next), orient = getLaneOrient(next);
    setNodes(nodes => nodes.map(node => node.type === "lane" ? {
      ...node, data: {...node.data, length:value},
      style: {...node.style, ...(orient === "h" ? {width:value} : {height:value})},
    } : node));
    if (commit) {
      skipSyncRef.current = true;
      docRef.current = next;
      onDocChange(next);
    }
  }, [editable, onDocChange, setNodes]);

  const updateLaneBreadth = useCallback((id:string,breadth:number,commit:boolean) => {
    if(!editable||!onDocChange)return;
    const next=resizeLaneBreadth(docRef.current,id,breadth);
    setNodes(toRfNodes(next));setEdges(toRfEdges(next));
    if(commit){skipSyncRef.current=true;docRef.current=next;onDocChange(next);}
  },[editable,onDocChange,setNodes,setEdges]);

  const commitNodeResize = useCallback(
    (
      nodeId: string,
      box: { x: number; y: number; width: number; height: number },
    ) => {
      if (!onDocChange) return;
      const next: FlowDoc = {
        ...docRef.current,
        nodes: docRef.current.nodes.map((node) =>
          node.id === nodeId
            ? {
                ...node,
                x: Math.round(box.x),
                y: Math.round(box.y),
                w: Math.round(box.width),
                h: Math.round(box.height),
              }
            : node,
        ),
      };
      skipSyncRef.current = true;
      docRef.current = next;
      onDocChange(next);
    },
    [onDocChange],
  );

  useEffect(() => {
    onLinkingChangeRef.current?.(Boolean(connectFromId));
  }, [connectFromId]);

  const emitDoc = useCallback(
    (nextNodes: AnyNode[], nextEdges: Edge[]) => {
      if (!onDocChange) return;
      skipSyncRef.current = true;
      const next=fromRf(nextNodes,nextEdges,docRef.current);
      docRef.current=next;
      onDocChange(next);
    },
    [onDocChange],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!editable) return;
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;
      const laneIds = new Set((docRef.current.lanes || []).map((l) => l.id));
      if (laneIds.has(connection.source) || laneIds.has(connection.target)) {
        return;
      }
      const sh =
        normalizeHandleId(connection.sourceHandle, "source") ||
        normalizeHandleId(connectFromHandleRef.current, "source") ||
        "bottom";
      const th = normalizeHandleId(connection.targetHandle, "target") || "top";
      connectedRef.current = true;

      // 横/竖连线：目标节点中心对齐，保证一条直线
      const prev = docRef.current;
      const fromNode = prev.nodes.find((n) => n.id === connection.source);
      const toNode = prev.nodes.find((n) => n.id === connection.target);
      let alignedNodes = prev.nodes;
      if (fromNode && toNode) {
        const aligned = alignNodeForStraightEdge(
          fromNode,
          toNode,
          sh,
          th,
          prev.lanes || [],
          getLaneOrient(prev),
        );
        if (aligned) {
          alignedNodes = prev.nodes.map((n) =>
            n.id === toNode.id ? { ...n, x: aligned.x, y: aligned.y } : n,
          );
          const nextDoc: FlowDoc = { ...prev, nodes: alignedNodes };
          docRef.current = nextDoc;
          setNodes(toRfNodes(nextDoc));
        }
      }

      setEdges((eds) => {
        const next = addEdge(
          {
            ...connection,
            type: "flow",
            sourceHandle: sh,
            targetHandle: th,
            id: newNodeId("e"),
            style: { stroke: "#64748b", strokeWidth: 2 },
          },
          eds,
        );
        queueMicrotask(() => {
          const base =
            alignedNodes !== prev.nodes
              ? { ...docRef.current, nodes: alignedNodes }
              : docRef.current;
          emitDoc(toRfNodes(base) as AnyNode[], next);
        });
        return next;
      });
      clearLinking();
    },
    [clearLinking, editable, emitDoc, setEdges, setNodes],
  );

  const isValidConnection = useCallback((c: Connection | Edge) => {
    if (!c.source || !c.target || c.source === c.target) return false;
    const laneIds = new Set((docRef.current.lanes || []).map((l) => l.id));
    if (laneIds.has(c.source) || laneIds.has(c.target)) return false;
    if (docRef.current.nodes.some(n=>n.t==="brace"&&(n.id===c.source||n.id===c.target))) return false;
    return true;
  }, []);

  const connectFromLabel = useMemo(() => {
    if (!connectFromId) return "";
    const hit = doc.nodes.find((n) => n.id === connectFromId);
    return hit?.l || typeLabel(hit?.t || "process");
  }, [connectFromId, doc.nodes]);

  /** 选工具栏同类节点类型：在松手处新建节点并连上（保留起点锚点） */
  const pickAddType = useCallback(
    (type: FlowNodeType) => {
      const from = connectFromRef.current;
      if (!editable || !from || !onDocChange) return;
      const id = newNodeId("n");
      const edgeId = newNodeId("e");
      const label = typeLabel(type);
      const prev = docRef.current;
      const lanes = prev.lanes || [];
      const orient = getLaneOrient(prev);
      const drop = dropPosRef.current || { x: 240, y: 160 };
      let x = Math.round(drop.x);
      let y = Math.round(drop.y);
      let lane: string | undefined;
      if (lanes.length) {
        const placed=assignNodeToLaneAt({...prev,nodes:[...prev.nodes,{id,t:type,l:label,x,y}]},id,x,y).nodes.find(n=>n.id===id)!;
        lane=placed.lane;x=placed.x;y=placed.y;
      }
      const fromNode = prev.nodes.find((n) => n.id === from);
      const fromOrigin=lanePosition(lanes.find(l=>l.id===fromNode?.lane),orient);
      const fromAbsX=(fromNode?.x||0)+fromOrigin.x,fromAbsY=(fromNode?.y||0)+fromOrigin.y;
      const toOrigin=lanePosition(lanes.find(l=>l.id===lane),orient);
      let toAbsX=x+toOrigin.x,toAbsY=y+toOrigin.y;
      // 按节点中心吸附，保证横线/竖线一条直线（不同形状宽度不同）
      if (fromNode) {
        const fromSize = approxNodeSize(fromNode.t, fromNode.w, fromNode.h, fromNode.l);
        const toSize = approxNodeSize(type);
        const fromCx = fromAbsX + fromSize.w / 2;
        const fromCy = fromAbsY + fromSize.h / 2;
        const toCx = toAbsX + toSize.w / 2;
        const toCy = toAbsY + toSize.h / 2;
        const dx = toCx - fromCx;
        const dy = toCy - fromCy;
        if (Math.abs(dy) >= Math.abs(dx) && Math.abs(dx) <= FLOW_ALIGN_SNAP) {
          toAbsX = fromCx - toSize.w / 2;
          x=Math.round(toAbsX-toOrigin.x);
        } else if (
          Math.abs(dx) > Math.abs(dy) &&
          Math.abs(dy) <= FLOW_ALIGN_SNAP
        ) {
          toAbsY = fromCy - toSize.h / 2;
          y=Math.round(toAbsY-toOrigin.y);
        }
      }
      const sh =
        normalizeHandleId(connectFromHandleRef.current, "source") || "bottom";
      const th = pickTargetHandle(sh, toAbsX - fromAbsX, toAbsY - fromAbsY);
      const nextDoc: FlowDoc = {
        ...prev,
        nodes: [
          ...prev.nodes,
          {
            id,
            t: type,
            l: label,
            x,
            y,
            ...(lane ? { lane } : {}),
          },
        ],
        edges: [
          ...prev.edges,
          { id: edgeId, s: from, t: id, sh, th },
        ],
      };
      clearLinking();
      // 避免整表重置把旧线折点冲掉
      skipSyncRef.current = true;
      docRef.current = nextDoc;
      setNodes(toRfNodes(nextDoc));
      setEdges((current) => {
        const prevById = new Map(current.map((e) => [e.id, e]));
        return toRfEdges(nextDoc).map((e) => {
          const old = prevById.get(e.id);
          if (!old || e.id === edgeId) return e;
          const oldData = (old.data || {}) as { waypoints?: FlowPoint[] };
          const nextData = (e.data || {}) as { waypoints?: FlowPoint[] };
          const wp =
            nextData.waypoints?.length
              ? nextData.waypoints
              : oldData.waypoints;
          return {
            ...e,
            sourceHandle: e.sourceHandle || old.sourceHandle,
            targetHandle: e.targetHandle || old.targetHandle,
            label: e.label ?? old.label,
            data: wp?.length ? { waypoints: wp.map((p) => ({ ...p })) } : {},
          };
        });
      });
      onDocChange(nextDoc);
      onNodeSelect?.(id, label);
    },
    [clearLinking, editable, onDocChange, onNodeSelect, setNodes, setEdges],
  );

  /** Esc：取消连线/选类型 → 取消原地编辑 → 取消选中 */
  useEffect(() => {
    if (!editable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Outside editors (for example the drawing title) own their Escape key.
      if (!shellRef.current?.contains(e.target as globalThis.Node)) return;
      if (connectFromId || pickingTarget) {
        e.stopPropagation();
        e.preventDefault();
        clearLinking();
        return;
      }
      if (editingId || editingEdgeId) {
        e.stopPropagation();
        e.preventDefault();
        setEditingId(null);
        setEditingEdgeId(null);
        return;
      }
      const hasSel =
        getNodes().some((n) => n.selected) ||
        getEdges().some((ed) => ed.selected);
      if (hasSel) {
        e.stopPropagation();
        e.preventDefault();
        clearCanvasSelection();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [
    editable,
    connectFromId,
    pickingTarget,
    editingId,
    editingEdgeId,
    clearLinking,
    clearCanvasSelection,
    getNodes,
    getEdges,
  ]);

  /** 选类型时：1–4 快捷键；点菜单外取消 */
  useEffect(() => {
    if (!pickingTarget || !editable) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx >= 0 && FLOW_ADD_TYPES[idx]) {
        e.preventDefault();
        e.stopPropagation();
        pickAddType(FLOW_ADD_TYPES[idx]!.t);
      }
    };
    const onDown = (e: PointerEvent) => {
      const menu = pickMenuRef.current;
      if (menu && !menu.contains(e.target as globalThis.Node)) {
        clearLinking();
      }
    };
    window.addEventListener("keydown", onKey, true);
    const t = window.setTimeout(() => {
      window.addEventListener("pointerdown", onDown, true);
    }, 0);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", onDown, true);
    };
  }, [pickingTarget, editable, clearLinking, pickAddType]);

  /** 方向键微调选中节点（Shift = 4 格） */
  useEffect(() => {
    if (!editable || !onDocChange) return;
    const onKey = (e: KeyboardEvent) => {
      if (editingId || editingEdgeId || pickingTarget || connectFromId) return;
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || el?.isContentEditable) {
        return;
      }
      if (
        e.key !== "ArrowUp" &&
        e.key !== "ArrowDown" &&
        e.key !== "ArrowLeft" &&
        e.key !== "ArrowRight"
      ) {
        return;
      }
      const selected = getNodes().filter(
        (n) => n.selected && n.type === "flow",
      );
      if (!selected.length) return;
      e.preventDefault();
      const step = e.shiftKey ? GRID * 4 : GRID;
      const dx =
        e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy =
        e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      setNodes((nds) =>
        nds.map((n) =>
          n.selected && n.type === "flow"
            ? {
                ...n,
                position: {
                  x: n.position.x + dx,
                  y: n.position.y + dy,
                },
              }
            : n,
        ),
      );
      queueMicrotask(() => {
        emitDoc(getNodes() as AnyNode[], getEdges());
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    editable,
    onDocChange,
    editingId,
    editingEdgeId,
    pickingTarget,
    connectFromId,
    getNodes,
    getEdges,
    setNodes,
    emitDoc,
  ]);

  const previewPaletteDrop = (type:FlowNodeType, clientX:number, clientY:number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const next = placeFlowNode(docRef.current,type,screenToFlowPosition({x:clientX,y:clientY},{snapToGrid:false}),"palette-preview");
    const position = flowToScreenPosition(flowNodeAbsolutePosition(next,"palette-preview"));
    const size = approxNodeSize(type,undefined,undefined,typeLabel(type));
    const zoom = getViewport().zoom;
    setDropPreview({type,left:position.x-rect.left,top:position.y-rect.top,width:size.w*zoom,height:size.h*zoom});
  };
  const addFromPalette = (type:FlowNodeType, clientX:number, clientY:number) => {
    if (!editable || !onDocChange) return;
    clearLinking();
    setEditingId(null);
    setEditingEdgeId(null);
    const current = fromRf(getNodes() as AnyNode[],getEdges(),docRef.current);
    const next = placeFlowNode(current,type,screenToFlowPosition({x:clientX,y:clientY},{snapToGrid:false}));
    const added = next.nodes[next.nodes.length-1]!;
    skipSyncRef.current = true;
    docRef.current = next;
    setNodes(toRfNodes(next).map(n=>({...n,selected:n.id===added.id})));
    setEdges(eds=>eds.map(e=>({...e,selected:false})));
    onDocChange(next);
    onNodeSelect?.(added.id,added.l);
    setDropPreview(null);
  };

  return (
    <FlowConnectProvider
      connectFromId={connectFromId}
      canEditLabels={Boolean(editable && !pickingTarget)}
      editingId={editingId}
      beginEdit={beginEdit}
      commitEdit={commitEdit}
      cancelEdit={cancelEdit}
      editingEdgeId={editingEdgeId}
      beginEditEdge={beginEditEdge}
      commitEditEdge={commitEditEdge}
      cancelEditEdge={cancelEditEdge}
      updateEdgeWaypoints={updateEdgeWaypoints}
      commitNodeResize={commitNodeResize}
      updateLaneLength={updateLaneLength}
      updateLaneBreadth={updateLaneBreadth}
    >
      <div
        ref={shellRef}
        tabIndex={editable ? -1 : undefined}
        onPointerDownCapture={event => {
          // Keep shortcuts local to the canvas the user is working in.
          const target = event.target as HTMLElement;
          if (editable && !target.closest("input, textarea, select, button, a, [contenteditable]")) {
            event.currentTarget.focus({preventScroll: true});
          }
        }}
        onKeyDown={event => {
          if (!editable || !onDocChange || !(event.metaKey || event.ctrlKey) ||
              event.altKey || event.shiftKey || event.key.toLowerCase() !== "d") return;
          const target = event.target as HTMLElement;
          if (editingId || editingEdgeId || pickingTarget || connectFromId ||
              event.nativeEvent.isComposing || target.isContentEditable ||
              target.closest("input, textarea, select, [contenteditable]")) return;
          const selectedIds = new Set(getNodes().filter(n => n.type === "flow" && n.selected).map(n => n.id));
          if (!selectedIds.size) return;
          event.preventDefault();
          event.stopPropagation();
          if (event.repeat) return;
          const current = docRef.current;
          const liveNodes = new Map(getNodes().map(n => [n.id, n]));
          const copies = current.nodes.filter(n => selectedIds.has(n.id)).map(n => {
            const position = liveNodes.get(n.id)?.position || n;
            return {...n, id: newNodeId("n"), x: position.x + GRID * 2, y: position.y + GRID * 2};
          });
          const next = {...current, nodes: [...current.nodes, ...copies]};
          const copiedIds = new Set(copies.map(n => n.id));
          skipSyncRef.current = true;
          docRef.current = next;
          setNodes(toRfNodes(next).map(n => ({...n, selected: copiedIds.has(n.id)})));
          setEdges(edges => edges.map(edge => ({...edge, selected: false})));
          onDocChange(next);
          const last = copies[copies.length - 1];
          if (last) onNodeSelect?.(last.id, last.l);
        }}
        className={`pm-flow-canvas-shell${editable ? " has-palette is-editable" : " is-readonly"}${pickingTarget ? " is-picking" : ""}${connectFromId && !pickingTarget ? " is-connecting" : ""}${className ? ` ${className}` : ""}`}
      >
        {editable ? (
          <aside className="pm-flow-palette" aria-label="流程图图形库">
            <strong>图形库</strong>
            <div className="pm-flow-palette-items">
              {FLOW_PALETTE_TYPES.map(item=>(
                <button type="button" key={item.t} className="pm-flow-palette-item" draggable
                  aria-label={`添加${item.label}节点`} title={item.label}
                  onDragStart={event=>{
                    paletteTypeRef.current=item.t;
                    event.dataTransfer.setData(FLOW_NODE_DRAG_TYPE,item.t);
                    event.dataTransfer.effectAllowed="copy";
                    clearLinking();
                  }}
                  onDragEnd={()=>{paletteTypeRef.current=null;setDropPreview(null);}}
                  onClick={()=>{
                    const rect=canvasRef.current?.getBoundingClientRect();
                    if(rect)addFromPalette(item.t,rect.left+rect.width/2,rect.top+rect.height/2);
                  }}>
                  <svg viewBox="0 0 64 44" aria-hidden="true">
                    {item.t==="brace"?<path d="M43 3C23 3 30 15 23 19L16 22L23 25C30 29 23 41 43 41" fill="none"/>:item.t==="text"?<path d="M15 9H49M32 9V36M24 36H40" fill="none"/>:item.t==="decision"?<path d="M32 3 59 22 32 41 5 22Z"/>:<rect x="6" y="8" width="52" height="28" rx={item.t==="process"?3:14}/>}
                  </svg>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            {paletteFooter ? <div className="pm-flow-palette-footer">{paletteFooter}</div> : null}
          </aside>
        ) : null}
        {editable && pickingTarget && connectFromId && pickMenuPos ? (
          <div
            ref={pickMenuRef}
            className="pm-flow-pick-menu"
            role="dialog"
            aria-label="选择要添加的节点类型"
            style={{
              left: Math.min(
                Math.max(8, pickMenuPos.left),
                Math.max(8, (shellRef.current?.clientWidth || 360) - 200),
              ),
              top: Math.min(
                Math.max(8, pickMenuPos.top),
                Math.max(8, (shellRef.current?.clientHeight || 280) - 220),
              ),
            }}
          >
            <div className="pm-flow-pick-menu-head">
              连接到「{connectFromLabel}」
              <span className="meta">1–4 快捷 · Esc 取消</span>
            </div>
            <ul className="pm-flow-pick-menu-list">
              {FLOW_ADD_TYPES.map((item, i) => (
                <li key={item.t}>
                  <button
                    type="button"
                    className="pm-flow-pick-menu-item"
                    onClick={() => pickAddType(item.t)}
                  >
                    <span className="pm-flow-pick-menu-key">{i + 1}</span>
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div ref={canvasRef} className={`pm-flow-canvas${dropPreview ? " is-palette-over" : ""}`}
          onDragOver={event=>{
            if(!editable||!event.dataTransfer.types.includes(FLOW_NODE_DRAG_TYPE))return;
            event.preventDefault();event.dataTransfer.dropEffect="copy";
            if(paletteTypeRef.current)previewPaletteDrop(paletteTypeRef.current,event.clientX,event.clientY);
          }}
          onDragLeave={event=>{
            if(!event.currentTarget.contains(event.relatedTarget as globalThis.Node|null))setDropPreview(null);
          }}
          onDrop={event=>{
            if(!editable||!event.dataTransfer.types.includes(FLOW_NODE_DRAG_TYPE))return;
            event.preventDefault();event.stopPropagation();
            const type=event.dataTransfer.getData(FLOW_NODE_DRAG_TYPE);
            paletteTypeRef.current=null;setDropPreview(null);
            if(isFlowNodeType(type))addFromPalette(type,event.clientX,event.clientY);
          }}>
          {dropPreview ? <div aria-hidden="true" className={`pm-flow-drop-preview type-${dropPreview.type}`}
            style={{left:dropPreview.left,top:dropPreview.top,width:dropPreview.width,height:dropPreview.height}}>
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              {dropPreview.type==="brace"?<path d="M90 2C35 2 65 35 35 43L8 50L35 57C65 65 35 98 90 98" fill="none"/>:dropPreview.type==="decision"?<path d="M50 2 98 50 50 98 2 50Z"/>:<rect x="1" y="1" width="98" height="98" rx={dropPreview.type==="process"||dropPreview.type==="text"?5:48}/>}
            </svg><span>松开创建</span>
          </div>:null}
          <ReactFlow
            defaultViewport={savedViewport}
            fitView={preview && !readable && !savedViewport}
            fitViewOptions={{minZoom:0.05,maxZoom:1.35,padding:0.12}}
            onMoveEnd={editable && rememberViewport ? (_event,viewport)=>{
              const normalized=normalizeFlowViewport(viewport);
              if(!normalized||!onDocChange)return;
              const old=docRef.current.viewport;
              if(old&&old.x===normalized.x&&old.y===normalized.y&&old.zoom===normalized.zoom)return;
              const next={...docRef.current,viewport:normalized};
              docRef.current=next;
              skipSyncRef.current=true;
              onDocChange(next);
            } : undefined}
            nodes={nodes}
            edges={edges}
            nodeTypes={flowchartNodeTypes}
            edgeTypes={flowchartEdgeTypes}
            onNodesChange={editable ? onNodesChange : undefined}
            onEdgesChange={editable ? onEdgesChange : undefined}
            onConnect={editable ? onConnect : undefined}
            onReconnect={
              editable
                ? (oldEdge, connection) => {
                    setEdges((eds) => {
                      const next = reconnectEdge(oldEdge, connection, eds).map(
                        (e) =>
                          e.id === oldEdge.id
                            ? {
                                ...e,
                                data: {
                                  ...(e.data || {}),
                                  waypoints: undefined,
                                },
                              }
                            : e,
                      );
                      queueMicrotask(() => {
                        emitDoc(getNodes() as AnyNode[], next);
                      });
                      return next;
                    });
                  }
                : undefined
            }
            isValidConnection={editable ? isValidConnection : undefined}
            onEdgeDoubleClick={
              editable
                ? (_e, edge) => {
                    if (pickingTarget) return;
                    beginEditEdge(edge.id);
                  }
                : undefined
            }
            onConnectStart={
              editable
                ? (_event, params) => {
                    if (!params.nodeId) return;
                    connectedRef.current = false;
                    draggingLinkRef.current = true;
                    connectFromRef.current = params.nodeId;
                    connectFromHandleRef.current =
                      normalizeHandleId(params.handleId, "source") ||
                      params.handleId ||
                      null;
                    setPickingTarget(false);
                    setPickMenuPos(null);
                    setConnectFromId(params.nodeId);
                  }
                : undefined
            }
            onConnectEnd={
              editable
                ? (event, state: FinalConnectionState) => {
                    draggingLinkRef.current = false;
                    if (connectedRef.current) {
                      clearLinking();
                      return;
                    }
                    if (state.isValid && state.toNode) {
                      return;
                    }
                    const from = connectFromRef.current;
                    if (!from) return;
                    const pt = clientPoint(event as MouseEvent | TouchEvent);
                    // 松手在节点本体上：直接连上（不必精确点到锚点）
                    if (pt) {
                      const hit = document
                        .elementFromPoint(pt.x, pt.y)
                        ?.closest(".react-flow__node") as HTMLElement | null;
                      const hitId = hit?.getAttribute("data-id") || "";
                      const laneIds = new Set(
                        (docRef.current.lanes || []).map((l) => l.id),
                      );
                      if (
                        hitId &&
                        hitId !== from &&
                        !laneIds.has(hitId) &&
                        docRef.current.nodes.some((n) => n.id === hitId && n.t !== "brace")
                      ) {
                        const fromNode = docRef.current.nodes.find(
                          (n) => n.id === from,
                        );
                        const toNode = docRef.current.nodes.find(
                          (n) => n.id === hitId,
                        );
                        const sh =
                          normalizeHandleId(
                            connectFromHandleRef.current,
                            "source",
                          ) || "bottom";
                        const th = pickTargetHandle(
                          sh,
                          (toNode?.x || 0) - (fromNode?.x || 0),
                          (toNode?.y || 0) - (fromNode?.y || 0),
                        );
                        connectedRef.current = true;
                        onConnect({
                          source: from,
                          target: hitId,
                          sourceHandle: sh,
                          targetHandle: th,
                        });
                        clearLinking();
                        return;
                      }
                    }
                    if (pt) {
                      dropPosRef.current = screenToFlowPosition({
                        x: pt.x,
                        y: pt.y,
                      });
                      const shell = shellRef.current?.getBoundingClientRect();
                      if (shell) {
                        setPickMenuPos({
                          left: pt.x - shell.left + 8,
                          top: pt.y - shell.top + 8,
                        });
                      } else {
                        setPickMenuPos({ left: 24, top: 24 });
                      }
                    } else {
                      dropPosRef.current = { x: 240, y: 160 };
                      setPickMenuPos({ left: 24, top: 24 });
                    }
                    setConnectFromId(from);
                    setPickingTarget(true);
                  }
                : undefined
            }
            onNodeDragStart={editable ? (_e, dragged) => {
              if(dragged.type!=="lane")return;
              laneDragBase.current=docRef.current;
              // A pool drag must not also move selected child nodes relative to their parents.
              setNodes(nds=>nds.map(n=>({...n,selected:false})));
              setEdges(eds=>eds.map(e=>({...e,selected:false})));
            } : undefined}
            onNodeDrag={editable ? (_e, dragged) => {
              if(dragged.type!=="lane" || !laneDragBase.current)return;
              const next=moveLaneGroup(laneDragBase.current,dragged.id,dragged.position);
              const positions=new Map((next.lanes||[]).map(l=>[l.id,lanePosition(l,getLaneOrient(next))]));
              const children=new Map(next.nodes.map(n=>[n.id,n]));
              setNodes(nds=>nds.map(n=>({...n,selected:false,position:positions.get(n.id) || (children.has(n.id)?{x:children.get(n.id)!.x,y:children.get(n.id)!.y}:n.position)})));
              setEdges(toRfEdges(next));
            } : undefined}
            onNodeDragStop={
              editable
                ? (_e, dragged) => {
                    if (dragged.type === "lane") {
                      const next=moveLaneGroup(laneDragBase.current||docRef.current,dragged.id,dragged.position);
                      laneDragBase.current=null;
                      skipSyncRef.current=true;docRef.current=next;
                      setNodes(toRfNodes(next));setEdges(toRfEdges(next));onDocChange?.(next);
                      return;
                    }
                    let prev = fromRf(
                      getNodes() as AnyNode[],
                      getEdges(),
                      docRef.current,
                    );
                    let moved = prev.nodes.find((n) => n.id === dragged.id);
                    if (!moved) {
                      emitDoc(getNodes() as AnyNode[], getEdges());
                      return;
                    }
                    const orient = getLaneOrient(prev);
                    const lanes = prev.lanes || [];
                    if (lanes.length) {
                      const beforeMove = docRef.current.nodes.find(
                        (n) => n.id === dragged.id,
                      );
                      const oldLane = beforeMove?.lane
                        ? lanes.find((lane) => lane.id === beforeMove.lane)
                        : undefined;
                      const origin=lanePosition(oldLane,orient);
                      const absoluteX=moved.x+origin.x,absoluteY=moved.y+origin.y;
                      prev = assignNodeToLaneAt(
                        prev,
                        moved.id,
                        absoluteX,
                        absoluteY,
                      );
                      moved = prev.nodes.find((n) => n.id === dragged.id)!;
                    }
                    let nextNodes = prev.nodes;
                    for (const edge of prev.edges) {
                      const isSource = edge.s === moved.id;
                      const isTarget = edge.t === moved.id;
                      if (!isSource && !isTarget) continue;
                      const otherId = isSource ? edge.t : edge.s;
                      const other = prev.nodes.find((n) => n.id === otherId);
                      if (!other) continue;
                      // 拖的是目标时对齐自身；拖的是源时对齐对方
                      if (isTarget) {
                        const aligned = alignNodeForStraightEdge(
                          other,
                          moved,
                          edge.sh || "bottom",
                          edge.th || "top",
                          lanes,
                          orient,
                        );
                        if (aligned) {
                          nextNodes = nextNodes.map((n) =>
                            n.id === moved.id
                              ? { ...n, x: aligned.x, y: aligned.y }
                              : n,
                          );
                          break;
                        }
                      } else {
                        const aligned = alignNodeForStraightEdge(
                          moved,
                          other,
                          edge.sh || "bottom",
                          edge.th || "top",
                          lanes,
                          orient,
                        );
                        if (aligned) {
                          nextNodes = nextNodes.map((n) =>
                            n.id === other.id
                              ? { ...n, x: aligned.x, y: aligned.y }
                              : n,
                          );
                          break;
                        }
                      }
                    }
                    const nextDoc = { ...prev, nodes: nextNodes };
                    docRef.current = nextDoc;
                    setNodes(toRfNodes(nextDoc));
                    onDocChange?.(nextDoc);
                  }
                : undefined
            }
            onNodeClick={(_e, node) => {
              if (pickingTarget) return;
              if (editingEdgeId) setEditingEdgeId(null);
              if (editingId && editingId !== node.id) {
                setEditingId(null);
              }
              if (node.type === "lane") {
                onNodeSelect?.(
                  node.id,
                  String((node.data as LaneRfData).label || ""),
                );
                return;
              }
              onNodeSelect?.(
                node.id,
                String((node.data as FlowRfData).label || ""),
              );
            }}
            onPaneClick={() => {
              // Ending a handle drag also emits a pane click. Do not dismiss the
              // menu opened by onConnectEnd; the next outside pointerdown cancels it.
              if (pickingTarget) return;
              clearCanvasSelection();
            }}
            nodesDraggable={
              editable && !pickingTarget && !editingId && !editingEdgeId
            }
            nodesConnectable={editable && !pickingTarget}
            elementsSelectable={
              (editable || Boolean(onNodeSelect)) && !pickingTarget
            }
            edgesReconnectable={editable && !pickingTarget && !editingEdgeId}
            elevateEdgesOnSelect={false}
            elevateNodesOnSelect={false}
            connectionMode={ConnectionMode.Loose}
            connectionLineType={ConnectionLineType.SmoothStep}
            connectionRadius={56}
            panOnDrag={!pickingTarget}
            panActivationKeyCode="Space"
            selectionOnDrag={false}
            selectionKeyCode={editable && !pickingTarget && !editingId && !editingEdgeId ? "Shift" : null}
            selectionMode={SelectionMode.Partial}
            multiSelectionKeyCode={["Meta","Control","Shift"]}
            selectNodesOnDrag={false}
            zoomOnDoubleClick={false}
            zoomOnScroll
            preventScrolling
            snapToGrid={editable}
            snapGrid={[GRID, GRID]}
            minZoom={0.05}
            maxZoom={rememberViewport ? 3 : preview ? 3 : 2}
            proOptions={{ hideAttribution: true }}
            deleteKeyCode={
              editable && !connectFromId ? ["Backspace", "Delete"] : null
            }
            nodeDragThreshold={3}
            defaultEdgeOptions={{
              type: "flow",
              style: { stroke: "#64748b", strokeWidth: 2 },
            }}
            onNodesDelete={
              editable
                ? (deleted) => {
                    const delIds = new Set(
                      deleted.filter((n) => n.type !== "lane").map((n) => n.id),
                    );
                    if (!delIds.size) return;
                    if (connectFromId && delIds.has(connectFromId)) {
                      clearLinking();
                    }
                    const kept = (getNodes() as AnyNode[]).filter(
                      (n) => !delIds.has(n.id),
                    );
                    const nextEdges = getEdges().filter(
                      (e) => !delIds.has(e.source) && !delIds.has(e.target),
                    );
                    setNodes(kept);
                    setEdges(nextEdges);
                    emitDoc(kept, nextEdges);
                  }
                : undefined
            }
            onEdgesDelete={
              editable
                ? (deleted) => {
                    const ids = new Set(deleted.map((e) => e.id));
                    const nextEdges = getEdges().filter((e) => !ids.has(e.id));
                    setEdges(nextEdges);
                    emitDoc(getNodes() as AnyNode[], nextEdges);
                  }
                : undefined
            }
          >
            <Background gap={16} size={1} color="var(--pm-flow-grid, #dce6fc)" />
            {editable || preview ? (
              <Controls showInteractive={false} />
            ) : null}
            <FitViewOnce
              initiallyEmpty={(!readable&&preview) || doc.nodes.length === 0 || Boolean(savedViewport)}
              readable={readable}
              padding={preview ? 0.12 : 0.1}
              maxZoom={preview ? 1.35 : 1.5}
            />
          </ReactFlow>
        </div>
      </div>
    </FlowConnectProvider>
  );
}

export function FlowchartCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}

export function appendFlowNode(
  doc: FlowDoc,
  type: FlowNodeType,
  label?: string,
  laneId?: string,
  at?: { x: number; y: number },
): FlowDoc {
  const id = newNodeId("n");
  const lanes = doc.lanes || [];
  const targetLane = type === "brace" ? undefined :
    laneId && lanes.some((l) => l.id === laneId)
      ? laneId
      : hasLanes(doc)
        ? lanes[0]?.id
        : undefined;
  let pos: { x: number; y: number };
  if (at) {
    pos = {
      x: Math.round(at.x / GRID) * GRID,
      y: Math.round(at.y / GRID) * GRID,
    };
  } else if (doc.nodes.length) {
    const inLane = targetLane
      ? doc.nodes.filter((n) => n.lane === targetLane)
      : doc.nodes;
    const pool = inLane.length ? inLane : doc.nodes;
    const maxY = Math.max(...pool.map((n) => n.y));
    const avgX = Math.round(
      pool.reduce((s, n) => s + n.x, 0) / pool.length / GRID,
    ) * GRID;
    pos = { x: avgX, y: Math.round((maxY + 96) / GRID) * GRID };
  } else {
    pos = { x: 160, y: 96 };
  }
  return {
    ...doc,
    nodes: [
      ...doc.nodes,
      {
        id,
        t: type,
        l: label || typeLabel(type),
        ...pos,
        ...(targetLane ? { lane: targetLane } : {}),
      },
    ],
  };
}

export function renameSelectedNode(
  doc: FlowDoc,
  nodeId: string,
  label: string,
): FlowDoc {
  const laneHit = doc.lanes?.some((l) => l.id === nodeId);
  if (laneHit) {
    return {
      ...doc,
      lanes: doc.lanes!.map((l) =>
        l.id === nodeId ? { ...l, l: label.trim() || l.l } : l,
      ),
    };
  }
  return {
    ...doc,
    nodes: doc.nodes.map((n) =>
      n.id === nodeId ? { ...n, l: label.trim() || typeLabel(n.t) } : n,
    ),
  };
}

/** 连线上的文字；空则清除 */
export function renameEdge(
  doc: FlowDoc,
  edgeId: string,
  label: string,
): FlowDoc {
  const text = label.trim();
  return {
    ...doc,
    edges: doc.edges.map((e) => {
      if (e.id !== edgeId) return e;
      if (!text) {
        const { l: _drop, ...rest } = e;
        return rest;
      }
      return { ...e, l: text };
    }),
  };
}

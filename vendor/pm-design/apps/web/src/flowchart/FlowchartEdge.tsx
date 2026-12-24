import { useCallback, useMemo, useRef } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  useReactFlow,
  useStore,
  type Edge,
  type EdgeProps,
  type Position,
} from "@xyflow/react";
import { useFlowConnect } from "./FlowConnectContext";
import { InlineLabelEditor } from "./InlineLabelEditor";
import {
  buildOrthoPoints,
  arrowHeadPolygon,
  dragOrthoSegment,
  listSegments,
  parseWaypoints,
  pathLabelCenter,
  pointsToPath,
  toWaypoints,
  type FlowPoint,
  type FlowObstacle,
} from "./orthoPath";

export type FlowEdgeData = {
  /** 直角折线中间折点（可拖拽拉伸） */
  waypoints?: FlowPoint[];
};

export type FlowRfEdge = Edge<FlowEdgeData, "flow">;

function posName(p: Position | string): string {
  return String(p || "bottom");
}

/** 可双击改文字、选中后拖段拉伸的直角折线 */
export function FlowchartEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  label,
  selected,
  data,
}: EdgeProps<FlowRfEdge>) {
  const {
    canEditLabels,
    editingEdgeId,
    beginEditEdge,
    commitEditEdge,
    cancelEditEdge,
    connectFromId,
    updateEdgeWaypoints,
  } = useFlowConnect();
  const { screenToFlowPosition } = useReactFlow();
  const dragSegRef = useRef<number | null>(null);
  /** 一次拖拽内以按下时的折线为基准，避免累计漂移 */
  const dragBaseRef = useRef<FlowPoint[]>([]);

  // Subscribe to geometry so moving any intervening node updates automatic routes.
  // Swimlane containers are not obstacles; their child positions are absolute here.
  const obstacleKey = useStore(state => JSON.stringify(Array.from(state.nodeLookup.values())
    .filter(node => node.type === "flow" && !node.hidden)
    .map(node => ({...node.internals.positionAbsolute,
      width: node.measured?.width ?? node.width ?? 0,
      height: node.measured?.height ?? node.height ?? 0,
    }))));
  const obstacles = useMemo(() => JSON.parse(obstacleKey) as FlowObstacle[], [obstacleKey]);
  const waypoints = parseWaypoints(data?.waypoints);
  const waypointKey = waypoints?.map((p) => `${p.x},${p.y}`).join("|") || "";
  const points = useMemo(
    () =>
      buildOrthoPoints(
        sourceX,
        sourceY,
        targetX,
        targetY,
        posName(sourcePosition),
        posName(targetPosition),
        waypoints,
        obstacles,
      ),
    // waypointKey 代替数组引用，避免无意义重算
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourcePosition,
      targetPosition,
      waypointKey,
      obstacles,
    ],
  );

  const path = useMemo(() => pointsToPath(points), [points]);
  const arrow = useMemo(() => arrowHeadPolygon(points), [points]);
  const labelAt = useMemo(() => pathLabelCenter(points), [points]);
  const segments = useMemo(() => listSegments(points), [points]);
  const editing = canEditLabels && editingEdgeId === id;
  const stretchable =
    canEditLabels && selected && !connectFromId && !editing;
  const text = typeof label === "string" ? label : "";

  const onSegPointerDown = useCallback(
    (segIndex: number, e: React.PointerEvent<HTMLDivElement>) => {
      if (!stretchable || !updateEdgeWaypoints) return;
      e.preventDefault();
      e.stopPropagation();
      dragSegRef.current = segIndex;
      dragBaseRef.current = points.map((p) => ({ ...p }));
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);

      const onMove = (ev: Event) => {
        if (dragSegRef.current == null) return;
        const pe = ev as PointerEvent;
        const flow = screenToFlowPosition({ x: pe.clientX, y: pe.clientY });
        const nextPts = dragOrthoSegment(
          dragBaseRef.current,
          dragSegRef.current,
          flow,
        );
        updateEdgeWaypoints(id, toWaypoints(nextPts), false);
      };
      const onUp = (ev: Event) => {
        const seg = dragSegRef.current;
        dragSegRef.current = null;
        const pe = ev as PointerEvent;
        try {
          el.releasePointerCapture(pe.pointerId);
        } catch {
          /* ignore */
        }
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
        if (seg == null) return;
        const flow = screenToFlowPosition({ x: pe.clientX, y: pe.clientY });
        const nextPts = dragOrthoSegment(dragBaseRef.current, seg, flow);
        updateEdgeWaypoints(id, toWaypoints(nextPts), true);
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
    },
    [
      stretchable,
      updateEdgeWaypoints,
      screenToFlowPosition,
      points,
      id,
    ],
  );

  const resetWaypoints = useCallback(
    (e: React.MouseEvent) => {
      if (!stretchable || !updateEdgeWaypoints) return;
      e.preventDefault();
      e.stopPropagation();
      updateEdgeWaypoints(id, [], true);
    },
    [stretchable, updateEdgeWaypoints, id],
  );

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        style={{
          ...style,
          strokeWidth: selected || editing ? 2.5 : 2,
        }}
        interactionWidth={28}
      />
      {arrow.length === 3 ? (
        <polygon
          className="pm-flow-edge-arrow"
          points={arrow.map((point) => `${point.x},${point.y}`).join(" ")}
          fill={typeof style?.stroke === "string" ? style.stroke : "#64748b"}
          stroke={typeof style?.stroke === "string" ? style.stroke : "#64748b"}
          strokeLinejoin="round"
          pointerEvents="none"
        />
      ) : null}
      <EdgeLabelRenderer>
        <div
          className={`pm-flow-edge-label-wrap nodrag nopan${editing ? " is-editing" : ""}${selected ? " is-selected" : ""}`}
          style={{
            transform: `translate(-50%, -50%) translate(${labelAt.x}px,${labelAt.y}px)`,
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => {
            if (!canEditLabels || connectFromId) return;
            e.stopPropagation();
            beginEditEdge(id);
          }}
        >
          {editing ? (
            <InlineLabelEditor
              className="pm-flow-inline-edit--edge"
              value={text}
              placeholder="线上文字"
              onCommit={(next) => commitEditEdge(id, next)}
              onCancel={cancelEditEdge}
            />
          ) : text ? (
            <span className="pm-flow-edge-label">{text}</span>
          ) : canEditLabels && selected ? (
            <span className="pm-flow-edge-label pm-flow-edge-label--hint">
              双击加文字 · 拖蓝点拉线
            </span>
          ) : canEditLabels ? (
            <span className="pm-flow-edge-label pm-flow-edge-label--hint">
              双击加文字
            </span>
          ) : null}
        </div>

        {stretchable
          ? segments.map((seg) => {
              // Keep the drag handle beside the label instead of covering its text.
              const overlapsLabel = Math.abs(seg.mid.x - labelAt.x) < 88 && Math.abs(seg.mid.y - labelAt.y) < 18;
              const handleAt = overlapsLabel ? {
                x: seg.from.x + (seg.to.x - seg.from.x) / 4,
                y: seg.from.y + (seg.to.y - seg.from.y) / 4,
              } : seg.mid;
              return (
              <div
                key={`seg-${seg.index}`}
                className={`pm-flow-edge-bend nodrag nopan${seg.horizontal ? " is-h" : " is-v"}`}
                title="拖动拉伸折线"
                style={{
                  transform: `translate(-50%, -50%) translate(${handleAt.x}px,${handleAt.y}px)`,
                }}
                onPointerDown={(e) => onSegPointerDown(seg.index, e)}
                onDoubleClick={resetWaypoints}
                onContextMenu={resetWaypoints}
              />
              );
            })
          : null}
      </EdgeLabelRenderer>
    </>
  );
}

export const flowchartEdgeTypes = {
  flow: FlowchartEdge,
};

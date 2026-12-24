import {
  Handle,
  NodeResizer,
  useReactFlow,
  Position,
  type NodeProps,
  type Node,
} from "@xyflow/react";
import { LANE_WIDTH, approxNodeSize, type FlowNodeType, type LaneOrient } from "./model";
import { linkRoleFor, useFlowConnect } from "./FlowConnectContext";
import { InlineLabelEditor } from "./InlineLabelEditor";

export type FlowRfData = {
  label: string;
  nodeType: FlowNodeType;
};

export type LaneRfData = {
  label: string;
  orient?: LaneOrient;
  length?: number;
  breadth?: number;
};

export type FlowRfNode = Node<FlowRfData, "flow">;
export type LaneRfNode = Node<LaneRfData, "lane">;

/**
 * 四边锚点：Loose 模式下均可作出/入。
 * id 固定为 top/bottom/left/right，写入文档后连接点不会跳。
 */
function NodeHandles({ connectable }: { connectable?: boolean }) {
  const on = connectable !== false;
  return (
    <>
      <Handle
        type="source"
        id="top"
        position={Position.Top}
        className="pm-flow-handle"
        isConnectable={on}
      />
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        className="pm-flow-handle"
        isConnectable={on}
      />
      <Handle
        type="source"
        id="left"
        position={Position.Left}
        className="pm-flow-handle"
        isConnectable={on}
      />
      <Handle
        type="source"
        id="right"
        position={Position.Right}
        className="pm-flow-handle"
        isConnectable={on}
      />
    </>
  );
}

export function FlowchartNode({
  id,
  data,
  selected,
  isConnectable,
  width,
}: NodeProps<FlowRfNode>) {
  const {
    connectFromId,
    canEditLabels,
    editingId,
    beginEdit,
    commitEdit,
    cancelEdit,
    commitNodeResize,
  } = useFlowConnect();
  const role = linkRoleFor(id, connectFromId);
  const kind = data.nodeType;
  const editing = canEditLabels && editingId === id;
  const link =
    kind === "brace" ? "" : role === "source"
      ? " is-link-source"
      : role === "target"
        ? " is-link-target"
        : "";

  const onDbl = (e: React.MouseEvent) => {
    if (!canEditLabels || connectFromId || kind === "brace") return;
    e.stopPropagation();
    beginEdit(id);
  };
  const resizer = (
    <NodeResizer
      isVisible={Boolean(selected && canEditLabels && !editing)}
      minWidth={kind === "brace" ? 24 : kind === "decision" ? 80 : 88}
      minHeight={approxNodeSize(kind, width, 32, data.label).h}
      maxWidth={1600}
      maxHeight={Math.max(1200, approxNodeSize(kind, width, 32, data.label).h)}
      keepAspectRatio={false}
      color="#2f6fed"
      handleClassName="pm-flow-resize-handle"
      lineClassName="pm-flow-resize-line"
      onResizeEnd={(_event, box) => commitNodeResize(id, box)}
    />
  );

  if (kind === "brace") {
    return <div className={`pm-flow-node pm-flow-node--brace${selected ? " is-selected" : ""}`} style={{position:"relative"}} aria-label="大括号">
      {resizer}
      <svg className="pm-flow-brace-shape" viewBox="0 0 48 160" width="100%" height="100%" preserveAspectRatio="none" fill="none" stroke="var(--accent, #2f6fed)" strokeWidth={1.8} aria-hidden="true">
        <path d="M42 2C18 2 24 35 20 55C17 72 8 76 3 80C8 84 17 88 20 105C24 125 18 158 42 158" vectorEffect="non-scaling-stroke"/>
      </svg>
    </div>;
  }

  if (kind === "decision") {
    return (
      <div
        className={`pm-flow-node pm-flow-node--decision${selected ? " is-selected" : ""}${link}`}
        onDoubleClick={onDbl}
      >
        {resizer}
        <NodeHandles connectable={isConnectable} />
        <div className="pm-flow-diamond">
          <svg className="pm-flow-diamond-shape" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="50,1.2 98.8,50 50,98.8 1.2,50" />
          </svg>
          {editing ? (
            <InlineLabelEditor
              className="pm-flow-inline-edit--decision"
              value={data.label}
              onCommit={(next) => commitEdit(id, next)}
              onCancel={cancelEdit}
            />
          ) : (
            <span className="pm-flow-node-label" title={data.label}>{data.label}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pm-flow-node pm-flow-node--${kind}${selected ? " is-selected" : ""}${link}`}
      onDoubleClick={onDbl}
    >
      {resizer}
      <NodeHandles connectable={isConnectable} />
      {editing ? (
        <InlineLabelEditor
          value={data.label}
          onCommit={(next) => commitEdit(id, next)}
          onCancel={cancelEdit}
        />
      ) : (
        <span className="pm-flow-node-label" title={data.label}>{data.label}</span>
      )}
    </div>
  );
}

/** 泳道：作父节点；支持横向(h) / 竖向(v) */
export function LaneNode({ id, data }: NodeProps<LaneRfNode>) {
  const {
    connectFromId,
    canEditLabels,
    editingId,
    beginEdit,
    commitEdit,
    cancelEdit,
    updateLaneLength,
    updateLaneBreadth,
  } = useFlowConnect();
  const {screenToFlowPosition} = useReactFlow();
  const orient = data.orient === "v" ? "v" : "h";
  const editing = canEditLabels && editingId === id;

  return (
    <div className={`pm-flow-lane pm-flow-lane--${orient}${canEditLabels ? " is-editable" : ""}`}>
      <div
        className="pm-flow-lane-label"
        onDoubleClick={(e) => {
          if (!canEditLabels || connectFromId) return;
          e.stopPropagation();
          beginEdit(id);
        }}
      >
        {editing ? (
          <InlineLabelEditor
            className="pm-flow-inline-edit--lane"
            value={data.label}
            onCommit={(next) => commitEdit(id, next)}
            onCancel={cancelEdit}
          />
        ) : (
          data.label
        )}
      </div>
      <div className="pm-flow-lane-body" />
      {canEditLabels && !connectFromId && !editing ? <div
        className={`pm-flow-lane-length-handle pm-flow-lane-length-handle--${orient} nodrag nopan`}
        role="separator" tabIndex={0} aria-label="调整整组泳道长度"
        aria-orientation={orient === "h" ? "vertical" : "horizontal"}
        aria-valuenow={data.length || LANE_WIDTH} aria-valuemin={320}
        title="拖动调整整组泳道长度"
        onKeyDown={event => {
          const delta = event.key === (orient === "h" ? "ArrowRight" : "ArrowDown") ? 32 :
            event.key === (orient === "h" ? "ArrowLeft" : "ArrowUp") ? -32 : 0;
          if (!delta) return;
          event.preventDefault();event.stopPropagation();
          updateLaneLength((data.length || LANE_WIDTH) + delta, true);
        }}
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.preventDefault();event.stopPropagation();
          const el = event.currentTarget, pointerId = event.pointerId;
          const start = screenToFlowPosition({x:event.clientX,y:event.clientY},{snapToGrid:false});
          const length = data.length || LANE_WIDTH;
          const nextLength = (e:PointerEvent) => {
            const point = screenToFlowPosition({x:e.clientX,y:e.clientY},{snapToGrid:false});
            return length + (orient === "h" ? point.x-start.x : point.y-start.y);
          };
          const move = (e:PointerEvent) => updateLaneLength(nextLength(e),false);
          const end = (e:PointerEvent) => {
            el.removeEventListener("pointermove",move);
            el.removeEventListener("pointerup",end);
            el.removeEventListener("pointercancel",end);
            if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
            updateLaneLength(e.type === "pointercancel" ? length : nextLength(e),true);
          };
          el.setPointerCapture(pointerId);
          el.addEventListener("pointermove",move);
          el.addEventListener("pointerup",end);
          el.addEventListener("pointercancel",end);
        }}
      /> : null}
      {canEditLabels && !connectFromId && !editing ? <div
        className={`pm-flow-lane-breadth-handle pm-flow-lane-breadth-handle--${orient} nodrag nopan`}
        role="separator" tabIndex={0} aria-label="调整泳道高度"
        aria-orientation={orient === "h" ? "horizontal" : "vertical"}
        aria-valuenow={data.breadth || 168} aria-valuemin={120}
        title="拖动调整泳道高度"
        onKeyDown={event => {
          const delta = event.key === (orient === "h" ? "ArrowDown" : "ArrowRight") ? 32 :
            event.key === (orient === "h" ? "ArrowUp" : "ArrowLeft") ? -32 : 0;
          if (!delta) return;
          event.preventDefault();event.stopPropagation();
          updateLaneBreadth(id,(data.breadth || 168) + delta, true);
        }}
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.preventDefault();event.stopPropagation();
          const el = event.currentTarget, pointerId = event.pointerId;
          const start = screenToFlowPosition({x:event.clientX,y:event.clientY},{snapToGrid:false});
          const length = data.breadth || 168;
          const nextLength = (e:PointerEvent) => {
            const point = screenToFlowPosition({x:e.clientX,y:e.clientY},{snapToGrid:false});
            return length + (orient === "h" ? point.y-start.y : point.x-start.x);
          };
          const move = (e:PointerEvent) => updateLaneBreadth(id,nextLength(e),false);
          const end = (e:PointerEvent) => {
            el.removeEventListener("pointermove",move);
            el.removeEventListener("pointerup",end);
            el.removeEventListener("pointercancel",end);
            if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
            updateLaneBreadth(id,e.type === "pointercancel" ? length : nextLength(e),true);
          };
          el.setPointerCapture(pointerId);
          el.addEventListener("pointermove",move);
          el.addEventListener("pointerup",end);
          el.addEventListener("pointercancel",end);
        }}
      /> : null}
    </div>
  );
}

export const flowchartNodeTypes = {
  flow: FlowchartNode,
  lane: LaneNode,
};

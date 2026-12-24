import {normalizeFlowViewport,type FlowViewport} from "../../../shared/flowViewport";
/** Markdown 嵌入流程图：```pm-flow … ``` */

export type FlowNodeType = "start" | "process" | "decision" | "end" | "text" | "brace";

/** h=横向泳道（上下排列）；v=竖向泳道（左右排列） */
export type LaneOrient = "h" | "v";

export type FlowLane = {
  id: string;
  l: string;
  /**
   * 主轴起点：横向=顶边 Y；竖向=左边 X
   */
  y: number;
  /** 交叉轴偏移：横向为 X，竖向为 Y；旧图默认为 0。 */
  cross?: number;
  /**
   * 主轴厚度：横向=高度；竖向=宽度
   */
  h: number;
};

export type FlowNode = {
  id: string;
  t: FlowNodeType;
  l: string;
  x: number;
  y: number;
  /** 用户调整后的节点尺寸；不传时使用节点类型默认尺寸 */
  w?: number;
  h?: number;
  /** 所属泳道 id；无泳道时可不填 */
  lane?: string;
};

export type FlowEdge = {
  id: string;
  s: string;
  t: string;
  l?: string;
  /** 起点锚点 id（如 bottom / right），避免连线后连接点跳走 */
  sh?: string;
  /** 终点锚点 id（如 top / left） */
  th?: string;
  /** 直角折线中间折点（拖拽拉伸后保存） */
  wp?: Array<{ x: number; y: number }>;
};

/** 规范化锚点 id（兼容旧版 s-bottom / t-top） */
export function normalizeHandleId(
  id: string | null | undefined,
  _role?: "source" | "target",
): string | undefined {
  const raw = String(id || "").trim();
  if (!raw) return undefined;
  const map: Record<string, string> = {
    "s-bottom": "bottom",
    "s-right": "right",
    "s-top": "top",
    "s-left": "left",
    "t-top": "top",
    "t-bottom": "bottom",
    "t-left": "left",
    "t-right": "right",
    top: "top",
    bottom: "bottom",
    left: "left",
    right: "right",
  };
  return map[raw];
}

export type FlowDoc = {
  v: 1;
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** 泳道列表；空或不传 = 普通流程图 */
  lanes?: FlowLane[];
  /** 泳道方向；默认横向 h */
  laneOrient?: LaneOrient;
  /** 整组泳道共用的长度；旧稿默认 920。 */
  laneLength?: number;
  /** 编辑画布的平移和缩放；不改变节点文档坐标。 */
  viewport?: FlowViewport;
};

export const PM_FLOW_LANG = "pm-flow";
/** 泳道交叉轴尺寸：横向时的宽度 / 竖向时的高度 */
export const LANE_WIDTH = 920;
export const LANE_DEFAULT_H = 168;

export function getLaneLength(doc: Pick<FlowDoc, "laneLength">): number {
  return Number.isFinite(doc.laneLength) ? Math.max(320, Math.round(doc.laneLength!)) : LANE_WIDTH;
}

/** 改整组长度，不移动节点；缩短时至少容纳已有内容。 */
export function resizeLaneLength(doc: FlowDoc, length: number): FlowDoc {
  if (!doc.lanes?.length || !Number.isFinite(length)) return doc;
  const orient = getLaneOrient(doc), ids = new Set(doc.lanes.map(l => l.id));
  const minimum = doc.nodes.reduce((end, node) => {
    if (!node.lane || !ids.has(node.lane)) return end;
    const size = approxNodeSize(node.t, node.w, node.h, node.l);
    return Math.max(end, (orient === "h" ? node.x + size.w : node.y + size.h) + 24);
  }, 320);
  return {...doc, laneLength: Math.max(minimum, Math.round(length))};
}

/** Resize one lane's breadth, retaining its content and shifting subsequent lanes. */
export function resizeLaneBreadth(doc:FlowDoc,id:string,breadth:number):FlowDoc {
 const lane=doc.lanes?.find(item=>item.id===id);
 if(!lane||!Number.isFinite(breadth))return doc;
 const orient=getLaneOrient(doc);
 const minimum=doc.nodes.filter(node=>node.lane===id).reduce((end,node)=>{
  const size=approxNodeSize(node.t,node.w,node.h,node.l);
  return Math.max(end,(orient==='h'?node.y+size.h:node.x+size.w)+24);
 },120);
 const h=Math.max(minimum,Math.round(breadth)),delta=h-lane.h;
 if(!delta)return doc;
 const next={...doc,lanes:doc.lanes!.map(item=>item.id===id?{...item,h}:item.y>=lane.y+lane.h?{...item,y:item.y+delta}:item)};
 return syncLaneWaypoints(doc,next);
}

let textMeasureContext: CanvasRenderingContext2D | null | undefined;
/** Match the editor's actual 14px font; fixed ASCII widths overcount ID, -> and digits. */
function nodeTextMeasurer(): (text: string) => number {
  if (typeof document !== "undefined" && document.body) {
    if (textMeasureContext === undefined) textMeasureContext = document.createElement("canvas").getContext("2d");
    if (textMeasureContext) {
      textMeasureContext.font = `14px ${getComputedStyle(document.body).fontFamily}`;
      const context = textMeasureContext;
      return text => context.measureText(text).width;
    }
  }
  // Non-browser consumers still need deterministic, conservative geometry.
  return text => Array.from(text).reduce((sum,char)=>sum+(/[\u0000-\u00ff]/.test(char)?8.4:14),0);
}

/**
 * 节点大致宽高（与 CSS 一致），用于按「中心」对齐横竖线。
 * 开始/处理/结束随文字略有变化，取常用默认值即可。
 */
export function approxNodeSize(
  t: FlowNodeType,
  width?: number,
  height?: number,
  label = "",
): { w: number; h: number } {
  if (t === "brace") return {w:Number.isFinite(width)?Math.max(24,Number(width)):48,h:Number.isFinite(height)?Math.max(48,Number(height)):160};
  const fallback =
    t === "decision"
      ? { w: 100, h: 100 }
      : t === "start" || t === "end"
        ? { w: 96, h: 36 }
        : { w: 112, h: 40 };
  const w = Number.isFinite(width) ? Math.max(72, Number(width)) : fallback.w;
  // Match 14px text / 1.4 line height; include CJK, explicit newlines and long words.
  const textWidth = Math.max(12, t === 'decision' ? w * .5 : w - 28);
  const measureText = nodeTextMeasurer();
  let lines = 0;
  for (const line of label.split('\n')) {
    let run = ""; lines++;
    for (const char of line) {
      if (run && measureText(run + char) > textWidth) { lines++; run = ""; }
      run += char;
    }
  }
  const textHeight = Math.ceil(lines * 19.6 + 2);
  const baseHeight = t === 'process' ? 40 : t === 'start' || t === 'end' ? 36 : 32;
  const minimumHeight = Math.max(baseHeight, label ? (t === 'decision' ? textHeight * 2 : textHeight + 14) : 32);
  return {w, h: Math.max(minimumHeight, Number.isFinite(height) ? Math.max(32, Number(height)) : fallback.h)};
}

/** 横/竖连线吸附：节点中心相差不超过该值时对齐成一条直线 */
export const FLOW_ALIGN_SNAP = 56;

export function getLaneOrient(doc: FlowDoc): LaneOrient {
  return doc.laneOrient === "v" ? "v" : "h";
}

const FENCE_RE = /```\s*pm-flow[^\n]*\r?\n([\s\S]*?)```/g;

/** 新建流程图：空白画布，由用户自行添加节点 */
export function createDefaultFlowDoc(): FlowDoc {
  return {
    v: 1,
    nodes: [],
    edges: [],
    lanes: [],
  };
}

/** 启用泳道时的空模板：3 条水平泳道，无示例节点 */
export function createDefaultSwimlaneDoc(): FlowDoc {
  const lanes: FlowLane[] = [
    { id: "lane1", l: "用户", y: 0, h: LANE_DEFAULT_H },
    { id: "lane2", l: "产品 / 运营", y: LANE_DEFAULT_H, h: LANE_DEFAULT_H },
    {
      id: "lane3",
      l: "研发",
      y: LANE_DEFAULT_H * 2,
      h: LANE_DEFAULT_H,
    },
  ];
  return {
    v: 1,
    laneOrient: "h",
    lanes,
    nodes: [],
    edges: [],
  };
}

/** 「泳道示例」按钮用：带角色协作示例节点 */
export function createExampleSwimlaneDoc(): FlowDoc {
  const base = createDefaultSwimlaneDoc();
  return {
    ...base,
    nodes: [
      {
        id: "n1",
        t: "start",
        l: "提出需求",
        x: 120,
        y: 50,
        lane: "lane1",
      },
      {
        id: "n2",
        t: "process",
        l: "梳理方案",
        x: 320,
        y: 50,
        lane: "lane2",
      },
      {
        id: "n3",
        t: "process",
        l: "开发实现",
        x: 520,
        y: 50,
        lane: "lane3",
      },
      {
        id: "n4",
        t: "end",
        l: "验收上线",
        x: 720,
        y: 50,
        lane: "lane1",
      },
    ],
    edges: [
      { id: "e1", s: "n1", t: "n2" },
      { id: "e2", s: "n2", t: "n3" },
      { id: "e3", s: "n3", t: "n4" },
    ],
  };
}

export function parseFlowDoc(raw: string): FlowDoc {
  const trimmed = raw.trim();
  if (!trimmed) return createDefaultFlowDoc();
  try {
    const data = JSON.parse(trimmed) as Partial<FlowDoc>;
    if (!data || data.v !== 1 || !Array.isArray(data.nodes)) {
      return createDefaultFlowDoc();
    }
    const lanes: FlowLane[] = (Array.isArray(data.lanes) ? data.lanes : [])
      .filter((lane) => lane && typeof lane.id === "string")
      .map((lane, i) => ({
        id: String(lane.id),
        l: String(lane.l ?? "").trim() || `泳道 ${i + 1}`,
        y: Number.isFinite(Number(lane.y))
          ? Number(lane.y)
          : i * LANE_DEFAULT_H,
        h: Math.max(120, Number(lane.h) || LANE_DEFAULT_H),
        ...(typeof lane.cross === "number" && Number.isFinite(lane.cross) ? {cross:lane.cross} : {}),
      }));
    const laneIds = new Set(lanes.map((lane) => lane.id));
    const nodes: FlowNode[] = data.nodes
      .filter((n) => n && typeof n.id === "string")
      .map((n) => {
        const t = normalizeType(n.t);
        const lane =
          typeof n.lane === "string" && laneIds.has(n.lane) ? n.lane : undefined;
        return {
          id: String(n.id),
          t,
          l: String(n.l ?? "").trim() || typeLabel(t),
          x: Number(n.x) || 0,
          y: Number(n.y) || 0,
          ...(Number.isFinite(Number(n.w)) ? { w: Math.max(t === "brace" ? 24 : 72, Number(n.w)) } : {}),
          ...(Number.isFinite(Number(n.h)) ? { h: Math.max(t === "brace" ? 48 : 32, Number(n.h)) } : {}),
          ...(lane ? { lane } : {}),
        };
      });
    const nodeIds = new Set(nodes.map((n) => n.id));
    const edges: FlowEdge[] = (Array.isArray(data.edges) ? data.edges : [])
      .filter(
        (e) =>
          e &&
          typeof e.id === "string" &&
          typeof e.s === "string" &&
          typeof e.t === "string" &&
          nodeIds.has(e.s) &&
          nodeIds.has(e.t),
      )
      .map((e) => {
        const sh = normalizeHandleId(
          (e as FlowEdge).sh ?? (e as { sourceHandle?: string }).sourceHandle,
          "source",
        );
        const th = normalizeHandleId(
          (e as FlowEdge).th ?? (e as { targetHandle?: string }).targetHandle,
          "target",
        );
        return {
          id: String(e.id),
          s: String(e.s),
          t: String(e.t),
          ...(e.l ? { l: String(e.l) } : {}),
          ...(sh ? { sh } : {}),
          ...(th ? { th } : {}),
          ...(() => {
            const wp = Array.isArray((e as FlowEdge).wp)
              ? (e as FlowEdge).wp!
                  .map((p) => ({
                    x: Math.round(Number(p?.x)),
                    y: Math.round(Number(p?.y)),
                  }))
                  .filter(
                    (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
                  )
              : [];
            return wp.length ? { wp } : {};
          })(),
        };
      });
    const laneOrient: LaneOrient | undefined = lanes.length
      ? data.laneOrient === "v"
        ? "v"
        : "h"
      : undefined;
    return {
      v: 1,
      nodes,
      edges,
      lanes,
      ...(laneOrient ? { laneOrient } : {}),
      ...(lanes.length && Number.isFinite(data.laneLength) ? {laneLength:getLaneLength(data)} : {}),
      ...(normalizeFlowViewport(data.viewport) ? {viewport:normalizeFlowViewport(data.viewport)} : {}),
    };
  } catch {
    return createDefaultFlowDoc();
  }
}

export function serializeFlowDoc(doc: FlowDoc): string {
  const payload: FlowDoc = {
    v: 1,
    nodes: doc.nodes,
    edges: doc.edges,
  };
  const viewport=normalizeFlowViewport(doc.viewport);
  if(viewport)payload.viewport=viewport;
  if (doc.lanes?.length) {
    payload.lanes = doc.lanes;
    payload.laneOrient = getLaneOrient(doc);
    if (doc.laneLength !== undefined) payload.laneLength = getLaneLength(doc);
  }
  return JSON.stringify(payload);
}

export function toPmFlowFence(doc: FlowDoc): string {
  return `\`\`\`${PM_FLOW_LANG}\n${serializeFlowDoc(doc)}\n\`\`\``;
}

/** 替换 Markdown 中第 index 个 pm-flow 代码块（从 0 起） */
export function replacePmFlowBlock(
  markdown: string,
  index: number,
  doc: FlowDoc,
): string {
  let i = 0;
  const fence = toPmFlowFence(doc);
  const re = new RegExp(FENCE_RE.source, "g");
  const next = markdown.replace(re, (match) => {
    if (i === index) {
      i += 1;
      return fence;
    }
    i += 1;
    return match;
  });
  return i > index ? next : markdown;
}

/** 按旧代码块内容匹配替换（预览切片时 blockIndex 不可靠，应用全文 + 内容匹配） */
export function replacePmFlowBlockMatching(
  markdown: string,
  previousSource: string,
  doc: FlowDoc,
  fallbackIndex?: number,
): string {
  const fence = toPmFlowFence(doc);
  const want = normalizeFlowSource(previousSource);
  let replaced = false;
  const re = new RegExp(FENCE_RE.source, "g");
  const next = markdown.replace(re, (match, body: string) => {
    if (replaced) return match;
    if (normalizeFlowSource(body) === want) {
      replaced = true;
      return fence;
    }
    return match;
  });
  if (replaced) return next;
  if (typeof fallbackIndex === "number" && fallbackIndex >= 0) {
    return replacePmFlowBlock(markdown, fallbackIndex, doc);
  }
  return markdown;
}

function normalizeFlowSource(raw: string): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  try {
    return serializeFlowDoc(parseFlowDoc(trimmed));
  } catch {
    return trimmed;
  }
}

export function countPmFlowBlocks(markdown: string): number {
  let n = 0;
  const re = new RegExp(FENCE_RE.source, "g");
  while (re.exec(markdown)) n += 1;
  return n;
}

function normalizeType(t: unknown): FlowNodeType {
  if (t === "start" || t === "process" || t === "decision" || t === "end" || t === "text" || t === "brace") {
    return t;
  }
  return "process";
}

export function typeLabel(t: FlowNodeType): string {
  switch (t) {
    case "start":
      return "开始";
    case "end":
      return "结束";
    case "decision":
      return "判断";
    case "text":
      return "文字";
    case "brace":
      return "大括号";
    default:
      return "处理";
  }
}

export function newNodeId(prefix = "n"): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function lanePosition(lane:FlowLane|undefined,orient:LaneOrient):{x:number;y:number} {
  if(!lane)return {x:0,y:0};
  return orient==="v" ? {x:lane.y,y:lane.cross||0} : {x:lane.cross||0,y:lane.y};
}

/** Move internal bend points with their lane; reroute edges crossing a moving boundary. */
export function syncLaneWaypoints(previous:FlowDoc,next:FlowDoc):FlowDoc {
 const delta=(id:string)=>{
  const laneId=next.nodes.find(n=>n.id===id)?.lane;
  const before=lanePosition(previous.lanes?.find(l=>l.id===laneId),getLaneOrient(previous));
  const after=lanePosition(next.lanes?.find(l=>l.id===laneId),getLaneOrient(next));
  return {x:after.x-before.x,y:after.y-before.y};
 };
 return {...next,edges:next.edges.map(e=>{
  if(!e.wp?.length)return e;
  const a=delta(e.s),b=delta(e.t);
  if(!a.x&&!a.y&&!b.x&&!b.y)return e;
  if(a.x===b.x&&a.y===b.y)return {...e,wp:e.wp.map(p=>({x:p.x+a.x,y:p.y+a.y}))};
  const {wp,...rest}=e;return rest;
 })};
}

export function hasLanes(doc: FlowDoc): boolean {
  return Boolean(doc.lanes && doc.lanes.length > 0);
}

/**
 * 节点跨泳道拖动后，按绝对画布坐标重新归属泳道，并换算为新父级内坐标。
 * 普通流程节点落到最近泳道；大括号是自由标注，始终使用绝对坐标。
 */
export function assignNodeToLaneAt(
  doc: FlowDoc,
  nodeId: string,
  absoluteX: number,
  absoluteY: number,
): FlowDoc {
  const lanes = doc.lanes || [];
  const node = doc.nodes.find((item) => item.id === nodeId);
  if (!node) return doc;
  if (node.t === "brace") {
    return {...doc,nodes:doc.nodes.map(item => {
      if (item.id !== nodeId) return item;
      const {lane: _lane,...freeNode}=item;
      return {...freeNode,x:Math.round(absoluteX),y:Math.round(absoluteY)};
    })};
  }
  if (!lanes.length) return doc;

  const orient = getLaneOrient(doc);
  const length = getLaneLength(doc);
  const size = approxNodeSize(node.t, node.w, node.h, node.l);
  const center={x:absoluteX+size.w/2,y:absoluteY+size.h/2};
  const laneDistance = (lane:FlowLane)=>{
    const pos=lanePosition(lane,orient),w=orient==="v"?lane.h:length,h=orient==="h"?lane.h:length;
    const dx=Math.max(pos.x-center.x,0,center.x-pos.x-w),dy=Math.max(pos.y-center.y,0,center.y-pos.y-h);
    return dx*dx+dy*dy;
  };
  const target = [...lanes].sort(
    (left, right) => laneDistance(left) - laneDistance(right),
  )[0]!;
  const inset = 8;
  const origin=lanePosition(target,orient);
  const x =
    orient === "v"
      ? Math.max(inset, Math.min(target.h - size.w - inset, absoluteX - origin.x))
      : Math.max(inset, Math.min(length - size.w - inset, absoluteX - origin.x));
  const y =
    orient === "h"
      ? Math.max(inset, Math.min(target.h - size.h - inset, absoluteY - origin.y))
      : Math.max(inset, Math.min(length - size.h - inset, absoluteY - origin.y));

  return {
    ...doc,
    nodes: doc.nodes.map((item) =>
      item.id === nodeId
        ? {
            ...item,
            lane: target.id,
            x: Math.round(x),
            y: Math.round(y),
          }
        : item,
    ),
  };
}

/** 重新按主轴顺序排布泳道，避免重叠 */
export function reflowLanes(lanes: FlowLane[]): FlowLane[] {
  let offset = 0;
  return lanes.map((lane) => {
    const next = {
      ...lane,
      y: offset,
      h: Math.max(120, lane.h || LANE_DEFAULT_H),
    };
    offset += next.h;
    return next;
  });
}

export function appendLane(doc: FlowDoc, label?: string): FlowDoc {
  const lanes = [...(doc.lanes || [])];
  const id = newNodeId("lane");
  lanes.push({
    id,
    l: label || `泳道 ${lanes.length + 1}`,
    y: lanes.length ? Math.max(...lanes.map(l=>l.y+l.h)) : 0,
    cross: lanes[lanes.length-1]?.cross || 0,
    h: LANE_DEFAULT_H,
  });
  return {
    ...doc,
    laneOrient: getLaneOrient(doc),
    lanes,
  };
}

/** 切换泳道横/竖；节点相对坐标对调以尽量保住位置感 */
export function setLaneOrient(doc: FlowDoc, orient: LaneOrient): FlowDoc {
  if (!hasLanes(doc)) return doc;
  const prev = getLaneOrient(doc);
  if (prev === orient) return { ...doc, laneOrient: orient };
  const nodes = doc.nodes.map((n) => {
    if (!n.lane) return n;
    return { ...n, x: n.y, y: n.x };
  });
  return {
    ...doc,
    laneOrient: orient,
    lanes: reflowLanes(doc.lanes || []),
    nodes,
  };
}

export function toggleLaneOrient(doc: FlowDoc): FlowDoc {
  return setLaneOrient(doc, getLaneOrient(doc) === "h" ? "v" : "h");
}

export function renameLane(
  doc: FlowDoc,
  laneId: string,
  label: string,
): FlowDoc {
  if (!doc.lanes?.length) return doc;
  return {
    ...doc,
    lanes: doc.lanes.map((lane) =>
      lane.id === laneId
        ? { ...lane, l: label.trim() || lane.l }
        : lane,
    ),
  };
}

export function removeLane(doc: FlowDoc, laneId: string): FlowDoc {
  if (!doc.lanes?.length) return doc;
  const orient = getLaneOrient(doc);
  const lanes = doc.lanes.filter((lane) => lane.id !== laneId);
  const nodes = doc.nodes.map((n) => {
    if (n.lane !== laneId) return n;
    const { lane: _drop, ...rest } = n;
    const old = doc.lanes!.find((l) => l.id === laneId);
    const origin=lanePosition(old,orient);
    return {...rest,x:n.x+origin.x,y:n.y+origin.y};
  });
  return {
    ...doc,
    lanes,
    nodes,
    ...(lanes.length ? { laneOrient: orient } : { laneOrient: undefined }),
  };
}

/** 启用泳道：若还没有，套用默认泳道模板结构（保留现有节点到第一泳道） */
export function enableSwimlanes(doc: FlowDoc): FlowDoc {
  if (hasLanes(doc)) return doc;
  const base = createDefaultSwimlaneDoc();
  if (!doc.nodes.length) return base;
  const firstLane = base.lanes![0]!.id;
  return {
    ...doc,
    laneOrient: "h",
    lanes: base.lanes,
    nodes: doc.nodes.map((n, i) => ({
      ...n,
      lane: firstLane,
      x: 80 + (i % 4) * 180,
      y: 40 + Math.floor(i / 4) * 56,
    })),
  };
}

export function disableSwimlanes(doc: FlowDoc): FlowDoc {
  if (!hasLanes(doc)) return doc;
  const orient = getLaneOrient(doc);
  const laneMap = new Map(doc.lanes!.map((l) => [l.id, l]));
  return {
    ...doc,
    lanes: [],
    laneOrient: undefined,
    nodes: doc.nodes.map((n) => {
      const lane = n.lane ? laneMap.get(n.lane) : undefined;
      const { lane: _drop, ...rest } = n;
      const origin=lanePosition(lane,orient);
      return {...rest,x:n.x+origin.x,y:n.y+origin.y};
    }),
  };
}

/** Fill missing ports using absolute node centres; explicit user ports win. */
export function resolveFlowEdgeHandles(doc: FlowDoc, edge: FlowEdge): {sh:string;th:string} {
 const center=(id:string)=>{
  const n=doc.nodes.find(n=>n.id===id);if(!n)return {x:0,y:0};
  const size=approxNodeSize(n.t,n.w,n.h,n.l),lane=doc.lanes?.find(l=>l.id===n.lane);
  const origin=lanePosition(lane,getLaneOrient(doc));
  return {x:n.x+size.w/2+origin.x,y:n.y+size.h/2+origin.y};
 };
 const a=center(edge.s),b=center(edge.t),dx=b.x-a.x,dy=b.y-a.y;
 const horizontal=Math.abs(dx)>=Math.abs(dy);
 return {sh:normalizeHandleId(edge.sh)||(horizontal?(dx>=0?'right':'left'):(dy>=0?'bottom':'top')),
 th:normalizeHandleId(edge.th)||(horizontal?(dx>=0?'left':'right'):(dy>=0?'top':'bottom'))};
}

/** Move the lane pool as one unit; child positions remain relative to their lanes. */
export function moveLaneGroup(doc: FlowDoc, laneId: string, position: {x:number;y:number}): FlowDoc {
  const orient=getLaneOrient(doc),anchor=doc.lanes?.find(l=>l.id===laneId);
  if(!anchor || !Number.isFinite(position.x) || !Number.isFinite(position.y))return doc;
  const origin=lanePosition(anchor,orient),dx=Math.round(position.x-origin.x),dy=Math.round(position.y-origin.y);
  if(!dx&&!dy)return doc;
  return syncLaneWaypoints(doc,{...doc,
    // Free braces annotate the lane pool without becoming clamped lane children.
    nodes:doc.nodes.map(node=>node.t==='brace'&&!doc.lanes!.some(lane=>lane.id===node.lane)
      ? {...node,x:node.x+dx,y:node.y+dy}:node),
    lanes:doc.lanes!.map(l=>({...l,
      y:l.y+(orient==='v'?dx:dy),cross:(l.cross||0)+(orient==='v'?dy:dx)
    }))});
}

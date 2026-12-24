/** 直角折线路由与拖拽（对齐 Axure / 语雀类流程图） */

export type FlowPoint = { x: number; y: number };

export type HandleSide = "top" | "bottom" | "left" | "right";

function sideOf(
  position: string | null | undefined,
): HandleSide {
  const raw = String(position || "");
  if (raw === "top" || raw === "bottom" || raw === "left" || raw === "right") {
    return raw;
  }
  return "bottom";
}

/** 从锚点沿离开方向走出一小段，避免线贴着节点 */
export function exitPoint(
  x: number,
  y: number,
  side: HandleSide,
  gap = 18,
): FlowPoint {
  if (side === "top") return { x, y: y - gap };
  if (side === "bottom") return { x, y: y + gap };
  if (side === "left") return { x: x - gap, y };
  return { x: x + gap, y };
}

/** 进入目标锚点前的外侧点 */
export function approachPoint(
  x: number,
  y: number,
  side: HandleSide,
  gap = 18,
): FlowPoint {
  if (side === "top") return { x, y: y - gap };
  if (side === "bottom") return { x, y: y + gap };
  if (side === "left") return { x: x - gap, y };
  return { x: x + gap, y };
}

function nearlySame(a: number, b: number, eps = 0.75) {
  return Math.abs(a - b) <= eps;
}

/** 相邻点若既不共线，插入拐点保证横平竖直 */
export function expandOrtho(points: FlowPoint[]): FlowPoint[] {
  if (points.length < 2) return points.map((p) => ({ ...p }));
  const out: FlowPoint[] = [{ ...points[0]! }];
  for (let i = 1; i < points.length; i++) {
    const prev = out[out.length - 1]!;
    const cur = points[i]!;
    if (nearlySame(prev.x, cur.x) || nearlySame(prev.y, cur.y)) {
      out.push({ x: cur.x, y: cur.y });
      continue;
    }
    // 水平优先再垂直（常见流程图习惯）
    out.push({ x: cur.x, y: prev.y });
    out.push({ x: cur.x, y: cur.y });
  }
  return simplifyOrtho(out);
}

/** 去掉共线中间点、重合点 */
export function simplifyOrtho(points: FlowPoint[]): FlowPoint[] {
  if (points.length <= 2) return points.map((p) => ({ ...p }));
  const cleaned: FlowPoint[] = [{ ...points[0]! }];
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!;
    const last = cleaned[cleaned.length - 1]!;
    if (nearlySame(last.x, p.x) && nearlySame(last.y, p.y)) continue;
    cleaned.push({ x: Math.round(p.x), y: Math.round(p.y) });
  }
  if (cleaned.length <= 2) return cleaned;

  const out: FlowPoint[] = [cleaned[0]!];
  for (let i = 1; i < cleaned.length - 1; i++) {
    const a = out[out.length - 1]!;
    const b = cleaned[i]!;
    const c = cleaned[i + 1]!;
    const colinearH =
      nearlySame(a.y, b.y) && nearlySame(b.y, c.y);
    const colinearV =
      nearlySame(a.x, b.x) && nearlySame(b.x, c.x);
    if (colinearH || colinearV) continue;
    out.push(b);
  }
  out.push(cleaned[cleaned.length - 1]!);
  return out;
}

export type FlowObstacle = { x: number; y: number; width: number; height: number };

/** 自动连线尊重锚点方向；同侧连接绕外侧，中间节点留出 16px 间距。 */
export function autoOrthoPoints(
  sourceX: number, sourceY: number, targetX: number, targetY: number,
  sourcePosition: HandleSide | string, targetPosition: HandleSide | string,
  obstacles: FlowObstacle[] = [],
): FlowPoint[] {
  const ss = sideOf(sourcePosition), ts = sideOf(targetPosition);
  const s = {x: sourceX, y: sourceY}, t = {x: targetX, y: targetY};
  const gap = Math.min(96, Math.max(40, Math.round(Math.hypot(t.x-s.x,t.y-s.y) * .08)));
  const a = exitPoint(s.x,s.y,ss,gap), b = approachPoint(t.x,t.y,ts,gap);
  const horizontal = ss === "left" || ss === "right";
  const facing = (ss === "right" && ts === "left" && t.x > s.x) ||
    (ss === "left" && ts === "right" && t.x < s.x) ||
    (ss === "bottom" && ts === "top" && t.y > s.y) ||
    (ss === "top" && ts === "bottom" && t.y < s.y);
  let preferred: FlowPoint[];
  if (ss === ts) {
    // 同侧锚点不能因共线而被压成直线，箭头必须从目标外侧进入。
    const outside = ss === "bottom" ? Math.max(s.y,t.y)+gap :
      ss === "top" ? Math.min(s.y,t.y)-gap :
      ss === "right" ? Math.max(s.x,t.x)+gap : Math.min(s.x,t.x)-gap;
    preferred = horizontal ? [s,{x:outside,y:s.y},{x:outside,y:t.y},t] :
      [s,{x:s.x,y:outside},{x:t.x,y:outside},t];
  } else if (facing && Math.abs(horizontal ? s.y-t.y : s.x-t.x) <= 8) {
    preferred = [s,horizontal ? {x:t.x,y:s.y} : {x:s.x,y:t.y}];
  } else if (facing) {
    const mid = horizontal ? (s.x+t.x)/2 : (s.y+t.y)/2;
    preferred = horizontal ? [s,{x:mid,y:s.y},{x:mid,y:t.y},t] :
      [s,{x:s.x,y:mid},{x:t.x,y:mid},t];
  } else if (horizontal !== (ts === "left" || ts === "right")) {
    // 垂直锚点接水平锚点时先尝试一个直角，不插入多余的出口台阶。
    preferred = horizontal ? [s,{x:t.x,y:s.y},t] : [s,{x:s.x,y:t.y},t];
  } else {
    preferred = [s,a,{x:b.x,y:a.y},b,t];
  }
  const boxes = obstacles.map(r=>({left:r.x-16,right:r.x+r.width+16,top:r.y-16,bottom:r.y+r.height+16}));
  const contains = (r:typeof boxes[number],p:FlowPoint) => p.x>=r.left && p.x<=r.right && p.y>=r.top && p.y<=r.bottom;
  const outward = (from:FlowPoint,to:FlowPoint,side:HandleSide) => side === "right" ? to.x>from.x :
    side === "left" ? to.x<from.x : side === "bottom" ? to.y>from.y : to.y<from.y;
  const clear = (points:FlowPoint[]) => points.length>=2 &&
    outward(points[0]!,points[1]!,ss) && outward(points[points.length-1]!,points[points.length-2]!,ts) &&
    (ss !== ts || (Math.hypot(points[1]!.x-s.x,points[1]!.y-s.y)>=32 &&
      Math.hypot(points[points.length-2]!.x-t.x,points[points.length-2]!.y-t.y)>=32)) &&
    points.slice(1).every((q,i)=>{
    const p=points[i]!;
    return boxes.every(r=>{
      if ((i===0 && contains(r,s)) || (i===points.length-2 && contains(r,t))) return true;
      if (p.x===q.x) return !(p.x>r.left && p.x<r.right && Math.max(p.y,q.y)>r.top && Math.min(p.y,q.y)<r.bottom);
      return !(p.y>r.top && p.y<r.bottom && Math.max(p.x,q.x)>r.left && Math.min(p.x,q.x)<r.right);
    });
  });
  preferred=simplifyOrtho(preferred);
  if (clear(preferred)) return preferred;
  const candidates:FlowPoint[][]=[];
  const xs=new Set([a.x,b.x,Math.min(s.x,t.x)-gap,Math.max(s.x,t.x)+gap,...boxes.flatMap(r=>[r.left,r.right])]);
  const ys=new Set([a.y,b.y,Math.min(s.y,t.y)-gap,Math.max(s.y,t.y)+gap,...boxes.flatMap(r=>[r.top,r.bottom])]);
  for (const x of xs) candidates.push([s,a,{x,y:a.y},{x,y:b.y},b,t]);
  for (const y of ys) candidates.push([s,a,{x:a.x,y},{x:b.x,y},b,t]);
  const score=(points:FlowPoint[])=>points.slice(1).reduce((sum,p,i)=>sum+Math.abs(p.x-points[i]!.x)+Math.abs(p.y-points[i]!.y),points.length*12);
  return candidates.map(simplifyOrtho).filter(clear).sort((p,q)=>score(p)-score(q))[0] || preferred;
}

/** 完整折线点：起止 + 用户折点（或自动路由） */
export function buildOrthoPoints(
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  sourcePosition: HandleSide | string,
  targetPosition: HandleSide | string,
  waypoints?: FlowPoint[] | null,
  obstacles: FlowObstacle[] = [],
): FlowPoint[] {
  if (waypoints && waypoints.length) {
    return expandOrtho([
      { x: sourceX, y: sourceY },
      ...waypoints.map((p) => ({ x: p.x, y: p.y })),
      { x: targetX, y: targetY },
    ]);
  }
  return autoOrthoPoints(
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    obstacles,
  );
}

export function pointsToPath(points: FlowPoint[]): string {
  if (!points.length) return "";
  const [first, ...rest] = points;
  return (
    `M ${first!.x} ${first!.y} ` +
    rest.map((p) => `L ${p.x} ${p.y}`).join(" ")
  );
}

/**
 * 根据折线最后一段生成以终点为尖端的对称箭头。
 * 直接画在同一 SVG 坐标系中，避免 marker viewBox/refX 在缩放时产生偏移。
 */
export function arrowHeadPolygon(
  points: FlowPoint[],
  length = 10,
  halfWidth = 4.5,
): FlowPoint[] {
  if (points.length < 2) return [];
  const tip = points[points.length - 1]!;
  let before: FlowPoint | undefined;
  for (let i = points.length - 2; i >= 0; i -= 1) {
    const candidate = points[i]!;
    if (!nearlySame(candidate.x, tip.x) || !nearlySame(candidate.y, tip.y)) {
      before = candidate;
      break;
    }
  }
  if (!before) return [];
  const dx = tip.x - before.x;
  const dy = tip.y - before.y;
  const distance = Math.hypot(dx, dy);
  if (!distance) return [];
  const ux = dx / distance;
  const uy = dy / distance;
  const baseX = tip.x - ux * length;
  const baseY = tip.y - uy * length;
  const px = -uy * halfWidth;
  const py = ux * halfWidth;
  return [
    { x: tip.x, y: tip.y },
    { x: baseX + px, y: baseY + py },
    { x: baseX - px, y: baseY - py },
  ];
}

export function pathLabelCenter(points: FlowPoint[]): FlowPoint {
  if (!points.length) return { x: 0, y: 0 };
  if (points.length === 1) return { ...points[0]! };
  // 取最长一段的中点，文字更稳
  let best = 0;
  let bi = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const len = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    if (len > best) {
      best = len;
      bi = i;
    }
  }
  const a = points[bi]!;
  const b = points[bi + 1]!;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export type OrthoSegment = {
  index: number;
  from: FlowPoint;
  to: FlowPoint;
  mid: FlowPoint;
  horizontal: boolean;
};

export function listSegments(points: FlowPoint[]): OrthoSegment[] {
  const segs: OrthoSegment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i]!;
    const to = points[i + 1]!;
    const horizontal = nearlySame(from.y, to.y);
    const len = horizontal
      ? Math.abs(from.x - to.x)
      : Math.abs(from.y - to.y);
    if (len < 8) continue;
    segs.push({
      index: i,
      from,
      to,
      mid: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
      horizontal,
    });
  }
  return segs;
}

/**
 * 拖动某一段：水平段改 Y，竖直段改 X（起终点锁定）。
 * 若整段就是源→目标，则插入折点形成「几」字形。
 */
export function dragOrthoSegment(
  points: FlowPoint[],
  segmentIndex: number,
  pointer: FlowPoint,
): FlowPoint[] {
  if (points.length < 2) return points;
  const n = points.length;
  const i = segmentIndex;
  if (i < 0 || i >= n - 1) return points;

  let pts = points.map((p) => ({ ...p }));
  const a = pts[i]!;
  const b = pts[i + 1]!;
  const horizontal = nearlySame(a.y, b.y);
  const lockStart = i === 0;
  const lockEnd = i + 1 === n - 1;

  if (horizontal) {
    const y = Math.round(pointer.y);
    if (lockStart && lockEnd) {
      const midX = Math.round((a.x + b.x) / 2);
      pts = [
        { ...a },
        { x: midX, y: a.y },
        { x: midX, y },
        { x: b.x, y },
        { ...b },
      ];
    } else {
      if (!lockStart) pts[i] = { ...a, y };
      if (!lockEnd) pts[i + 1] = { ...b, y };
      // 只有一端能动时，保证仍是水平：把自由端对齐
      if (lockStart && !lockEnd) pts[i + 1] = { ...pts[i + 1]!, y };
      if (!lockStart && lockEnd) pts[i] = { ...pts[i]!, y };
    }
  } else {
    const x = Math.round(pointer.x);
    if (lockStart && lockEnd) {
      const midY = Math.round((a.y + b.y) / 2);
      pts = [
        { ...a },
        { x: a.x, y: midY },
        { x, y: midY },
        { x, y: b.y },
        { ...b },
      ];
    } else {
      if (!lockStart) pts[i] = { ...a, x };
      if (!lockEnd) pts[i + 1] = { ...b, x };
      if (lockStart && !lockEnd) pts[i + 1] = { ...pts[i + 1]!, x };
      if (!lockStart && lockEnd) pts[i] = { ...pts[i]!, x };
    }
  }

  // 起终点始终钉死
  pts[0] = { ...points[0]! };
  pts[pts.length - 1] = { ...points[points.length - 1]! };
  return simplifyOrtho(pts);
}

/** 完整点列 → 仅中间折点（持久化） */
export function toWaypoints(points: FlowPoint[]): FlowPoint[] {
  if (points.length <= 2) return [];
  return points.slice(1, -1).map((p) => ({
    x: Math.round(p.x),
    y: Math.round(p.y),
  }));
}

export function parseWaypoints(raw: unknown): FlowPoint[] | undefined {
  if (!Array.isArray(raw) || !raw.length) return undefined;
  const pts = raw
    .map((p) => {
      if (!p || typeof p !== "object") return null;
      const x = Number((p as FlowPoint).x);
      const y = Number((p as FlowPoint).y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      return { x: Math.round(x), y: Math.round(y) };
    })
    .filter((p): p is FlowPoint => Boolean(p));
  return pts.length ? pts : undefined;
}

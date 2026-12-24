export type CanvasPageStatus = 'queued' | 'generating' | 'validating' | 'ready' | 'saved' | 'failed' | 'cancelled';
export type CanvasPage = {
    id: string;
    scopeId: string;
    surfaceId: string;
    previousSurfaceId?:string;
    /** New navigation entries may share the existing complete authored HTML. */
    sourceDocumentId?:string;
    title: string;
    agent: string;
    renderMode?:'html';unbound?:boolean;empty?:boolean;operation?:'create'|'modify';
    sessionReadyAt?:number;turnStartedAt?:number;firstProgressAt?:number;progressPhase?:string;previewPublishedAt?:number;firstTokenAt?:number;connectionAt?:number;attempts?:number;firstComponentAt?:number;generationEndedAt?:number;validationEndedAt?:number;
    model?: string;
    platform: 'web' | 'mobile';
    status: CanvasPageStatus;
    html: string;
    fragment?:string;
    revision: number;
    error?: string;
    lastAttemptError?:string;
    startedAt?: number;
    endedAt?: number;
};
export type CanvasRun = {
    executionMode?:'single-session';
    id: string;
    projectId: string;
    threadId?:string;
    resumeCount?:number;
    status: 'running' | 'validating' | 'saved' | 'failed' | 'cancelled';
    brief: string;
    pages: CanvasPage[];
    concurrency: number;
    baseRevision: number;
    bindingRevision: number;
    createdAt: number;
    updatedAt: number;
    error?: string;
    peakActive: number;
};
export type DrawRect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export type DrawUnit = {
    id: string;
    signature: string;
    label: string;
    rect: DrawRect;
};
export type DrawTask = DrawUnit & {
    key: string;
    pageId: string;
    version: number;
    dependencies: string[];
    status: 'queued' | 'drawing' | 'done' | 'superseded';
    worker?: number;
    startedAt?: number;
    duration: number;
};
/** New snapshots replace waiting work for that page; work in other pages is independent. */
export function enqueueDrawing(tasks: DrawTask[], pageId: string, version: number, units: DrawUnit[]): DrawTask[] {
    if (tasks.some(t => t.pageId === pageId && t.version > version))
        return tasks;
    const previous = new Map(tasks.filter(t => t.pageId === pageId && t.status === 'done').map(t => [t.id, t.signature]));
    const next = tasks.map(t => t.pageId === pageId && t.version !== version && t.status !== 'done' ? { ...t, status: 'superseded' as const } : t);
    let preceding = '';
    for (const [i, unit] of units.entries()) {
        const key = `${pageId}:${version}:${unit.id}`;
        if (next.some(t => t.key === key)) { preceding=key; continue; }
        next.push({ ...unit, key, pageId, version, dependencies: preceding ? [preceding] : [], status: previous.get(unit.id) === unit.signature ? 'done' : 'queued', duration: i ? 120 : 100 });
        preceding=key;
    }
    return next.slice(-600);
}
export function advanceDrawing(tasks: DrawTask[], now: number, workers = 3, skip = false): DrawTask[] {
    let next = tasks.map(t => t.status === 'drawing' && now - (t.startedAt || 0) >= t.duration || skip && ['queued', 'drawing'].includes(t.status) ? { ...t, status: 'done' as const } : t);
    if (skip)
        return next;
    const done = new Set(next.filter(t => t.status === 'done' || t.status === 'superseded').map(t => t.key));
    const occupied = new Set(next.filter(t => t.status === 'drawing').map(t => t.worker));
    const busyPages = new Set(next.filter(t => t.status === 'drawing').map(t => t.pageId));
    const waiting = next.filter(t => t.status === 'queued' && t.dependencies.every(id => done.has(id)));
    waiting.sort((a, b) => Number(busyPages.has(a.pageId)) - Number(busyPages.has(b.pageId)));
    for (const worker of Array.from({ length: Math.min(3, Math.max(1, workers)) }, (_, i) => i + 1)) {
        if (occupied.has(worker))
            continue;
        const t = waiting.shift();
        if (!t)
            break;
        next = next.map(n => n.key === t.key ? { ...n, status: 'drawing', worker, startedAt: now } : n);
    }
    return next;
}
export function completedDrawUnits(tasks: DrawTask[], pageId: string, version: number) { return tasks.filter(t => t.pageId === pageId && t.version === version && t.status === 'done').map(t => t.id); }

export function pageDrawingComplete(tasks:DrawTask[],pageId:string,version:number):boolean {
 const current=tasks.filter(task=>task.pageId===pageId&&task.version===version&&task.status!=='superseded');
 return current.some(task=>task.id==='root')&&current.every(task=>task.status==='done');
}


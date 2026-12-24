import { getDb } from './db.js';
import { commitLocalDocumentMutation } from './documentMutation.js';
import { updateChatRun } from './chatRuns.js';
import { writeProjectDocumentMirror } from './documents.js';
import type { CanvasRun } from '../../shared/prototypeCanvas.js';
/** A crash cannot leave accepted pages paired with a still-running canvas snapshot. */
export function commitCanvasMutation(input: Parameters<typeof commitLocalDocumentMutation>[0], run: CanvasRun) {
    const database = input.database || getDb();
    const saved: CanvasRun = { ...run, status: 'saved', updatedAt: Date.now(), pages: run.pages.map(page => ({ ...page, status: 'saved' })) };
    const result = database.transaction(() => {
        const committed = commitLocalDocumentMutation({ ...input, database, writeMirrors: false });
        const updated = database.prepare('UPDATE prototype_canvas_runs SET state_json=?,updated_at=? WHERE id=? AND project_id=?').run(JSON.stringify(saved), saved.updatedAt, run.id, run.projectId);
        if (updated.changes !== 1)
            throw Error('画布任务状态丢失，已撤销整批保存');
        updateChatRun(run.id, { status: 'succeeded', deliveryStatus: 'delivered', failureMessage: '' }, database);
        return committed;
    })();
    if (input.writeMirrors !== false)
        for (const document of result.documents) {
            if (document.unchanged)
                continue;
            try {
                writeProjectDocumentMirror(input.projectId, document.type, document.content, { revision: document.revision, actorId: input.userId, reason: 'parallel-canvas-write' });
            }
            catch (error) {
                console.warn('[prototype-canvas] mirror write failed', error);
            }
        }
    return result;
}

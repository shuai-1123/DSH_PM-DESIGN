"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.commitCanvasMutation = commitCanvasMutation;
var db_js_1 = require("./db.js");
var documentMutation_js_1 = require("./documentMutation.js");
var chatRuns_js_1 = require("./chatRuns.js");
var documents_js_1 = require("./documents.js");
/** A crash cannot leave accepted pages paired with a still-running canvas snapshot. */
function commitCanvasMutation(input, run) {
    var database = input.database || (0, db_js_1.getDb)();
    var saved = __assign(__assign({}, run), { status: 'saved', updatedAt: Date.now(), pages: run.pages.map(function (page) { return (__assign(__assign({}, page), { status: 'saved' })); }) });
    var result = database.transaction(function () {
        var committed = (0, documentMutation_js_1.commitLocalDocumentMutation)(__assign(__assign({}, input), { database: database, writeMirrors: false }));
        var updated = database.prepare('UPDATE prototype_canvas_runs SET state_json=?,updated_at=? WHERE id=? AND project_id=?').run(JSON.stringify(saved), saved.updatedAt, run.id, run.projectId);
        if (updated.changes !== 1)
            throw Error('画布任务状态丢失，已撤销整批保存');
        (0, chatRuns_js_1.updateChatRun)(run.id, { status: 'succeeded', deliveryStatus: 'delivered', failureMessage: '' }, database);
        return committed;
    })();
    if (input.writeMirrors !== false)
        for (var _i = 0, _a = result.documents; _i < _a.length; _i++) {
            var document_1 = _a[_i];
            if (document_1.unchanged)
                continue;
            try {
                (0, documents_js_1.writeProjectDocumentMirror)(input.projectId, document_1.type, document_1.content, { revision: document_1.revision, actorId: input.userId, reason: 'parallel-canvas-write' });
            }
            catch (error) {
                console.warn('[prototype-canvas] mirror write failed', error);
            }
        }
    return result;
}

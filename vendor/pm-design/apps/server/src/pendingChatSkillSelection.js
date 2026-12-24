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
exports.recoverPendingChatSkillSelection = recoverPendingChatSkillSelection;
var pendingSkillSelection_js_1 = require("../../shared/pendingSkillSelection.js");
/** Recover only the current user's latest task in this exact project/thread. */
function recoverPendingChatSkillSelection(db, projectId, userId, threadId) {
    var run = db.prepare("SELECT id,status,agent FROM chat_runs WHERE project_id=? AND user_id=? AND COALESCE(thread_id,'')=? ORDER BY started_at DESC,rowid DESC LIMIT 1").get(projectId, userId, threadId);
    if (!run || run.status !== 'succeeded')
        return null;
    var row = db.prepare("SELECT payload_json FROM chat_run_events WHERE run_id=? AND event_type='skill_selection_required' ORDER BY sequence DESC LIMIT 1").get(run.id);
    if (!row)
        return null;
    try {
        var choice = JSON.parse(row.payload_json);
        if (!choice.anchorMessageId) {
            var assistant = db.prepare("SELECT payload_json FROM chat_run_events WHERE run_id=? AND event_type='assistant_message' ORDER BY sequence DESC LIMIT 1").get(run.id);
            if (assistant)
                choice.anchorMessageId = JSON.parse(assistant.payload_json).id;
        }
        return (0, pendingSkillSelection_js_1.pendingSkillSelection)(__assign(__assign({}, choice), { runId: run.id, agent: run.agent }));
    }
    catch (_a) {
        return null;
    }
}

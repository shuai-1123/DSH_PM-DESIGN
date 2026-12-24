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
exports.pendingSkillSelection = pendingSkillSelection;
function pendingSkillSelection(value) {
    if (!value || typeof value !== 'object')
        return null;
    var v = value;
    if (!['requirements', 'prd', 'prototype', 'prd_review'].includes(String(v.kind)) || typeof v.message !== 'string' || !v.message.trim())
        return null;
    return __assign(__assign({ id: String(v.runId || v.id || '') }, (typeof v.anchorMessageId === 'string' && v.anchorMessageId ? { anchorMessageId: v.anchorMessageId } : {})), { kind: v.kind, message: v.message, interactionMode: v.interactionMode === 'modify' ? 'modify' : 'chat', agent: typeof v.agent === 'string' ? v.agent : '' });
}

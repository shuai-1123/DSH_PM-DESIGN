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
exports.prototypeCanvasContext = prototypeCanvasContext;
var db_js_1 = require("./db.js");
var documents_js_1 = require("./documents.js");
var scopeBindings_js_1 = require("./scopeBindings.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
function prototypeCanvasContext(projectId, threadId, extra) {
    var _a, _b, _c, _d;
    if (extra === void 0) { extra = {}; }
    var db = (0, db_js_1.getDb)();
    var directory = (0, scopeBindings_js_1.parseBindingsJson)(((_a = db.prepare('SELECT bindings_json FROM scope_bindings WHERE project_id=?').get(projectId)) === null || _a === void 0 ? void 0 : _a.bindings_json) || '[]');
    var html = ((_b = (0, documents_js_1.getDocument)(projectId, 'prototype')) === null || _b === void 0 ? void 0 : _b.content) || '';
    return JSON.stringify({ project: db.prepare('SELECT name,description FROM projects WHERE id=?').get(projectId), requirements: ((_c = (0, documents_js_1.getDocument)(projectId, 'requirements')) === null || _c === void 0 ? void 0 : _c.content) || '', prd: ((_d = (0, documents_js_1.getDocument)(projectId, 'prd')) === null || _d === void 0 ? void 0 : _d.content) || '', pages: (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(html).map(function (surface) { return (__assign({ id: surface.id, title: surface.title, scope: surface.scope, kind: surface.kind, parentScreenId: surface.parentScreenId }, directory.bindings.find(function (binding) { return binding.surfaceId === surface.id; }))); }), directory: directory, currentThreadId: threadId, conversations: db.prepare("SELECT m.thread_id AS threadId,t.scope_id AS scopeId,t.scope_title AS scopeTitle,m.role,m.content FROM chat_messages m LEFT JOIN chat_threads t ON t.id=m.thread_id AND t.project_id=m.project_id WHERE m.project_id=? AND (?='' OR m.thread_id=?) ORDER BY m.created_at,m.id").all(projectId, threadId, threadId), currentTurn: extra });
}

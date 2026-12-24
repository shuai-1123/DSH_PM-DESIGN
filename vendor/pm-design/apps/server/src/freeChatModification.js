"use strict";
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.freeChatModificationPlan = freeChatModificationPlan;
/** AI selects identities; the host checks membership and constructs the internal plan. */
function freeChatModificationPlan(task, message, candidates, autonomous) {
    var _a;
    if (autonomous === void 0) { autonomous = false; }
    if (autonomous && ['generate', 'modify'].includes(task.action) && task.documents.length && task.documents.every(function (kind) { return kind === 'prd' || kind === 'prototype'; })) {
        var selected_1 = candidates.filter(function (candidate) { var _a; return (_a = task.scopeIds) === null || _a === void 0 ? void 0 : _a.includes(candidate.scopeId); });
        return { scopes: __spreadArray([], new Set(selected_1.map(function (candidate) { return candidate.title; })), true), prototypeSurfaceIds: [], changeTarget: task.documents.includes('prd') && task.documents.includes('prototype') ? 'both' : task.documents.includes('prd') ? 'prd_only' : 'prototype_only', generationMode: 'free', userIntent: message };
    }
    if (!['generate', 'modify'].includes(task.action) || task.documents.length !== 1 || !['prd', 'prototype'].includes(task.documents[0]))
        return null;
    if (!((_a = task.scopeIds) === null || _a === void 0 ? void 0 : _a.length))
        return null;
    var selected = task.scopeIds.map(function (id) { return candidates.find(function (c) { return c.scopeId === id; }); });
    if (selected.some(function (c) { return !c; }) || new Set(task.scopeIds).size !== task.scopeIds.length)
        return null;
    var scopes = __spreadArray([], new Set(selected.map(function (c) { return c.title; })), true);
    return { scopes: scopes, prototypeSurfaceIds: task.documents[0] === 'prototype' ? selected.map(function (c) { return c.surfaceId; }).filter(function (id) { return Boolean(id); }) : [], changeTarget: task.documents[0] === 'prd' ? 'prd_only' : 'prototype_only', generationMode: 'free', userIntent: message + '\n【自由对话修改】根据完整对话和当前文档直接完成本轮修改，自行判断实现步骤。不要求填写修改表单，不输出 question-form；必要信息缺失时用普通对话询问，不编造业务口径。' };
}

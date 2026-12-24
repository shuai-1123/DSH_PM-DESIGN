"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseRequestModel = parseRequestModel;
exports.withRequestModel = withRequestModel;
exports.requestModelFor = requestModelFor;
var node_async_hooks_1 = require("node:async_hooks");
var context = new node_async_hooks_1.AsyncLocalStorage();
function parseRequestModel(value) {
    if (value === undefined || value === null || value === '')
        return undefined;
    if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_./:+-]{0,199}$/.test(value.trim()))
        throw new Error('模型 ID 无效');
    return value.trim();
}
function withRequestModel(agent, model, fn) { return context.run({ agent: agent, model: model }, fn); }
function requestModelFor(agent) { var current = context.getStore(); return (current === null || current === void 0 ? void 0 : current.agent) === agent ? current.model : undefined; }

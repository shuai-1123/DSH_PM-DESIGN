"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentXiaopAgentRequest = exports.xiaopAgentRequest = void 0;
var node_async_hooks_1 = require("node:async_hooks");
var context = new node_async_hooks_1.AsyncLocalStorage();
var xiaopAgentRequest = function (req, _res, next) { return context.run(req, next); };
exports.xiaopAgentRequest = xiaopAgentRequest;
var currentXiaopAgentRequest = function () { return context.getStore(); };
exports.currentXiaopAgentRequest = currentXiaopAgentRequest;

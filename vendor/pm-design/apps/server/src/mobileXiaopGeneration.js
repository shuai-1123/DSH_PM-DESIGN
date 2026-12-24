"use strict";
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __await = (this && this.__await) || function (v) { return this instanceof __await ? (this.v = v, this) : new __await(v); }
var __asyncGenerator = (this && this.__asyncGenerator) || function (thisArg, _arguments, generator) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var g = generator.apply(thisArg, _arguments || []), i, q = [];
    return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function () { return this; }, i;
    function awaitReturn(f) { return function (v) { return Promise.resolve(v).then(f, reject); }; }
    function verb(n, f) { if (g[n]) { i[n] = function (v) { return new Promise(function (a, b) { q.push([n, v, a, b]) > 1 || resume(n, v); }); }; if (f) i[n] = f(i[n]); } }
    function resume(n, v) { try { step(g[n](v)); } catch (e) { settle(q[0][3], e); } }
    function step(r) { r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r); }
    function fulfill(value) { resume("next", value); }
    function reject(value) { resume("throw", value); }
    function settle(f, v) { if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mobileXiaopGeneration = mobileXiaopGeneration;
var xiaopMeteredTurn_js_1 = require("./xiaopMeteredTurn.js");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var xiaopIsolation_js_1 = require("./xiaopIsolation.js");
function mobileXiaopGeneration(prompt, signal, timeoutMs) {
    return __asyncGenerator(this, arguments, function mobileXiaopGeneration_1() {
        var controller, abort, timer, queue, wake, done, content, failure, push, bridge, task;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    controller = new AbortController(), abort = function () { return controller.abort(); };
                    signal === null || signal === void 0 ? void 0 : signal.addEventListener('abort', abort, { once: true });
                    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
                        abort();
                    timer = setTimeout(abort, timeoutMs || 600000), queue = [];
                    done = false, content = '';
                    push = function (event) { queue.push(event); wake === null || wake === void 0 ? void 0 : wake(); };
                    bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
                    if (!bridge) {
                        clearTimeout(timer);
                        signal === null || signal === void 0 ? void 0 : signal.removeEventListener('abort', abort);
                        throw new Error('移动端 AI 需要有效团队上下文');
                    }
                    task = (0, xiaopMeteredTurn_js_1.meteredXiaopTurn)({ owner: (0, xiaopIsolation_js_1.fingerprint)([bridge.base, bridge.user.id]), userId: bridge.user.id, conversationId: bridge.threadId, purpose: 'generation' }, [[{ role: 'user', content: prompt }], [], controller.signal, function (text) { return push({ type: 'delta', text: text }); }, undefined, function (text) { return push({ type: 'thinking', text: text }); }]).then(function (result) { content = result.content; }, function (error) { failure = error; }).finally(function () { done = true; wake === null || wake === void 0 ? void 0 : wake(); });
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, , 13, 15]);
                    _a.label = 2;
                case 2:
                    if (!(!done || queue.length)) return [3 /*break*/, 8];
                    if (!queue.length) return [3 /*break*/, 5];
                    return [4 /*yield*/, __await(queue.shift())];
                case 3: return [4 /*yield*/, _a.sent()];
                case 4:
                    _a.sent();
                    return [3 /*break*/, 7];
                case 5: return [4 /*yield*/, __await(new Promise(function (resolve) { wake = resolve; }))];
                case 6:
                    _a.sent();
                    _a.label = 7;
                case 7: return [3 /*break*/, 2];
                case 8:
                    if (failure)
                        throw failure;
                    return [4 /*yield*/, __await({ type: 'artifact', content: content })];
                case 9: return [4 /*yield*/, _a.sent()];
                case 10:
                    _a.sent();
                    return [4 /*yield*/, __await({ type: 'end', mode: 'hermes' })];
                case 11: return [4 /*yield*/, _a.sent()];
                case 12:
                    _a.sent();
                    return [3 /*break*/, 15];
                case 13:
                    controller.abort();
                    return [4 /*yield*/, __await(task)];
                case 14:
                    _a.sent();
                    clearTimeout(timer);
                    signal === null || signal === void 0 ? void 0 : signal.removeEventListener('abort', abort);
                    return [7 /*endfinally*/];
                case 15: return [2 /*return*/];
            }
        });
    });
}

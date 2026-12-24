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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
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
exports.meteredGeneration = meteredGeneration;
var xiaopUsage_js_1 = require("./xiaopUsage.js");
/** Each invocation (including repair) is a separate upstream attempt. */
function meteredGeneration(input) {
    return __asyncGenerator(this, arguments, function meteredGeneration_1() {
        var owner, id, output, status, hadError, record, _loop_1, _a, _b, _c, e_1_1;
        var _d, e_1, _e, _f;
        var _g;
        return __generator(this, function (_h) {
            switch (_h.label) {
                case 0:
                    owner = input.userId;
                    output = 0;
                    status = 'error';
                    hadError = false;
                    record = function (fn) { try {
                        fn();
                    }
                    catch (_a) {
                        console.warn('[usage] generation telemetry could not be persisted');
                    } };
                    record(function () { id = input.store.start({ owner: owner, userId: input.userId, runId: input.runId, purpose: 'generation' }); input.store.request(owner, id, input.model, Math.ceil((0, xiaopUsage_js_1.tokenWeight)(input.prompt))); });
                    _h.label = 1;
                case 1:
                    _h.trys.push([1, , 15, 16]);
                    _h.label = 2;
                case 2:
                    _h.trys.push([2, 8, 9, 14]);
                    _loop_1 = function () {
                        var event_1;
                        return __generator(this, function (_j) {
                            switch (_j.label) {
                                case 0:
                                    _f = _c.value;
                                    _a = false;
                                    event_1 = _f;
                                    if (event_1.type === 'delta' || event_1.type === 'thinking')
                                        output += (0, xiaopUsage_js_1.tokenWeight)(event_1.text);
                                    if (event_1.type === 'error')
                                        hadError = true;
                                    if (event_1.type === 'usage' && id)
                                        record(function () { input.store.request(owner, id, event_1.model, Math.ceil((0, xiaopUsage_js_1.tokenWeight)(input.prompt))); input.store.report(owner, id, event_1.usage); });
                                    return [4 /*yield*/, __await(event_1)];
                                case 1: return [4 /*yield*/, _j.sent()];
                                case 2:
                                    _j.sent();
                                    return [2 /*return*/];
                            }
                        });
                    };
                    _a = true, _b = __asyncValues(input.generate());
                    _h.label = 3;
                case 3: return [4 /*yield*/, __await(_b.next())];
                case 4:
                    if (!(_c = _h.sent(), _d = _c.done, !_d)) return [3 /*break*/, 7];
                    return [5 /*yield**/, _loop_1()];
                case 5:
                    _h.sent();
                    _h.label = 6;
                case 6:
                    _a = true;
                    return [3 /*break*/, 3];
                case 7: return [3 /*break*/, 14];
                case 8:
                    e_1_1 = _h.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 14];
                case 9:
                    _h.trys.push([9, , 12, 13]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 11];
                    return [4 /*yield*/, __await(_e.call(_b))];
                case 10:
                    _h.sent();
                    _h.label = 11;
                case 11: return [3 /*break*/, 13];
                case 12:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 13: return [7 /*endfinally*/];
                case 14:
                    status = hadError ? 'error' : 'success';
                    return [3 /*break*/, 16];
                case 15:
                    if ((_g = input.signal) === null || _g === void 0 ? void 0 : _g.aborted)
                        status = 'aborted';
                    if (id)
                        record(function () { return input.store.finish(owner, id, status, Math.ceil(output)); });
                    return [7 /*endfinally*/];
                case 16: return [2 /*return*/];
            }
        });
    });
}

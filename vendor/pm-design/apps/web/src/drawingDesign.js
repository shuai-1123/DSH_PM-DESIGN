"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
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
exports.addDrawingToDesign = addDrawingToDesign;
var drawings_1 = require("../../shared/drawings");
/** Append via the existing versioned bindings API, shared by personal and team editions. */
function addDrawingToDesign(input, request, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var title, pageContent, path, _loop_1, attempt, state_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    title = (0, drawings_1.drawingName)(input.name), pageContent = (0, drawings_1.validateDrawingSource)(input.kind, input.source);
                    path = "/api/projects/".concat(encodeURIComponent(input.projectId), "/scope-bindings");
                    _loop_1 = function (attempt) {
                        var current, existing, binding, ids, navOrder, saved, inserted, error_1;
                        return __generator(this, function (_b) {
                            switch (_b.label) {
                                case 0:
                                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                                    return [4 /*yield*/, request(path, { signal: signal })];
                                case 1:
                                    current = _b.sent();
                                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                                    existing = current.bindings.find(function (b) { return b.scopeId === input.scopeId; });
                                    if (existing) {
                                        assertDrawingPageKind(existing, input.kind);
                                        return [2 /*return*/, { value: input.scopeId }];
                                    }
                                    binding = { scopeId: input.scopeId, title: title, pageKind: input.kind, pageContent: pageContent, manual: true, source: 'manual', assetKey: "manual:".concat(input.scopeId) };
                                    ids = new Set(current.bindings.map(function (b) { return b.scopeId; }));
                                    navOrder = __spreadArray(__spreadArray([], new Set(__spreadArray(__spreadArray([], (current.navOrder || []).filter(function (id) { return ids.has(id); }), true), ids, true)), true), [input.scopeId], false);
                                    _b.label = 2;
                                case 2:
                                    _b.trys.push([2, 4, , 5]);
                                    return [4 /*yield*/, request(path, { method: 'PUT', signal: signal, body: JSON.stringify({ revision: current.revision, bindings: __spreadArray(__spreadArray([], current.bindings, true), [binding], false), navOrder: navOrder }) })];
                                case 3:
                                    saved = _b.sent();
                                    inserted = saved.bindings.find(function (b) { return b.scopeId === input.scopeId; });
                                    if (!inserted)
                                        throw new Error('设计未返回新增页面，请重试');
                                    assertDrawingPageKind(inserted, input.kind);
                                    return [2 /*return*/, { value: input.scopeId }];
                                case 4:
                                    error_1 = _b.sent();
                                    if (error_1.status !== 409 || attempt === 2)
                                        throw error_1;
                                    return [3 /*break*/, 5];
                                case 5: return [2 /*return*/];
                            }
                        });
                    };
                    attempt = 0;
                    _a.label = 1;
                case 1:
                    if (!(attempt < 3)) return [3 /*break*/, 4];
                    return [5 /*yield**/, _loop_1(attempt)];
                case 2:
                    state_1 = _a.sent();
                    if (typeof state_1 === "object")
                        return [2 /*return*/, state_1.value];
                    _a.label = 3;
                case 3:
                    attempt++;
                    return [3 /*break*/, 1];
                case 4: throw new Error('设计正在被更新，请稍后重试');
            }
        });
    });
}
function assertDrawingPageKind(binding, kind) { if (binding.pageKind !== kind)
    throw new Error('当前服务未保留图稿页面类型，请更新或重启 PM Design 后重试；图稿内容已保留。'); }

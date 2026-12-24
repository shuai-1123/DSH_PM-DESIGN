"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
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
exports.ExecutionClarificationError = void 0;
exports.parseExecutionImpactPlan = parseExecutionImpactPlan;
exports.readExecutionImpactPlan = readExecutionImpactPlan;
exports.hasAttemptedImpactExecution = hasAttemptedImpactExecution;
exports.runImpactExecution = runImpactExecution;
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var prototypeWorkspace_js_1 = require("./prototypeWorkspace.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeInteractionTargets_js_1 = require("./prototypeInteractionTargets.js");
var prototypeInteractionPlan_js_1 = require("./prototypeInteractionPlan.js");
var strings = function (v, max) {
    if (max === void 0) { max = 128; }
    return Array.isArray(v) && v.length <= max && v.every(function (x) { return typeof x === 'string' && x.trim() && x.length <= 4000; }) && new Set(v).size === v.length;
};
var ExecutionClarificationError = /** @class */ (function (_super) {
    __extends(ExecutionClarificationError, _super);
    function ExecutionClarificationError(questions) {
        var _this = _super.call(this, '需要确认业务口径') || this;
        _this.questions = questions;
        _this.name = 'ExecutionClarificationError';
        return _this;
    }
    return ExecutionClarificationError;
}(Error));
exports.ExecutionClarificationError = ExecutionClarificationError;
function parseExecutionImpactPlan(raw, w) {
    if (Buffer.byteLength(raw) > 65536)
        throw Error('执行计划超过大小限制');
    var p = JSON.parse(raw);
    if ((p === null || p === void 0 ? void 0 : p.version) !== 1 || !['execute', 'needs_planning', 'needs_clarification'].includes(p.decision) || typeof p.summary !== 'string' || !p.summary.trim() || p.summary.length > 4000 || typeof p.changesBusinessRules !== 'boolean' || !strings(p.targets) || !strings(p.readOnlyReferences) || !strings(p.unresolvedQuestions, 32) || !strings(p.checks, 64) || !Array.isArray(p.dependencies) || p.dependencies.length > 128)
        throw Error('执行计划结构不完整');
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(w.baseHtml), known = new Set(__spreadArray(__spreadArray([], surfaces.map(function (s) { return s.id; }).filter(Boolean), true), ['PRD.md', 'TASK.md', 'prototype.html'], false));
    var allowed = new Set(w.allowedSurfaceIds.length ? w.allowedSurfaceIds : surfaces.filter(function (s) { return w.allowedScopes.includes(s.scope || ''); }).map(function (s) { return s.id; }));
    var candidate = node_fs_1.default.readFileSync(w.sourcePath, 'utf8'), candidateSurfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(candidate);
    var added = true;
    while (added) {
        added = false;
        for (var _i = 0, candidateSurfaces_1 = candidateSurfaces; _i < candidateSurfaces_1.length; _i++) {
            var item = candidateSurfaces_1[_i];
            if (item.id && !allowed.has(item.id) && item.kind !== 'screen' && item.parentScreenId && allowed.has(item.parentScreenId) && w.allowedScopes.includes(item.scope || '')) {
                allowed.add(item.id);
                added = true;
            }
        }
    }
    var surfaceIds = new Set(candidateSurfaces.map(function (x) { return x.id; }));
    var doc = (0, prototypeInteractionTargets_js_1.interactionDocument)(candidate);
    var controlAllowed = function (id) { for (var node = doc.byId.get(id); node; node = node.parentNode) {
        var identity = (0, prototypeInteractionTargets_js_1.interactionAttr)(node, 'id');
        if (surfaceIds.has(identity))
            return allowed.has(identity);
    } return false; };
    if (p.targets.some(function (id) { return !allowed.has(id); }) || p.readOnlyReferences.some(function (id) { return !known.has(id); }))
        throw Error('执行计划超出授权目标或引用不存在');
    var reachable = new Set(__spreadArray(__spreadArray([], p.targets, true), p.readOnlyReferences, true));
    if (p.dependencies.some(function (d) { return !d || typeof d.target !== 'string' || !reachable.has(d.target) || typeof d.reason !== 'string' || !d.reason.trim() || d.reason.length > 4000; }))
        throw Error('执行计划依赖不明确');
    var interactions = p.interactions === undefined ? undefined : (0, prototypeInteractionPlan_js_1.parseInteractionDecision)(p.interactions);
    if (p.interactions !== undefined && !interactions)
        throw Error('执行计划交互结构无效');
    if (interactions) {
        for (var _a = 0, _b = __spreadArray(__spreadArray([], interactions.required, true), interactions.removals, true); _a < _b.length; _a++) {
            var item = _b[_a];
            if (!item.surfaceId || !allowed.has(item.surfaceId))
                throw Error('交互计划超出授权');
            if ('targetId' in item && item.targetId && !controlAllowed(item.targetId))
                throw Error('交互目标未授权');
            for (var _c = 0, _d = 'setup' in item ? item.setup || [] : []; _c < _d.length; _c++) {
                var setup = _d[_c];
                if (setup.surfaceId && !allowed.has(setup.surfaceId))
                    throw Error('交互前置操作未授权');
            }
        }
    }
    if (p.decision === 'execute' && (!p.targets.length || !p.checks.length || p.unresolvedQuestions.length || p.changesBusinessRules || !interactions))
        throw Error('执行条件不满足，必须升级规划或确认口径');
    if (p.decision === 'needs_clarification' && !p.unresolvedQuestions.length)
        throw Error('业务确认缺少具体问题');
    return __assign(__assign({}, p), { interactions: interactions });
}
function readExecutionImpactPlan(w) {
    var file = node_path_1.default.join(w.root, 'execution-plan.json');
    var info = node_fs_1.default.lstatSync(file);
    if (info.isSymbolicLink() || !info.isFile() || info.size > 65536)
        throw Error('执行计划文件无效');
    return parseExecutionImpactPlan(node_fs_1.default.readFileSync(file, 'utf8'), w);
}
function restore(w, baseline) { for (var _i = 0, _a = [[w.sourcePath, baseline.source], [w.prdPath, baseline.prd]]; _i < _a.length; _i++) {
    var _b = _a[_i], file = _b[0], value = _b[1];
    var tmp = file + '.restore';
    node_fs_1.default.writeFileSync(tmp, value);
    node_fs_1.default.renameSync(tmp, file);
} if (node_fs_1.default.existsSync(w.previewPath))
    node_fs_1.default.unlinkSync(w.previewPath); }
function assertImpactBoundaries(w) {
    var candidate = node_fs_1.default.readFileSync(w.sourcePath, 'utf8');
    var before = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(w.baseHtml), after = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(candidate);
    var allowed = new Set(w.allowedSurfaceIds.length ? w.allowedSurfaceIds : before.filter(function (p) { return w.allowedScopes.includes(p.scope || ''); }).map(function (p) { return p.id; }));
    var masked = function (surface, all) { var result = surface.html; var children = all.filter(function (p) { return p.id && allowed.has(p.id) && p.start > surface.start && p.start + p.html.length <= surface.start + surface.html.length; }).filter(function (p, _, xs) { return !xs.some(function (parent) { return parent !== p && parent.start < p.start && parent.start + parent.html.length >= p.start + p.html.length; }); }); for (var _i = 0, _a = children.sort(function (a, b) { return b.start - a.start; }); _i < _a.length; _i++) {
        var child = _a[_i];
        var start = child.start - surface.start;
        result = result.slice(0, start) + '<!--authorized-->' + result.slice(start + child.html.length);
    } return result; };
    var _loop_1 = function (locked) {
        var current = after.filter(function (p) { return p.id === locked.id; });
        if (current.length !== 1 || masked(locked, before) !== masked(current[0], after))
            throw Error('未授权表面被修改：' + locked.id);
    };
    for (var _i = 0, _a = before.filter(function (p) { return !allowed.has(p.id); }); _i < _a.length; _i++) {
        var locked = _a[_i];
        _loop_1(locked);
    }
    for (var _b = 0, _c = after.filter(function (p) { return !before.some(function (old) { return old.id === p.id; }); }); _b < _c.length; _b++) {
        var added = _c[_b];
        if (!added.parentScreenId || !allowed.has(added.parentScreenId) || !w.allowedScopes.includes(added.scope || ''))
            throw Error('新增表面超出授权');
    }
    return { candidate: candidate, before: before, after: after, allowed: allowed };
}
var attempted = new WeakSet();
function hasAttemptedImpactExecution(w) { return attempted.has(w); }
/** AI owns interpretation and verification; the host validates actual file boundaries. */
function runImpactExecution(input) {
    return __awaiter(this, void 0, void 0, function () {
        var w, baseline, feedback, _loop_2, attempt, state_1, error_1;
        var _a, _b, _c, _d, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    w = input.workspace;
                    baseline = { source: node_fs_1.default.readFileSync(w.sourcePath, 'utf8'), prd: node_fs_1.default.readFileSync(w.prdPath, 'utf8') };
                    attempted.add(w);
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, 6, , 7]);
                    _loop_2 = function (attempt) {
                        var result, validation, _h, candidate, after, allowed_1, incoming, safety, update, reason, lockedId_1, reference;
                        return __generator(this, function (_j) {
                            switch (_j.label) {
                                case 0:
                                    (_a = input.signal) === null || _a === void 0 ? void 0 : _a.throwIfAborted();
                                    return [4 /*yield*/, input.execute('inline', feedback)];
                                case 1:
                                    result = _j.sent();
                                    (_b = input.signal) === null || _b === void 0 ? void 0 : _b.throwIfAborted();
                                    try {
                                        if (w.autonomousEdit) {
                                            validation = (0, prototypeWorkspace_js_1.validatePrototypeSourceWorkspace)(w);
                                            if (!validation.ok)
                                                throw Error(validation.reason);
                                            if (!w.requirePrdUpdate && node_fs_1.default.readFileSync(w.prdPath, 'utf8') !== baseline.prd)
                                                throw Error('只读 PRD 被修改');
                                            return [2 /*return*/, { value: result }];
                                        }
                                        _h = assertImpactBoundaries(w), candidate = _h.candidate, after = _h.after, allowed_1 = _h.allowed;
                                        incoming = /<(?:html|head|body)\b/i.test(candidate) ? candidate : after.filter(function (p) { return p.id && allowed_1.has(p.id); }).filter(function (p, _, xs) { return !xs.some(function (parent) { return parent !== p && parent.start < p.start && parent.start + parent.html.length >= p.start + p.html.length; }); }).map(function (p) { return p.html; }).join('\n');
                                        safety = (0, prototypeSafety_js_1.validateCanonicalPrototypeEdit)(w.baseHtml, incoming, w.allowedScopes, w.userIntent, { targetSurfaceIds: w.allowedSurfaceIds, allowAuthorizedTargetChanges: true, allowDynamicDocument: true, editPlan: w.editPlan });
                                        update = (0, prototypeSafety_js_1.validatePrototypeSafeUpdate)(w.baseHtml, candidate, { allowedScopes: w.allowedScopes, aiManagedStyles: true });
                                        if (!update.ok)
                                            throw Error('执行候选完整性检查失败：' + update.reasons.join('；'));
                                        if (!safety.ok)
                                            throw Error('执行候选范围检查失败：' + safety.reasons.join('；'));
                                        if (!w.requirePrdUpdate && node_fs_1.default.readFileSync(w.prdPath, 'utf8') !== baseline.prd)
                                            throw Error('只读 PRD 被修改');
                                        return [2 /*return*/, { value: result }];
                                    }
                                    catch (error) {
                                        (_c = input.signal) === null || _c === void 0 ? void 0 : _c.throwIfAborted();
                                        if (attempt === 2)
                                            throw error;
                                        reason = error instanceof Error ? error.message : String(error);
                                        feedback = '【候选自动修正 ' + (attempt + 1) + '/2】上一轮候选尚未保存，检查发现：' + reason.slice(0, 4000) + '。\n当前 prototype.html 和 PRD.md 保留上一轮隔离修改。先读取当前文件，只修复失败项，保留已完成的正确修改；结合原始任务和授权范围判断样式及依赖影响，自检后重新交付。若误改范围外内容或只读 PRD，应从正式底稿恢复对应部分，不扩大授权、不绕过检查。';
                                        lockedId_1 = (_d = reason.match(/未授权表面被修改：([^；\s]+)/)) === null || _d === void 0 ? void 0 : _d[1];
                                        reference = lockedId_1 ? (_e = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(w.baseHtml).find(function (surface) { return surface.id === lockedId_1; })) === null || _e === void 0 ? void 0 : _e.html : reason.includes('只读 PRD 被修改') ? baseline.prd : undefined;
                                        if (reference)
                                            feedback += '\n【正式底稿校对资料：仅恢复误改部分，不作为新任务】\n' + reference;
                                        (_f = input.notify) === null || _f === void 0 ? void 0 : _f.call(input, '候选检查发现问题，正在自动修正（' + (attempt + 1) + '/2）…');
                                    }
                                    return [2 /*return*/];
                            }
                        });
                    };
                    attempt = 0;
                    _g.label = 2;
                case 2:
                    if (!(attempt <= 2)) return [3 /*break*/, 5];
                    return [5 /*yield**/, _loop_2(attempt)];
                case 3:
                    state_1 = _g.sent();
                    if (typeof state_1 === "object")
                        return [2 /*return*/, state_1.value];
                    _g.label = 4;
                case 4:
                    attempt++;
                    return [3 /*break*/, 2];
                case 5: throw Error('候选自动修正未完成');
                case 6:
                    error_1 = _g.sent();
                    restore(w, baseline);
                    throw error_1;
                case 7: return [2 /*return*/];
            }
        });
    });
}

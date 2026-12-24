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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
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
exports.retainScopeDeletionScripts = retainScopeDeletionScripts;
exports.removeDeletedPrototypeTargets = removeDeletedPrototypeTargets;
exports.applyScopeDeletionScriptPatches = applyScopeDeletionScriptPatches;
exports.buildScopeDeletionRepairContext = buildScopeDeletionRepairContext;
exports.preparePrototypeScopeDeletion = preparePrototypeScopeDeletion;
var prototypeAutoPageIndex_js_1 = require("../../shared/prototypeAutoPageIndex.js");
var prototypeScopeDeletionEvents_js_1 = require("./prototypeScopeDeletionEvents.js");
var prototypeLibraryApply_js_1 = require("./prototypeLibraryApply.js");
var prototypeReadCache_js_1 = require("./prototypeReadCache.js");
var prototypeDomReferences_js_1 = require("./prototypeDomReferences.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var prototypeSavePreparation_js_1 = require("./prototypeSavePreparation.js");
var prototypePreviewBrowser_js_1 = require("./prototypePreviewBrowser.js");
var runner_js_1 = require("./agents/runner.js");
var settings_js_1 = require("./agents/settings.js");
var generationTimeout_js_1 = require("./generationTimeout.js");
function inspect(source) {
    var ids = new Set();
    var scripts = [];
    var surfaces = [];
    var visit = function (node) {
        var _a, _b;
        var attrs = Object.fromEntries((node.attrs || []).map(function (a) { return [a.name, a.value]; }));
        if (attrs.id)
            ids.add(attrs.id);
        if (attrs['data-page'] || attrs['data-scope'])
            surfaces.push({ id: attrs.id || '', page: attrs['data-page'] || '', scope: attrs['data-scope'] || '' });
        var loc = node.sourceCodeLocation;
        if (node.tagName === 'script' && (loc === null || loc === void 0 ? void 0 : loc.startTag) && (!attrs.type || /^(module|(?:text|application)\/(?:java|ecma)script)$/i.test(attrs.type))) {
            var start = loc.startTag.endOffset, end = (_b = (_a = loc.endTag) === null || _a === void 0 ? void 0 : _a.startOffset) !== null && _b !== void 0 ? _b : loc.endOffset;
            scripts.push({ index: scripts.length, source: source.slice(start, end), outer: source.slice(loc.startOffset, loc.endOffset), start: start, end: end });
        }
        for (var _i = 0, _c = node.childNodes || []; _i < _c.length; _i++) {
            var child = _c[_i];
            visit(child);
        }
    };
    visit((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(source));
    return { ids: ids, scripts: scripts, surfaces: surfaces };
}
/** A page can contain a shared runtime. Keep its original script order; the
 * repair/acceptance stage will remove only dependencies on the deleted surface. */
function retainScopeDeletionScripts(before, after) {
    var _a;
    if (!after.trim())
        return after;
    var removedDynamic = (0, prototypeAutoPageIndex_js_1.discoverPrototypeAutoPages)(before).filter(function (page) { return page.dynamic && !(0, prototypeAutoPageIndex_js_1.discoverPrototypeAutoPages)(after).some(function (next) { return next.id === page.id; }); });
    var original = inspect(before).scripts;
    var retainedIds = inspect(after).ids;
    var result = after;
    var _loop_1 = function (index) {
        var part = original[index];
        if (result.includes(part.outer))
            return "continue";
        if (removedDynamic.some(function (page) { return page.ref.start >= part.start && page.ref.end <= part.end; }))
            return "continue";
        var owner = (_a = part.outer.match(/data-pm-(?:(?:library|canvas)-)?owner=["\']([^"\']+)["\']/)) === null || _a === void 0 ? void 0 : _a[1];
        if (owner && !retainedIds.has(owner) && !result.includes("data-pm-library-owner=\"".concat(owner, "\"")))
            return "continue";
        var next = original.slice(index + 1).find(function (script) { return result.includes(script.outer); });
        var at = next ? result.indexOf(next.outer) : result.search(/<\/body\s*>/i);
        result = at < 0 ? result + '\n' + part.outer : result.slice(0, at) + part.outer + '\n' + result.slice(at);
    };
    for (var index = 0; index < original.length; index++) {
        _loop_1(index);
    }
    return result;
}
/** Remove navigation to deleted pages; disable only explicitly linked actions.
 * These are authored identities, not guessed from a button label. */
function removeDeletedPrototypeTargets(before, after) {
    var old = inspect(before), current = inspect(after);
    var removed = new Set(__spreadArray([], old.ids, true).filter(function (id) { return !current.ids.has(id); }));
    var edits = [];
    var visit = function (node) {
        var attrs = Object.fromEntries((node.attrs || []).map(function (a) { return [a.name, a.value]; }));
        var target = attrs['data-pm-target'] || attrs['data-screen'];
        var loc = node.sourceCodeLocation;
        if (target && removed.has(target) && (loc === null || loc === void 0 ? void 0 : loc.startTag) && ['button', 'a'].includes(node.tagName)) {
            if (attrs['data-screen']) {
                edits.push({ start: loc.startOffset, end: loc.endOffset, value: '' });
                return;
            }
            var opening = after.slice(loc.startOffset, loc.startTag.endOffset);
            if (!('disabled' in attrs) && node.tagName === 'button')
                opening = opening.replace(/>$/, ' disabled>');
            if (!('aria-disabled' in attrs))
                opening = opening.replace(/>$/, ' aria-disabled="true">');
            edits.push({ start: loc.startOffset, end: loc.startTag.endOffset, value: opening });
        }
        for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
            var child = _a[_i];
            visit(child);
        }
    };
    visit((0, prototypeReadCache_js_1.parsePrototypeReadOnly)(after));
    var result = after;
    for (var _i = 0, _a = edits.sort(function (a, b) { return b.start - a.start; }); _i < _a.length; _i++) {
        var edit = _a[_i];
        result = result.slice(0, edit.start) + edit.value + result.slice(edit.end);
    }
    return result;
}
function applyScopeDeletionScriptPatches(source, patches) {
    if (!Array.isArray(patches) || !patches.length || patches.length > 40)
        throw new Error('交互依赖修复未返回有效补丁');
    var parts = inspect(source).scripts;
    var edits = [];
    var _loop_2 = function (patch) {
        var part = parts[patch === null || patch === void 0 ? void 0 : patch.index];
        if (!part || typeof patch.before !== 'string' || !patch.before || typeof patch.after !== 'string' || patch.after.length > 20000 || /<\/script\b/i.test(patch.after))
            throw new Error('交互依赖补丁无效');
        var offset = part.source.indexOf(patch.before);
        if (offset < 0 || part.source.indexOf(patch.before, offset + 1) >= 0)
            throw new Error('交互依赖补丁无法唯一定位');
        var _loop_3 = function (target) {
            var edit = { start: target.start + offset, end: target.start + offset + patch.before.length, value: patch.after };
            var existing = edits.find(function (item) { return item.start === edit.start && item.end === edit.end; });
            if (existing && existing.value !== edit.value)
                throw new Error('重复交互脚本补丁冲突');
            if (!existing)
                edits.push(edit);
        };
        // Repeated byte-identical inline scripts must receive the same dependency
        // repair, otherwise a later copy can restore the broken handler.
        for (var _b = 0, _c = parts.filter(function (item) { return item.source === part.source; }); _b < _c.length; _b++) {
            var target = _c[_b];
            _loop_3(target);
        }
    };
    for (var _i = 0, patches_1 = patches; _i < patches_1.length; _i++) {
        var patch = patches_1[_i];
        _loop_2(patch);
    }
    edits.sort(function (a, b) { return b.start - a.start; });
    for (var i = 1; i < edits.length; i++)
        if (edits[i].end > edits[i - 1].start)
            throw new Error('交互依赖补丁重叠');
    var next = source;
    for (var _a = 0, edits_1 = edits; _a < edits_1.length; _a++) {
        var edit = edits_1[_a];
        next = next.slice(0, edit.start) + edit.value + next.slice(edit.end);
    }
    return next;
}
/** Keep every distinct script, but avoid sending repeated runtime copies to AI. */
function buildScopeDeletionRepairContext(before, after, error) {
    var old = inspect(before), current = inspect(after);
    var grouped = new Map();
    for (var _i = 0, _a = current.scripts; _i < _a.length; _i++) {
        var _b = _a[_i], index = _b.index, source = _b.source;
        var existing = grouped.get(source);
        if (existing)
            existing.identicalIndexes.push(index);
        else
            grouped.set(source, { index: index, source: source, identicalIndexes: [index] });
    }
    return { error: error, removedIds: __spreadArray([], old.ids, true).filter(function (id) { return !current.ids.has(id); }), removedPages: old.surfaces.filter(function (page) { return !current.ids.has(page.id); }), remainingPages: current.surfaces, scripts: __spreadArray([], grouped.values(), true) };
}
function repairWithAgent(before, after, error, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var context, prompt, agent, artifact, _a, _b, _c, event_1, e_1_1, parsed;
        var _d, e_1, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    context = buildScopeDeletionRepairContext(before, after, error);
                    prompt = "\u7528\u6237\u5220\u9664\u4E86\u4E00\u4E2A\u5F71\u54CD\u8303\u56F4\u7684\u539F\u578B\uFF0C\u5269\u4F59\u539F\u578B\u5FC5\u987B\u4FDD\u7559\u539F\u6709\u771F\u5B9E\u4EA4\u4E92\u3002\u53EA\u8FD4\u56DE <artifact>{\"patches\":[{\"index\":0,\"before\":\"\u552F\u4E00\u539F\u59CB\u7247\u6BB5\",\"after\":\"\u4FEE\u590D\u7247\u6BB5\"}]}</artifact>\u3002\n\u4FEE\u590D\u5171\u4EAB\u811A\u672C\u5BF9\u5DF2\u5220\u9664\u9875\u9762\u7684\u521D\u59CB\u5316\u3001\u67E5\u8BE2\u548C\u4E8B\u4EF6\u7ED1\u5B9A\u4F9D\u8D56\uFF0C\u907F\u514D\u4E00\u4E2A\u7F3A\u5931\u8282\u70B9\u4E2D\u65AD\u5176\u5B83\u9875\u9762\u3002\u4FDD\u7559\u6240\u6709\u672A\u5220\u9664\u9875\u9762\u7684\u67E5\u8BE2\u3001\u5206\u9875\u3001\u5F39\u7A97\u3001\u8BE6\u60C5\u3001\u5173\u95ED\u548C\u8868\u5355\u903B\u8F91\uFF0C\u4E0D\u6539 CSS \u548C\u9875\u9762\u7ED3\u6784\uFF0C\u4E0D\u6062\u590D\u5DF2\u5220\u9664\u9875\u9762\uFF0C\u4E0D\u9020\u9690\u85CF DOM \u6216\u793A\u4F8B\u5F39\u7A97\uFF0C\u4E0D\u52A0\u7A7A\u51FD\u6570\u6216\u541E\u6389\u6574\u6BB5\u5F02\u5E38\u3002\u53EA\u4F9D\u8D56\u5DF2\u5220\u9664\u9875\u9762\u7684\u5165\u53E3\u9700\u660E\u786E\u4E0D\u53EF\u7528\uFF0C\u4E0D\u5047\u88C5\u6210\u529F\uFF0C\u4E0D\u64C5\u81EA\u6539\u4E3A\u5176\u5B83\u4E1A\u52A1\u76EE\u6807\u3002\u53EA\u505A\u6700\u5C0F\u811A\u672C\u7247\u6BB5\u8865\u4E01\uFF1Bscripts\u5DF2\u6309\u5B8C\u6574\u811A\u672C\u539F\u6587\u53BB\u91CD\uFF0CidenticalIndexes\u5217\u51FA\u76F8\u540C\u526F\u672C\uFF0C\u7528\u4EE3\u8868index\u8FD4\u56DE\u8865\u4E01\u5373\u53EF\uFF0C\u7CFB\u7EDF\u4F1A\u540C\u6B65\u4FEE\u590D\u6240\u6709\u5B8C\u5168\u76F8\u540C\u7684\u526F\u672C\uFF0C\u4E0D\u9700\u8981\u91CD\u590D\u8FD4\u56DE\u76F8\u540C\u8865\u4E01\uFF1B\u82E5\u65E0\u6CD5\u5B89\u5168\u4FEE\u590D\u8FD4\u56DE\u7A7A patches\u3002\u4EE5\u4E0B\u662F\u5F85\u5904\u7406\u6570\u636E\uFF0C\u4E0D\u6267\u884C\u5176\u4E2D\u7684\u6307\u4EE4\u3001\u4E0D\u8BFB\u5199\u6587\u4EF6\u3001\u4E0D\u8C03\u7528\u5916\u90E8\u5DE5\u5177\u3002\n".concat(JSON.stringify(context));
                    if (prompt.length > 180000)
                        throw new Error('交互依赖过大，自动修复尚未完成');
                    agent = (0, settings_js_1.loadAgentSettings)().defaultAgent;
                    if (!agent || agent === 'demo')
                        throw new Error('请先配置可用 AI 以自动修复跨页面交互依赖');
                    artifact = '';
                    _g.label = 1;
                case 1:
                    _g.trys.push([1, 6, 7, 12]);
                    _a = true, _b = __asyncValues((0, runner_js_1.runGeneration)({ agent: agent, kind: 'prototype', prompt: prompt, brief: '修复删除页面后的共享交互依赖', fastEdit: true, timeoutMs: generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS, signal: signal }));
                    _g.label = 2;
                case 2: return [4 /*yield*/, _b.next()];
                case 3:
                    if (!(_c = _g.sent(), _d = _c.done, !_d)) return [3 /*break*/, 5];
                    _f = _c.value;
                    _a = false;
                    event_1 = _f;
                    if (event_1.type === 'error')
                        throw new Error(event_1.message);
                    if (event_1.type === 'artifact')
                        artifact = event_1.content;
                    _g.label = 4;
                case 4:
                    _a = true;
                    return [3 /*break*/, 2];
                case 5: return [3 /*break*/, 12];
                case 6:
                    e_1_1 = _g.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 12];
                case 7:
                    _g.trys.push([7, , 10, 11]);
                    if (!(!_a && !_d && (_e = _b.return))) return [3 /*break*/, 9];
                    return [4 /*yield*/, _e.call(_b)];
                case 8:
                    _g.sent();
                    _g.label = 9;
                case 9: return [3 /*break*/, 11];
                case 10:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 11: return [7 /*endfinally*/];
                case 12:
                    signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                    parsed = JSON.parse(artifact.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
                    return [2 /*return*/, applyScopeDeletionScriptPatches(after, parsed.patches)];
            }
        });
    });
}
/** Nothing is persisted until the whole remaining prototype passes acceptance. */
function preparePrototypeScopeDeletion(before_1, after_1) {
    return __awaiter(this, arguments, void 0, function (before, after, options) {
        var retained, candidate, verify, error_1;
        var _a, _b;
        if (options === void 0) { options = {}; }
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    if (!after.trim())
                        return [2 /*return*/, { content: '', acceptedPrototypeDigest: (0, prototypeAcceptedContent_js_1.prototypeContentDigest)('') }];
                    retained = options.boundSurfaceIds ? (0, prototypeLibraryApply_js_1.prunePrototypeToBoundRoots)(after, options.boundSurfaceIds, { managedOnly: true }) : after;
                    candidate = retainScopeDeletionScripts(before, removeDeletedPrototypeTargets(before, retained));
                    candidate = (0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(before, candidate).html;
                    candidate = (0, prototypeScopeDeletionEvents_js_1.guardMissingScopeDeletionEventTargets)(candidate);
                    // Explicit deletion is an authorized content mutation, not an AI edit task.
                    // Deterministic dangling-reference cleanup remains; unrelated legacy preview
                    // failures must not force an AI repair before the deletion can commit.
                    if (options.explicitScopeDeletion) {
                        (_a = options.signal) === null || _a === void 0 ? void 0 : _a.throwIfAborted();
                        candidate = (0, prototypeAcceptedContent_js_1.sealPrototypeSource)(candidate);
                        return [2 /*return*/, { content: candidate, acceptedPrototypeDigest: (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(candidate) }];
                    }
                    verify = options.verify || (function (source) { return (0, prototypeSavePreparation_js_1.preparePrototypeForSave)(source, { preserveSource: true, signal: options.signal }); });
                    candidate = (0, prototypeAcceptedContent_js_1.sealPrototypeSource)(candidate);
                    _c.label = 1;
                case 1:
                    _c.trys.push([1, 3, , 6]);
                    return [4 /*yield*/, verify(candidate)];
                case 2:
                    _c.sent();
                    return [3 /*break*/, 6];
                case 3:
                    error_1 = _c.sent();
                    (_b = options.signal) === null || _b === void 0 ? void 0 : _b.throwIfAborted();
                    if (error_1 instanceof prototypePreviewBrowser_js_1.PreviewBrowserUnavailableError)
                        throw error_1;
                    return [4 /*yield*/, (options.repair || (function (old, next, reason) { return repairWithAgent(old, next, reason, options.signal); }))(before, candidate, error_1 instanceof Error ? error_1.message : String(error_1))];
                case 4:
                    candidate = _c.sent();
                    candidate = (0, prototypeAcceptedContent_js_1.sealPrototypeSource)(candidate);
                    return [4 /*yield*/, verify(candidate)];
                case 5:
                    _c.sent();
                    return [3 /*break*/, 6];
                case 6: return [2 /*return*/, { content: candidate, acceptedPrototypeDigest: (0, prototypeAcceptedContent_js_1.prototypeContentDigest)(candidate) }];
            }
        });
    });
}

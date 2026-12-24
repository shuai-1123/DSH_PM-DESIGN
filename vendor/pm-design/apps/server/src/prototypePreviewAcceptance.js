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
exports.buildAcceptancePreviews = buildAcceptancePreviews;
exports.acceptPrototypePreview = acceptPrototypePreview;
var prototypeCodeLocation_js_1 = require("../../shared/prototypeCodeLocation.js");
var prototypeInteractionPlan_js_1 = require("./prototypeInteractionPlan.js");
var prototypePreviewAvailability_js_1 = require("./prototypePreviewAvailability.js");
var prototypeOverlayAcceptance_js_1 = require("./prototypeOverlayAcceptance.js");
var prototypeHoverAcceptance_js_1 = require("./prototypeHoverAcceptance.js");
var prototypeStyleAcceptance_js_1 = require("./prototypeStyleAcceptance.js");
var prototypePagePlanAcceptance_js_1 = require("./prototypePagePlanAcceptance.js");
var prototypeDomReferences_js_1 = require("./prototypeDomReferences.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var node_crypto_1 = require("node:crypto");
var parse5_1 = require("parse5");
var prototypePreviewDocument_js_1 = require("../../web/src/prototypePreviewDocument.js");
var prototypeAuthorRuntime_js_1 = require("../../web/src/prototypeAuthorRuntime.js");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeFinalInteractions_js_1 = require("./prototypeFinalInteractions.js");
var compiled = new Map();
function buildAcceptancePreviews(source, options) {
    var _a, _b, _c, _d, _e, _f, _g;
    if (options === void 0) { options = {}; }
    var interactionError = (0, prototypeInteractionPlan_js_1.validateInteractionPlan)(source, (_a = options.editPlan) === null || _a === void 0 ? void 0 : _a.interactions, { deferControlResolution: true });
    if (interactionError)
        throw new Error(interactionError);
    var key = (0, node_crypto_1.createHash)('sha256').update(prototypePreviewDocument_js_1.PROTOTYPE_PREVIEW_VERSION + source + JSON.stringify([options.scopes, options.surfaceIds, options.confirmedPagePlan, options.validationMode, options.preserveSource, (_b = options.editPlan) === null || _b === void 0 ? void 0 : _b.interactions])).digest('hex');
    var cached = compiled.get(key);
    if (cached)
        return cached;
    var allConfirmedUnresolved = options.validationMode === 'scope' && ((_c = options.confirmedPagePlan) === null || _c === void 0 ? void 0 : _c.pages.every(function (page) { return (0, prototypeCodeLocation_js_1.locatePrototypePageCode)(source, page.id).status === 'unresolved'; }));
    if (options.confirmedPagePlan && !allConfirmedUnresolved)
        (0, prototypePagePlanAcceptance_js_1.validateConfirmedPrototypePages)(source, options.confirmedPagePlan, { scopeOnly: options.validationMode === 'scope' });
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(source);
    var selected = surfaces.filter(function (s) { var _a; return s.id && (((_a = options.surfaceIds) === null || _a === void 0 ? void 0 : _a.length) ? options.surfaceIds.includes(s.id) : (options.scopes || []).includes(s.scope || '')); });
    var screenIds = new Set(selected.map(function (s) { return s.kind === 'screen' ? s.id : s.parentScreenId; }).filter(Boolean));
    var screens = surfaces.filter(function (s) { return s.kind === 'screen' && s.id && (!selected.length || screenIds.has(s.id) || selected.some(function (child) { return s.html.includes(child.html); })); });
    // An unresolved confirmed locator retains the full source preview; never invent a page.
    if ((((_d = options.scopes) === null || _d === void 0 ? void 0 : _d.length) || ((_e = options.surfaceIds) === null || _e === void 0 ? void 0 : _e.length)) && !selected.length && !(options.validationMode === 'scope' && options.confirmedPagePlan))
        throw new Error('预览验收无法定位授权页面');
    // Validate each navigation family once; its details are exercised via controls.
    screens = screens.filter(function (s) { return !s.parentScreenId || !screens.some(function (parent) { return parent.id === s.parentScreenId; }); });
    var result = (screens.length ? screens : [{ id: undefined }]).map(function (screen) {
        var prepared = (0, prototypeAuthorRuntime_js_1.prepareAuthorPrototypeHtml)(source, screen.id || undefined);
        var html = (0, prototypePreviewDocument_js_1.buildPrototypePreviewDocument)(source, { screenId: screen.id || undefined });
        var inspected = /data-pm-builder=["']1["']/.test(source) ? html : prepared;
        var reasons = __spreadArray(__spreadArray([], (0, prototypeSafety_js_1.validatePrototypeInlineInteractions)(inspected), true), (0, prototypeFinalInteractions_js_1.missingFinalPrototypeHandlers)(inspected).map(function (name) { return '交互函数 ' + name + ' 缺失'; }), true);
        // Compare only IDs referenced by retained scripts: another scope's scripts
        // intentionally do not survive extraction.
        var ids = new Set();
        var walk = function (n) { var _a, _b; var id = (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'id'; })) === null || _b === void 0 ? void 0 : _b.value; if (id)
            ids.add(id); for (var _i = 0, _c = n.childNodes || []; _i < _c.length; _i++) {
            var c = _c[_i];
            walk(c);
        } };
        walk((0, parse5_1.parse)(source));
        var retained = new Set();
        var visit = function (n) { var _a, _b; var id = (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'id'; })) === null || _b === void 0 ? void 0 : _b.value; if (id)
            retained.add(id); for (var _i = 0, _c = n.childNodes || []; _i < _c.length; _i++) {
            var c = _c[_i];
            visit(c);
        } };
        visit((0, parse5_1.parse)(prepared));
        var missingIds = __spreadArray([], prepared.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g), true).map(function (m) { return m[1]; }).filter(function (id) { return ids.has(id) && !retained.has(id); });
        if (missingIds.length) {
            var stubs = __spreadArray([], new Set(missingIds), true).map(function (id) { return '<span id="' + id.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></span>'; }).join('');
            var before = prepared.includes('</body>') ? prepared.replace('</body>', stubs + '</body>') : prepared + stubs;
            if ((0, prototypeDomReferences_js_1.validateRemovedPrototypeDomReferences)(before, prepared).length)
                reasons.push('预览提取遗漏交互元素：' + __spreadArray([], new Set(missingIds), true).join('、'));
        }
        if (reasons.length)
            throw new Error('最终预览验收失败：' + reasons.slice(0, 3).join('；'));
        return { screenId: screen.id || '', html: html, digest: (0, node_crypto_1.createHash)('sha256').update(prototypePreviewDocument_js_1.PROTOTYPE_PREVIEW_VERSION + '\0' + html).digest('hex') };
    });
    if (options.preserveSource || ((_g = (_f = options.editPlan) === null || _f === void 0 ? void 0 : _f.interactions) === null || _g === void 0 ? void 0 : _g.required.length)) {
        // File agents deliver one complete source. Exercise that complete document as
        // well as target previews so shared script and navigation dependencies survive.
        var html_1 = (0, prototypePreviewDocument_js_1.buildPrototypePreviewDocument)(source);
        var duplicate = result.findIndex(function (item) { return item.html === html_1; });
        if (duplicate >= 0)
            result.splice(duplicate, 1);
        result.unshift({ screenId: '', html: html_1, digest: (0, node_crypto_1.createHash)('sha256').update(prototypePreviewDocument_js_1.PROTOTYPE_PREVIEW_VERSION + '\0' + html_1).digest('hex') });
    }
    // Preview confirmed pages independently; never manufacture navigation.
    compiled.set(key, result);
    if (compiled.size > 8)
        compiled.delete(compiled.keys().next().value);
    return result;
}
// Exact final document only. Never cache failed checks or cross runtime versions.
var accepted = new Map();
var normalized = new Map();
function acceptPrototypePreview(source_1) {
    return __awaiter(this, arguments, void 0, function (source, options) {
        var entered, sourceKey, prior, _a, probePrototypePreview, createPrototypePreviewBrowser, canSharePrototypePreviewBrowser, previews, audit, strict, styleChecks, overlayChecks, baselineHoverChecks, hoverChecks, browserVerified, shared, browserStarts, previewChecks, reusedChecks, started, _loop_1, _i, previews_1, preview, _b;
        var _this = this;
        var _c, _d, _e;
        if (options === void 0) { options = {}; }
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    entered = Date.now();
                    (_c = options.signal) === null || _c === void 0 ? void 0 : _c.throwIfAborted();
                    sourceKey = (0, node_crypto_1.createHash)('sha256').update(source).digest('hex');
                    if (!options.preserveSource) {
                        prior = normalized.get(sourceKey);
                        if (prior)
                            source = prior;
                        else {
                            source = (0, prototypeAcceptedContent_js_1.normalizePrototypeForAcceptance)(source);
                            normalized.set(sourceKey, source);
                            if (normalized.size > 8)
                                normalized.delete(normalized.keys().next().value);
                        }
                    }
                    return [4 /*yield*/, Promise.resolve().then(function () { return require('./prototypePreviewBrowser.js'); })];
                case 1:
                    _a = _f.sent(), probePrototypePreview = _a.probePrototypePreview, createPrototypePreviewBrowser = _a.createPrototypePreviewBrowser, canSharePrototypePreviewBrowser = _a.canSharePrototypePreviewBrowser;
                    previews = buildAcceptancePreviews(source, options);
                    audit = options.verificationLevel === 'planned-interactions';
                    strict = audit && options.validationMode !== 'scope';
                    styleChecks = strict ? (0, prototypeStyleAcceptance_js_1.buildStyleExpectations)(options.styleBaseHtml || source, options.styleIntent || '', options) : [];
                    overlayChecks = strict ? (0, prototypeOverlayAcceptance_js_1.buildOverlayExpectations)(options.styleBaseHtml || source, options.styleIntent || '', options) : [];
                    baselineHoverChecks = strict ? (0, prototypeHoverAcceptance_js_1.buildHoverExpectations)(options.styleBaseHtml || source, options.styleIntent || '', options) : [];
                    hoverChecks = strict ? (baselineHoverChecks.length ? baselineHoverChecks : (0, prototypeHoverAcceptance_js_1.buildHoverExpectations)(source, options.styleIntent || '', options)) : [];
                    browserVerified = new Set();
                    browserStarts = 0, previewChecks = 0, reusedChecks = 0;
                    started = Date.now();
                    _f.label = 2;
                case 2:
                    _f.trys.push([2, , 7, 13]);
                    _loop_1 = function (preview) {
                        var checks, hovers, overlays, acceptanceKey, verified;
                        return __generator(this, function (_h) {
                            switch (_h.label) {
                                case 0:
                                    (_d = options.signal) === null || _d === void 0 ? void 0 : _d.throwIfAborted();
                                    checks = preview.requiredScreens ? [] : styleChecks.filter(function (item) { return !preview.screenId || item.screenId === preview.screenId; });
                                    hovers = preview.requiredScreens ? [] : hoverChecks.filter(function (item) { return !preview.screenId || item.screenId === preview.screenId; });
                                    overlays = preview.requiredScreens ? [] : overlayChecks.filter(function (item) { return !preview.screenId || item.screenId === preview.screenId; });
                                    acceptanceKey = preview.digest + JSON.stringify([checks, hovers, overlays, options.editPlan, options.validationMode, options.verificationLevel]);
                                    if ((accepted.get(acceptanceKey) || 0) > Date.now()) {
                                        reusedChecks++;
                                        browserVerified.add(preview.digest);
                                        return [2 /*return*/, "continue"];
                                    }
                                    return [4 /*yield*/, (0, prototypePreviewAvailability_js_1.verifyAvailablePrototypeBrowser)(function () { return __awaiter(_this, void 0, void 0, function () {
                                            var browser;
                                            var _a, _b, _c;
                                            return __generator(this, function (_d) {
                                                switch (_d.label) {
                                                    case 0:
                                                        if (!canSharePrototypePreviewBrowser()) return [3 /*break*/, 2];
                                                        if (!shared) {
                                                            browserStarts++;
                                                            shared = createPrototypePreviewBrowser(options.signal);
                                                        }
                                                        return [4 /*yield*/, shared];
                                                    case 1:
                                                        browser = _d.sent();
                                                        return [3 /*break*/, 3];
                                                    case 2:
                                                        browserStarts++;
                                                        _d.label = 3;
                                                    case 3:
                                                        previewChecks++;
                                                        return [4 /*yield*/, probePrototypePreview(preview.html, options.signal, preview.screenId, preview.requiredScreens, checks, hovers, overlays, (_a = options.editPlan) === null || _a === void 0 ? void 0 : _a.presentationChanges.filter(function (c) { return !preview.screenId || c.surfaceId === preview.screenId || c.parentScreenId === preview.screenId; }), (_b = options.editPlan) === null || _b === void 0 ? void 0 : _b.references, strict, (_c = options.editPlan) === null || _c === void 0 ? void 0 : _c.interactions, audit, browser)];
                                                    case 4:
                                                        _d.sent();
                                                        return [2 /*return*/];
                                                }
                                            });
                                        }); }, options.generatedSession, options.signal)];
                                case 1:
                                    verified = _h.sent();
                                    if (!verified)
                                        return [2 /*return*/, "continue"]; // Never cache an unverified preview as accepted.
                                    browserVerified.add(preview.digest);
                                    accepted.set(acceptanceKey, Date.now() + 5 * 60000);
                                    if (accepted.size > 64)
                                        accepted.delete(accepted.keys().next().value);
                                    return [2 /*return*/];
                            }
                        });
                    };
                    _i = 0, previews_1 = previews;
                    _f.label = 3;
                case 3:
                    if (!(_i < previews_1.length)) return [3 /*break*/, 6];
                    preview = previews_1[_i];
                    return [5 /*yield**/, _loop_1(preview)];
                case 4:
                    _f.sent();
                    _f.label = 5;
                case 5:
                    _i++;
                    return [3 /*break*/, 3];
                case 6: return [2 /*return*/, previews.map(function (_a) {
                        var _b, _c, _d, _e, _f, _g;
                        var screenId = _a.screenId, digest = _a.digest;
                        return ({ screenId: screenId, digest: digest, version: prototypePreviewDocument_js_1.PROTOTYPE_PREVIEW_VERSION, browserVerified: browserVerified.has(digest), planId: (_c = (_b = options.editPlan) === null || _b === void 0 ? void 0 : _b.interactions) === null || _c === void 0 ? void 0 : _c.planId, performance: { browserStarts: browserStarts, previewChecks: previewChecks, reusedChecks: reusedChecks, checkMs: Date.now() - started }, verificationLevel: options.verificationLevel || 'delivery', interactionVerification: !audit ? 'not-run' : ((_e = (_d = options.editPlan) === null || _d === void 0 ? void 0 : _d.interactions) === null || _e === void 0 ? void 0 : _e.recognition) === 'unavailable' ? 'unavailable' : !browserVerified.has(digest) ? 'unverified' : ((_g = (_f = options.editPlan) === null || _f === void 0 ? void 0 : _f.interactions) === null || _g === void 0 ? void 0 : _g.required.length) ? 'passed' : 'not-requested' });
                    })];
                case 7:
                    if (!shared) return [3 /*break*/, 12];
                    _f.label = 8;
                case 8:
                    _f.trys.push([8, 11, , 12]);
                    return [4 /*yield*/, shared];
                case 9: return [4 /*yield*/, (_f.sent()).close()];
                case 10:
                    _f.sent();
                    return [3 /*break*/, 12];
                case 11:
                    _b = _f.sent();
                    return [3 /*break*/, 12];
                case 12:
                    try {
                        (_e = options.onPerformance) === null || _e === void 0 ? void 0 : _e.call(options, { totalMs: Date.now() - entered, prepareMs: started - entered, browserStarts: browserStarts, previewChecks: previewChecks, reusedChecks: reusedChecks, verifiedPreviews: browserVerified.size, requestedPreviews: previews.length });
                    }
                    catch (_g) { }
                    return [7 /*endfinally*/];
                case 13: return [2 /*return*/];
            }
        });
    });
}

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
Object.defineProperty(exports, "__esModule", { value: true });
exports.exercisePlannedInteractions = exercisePlannedInteractions;
var prototypeInteractionTargets_js_1 = require("./prototypeInteractionTargets.js");
/** Generation, source validation and live validation consume the same immutable requirements. */
function exercisePlannedInteractions(page, plan, reset, screenId) {
    return __awaiter(this, void 0, void 0, function () {
        function locate(item) {
            return __awaiter(this, void 0, void 0, function () {
                var candidates, visible, _a, _i, candidates_1, candidate, control_1, signatures, control;
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0:
                            _a = prototypeInteractionTargets_js_1.interactionDocument;
                            return [4 /*yield*/, page.content()];
                        case 1:
                            candidates = _a.apply(void 0, [_b.sent()]).controls(item), visible = [];
                            _i = 0, candidates_1 = candidates;
                            _b.label = 2;
                        case 2:
                            if (!(_i < candidates_1.length)) return [3 /*break*/, 5];
                            candidate = candidates_1[_i];
                            control_1 = page.locator(candidate.path);
                            return [4 /*yield*/, control_1.isVisible()];
                        case 3:
                            if (_b.sent())
                                visible.push({ candidate: candidate, control: control_1 });
                            _b.label = 4;
                        case 4:
                            _i++;
                            return [3 /*break*/, 2];
                        case 5:
                            if (!visible.length)
                                fail(item, 'INTERACTION_CONTROL_UNRESOLVED', '未能定位可见入口；请核对所属页面、triggerId 和前置操作', true);
                            signatures = new Set(visible.map(function (_a) {
                                var c = _a.candidate;
                                return c.binding ? c.binding + '|' + c.targetId : c.path;
                            }));
                            if (signatures.size > 1)
                                fail(item, 'INTERACTION_CONTROL_AMBIGUOUS', '存在多个不同的同名入口；请补充 triggerId 或缩小所属弹窗', true);
                            control = visible[0].control;
                            return [4 /*yield*/, control.isEnabled()];
                        case 6:
                            if (!(_b.sent()))
                                fail(item, 'INTERACTION_CONTROL_DISABLED', '入口不可操作，请检查前置数据或控件状态');
                            return [2 /*return*/, control];
                    }
                });
            });
        }
        function perform(control, item) {
            return __awaiter(this, void 0, void 0, function () {
                var error_1;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            _a.trys.push([0, 16, , 17]);
                            if (!(item.event === 'hover')) return [3 /*break*/, 2];
                            return [4 /*yield*/, control.hover()];
                        case 1:
                            _a.sent();
                            return [3 /*break*/, 15];
                        case 2:
                            if (!(item.event === 'input')) return [3 /*break*/, 4];
                            return [4 /*yield*/, control.fill(item.value || '验收')];
                        case 3:
                            _a.sent();
                            return [3 /*break*/, 15];
                        case 4:
                            if (!(item.event === 'change')) return [3 /*break*/, 11];
                            return [4 /*yield*/, control.evaluate(function (el) { return el.tagName === 'SELECT'; })];
                        case 5:
                            if (!_a.sent()) return [3 /*break*/, 7];
                            return [4 /*yield*/, control.selectOption(item.value || { index: 1 })];
                        case 6:
                            _a.sent();
                            return [3 /*break*/, 10];
                        case 7: return [4 /*yield*/, control.fill(item.value || '验收')];
                        case 8:
                            _a.sent();
                            return [4 /*yield*/, control.dispatchEvent('change')];
                        case 9:
                            _a.sent();
                            _a.label = 10;
                        case 10: return [3 /*break*/, 15];
                        case 11:
                            if (!(item.event === 'submit')) return [3 /*break*/, 13];
                            return [4 /*yield*/, control.evaluate(function (el) { var form = el instanceof HTMLFormElement ? el : el.closest('form'); if (!form)
                                    throw new Error('缺少表单'); form.requestSubmit(); })];
                        case 12:
                            _a.sent();
                            return [3 /*break*/, 15];
                        case 13: return [4 /*yield*/, control.click()];
                        case 14:
                            _a.sent();
                            _a.label = 15;
                        case 15: return [3 /*break*/, 17];
                        case 16:
                            error_1 = _a.sent();
                            if (error_1 instanceof Error && error_1.name === 'TimeoutError')
                                fail(item, 'INTERACTION_ACTION_UNRESOLVED', '控件操作超时，需核对遮罩、前置条件或实际可操作状态', true);
                            throw error_1;
                        case 17: return [2 /*return*/];
                    }
                });
            });
        }
        var fail, _i, _a, item, doc, _b, _c, _d, step, scoped, control_2, control, fingerprint, before, target, visible, expected, _e, _f;
        return __generator(this, function (_g) {
            switch (_g.label) {
                case 0:
                    if (!plan || plan.mode !== 'interactive')
                        return [2 /*return*/];
                    fail = function (item, code, reason, unverifiable) {
                        if (unverifiable === void 0) { unverifiable = false; }
                        throw new Error((0, prototypeInteractionTargets_js_1.interactionIssueMessage)({ code: code, outcome: unverifiable ? 'unverifiable' : 'failed', phase: 'browser', surfaceId: item.surfaceId, label: item.label, reason: reason }));
                    };
                    _i = 0, _a = plan.required;
                    _g.label = 1;
                case 1:
                    if (!(_i < _a.length)) return [3 /*break*/, 20];
                    item = _a[_i];
                    _b = prototypeInteractionTargets_js_1.interactionDocument;
                    return [4 /*yield*/, page.content()];
                case 2:
                    doc = _b.apply(void 0, [_g.sent()]);
                    if (screenId && (!item.surfaceId || !doc.ownedIds(screenId).has(item.surfaceId)))
                        return [3 /*break*/, 19];
                    return [4 /*yield*/, reset()];
                case 3:
                    _g.sent();
                    _c = 0, _d = item.setup || [];
                    _g.label = 4;
                case 4:
                    if (!(_c < _d.length)) return [3 /*break*/, 9];
                    step = _d[_c];
                    scoped = __assign({}, step);
                    return [4 /*yield*/, locate(scoped)];
                case 5:
                    control_2 = _g.sent();
                    return [4 /*yield*/, perform(control_2, step)];
                case 6:
                    _g.sent();
                    return [4 /*yield*/, page.waitForTimeout(50)];
                case 7:
                    _g.sent();
                    _g.label = 8;
                case 8:
                    _c++;
                    return [3 /*break*/, 4];
                case 9: return [4 /*yield*/, locate(item)];
                case 10:
                    control = _g.sent();
                    fingerprint = function () { return page.evaluate(function () { return JSON.stringify([document.body.innerHTML, document.body.innerText, Array.from(document.querySelectorAll('input,select,textarea')).map(function (el) { return ({ id: el.id, value: el.value }); })]); }); };
                    return [4 /*yield*/, fingerprint()];
                case 11:
                    before = _g.sent();
                    return [4 /*yield*/, perform(control, item)];
                case 12:
                    _g.sent();
                    return [4 /*yield*/, page.waitForTimeout(80)];
                case 13:
                    _g.sent();
                    if (!item.targetId) return [3 /*break*/, 16];
                    target = page.locator('[id=' + JSON.stringify(item.targetId) + ']');
                    return [4 /*yield*/, target.count()];
                case 14:
                    if ((_g.sent()) !== 1)
                        fail(item, 'INTERACTION_TARGET_UNRESOLVED', '目标不存在或不唯一：' + item.targetId, true);
                    return [4 /*yield*/, target.isVisible()];
                case 15:
                    visible = _g.sent();
                    expected = item.targetState !== 'hidden';
                    if (visible !== expected)
                        fail(item, 'INTERACTION_OUTCOME_FAILED', expected ? '操作后未展示目标 ' + item.targetId : '操作后未关闭目标 ' + item.targetId);
                    _g.label = 16;
                case 16:
                    _e = item.expectChange && !item.targetId;
                    if (!_e) return [3 /*break*/, 18];
                    _f = before;
                    return [4 /*yield*/, fingerprint()];
                case 17:
                    _e = _f === (_g.sent());
                    _g.label = 18;
                case 18:
                    if (_e)
                        fail(item, 'INTERACTION_OUTCOME_FAILED', '操作未产生计划要求的可见响应');
                    _g.label = 19;
                case 19:
                    _i++;
                    return [3 /*break*/, 1];
                case 20: return [2 /*return*/];
            }
        });
    });
}

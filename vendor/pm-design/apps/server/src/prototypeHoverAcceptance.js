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
exports.buildHoverExpectations = buildHoverExpectations;
exports.checkHoverExpectations = checkHoverExpectations;
var parse5_1 = require("parse5");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var compact = function (s) { return s.replace(/\s+/g, '').toLowerCase(); };
// Intent-driven interaction acceptance, never inferred from PRD or styling rules.
function buildHoverExpectations(source, intent, options) {
    var _a;
    if (options === void 0) { options = {}; }
    if (!/(?:悬浮|悬停|hover).*(?:列表|表格)/i.test(intent) || /(?:不要|无需|不用)(?:鼠标)?(?:悬浮|悬停)/.test(intent))
        return [];
    var fields = ((_a = intent.match(/(?:列表|表格)?字段(?:为|是)?\s*[:：]\s*([^。\n]+)/)) === null || _a === void 0 ? void 0 : _a[1].split(/[、，,；;]/).map(function (s) { return s.trim(); }).filter(Boolean)) || [];
    if (!fields.length)
        return [];
    var result = [];
    var _loop_1 = function (surface) {
        var visit = function (node) {
            if (node.tagName === 'th') {
                var content_1 = function (n) { return n.nodeName === '#text' ? n.value : (n.childNodes || []).map(content_1).join(''); };
                var column = content_1(node).trim();
                if (column && compact(intent.split(/悬浮|悬停|hover/i)[0]).includes(compact(column)))
                    result.push({ screenId: surface.id, column: column, fields: fields });
            }
            for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
                var child = _a[_i];
                visit(child);
            }
        };
        visit((0, parse5_1.parseFragment)(surface.html));
    };
    for (var _i = 0, _b = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(source).filter(function (s) { var _a, _b; return s.kind === 'screen' && s.id && (((_a = options.surfaceIds) === null || _a === void 0 ? void 0 : _a.length) ? options.surfaceIds.includes(s.id) : (_b = options.scopes) === null || _b === void 0 ? void 0 : _b.includes(s.scope || '')); }); _i < _b.length; _i++) {
        var surface = _b[_i];
        _loop_1(surface);
    }
    return __spreadArray([], new Map(result.map(function (item) { return [item.screenId + item.column, item]; })).values(), true);
}
function checkHoverExpectations(page, checks) {
    return __awaiter(this, void 0, void 0, function () {
        var _loop_2, _i, checks_1, check;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _loop_2 = function (check) {
                        var scope, tables, exercised, ti, _b, table, headers, column, cells, ci, _c, cell, _d, visibleBefore, trigger, panel;
                        return __generator(this, function (_e) {
                            switch (_e.label) {
                                case 0:
                                    scope = page.locator('[id=' + JSON.stringify(check.screenId) + ']');
                                    tables = scope.locator('table');
                                    exercised = false;
                                    ti = 0;
                                    _e.label = 1;
                                case 1:
                                    _b = ti;
                                    return [4 /*yield*/, tables.count()];
                                case 2:
                                    if (!(_b < (_e.sent()))) return [3 /*break*/, 20];
                                    table = tables.nth(ti);
                                    return [4 /*yield*/, table.isVisible()];
                                case 3:
                                    if (!(_e.sent()))
                                        return [3 /*break*/, 19];
                                    return [4 /*yield*/, table.locator('thead th').allTextContents()];
                                case 4:
                                    headers = _e.sent();
                                    column = headers.findIndex(function (text) { return compact(text) === compact(check.column); });
                                    if (column < 0)
                                        return [3 /*break*/, 19];
                                    cells = table.locator('tbody tr > td:nth-child(' + (column + 1) + ')');
                                    ci = 0;
                                    _e.label = 5;
                                case 5:
                                    _c = ci;
                                    return [4 /*yield*/, cells.count()];
                                case 6:
                                    if (!(_c < (_e.sent()))) return [3 /*break*/, 18];
                                    cell = cells.nth(ci);
                                    return [4 /*yield*/, cell.isVisible()];
                                case 7:
                                    _d = !(_e.sent());
                                    if (_d) return [3 /*break*/, 9];
                                    return [4 /*yield*/, cell.innerText()];
                                case 8:
                                    _d = !(_e.sent());
                                    _e.label = 9;
                                case 9:
                                    if (_d)
                                        return [3 /*break*/, 17];
                                    return [4 /*yield*/, page.locator('table').evaluateAll(function (nodes) { return nodes.flatMap(function (n, index) { return n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden' ? [index] : []; }); })];
                                case 10:
                                    visibleBefore = _e.sent();
                                    trigger = cell.locator('a,button,span,[tabindex]').first();
                                    return [4 /*yield*/, trigger.count()];
                                case 11: return [4 /*yield*/, ((_e.sent()) ? trigger : cell).hover()];
                                case 12:
                                    _e.sent();
                                    return [4 /*yield*/, page.waitForTimeout(350)];
                                case 13:
                                    _e.sent();
                                    return [4 /*yield*/, page.locator('table').evaluateAll(function (nodes, args) { return nodes.some(function (n, index) {
                                            if (args.before.includes(index) || !n.getClientRects().length || getComputedStyle(n).visibility === 'hidden')
                                                return false;
                                            var headings = Array.from(n.querySelectorAll('th')).map(function (el) { return (el.textContent || '').replace(/\s+/g, '').toLowerCase(); });
                                            var r = n.getBoundingClientRect();
                                            return args.fields.every(function (field) { return headings.includes(field.replace(/\s+/g, '').toLowerCase()); }) && n.querySelectorAll('tbody tr').length > 0 && r.left >= -2 && r.right <= innerWidth + 2 && r.top >= -2 && r.bottom <= innerHeight + 2;
                                        }); }, { before: visibleBefore, fields: check.fields })];
                                case 14:
                                    panel = _e.sent();
                                    if (!panel)
                                        throw new Error("\u60AC\u6D6E\u4EA4\u4E92\u9A8C\u6536\u5931\u8D25\uFF1A\u300C".concat(check.column, "\u300D\u9F20\u6807\u60AC\u6D6E\u540E\u6CA1\u6709\u663E\u793A\u5305\u542B ").concat(check.fields.join('、'), " \u7684\u53EF\u89C1\u8868\u683C\u3002title \u6587\u672C\u63D0\u793A\u4E0D\u80FD\u4EE3\u66FF\u60AC\u6D6E\u5217\u8868\uFF1B\u8BF7\u8865\u9F50\u6D6E\u5C42\u5185\u5BB9\u3001\u60AC\u6D6E\u89E6\u53D1\u548C\u5B9A\u4F4D\uFF0C\u4FDD\u7559\u5176\u5B83\u9875\u9762\u53CA\u539F\u4EA4\u4E92\u3002"));
                                    exercised = true;
                                    return [4 /*yield*/, page.mouse.move(1, 1)];
                                case 15:
                                    _e.sent();
                                    return [4 /*yield*/, page.waitForTimeout(200)];
                                case 16:
                                    _e.sent();
                                    return [3 /*break*/, 18];
                                case 17:
                                    ci++;
                                    return [3 /*break*/, 5];
                                case 18:
                                    if (exercised)
                                        return [3 /*break*/, 20];
                                    _e.label = 19;
                                case 19:
                                    ti++;
                                    return [3 /*break*/, 1];
                                case 20:
                                    if (!exercised)
                                        throw new Error("\u60AC\u6D6E\u4EA4\u4E92\u9A8C\u6536\u5931\u8D25\uFF1A\u65E0\u6CD5\u5B9A\u4F4D\u6388\u6743\u9875\u9762\u7684\u300C".concat(check.column, "\u300D\u5217\u53CA\u53EF\u60AC\u6D6E\u8BB0\u5F55\u3002"));
                                    return [2 /*return*/];
                            }
                        });
                    };
                    _i = 0, checks_1 = checks;
                    _a.label = 1;
                case 1:
                    if (!(_i < checks_1.length)) return [3 /*break*/, 4];
                    check = checks_1[_i];
                    return [5 /*yield**/, _loop_2(check)];
                case 2:
                    _a.sent();
                    _a.label = 3;
                case 3:
                    _i++;
                    return [3 /*break*/, 1];
                case 4: return [2 /*return*/];
            }
        });
    });
}

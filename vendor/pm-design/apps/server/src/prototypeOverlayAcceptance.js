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
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildOverlayExpectations = buildOverlayExpectations;
exports.checkVisibleOverlayExpectations = checkVisibleOverlayExpectations;
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var prototypeStyleAcceptance_js_1 = require("./prototypeStyleAcceptance.js");
function buildOverlayExpectations(source, intent, options) {
    var _a;
    if (options === void 0) { options = {}; }
    if (!/(?:弹窗|抽屉)/.test(intent) || !/(?:列表|表格)/.test(intent))
        return [];
    var fields = ((_a = intent.match(/(?:列表|表格)字段(?:如下|为|是)?\s*[:：]\s*([^。\n]+)/)) === null || _a === void 0 ? void 0 : _a[1].split(/[、，,；;]/).map(function (s) { return s.trim(); }).filter(Boolean)) || [];
    if (!fields.length)
        return [];
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(source);
    var selected = surfaces.filter(function (s) { var _a, _b; return s.id && s.kind !== 'screen' && (((_a = options.surfaceIds) === null || _a === void 0 ? void 0 : _a.length) ? options.surfaceIds.includes(s.id) : (_b = options.scopes) === null || _b === void 0 ? void 0 : _b.includes(s.scope || '')); });
    // A single explicitly selected overlay is a reliable target; ambiguous edits
    // must not assert the same replacement against every dialog in a page.
    if (selected.length !== 1)
        return [];
    var surface = selected[0];
    return [{ screenId: (0, prototypeStyleAcceptance_js_1.resolveStyleScreen)(surface, surfaces), surfaceId: surface.id, fields: fields, replaceOldFields: /(?:现在|原有|原来|旧|现有)的?字段.*(?:去掉|删除|移除)|(?:去掉|删除|移除).*(?:现在|原有|原来|旧|现有)的?字段/.test(intent) }];
}
function checkVisibleOverlayExpectations(page, checks) {
    return __awaiter(this, void 0, void 0, function () {
        var results, failed;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!checks.length)
                        return [2 /*return*/, []];
                    return [4 /*yield*/, page.evaluate(function (items) { return items.map(function (item, index) {
                            var root = document.getElementById(item.surfaceId);
                            if (!(root === null || root === void 0 ? void 0 : root.getClientRects().length) || getComputedStyle(root).visibility === 'hidden')
                                return { index: index, visible: false };
                            var tables = Array.from(root.querySelectorAll('table')).filter(function (table) { return table.getClientRects().length && getComputedStyle(table).visibility !== 'hidden' && table.closest('[role="dialog"],.modal,.drawer') === root; });
                            var matched = tables.some(function (table) { var headers = Array.from(table.querySelectorAll('thead th')).map(function (n) { return (n.textContent || '').replace(/\s+/g, '').toLowerCase(); }); return item.fields.every(function (field) { return headers.includes(field.replace(/\s+/g, '').toLowerCase()); }); });
                            var oldFields = item.replaceOldFields && Array.from(root.querySelectorAll('dl,.pm-detail-grid')).some(function (n) { return n.getClientRects().length > 0; });
                            return { index: index, visible: true, ok: matched && !oldFields, oldFields: oldFields };
                        }); }, checks)];
                case 1:
                    results = _a.sent();
                    failed = results.find(function (item) { return item.visible && !item.ok; });
                    if (failed)
                        throw new Error("\u5F39\u7A97\u5185\u5BB9\u9A8C\u6536\u5931\u8D25\uFF1A".concat(checks[failed.index].surfaceId, " \u6253\u5F00\u540E").concat(failed.oldFields ? '仍保留要求移除的旧详情字段' : '没有直接显示包含全部指定字段的列表', "\u3002\u5FC5\u987B\u4FEE\u6539\u539F\u5165\u53E3\u6253\u5F00\u7684\u5BB9\u5668\uFF0C\u4E0D\u80FD\u53EA\u5728\u65E7\u62BD\u5C49\u4E2D\u53E6\u52A0\u9690\u85CF\u5F39\u7A97\u3002\u8BF7\u4FDD\u7559\u539F\u5BB9\u5668 ID \u548C\u5165\u53E3\uFF0C\u66FF\u6362\u5185\u5BB9\u5E76\u590D\u9A8C\u3002"));
                    return [2 /*return*/, results.filter(function (item) { return item.visible && item.ok; }).map(function (item) { return item.index; })];
            }
        });
    });
}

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
exports.resolveStyleScreen = resolveStyleScreen;
exports.buildStyleExpectations = buildStyleExpectations;
exports.checkVisibleStyleExpectations = checkVisibleStyleExpectations;
var parse5_1 = require("parse5");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var compact = function (s) { return s.replace(/\s+/g, '').trim(); };
var colorNames = { '蓝色': 'blue', '红色': 'red', '绿色': 'green', '黑色': 'black', '白色': 'white' };
function resolveStyleScreen(surface, surfaces) {
    var _a;
    var current = surface;
    var visited = new Set();
    while (current.parentScreenId && !visited.has(current.parentScreenId)) {
        visited.add(current.parentScreenId);
        var parent_1 = surfaces.find(function (s) { return s.id === current.parentScreenId; });
        if (!parent_1)
            break;
        current = parent_1;
    }
    if (current.kind === 'screen')
        return current.id || '';
    return ((_a = surfaces.filter(function (s) { return s.kind === 'screen' && s.id && s.html.includes(current.html); }).sort(function (a, b) { return b.html.length - a.html.length; })[0]) === null || _a === void 0 ? void 0 : _a.id) || current.parentScreenId || current.id || '';
}
/** Deliberately narrow: current user change request only, never PRD, Skill or AI prose.
 * An explicit measurable change AND an identifiable authorized element are required. */
function buildStyleExpectations(source, intent, options) {
    if (options === void 0) { options = {}; }
    if (!intent.trim())
        return [];
    var surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(source);
    var selected = surfaces.filter(function (s) { var _a, _b; return s.id && (((_a = options.surfaceIds) === null || _a === void 0 ? void 0 : _a.length) ? options.surfaceIds.includes(s.id) : ((_b = options.scopes) === null || _b === void 0 ? void 0 : _b.length) ? options.scopes.includes(s.scope || '') : false); });
    if (!selected.length)
        return [];
    var expectations = [];
    var targets = [];
    var _loop_1 = function (surface) {
        var screenId = resolveStyleScreen(surface, surfaces);
        var visit = function (node) {
            var attrs = Object.fromEntries((node.attrs || []).map(function (a) { return [a.name, a.value]; }));
            var text = function (n) { return n.nodeName === '#text' ? n.value : ['script', 'style'].includes(n.tagName) ? '' : (n.childNodes || []).map(text).join(''); };
            var overlay = /(?:^|\s)(?:modal|drawer)(?:\s|$)/.test(attrs.class || '') || attrs.role === 'dialog';
            if (node.tagName && (/^(button|a|label|h[1-6]|span|p|input|select)$/.test(node.tagName) || overlay)) {
                var label = compact(attrs['aria-label'] || text(node));
                if (label && label.length <= 60 || overlay)
                    targets.push({ screenId: screenId, surfaceId: surface.id, id: attrs.id, nodeId: attrs['data-pm-node-id'], tag: overlay ? 'dialog' : node.tagName, label: overlay ? (compact(text(node)).slice(0, 60) || '弹窗') : label });
            }
            for (var _i = 0, _a = node.childNodes || []; _i < _a.length; _i++) {
                var child = _a[_i];
                visit(child);
            }
        };
        visit((0, parse5_1.parseFragment)(surface.html));
    };
    for (var _i = 0, selected_1 = selected; _i < selected_1.length; _i++) {
        var surface = selected_1[_i];
        _loop_1(surface);
    }
    var prior = [];
    var _loop_2 = function (clause) {
        if (/文案|文字内容|名称|字段值|默认值/.test(clause) && !/样式|颜色|透明度|字号|字体大小|宽度|高度|居中/.test(clause))
            return "continue";
        var props = [];
        // Negative changes such as “不要改颜色” must not become positive assertions.
        if (!/(?:不要|不用|无需|不需要)(?:再)?(?:改|调整|设置)(?:.*)(?:颜色|字号|宽度|高度)/.test(clause)) {
            var color = clause.match(/(?:改为|改成|设为|设置为|显示为|变为|调整为|为|是)\s*(#[\da-fA-F]{6}\b|#[\da-fA-F]{3}\b|蓝色|红色|绿色|黑色|白色)/);
            if (color)
                props.push({ property: /背景/.test(clause) ? 'backgroundColor' : 'color', expected: colorNames[color[1]] || color[1] });
            for (var _c = 0, _d = [['字号', 'fontSize'], ['字体大小', 'fontSize'], ['宽度', 'width'], ['高度', 'height']]; _c < _d.length; _c++) {
                var _e = _d[_c], label = _e[0], property = _e[1];
                var value = clause.match(new RegExp(label + '\\s*(?:改为|改成|设为|设置为|调整为|为|到)?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:px|像素)', 'i'));
                if (value)
                    props.push({ property: property, expected: Number(value[1]) });
            }
        }
        if (/透明度(?:不需要|不用|无需)(?:设置)?|(?:不用|不要|无需)(?:设置)?透明度|取消半透明|完全不透明/.test(clause))
            props.push({ property: 'opacity', expected: 1 });
        else if (!/不要.*透明度/.test(clause)) {
            var opacity = clause.match(/透明度\s*(?:改为|设为|设置为|调整为|为)?\s*(\d+(?:\.\d+)?)(%)?/);
            if (opacity) {
                var value = Number(opacity[1]) / (opacity[2] ? 100 : 1);
                if (value >= 0 && value <= 1)
                    props.push({ property: 'opacity', expected: value });
            }
        }
        if (/(?:改为|改成|设置|需要|要|应|保持|请|让).*居中|(?:弹窗|对话框|文字|文本).*居中/.test(clause) && !/不(?:要|用|需要)?居中|取消居中/.test(clause)) {
            if (/文字|文本|标题/.test(clause))
                props.push({ property: 'textAlign', expected: 'center' });
            else if (/弹窗|对话框/.test(clause)) {
                if (!/垂直居中/.test(clause))
                    props.push({ property: 'horizontalCenter', expected: 0 });
                if (!/水平居中/.test(clause))
                    props.push({ property: 'verticalCenter', expected: 0 });
            }
        }
        if (!props.length)
            return "continue";
        var body = compact(clause);
        var matched = targets.filter(function (t) { return t.tag !== 'dialog' && body.includes(t.label); });
        // Prefer the action container over an identically labelled nested span.
        matched = matched.filter(function (t) { return !matched.some(function (other) { return other.label !== t.label && other.label.includes(t.label); }); });
        matched = matched.filter(function (t) { return t.tag !== 'span' || !matched.some(function (other) { return ['button', 'a', 'label'].includes(other.tag) && other.label === t.label; }); });
        if (/弹窗|对话框/.test(clause) && !/标题|文字|文本/.test(clause)) {
            var allOverlays = targets.filter(function (t) { return t.tag === 'dialog'; });
            var roots = allOverlays.filter(function (t) { return t.id === t.surfaceId; });
            var overlays = roots.length ? roots : allOverlays;
            var named = overlays.filter(function (t) { return body.includes(t.label); });
            matched = named.length ? named : overlays.length === 1 ? overlays : [];
        }
        if (!matched.length && prior.length && !/(?:按钮|链接|弹窗|对话框|标题)/.test(clause))
            matched = prior;
        if (!matched.length)
            return "continue";
        prior = matched;
        for (var _f = 0, matched_1 = matched; _f < matched_1.length; _f++) {
            var target = matched_1[_f];
            for (var _g = 0, props_1 = props; _g < props_1.length; _g++) {
                var prop = props_1[_g];
                expectations.push(__assign(__assign({}, target), prop));
            }
        }
    };
    for (var _a = 0, _b = intent.split(/[，,。；;\n]/).map(function (s) { return s.trim(); }).filter(Boolean); _a < _b.length; _a++) {
        var clause = _b[_a];
        _loop_2(clause);
    }
    return __spreadArray([], new Map(expectations.map(function (e) { return [JSON.stringify([e.surfaceId, e.nodeId, e.id, e.tag, e.label, e.property]), e]; })).values(), true);
}
/** Called on the already isolated browser after startup and after opening an overlay.
 * Includes disabled controls; their computed styles are part of the visual contract. */
function checkVisibleStyleExpectations(page, expectations) {
    return __awaiter(this, void 0, void 0, function () {
        var results, failed, item;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!expectations.length)
                        return [2 /*return*/, []];
                    return [4 /*yield*/, page.waitForTimeout(120)];
                case 1:
                    _a.sent();
                    return [4 /*yield*/, page.evaluate(function (items) {
                            return items.map(function (item, index) {
                                var _a;
                                var scope = document.getElementById(item.surfaceId);
                                if (!scope)
                                    return { index: index, visible: false };
                                var candidates = __spreadArray([scope], Array.from(scope.querySelectorAll('*')), true);
                                var node = candidates.find(function (el) { return item.nodeId ? el.getAttribute('data-pm-node-id') === item.nodeId : item.id ? el.id === item.id : (item.tag === 'dialog' ? el.matches('.modal,.drawer,[role=dialog]') : el.tagName.toLowerCase() === item.tag) && (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, '').slice(0, item.tag === 'dialog' ? 60 : undefined) === item.label; });
                                if (!node)
                                    return { index: index, visible: false };
                                var style = getComputedStyle(node), rect = node.getBoundingClientRect();
                                if (!node.getClientRects().length || style.visibility === 'hidden' || style.display === 'none')
                                    return { index: index, visible: false };
                                var actual;
                                if (item.property === 'opacity') {
                                    var opacity = 1;
                                    for (var el = node; el; el = el.parentElement)
                                        opacity *= Number(getComputedStyle(el).opacity);
                                    actual = opacity;
                                }
                                else if (item.property === 'horizontalCenter')
                                    actual = Math.abs(rect.left + rect.width / 2 - innerWidth / 2);
                                else if (item.property === 'verticalCenter')
                                    actual = Math.abs(rect.top + rect.height / 2 - innerHeight / 2);
                                else
                                    actual = style[item.property];
                                var expected = item.expected, ok = false;
                                if (item.property === 'color' || item.property === 'backgroundColor') {
                                    var rgb = ((_a = String(actual).match(/[\d.]+/g)) === null || _a === void 0 ? void 0 : _a.map(Number)) || [];
                                    var _b = rgb[0], r = _b === void 0 ? 0 : _b, _c = rgb[1], g = _c === void 0 ? 0 : _c, _d = rgb[2], b = _d === void 0 ? 0 : _d, _e = rgb[3], a = _e === void 0 ? 1 : _e;
                                    var max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
                                    var hue = delta === 0 ? 0 : max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
                                    hue = (hue * 60 + 360) % 360;
                                    var name_1 = String(expected);
                                    if (name_1 === 'blue')
                                        ok = a > .95 && delta > 50 && hue >= 195 && hue <= 245;
                                    else if (name_1 === 'red')
                                        ok = a > .95 && delta > 50 && (hue <= 20 || hue >= 340);
                                    else if (name_1 === 'green')
                                        ok = a > .95 && delta > 50 && hue >= 80 && hue <= 165;
                                    else if (name_1 === 'black')
                                        ok = a > .95 && max <= 45;
                                    else if (name_1 === 'white')
                                        ok = a > .95 && min >= 240;
                                    else {
                                        var probe = document.createElement('span');
                                        probe.style.color = name_1;
                                        document.body.append(probe);
                                        expected = getComputedStyle(probe).color;
                                        probe.remove();
                                        ok = actual === expected;
                                    }
                                }
                                else if (item.property === 'textAlign')
                                    ok = actual === expected;
                                else if (item.property === 'horizontalCenter' || item.property === 'verticalCenter')
                                    ok = Number(actual) <= 4;
                                else
                                    ok = Math.abs(parseFloat(String(actual)) - Number(expected)) <= (item.property === 'opacity' ? .02 : 1);
                                return { index: index, visible: true, ok: ok, actual: actual, expected: expected };
                            });
                        }, expectations)];
                case 2:
                    results = _a.sent();
                    failed = results.find(function (r) { return r.visible && !r.ok; });
                    if (failed) {
                        item = expectations[failed.index];
                        throw new Error("\u6837\u5F0F\u9A8C\u6536\u5931\u8D25\uFF1A\u300C".concat(item.label, "\u300D(").concat(item.id || item.nodeId || item.surfaceId, ") ").concat(item.property, " \u671F\u671B ").concat(failed.expected, "\uFF0C\u8FD0\u884C\u540E\u5B9E\u9645 ").concat(failed.actual, "\u3002\u8BF7\u53EA\u4FEE\u590D\u8BE5\u76EE\u6807\u7684\u6837\u5F0F\uFF0C\u68C0\u67E5\u7981\u7528\u72B6\u6001\u3001\u7236\u7EA7\u900F\u660E\u5EA6\u53CA\u8986\u76D6\u89C4\u5219\uFF0C\u4E0D\u8981\u91CD\u7ED8\u9875\u9762\u6216\u66F4\u6539\u4E1A\u52A1\u72B6\u6001\u3002"));
                    }
                    return [2 /*return*/, results.filter(function (r) { return r.visible && r.ok; }).map(function (r) { return r.index; })];
            }
        });
    });
}

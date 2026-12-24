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
exports.checkAuthoredPrototypeBackdrops = checkAuthoredPrototypeBackdrops;
/** Validate only declared modality using browser geometry/paint. Business class,
 * ID and function names never establish a dialog or a backdrop. No DOM writes. */
function checkAuthoredPrototypeBackdrops(page) {
    return __awaiter(this, void 0, void 0, function () {
        var result;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, page.evaluate(function () {
                        var visible = [function (node) { var r = node.getBoundingClientRect(), s = getComputedStyle(node); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0; }][0];
                        var declared = Array.from(document.querySelectorAll('dialog:modal,[aria-modal="true"],[data-pm-modal="true"]')).filter(visible);
                        var panels = declared.filter(function (node) { return !declared.some(function (other) { return other !== node && node.contains(other); }); });
                        var opaque = [function (style) { return style.backgroundColor !== 'transparent' && style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none' || style.backdropFilter !== 'none'; }][0];
                        var coverage = [function (node) { var r = node.getBoundingClientRect(); return r.left <= 2 && r.top <= 2 && r.right >= innerWidth - 2 && r.bottom >= innerHeight - 2; }][0];
                        var config = window.__pmAuthorPreviewConfig;
                        var layers = Array.from(document.querySelectorAll('*')).filter(function (node) {
                            if (!visible(node) || panels.includes(node) || ((config === null || config === void 0 ? void 0 : config.pageIds) || []).includes(node.id))
                                return false;
                            if (Array.from(node.querySelectorAll('button,input,select,textarea,a[href]')).some(function (control) { return !panels.some(function (panel) { return panel === control || panel.contains(control); }); }))
                                return false;
                            var style = getComputedStyle(node);
                            return ['fixed', 'absolute'].includes(style.position) && coverage(node) && opaque(style);
                        });
                        var _loop_1 = function (panel) {
                            if (panel.closest('[aria-modal="false"],[data-pm-modal="false"]'))
                                return "continue";
                            var native = panel.closest('dialog');
                            if ((native === null || native === void 0 ? void 0 : native.matches(':modal')) && opaque(getComputedStyle(native, '::backdrop')))
                                return "continue";
                            // An authored full-viewport dialog owns that presentation. Do not invent a
                            // smaller card, a gray theme, or a new layout in order to validate it.
                            if (coverage(panel))
                                return "continue";
                            var rect = panel.getBoundingClientRect(), x = Math.max(0, Math.min(innerWidth - 1, rect.left + rect.width / 2)), y = Math.max(0, Math.min(innerHeight - 1, rect.top + rect.height / 2));
                            var top_1 = document.elementFromPoint(x, y);
                            var usable = Boolean(top_1 && (panel === top_1 || panel.contains(top_1) || panels.some(function (other) { return other !== panel && (other === top_1 || other.contains(top_1)); })));
                            var pseudo = Array.from(document.querySelectorAll('*')).some(function (node) { return ['::before', '::after'].some(function (part) {
                                var style = getComputedStyle(node, part);
                                return style.content !== 'none' && style.content !== 'normal' && style.position === 'fixed' && parseFloat(style.width) >= innerWidth - 2 && parseFloat(style.height) >= innerHeight - 2 && opaque(style);
                            }); });
                            if (!layers.length && !pseudo)
                                return { value: { issue: '已声明的模态对话框未显示覆盖预览区的背景层', ids: [] } };
                            if (!usable)
                                return { value: { issue: '已声明的模态对话框被背景层覆盖，操作不可达', ids: [] } };
                        };
                        for (var _i = 0, panels_1 = panels; _i < panels_1.length; _i++) {
                            var panel = panels_1[_i];
                            var state_1 = _loop_1(panel);
                            if (typeof state_1 === "object")
                                return state_1.value;
                        }
                        var targets = Array.from(document.querySelectorAll('[data-pm-target],[aria-controls],a[href^="#"]')).flatMap(function (node) { var _a; return __spreadArray(__spreadArray([node.getAttribute('data-pm-target') || ''], (node.getAttribute('aria-controls') || '').split(/\s+/), true), [((_a = node.getAttribute('href')) === null || _a === void 0 ? void 0 : _a.slice(1)) || ''], false); });
                        return { issue: '', ids: __spreadArray([], new Set(__spreadArray(__spreadArray([], panels.map(function (node) { return node.id; }), true), __spreadArray(__spreadArray([], ((config === null || config === void 0 ? void 0 : config.pageIds) || []), true), targets, true).filter(function (id) { var node = document.getElementById(id); return node && visible(node); }), true).filter(Boolean)), true) };
                    })];
                case 1:
                    result = _a.sent();
                    if (result.issue)
                        throw new Error('预览交互验收失败：' + result.issue);
                    return [2 /*return*/, result.ids];
            }
        });
    });
}

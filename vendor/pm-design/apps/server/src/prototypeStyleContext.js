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
exports.mappedPrototypeStyle = void 0;
exports.resolvePrototypeStyle = resolvePrototypeStyle;
var nativeSkillUses_js_1 = require("./nativeSkillUses.js");
var nativeSkills_js_1 = require("./nativeSkills.js");
var prototypeStyles_js_1 = require("../../web/src/prototypeStyles.js");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var styleTemplates_js_1 = require("./styleTemplates.js");
var styleTokenSchema_js_1 = require("./styleTokenSchema.js");
var prototypeStylePrompt_js_1 = require("./prototypeStylePrompt.js");
Object.defineProperty(exports, "mappedPrototypeStyle", { enumerable: true, get: function () { return prototypeStylePrompt_js_1.mappedPrototypeStyle; } });
function resolvePrototypeStyle(userId, platform, requestedId, requestedName, agent) {
    return __awaiter(this, void 0, void 0, function () {
        var skill, builtin, bridge, templates, response, choices, chosen;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if ((0, nativeSkills_js_1.isNativeSkillId)(requestedId)) {
                        (0, nativeSkillUses_js_1.assertNativeSkillUse)(userId, requestedId, 'prototype');
                        skill = (0, nativeSkills_js_1.readNativeSkill)(requestedId, agent);
                        return [2 /*return*/, { id: requestedId, name: skill.name, prompt: skill.content, tokens: {}, nativeSkill: true }];
                    }
                    builtin = prototypeStyles_js_1.PROTOTYPE_STYLES.find(function (s) { var _a; return (((_a = s.tokens.base) === null || _a === void 0 ? void 0 : _a.platform) || 'web') === platform && (!requestedId && !requestedName || s.id === requestedId || !requestedId && s.name === requestedName); });
                    if (builtin)
                        return [2 /*return*/, __assign(__assign({}, builtin), { tokens: (0, styleTokenSchema_js_1.normalizeStyleTokens)(builtin.tokens) })];
                    bridge = (0, cloudDataBridge_js_1.getCloudBridge)();
                    if (!bridge) return [3 /*break*/, 2];
                    return [4 /*yield*/, (0, cloudDataBridge_js_1.cloudFetchJson)(bridge.base, bridge.token, '/api/style-templates')];
                case 1:
                    response = _a.sent();
                    if (!response.ok)
                        throw new Error(response.data.error || '无法读取团队样式 Skill');
                    templates = response.data.templates || [];
                    return [3 /*break*/, 3];
                case 2:
                    templates = (0, styleTemplates_js_1.listStyleTemplates)(userId);
                    _a.label = 3;
                case 3:
                    choices = __spreadArray(__spreadArray([], prototypeStyles_js_1.PROTOTYPE_STYLES, true), templates.map(function (t) { return (__assign(__assign({}, t), { id: 'user:' + t.id })); }), true).filter(function (s) { var _a; return (((_a = s.tokens.base) === null || _a === void 0 ? void 0 : _a.platform) || 'web') === platform; });
                    chosen = requestedId ? choices.find(function (s) { return s.id === requestedId; }) : requestedName ? choices.find(function (s) { return s.name === requestedName; }) : choices[0];
                    if (!chosen)
                        throw new Error("\u6240\u9009\u6837\u5F0F Skill \u4E0D\u5B58\u5728\u6216\u4E0D\u5C5E\u4E8E".concat(platform === 'mobile' ? '移动端' : 'Web端', "\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9"));
                    return [2 /*return*/, __assign(__assign({}, chosen), { tokens: (0, styleTokenSchema_js_1.normalizeStyleTokens)(chosen.tokens) })];
            }
        });
    });
}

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
Object.defineProperty(exports, "__esModule", { value: true });
exports.mappedPrototypeStyle = mappedPrototypeStyle;
exports.stylePlatform = stylePlatform;
exports.ensurePrototypeStylePrompt = ensurePrototypeStylePrompt;
exports.embeddedStyleReference = embeddedStyleReference;
exports.replaceEmbeddedStyle = replaceEmbeddedStyle;
var styleTokenSchema_js_1 = require("./styleTokenSchema.js");
var styleModules_js_1 = require("../../shared/styleModules.js");
var prototypePromptPolicy_js_1 = require("./prototypePromptPolicy.js");
function mappedPrototypeStyle(style, platform, modules) {
    var resolved = (0, styleModules_js_1.resolveStyleModules)(style.tokens, platform, modules);
    var note = "\u3010\u6837\u5F0F\u6A21\u5757\u6620\u5C04 v1\u3011\u672C\u8F6E\u5F15\u7528\uFF1A".concat(resolved.modules.join('、'), "\u3002\u7528\u6237\u672C\u6B21\u660E\u786E\u8981\u6C42 > \u6240\u9009 Skill \u7684\u5F53\u524D\u7EC4\u4EF6\u4E13\u5C5E\u89C4\u5219 > Skill \u57FA\u7840\u98CE\u683C > \u516C\u5171\u515C\u5E95\u3002\u9002\u7528\u4E8E\u83DC\u5355\u3001\u9875\u7B7E\u3001\u67E5\u8BE2\u3001\u5217\u8868\u3001\u6309\u94AE\u3001\u8868\u5355\u3001\u8BE6\u60C5\u3001\u5F39\u7A97\u53CA\u62BD\u5C49\u3002Skill \u5DF2\u5B9A\u4E49\u5B57\u6BB5\u4F18\u5148\uFF1B\u7F3A\u5931\u5B57\u6BB5\u8865\u5165").concat(platform === 'mobile' ? '移动端' : 'Web端', "\u5B98\u65B9\u7EC4\u4EF6\u6837\u5F0F\u3002").concat(modules ? '仅用于本轮所选组件，不是整页换肤授权。' : '本轮生成使用完整样式规范。', "\u7EC4\u4EF6\u4E13\u5C5E\u89C6\u89C9\u89C4\u5219\u4F7F\u7528\u7A33\u5B9A\u7EC4\u4EF6/\u8868\u9762 ID \u9650\u5B9A\u9009\u62E9\u5668\uFF1B\u516C\u5171\u89C4\u5219\u4E0D\u53EF\u56E0\u52A0 ID \u9694\u79BB\u800C\u53CD\u8FC7\u6765\u8986\u76D6\u4E13\u5C5E\u89C4\u5219\uFF0C\u4E0D\u5F97\u7ED9\u516C\u5171\u89C6\u89C9\u9ED8\u8BA4\u503C\u52A0 !important\u3002\u516C\u5171\u89C4\u5219\u53EA\u8865\u7F3A\u5931\u9879\uFF1B\u4FDD\u7559\u5FC5\u8981\u7684\u6253\u5F00\u3001\u5173\u95ED\u3001\u9009\u4E2D\u3001\u7981\u7528\u7B49\u4EA4\u4E92\u72B6\u6001\u3002");
    if (style.nativeSkill)
        return __assign(__assign({}, style), { prompt: ["\u3010\u89C6\u89C9\u6837\u5F0F\u6A21\u7248\uFF1A".concat(style.name, "\u3011"), style.prompt, note, '【视觉样式模版结束】'].join('\n') });
    return __assign(__assign({}, style), { prompt: [(0, styleTokenSchema_js_1.tokensToPrompt)(style.name, resolved.tokens, style.extraCode || ''), note, '【视觉样式模版结束】'].join('\n') });
}
function stylePlatform(task) {
    return /(?:适用端|覆盖端口|平台|端类型)[：:]\s*(?:移动|手机|小程序)|(?:生成|设计|新增|修改)[^\n]{0,10}(?:移动端|手机端|小程序)/.test((0, prototypePromptPolicy_js_1.prototypeBusinessText)(task)) || /(?:^|\n)适用端[：:]\s*(?:移动|手机|小程序)/.test(task) ? 'mobile' : 'web';
}
/** Legacy entry point: a selected prototype Skill is now the complete specification. */
function ensurePrototypeStylePrompt(task, _platform) {
    if (_platform === void 0) { _platform = stylePlatform(task); }
    return task;
}
function embeddedStyleReference(task) {
    var _a, _b, _c;
    var id = (_a = task.match(/【样式模[版板]】\s*id=([^\s·\n]+)/)) === null || _a === void 0 ? void 0 : _a[1];
    var name = (_c = (_b = task.match(/【视觉样式模[版板][：:]([^\n】（(]+)/)) === null || _b === void 0 ? void 0 : _b[1]) === null || _c === void 0 ? void 0 : _c.trim();
    return { id: id, name: name };
}
/** Replace only the delimited style, leaving the complete business request untouched. */
function replaceEmbeddedStyle(task, prompt) {
    var pattern = /【视觉样式模[版板](?:[：:][^\n】]*)?】[\s\S]*?【(?:视觉)?样式模[版板]结束】/g;
    var cleaned = task.replace(pattern, '').replace(/【样式模[版板]】[^\n]*/g, '');
    return cleaned + '\n\n' + prompt;
}

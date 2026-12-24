"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateXiaopDraft = validateXiaopDraft;
exports.validateXiaopNavigation = validateXiaopNavigation;
exports.validateXiaopPages = validateXiaopPages;
var parse5_1 = require("parse5");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
var impactScopes_js_1 = require("./impactScopes.js");
var prdSkillFormat_js_1 = require("./prdSkillFormat.js");
function validateXiaopDraft(type, content, layout) {
    if (layout === void 0) { layout = 'web-app'; }
    if (!['requirements', 'prd', 'prototype', 'prd_review'].includes(String(type)) || typeof content !== 'string' || !content.trim() || content.length > 500000)
        return '文档类型或内容无效';
    if (type === 'prd_review') {
        for (var _i = 0, _a = ['总评', '检查结果', '阻塞项', '建议项', '下一步']; _i < _a.length; _i++) {
            var title = _a[_i];
            if (!content.includes(title))
                return '评审缺少：' + title;
        }
        return /\|.+\|/.test(content) ? null : '评审检查结果应使用表格';
    }
    if (type === 'prototype') {
        if (!/<html\b/i.test(content) || !/<\/html>/i.test(content))
            return '原型必须为完整单文件 HTML';
        var structuralError = (0, prototypeSafety_js_1.validatePrototypeStructureComplete)(content);
        if (structuralError)
            return structuralError;
        var placeholderError = validateXiaopPages(content);
        if (placeholderError)
            return placeholderError;
        if (!['web-app', 'mobile', 'component'].includes(String(layout)))
            return '原型布局类型无效';
        if (layout === 'web-app')
            return validateXiaopNavigation(content);
        return null;
    }
    if (type === 'requirements') {
        for (var _b = 0, _c = ['需求本质', '需求全貌', '待补充问题']; _b < _c.length; _b++) {
            var title = _c[_b];
            if (!new RegExp("^##\\s+(?:[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341\u3001.\\s]+)?".concat(title), 'm').test(content))
                return "\u9700\u6C42\u5206\u6790\u7F3A\u5C11\u4E8C\u7EA7\u6807\u9898\uFF1A".concat(title);
        }
        var questions = content.split(/##\s+[^\n]*待补充问题/)[1] || '';
        if (!/\|\s*问题\s*\|\s*用户填写\s*\|/.test(questions))
            return '待补充问题必须使用“问题 | 用户填写”两列表格';
        return null;
    }
    var structure = (0, impactScopes_js_1.validatePrdImpactScopeStructure)(content);
    if (!structure.ok)
        return structure.errors.join('；');
    var format = (0, prdSkillFormat_js_1.validateGeneratedPrdSkillFormat)(content, structure.modules);
    return format.ok ? null : format.errors.join('；');
}
function validateXiaopNavigation(html) {
    var root = (0, parse5_1.parse)(html);
    var attr = function (n, key) { var _a, _b; return (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value; };
    var visible = function (n) { return attr(n, 'hidden') === undefined && attr(n, 'aria-hidden') !== 'true' && !/(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attr(n, 'style') || ''); };
    var interactive = function (n) { return visible(n) && (['a', 'button'].includes(n.tagName || '') || ['link', 'menuitem', 'button'].includes(attr(n, 'role') || '') || (n.childNodes || []).some(interactive)); };
    // An explicitly disabled current menu is valid for a single-page or display-only shell.
    // Do not force the model to invent navigation handlers just to satisfy acceptance.
    var currentStaticItem = function (n) { return visible(n) && ((attr(n, 'aria-disabled') === 'true' && (attr(n, 'aria-current') === 'page' || /(?:^|\s)(?:current|active|is-active)(?:\s|$)/.test(attr(n, 'class') || '')) && (n.childNodes || []).some(function (c) { var _a, _b; return Boolean((_a = c.value) === null || _a === void 0 ? void 0 : _a.trim()) || Boolean((_b = c.childNodes) === null || _b === void 0 ? void 0 : _b.length); })) ||
        (n.childNodes || []).some(currentStaticItem)); };
    var hasAction = function (n) { return Boolean(attr(n, 'onclick') || attr(n, 'href') || ['button', 'a', 'input', 'select'].includes(n.tagName || '')) || (n.childNodes || []).some(hasAction); };
    var find = function (n) { return visible(n) && (((n.tagName === 'nav' || attr(n, 'role') === 'navigation') && (interactive(n) || (!hasAction(n) && currentStaticItem(n)))) ||
        (n.childNodes || []).some(find)); };
    return find(root) ? null : '完整 Web 后台原型缺少可操作的菜单导航。补上默认可见的侧栏 nav（或 role="navigation"），含业务菜单链接或按钮、当前项高亮和页面切换；保留顶部页签及已有业务内容。不要把列表状态筛选充当系统菜单。';
}
function validateXiaopPages(html) {
    var root = (0, parse5_1.parse)(html);
    var attr = function (n, key) { var _a, _b; return ((_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value) || ''; };
    var text = function (n) { return ['script', 'style'].includes(n.tagName || '') ? '' : (n.value || '') + (n.childNodes || []).map(text).join(''); };
    var errors = [];
    var walk = function (n) {
        if (attr(n, 'class').split(/\s+/).includes('screen')) {
            var body = text(n).trim();
            if (body.length < 250 && /模块建设中|将在后续版本开放|页面建设中|功能开发中|敬请期待|占位页面|待实现/.test(body))
                errors.push(attr(n, 'data-title') || attr(n, 'data-scope') || attr(n, 'id'));
        }
        (n.childNodes || []).forEach(walk);
    };
    walk(root);
    return errors.length ? '原型包含未实现的占位页面：' + errors.join('、') + '。删除用户未要求的菜单和页面；用户要求的范围必须实现具体界面和交互，不得用建设中占位。' : null;
}

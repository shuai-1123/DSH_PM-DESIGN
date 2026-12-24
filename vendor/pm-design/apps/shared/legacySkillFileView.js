"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.splitSavedSkillFiles = splitSavedSkillFiles;
exports.editableSavedSkillPackage = editableSavedSkillPackage;
var skillPackageFiles_js_1 = require("./skillPackageFiles.js");
var prototypeSkillFilePaths_js_1 = require("./prototypeSkillFilePaths.js");
/** A reversible editing view of the saved text, not a replacement with a newer official seed. */
function splitSavedSkillFiles(kind, source) {
    var _a, _b, _c, _d;
    var starts = [];
    var offset = 0, fence = '', length = 0;
    for (var _i = 0, _e = source.match(/[^\n]*\n|[^\n]+$/g) || []; _i < _e.length; _i++) {
        var line = _e[_i];
        var text = line.replace(/\r?\n$/, '');
        var code = text.match(/^ {0,3}(`{3,}|~{3,})/);
        if (code) {
            if (!fence) {
                fence = code[1][0];
                length = code[1].length;
            }
            else if (code[1][0] === fence && code[1].length >= length && /^ {0,3}[`~]+\s*$/.test(text))
                fence = '';
            offset += line.length;
            continue;
        }
        if (!fence) {
            var heading = text.match(/^(#{2,3})\s+(.+?)\s*$/);
            if (heading && (heading[1].length === 2 || /\[(?:component|style):/.test(heading[2]) || kind === 'prototype' && /按钮尺寸/.test(heading[2])))
                starts.push({ at: offset, title: heading[2] });
        }
        offset += line.length;
    }
    if (!starts.length)
        return undefined;
    var files = Object.create(null);
    var add = function (path, text) { var _a; files[path] = { encoding: 'utf8', content: (((_a = files[path]) === null || _a === void 0 ? void 0 : _a.content) || '') + text }; };
    for (var _f = 0, _g = starts.entries(); _f < _g.length; _f++) {
        var _h = _g[_f], i = _h[0], part = _h[1];
        var path = void 0;
        var title = part.title;
        var component = (_a = title.match(/\[component:([a-zA-Z]+)\]/)) === null || _a === void 0 ? void 0 : _a[1];
        var style = (_b = title.match(/\[style:([^\]]+)\]/)) === null || _b === void 0 ? void 0 : _b[1];
        if (kind === 'prototype') {
            if (component && Object.hasOwn(prototypeSkillFilePaths_js_1.PROTOTYPE_SKILL_FILE_PATHS, component))
                path = prototypeSkillFilePaths_js_1.PROTOTYPE_SKILL_FILE_PATHS[component];
            else if (style) {
                var mapping = { table: 'list', card: 'detail', modal: 'formDialog', form: 'query', button: 'action' };
                path = prototypeSkillFilePaths_js_1.PROTOTYPE_SKILL_FILE_PATHS[Object.hasOwn(mapping, style) ? mapping[style] : 'foundation'];
            }
            else if (/生成规则/.test(title))
                path = 'references/generation.md';
            else if (/输出|交付要求|交付约束/.test(title))
                path = 'references/delivery.md';
            else if (/按钮/.test(title))
                path = 'references/styles/buttons.md';
            else if (/交互|跳转|弹窗|抽屉/.test(title))
                path = 'references/interaction.md';
            else if (/布局|页面|菜单|导航/.test(title))
                path = 'references/layout.md';
            else if (/视觉|样式|基础风格/.test(title))
                path = 'references/styles/foundation.md';
            else
                path = 'references/notes.md';
        }
        else if (/分析结构|分析方法|分析流程|分析步骤/.test(title))
            path = 'references/method.md';
        else if (/输出格式|输出结构|输出模板/.test(title))
            path = 'references/template.md';
        else if (/输出要求|输出约束|交付要求|交付约束|绝对禁止/.test(title))
            path = 'references/delivery.md';
        else if (/检查清单|待补充|评分口径|待确认/.test(title))
            path = 'references/checklist.md';
        else if (kind === 'prd' && /各小节|每个影响范围章节|怎么写/.test(title))
            path = 'references/writing.md';
        else if (/结构|骨架|模板|示例|建议章节/.test(title))
            path = 'references/template.md';
        else
            path = 'references/method.md';
        add(path, source.slice(part.at, (_d = (_c = starts[i + 1]) === null || _c === void 0 ? void 0 : _c.at) !== null && _d !== void 0 ? _d : source.length));
    }
    var preamble = source.slice(0, starts[0].at);
    files['SKILL.md'] = { encoding: 'utf8', content: preamble + (preamble.endsWith('\n') ? '\n' : '\n\n') + '## 文件目录\n\n' + Object.keys(files).map(function (path) { return '- `' + path + '`'; }).join('\n') + '\n\n以上文件根据当前保存的正文拆分，请结合各文件完成本次任务。\n' };
    try {
        return (0, skillPackageFiles_js_1.validateSkillPackageFiles)(files);
    }
    catch (_j) {
        return undefined;
    }
}
function editableSavedSkillPackage(kind, json, content) { var saved = (0, skillPackageFiles_js_1.storedSkillPackage)(json, content); var packageFiles = saved || splitSavedSkillFiles(kind, content); return { packageFiles: packageFiles, packageFilesDerived: Boolean(packageFiles && (!json || json === '{}')) }; }

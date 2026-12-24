"use strict";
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
exports.INSTRUCTION_SKILL_FILE = exports.MAX_SKILL_PACKAGE_FILES = exports.MAX_SKILL_PACKAGE_BYTES = void 0;
exports.safeSkillFilePath = safeSkillFilePath;
exports.skillFileBytes = skillFileBytes;
exports.validateSkillPackageFiles = validateSkillPackageFiles;
exports.instructionSkillFiles = instructionSkillFiles;
exports.compileSkillPackage = compileSkillPackage;
exports.recoverLegacySkillPackage = recoverLegacySkillPackage;
exports.storedSkillPackage = storedSkillPackage;
exports.MAX_SKILL_PACKAGE_BYTES = 12 * 1024 * 1024;
exports.MAX_SKILL_PACKAGE_FILES = 200;
exports.INSTRUCTION_SKILL_FILE = /^(?:SKILL\.md|README(?:-[\w-]+)?\.md|agents\/[\w./-]+\.ya?ml|references\/[\w./-]+\.(?:md|txt|json|ya?ml)|assets\/[\w./-]+\.(?:md|txt))$/i;
function safeSkillFilePath(path) { return Boolean(path && path.length <= 512 && !/[\\:\x00-\x1f]/.test(path) && !path.startsWith('/') && path.split('/').every(function (part) { return part && part !== '.' && part !== '..' && !['__proto__', 'constructor', 'prototype'].includes(part); })); }
function skillFileBytes(file) { return file.encoding === 'utf8' ? new TextEncoder().encode(file.content).length : Math.floor(file.content.length * 3 / 4) - (file.content.endsWith('==') ? 2 : file.content.endsWith('=') ? 1 : 0); }
function validateSkillPackageFiles(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
        throw new Error('Skill 文件包格式无效');
    var entries = Object.entries(input);
    if (entries.length > exports.MAX_SKILL_PACKAGE_FILES)
        throw new Error("Skill \u6587\u4EF6\u4E0D\u80FD\u8D85\u8FC7 ".concat(exports.MAX_SKILL_PACKAGE_FILES, " \u4E2A"));
    var files = Object.create(null);
    var total = 0;
    for (var _i = 0, entries_1 = entries; _i < entries_1.length; _i++) {
        var _a = entries_1[_i], path = _a[0], file = _a[1];
        if (!safeSkillFilePath(path))
            throw new Error('Skill 文件路径无效：' + path);
        var value = file;
        if (!value || typeof value.content !== 'string' || !['utf8', 'base64'].includes(value.encoding))
            throw new Error('Skill 文件内容无效：' + path);
        if (value.content.length > exports.MAX_SKILL_PACKAGE_BYTES * 1.4)
            throw new Error('Skill 文件包不能超过 12MB');
        if (value.encoding === 'base64' && (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value.content)))
            throw new Error('二进制文件编码无效：' + path);
        total += skillFileBytes(value);
        if (total > exports.MAX_SKILL_PACKAGE_BYTES)
            throw new Error('Skill 文件包不能超过 12MB');
        files[path] = { encoding: value.encoding, content: value.content };
    }
    if (!files['SKILL.md'] || files['SKILL.md'].encoding !== 'utf8' || !files['SKILL.md'].content.trim())
        throw new Error('SKILL.md 不能为空');
    return files;
}
function instructionSkillFiles(files) { var result = Object.create(null); for (var _i = 0, _a = Object.entries(files); _i < _a.length; _i++) {
    var _b = _a[_i], path = _b[0], file = _b[1];
    if (file.encoding === 'utf8' && exports.INSTRUCTION_SKILL_FILE.test(path))
        result[path] = file.content;
} return result; }
function compileSkillPackage(files) {
    var text = instructionSkillFiles(files);
    var resources = Object.entries(text).filter(function (_a) {
        var path = _a[0];
        return path !== 'SKILL.md';
    }).sort(function (_a, _b) {
        var a = _a[0];
        var b = _b[0];
        return a.localeCompare(b);
    });
    var content = text['SKILL.md'] + (resources.length ? '\n\n【Skill 包内文本资源】以下路径对应的内容已附在正文中，无需访问原始相对路径。\n' + resources.map(function (_a) {
        var path = _a[0], text = _a[1];
        var fence = '`'.repeat(Math.max.apply(Math, __spreadArray([3], (text.match(/`+/g) || []).map(function (run) { return run.length + 1; }), false)));
        return "\n\u8D44\u6E90\uFF1A".concat(path, "\n").concat(fence, "text\n").concat(text, "\n").concat(fence);
    }).join('\n') : '');
    if (new TextEncoder().encode(content).length > 2 * 1024 * 1024)
        throw new Error('Skill 正文与引用文本总大小不能超过 2MB');
    return content;
}
/** Recover older imports that stored references as fenced appendices. Never invent missing files. */
function recoverLegacySkillPackage(content) {
    var marker = '\n\n【Skill 包内文本资源】以下路径对应的内容已附在正文中，无需访问原始相对路径。\n';
    var i = content.indexOf(marker);
    if (i < 0)
        return undefined;
    var files = Object.create(null);
    files['SKILL.md'] = { encoding: 'utf8', content: content.slice(0, i) };
    var tail = content.slice(i + marker.length);
    var pattern = /^资源：([^\n]+)\n(`{3,})text\n([\s\S]*?)\n\2(?=\n|$)/gm;
    for (var _i = 0, _a = tail.matchAll(pattern); _i < _a.length; _i++) {
        var match = _a[_i];
        if (!safeSkillFilePath(match[1]) || files[match[1]])
            return undefined;
        files[match[1]] = { encoding: 'utf8', content: match[3] };
    }
    // Only recover a fully understood appendix; arbitrary historical edits remain in the original document.
    if (Object.keys(files).length === 1 || tail.replace(pattern, '').trim())
        return undefined;
    return validateSkillPackageFiles(files);
}
function storedSkillPackage(json, content) { if (typeof json === 'string' && json && json !== '{}') {
    try {
        return validateSkillPackageFiles(JSON.parse(json));
    }
    catch (_a) {
        throw new Error('Skill 文件包无法读取，请恢复备份后重试');
    }
} return recoverLegacySkillPackage(content); }

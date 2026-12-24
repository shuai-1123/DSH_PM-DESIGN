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
exports.officialSkillContentMatches = officialSkillContentMatches;
exports.officialPrototypeStylePackage = officialPrototypeStylePackage;
exports.officialSkillPackageForContent = officialSkillPackageForContent;
exports.currentOfficialPackage = currentOfficialPackage;
exports.knownOfficialName = knownOfficialName;
var prototypeSkillFilePaths_js_1 = require("../../shared/prototypeSkillFilePaths.js");
var officialSkills_generated_js_1 = require("./team-storage/officialSkills.generated.js");
var prototypeStyles_js_1 = require("../../web/src/prototypeStyles.js");
var prototypeSkillSections_js_1 = require("../../web/src/prototypeSkillSections.js");
var unifiedPrototypeSkill_js_1 = require("../../shared/unifiedPrototypeSkill.js");
var skillPackageFiles_js_1 = require("../../shared/skillPackageFiles.js");
var prototypePromptPolicy_js_1 = require("./prototypePromptPolicy.js");
function officialSkillContentMatches(kind, content) { var seed = officialSkills_generated_js_1.officialSkills.find(function (s) { return s.kind === kind; }); return Boolean(seed && __spreadArray([seed.content, seed.legacyContent], ('previousContents' in seed ? seed.previousContents : []), true).some(function (text) { return text.trim() === content.trim(); })); }
function officialPrototypeStylePackage(name, legacy, includePlatforms) {
    var _a;
    if (includePlatforms === void 0) { includePlatforms = true; }
    var files = Object.create(null);
    var interaction = ((_a = legacy.match(/^交互与结构：[^\n]+/m)) === null || _a === void 0 ? void 0 : _a[0]) || '';
    var source = interaction ? legacy.replace(interaction, '') : legacy;
    for (var _i = 0, PROTOTYPE_SKILL_SECTIONS_1 = prototypeSkillSections_js_1.PROTOTYPE_SKILL_SECTIONS; _i < PROTOTYPE_SKILL_SECTIONS_1.length; _i++) {
        var section = PROTOTYPE_SKILL_SECTIONS_1[_i];
        var body = (0, prototypeSkillSections_js_1.readPrototypeSkillSection)(source, section.id);
        if (!body && ['rules', 'extra'].includes(section.id))
            continue;
        if (!body)
            body = "# ".concat(section.label, "\n\n\u6CBF\u7528\u57FA\u7840\u98CE\u683C\uFF1B\u6B64\u7EC4\u4EF6\u5C1A\u672A\u914D\u7F6E\u5355\u72EC\u7684\u89C6\u89C9\u89C4\u5219\uFF0C\u4EC5\u5728\u4E1A\u52A1\u9700\u8981\u8BE5\u7EC4\u4EF6\u65F6\u4F7F\u7528\u3002");
        var file = prototypeSkillFilePaths_js_1.PROTOTYPE_SKILL_FILE_PATHS[section.id];
        files[file] = { encoding: 'utf8', content: body };
    }
    if (interaction)
        files['references/interaction.md'] = { encoding: 'utf8', content: '# 交互与结构\n\n' + interaction };
    if (includePlatforms) {
        var seed = officialSkills_generated_js_1.officialSkills.find(function (s) { return s.kind === 'prototype'; });
        for (var _b = 0, _c = ['references/platforms.md', 'references/styles/shared.md', 'references/styles/web.md', 'references/styles/mobile.md']; _b < _c.length; _b++) {
            var key = _c[_b];
            files[key] = seed.packageFiles[key];
        }
    }
    files['SKILL.md'] = { encoding: 'utf8', content: "# ".concat(name, "\n\n\u8FD9\u662F\u4E00\u4E2A\u5B8C\u6574\u539F\u578B Skill\u3002\u751F\u6210\u89C4\u5219\u3001\u4EA4\u4E92\u8981\u6C42\u548C\u7EC4\u4EF6\u89C6\u89C9\u89C4\u5219\u6309\u6587\u4EF6\u7EF4\u62A4\u3002\n\n## \u6587\u4EF6\u76EE\u5F55\n").concat(Object.keys(files).sort().map(function (path) { return '- `' + path + '`'; }).join('\n'), "\n\n## \u89C6\u89C9\u89C4\u8303\n\u89C6\u89C9\u6309 references/styles/ \u5185\u7684\u57FA\u7840\u98CE\u683C\u548C\u7EC4\u4EF6\u6587\u4EF6\u7EF4\u62A4\u3002\n\n## \u4F7F\u7528\u65B9\u5F0F\n\u8BFB\u53D6\u672C\u8F6E\u9700\u8981\u7684\u89C4\u5219\u6587\u4EF6\uFF1B\u7EC4\u4EF6\u4E13\u5C5E\u89C6\u89C9\u89C4\u5219\u4F18\u5148\u4E8E\u57FA\u7840\u98CE\u683C\uFF0C\u7528\u6237\u672C\u6B21\u660E\u786E\u8981\u6C42\u4F18\u5148\u3002\u6A21\u677F\u793A\u4F8B\u4E0D\u6269\u5927\u4E1A\u52A1\u8303\u56F4\uFF0C\u4E0D\u53E0\u52A0\u53E6\u4E00\u5957\u9ED8\u8BA4\u6837\u5F0F\u3002\u7CFB\u7EDF\u6743\u9650\u3001\u8303\u56F4\u3001\u7A33\u5B9A\u8282\u70B9\u548C\u4FDD\u5B58\u534F\u8BAE\u4ECD\u7531\u5BBF\u4E3B\u7A0B\u5E8F\u7EF4\u62A4\u3002\n") };
    return (0, skillPackageFiles_js_1.validateSkillPackageFiles)(files);
}
var prototypeVariants;
/** Only exact canonical seeds are converted; one character of user edits makes a row ineligible. */
function officialSkillPackageForContent(kind, content) {
    var seed = officialSkills_generated_js_1.officialSkills.find(function (s) { return s.kind === kind; });
    if (!seed)
        return undefined;
    if (officialSkillContentMatches(kind, content))
        return (0, skillPackageFiles_js_1.validateSkillPackageFiles)(seed.packageFiles);
    if (kind === 'prototype') {
        if (!prototypeVariants) {
            prototypeVariants = [];
            for (var _i = 0, PROTOTYPE_STYLES_1 = prototypeStyles_js_1.PROTOTYPE_STYLES; _i < PROTOTYPE_STYLES_1.length; _i++) {
                var style = PROTOTYPE_STYLES_1[_i];
                for (var _a = 0, _b = [seed.content, (0, prototypePromptPolicy_js_1.prototypeSkillContent)(seed.legacyContent), (0, prototypePromptPolicy_js_1.prototypeSkillContent)(seed.legacyContent).replace(prototypePromptPolicy_js_1.MULTI_PLATFORM_PROTOTYPE_CONTRACT + '\n', ''), seed.legacyContent]; _a < _b.length; _a++) {
                    var rules = _b[_a];
                    var legacy = (0, unifiedPrototypeSkill_js_1.completePrototypeSkill)(style.name, rules, style.prompt);
                    var files = officialPrototypeStylePackage(style.name, legacy);
                    prototypeVariants.push({ content: legacy.trim(), files: files }, { content: (0, skillPackageFiles_js_1.compileSkillPackage)(files).trim(), files: files }, { content: (0, skillPackageFiles_js_1.compileSkillPackage)(officialPrototypeStylePackage(style.name, legacy, false)).trim(), files: files });
                }
            }
        }
        var matched = prototypeVariants.find(function (variant) { return variant.content === content.trim(); });
        if (matched)
            return (0, skillPackageFiles_js_1.validateSkillPackageFiles)(matched.files);
    }
    return undefined;
}
function currentOfficialPackage(kind, name) {
    var seed = officialSkills_generated_js_1.officialSkills.find(function (s) { return s.kind === kind; });
    if (!seed)
        return undefined;
    var style = kind === 'prototype' ? prototypeStyles_js_1.PROTOTYPE_STYLES.find(function (s) { return s.name === name; }) : undefined;
    return style ? officialPrototypeStylePackage(style.name, (0, unifiedPrototypeSkill_js_1.completePrototypeSkill)(style.name, (0, prototypePromptPolicy_js_1.prototypeSkillContent)(seed.legacyContent), style.prompt)) : (0, skillPackageFiles_js_1.validateSkillPackageFiles)(seed.packageFiles);
}
function knownOfficialName(kind, name) {
    var seed = officialSkills_generated_js_1.officialSkills.find(function (s) { return s.kind === kind; });
    return name === (seed === null || seed === void 0 ? void 0 : seed.name) || (kind === 'prototype' && (__spreadArray(['原型', 'PM Design 官方 Skill'], prototypeStyles_js_1.PROTOTYPE_STYLES.map(function (s) { return s.name; }), true).includes(name)));
}

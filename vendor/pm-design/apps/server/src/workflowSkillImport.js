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
Object.defineProperty(exports, "__esModule", { value: true });
exports.WORKFLOW_SKILL_KINDS = void 0;
exports.workflowSkillKind = workflowSkillKind;
exports.workflowSkillTemplate = workflowSkillTemplate;
exports.readWorkflowSkillImport = readWorkflowSkillImport;
var skillPackageFiles_js_1 = require("../../shared/skillPackageFiles.js");
var skillPackage_js_1 = require("./skillPackage.js");
exports.WORKFLOW_SKILL_KINDS = ["requirements", "prd", "prototype", "prd_review"];
function workflowSkillKind(value) {
    if (!exports.WORKFLOW_SKILL_KINDS.includes(value))
        throw new Error("请选择有效的 Skill 类型");
    return value;
}
/** 将包内文本资源连同路径保存在可编辑 Skill 正文中；不会执行导入的代码。 */
function workflowSkillTemplate(kind, skill) {
    var selectedKind = workflowSkillKind(kind);
    if (!skill.entryContent.trim())
        throw new Error("SKILL.md 内容不能为空");
    var packageFiles = (0, skillPackageFiles_js_1.validateSkillPackageFiles)(skill.packageFiles || Object.fromEntries(Object.entries(__assign(__assign({}, skill.files), { 'SKILL.md': skill.entryContent })).map(function (_a) {
        var path = _a[0], content = _a[1];
        return [path, { encoding: 'utf8', content: content }];
    })));
    var content = (0, skillPackageFiles_js_1.compileSkillPackage)(packageFiles);
    return { kind: selectedKind, name: skill.name.slice(0, 200), description: (skill.description || '').slice(0, 20000), content: content, setDefault: false, packageFiles: packageFiles };
}
function readWorkflowSkillImport(kind, input, archive) {
    return __awaiter(this, void 0, void 0, function () {
        var _a, _b, packageFiles, entry_1, name_1, _c, _d, entry, name, description;
        var _e, _f, _g, _h, _j, _k;
        return __generator(this, function (_l) {
            switch (_l.label) {
                case 0:
                    workflowSkillKind(kind);
                    if (!archive) return [3 /*break*/, 2];
                    _a = workflowSkillTemplate;
                    _b = [kind];
                    return [4 /*yield*/, (0, skillPackage_js_1.readSkillFromZip)(archive, String(input.fileName || "skill.zip"))];
                case 1: return [2 /*return*/, _a.apply(void 0, _b.concat([_l.sent()]))];
                case 2:
                    if (input.packageFiles !== undefined) {
                        packageFiles = (0, skillPackageFiles_js_1.validateSkillPackageFiles)(input.packageFiles), entry_1 = packageFiles['SKILL.md'].content;
                        name_1 = ((_f = (_e = entry_1.match(/^#\s+(.+)$/m)) === null || _e === void 0 ? void 0 : _e[1]) === null || _f === void 0 ? void 0 : _f.trim()) || String(input.fileName || '导入的 Skill').replace(/\.md$/i, '');
                        return [2 /*return*/, workflowSkillTemplate(kind, { name: name_1, entryContent: entry_1, packageFiles: packageFiles })];
                    }
                    if (!(typeof input.repository === "string" && input.repository.trim())) return [3 /*break*/, 4];
                    _c = workflowSkillTemplate;
                    _d = [kind];
                    return [4 /*yield*/, (0, skillPackage_js_1.readSkillFromGithub)(input.repository)];
                case 3: return [2 /*return*/, _c.apply(void 0, _d.concat([_l.sent()]))];
                case 4:
                    if (typeof input.content !== "string" || !input.content.trim())
                        throw new Error("请选择 SKILL.md 文件或填写 GitHub 仓库");
                    entry = input.content.replace(/^\uFEFF/, "");
                    name = ((_h = (_g = entry.match(/^---[\s\S]*?\nname:\s*["']?([^\n"']+)/m)) === null || _g === void 0 ? void 0 : _g[1]) === null || _h === void 0 ? void 0 : _h.trim()) || String(input.fileName || "导入的 Skill").replace(/\.md$/i, "");
                    description = ((_k = (_j = entry.match(/^---[\s\S]*?\ndescription:\s*["']?([^\n"']+)/m)) === null || _j === void 0 ? void 0 : _j[1]) === null || _k === void 0 ? void 0 : _k.trim()) || "";
                    return [2 /*return*/, workflowSkillTemplate(kind, { name: name, description: description, entryContent: entry })];
            }
        });
    });
}
